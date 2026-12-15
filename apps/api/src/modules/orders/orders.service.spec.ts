import { BadRequestException, ConflictException, Logger, NotFoundException } from '@nestjs/common';
import { testMedia } from '../media/test-media';
import { OrdersService } from './orders.service';

function setup(currentStatus: string, orderOverrides: Record<string, unknown> = {}) {
  const tx = {
    order: {
      update: jest.fn().mockImplementation(({ data }) =>
        Promise.resolve({ id: 'order-1', publicNumber: 'JUH-20261122-0001', status: data.status, paymentStatus: data.paymentStatus ?? 'cod_pending', items: [], shipments: [] }),
      ),
    },
    shipment: { create: jest.fn().mockResolvedValue({}), updateMany: jest.fn().mockResolvedValue({}) },
    inventoryReservation: { findMany: jest.fn().mockResolvedValue([{ id: 'res-1' }, { id: 'res-2' }]) },
    auditEvent: { create: jest.fn().mockResolvedValue({}) },
  };
  const prisma = {
    order: { findUnique: jest.fn().mockResolvedValue({ id: 'order-1', status: currentStatus, paymentMode: 'cod', paymentStatus: 'cod_pending', ...orderOverrides }) },
    $transaction: jest.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
  };
  const inventory = {
    commitOrderReservations: jest.fn().mockResolvedValue(undefined),
    settleShipment: jest.fn().mockResolvedValue(undefined),
    releaseReservation: jest.fn().mockResolvedValue(undefined),
  };
  return { tx, prisma, inventory, service: new OrdersService(prisma as any, inventory as any, testMedia()) };
}

const changeTo = (service: OrdersService, status: string, extra: Record<string, unknown> = {}) =>
  service.updateStatus('order-1', { status, ...extra } as any, 'admin-1');

