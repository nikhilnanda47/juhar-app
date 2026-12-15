import Link from 'next/link';
import { Mail } from 'lucide-react';
import Wordmark from '@/components/Wordmark';
import { IkatBorder } from '@/components/IkatMotif';
import { LEGAL } from '@/lib/legal';

// The foot of every page: the wordmark and a line about the shop, three short lists of links (Shop, Help, Legal), the email
// address, and the copyright line, under a faint ikat border. No hooks, so shop pages and the information pages both use it.
const COLUMNS = [
  { title: 'Shop', links: [
    { href: '/shop', label: 'All Sarees' },
    { href: '/cart', label: 'Cart' },
    { href: '/orders', label: 'My Orders' },
    { href: '/wishlist', label: 'Wishlist' },
  ] },
  { title: 'Help', links: [
    { href: '/faq', label: 'FAQs' },
    { href: '/about', label: 'About JUHAR' },
    { href: `mailto:${LEGAL.email}`, label: 'Contact us' },
  ] },
  { title: 'Legal', links: [
    { href: '/privacy', label: 'Privacy Policy' },
    { href: '/terms', label: 'Terms of Service' },
    { href: '/data-deletion', label: 'Delete my data' },
  ] },
];

export default function SiteFooter({ showShopLinks = true }: { showShopLinks?: boolean }) {
  const columns = showShopLinks ? COLUMNS : COLUMNS.slice(1);
  return (
    <footer className={`mt-12 border-t border-border bg-surface-container-low/60 ${showShopLinks ? 'pb-32 lg:pb-10' : 'pb-10'}`}>
      <IkatBorder className="h-11" />
      <div className={`${showShopLinks ? 'px-4 md:px-6 lg:px-10 xl:px-16' : 'max-w-6xl mx-auto px-5 sm:px-6 lg:px-10'} pt-6 lg:pt-8 grid gap-8 grid-cols-2 lg:grid-cols-[1.5fr_repeat(3,1fr)]`}>
        <div className="col-span-2 lg:col-span-1">
          <Wordmark height={34} />
          <p className="font-sans text-body-md text-text-secondary mt-3 max-w-[300px]">Handwoven Sambalpuri sarees from Western Odisha, straight to your door.</p>
          <a href={`mailto:${LEGAL.email}`} className="inline-flex items-center gap-2 mt-3 font-sans text-body-md font-semibold text-brand">
            <Mail size={18} strokeWidth={1.7} /> {LEGAL.email}
          </a>
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="font-serif text-[16px] text-text-primary mb-3">{col.title}</h2>
            <ul className="space-y-2.5">
              {col.links.map((l) => (
                <li key={l.label}>
                  {l.href.startsWith('mailto:')
                    ? <a href={l.href} className="font-sans text-body-md text-text-secondary hover:text-brand">{l.label}</a>
                    : <Link href={l.href} className="font-sans text-body-md text-text-secondary hover:text-brand">{l.label}</Link>}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <p className={`${showShopLinks ? 'px-4 md:px-6 lg:px-10 xl:px-16' : 'max-w-6xl mx-auto px-5 sm:px-6 lg:px-10'} mt-8 font-sans text-body-sm text-text-tertiary`}>
        © {new Date().getFullYear()} {LEGAL.businessName || LEGAL.brand}. Handwoven Sambalpuri sarees.
      </p>
    </footer>
  );
}
