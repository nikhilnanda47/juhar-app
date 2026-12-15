export {};

const mockStart = jest.fn();
const mockVerify = jest.fn();
jest.mock('./api', () => ({ startPayment: (...a: unknown[]) => mockStart(...a), verifyPayment: (...a: unknown[]) => mockVerify(...a) }));

import { payForOrder } from './payment';

const start = { orderId: 'o1', razorpayOrderId: 'order_1', amountPaise: 150000, currency: 'INR', keyId: 'rzp_test_x', gateway: 'razorpay', publicNumber: 'JUH-1' };
const proof = { razorpay_order_id: 'order_1', razorpay_payment_id: 'pay_1', razorpay_signature: 'sig' };

type Behaviour = 'success' | 'dismiss' | 'failed';
/** A stand-in for Razorpay's checkout.js */
function installRazorpay(behaviour: Behaviour) {
  const opened: Record<string, unknown>[] = [];
  (global as any).window = {
    Razorpay: function (this: any, options: any) {
      const handlers: Record<string, (r: unknown) => void> = {};
      this.on = (e: string, cb: (r: unknown) => void) => { handlers[e] = cb; };
      this.open = () => {
        opened.push(options);
        if (behaviour === 'success') options.handler(proof);
        else if (behaviour === 'dismiss') options.modal.ondismiss();
        else handlers['payment.failed']({ error: { description: 'Card declined' } });
      };
    },
  };
  return opened;
}

beforeEach(() => { mockStart.mockReset(); mockVerify.mockReset(); delete (global as any).window; });

describe('payForOrder', () => {
  it('opens the checkout for the gateway order with the key id only, then has the API check the answer', async () => {
    mockStart.mockResolvedValue(start);
    mockVerify.mockResolvedValue({ paymentStatus: 'success' });
    const opened = installRazorpay('success');

    await expect(payForOrder('o1')).resolves.toEqual({ paid: true });

    expect(opened[0]).toMatchObject({ key: 'rzp_test_x', amount: 150000, currency: 'INR', order_id: 'order_1', description: 'Order JUH-1' });
    expect(JSON.stringify(opened[0])).not.toMatch(/secret/i);
    expect(mockVerify).toHaveBeenCalledWith(proof);
  });

  it('does not call the order paid when the window is closed, and does not ask the API to verify anything', async () => {
    mockStart.mockResolvedValue(start);
    installRazorpay('dismiss');
    await expect(payForOrder('o1')).resolves.toMatchObject({ paid: false, reason: 'dismissed' });
    expect(mockVerify).not.toHaveBeenCalled();
  });

  it('reports a declined payment with the bank\'s words', async () => {
    mockStart.mockResolvedValue(start);
    installRazorpay('failed');
    await expect(payForOrder('o1')).resolves.toEqual({ paid: false, reason: 'failed', message: 'Card declined' });
    expect(mockVerify).not.toHaveBeenCalled();
  });

  it('lets an API refusal (the 30 minutes ran out, the gateway is down) reach the page', async () => {
    mockStart.mockRejectedValue(new Error('PAYMENT_WINDOW_EXPIRED'));
    await expect(payForOrder('o1')).rejects.toThrow('PAYMENT_WINDOW_EXPIRED');
  });

  it('lets the API refuse a payment it cannot verify (money that was taken is returned by the gateway)', async () => {
    mockStart.mockResolvedValue(start);
    mockVerify.mockRejectedValue(new Error('INVALID_PAYMENT_SIGNATURE'));
    installRazorpay('success');
    await expect(payForOrder('o1')).rejects.toThrow('INVALID_PAYMENT_SIGNATURE');
  });

  it('uses the ready-made payment of the development gateway instead of a checkout window', async () => {
    mockStart.mockResolvedValue({ ...start, gateway: 'mock', mockPayment: proof });
    mockVerify.mockResolvedValue({});
    await expect(payForOrder('o1')).resolves.toEqual({ paid: true });
    expect(mockVerify).toHaveBeenCalledWith(proof);
  });
});