describe('OrdersService.updateStatus and stock', () => {
  it('commits the order\'s stock holds when it is confirmed', async () => {
    const { service, inventory, tx } = setup('placed');
    await changeTo(service, 'confirmed');

    expect(inventory.commitOrderReservations).toHaveBeenCalledWith(tx, 'order-1');
    expect(inventory.settleShipment).not.toHaveBeenCalled();
    expect(inventory.releaseReservation).not.toHaveBeenCalled();
  });

  it('does not touch stock when the order is dispatched', async () => {
    const { service, inventory } = setup('confirmed');
    await changeTo(service, 'dispatched');

    expect(inventory.commitOrderReservations).not.toHaveBeenCalled();
    expect(inventory.settleShipment).not.toHaveBeenCalled();
    expect(inventory.releaseReservation).not.toHaveBeenCalled();
  });

  describe('shipping', () => {
    it('takes the units off the shelf before recording the shipment', async () => {
      const { service, inventory, tx } = setup('dispatched');
      await changeTo(service, 'shipped', { trackingId: 'TRK1', courierName: 'Delhivery' });

      expect(inventory.settleShipment).toHaveBeenCalledWith(tx, 'order-1');
      expect(tx.shipment.create).toHaveBeenCalledWith({
        data: { orderId: 'order-1', carrier: 'Delhivery', trackingId: 'TRK1', status: 'in_transit' },
      });
      expect(inventory.settleShipment.mock.invocationCallOrder[0]).toBeLessThan(tx.shipment.create.mock.invocationCallOrder[0]);
    });

    it('still settles stock when no tracking ID is given', async () => {
      const { service, inventory, tx } = setup('dispatched');
      await changeTo(service, 'shipped');
      expect(inventory.settleShipment).toHaveBeenCalledTimes(1);
      expect(tx.shipment.create).not.toHaveBeenCalled();
    });

    it('changes nothing else when the stock cannot be settled', async () => {
      const { service, inventory, tx } = setup('dispatched');
      inventory.settleShipment.mockRejectedValue(new ConflictException('STOCK_MISMATCH: SKU-1 has 1 on hand but the order needs 2.'));

      await expect(changeTo(service, 'shipped', { trackingId: 'TRK1' })).rejects.toThrow('STOCK_MISMATCH');

      expect(tx.shipment.create).not.toHaveBeenCalled();
      expect(tx.order.update).not.toHaveBeenCalled();
      expect(tx.auditEvent.create).not.toHaveBeenCalled();
    });
  });

  describe('cancelling', () => {
    it.each(['placed', 'confirmed'])('gives back every active hold of a %s order', async (from) => {
      const { service, inventory, tx } = setup(from);
      await changeTo(service, 'cancelled', { reason: 'Customer unreachable' });

      expect(tx.inventoryReservation.findMany).toHaveBeenCalledWith({
        where: { orderId: 'order-1', status: { in: ['held', 'committed'] } },
      });
      expect(inventory.releaseReservation).toHaveBeenCalledWith(tx, 'res-1');
      expect(inventory.releaseReservation).toHaveBeenCalledWith(tx, 'res-2');
    });

    it('stores the reason on the order together with the cancel time', async () => {
      const { service, tx } = setup('placed');
      await changeTo(service, 'cancelled', { reason: 'Customer unreachable' });

      expect(tx.order.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: 'cancelled', cancellationReason: 'Customer unreachable', cancelledAt: expect.any(Date) }),
        }),
      );
    });

    it('trims spaces around the reason', async () => {
      const { service, tx } = setup('placed');
      await changeTo(service, 'cancelled', { reason: '  Out of stock  ' });
      expect(tx.order.update.mock.calls[0][0].data.cancellationReason).toBe('Out of stock');
    });

    it.each([[undefined], [''], ['   ']])('refuses a cancellation with the reason %p, before reading or changing anything', async (reason) => {
      const { service, prisma, inventory } = setup('placed');

      await expect(changeTo(service, 'cancelled', { reason })).rejects.toThrow('A cancellation reason is required');

      expect(prisma.order.findUnique).not.toHaveBeenCalled();
      expect(prisma.$transaction).not.toHaveBeenCalled();
      expect(inventory.releaseReservation).not.toHaveBeenCalled();
    });

    it('records the reason in the audit entry', async () => {
      const { service, tx } = setup('confirmed');
      await changeTo(service, 'cancelled', { reason: 'Customer unreachable' });

      expect(tx.auditEvent.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          beforeState: { status: 'confirmed' },
          afterState: { status: 'cancelled', reason: 'Customer unreachable' },
        }),
      });
    });
  });

  it('does not store a cancellation reason for other status changes', async () => {
    const { service, tx } = setup('placed');
    await changeTo(service, 'confirmed', { reason: 'ignored' });
    expect(tx.order.update.mock.calls[0][0].data).not.toHaveProperty('cancellationReason');
  });

  describe('online payment', () => {
    it('does not let an order that has not been paid for be confirmed', async () => {
      const { service, tx } = setup('placed', { paymentMode: 'upi', paymentStatus: 'initiated' });
      await expect(service.updateStatus('order-1', { status: 'confirmed' } as any, 'admin-1')).rejects.toThrow('has not been paid for');
      expect(tx.order.update).not.toHaveBeenCalled();
    });

    it('confirms a paid online order', async () => {
      const { service } = setup('placed', { paymentMode: 'upi', paymentStatus: 'success' });
      await expect(service.updateStatus('order-1', { status: 'confirmed' } as any, 'admin-1')).resolves.toBeDefined();
    });

    it('still lets the shop cancel an unpaid online order', async () => {
      const { service } = setup('placed', { paymentMode: 'upi', paymentStatus: 'pending' });
      await expect(service.updateStatus('order-1', { status: 'cancelled', reason: 'Out of stock' } as any, 'admin-1')).resolves.toBeDefined();
    });
  });

  describe('rules', () => {
    it('refuses a change the state machine does not allow, before any stock is touched', async () => {
      const { service, inventory, prisma } = setup('placed');
      await expect(changeTo(service, 'shipped')).rejects.toThrow(BadRequestException);

      expect(prisma.$transaction).not.toHaveBeenCalled();
      expect(inventory.settleShipment).not.toHaveBeenCalled();
    });

    it('refuses to cancel an order that is already dispatched (new point-of-no-return)', async () => {
      const { service, inventory, prisma } = setup('dispatched');
      await expect(changeTo(service, 'cancelled', { reason: 'Changed mind' })).rejects.toThrow('Cannot transition from "dispatched" to "cancelled"');
      expect(prisma.$transaction).not.toHaveBeenCalled();
      expect(inventory.releaseReservation).not.toHaveBeenCalled();
    });

    it('refuses to cancel an order that is already shipped', async () => {
      const { service, inventory, prisma } = setup('shipped');
      await expect(changeTo(service, 'cancelled', { reason: 'Too late' })).rejects.toThrow('Cannot transition from "shipped" to "cancelled"');
      expect(prisma.$transaction).not.toHaveBeenCalled();
      expect(inventory.releaseReservation).not.toHaveBeenCalled();
    });

    it('fails for an order that does not exist', async () => {
      const { service, prisma } = setup('placed');
      prisma.order.findUnique.mockResolvedValue(null);
      await expect(changeTo(service, 'confirmed')).rejects.toThrow(NotFoundException);
    });

    it('records who changed the status, from what and to what', async () => {
      const { service, tx } = setup('placed');
      await changeTo(service, 'confirmed');

      expect(tx.auditEvent.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          action: 'order.status_changed',
          entityType: 'order',
          entityId: 'order-1',
          actorType: 'admin',
          actorId: 'admin-1',
          beforeState: { status: 'placed' },
          afterState: { status: 'confirmed' },
        }),
      });
    });
  });
});

