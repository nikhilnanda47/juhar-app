import { useEffect, useRef } from 'react';
import { CHECKOUT_SCRIPT_URL, failureMessage, type CheckoutOptions, type CheckoutResult } from '../services/razorpay';

// Browser version (Expo web): loads Razorpay's script and opens its checkout window over the page.
// It draws nothing itself.

type RazorpayAnswer = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string; error?: { description?: string } };

declare global {
  interface Window { Razorpay?: new (options: Record<string, unknown>) => { open(): void; on(event: string, cb: (r: RazorpayAnswer) => void): void }; }
}

function loadScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${CHECKOUT_SCRIPT_URL}"]`);
    const script = existing ?? Object.assign(document.createElement('script'), { src: CHECKOUT_SCRIPT_URL, async: true });
    script.addEventListener('load', () => resolve());
    script.addEventListener('error', () => reject(new Error('script')));
    if (!existing) document.body.appendChild(script);
  });
}

export default function RazorpayCheckout({ options, onResult }: {
  options: CheckoutOptions;
  onResult: (result: CheckoutResult) => void;
}) {
  const report = useRef(onResult);
  report.current = onResult;

  useEffect(() => {
    let cancelled = false;
    const fail = (message: string) => !cancelled && report.current({ type: 'error', message });
    loadScript().then(() => {
      if (cancelled || !window.Razorpay) return;
      try {
        const rzp = new window.Razorpay({
          ...options,
          handler: (r: RazorpayAnswer) => report.current({
            type: 'success',
            proof: { razorpay_order_id: r.razorpay_order_id, razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature },
          }),
          modal: { ondismiss: () => report.current({ type: 'dismiss' }) },
        });
        rzp.on('payment.failed', (r) => report.current({ type: 'failed', message: failureMessage(r?.error?.description) }));
        rzp.open();
      } catch {
        fail('The payment window could not be opened. Please try again.');
      }
    }).catch(() => fail('The payment window could not be loaded. Please check your internet connection and try again.'));
    return () => { cancelled = true; };
  }, [options]);

  return null;
}
