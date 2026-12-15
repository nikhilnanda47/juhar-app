import Link from 'next/link';
import { ArrowLeft, Check } from 'lucide-react';

const STEPS = ['Address', 'Review & Payment'];

// The top of the checkout pages: a back arrow and the two steps (Address, Review & Payment) as two circles joined by a line.
// The current step is filled burgundy, passed steps show a tick, steps to come are outlined and grey. Same as the app.
// The wordmark is in the site header above. Without `step` only the back arrow shows.
export default function CheckoutSteps({ step, backHref }: { step?: 1 | 2; backHref: string }) {
  return (
    <div className="mb-6 max-w-[520px] mx-auto">
      <Link href={backHref} aria-label="Back" className="inline-flex w-10 h-10 items-center text-brand lg:hidden">
        <ArrowLeft size={24} strokeWidth={1.75} />
      </Link>
      {step !== undefined && (
        <ol className="relative grid grid-cols-2 mt-1" aria-label={`Step ${step} of 2: ${STEPS[step - 1]}`}>
          <span aria-hidden className={`absolute top-[17px] left-1/4 right-1/4 h-0.5 ${step > 1 ? 'bg-primary' : 'bg-border'}`} />
          {STEPS.map((label, i) => {
            const n = i + 1;
            const done = n < step;
            const active = n === step;
            return (
              <li key={label} className="relative flex flex-col items-center gap-1.5">
                <span className={`w-9 h-9 rounded-full flex items-center justify-center font-sans text-body-md font-semibold ${
                  active || done ? 'bg-primary text-white' : 'bg-surface border-[1.5px] border-border text-text-secondary'
                }`}>
                  {done ? <Check size={16} strokeWidth={3} /> : n}
                </span>
                <span className={`font-sans text-label-md ${active ? 'text-brand font-semibold' : 'text-text-secondary'}`}>{label}</span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
