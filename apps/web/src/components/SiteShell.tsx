import Header from '@/components/Header';
import BottomNav from '@/components/BottomNav';
import { CartProvider } from '@/lib/cart-context';
import { WishlistProvider } from '@/lib/wishlist-context';
import { ThemeProvider } from '@/lib/theme-context';

// The shop's frame: header, page area and bottom bar, with the cart / wishlist / theme state they need.
// Every shop page gets it through the (site) layout, and the "page not found" page uses it too.
// The Coming Soon page is deliberately outside it.
export default function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <CartProvider>
        <WishlistProvider>
          <Header />
          <main className="flex-1 pb-20 lg:pb-0">
            {children}
          </main>
          <BottomNav />
        </WishlistProvider>
      </CartProvider>
    </ThemeProvider>
  );
}
