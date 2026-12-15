'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, ShoppingBag, User, Sun, Moon, Heart } from 'lucide-react';
import { useCartCount } from '@/lib/cart-context';
import { useTheme } from '@/lib/theme-context';
import { useWishlist } from '@/lib/wishlist-context';
import Wordmark from '@/components/Wordmark';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/shop', label: 'Shop' },
  { href: '/orders', label: 'Orders' },
];

const iconBtn = 'relative w-10 h-10 rounded-full flex items-center justify-center text-text-secondary hover:text-brand hover:bg-primary/5 transition-colors';

// The top of every page, like the app's top bar: the JUHAR wordmark and a heart for saved items.
// On a phone the wordmark sits in the middle (the bottom bar has the pages); on a wide screen it moves to the left
// with the page links in the middle and the icons on the right.
export default function Header() {
  const pathname = usePathname();
  const { itemCount } = useCartCount();
  const { isDark, toggleTheme } = useTheme();
  const { total: savedCount } = useWishlist();

  const heart = (
    <Link href="/wishlist" className={iconBtn} aria-label={savedCount > 0 ? `Saved items (${savedCount})` : 'Saved items'}>
      <Heart size={20} strokeWidth={1.6} className={pathname.startsWith('/wishlist') ? 'fill-primary text-primary' : ''} />
      {savedCount > 0 && (
        <span className="absolute top-0 right-0 min-w-[16px] h-4 rounded-full bg-primary text-white font-sans text-[10px] font-bold flex items-center justify-center px-1">
          {savedCount > 99 ? '99+' : savedCount}
        </span>
      )}
    </Link>
  );

  const theme = (
    <button onClick={toggleTheme} className={iconBtn} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
      {isDark ? <Sun size={19} strokeWidth={1.6} /> : <Moon size={19} strokeWidth={1.6} />}
    </button>
  );

  return (
    <header className="sticky top-0 z-50 bg-background/90 backdrop-blur-xl">
      {/* phone: theme switch, wordmark in the middle, heart */}
      <div className="lg:hidden h-16 px-3 grid grid-cols-[1fr_auto_1fr] items-center">
        <div className="justify-self-start">{theme}</div>
        <Wordmark height={32} />
        <div className="justify-self-end">{heart}</div>
      </div>

      {/* wide screen */}
      <div className="hidden lg:flex h-[72px] px-10 xl:px-16 items-center justify-between border-b border-border">
        <Wordmark height={38} />
        <nav className="flex items-center gap-9" aria-label="Main">
          {NAV_LINKS.map((link) => {
            const active = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`font-sans text-body-lg transition-colors hover:text-brand ${active ? 'text-brand font-semibold' : 'text-text-secondary'}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-1.5">
          {theme}
          <Link href="/shop?focus=search" className={iconBtn} aria-label="Search"><Search size={20} strokeWidth={1.6} /></Link>
          {heart}
          <Link href="/cart" className={iconBtn} aria-label="Bag">
            <ShoppingBag size={20} strokeWidth={1.6} />
            {itemCount > 0 && (
              <span className="absolute top-0 right-0 min-w-[16px] h-4 rounded-full bg-primary text-white font-sans text-[10px] font-bold flex items-center justify-center px-1">
                {itemCount > 99 ? '99+' : itemCount}
              </span>
            )}
          </Link>
          <Link href="/account" className={iconBtn} aria-label="Account"><User size={20} strokeWidth={1.6} /></Link>
        </div>
      </div>
    </header>
  );
}
