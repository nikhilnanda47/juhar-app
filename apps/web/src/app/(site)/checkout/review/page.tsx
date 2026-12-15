'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { MapPin, Truck, Tag } from 'lucide-react';
import { loadToken, getAddresses, getCart, placeOrder, getPaymentConfig, formatPaise, referenceOf, type Address, type CartResponse, messageOf } from '@/lib/api';
import ErrorReference from '@/components/ErrorReference';
import { shippingFor, useShippingRule } from '@/lib/shipping';
import ProductImage from '@/components/ProductImage';
import { payForOrder } from '@/lib/payment';
import CheckoutSteps from '@/components/CheckoutSteps';
import { DEFAULT_DELIVERY_DAYS, formatDeliveryRange } from '@/lib/delivery-dates';

function OrderReviewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const addressId = searchParams.get('addressId');
  const [address, setAddress] = useState<Address | null>(null);
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [errorRef, setErrorRef] = useState(''); // the API's reference for the failed request
  const { rule, loaded: ruleLoaded } = useShippingRule();
  const [paymentMode, setPaymentMode] = useState<'cod' | 'upi'>('cod');
  const [onlineEnabled, setOnlineEnabled] = useState(false); // the API says whether online payment is switched on
  // an online order that was saved but not paid yet (window closed, card declined): it can be paid for again
  const [unpaid, setUnpaid] = useState<{ id: string; publicNumber: string; message: string } | null>(null);

  useEffect(() => {
    if (!loadToken()) { router.push('/account'); return; }
    Promise.all([getAddresses(), getCart()]).then(([addrs, cartData]) => {
      setAddress(addrs.find(a => a.id === addressId) || null);
      setCart(cartData);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [addressId, router]);
  useEffect(() => { getPaymentConfig().then((c) => setOnlineEnabled(c.enabled)).catch(() => setOnlineEnabled(false)); }, []);

  // null = the shipping rule could not be loaded; the order total is always worked out by the API when you place it
  const shippingPaise = rule ? shippingFor(cart?.subtotalPaise ?? 0, rule) : null;
  const totalPaise = (cart?.subtotalPaise ?? 0) + (shippingPaise ?? 0);

  const pay = async (orderId: string, publicNumber: string) => {
    const outcome = await payForOrder(orderId);
    if (outcome.paid) { router.push(`/order-success?orderId=${orderId}`); return; }
    setUnpaid({ id: orderId, publicNumber, message: outcome.message });
  };

  const handlePlaceOrder = async () => {
    setPlacing(true);
    setError(''); setErrorRef('');
    try {
      if (unpaid) { // the order exists already: only the payment is tried again
        await pay(unpaid.id, unpaid.publicNumber);
      } else {
        const idempotencyKey = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
        const order = await placeOrder({ addressId: addressId!, paymentMode, idempotencyKey });
        if (paymentMode === 'upi') await pay(order.id, order.publicNumber);
        else router.push(`/order-success?orderId=${order.id}`);
      }
    } catch (e) { setError(messageOf(e, 'Failed to place order')); setErrorRef(referenceOf(e)); }
    finally { setPlacing(false); }
  };

  if (loading || !ruleLoaded) return <div className="flex items-center justify-center min-h-[60vh]"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  if (!cart || cart.items.length === 0) return <div className="flex items-center justify-center min-h-[60vh]"><p className="text-text-secondary">Your cart is empty</p></div>;

  const totalSavings = cart.items.reduce((sum, item) => {
    const compare = item.variant.compareAtPaise || item.variant.pricePaise;
    return sum + (compare - item.variant.pricePaise) * item.quantity;
  }, 0) + (rule && shippingPaise === 0 ? rule.flatPaise : 0);
  const delivery = formatDeliveryRange(new Date(), DEFAULT_DELIVERY_DAYS.min, DEFAULT_DELIVERY_DAYS.max);
  const itemsLabel = `${cart.itemCount} ${cart.itemCount === 1 ? 'item' : 'items'}`;

  return (
    <div className="page-container py-4 lg:py-10">
      <CheckoutSteps step={2} backHref="/checkout/address" />
      <div className="text-center mb-6">
        <h1 className="page-title text-[26px] lg:text-headline-lg">Order Review</h1>
        <p className="font-sans text-body-md text-text-secondary mt-1">Review your order details before placing it.</p>
      </div>

      <div className="lg:grid lg:grid-cols-[1fr_400px] lg:gap-8 lg:items-start">
        <div>
          {/* Delivery Address */}
          {address && (
            <div className="card mb-4">
              <div className="flex items-center gap-3 mb-3">
                <span className="icon-tile !w-9 !h-9"><MapPin size={18} strokeWidth={1.7} /></span>
                <h2 className="font-serif text-[18px] text-text-primary flex-1">Delivery Address</h2>
                <Link href="/checkout/address" className="font-sans text-label-md font-semibold text-brand underline">Change</Link>
              </div>
              <p className="font-sans text-title-sm text-text-primary">{address.recipientName}</p>
              <p className="font-sans text-body-md text-text-secondary mt-1 leading-relaxed">
                {[address.line1, address.line2, address.landmark, address.city, address.state].filter(Boolean).join(', ')} – {address.pinCode}
              </p>
              <p className="font-sans text-body-sm text-text-secondary mt-1.5">{address.recipientPhone}</p>
            </div>
          )}

          {/* Items */}
          <div className="card mb-4">
            <h2 className="font-serif text-[18px] text-text-primary mb-3">Order Items ({cart.itemCount})</h2>
            {cart.items.map((item, idx) => (
              <div key={item.id}>
                <div className="flex gap-3 py-3">
                  <div className="relative w-[64px] h-[84px] rounded-xl bg-surface-container-low overflow-hidden shrink-0">
                    <ProductImage src={item.variant.imageUrl} alt={item.variant.productTitle} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-sans text-title-sm text-text-primary">{item.variant.productTitle}</p>
                    <p className="font-sans text-body-sm text-text-secondary mt-0.5">
                      {[item.variant.color, `Qty: ${item.quantity}`].filter(Boolean).join(' · ')}
                    </p>
                    <p className="font-sans text-[16px] font-bold text-text-primary mt-1.5">{formatPaise(item.lineTotalPaise)}</p>
                  </div>
                </div>
                {idx < cart.items.length - 1 && <div className="h-px bg-border" />}
              </div>
            ))}
          </div>

          {/* Payment */}
          <h2 className="font-serif text-[18px] text-text-primary mb-2 mt-6">Payment Method</h2>
          <div className="space-y-3 mb-6 lg:mb-0" role="radiogroup" aria-label="Payment method">
            {([
              { mode: 'cod', title: 'Cash on Delivery (COD)', sub: 'Pay when your order is delivered.', enabled: true },
              { mode: 'upi', title: 'Pay Online', sub: onlineEnabled ? 'UPI, cards and netbanking.' : 'Not available right now', enabled: onlineEnabled },
            ] as const).map((opt) => {
              const on = paymentMode === opt.mode;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={!opt.enabled || !!unpaid}
                  onClick={() => setPaymentMode(opt.mode)}
                  className={`flex w-full items-center gap-3 rounded-xl p-4 text-left disabled:opacity-50 ${on ? 'border-2 border-primary dark:border-[#D9909F] bg-primary/5' : 'border border-border bg-surface'}`}
                >
                  <span className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${on ? 'border-primary dark:border-[#D9909F]' : 'border-border'}`}>
                    {on && <span className="w-3 h-3 rounded-full bg-primary dark:bg-[#D9909F]" />}
                  </span>
                  <span>
                    <span className="block font-sans text-title-sm text-text-primary">{opt.title}</span>
                    <span className="block font-sans text-body-sm text-text-secondary">{opt.sub}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:sticky lg:top-24">
          {/* Price */}
          <div className="card mb-4">
            <h2 className="font-serif text-[18px] text-text-primary mb-3">Price Details</h2>
            <div className="flex justify-between mb-2.5">
              <span className="font-sans text-body-md text-text-secondary">Subtotal ({itemsLabel})</span>
              <span className="font-sans text-body-md text-text-primary">{formatPaise(cart.subtotalPaise)}</span>
            </div>
            <div className="flex justify-between mb-2.5">
              <span className="font-sans text-body-md text-text-secondary">Shipping Charges</span>
              <span className={`font-sans text-body-md ${shippingPaise === 0 ? 'text-success font-semibold' : 'text-text-primary'}`}>
                {shippingPaise === null ? 'Added when you place the order' : shippingPaise === 0 ? 'FREE' : formatPaise(shippingPaise)}
              </span>
            </div>
            <div className="h-px bg-border my-3" />
            <div className="flex justify-between items-center">
              <span className="font-sans text-title-sm text-text-primary">{shippingPaise === null ? 'Subtotal' : 'Total Payable'}</span>
              <span className="font-sans text-[22px] font-bold text-text-primary">{formatPaise(totalPaise)}</span>
            </div>
          </div>

          {/* Delivery estimate and saving */}
          <div className="rounded-xl bg-success/10 p-4 mb-5 space-y-3">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-success/15 text-success flex items-center justify-center shrink-0"><Truck size={18} strokeWidth={1.6} /></span>
              <div>
                <p className="font-sans text-body-sm text-text-secondary">Estimated delivery</p>
                <p className="font-sans text-body-md font-bold text-success">{delivery}</p>
              </div>
            </div>
            {totalSavings > 0 && (
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-success/15 text-success flex items-center justify-center shrink-0"><Tag size={18} strokeWidth={1.6} /></span>
                <p className="font-sans text-body-md text-text-primary">You save <b className="text-success">{formatPaise(totalSavings)}</b> on this order</p>
              </div>
            )}
          </div>

          {/* Place Order */}
          {unpaid && (
            <div role="alert" className="mb-3">
              <p className="font-sans text-body-sm text-error">{unpaid.message}</p>
              <p className="font-sans text-body-sm text-text-secondary mt-1">
                Your order {unpaid.publicNumber} is saved. You can try paying again now, or find it later in <Link href="/orders" className="underline">My Orders</Link>.
              </p>
            </div>
          )}
          {error && (
            <div role="alert" className="mb-3">
              <p className="font-sans text-body-sm text-error">{error}</p>
              <ErrorReference id={errorRef} />
            </div>
          )}
          <button onClick={handlePlaceOrder} disabled={placing} className="btn-primary w-full">
            {placing ? 'Securing Order...'
              : unpaid || paymentMode === 'upi' ? `${unpaid ? 'Try Again' : 'Pay'}${shippingPaise === null ? '' : ` · ${formatPaise(totalPaise)}`}`
              : shippingPaise === null ? 'Place Order' : `Place Order · ${formatPaise(totalPaise)}`}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function OrderReviewPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-[60vh]"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
      <OrderReviewContent />
    </Suspense>
  );
}
