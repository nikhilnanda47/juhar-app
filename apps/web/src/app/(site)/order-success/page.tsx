'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Check, Copy, Receipt, ShoppingBag, Truck, Wallet } from 'lucide-react';
import { loadToken, getOrder, formatPaise, type Order } from '@/lib/api';
import OrderPlacedArt from '@/components/art/OrderPlacedArt';
import { DEFAULT_DELIVERY_DAYS, formatDeliveryRange } from '@/lib/delivery-dates';
import LoadFailed from '@/components/LoadFailed';
import ProductImage from '@/components/ProductImage';
import { describeLoadFailure, type LoadFailure } from '@/lib/load-failure';

function OrderSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');
  const [order, setOrder] = useState<Order | null>(null);
  const [failure, setFailure] = useState<LoadFailure | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    if (!orderId) return;
    loadToken();
    try { setOrder(await getOrder(orderId)); setFailure(null); }
    catch (e) { setFailure(describeLoadFailure(e, 'Could not load your order.')); }
  }, [orderId]);

  useEffect(() => { load(); }, [load]);

  // The order was placed; only showing it failed. Say so instead of spinning forever.
  if (!order && failure) return <LoadFailed failure={failure} onRetry={load} />;

  if (!order) return <div className="flex items-center justify-center min-h-[60vh]"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  const copy = async () => {
    try { await navigator.clipboard.writeText(order.publicNumber); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* the number is on screen to copy by hand */ }
  };
  const count = order.items.reduce((n, i) => n + i.qty, 0);
  const itemsLabel = `${count} ${count === 1 ? 'item' : 'items'}`;
  const delivery = formatDeliveryRange(new Date(order.createdAt), DEFAULT_DELIVERY_DAYS.min, DEFAULT_DELIVERY_DAYS.max);
  const online = order.paymentMode !== 'cod';

  return (
    <div className="max-w-[560px] mx-auto px-margin py-8 flex flex-col items-center text-center">
      <div className="animate-bounce-in"><OrderPlacedArt size={96} green="#3D8B63" /></div>

      <h1 className="page-title text-[26px] lg:text-headline-lg mt-4 mb-1">Order placed!</h1>
      <p className="font-sans text-body-md text-text-secondary mb-5 max-w-[320px]">
        Thank you for choosing JUHAR and celebrating the beauty of Sambalpuri.
      </p>

      {/* Order ID: click to copy */}
      <button onClick={copy} className="card w-full flex items-center gap-3 text-left mb-4" aria-label={`Order ID ${order.publicNumber}. Click to copy`}>
        <span className="icon-tile"><ShoppingBag size={22} strokeWidth={1.6} /></span>
        <span className="flex-1 min-w-0">
          <span className="block font-sans text-body-sm text-text-secondary">Order ID</span>
          <span className="block font-sans text-[20px] font-bold text-brand tracking-tight break-all">{order.publicNumber}</span>
        </span>
        <span className="flex items-center gap-1 font-sans text-label-md text-brand">
          {copied ? <><Check size={18} strokeWidth={2.5} /> Copied</> : <Copy size={18} strokeWidth={1.6} />}
        </span>
      </button>

      {/* Order Summary */}
      <div className="card w-full text-left mb-4">
        <h2 className="font-serif text-[18px] text-text-primary mb-2">Order Summary</h2>
        {order.items.map((item, idx) => (
          <div key={item.id}>
            <div className="flex gap-3 py-3">
              <div className="relative w-[64px] h-[84px] rounded-xl bg-surface-container-low overflow-hidden shrink-0">
                <ProductImage src={item.imageUrl} alt={item.productTitle} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-sans text-title-sm text-text-primary">{item.productTitle}</p>
                <p className="font-sans text-body-sm text-text-secondary mt-0.5">{[item.variantName, `Qty: ${item.qty}`].filter(Boolean).join(' · ')}</p>
                <p className="font-sans text-[16px] font-bold text-text-primary mt-1.5">{formatPaise(item.totalPaise)}</p>
              </div>
            </div>
            {idx < order.items.length - 1 && <div className="h-px bg-border" />}
          </div>
        ))}
      </div>

      {/* Payment and price */}
      <div className="card w-full text-left mb-4">
        <div className="flex items-center gap-3">
          <span className="icon-tile !w-9 !h-9"><Wallet size={18} strokeWidth={1.6} /></span>
          <div>
            <p className="font-sans text-body-sm text-text-secondary">Payment Method</p>
            <p className="font-sans text-title-sm text-text-primary">{online ? 'Paid online' : 'Cash on Delivery (COD)'}</p>
          </div>
        </div>
        <div className="h-px bg-border my-3" />
        <div className="flex items-center gap-3 mb-3">
          <span className="icon-tile !w-9 !h-9"><Receipt size={18} strokeWidth={1.6} /></span>
          <h2 className="font-serif text-[18px] text-text-primary">Price Details</h2>
        </div>
        <div className="flex justify-between mb-2"><span className="font-sans text-body-md text-text-secondary">Subtotal ({itemsLabel})</span><span className="font-sans text-body-md">{formatPaise(order.subtotalPaise)}</span></div>
        <div className="flex justify-between mb-2">
          <span className="font-sans text-body-md text-text-secondary">Shipping Charges</span>
          <span className={`font-sans text-body-md ${order.shippingPaise === 0 ? 'text-success font-semibold' : ''}`}>{order.shippingPaise === 0 ? 'FREE' : formatPaise(order.shippingPaise)}</span>
        </div>
        {order.discountPaise > 0 && (
          <div className="flex justify-between mb-2"><span className="font-sans text-body-md text-text-secondary">Discount</span><span className="font-sans text-body-md text-success">−{formatPaise(order.discountPaise)}</span></div>
        )}
        <div className="flex justify-between items-center rounded-xl bg-accent/10 px-3 py-2.5 mt-3">
          <span className="font-sans text-title-sm text-text-primary">Total Payable</span>
          <span className="font-sans text-[20px] font-bold text-text-primary">{formatPaise(order.totalPaise)}</span>
        </div>
      </div>

      {/* Delivery estimate */}
      <div className="w-full rounded-xl bg-success/10 p-4 flex items-center gap-3 text-left mb-6">
        <span className="w-9 h-9 rounded-full bg-success/15 text-success flex items-center justify-center shrink-0"><Truck size={18} strokeWidth={1.6} /></span>
        <div>
          <p className="font-sans text-body-sm text-text-secondary">Estimated delivery</p>
          <p className="font-sans text-body-md font-bold text-success">{delivery}</p>
        </div>
      </div>

      <button onClick={() => router.push(`/orders/${order.id}`)} className="btn-primary w-full mb-3">View Order</button>
      <button onClick={() => router.push('/')} className="btn-outline w-full">Continue Shopping</button>
    </div>
  );
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-[60vh]"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
      <OrderSuccessContent />
    </Suspense>
  );
}
