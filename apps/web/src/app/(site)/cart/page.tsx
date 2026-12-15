'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Heart, Trash2, Minus, Plus, Truck, ArrowRight, Info, Tag, CalendarDays } from 'lucide-react';
import { loadToken, getCart, getProductBySlug, updateCartItem, removeCartItem, formatPaise, type CartResponse } from '@/lib/api';
import { readLocalCart, saveLocalCart, type LocalCartItem } from '@/lib/cart-events';
import { remainingForFreeShipping, shippingFor, shippingProgressPercent, useShippingRule } from '@/lib/shipping';
import { useWishlist } from '@/lib/wishlist-context';
import ProductImage from '@/components/ProductImage';
import EmptyState from '@/components/EmptyState';
import EmptyCartArt from '@/components/art/EmptyCartArt';
import { useArtColors } from '@/components/art/useArtColors';
import { DEFAULT_DELIVERY_DAYS, formatDeliveryRange } from '@/lib/delivery-dates';


const getLocalCart = readLocalCart;

function localToCartResponse(items: LocalCartItem[]): CartResponse {
  const cartItems = items.map((item) => ({
    id: `local-${item.variantId}`,
    variant: {
      id: item.variantId, sku: item.sku, name: item.variantName,
      color: item.color, pricePaise: item.pricePaise,
      compareAtPaise: item.compareAtPaise, available: item.available,
      productId: item.productId, productTitle: item.productTitle, productSlug: item.productSlug, imageUrl: item.imageUrl ?? null,
    },
    quantity: item.quantity,
    lineTotalPaise: item.pricePaise * item.quantity,
    isAvailable: item.available > 0,
  }));
  return {
    items: cartItems,
    subtotalPaise: cartItems.reduce((s, i) => s + i.lineTotalPaise, 0),
    itemCount: cartItems.reduce((s, i) => s + i.quantity, 0),
  };
}

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [updating, setUpdating] = useState<string | null>(null);
  const [wishlistBusy, setWishlistBusy] = useState<Set<string>>(new Set());
  const { rule, loaded: ruleLoaded } = useShippingRule();
  const { isSaved, toggleVariant } = useWishlist();
  const art = useArtColors();
  const [shippingInfoOpen, setShippingInfoOpen] = useState(false);

  const handleWishlistToggle = async (item: CartResponse['items'][number]) => {
    const variantId = item.variant.id;
    if (wishlistBusy.has(variantId)) return;
    setWishlistBusy((prev) => new Set(prev).add(variantId));
    try {
      // The heart on the shop card is per saree, so a save needs to know which saree this colour is from.
      // Bags saved before the bag carried it look it up by the saree's page address.
      const productId = item.variant.productId || (await getProductBySlug(item.variant.productSlug)).id;
      // "Move to Wishlist": save the colour (if it is not saved yet), then take it out of the cart. If the save fails it stays in the cart.
      if (!isSaved(variantId)) await toggleVariant(variantId, productId);
      await handleRemove(item.id);
    } catch { /* could not look it up: nothing was saved, the heart stays as it was */ }
    setWishlistBusy((prev) => { const next = new Set(prev); next.delete(variantId); return next; });
  };

  useEffect(() => { load(); }, []);

  const load = async () => {
    const hasToken = loadToken();
    setLoggedIn(hasToken);
    try {
      if (hasToken) setCart(await getCart());
      else setCart(localToCartResponse(getLocalCart()));
    } catch { setCart({ items: [], subtotalPaise: 0, itemCount: 0 }); }
    setLoading(false);
  };

  const handleUpdateQty = async (itemId: string, newQty: number) => {
    setUpdating(itemId);
    try {
      if (loggedIn) {
        setCart(newQty <= 0 ? await removeCartItem(itemId) : await updateCartItem(itemId, newQty));
      } else {
        const variantId = itemId.replace('local-', '');
        let items = getLocalCart();
        if (newQty <= 0) items = items.filter((c) => c.variantId !== variantId);
        else { const item = items.find((c) => c.variantId === variantId); if (item) item.quantity = newQty; }
        saveLocalCart(items);
        setCart(localToCartResponse(items));
      }
    } catch {}
    setUpdating(null);
  };

  const handleRemove = async (itemId: string) => {
    setUpdating(itemId);
    try {
      if (loggedIn) setCart(await removeCartItem(itemId));
      else {
        const variantId = itemId.replace('local-', '');
        const items = getLocalCart().filter((c) => c.variantId !== variantId);
        saveLocalCart(items);
        setCart(localToCartResponse(items));
      }
    } catch {}
    setUpdating(null);
  };

  if (loading || !ruleLoaded) return <div className="flex items-center justify-center min-h-[60vh]"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  if (!cart || cart.items.length === 0) {
    return (
      <EmptyState
        art={<EmptyCartArt size={260} {...art} basketFill="rgba(255,255,255,0.75)" />}
        heading="Your cart is empty"
        message="Explore our collections and find a saree you'll love."
        buttonLabel="Start Shopping"
        href="/shop"
      />
    );
  }

  // null = the shipping rule could not be loaded; show "at checkout" instead of guessing
  const shippingPaise = rule ? shippingFor(cart.subtotalPaise, rule) : null;
  const totalPaise = cart.subtotalPaise + (shippingPaise ?? 0);
  const freeShippingMet = shippingPaise === 0;
  const shippingProgress = rule ? shippingProgressPercent(cart.subtotalPaise, rule) : 0;
  const totalSavings = cart.items.reduce((sum, item) => {
    const compare = item.variant.compareAtPaise || item.variant.pricePaise;
    return sum + (compare - item.variant.pricePaise) * item.quantity;
  }, 0) + (rule && shippingPaise === 0 ? rule.flatPaise : 0); // free shipping saves the flat charge
  const itemsLabel = `${cart.itemCount} ${cart.itemCount === 1 ? 'item' : 'items'}`;
  const delivery = formatDeliveryRange(new Date(), DEFAULT_DELIVERY_DAYS.min, DEFAULT_DELIVERY_DAYS.max);

  return (
    <div className="page-container pb-8 lg:grid lg:grid-cols-[1fr_400px] lg:gap-8 lg:py-8">
      <div>
        <h1 className="page-title text-[24px] mb-4 pt-2 lg:pt-0">Cart ({cart.itemCount})</h1>

        {/* Free shipping meter */}
        {rule && (
          <div className="rounded-xl bg-accent/10 p-4 mb-4">
            <div className="flex items-center gap-3">
              <Truck size={30} className="text-brand shrink-0" strokeWidth={1.4} />
              <p className="font-sans text-body-md text-text-primary">
                {freeShippingMet
                  ? 'Free shipping unlocked!'
                  : <>Add <b>{formatPaise(remainingForFreeShipping(cart.subtotalPaise, rule))}</b> more to unlock free shipping.</>}
              </p>
            </div>
            <div className="w-full h-2 bg-surface rounded-full overflow-hidden mt-3">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${Math.max(shippingProgress, 3)}%` }} />
            </div>
            <div className="flex justify-between mt-2 font-sans text-label-sm text-text-secondary">
              <span>{formatPaise(cart.subtotalPaise)} / {formatPaise(rule.freeAbovePaise)}</span>
              <span>Free Shipping at {formatPaise(rule.freeAbovePaise)}</span>
            </div>
          </div>
        )}

        {/* Items */}
        {cart.items.map((item) => {
          const hasCompare = !!item.variant.compareAtPaise && item.variant.compareAtPaise > item.variant.pricePaise;
          return (
            <div key={item.id} className="card mb-3">
              <div className="flex gap-3">
                <Link href={`/shop/${item.variant.productSlug}`} className="relative w-24 h-32 rounded-xl bg-surface-container-low overflow-hidden shrink-0">
                  <ProductImage src={item.variant.imageUrl} alt={item.variant.productTitle} />
                </Link>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between gap-2">
                    <Link href={`/shop/${item.variant.productSlug}`} className="font-serif text-[17px] leading-snug text-text-primary line-clamp-2">{item.variant.productTitle}</Link>
                    <button onClick={() => handleRemove(item.id)} aria-label={`Remove ${item.variant.productTitle}`} className="shrink-0 h-7">
                      <Trash2 size={20} className="text-brand" strokeWidth={1.6} />
                    </button>
                  </div>
                  <p className="font-sans text-body-sm text-text-secondary mt-1">
                    {[item.variant.color ? `Colour: ${item.variant.color}` : null, item.variant.name].filter(Boolean).join(' • ')}
                  </p>
                  <div className="flex items-baseline gap-2 mt-1.5">
                    <span className="font-sans text-[18px] font-bold text-text-primary">{formatPaise(item.variant.pricePaise)}</span>
                    {hasCompare && <span className="font-sans text-body-sm text-text-tertiary line-through">{formatPaise(item.variant.compareAtPaise!)}</span>}
                  </div>
                  {item.isAvailable ? (
                    <p className="flex items-center gap-1.5 font-sans text-body-sm text-text-secondary mt-1.5">
                      <CalendarDays size={14} strokeWidth={1.6} /> Estimated delivery: {delivery}
                    </p>
                  ) : (
                    <p className="font-sans text-body-sm text-error font-semibold mt-1.5">Out of stock</p>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                <div className="flex items-center border border-border rounded-full">
                  <button className="w-10 h-9 flex items-center justify-center" aria-label="Decrease quantity"
                    onClick={() => handleUpdateQty(item.id, item.quantity - 1)} disabled={updating === item.id}>
                    <Minus size={14} className="text-text-primary" />
                  </button>
                  <span className="w-8 text-center font-sans text-body-md font-semibold">{updating === item.id ? '…' : item.quantity}</span>
                  <button className="w-10 h-9 flex items-center justify-center" aria-label="Increase quantity"
                    onClick={() => handleUpdateQty(item.id, item.quantity + 1)} disabled={updating === item.id}>
                    <Plus size={14} className="text-text-primary" />
                  </button>
                </div>
                <button onClick={() => handleWishlistToggle(item)} disabled={wishlistBusy.has(item.variant.id)}
                  className="flex items-center gap-1.5 text-brand disabled:opacity-50">
                  <Heart size={16} strokeWidth={1.6} />
                  <span className="font-sans text-body-sm font-semibold">Move to Wishlist</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Price details (beside the list on a wide screen, below it on a phone) */}
      <div className="lg:sticky lg:top-24 lg:self-start lg:pt-11">
        <div className="card">
          <h3 className="font-serif text-[18px] text-text-primary mb-3">Price Details</h3>
          <div className="flex justify-between mb-2.5">
            <span className="font-sans text-body-md text-text-secondary">Subtotal <span className="text-body-sm">({itemsLabel})</span></span>
            <span className="font-sans text-body-md text-text-primary">{formatPaise(cart.subtotalPaise)}</span>
          </div>
          <div className="flex justify-between mb-2.5">
            <span className="font-sans text-body-md text-text-secondary flex items-center gap-1.5">
              Shipping
              <button onClick={() => setShippingInfoOpen((v) => !v)} aria-label="About shipping charges" aria-expanded={shippingInfoOpen}>
                <Info size={16} className="text-brand" strokeWidth={1.8} />
              </button>
            </span>
            <span className={`font-sans text-body-md ${shippingPaise === 0 ? 'text-success font-semibold' : 'text-text-primary'}`}>
              {shippingPaise === null ? 'At checkout' : shippingPaise === 0 ? 'FREE' : formatPaise(shippingPaise)}
            </span>
          </div>
          {shippingInfoOpen && (
            <p className="font-sans text-body-sm text-text-secondary mb-2.5">
              {rule
                ? `Delivery is free on orders of ${formatPaise(rule.freeAbovePaise)} or more. Below that it is ${formatPaise(rule.flatPaise)}.`
                : 'The delivery charge is shown at checkout.'}
            </p>
          )}
          <div className="h-px bg-border my-3" />
          <div className="flex justify-between items-start">
            <div>
              <p className="font-sans text-title-sm text-text-primary">Total Payable</p>
              <p className="font-sans text-body-sm text-text-tertiary">{shippingPaise === null ? 'Shipping is added at checkout' : 'Inclusive of all taxes'}</p>
            </div>
            <span className="font-sans text-[22px] font-bold text-text-primary">{formatPaise(totalPaise)}</span>
          </div>
        </div>

        {totalSavings > 0 && (
          <div className="flex items-center gap-2.5 rounded-xl bg-success/10 text-success p-3 mt-3">
            <Tag size={20} strokeWidth={1.6} />
            <span className="font-sans text-body-md">You&apos;re saving {formatPaise(totalSavings)} on this order.</span>
          </div>
        )}

        <button
          onClick={() => {
            if (!loggedIn) { router.push('/account'); return; }
            router.push('/checkout/address');
          }}
          className="btn-primary w-full mt-4 gap-2.5"
        >
          Proceed to Checkout · {formatPaise(totalPaise)}
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
}
