'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Search, ShoppingBag, Package, User } from 'lucide-react';
import { useCartCount } from '@/lib/cart-context';

const TABS = [
  { href: '/', label: 'Home', Icon: Home },
  { href: '/shop', label: 'Shop', Icon: Search },
  { href: '/cart', label: 'Cart', Icon: ShoppingBag },
  { href: '/orders', label: 'Orders', Icon: Package },
  { href: '/account', label: 'Account', Icon: User },
];

// Phone only: the floating glass bar of the app. The active page sits in a soft burgundy pill.
export default function BottomNav() {
  const pathname = usePathname();
  const { itemCount } = useCartCount();

  return (
    <nav
      aria-label="Pages"
      className="fixed z-50 inset-x-3 bottom-3 max-w-[420px] mx-auto h-[68px] rounded-[30px] lg:hidden
                 bg-surface/80 backdrop-blur-xl border border-border shadow-[0_6px_24px_rgba(0,0,0,0.10)]"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="flex items-center h-full px-1.5">
        {TABS.map(({ href, label, Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          const showBadge = label === 'Cart' && itemCount > 0;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={`flex-1 h-14 rounded-[26px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'bg-primary/10 text-brand' : 'text-text-tertiary hover:text-text-secondary'
              }`}
            >
              <span className="relative">
                <Icon size={22} strokeWidth={active ? 2.2 : 1.5} />
                {showBadge && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] rounded-full bg-primary text-white font-sans text-[10px] font-bold flex items-center justify-center px-1">
                    {itemCount > 99 ? '99+' : itemCount}
                  </span>
                )}
              </span>
              <span className="font-sans text-[10px] font-medium">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