describe('OrdersService event logging', () => {
  let log: jest.SpyInstance;
  beforeEach(() => { log = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined); });
  afterEach(() => log.mockRestore());
  const messages = () => log.mock.calls.map((c) => String(c[0]));

  function withNumber(status: string) {
    const parts = setup(status);
    parts.prisma.order.findUnique.mockResolvedValue({ id: 'order-1', publicNumber: 'JUH-20261122-0001', status });
    return parts;
  }

  it('logs an admin status change: order number, from, to and who', async () => {
    const { service } = withNumber('placed');
    await changeTo(service, 'confirmed');
    expect(messages()).toEqual(['order JUH-20261122-0001 placed -> confirmed by admin admin-1']);
  });

  it('logs a cancellation without the reason text (it can name the customer)', async () => {
    const { service } = withNumber('placed');
    await changeTo(service, 'cancelled', { reason: 'Customer Priya on 9876543210 asked to cancel' });
    expect(messages()).toEqual(['order JUH-20261122-0001 placed -> cancelled by admin admin-1 (reason recorded)']);
    expect(messages().join(' ')).not.toContain('Priya');
    expect(messages().join(' ')).not.toContain('9876543210');
  });

  it('logs nothing when the change is refused', async () => {
    const { service } = withNumber('delivered');
    await expect(changeTo(service, 'confirmed')).rejects.toThrow();
    expect(log).not.toHaveBeenCalled();
  });

  it('logs when a customer cancels their own order', async () => {
    const { service, prisma } = withNumber('placed');
    (prisma.order as any).findFirst = jest.fn().mockResolvedValue({ id: 'order-1', publicNumber: 'JUH-20261122-0001', status: 'placed' });
    await service.cancelMyOrder('user-9', 'order-1', { reason: 'changed my mind' } as any);
    expect(messages()).toEqual(['order JUH-20261122-0001 placed -> cancelled by the customer user=user-9']);
  });
});

