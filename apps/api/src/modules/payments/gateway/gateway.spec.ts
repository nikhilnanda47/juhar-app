import { RazorpayGateway } from './razorpay.gateway';
import { MockGateway, MOCK_GATEWAY_SECRET } from './mock.gateway';
import { GatewayError } from './payment-gateway';
import { hmacSha256Hex, signatureMatches } from './signature';

// A made-up secret, only for these tests
const SECRET = 'test_secret_for_unit_tests';
const sign = (order: string, pay: string, secret = SECRET) => hmacSha256Hex(secret, `${order}|${pay}`);

describe('signatures', () => {
  it('accepts the right HMAC and nothing else', () => {
    const good = sign('order_1', 'pay_1');
    expect(signatureMatches(SECRET, 'order_1|pay_1', good)).toBe(true);
    expect(signatureMatches(SECRET, 'order_1|pay_2', good)).toBe(false);
    expect(signatureMatches(SECRET, 'order_1|pay_1', good.replace(/.$/, good.endsWith('0') ? '1' : '0'))).toBe(false);
    expect(signatureMatches(SECRET, 'order_1|pay_1', 'short')).toBe(false);
    expect(signatureMatches(SECRET, 'order_1|pay_1', undefined)).toBe(false);
    expect(signatureMatches(SECRET, 'order_1|pay_1', 'z'.repeat(64))).toBe(false);
  });
});

describe('RazorpayGateway', () => {
  const okResponse = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body }) as Response;

  it('creates an order with basic auth, the amount in paise and a trimmed receipt', async () => {
    const fetchFn = jest.fn().mockResolvedValue(okResponse({ id: 'order_abc', amount: 49900, currency: 'INR' }));
    const gw = new RazorpayGateway('rzp_test_x', SECRET, '', fetchFn as any);
    const out = await gw.createOrder({ amountPaise: 49900, currency: 'INR', receipt: 'JUH-20261215-0001' });
    expect(out).toEqual({ providerOrderId: 'order_abc', amountPaise: 49900, currency: 'INR' });
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://api.razorpay.com/v1/orders');
    expect(init.headers.Authorization).toBe(`Basic ${Buffer.from(`rzp_test_x:${SECRET}`).toString('base64')}`);
    expect(JSON.parse(init.body)).toEqual({ amount: 49900, currency: 'INR', receipt: 'JUH-20261215-0001' });
  });

  it('turns a Razorpay refusal into a GatewayError that does not leak the secret', async () => {
    const fetchFn = jest.fn().mockResolvedValue(okResponse({ error: { description: 'Authentication failed' } }, 401));
    const gw = new RazorpayGateway('rzp_test_x', SECRET, '', fetchFn as any);
    const err = await gw.createOrder({ amountPaise: 100, currency: 'INR', receipt: 'r' }).catch((e) => e);
    expect(err).toBeInstanceOf(GatewayError);
    expect(err.status).toBe(401);
    expect(err.message).not.toContain(SECRET);
  });

  it('turns a network failure into a GatewayError', async () => {
    const gw = new RazorpayGateway('rzp_test_x', SECRET, '', jest.fn().mockRejectedValue(new Error('ECONNRESET')) as any);
    await expect(gw.createOrder({ amountPaise: 100, currency: 'INR', receipt: 'r' })).rejects.toBeInstanceOf(GatewayError);
  });

  it('verifies the payment signature with the key secret', () => {
    const gw = new RazorpayGateway('rzp_test_x', SECRET);
    expect(gw.verifyPaymentSignature('order_1', 'pay_1', sign('order_1', 'pay_1'))).toBe(true);
    expect(gw.verifyPaymentSignature('order_1', 'pay_1', sign('order_1', 'pay_1', 'other'))).toBe(false);
    expect(gw.verifyPaymentSignature('order_2', 'pay_1', sign('order_1', 'pay_1'))).toBe(false);
  });

  it('refuses every webhook when no webhook secret is set, and checks the body when one is', () => {
    const body = Buffer.from('{"event":"payment.captured"}');
    expect(new RazorpayGateway('k', SECRET).verifyWebhookSignature(body, hmacSha256Hex('', body))).toBe(false);
    const gw = new RazorpayGateway('k', SECRET, 'whsec');
    expect(gw.verifyWebhookSignature(body, hmacSha256Hex('whsec', body))).toBe(true);
    expect(gw.verifyWebhookSignature(Buffer.from('{"event":"x"}'), hmacSha256Hex('whsec', body))).toBe(false);
  });

  it('exposes the key id only', () => {
    expect(new RazorpayGateway('rzp_test_x', SECRET).publicKeyId).toBe('rzp_test_x');
  });
});

describe('MockGateway', () => {
  it('makes fake orders and signs a simulated payment that its own check accepts', async () => {
    const gw = new MockGateway();
    const order = await gw.createOrder({ amountPaise: 500, currency: 'INR', receipt: 'r' });
    expect(order.providerOrderId).toMatch(/^order_mock_/);
    const paid = gw.simulatePayment(order.providerOrderId);
    expect(gw.verifyPaymentSignature(paid.razorpay_order_id, paid.razorpay_payment_id, paid.razorpay_signature)).toBe(true);
    expect(gw.verifyPaymentSignature(paid.razorpay_order_id, 'pay_other', paid.razorpay_signature)).toBe(false);
    expect(paid.razorpay_signature).toBe(hmacSha256Hex(MOCK_GATEWAY_SECRET, `${paid.razorpay_order_id}|${paid.razorpay_payment_id}`));
  });
});
