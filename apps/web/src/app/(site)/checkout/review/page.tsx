'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Phone, Package, Handshake } from 'lucide-react';
import { loadToken, getAddresses, getCart, placeOrder, getPaymentConfig, formatPaise, referenceOf, type Address, type CartResponse, messageOf } from '@/lib/api';
import ErrorReference from '@/components/ErrorReference';
import { shippingFor, useShippingRule } from '@/lib/shipping';
import ProductImage from '@/components/ProductImage';
import { payForOrder } from '@/lib/payment';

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

  return (
    <div className="max-w-2xl mx-auto px-margin py-6">
      {/* Address */}
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-sans text-title-sm text-text-primary">Delivering to</h2>
        <span className="label-upper text-accent">VERIFIED ADDRESS</span>
      </div>
      {address && (
        <div className="card mb-6">
          <p className="font-sans text-title-sm text-text-primary">{address.recipientName}</p>
          <p className="font-sans text-body-md text-text-secondary mt-1">
            {[address.line1, address.line2, address.landmark, `${address.city}, ${address.pinCode}`].filter(Boolean).join(', ')}
          </p>
          <div className="flex items-center gap-1.5 mt-2">
            <Phone size={14} className="text-text-tertiary" />
            <span className="font-sans text-body-sm text-text-secondary">{address.recipientPhone}</span>
          </div>
        </div>
      )}

      {/* Items */}
      <h2 className="font-sans text-title-sm text-text-primary mb-2">Items ({cart.itemCount})</h2>
      <div className="card mb-6">
        {cart.items.map((item, idx) => (
          <div key={item.id}>
            <div className="flex gap-3 py-2">
              <div className="relative w-[60px] h-20 rounded-lg bg-surface-container-low overflow-hidden shrink-0">
                <ProductImage src={item.variant.imageUrl} alt={item.variant.productTitle} />
              </div>
              <div className="flex-1">
                <div className="flex justify-between">
                  <p className="font-sans text-title-sm text-text-primary truncate">{item.variant.productTitle}</p>
                  <span className="font-sans text-price-md text-accent">{formatPaise(item.lineTotalPaise)}</span>
                </div>
                <p className="font-sans text-body-sm text-text-secondary mt-0.5">
                  {[item.variant.color, `Qty: ${item.quantity}`].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>
            {idx < cart.items.length - 1 && <div className="h-px bg-border" />}
          </div>
        ))}
      </div>

      {/* Payment */}
      <h2 className="font-sans text-title-sm text-text-primary mb-2">Payment</h2>
      <div className="card mb-6" role="radiogroup" aria-label="Payment method">
        {([
          { mode: 'cod', title: 'Cash on Delivery', sub: 'Pay when you receive', enabled: true },
          { mode: 'upi', title: 'Pay Online', sub: onlineEnabled ? 'UPI, cards and netbanking. Secure payment by Razorpay.' : 'Not available right now', enabled: onlineEnabled },
        ] as const).map((opt, i) => (
          <button
            key={opt.mode}
            type="button"
            role="radio"
            aria-checked={paymentMode === opt.mode}
            disabled={!opt.enabled || !!unpaid}
            onClick={() => setPaymentMode(opt.mode)}
            className={`flex w-full items-center gap-3 py-2 text-left disabled:opacity-50 ${i > 0 ? 'border-t border-border mt-1 pt-3' : ''}`}
          >
            <div className="w-[18px] h-[18px] rounded-full bg-surface-container-high flex items-center justify-center shrink-0">
              {paymentMode === opt.mode && <div className="w-3 h-3 rounded-full bg-primary" />}
            </div>
            <div>
              <p className="font-sans text-title-sm text-text-primary">{opt.title}</p>
              <p className="font-sans text-body-sm text-text-secondary">{opt.sub}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Price */}
      <h2 className="font-sans text-title-sm text-text-primary mb-2">Price Details</h2>
      <div className="card mb-6">
        <div className="flex justify-between mb-2">
          <span className="font-sans text-body-md text-text-secondary">Subtotal ({cart.itemCount} items)</span>
          <span className="font-sans text-body-md text-text-primary">{formatPaise(cart.subtotalPaise)}</span>
        </div>
        <div className="flex justify-between mb-2">
          <span className="font-sans text-body-md text-text-secondary">Shipping</span>
          <span className={`font-sans text-body-md ${shippingPaise === 0 ? 'text-accent font-semibold' : ''}`}>
            {shippingPaise === null ? 'Added when you place the order' : shippingPaise === 0 ? 'FREE' : formatPaise(shippingPaise)}
          </span>
        </div>
        <div className="h-px bg-border my-3" />
        <div className="flex justify-between">
          <span className="font-sans text-title-sm">{shippingPaise === null ? 'Subtotal' : 'Total'}</span>
          <span className="font-sans text-price-lg text-text-primary">{formatPaise(totalPaise)}</span>
        </div>
      </div>

      {/* Delivery estimate */}
      <div className="card flex items-center gap-2 mb-4 !bg-surface-container-low">
        <Package size={16} className="text-text-secondary" />
        <span className="font-sans text-body-md text-text-secondary">Estimated delivery <strong className="text-text-primary">22–26 Nov 2026</strong></span>
      </div>

      <div className="flex items-center justify-center gap-1.5 mb-6">
        <Handshake size={14} className="text-accent" />
        <span className="font-sans text-label-sm text-text-secondary">Direct fair-trade remuneration guaranteed to weavers</span>
      </div>

      {/* Place Order */}
      {unpaid && (
        <div role="alert" className="mb-3">
          <p className="font-sans text-body-sm text-error">{unpaid.message}</p>
          <p className="font-sans text-body-sm text-text-secondary mt-1">
            Your order {unpaid.publicNumber} is saved. You can try paying again now, or find it later in <a href="/orders" className="underline">My Orders</a>.
          </p>
        </div>
      )}
      {error && (
        <div role="alert" className="mb-3">
          <p className="font-sans text-body-sm text-error">{error}</p>
          <ErrorReference id={errorRef} />
        </div>
      )}
      <button onClick={handlePlaceOrder} disabled={placing} className="btn-primary w-full disabled:opacity-50">
        {placing ? 'Securing Order...'
          : unpaid || paymentMode === 'upi' ? `${unpaid ? 'Try Payment Again' : 'Pay Online'}${shippingPaise === null ? '' : ` (${formatPaise(totalPaise)})`}`
          : shippingPaise === null ? 'Place Order' : `Place Order (${formatPaise(totalPaise)})`}
      </button>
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
