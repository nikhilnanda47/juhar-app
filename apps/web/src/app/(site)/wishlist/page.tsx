'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ProductImage from '@/components/ProductImage';
import { Heart, ArrowLeft, Grid3x3 } from 'lucide-react';
import { isLoggedIn, addToCart, getCart, formatPaise, referenceOf, messageOf } from '@/lib/api';
import { CART_CHANGED_EVENT } from '@/lib/cart-events';
import { useWishlist } from '@/lib/wishlist-context';
import ErrorReference from '@/components/ErrorReference';
import EmptyState from '@/components/EmptyState';
import EmptyWishlistArt from '@/components/art/EmptyWishlistArt';
import { useArtColors } from '@/components/art/useArtColors';
import { swatchColor } from '@/lib/color-swatch';

export default function WishlistPage() {
  const { loaded, items, toggleVariant, total, refreshWishlist } = useWishlist();
  const [addingId, setAddingId] = useState<string | null>(null);
  // Which of these are in the cart right now. It is read from the cart itself, so "Go to Cart" goes away
  // when the bag is emptied somewhere else (another tab, the bag page) instead of staying until reload.
  const [inBag, setInBag] = useState<Set<string>>(new Set());
  const [error, setError] = useState('');
  const [errorRef, setErrorRef] = useState(''); // the API's reference for the failed request
  const art = useArtColors();

  // Opening the page always asks again, so it is never older than the last time the customer looked
  useEffect(() => { refreshWishlist(); }, [refreshWishlist]);

  useEffect(() => {
    let alive = true;
    const readBag = () => {
      if (!isLoggedIn()) return;
      getCart().then((cart) => { if (alive) setInBag(new Set(cart.items.map((i) => i.variant.id))); }).catch(() => {});
    };
    readBag();
    window.addEventListener(CART_CHANGED_EVENT, readBag); // the bag changed here (add, remove, order placed)
    window.addEventListener('focus', readBag); // back from another tab or window
    document.addEventListener('visibilitychange', readBag);
    return () => {
      alive = false;
      window.removeEventListener(CART_CHANGED_EVENT, readBag);
      window.removeEventListener('focus', readBag);
      document.removeEventListener('visibilitychange', readBag);
    };
  }, []);

  // Wait for the answer instead of flashing "sign in" at someone who is already logged in
  if (!loaded) {
    return <div className="flex items-center justify-center min-h-[60vh]"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  const heartArt = <EmptyWishlistArt size={260} {...art} />;

  if (!isLoggedIn()) {
    return (
      <EmptyState
        art={heartArt}
        heading="Sign in to see your wishlist"
        message={total > 0
          ? `You have ${total} on your wishlist on this device. Sign in to keep ${total === 1 ? 'it' : 'them'} in your account.`
          : 'Sign in to save your favourite sarees.'}
        buttonLabel="Sign In"
        href="/account"
      />
    );
  }

  if (total === 0) {
    return (
      <EmptyState
        art={heartArt}
        heading="Your wishlist is empty"
        message="Save the sarees you love and find them here whenever you like."
        buttonLabel="Browse Sarees"
        href="/shop"
      />
    );
  }

  const handleAddToCart = async (variantId: string) => {
    setAddingId(variantId); setError(''); setErrorRef('');
    try {
      await addToCart(variantId, 1);
      setInBag((prev) => new Set(prev).add(variantId)); // the bag change event re-reads it too
    } catch (e) {
      // used to fail without a word
      setError(messageOf(e, 'Could not add this saree to your cart. Please try again.'));
      setErrorRef(referenceOf(e));
    }
    setAddingId(null);
  };

  return (
    <div className="page-container py-4 lg:py-10">
      <Link href="/account" aria-label="Back" className="inline-flex w-10 h-10 items-center text-brand lg:hidden"><ArrowLeft size={24} strokeWidth={1.75} /></Link>
      <h1 className="page-title text-[24px] lg:text-headline-xl">Wishlist</h1>
      <p className="font-sans text-body-md text-text-secondary mt-0.5 mb-5">{total} saved {total === 1 ? 'saree' : 'sarees'}</p>

      {error && (
        <div role="alert" className="mb-4">
          <p className="font-sans text-body-sm text-error">{error}</p>
          <ErrorReference id={errorRef} />
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 lg:gap-5">
        {items.map((item) => {
          const v = item.variant;
          const p = v.product;
          const off = v.compareAtPaise && v.compareAtPaise > v.pricePaise
            ? Math.round(((v.compareAtPaise - v.pricePaise) / v.compareAtPaise) * 100) : 0;
          const dot = v.color ? swatchColor(v.color) : null;
          const photo = (
            <div className="relative aspect-[4/3] bg-surface-container-low overflow-hidden">
              <ProductImage src={v.imageUrl} alt={p.title} />
              {off > 0 && (
                <span className="absolute top-2 left-2 px-2.5 py-1 rounded-full bg-primary text-white font-sans text-label-sm font-semibold">{off}% OFF</span>
              )}
            </div>
          );
          return (
            <div key={item.id} className="bg-surface rounded-xl border border-border overflow-hidden flex flex-col">
              <div className="relative">
                {/* a product that is no longer sold has no page to open */}
                {v.isListed ? <Link href={`/shop/${p.slug}`}>{photo}</Link> : photo}
                <button
                  onClick={() => toggleVariant(v.id, p.id)}
                  className="absolute top-2 right-2 w-9 h-9 rounded-full bg-surface/90 backdrop-blur flex items-center justify-center"
                  aria-label={`Remove ${p.title} from wishlist`}
                >
                  <Heart size={19} className="text-primary dark:text-[#D9909F] fill-primary dark:fill-[#D9909F]" strokeWidth={1.8} />
                </button>
              </div>
              <div className="p-3 flex flex-col flex-1">
                <p className="font-sans text-body-md text-text-primary font-medium line-clamp-2">{p.title}</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {!!p.fabric && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-surface-container-low font-sans text-label-sm text-text-secondary max-w-full">
                      <Grid3x3 size={12} strokeWidth={1.6} /><span className="truncate">{p.fabric}</span>
                    </span>
                  )}
                  {!!v.color && (
                    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full bg-surface-container-low font-sans text-label-sm text-text-secondary max-w-full">
                      <span className="w-2.5 h-2.5 rounded-full border border-border shrink-0" style={{ backgroundColor: dot ?? '#B5956B' }} /><span className="truncate">{v.color}</span>
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-1.5 mt-2">
                  <span className="font-sans text-[16px] font-bold text-text-primary">{formatPaise(v.pricePaise)}</span>
                  {off > 0 && <span className="font-sans text-body-sm text-text-tertiary line-through">{formatPaise(v.compareAtPaise as number)}</span>}
                </div>
                <div className="flex-1" />
                {!v.isAvailable ? (
                  <p className="font-sans text-label-md text-text-secondary font-semibold mt-3">{v.isListed ? 'Out of Stock' : 'No longer available'}</p>
                ) : inBag.has(v.id) ? (
                  <Link href="/cart" className="mt-3 h-11 rounded-full bg-primary text-white font-sans text-label-md font-semibold flex items-center justify-center">Go to Cart</Link>
                ) : (
                  <button onClick={() => handleAddToCart(v.id)} disabled={addingId === v.id}
                    className="mt-3 h-11 rounded-full border-[1.5px] border-primary dark:border-[#D9909F] text-brand font-sans text-label-md font-semibold disabled:opacity-60">
                    {addingId === v.id ? 'Adding...' : 'Add to Cart'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
