// Pieces of Razorpay's checkout that do not depend on the screen: the settings it is opened with, the answers it
// sends back, and the small web page the phone app shows it in (a phone has no browser window to open it in).

/** What the API's "start payment" call returns (apps need nothing else to open the checkout). */
export interface PaymentStart {
  orderId: string;
  razorpayOrderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
  gateway: 'razorpay' | 'mock';
  publicNumber: string;
  /** Only the fake gateway (development) sends this: a ready-made "payment" so the flow can be tried without a checkout window. */
  mockPayment?: PaymentProof;
}

/** The three values the checkout hands back after a payment, which the API checks before it marks the order paid. */
export interface PaymentProof {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export type CheckoutResult =
  | { type: 'success'; proof: PaymentProof }
  | { type: 'failed'; message: string }      // the bank or card was declined, the UPI request timed out...
  | { type: 'dismiss' }                       // the customer closed the checkout without paying
  | { type: 'error'; message: string };       // the checkout itself could not open (no internet, blocked script)

export interface CheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  theme: { color: string };
  prefill?: { contact?: string; name?: string };
}

export const CHECKOUT_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

export function checkoutOptionsFor(start: PaymentStart, theme: string, contact?: string): CheckoutOptions {
  return {
    key: start.keyId,
    amount: start.amountPaise,
    currency: start.currency,
    order_id: start.razorpayOrderId,
    name: 'Juhar',
    description: `Order ${start.publicNumber}`,
    theme: { color: theme },
    ...(contact ? { prefill: { contact } } : {}),
  };
}

const text = (v: unknown, fallback: string) => (typeof v === 'string' && v.trim() ? v : fallback);

/** The words shown when a payment fails. Razorpay's own description is already customer-friendly. */
export function failureMessage(description: unknown): string {
  return text(description, 'The payment did not go through.');
}

/**
 * Reads a message the checkout page posted back (a JSON text). Anything that is not a recognised answer becomes an
 * error rather than being believed: only a complete proof of payment counts as success.
 */
export function parseCheckoutMessage(raw: unknown): CheckoutResult {
  let m: Record<string, unknown> | null;
  try {
    m = (typeof raw === 'string' ? JSON.parse(raw) : raw) as Record<string, unknown> | null;
  } catch {
    return { type: 'error', message: 'The payment window sent an answer we could not read.' };
  }
  if (m?.type === 'success') {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = m as Record<string, string>;
    if (![razorpay_order_id, razorpay_payment_id, razorpay_signature].every((v) => typeof v === 'string' && v)) {
      return { type: 'error', message: 'The payment answer was incomplete.' };
    }
    return { type: 'success', proof: { razorpay_order_id, razorpay_payment_id, razorpay_signature } };
  }
  if (m?.type === 'failed') return { type: 'failed', message: failureMessage(m.description) };
  if (m?.type === 'dismiss') return { type: 'dismiss' };
  return { type: 'error', message: text(m?.message, 'The payment window could not be opened.') };
}

/** The page the phone app shows: loads Razorpay's script, opens its checkout and posts the answer back to the app. */
export function buildCheckoutHtml(options: CheckoutOptions): string {
  // "<" is escaped so nothing inside the settings can close the script tag
  const json = JSON.stringify(options).replace(/</g, '\\u003c');
  return `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<style>html,body{margin:0;height:100%;background:#fff}</style></head><body>
<script src="${CHECKOUT_SCRIPT_URL}"></script>
<script>
(function () {
  function send(m) { window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
  try {
    var options = ${json};
    options.handler = function (r) {
      send({ type: 'success', razorpay_order_id: r.razorpay_order_id, razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature });
    };
    options.modal = { ondismiss: function () { send({ type: 'dismiss' }); } };
    var rzp = new Razorpay(options);
    rzp.on('payment.failed', function (r) { send({ type: 'failed', description: r && r.error && r.error.description }); });
    rzp.open();
  } catch (e) {
    send({ type: 'error', message: 'The payment window could not be opened. Please check your internet connection and try again.' });
  }
})();
</script></body></html>`;
}

/** Links that are not web pages (a UPI app, a bank app) are handed to the phone to open in that app. */
export function isAppLink(url: string): boolean {
  return !/^(https?:|about:|data:|blob:|javascript:)/i.test(url);
}
