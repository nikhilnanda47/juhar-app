// Paying for an order online with Razorpay's checkout (a window that opens over the page).
// The browser only ever sees the key ID; the key secret stays on the API server. The order counts as paid only when the
// API has checked the signature Razorpay returns, never because this page says so.
import { startPayment, verifyPayment, type PaymentProof } from './api';

const CHECKOUT_SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

type RazorpayAnswer = PaymentProof & { error?: { description?: string } };
interface RazorpayWindow extends Window {
  Razorpay?: new (options: Record<string, unknown>) => { open(): void; on(event: string, cb: (r: RazorpayAnswer) => void): void };
}

export type CheckoutResult =
  | { type: 'success'; proof: PaymentProof }
  | { type: 'failed'; message: string }   // the bank or card declined, the UPI request timed out...
  | { type: 'dismiss' }                    // the customer closed the window without paying
  | { type: 'error'; message: string };    // the checkout could not open (no internet, blocked script)

export type PayOutcome =
  | { paid: true }
  | { paid: false; reason: 'dismissed' | 'failed'; message: string };

function loadScript(): Promise<void> {
  const w = window as RazorpayWindow;
  if (w.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${CHECKOUT_SCRIPT}"]`);
    const script = existing ?? Object.assign(document.createElement('script'), { src: CHECKOUT_SCRIPT, async: true });
    script.addEventListener('load', () => resolve());
    script.addEventListener('error', () => reject(new Error('script')));
    if (!existing) document.body.appendChild(script);
  });
}

/** Opens Razorpay's checkout for a gateway order and waits for the customer to finish, fail or close it. */
export function openCheckout(options: Record<string, unknown>): Promise<CheckoutResult> {
  return new Promise((resolve) => {
    loadScript().then(() => {
      const Razorpay = (window as RazorpayWindow).Razorpay;
      if (!Razorpay) return resolve({ type: 'error', message: 'The payment window could not be loaded. Please try again.' });
      try {
        const rzp = new Razorpay({
          ...options,
          handler: (r: RazorpayAnswer) => resolve({
            type: 'success',
            proof: { razorpay_order_id: r.razorpay_order_id, razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature },
          }),
          modal: { ondismiss: () => resolve({ type: 'dismiss' }) },
        });
        rzp.on('payment.failed', (r) => resolve({ type: 'failed', message: r?.error?.description?.trim() || 'The payment did not go through.' }));
        rzp.open();
      } catch {
        resolve({ type: 'error', message: 'The payment window could not be opened. Please try again.' });
      }
    }).catch(() => resolve({ type: 'error', message: 'The payment window could not be loaded. Please check your internet connection and try again.' }));
  });
}

/**
 * Pays for a saved online-payment order: asks the API to start the payment, opens the checkout, then has the API
 * check the result. API errors (the stock hold ran out, the gateway is down) are thrown for the page to show.
 */
export async function payForOrder(orderId: string): Promise<PayOutcome> {
  const start = await startPayment(orderId);
  if (start.mockPayment) { // the fake gateway of a development server has no checkout window
    await verifyPayment(start.mockPayment);
    return { paid: true };
  }
  const result = await openCheckout({
    key: start.keyId,
    amount: start.amountPaise,
    currency: start.currency,
    order_id: start.razorpayOrderId,
    name: 'Juhar',
    description: `Order ${start.publicNumber}`,
    theme: { color: '#8B3A4A' },
  });
  if (result.type === 'success') {
    await verifyPayment(result.proof);
    return { paid: true };
  }
  if (result.type === 'dismiss') {
    return { paid: false, reason: 'dismissed', message: 'You closed the payment window. Your order is saved and held for you for a short time.' };
  }
  return { paid: false, reason: 'failed', message: result.message };
}