describe('OrdersService.cancelMyOrder', () => {
  function setupCustomer(status: string, paymentMode = 'cod', paymentStatus = 'cod_pending') {
    const parts = setup(status);
    (parts.prisma.order as any).findFirst = jest.fn().mockResolvedValue({
      id: 'order-1', publicNumber: 'JUH-20261122-0001', status, paymentMode, paymentStatus,
    });
    return parts;
  }

  it('cancels a placed order and releases all reservations', async () => {
    const { service, inventory } = setupCustomer('placed');
    const result = await service.cancelMyOrder('user-1', 'order-1', { reason: 'Changed my mind' } as any);
    expect(result.status).toBe('cancelled');
    expect(inventory.releaseReservation).toHaveBeenCalledTimes(2);
  });

  it('cancels a confirmed order', async () => {
    const { service } = setupCustomer('confirmed');
    await expect(service.cancelMyOrder('user-1', 'order-1', { reason: 'No longer needed' } as any)).resolves.toBeDefined();
  });

  it('refuses to cancel a dispatched order', async () => {
    const { service } = setupCustomer('dispatched');
    await expect(service.cancelMyOrder('user-1', 'order-1', { reason: 'Changed my mind' } as any))
      .rejects.toThrow('Cannot cancel order in "dispatched" status');
  });

  it('refuses to cancel a shipped order', async () => {
    const { service } = setupCustomer('shipped');
    await expect(service.cancelMyOrder('user-1', 'order-1', { reason: 'Too late' } as any))
      .rejects.toThrow('Cannot cancel order in "shipped" status');
  });

  it('throws NotFoundException when the order belongs to a different user', async () => {
    const { service, prisma } = setupCustomer('placed');
    (prisma.order as any).findFirst = jest.fn().mockResolvedValue(null);
    await expect(service.cancelMyOrder('user-other', 'order-1', { reason: 'x' } as any))
      .rejects.toThrow(NotFoundException);
  });

  it('records the cancellation reason and time on the order', async () => {
    const { service, tx } = setupCustomer('placed');
    await service.cancelMyOrder('user-1', 'order-1', { reason: 'Changed my mind' } as any);
    expect(tx.order.update.mock.calls[0][0].data).toMatchObject({
      status: 'cancelled',
      cancellationReason: 'Changed my mind',
      cancelledAt: expect.any(Date),
    });
  });

  describe('refund on cancellation', () => {
    it('marks a paid UPI order for refund when the customer cancels', async () => {
      const { service, tx } = setupCustomer('placed', 'upi', 'success');
      await service.cancelMyOrder('user-1', 'order-1', { reason: 'Changed my mind' } as any);
      expect(tx.order.update.mock.calls[0][0].data).toMatchObject({
        status: 'cancelled',
        paymentStatus: 'refund_pending',
      });
    });

    it('does not trigger a refund for a COD order (no payment collected yet)', async () => {
      const { service, tx } = setupCustomer('placed', 'cod', 'cod_pending');
      await service.cancelMyOrder('user-1', 'order-1', { reason: 'Changed my mind' } as any);
      expect(tx.order.update.mock.calls[0][0].data).not.toHaveProperty('paymentStatus');
    });

    it('does not trigger a refund when UPI payment has not been completed', async () => {
      const { service, tx } = setupCustomer('placed', 'upi', 'pending');
      await service.cancelMyOrder('user-1', 'order-1', { reason: 'Changed my mind' } as any);
      expect(tx.order.update.mock.calls[0][0].data).not.toHaveProperty('paymentStatus');
    });
  });
});

describe('OrdersService refund path (return → refund_pending → refunded)', () => {
  it('marks the payment for refund when the order reaches refund_pending', async () => {
    const { service, tx } = setup('returned');
    await changeTo(service, 'refund_pending');
    expect(tx.order.update.mock.calls[0][0].data).toMatchObject({ paymentStatus: 'refund_pending' });
  });

  it('marks the payment as refunded when the order reaches refunded', async () => {
    const { service, tx } = setup('refund_pending');
    await changeTo(service, 'refunded');
    expect(tx.order.update.mock.calls[0][0].data).toMatchObject({ paymentStatus: 'refunded' });
  });

  it('marks a paid UPI order for refund when an admin cancels it', async () => {
    const { service, tx } = setup('confirmed', { paymentMode: 'upi', paymentStatus: 'success' });
    await changeTo(service, 'cancelled', { reason: 'Customer request' });
    expect(tx.order.update.mock.calls[0][0].data).toMatchObject({
      status: 'cancelled',
      paymentStatus: 'refund_pending',
    });
  });

  it('does not set paymentStatus when an admin cancels a COD order', async () => {
    const { service, tx } = setup('confirmed', { paymentMode: 'cod', paymentStatus: 'cod_pending' });
    await changeTo(service, 'cancelled', { reason: 'Customer request' });
    expect(tx.order.update.mock.calls[0][0].data).not.toHaveProperty('paymentStatus');
  });

  it('the full return path produces the correct payment status transitions', async () => {
    // returned → refund_pending: paymentStatus set to refund_pending
    const { service: s1, tx: tx1 } = setup('returned');
    await changeTo(s1, 'refund_pending');
    expect(tx1.order.update.mock.calls[0][0].data.paymentStatus).toBe('refund_pending');

    // refund_pending → refunded: paymentStatus set to refunded
    const { service: s2, tx: tx2 } = setup('refund_pending');
    await changeTo(s2, 'refunded');
    expect(tx2.order.update.mock.calls[0][0].data.paymentStatus).toBe('refunded');
  });
});
