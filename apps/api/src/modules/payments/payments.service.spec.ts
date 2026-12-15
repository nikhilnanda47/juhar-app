import { BadRequestException, ConflictException, InternalServerErrorException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { MockGateway } from './gateway/mock.gateway';
import { GatewayError } from './gateway/payment-gateway';
import { RazorpayGateway } from './gateway/razorpay.gateway';
import { hmacSha256Hex } from './gateway/signature';

const SECRET = 'unit_test_secret';
const baseOrder = {
  id: 'order-1', publicNumber: 'JUH-20261215-0001', userId: 'user-1', status: 'placed',
  paymentMode: 'upi', paymentStatus: 'pending', totalPaise: 149900,
};

function setup(orderOver: Record<string, unknown> = {}, gateway: any = new MockGateway()) {
  const order = { ...baseOrder, ...orderOver };
  const tx = {
    payment: {
      findUniqueOrThrow: jest.fn(),
      update: jest.fn().mockResolvedValue({}),
    },
    order: { update: jest.fn().mockImplementation(({ data }) => Promise.resolve({ ...order, ...data })) },
  };
  const prisma: any = {
    order: { findFirst: jest.fn().mockResolvedValue(order), update: jest.fn(), updateMany: jest.fn() },
    payment: {
      findFirst: jest.fn().mockResolvedValue(null), create: jest.fn().mockReturnValue('create-op'),
      update: jest.fn().mockReturnValue('update-op'),
    },
    inventoryReservation: { count: jest.fn().mockResolvedValue(2) },
    webhookEvent: { create: jest.fn().mockResolvedValue({}), update: jest.fn().mockResolvedValue({}) },
    $transaction: jest.fn(async (arg: any) => (typeof arg === 'function' ? arg(tx) : Promise.all(arg))),
  };
  prisma.order.update.mockReturnValue('order-update-op');
  prisma.order.updateMany.mockReturnValue('order-updateMany-op');
  const inventory = { commitOrderReservations: jest.fn().mockResolvedValue(undefined) };
  const service = new PaymentsService(prisma, inventory as any, gateway);
  return { service, prisma, tx, inventory, gateway, order };
}

describe('PaymentsService.initiate', () => {
  const original = process.env.NODE_ENV;
  afterEach(() => { process.env.NODE_ENV = original; });

  it('creates a gateway order for the order total and records an initiated payment', async () => {
    const { service, prisma } = setup();
    const out = await service.initiate('user-1', 'order-1');
    expect(out).toMatchObject({ orderId: 'order-1', amountPaise: 149900, currency: 'INR', keyId: 'rzp_test_mock' });
    expect(out.razorpayOrderId).toMatch(/^order_mock_/);
    expect(prisma.payment.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ orderId: 'order-1', amountPaise: 149900, status: 'initiated', providerOrderId: out.razorpayOrderId }),
    });
    expect(prisma.order.update).toHaveBeenCalledWith({ where: { id: 'order-1' }, data: { paymentStatus: 'initiated' } });
  });

  it('looks the order up by id AND owner, so nobody can pay for (or probe) someone else\'s order', async () => {
    const { service, prisma } = setup();
    prisma.order.findFirst.mockResolvedValue(null);
    await expect(service.initiate('user-2', 'order-1')).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.order.findFirst).toHaveBeenCalledWith({ where: { id: 'order-1', userId: 'user-2' } });
  });

  it('refuses cash-on-delivery orders, paid orders, and orders no longer open', async () => {
    await expect(setup({ paymentMode: 'cod' }).service.initiate('user-1', 'order-1')).rejects.toBeInstanceOf(BadRequestException);
    await expect(setup({ paymentStatus: 'success' }).service.initiate('user-1', 'order-1')).rejects.toBeInstanceOf(ConflictException);
    await expect(setup({ status: 'cancelled', paymentStatus: 'expired' }).service.initiate('user-1', 'order-1')).rejects.toBeInstanceOf(ConflictException);
  });

  it('refuses an amount below ₹1', async () => {
    await expect(setup({ totalPaise: 99 }).service.initiate('user-1', 'order-1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('refuses once the 30 minute stock hold has run out', async () => {
    const { service, prisma } = setup();
    prisma.inventoryReservation.count.mockResolvedValue(0);
    await expect(service.initiate('user-1', 'order-1')).rejects.toThrow('PAYMENT_WINDOW_EXPIRED');
  });

  it('is switched off for the mock gateway on a live API', async () => {
    process.env.NODE_ENV = 'production';
    await expect(setup().service.initiate('user-1', 'order-1')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('reuses the open gateway order on a second try instead of creating another', async () => {
    const { service, prisma, gateway } = setup();
    prisma.payment.findFirst.mockResolvedValue({ providerOrderId: 'order_mock_existing' });
    const spy = jest.spyOn(gateway, 'createOrder');
    const out = await service.initiate('user-1', 'order-1');
    expect(out.razorpayOrderId).toBe('order_mock_existing');
    expect(spy).not.toHaveBeenCalled();
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it('answers a Razorpay failure with a plain 500 (not a 401, which would log the customer out)', async () => {
    const gateway = new MockGateway();
    jest.spyOn(gateway, 'createOrder').mockRejectedValue(new GatewayError('Authentication failed', 401));
    const { service, prisma } = setup({}, gateway);
    await expect(service.initiate('user-1', 'order-1')).rejects.toBeInstanceOf(InternalServerErrorException);
    expect(prisma.payment.create).not.toHaveBeenCalled();
  });

  it('only the fake gateway hands out a ready-made payment', async () => {
    const real = new RazorpayGateway('rzp_test_x', SECRET);
    jest.spyOn(real, 'createOrder').mockResolvedValue({ providerOrderId: 'order_real', amountPaise: 149900, currency: 'INR' });
    const prev = { ...process.env };
    Object.assign(process.env, { PAYMENT_GATEWAY: 'razorpay', RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: SECRET });
    try {
      const out = await setup({}, real).service.initiate('user-1', 'order-1');
      expect(out.keyId).toBe('rzp_test_x');
      expect(out.mockPayment).toBeUndefined();
      expect(JSON.stringify(out)).not.toContain(SECRET);
    } finally {
      process.env = prev;
    }
  });
});

describe('PaymentsService.verify', () => {
  const dto = (over = {}) => ({ razorpay_order_id: 'order_mock_1', razorpay_payment_id: 'pay_mock_1', razorpay_signature: 'x', ...over });
  const signed = (gw: MockGateway) => gw.simulatePayment('order_mock_1');

  it('rejects a wrong signature with 400 and marks nothing paid', async () => {
    const { service, prisma, tx } = setup();
    await expect(service.verify('user-1', dto({ razorpay_signature: 'f'.repeat(64) }))).rejects.toThrow('INVALID_PAYMENT_SIGNATURE');
    expect(prisma.payment.findFirst).not.toHaveBeenCalled();
    expect(tx.order.update).not.toHaveBeenCalled();
  });

  it('rejects a signature made for a different payment id', async () => {
    const gw = new MockGateway();
    const { service } = setup({}, gw);
    const good = signed(gw);
    await expect(service.verify('user-1', { ...good, razorpay_payment_id: 'pay_other' })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('marks the payment and the order paid and takes the stock for good', async () => {
    const gw = new MockGateway();
    const { service, prisma, tx, inventory } = setup({}, gw);
    prisma.payment.findFirst.mockResolvedValue({ id: 'pay-row-1' });
    tx.payment.findUniqueOrThrow.mockResolvedValue({ id: 'pay-row-1', status: 'initiated', order: { ...baseOrder, paymentStatus: 'initiated' } });
    const out = await service.verify('user-1', signed(gw));
    expect(out).toMatchObject({ orderId: 'order-1', paymentStatus: 'success' });
    expect(tx.payment.update).toHaveBeenCalledWith({
      where: { id: 'pay-row-1' }, data: expect.objectContaining({ status: 'success', providerPaymentId: expect.stringMatching(/^pay_mock_/), paidAt: expect.any(Date) }),
    });
    expect(inventory.commitOrderReservations).toHaveBeenCalledWith(tx, 'order-1');
    // the lookup is limited to the caller's own payments
    expect(prisma.payment.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { providerOrderId: 'order_mock_1', order: { userId: 'user-1' } } }));
  });

  it('is safe to call twice (the second call changes nothing)', async () => {
    const gw = new MockGateway();
    const { service, prisma, tx, inventory } = setup({}, gw);
    prisma.payment.findFirst.mockResolvedValue({ id: 'pay-row-1' });
    tx.payment.findUniqueOrThrow.mockResolvedValue({ id: 'pay-row-1', status: 'success', order: { ...baseOrder, paymentStatus: 'success' } });
    const out = await service.verify('user-1', signed(gw));
    expect(out.paymentStatus).toBe('success');
    expect(tx.payment.update).not.toHaveBeenCalled();
    expect(inventory.commitOrderReservations).not.toHaveBeenCalled();
  });

  it('404s for a payment that is not the caller\'s', async () => {
    const gw = new MockGateway();
    const { service } = setup({}, gw); // payment.findFirst returns null
    await expect(service.verify('user-2', signed(gw))).rejects.toBeInstanceOf(NotFoundException);
  });

  it('marks money that arrives after the order was cancelled for refund instead of confirming it', async () => {
    const gw = new MockGateway();
    const { service, prisma, tx, inventory } = setup({}, gw);
    prisma.payment.findFirst.mockResolvedValue({ id: 'pay-row-1' });
    tx.payment.findUniqueOrThrow.mockResolvedValue({ id: 'pay-row-1', status: 'initiated', order: { ...baseOrder, status: 'cancelled', paymentStatus: 'expired' } });
    const out = await service.verify('user-1', signed(gw));
    expect(out.paymentStatus).toBe('refund_pending');
    expect(inventory.commitOrderReservations).not.toHaveBeenCalled();
  });
});

describe('PaymentsService.handleWebhook', () => {
  const secretGw = () => new RazorpayGateway('rzp_test_x', SECRET, 'whsec');
  const body = (event: string, extra: Record<string, unknown> = {}) =>
    Buffer.from(JSON.stringify({ event, payload: { payment: { entity: { id: 'pay_1', order_id: 'order_1', method: 'upi', ...extra } } } }));
  const sig = (b: Buffer) => hmacSha256Hex('whsec', b);

  it('refuses a missing or wrong signature', async () => {
    const { service, prisma } = setup({}, secretGw());
    const b = body('payment.captured');
    await expect(service.handleWebhook(b, undefined, 'e1')).rejects.toThrow('INVALID_WEBHOOK_SIGNATURE');
    await expect(service.handleWebhook(b, 'a'.repeat(64), 'e1')).rejects.toThrow('INVALID_WEBHOOK_SIGNATURE');
    expect(prisma.webhookEvent.create).not.toHaveBeenCalled();
  });

  it('marks the order paid on payment.captured and records the event', async () => {
    const { service, prisma, tx } = setup({}, secretGw());
    prisma.payment.findFirst.mockResolvedValue({ id: 'pay-row-1' });
    tx.payment.findUniqueOrThrow.mockResolvedValue({ id: 'pay-row-1', status: 'initiated', order: baseOrder });
    const b = body('payment.captured');
    await expect(service.handleWebhook(b, sig(b), 'evt_1')).resolves.toEqual({ received: true });
    expect(tx.payment.update).toHaveBeenCalledWith({ where: { id: 'pay-row-1' }, data: expect.objectContaining({ status: 'success', providerPaymentId: 'pay_1', method: 'upi' }) });
    expect(prisma.webhookEvent.update).toHaveBeenCalledWith({ where: { providerEventId: 'evt_1' }, data: expect.objectContaining({ status: 'processed' }) });
  });

  it('ignores an event it has already handled', async () => {
    const { service, prisma, tx } = setup({}, secretGw());
    prisma.webhookEvent.create.mockRejectedValue({ code: 'P2002' });
    const b = body('payment.captured');
    await expect(service.handleWebhook(b, sig(b), 'evt_1')).resolves.toEqual({ received: true, duplicate: true });
    expect(tx.payment.update).not.toHaveBeenCalled();
  });

  it('records a failed attempt on payment.failed and leaves the order open for another try', async () => {
    const { service, prisma } = setup({}, secretGw());
    prisma.payment.findFirst.mockResolvedValue({ id: 'pay-row-1', orderId: 'order-1', status: 'initiated' });
    const b = body('payment.failed', { error_description: 'Card declined' });
    await service.handleWebhook(b, sig(b), 'evt_2');
    expect(prisma.payment.update).toHaveBeenCalledWith({ where: { id: 'pay-row-1' }, data: expect.objectContaining({ status: 'failed', failureReason: 'Card declined' }) });
    expect(prisma.order.updateMany).toHaveBeenCalledWith({ where: { id: 'order-1', paymentStatus: { in: ['pending', 'initiated'] } }, data: { paymentStatus: 'failed' } });
  });

  it('does not let a late failure undo a payment that went through', async () => {
    const { service, prisma } = setup({}, secretGw());
    prisma.payment.findFirst.mockResolvedValue({ id: 'pay-row-1', orderId: 'order-1', status: 'success' });
    await service.markFailed('order_1', 'pay_9', 'late');
    expect(prisma.payment.update).not.toHaveBeenCalled();
  });
});
