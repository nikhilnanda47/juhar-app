// How online payments are set up.
//
//   PAYMENT_GATEWAY=razorpay  RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET must both be set (rzp_test_… keys take test money,
//                             rzp_live_… keys take real money). RAZORPAY_WEBHOOK_SECRET is optional but recommended:
//                             it lets Razorpay tell us about a payment even when the customer closes the app mid-payment.
//   PAYMENT_GATEWAY=mock      (the default) no real gateway. Online payment can be tried on a developer's computer
//                             with a fake gateway, and is switched off on a live API, so nobody is shown a payment
//                             option that cannot take money.
//
// The key SECRET is only ever read here on the server. Only the key ID is sent to the customer's browser.

export type PaymentGatewayName = 'razorpay' | 'mock';

export const SUPPORTED_PAYMENT_GATEWAYS: readonly PaymentGatewayName[] = ['razorpay', 'mock'];

const text = (env: Record<string, unknown>, key: string): string => {
  const value = env[key];
  return typeof value === 'string' ? value.trim() : '';
};

export function resolvePaymentGateway(env: Record<string, unknown>): string {
  return (text(env, 'PAYMENT_GATEWAY') || 'mock').toLowerCase();
}

/** Problems with the payment settings, as sentences. Empty when they are fine. */
export function paymentConfigProblems(env: Record<string, unknown>): string[] {
  const gateway = resolvePaymentGateway(env);
  if (!(SUPPORTED_PAYMENT_GATEWAYS as readonly string[]).includes(gateway)) {
    return [`Unsupported PAYMENT_GATEWAY "${gateway}" (supported: ${SUPPORTED_PAYMENT_GATEWAYS.join(', ')})`];
  }
  if (gateway !== 'razorpay') return [];

  const problems: string[] = [];
  const keyId = text(env, 'RAZORPAY_KEY_ID');
  const secret = text(env, 'RAZORPAY_KEY_SECRET');
  if (!keyId) problems.push('PAYMENT_GATEWAY is "razorpay" but RAZORPAY_KEY_ID is not set');
  else if (!/^rzp_(test|live)_/.test(keyId)) problems.push('RAZORPAY_KEY_ID should start with rzp_test_ or rzp_live_');
  if (!secret) problems.push('PAYMENT_GATEWAY is "razorpay" but RAZORPAY_KEY_SECRET is not set');
  return problems;
}

/** True when customers can pay online right now. Used to show or hide the option and to refuse an online order that could never be paid. */
export function onlinePaymentsEnabled(env: Record<string, unknown>): boolean {
  const gateway = resolvePaymentGateway(env);
  if (gateway === 'razorpay') return paymentConfigProblems(env).length === 0;
  return gateway === 'mock' && env.NODE_ENV !== 'production';
}
