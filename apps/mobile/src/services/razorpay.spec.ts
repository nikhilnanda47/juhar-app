import {
  buildCheckoutHtml, checkoutOptionsFor, failureMessage, isAppLink, parseCheckoutMessage, type PaymentStart,
} from './razorpay';

const start: PaymentStart = {
  orderId: 'o1', razorpayOrderId: 'order_ABC', amountPaise: 149900, currency: 'INR', keyId: 'rzp_test_abc',
  gateway: 'razorpay', publicNumber: 'JUH-20261215-0001',
};

describe('checkoutOptionsFor', () => {
  it('opens the checkout for the gateway order, in paise, with the key id only', () => {
    const o = checkoutOptionsFor(start, '#8B3A4A');
    expect(o).toMatchObject({ key: 'rzp_test_abc', amount: 149900, currency: 'INR', order_id: 'order_ABC', name: 'Juhar', description: 'Order JUH-20261215-0001' });
    expect(JSON.stringify(o)).not.toMatch(/secret/i);
  });
});

describe('parseCheckoutMessage', () => {
  const proof = { razorpay_order_id: 'order_ABC', razorpay_payment_id: 'pay_1', razorpay_signature: 'sig' };

  it('accepts a complete proof of payment', () => {
    expect(parseCheckoutMessage(JSON.stringify({ type: 'success', ...proof }))).toEqual({ type: 'success', proof });
  });

  it('does not treat a success with a missing part as a payment', () => {
    for (const missing of Object.keys(proof)) {
      const partial: Record<string, string> = { ...proof };
      delete partial[missing];
      expect(parseCheckoutMessage(JSON.stringify({ type: 'success', ...partial })).type).toBe('error');
    }
  });

  it('reads a failure with Razorpay\'s words, or ours when there are none', () => {
    expect(parseCheckoutMessage(JSON.stringify({ type: 'failed', description: 'Your card was declined' }))).toEqual({ type: 'failed', message: 'Your card was declined' });
    expect(parseCheckoutMessage(JSON.stringify({ type: 'failed' }))).toEqual({ type: 'failed', message: 'The payment did not go through.' });
    expect(failureMessage('  ')).toBe('The payment did not go through.');
  });

  it('reads a closed window, and turns anything unknown or unreadable into an error', () => {
    expect(parseCheckoutMessage(JSON.stringify({ type: 'dismiss' }))).toEqual({ type: 'dismiss' });
    expect(parseCheckoutMessage('not json').type).toBe('error');
    expect(parseCheckoutMessage(JSON.stringify({ type: 'something-else' })).type).toBe('error');
    expect(parseCheckoutMessage(JSON.stringify({ type: 'error', message: 'No internet' }))).toEqual({ type: 'error', message: 'No internet' });
  });
});

describe('buildCheckoutHtml', () => {
  it('loads Razorpay\'s script and carries the order, and reports success, failure and a closed window back to the app', () => {
    const html = buildCheckoutHtml(checkoutOptionsFor(start, '#8B3A4A'));
    expect(html).toContain('https://checkout.razorpay.com/v1/checkout.js');
    expect(html).toContain('"order_id":"order_ABC"');
    expect(html).toContain("'payment.failed'");
    expect(html).toContain('ondismiss');
    expect(html).toContain('ReactNativeWebView.postMessage');
  });

  it('cannot be broken out of by text in the settings', () => {
    const html = buildCheckoutHtml({ ...checkoutOptionsFor(start, '#fff'), description: '</script><script>alert(1)</script>' });
    expect(html).not.toContain('</script><script>alert(1)');
  });
});

describe('isAppLink', () => {
  it('hands UPI and bank app links to the phone but keeps web pages in the window', () => {
    for (const url of ['upi://pay?pa=a@b', 'intent://pay#Intent;scheme=upi;end', 'tez://upi/pay', 'phonepe://pay', 'paytmmp://pay']) expect(isAppLink(url)).toBe(true);
    for (const url of ['https://api.razorpay.com/v1/x', 'http://localhost', 'about:blank', 'data:text/html,hi']) expect(isAppLink(url)).toBe(false);
  });
});
