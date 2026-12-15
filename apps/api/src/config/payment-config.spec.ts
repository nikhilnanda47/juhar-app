import { onlinePaymentsEnabled, paymentConfigProblems, resolvePaymentGateway } from './payment-config';

describe('payment config', () => {
  it('defaults to the mock gateway', () => {
    expect(resolvePaymentGateway({})).toBe('mock');
    expect(paymentConfigProblems({})).toEqual([]);
  });

  it('rejects an unknown gateway', () => {
    expect(paymentConfigProblems({ PAYMENT_GATEWAY: 'stripe' })[0]).toMatch(/Unsupported PAYMENT_GATEWAY/);
  });

  it('needs both Razorpay keys, and a key id that looks like one', () => {
    expect(paymentConfigProblems({ PAYMENT_GATEWAY: 'razorpay' })).toHaveLength(2);
    expect(paymentConfigProblems({ PAYMENT_GATEWAY: 'razorpay', RAZORPAY_KEY_ID: 'abc', RAZORPAY_KEY_SECRET: 's' })[0]).toMatch(/rzp_test_ or rzp_live_/);
    expect(paymentConfigProblems({ PAYMENT_GATEWAY: 'razorpay', RAZORPAY_KEY_ID: 'rzp_test_a', RAZORPAY_KEY_SECRET: 's' })).toEqual([]);
  });

  it('offers online payment with Razorpay keys, with the mock off a live API, and never with the mock on a live API', () => {
    const keys = { PAYMENT_GATEWAY: 'razorpay', RAZORPAY_KEY_ID: 'rzp_test_a', RAZORPAY_KEY_SECRET: 's' };
    expect(onlinePaymentsEnabled(keys)).toBe(true);
    expect(onlinePaymentsEnabled({ PAYMENT_GATEWAY: 'razorpay' })).toBe(false);
    expect(onlinePaymentsEnabled({ NODE_ENV: 'development' })).toBe(true);
    expect(onlinePaymentsEnabled({ NODE_ENV: 'production' })).toBe(false);
  });
});
