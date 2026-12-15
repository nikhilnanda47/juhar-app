'use client';

import { useEffect, useState } from 'react';
import { Check, ChevronDown, ShieldCheck } from 'lucide-react';
import CancelOrderArt from '@/components/art/CancelOrderArt';
import { useTheme } from '@/lib/theme-context';

export const CANCEL_REASONS = [
  'Changed my mind',
  'Ordered by mistake',
  'Found a better price elsewhere',
  'Delivery is taking too long',
  'Want to change the address, size or colour',
  'Other',
];

// "Cancel this order?": a sheet from the bottom on a phone, a window in the middle on a wide screen. An optional reason,
// what happens to the money (a refund only for an order paid online), and the two buttons. Same as the app's CancelOrderSheet.
export default function CancelOrderModal({ visible, prepaid, cancelling, error, onKeep, onConfirm }: {
  visible: boolean;
  prepaid: boolean;
  cancelling: boolean;
  error: string;
  onKeep: () => void;
  onConfirm: (reason: string) => void;
}) {
  const { isDark } = useTheme();
  const [reason, setReason] = useState('');
  const [open, setOpen] = useState(false);
  useEffect(() => { if (visible) { setReason(''); setOpen(false); } }, [visible]);
  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end lg:items-center justify-center" role="dialog" aria-modal="true" aria-label="Cancel this order?">
      <button className="absolute inset-0 bg-black/50" aria-label="Close" onClick={cancelling ? undefined : onKeep} />
      <div className="relative w-full lg:max-w-[460px] bg-surface rounded-t-[28px] lg:rounded-[28px] px-5 pt-3 pb-6 max-h-[92vh] overflow-y-auto">
        <div className="w-10 h-1 rounded-full bg-border mx-auto mb-4 lg:hidden" />
        <div className="flex justify-center [&>svg]:h-[90px] [&>svg]:w-auto">
          <CancelOrderArt size={90} color={isDark ? '#D9909F' : '#8B3A4A'} tint={isDark ? 'rgba(217,144,159,0.18)' : 'rgba(139,58,74,0.10)'} />
        </div>
        <h2 className="page-title text-[24px] text-center mt-3">Cancel this order?</h2>
        <p className="font-sans text-body-md text-text-secondary text-center mt-1.5">Are you sure you want to cancel your order? This action cannot be undone.</p>

        <p className="font-sans text-label-md font-semibold text-text-primary mt-5 mb-2">Reason for cancellation (optional)</p>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
          className="w-full h-12 px-4 rounded-xl border border-border flex items-center justify-between font-sans text-body-md">
          <span className={reason ? 'text-text-primary' : 'text-text-tertiary'}>{reason || 'Select a reason'}</span>
          <ChevronDown size={20} className={`text-text-secondary transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        {open && (
          <div className="mt-2 rounded-xl border border-border overflow-hidden" role="listbox">
            {CANCEL_REASONS.map((r, i) => (
              <button key={r} type="button" role="option" aria-selected={r === reason} onClick={() => { setReason(r); setOpen(false); }}
                className={`w-full px-4 py-3 flex items-center justify-between text-left font-sans text-body-md ${i > 0 ? 'border-t border-border' : ''} ${r === reason ? 'text-brand' : 'text-text-primary'}`}>
                {r}
                {r === reason && <Check size={18} strokeWidth={2.2} />}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center gap-3 rounded-xl bg-success/10 p-4 mt-4">
          <ShieldCheck size={30} className="text-success shrink-0" strokeWidth={1.5} />
          <div>
            <p className="font-sans text-title-sm text-success">{prepaid ? 'Refund Information' : 'Nothing to refund'}</p>
            <p className="font-sans text-body-sm text-text-secondary mt-0.5">
              {prepaid
                ? 'The amount you paid online will be refunded to your original payment method within 5–7 business days.'
                : 'This is a Cash on Delivery order, so you have not paid anything yet.'}
            </p>
          </div>
        </div>

        {error && <p role="alert" className="font-sans text-body-sm text-error mt-3">{error}</p>}

        <div className="space-y-3 mt-5">
          <button onClick={onKeep} disabled={cancelling} className="btn-primary w-full">Keep My Order</button>
          <button onClick={() => onConfirm(reason)} disabled={cancelling} className="btn-outline w-full">
            {cancelling ? 'Cancelling…' : 'Yes, Cancel Order'}
          </button>
        </div>
      </div>
    </div>
  );
}
