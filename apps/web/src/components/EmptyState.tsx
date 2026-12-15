import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, Plus } from 'lucide-react';

// The page for "nothing here yet" (empty Cart, Orders, Wishlist, Addresses): a picture, a serif heading, a line of text
// and one big pill button, centred, with a faint ikat band along the bottom. Same as the app's EmptyStateScreen.
export default function EmptyState({ art, heading, message, buttonLabel, href, buttonIcon = 'arrow' }: {
  art: ReactNode;
  heading: string;
  message: string;
  buttonLabel: string;
  href: string;
  buttonIcon?: 'arrow' | 'plus';
}) {
  return (
    <div className="page-container flex flex-col items-center justify-center text-center min-h-[62vh] py-8">
      <div className="[&>svg]:w-[220px] [&>svg]:h-[220px] lg:[&>svg]:w-[260px] lg:[&>svg]:h-[260px]">{art}</div>
      <h2 className="page-title text-[22px] lg:text-[26px] leading-snug mt-5">{heading}</h2>
      <p className="font-sans text-body-md text-text-secondary mt-2 max-w-[300px]">{message}</p>
      <Link href={href} className="btn-primary mt-6 w-full max-w-[360px] gap-2.5">
        {buttonIcon === 'plus' && <Plus size={20} strokeWidth={2} />}
        {buttonLabel}
        {buttonIcon === 'arrow' && <ArrowRight size={20} strokeWidth={2} />}
      </Link>
    </div>
  );
}
