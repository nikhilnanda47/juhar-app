'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Share2,
  CheckCircle,
  Zap,
  Package,
  RefreshCw,
  Banknote,
  ShieldCheck,
  MapPin,
  Search,
  Sparkles,
  ChevronDown,
  FileText,
  Info,
  Droplets,
  Truck,
  type LucideIcon,
} from 'lucide-react';
import { getProductBySlug, getProducts, formatPaise, isLoggedIn, addToCart, checkDelivery, referenceOf, type DeliveryCheck, type Product, type ProductVariant, messageOf } from '@/lib/api';
import ErrorReference from '@/components/ErrorReference';
import LoadFailed from '@/components/LoadFailed';
import StatusPage from '@/components/StatusPage';
import ProductImage from '@/components/ProductImage';
import { firstPhotoIndexOfVariant, stepPhoto, thumbnailForVariant } from '@/lib/photos';
import { describeLoadFailure, type LoadFailure } from '@/lib/load-failure';
import { useWishlist } from '@/lib/wishlist-context';
import { readLocalCart, saveLocalCart } from '@/lib/cart-events';
import { shareProduct } from '@/lib/share';
import ProductReviews from '@/components/ProductReviews';
import ProductCard from '@/components/ProductCard';

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [failure, setFailure] = useState<LoadFailure | null>(null); // why the saree could not be loaded
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [addingToCart, setAddingToCart] = useState(false);
  const [cartError, setCartError] = useState('');
  const [cartErrorRef, setCartErrorRef] = useState(''); // the API's reference for the failed request
  const [addedToCart, setAddedToCart] = useState(false);
  const { loaded: wishlistLoaded, isSaved, savedVariantOf, toggleVariant } = useWishlist();
  const pickedVariant = useRef(false); // true once the customer chose a colour themselves
  const [pinCode, setPinCode] = useState('');
  // The delivery answer for the PIN code typed above. It belongs to that PIN code only: typing again clears it.
  const [delivery, setDelivery] = useState<DeliveryCheck | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);
  const [pinError, setPinError] = useState('');
  const [pinErrorRef, setPinErrorRef] = useState('');
  const pinRequest = useRef(0); // only the newest question may show its answer
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [photoIndex, setPhotoIndex] = useState(0); // which photo of the gallery is showing
  const swipeStart = useRef<number | null>(null);
  const [showToast, setShowToast] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({}); // which folding rows are open (none to start with)
  const toggle = (k: string) => setOpen((o) => ({ ...o, [k]: !o[k] }));
  const [shareNote, setShareNote] = useState(''); // a short message after Share: "Link copied" or what went wrong
  const shareTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadProduct = useCallback(async () => {
    if (!slug) return;
    setFailure(null);
    try {
      const p = await getProductBySlug(slug);
      pickedVariant.current = false;
      setProduct(p);
      setSelectedVariant(p.variants[0] || null);
      // Fetch related
      getProducts({ limit: '4', sortBy: 'newest' }).then(d => {
        setRelatedProducts(d.items.filter(item => item.slug !== slug).slice(0, 4));
      }).catch(() => {});
    } catch (e) {
      setProduct(null);
      setFailure(describeLoadFailure(e));
    }
  }, [slug]);

  useEffect(() => { loadProduct(); }, [loadProduct]);

  // Arriving from a saved item (or a heart on the shop): open on the colour that is saved, so the
  // heart reads "saved" instead of showing another colour as not saved
  useEffect(() => {
    if (!product || !wishlistLoaded || pickedVariant.current) return;
    const savedId = savedVariantOf(product.id);
    const variant = savedId ? product.variants.find((v) => v.id === savedId) : null;
    if (variant) setSelectedVariant(variant);
  }, [product, wishlistLoaded, savedVariantOf]);

  // A new saree opens on its first photo; picking a colour that has its own photo shows it
  const photos = (product?.media ?? []).filter((m) => m.type === 'image');
  useEffect(() => { setPhotoIndex(0); }, [slug]);
  useEffect(() => {
    const own = firstPhotoIndexOfVariant(photos, selectedVariant?.id);
    if (own >= 0) setPhotoIndex(own);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- photos only changes with the product, which the variant follows
  }, [selectedVariant?.id]);

  // Reset addedToCart when slug changes (navigating to different product)
  useEffect(() => {
    setAddedToCart(false);
  }, [slug]);

  // Share this saree: the browser's share sheet on a phone, otherwise the link is copied
  const onShare = async () => {
    if (!product) return;
    const { outcome, url } = await shareProduct(product);
    if (outcome === 'shared' || outcome === 'cancelled') return;
    setShareNote(outcome === 'copied' ? 'Link copied' : `Could not copy the link. It is ${url}`);
    if (shareTimer.current) clearTimeout(shareTimer.current);
    shareTimer.current = setTimeout(() => setShareNote(''), outcome === 'copied' ? 2500 : 8000);
  };

  // Ask the API whether we deliver to the PIN code typed in (the same rule checkout holds to)
  const askDelivery = async () => {
    if (pinCode.length !== 6 || checkingPin) return;
    const mine = ++pinRequest.current;
    setCheckingPin(true); setPinError(''); setPinErrorRef(''); setDelivery(null);
    try {
      const answer = await checkDelivery(pinCode);
      if (mine === pinRequest.current) setDelivery(answer);
    } catch (e) {
      if (mine === pinRequest.current) {
        setPinError(messageOf(e, 'Could not check this PIN code right now. Please try again.'));
        setPinErrorRef(referenceOf(e));
      }
    } finally {
      if (mine === pinRequest.current) setCheckingPin(false);
    }
  };

  const handleAddToCart = async () => {
    if (!selectedVariant || !product) return;
    setAddingToCart(true);
    setCartError(''); setCartErrorRef('');
    try {
      if (isLoggedIn()) {
        await addToCart(selectedVariant.id, 1);
      } else {
        const localCart = readLocalCart();
        const existing = localCart.find((c) => c.variantId === selectedVariant.id);
        if (existing) { existing.quantity += 1; }
        else {
          localCart.push({
            variantId: selectedVariant.id, quantity: 1,
            productId: product.id, productTitle: product.title, productSlug: product.slug,
            variantName: selectedVariant.name, color: selectedVariant.color,
            sku: selectedVariant.sku, pricePaise: selectedVariant.pricePaise,
            compareAtPaise: selectedVariant.compareAtPaise, available: selectedVariant.available,
            imageUrl: thumbnailForVariant(photos, selectedVariant.id), // so the cart shows the photo without asking again
          });
        }
        saveLocalCart(localCart);
      }
      setAddedToCart(true);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    } catch (e) {
      // used to fail without a word: say so, with the reference for support
      setCartError(messageOf(e, 'Could not add this saree to your cart. Please try again.'));
      setCartErrorRef(referenceOf(e));
    }
    setAddingToCart(false);
  };

  // A saree that does not exist (a removed one, or an old shared link), or one that could not be loaded
  if (!product && failure?.kind === 'not_found') {
    return (
      <StatusPage
        icon={<Search size={36} strokeWidth={1.5} />}
        title="This saree is not available"
        actions={<Link href="/shop" className="btn-primary px-8">Continue shopping</Link>}
      >
        It may have been sold out and taken down, or the link may be old. Have a look at the rest of the collection.
      </StatusPage>
    );
  }
  if (!product && failure) return <LoadFailed failure={failure} onRetry={loadProduct} />;

  if (!product) {
    return <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>;
  }

  const stock = selectedVariant?.available ?? 0;
  const discount = selectedVariant?.compareAtPaise && selectedVariant.compareAtPaise > selectedVariant.pricePaise
    ? Math.round((1 - selectedVariant.pricePaise / selectedVariant.compareAtPaise) * 100)
    : null;
  const saved = !!selectedVariant && isSaved(selectedVariant.id);
  const saveThis = () => { if (selectedVariant && product) toggleVariant(selectedVariant.id, product.id); };

  const detailRows = [
    ['Fabric', product.fabric],
    ['Weave Method', product.weaveMethod],
    ['Origin', product.origin],
    ['Length', product.length],
    ['Width', product.width],
    ['Weight', product.weight],
    ['Occasion', product.occasion?.join(', ')],
    ['Blouse Piece', product.blousePiece],
  ].filter(([, v]) => v) as [string, string][];

  // The two buttons, used in the sticky bar (phone) and inline (desktop)
  const buyNow = async () => {
    if (addedToCart) { router.push('/cart'); return; }
    await handleAddToCart();
  };
  const actionButtons = (
    <div className="flex gap-3 w-full">
      {addedToCart ? (
        <Link href="/cart" className="btn-outline flex-1">Go to Cart</Link>
      ) : (
        <button onClick={handleAddToCart} disabled={stock <= 0 || addingToCart} className="btn-outline flex-1">
          {addingToCart ? 'Adding...' : 'Add to Cart'}
        </button>
      )}
      <button onClick={buyNow} disabled={stock <= 0 || addingToCart} className="btn-primary flex-1">
        {stock > 0 ? 'Buy Now' : 'Out of Stock'}
      </button>
    </div>
  );

  return (
    <>
      {shareNote && (
        <div role="status" className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-toast-bg text-white px-5 py-3 rounded-xl shadow-lg text-sm font-semibold max-w-[90vw] break-words">
          {shareNote}
        </div>
      )}
      {showToast && (
        <div role="status" className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-success text-white px-5 py-3 rounded-full shadow-lg flex items-center gap-2 text-body-md font-semibold">
          <CheckCircle size={18} strokeWidth={2.2} />
          Added to your cart
        </div>
      )}

      <div className="page-container pb-40 lg:pb-12">
        <div className="hidden lg:flex items-center gap-2 py-4 font-sans text-body-sm text-text-tertiary">
          <Link href="/" className="hover:text-primary">Home</Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-primary">Shop</Link>
          <span>/</span>
          <span className="text-text-primary">{product.title}</span>
        </div>

        {/* phone: back / heart / share row (the wordmark is in the site header above) */}
        <div className="lg:hidden flex items-center justify-between py-2">
          <button onClick={() => router.back()} aria-label="Back" className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center">
            <ChevronLeft size={20} className="text-text-primary" />
          </button>
          <div className="flex gap-2">
            <button onClick={saveThis} aria-label="Save this colour" aria-pressed={saved} className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center">
              <Heart size={18} className={saved ? 'text-primary fill-primary' : 'text-text-secondary'} strokeWidth={1.6} />
            </button>
            <button onClick={onShare} aria-label="Share this saree" className="w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center">
              <Share2 size={18} className="text-text-secondary" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        <div className="lg:grid lg:grid-cols-[1fr_1fr] xl:grid-cols-[55%_45%] lg:gap-12 lg:items-start">
          {/* Photos */}
          <div className="lg:sticky lg:top-24">
            <div
              className="relative aspect-[16/11] sm:aspect-[4/3] lg:aspect-[4/5] rounded-2xl overflow-hidden bg-surface-container-low"
              onTouchStart={(e) => { swipeStart.current = e.touches[0].clientX; }}
              onTouchEnd={(e) => {
                if (swipeStart.current === null || photos.length < 2) return;
                const moved = e.changedTouches[0].clientX - swipeStart.current;
                swipeStart.current = null;
                if (Math.abs(moved) > 40) setPhotoIndex((i) => stepPhoto(i, photos.length, moved < 0 ? 1 : -1));
              }}
            >
              <ProductImage key={photos[photoIndex]?.id} src={photos[photoIndex]?.url} alt={photos[photoIndex]?.altText || product.title} eager />
              {photos.length > 1 && (
                <>
                  <button type="button" aria-label="Previous photo" onClick={() => setPhotoIndex((i) => stepPhoto(i, photos.length, -1))}
                    className="hidden lg:flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-surface/80 backdrop-blur items-center justify-center hover:bg-surface transition-colors">
                    <ChevronLeft size={20} className="text-text-primary" />
                  </button>
                  <button type="button" aria-label="Next photo" onClick={() => setPhotoIndex((i) => stepPhoto(i, photos.length, 1))}
                    className="hidden lg:flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-surface/80 backdrop-blur items-center justify-center hover:bg-surface transition-colors">
                    <ChevronRight size={20} className="text-text-primary" />
                  </button>
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5" role="tablist" aria-label="Photos">
                    {photos.map((m, i) => (
                      <button key={m.id} type="button" role="tab" aria-selected={i === photoIndex} aria-label={`Photo ${i + 1} of ${photos.length}`}
                        onClick={() => setPhotoIndex(i)}
                        className={`h-2 rounded-full transition-all ${i === photoIndex ? 'w-5 bg-primary' : 'w-2 bg-surface/80'}`} />
                    ))}
                  </div>
                </>
              )}
              <div className="hidden lg:flex absolute top-4 right-4 gap-2">
                <button onClick={saveThis} aria-label="Save this colour" aria-pressed={saved}
                  className="w-10 h-10 rounded-full bg-surface/85 backdrop-blur flex items-center justify-center hover:bg-surface transition-colors">
                  <Heart size={20} className={saved ? 'text-primary fill-primary' : 'text-text-secondary'} strokeWidth={1.6} />
                </button>
                <button onClick={onShare} aria-label="Share this saree" className="w-10 h-10 rounded-full bg-surface/85 backdrop-blur flex items-center justify-center hover:bg-surface transition-colors">
                  <Share2 size={20} className="text-text-secondary" strokeWidth={1.6} />
                </button>
              </div>
            </div>
            {photos.length > 1 && (
              <div className="flex gap-2.5 mt-3 overflow-x-auto" role="tablist" aria-label="Photo thumbnails">
                {photos.map((m, i) => (
                  <button key={m.id} type="button" role="tab" aria-selected={i === photoIndex} aria-label={`Show photo ${i + 1}`} onClick={() => setPhotoIndex(i)}
                    className={`relative shrink-0 w-[68px] h-[68px] rounded-xl bg-surface-container-low overflow-hidden border-2 transition-all ${i === photoIndex ? 'border-primary dark:border-[#D9909F]' : 'border-transparent hover:border-border'}`}>
                    <ProductImage src={m.thumbnailUrl || m.url} alt={m.altText || `${product.title}, photo ${i + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Information */}
          <div className="mt-5 lg:mt-0">
            <h1 className="page-title text-[26px] lg:text-headline-xl leading-tight">{product.title}</h1>
            {(product.fabric || product.weaveMethod) && (
              <p className="font-sans text-body-md text-text-secondary mt-1">
                {[product.fabric, product.weaveMethod].filter(Boolean).join('  |  ')}
              </p>
            )}

            {selectedVariant && (
              <div className="flex flex-wrap items-center gap-3 mt-4">
                <span className="font-sans text-[28px] font-bold text-text-primary tracking-tight">{formatPaise(selectedVariant.pricePaise)}</span>
                {discount !== null && selectedVariant.compareAtPaise && (
                  <>
                    <span className="font-sans text-body-lg text-text-tertiary line-through">{formatPaise(selectedVariant.compareAtPaise)}</span>
                    <span className="badge bg-success/15 text-success text-label-md font-semibold">{discount}% OFF</span>
                  </>
                )}
              </div>
            )}
            <p className="font-sans text-body-sm text-text-tertiary mt-1">Inclusive of all taxes</p>
            {stock > 0 && stock <= 3 && (
              <div className="inline-flex items-center gap-1 mt-3 px-3 py-1 rounded-full bg-error/10">
                <Zap size={12} className="text-error" />
                <span className="font-sans text-label-sm text-error font-semibold">Only {stock} left</span>
              </div>
            )}

            {/* Four promises */}
            <div className="grid grid-cols-4 gap-2 mt-5 text-center">
              {[
                { icon: Sparkles, label: 'Handloom Fabric' },
                { icon: ShieldCheck, label: 'Authentic Product' },
                { icon: Package, label: 'Hand-packed with care' },
                { icon: RefreshCw, label: 'Easy returns' },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex flex-col items-center gap-1.5">
                  <span className="w-11 h-11 rounded-full bg-primary/10 text-brand flex items-center justify-center"><Icon size={20} strokeWidth={1.6} /></span>
                  <span className="font-sans text-label-sm text-text-secondary leading-tight">{label}</span>
                </div>
              ))}
            </div>

            {/* Colour swatches: each colour shows its own photo */}
            {product.variants.length > 1 && (
              <div className="mt-6">
                <p className="font-sans text-title-sm text-text-primary mb-3">
                  Colour <span className="text-text-secondary font-normal">— {selectedVariant?.color || selectedVariant?.name}</span>
                </p>
                <div className="flex flex-wrap gap-3">
                  {product.variants.map((v) => {
                    const thumb = thumbnailForVariant(photos, v.id);
                    const on = selectedVariant?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        onClick={() => { pickedVariant.current = true; setSelectedVariant(v); }}
                        className={`relative w-14 h-14 rounded-xl overflow-hidden border-2 transition-all ${on ? 'border-primary dark:border-[#D9909F]' : 'border-border hover:border-text-tertiary'}`}
                        style={{ backgroundColor: v.color || '#D5CFC9' }}
                        aria-label={v.color || v.name || 'Colour'}
                        aria-pressed={on}
                        title={v.color || v.name || undefined}
                      >
                        {thumb && <ProductImage src={thumb} alt="" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Check Delivery */}
            <div className="mt-6 rounded-xl bg-accent/10 p-4">
              <p className="font-sans text-title-sm text-text-primary mb-3 flex items-center gap-2">
                <MapPin size={16} className="text-brand" strokeWidth={1.8} />
                Check Delivery
              </p>
              <div className="flex gap-2">
                <div className="flex-1 min-w-0 lg:max-w-[260px] h-12 bg-surface rounded-xl border border-border flex items-center px-4 focus-within:border-primary">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={pinCode}
                    onChange={(e) => { setPinCode(e.target.value.replace(/\D/g, '')); pinRequest.current++; setDelivery(null); setPinError(''); setPinErrorRef(''); setCheckingPin(false); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') askDelivery(); }}
                    aria-label="PIN code to check delivery for"
                    placeholder="Enter PIN code"
                    maxLength={6}
                    className="flex-1 min-w-0 bg-transparent font-sans text-body-md outline-none"
                  />
                  <button onClick={askDelivery} disabled={pinCode.length < 6 || checkingPin}
                    className="font-sans text-label-md font-semibold text-brand disabled:opacity-40">
                    {checkingPin ? 'Checking...' : delivery ? 'Change' : 'Check'}
                  </button>
                </div>
              </div>
              {delivery?.serviceable && delivery.days && (
                <div className="mt-3 space-y-1.5" role="status">
                  <div className="flex items-center gap-2 text-success">
                    <CheckCircle size={16} strokeWidth={2} />
                    <span className="font-sans text-body-md font-semibold">Delivery available</span>
                  </div>
                  <p className="font-sans text-body-md text-text-primary">Estimated delivery: {delivery.days.min}–{delivery.days.max} days</p>
                  {delivery.codAvailable && <p className="font-sans text-body-md text-text-secondary">Cash on Delivery available</p>}
                </div>
              )}
              {delivery && !delivery.serviceable && <p className="mt-3 font-sans text-body-md text-error" role="status">{delivery.message}</p>}
              {pinError && <p className="mt-3 font-sans text-body-md text-error" role="alert">{pinError}</p>}
              <ErrorReference id={pinErrorRef} className="mt-1" />
            </div>

            {/* Desktop buttons */}
            <div className="hidden lg:block mt-6">{actionButtons}</div>
            {cartError && (
              <div role="alert" className="mt-3">
                <p className="font-sans text-body-sm text-error">{cartError}</p>
                <ErrorReference id={cartErrorRef} />
              </div>
            )}

            {/* Folding rows, closed to start with; empty ones are left out */}
            <div className="mt-6 border-t border-border">
              {product.description && (
                <Fold icon={FileText} title="Description" open={!!open.description} onToggle={() => toggle('description')}>
                  <p className="font-sans text-body-md text-text-secondary leading-relaxed whitespace-pre-line">{product.description}</p>
                </Fold>
              )}
              {detailRows.length > 0 && (
                <Fold icon={Info} title="Product Details" open={!!open.details} onToggle={() => toggle('details')}>
                  <div className="divide-y divide-border">
                    {detailRows.map(([label, value]) => (
                      <div key={label} className="flex justify-between gap-4 py-2.5">
                        <span className="font-sans text-body-md text-text-secondary">{label}</span>
                        <span className="font-sans text-body-md text-text-primary font-medium text-right">{value}</span>
                      </div>
                    ))}
                  </div>
                </Fold>
              )}
              {product.careInstructions && (
                <Fold icon={Droplets} title="Care Instructions" open={!!open.care} onToggle={() => toggle('care')}>
                  <p className="font-sans text-body-md text-text-secondary leading-relaxed whitespace-pre-line">{product.careInstructions}</p>
                </Fold>
              )}
              <Fold icon={Truck} title="Shipping & Returns" open={!!open.shipping} onToggle={() => toggle('shipping')}>
                <div className="space-y-4">
                  {[
                    { icon: Package, title: '5-7 business days', sub: 'Hand-packed securely in reusable muslin' },
                    { icon: RefreshCw, title: '7-day hassle-free returns', sub: 'No questions asked pick-up' },
                    { icon: Banknote, title: 'Cash on delivery', sub: 'Inspect before payment' },
                  ].map(({ icon: Icon, title, sub }) => (
                    <div key={title} className="flex items-start gap-3">
                      <Icon size={18} className="text-text-primary mt-0.5 shrink-0" strokeWidth={1.5} />
                      <div>
                        <p className="font-sans text-body-md text-text-primary font-medium">{title}</p>
                        <p className="font-sans text-body-sm text-text-tertiary">{sub}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Fold>
            </div>
          </div>
        </div>

        <ProductReviews slug={product.slug} />

        {relatedProducts.length > 0 && (
          <section className="mt-10 lg:mt-16">
            <div className="flex items-center justify-between mb-4">
              <h2 className="section-title">You May Also Like</h2>
              <Link href="/shop" className="font-sans text-label-md text-brand hover:underline">View All →</Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-gutter">
              {relatedProducts.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          </section>
        )}
      </div>

      {/* Phone: the two buttons stay on screen, above the floating tab bar */}
      <div className="lg:hidden fixed inset-x-0 bottom-[92px] z-30 px-4 pointer-events-none">
        <div className="pointer-events-auto bg-surface/90 backdrop-blur-xl border border-border rounded-[30px] p-2 shadow-lg">
          {actionButtons}
        </div>
      </div>
    </>
  );
}

// One folding row of the product page
function Fold({ icon: Icon, title, open, onToggle, children }: { icon: LucideIcon; title: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <div className="border-b border-border">
      <button type="button" onClick={onToggle} aria-expanded={open} className="w-full flex items-center gap-3 py-4 text-left">
        <Icon size={20} className="text-text-primary shrink-0" strokeWidth={1.5} />
        <span className="flex-1 font-sans text-title-sm text-text-primary">{title}</span>
        <ChevronDown size={18} className={`text-text-tertiary transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="pb-4 pl-8">{children}</div>}
    </div>
  );
}
