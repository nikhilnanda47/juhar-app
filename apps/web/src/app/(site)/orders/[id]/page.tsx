'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Check, Truck, MapPin, Copy, Package, PackageX, CalendarDays, User, MessageSquare, RotateCcw, ShoppingCart, Wallet, Receipt } from 'lucide-react';
import { loadToken, getOrder, cancelOrder, addToCart, formatPaise, type Order, messageOf } from '@/lib/api';
import { payForOrder } from '@/lib/payment';
import LoadFailed from '@/components/LoadFailed';
import ProductImage from '@/components/ProductImage';
import { describeLoadFailure, type LoadFailure } from '@/lib/load-failure';
import CancelOrderModal from '@/components/CancelOrderModal';
import { formatDateTime } from '@/lib/format-date';
import { trackingLink } from '@/lib/tracking-link';
import { DEFAULT_DELIVERY_DAYS, formatDeliveryRange } from '@/lib/delivery-dates';

const STEPS = ['placed', 'confirmed', 'dispatched', 'shipped', 'delivered'];
const STEP_LABELS: Record<string, string> = {
  placed: 'Order Placed', confirmed: 'Confirmed', dispatched: 'Dispatched', shipped: 'Shipped', delivered: 'Delivered',
};
const POST_DELIVERY_LABELS: Record<string, string> = {
  return_requested: 'Return Requested', return_approved: 'Return Approved', return_rejected: 'Return Rejected',
  returned: 'Returned', refund_pending: 'Refund in Progress', refunded: 'Refunded',
};
// what a step says until it has happened
const STEP_HINTS: Record<string, string> = {
  placed: 'Your order has been placed.',
  confirmed: 'We will notify you once your order is confirmed.',
  dispatched: 'Your order will be packed and dispatched soon.',
  shipped: 'Your order is on its way to your delivery address.',
  delivered: 'Your order will be marked as delivered here.',
};

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<LoadFailure | null>(null); // why the order could not be loaded
  const router = useRouter();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [buyError, setBuyError] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');

  const load = useCallback(async () => {
    loadToken();
    try { setOrder(await getOrder(id)); setFailure(null); }
    catch (e) { setFailure(describeLoadFailure(e, 'Could not load this order.')); }
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  if (!order && failure && failure.kind !== 'not_found') return <LoadFailed failure={failure} onRetry={load} />;
  if (!order) return <div className="flex items-center justify-center min-h-[60vh]"><p className="text-text-secondary">Order not found</p></div>;

  const isCancelled = order.status === 'cancelled';
  const canCancel = order.status === 'placed' || order.status === 'confirmed';
  const postDeliveryLabel = POST_DELIVERY_LABELS[order.status];
  const cod = order.paymentMode === 'cod';
  // an online order whose payment is not in yet can be paid for while its stock is held (30 minutes)
  const awaitingPayment = !cod && order.status === 'placed' && ['pending', 'initiated', 'failed'].includes(order.paymentStatus);
  // "Cancelled by customer" is only what the site writes when no reason was chosen: not worth a row
  const reason = order.cancellationReason && order.cancellationReason !== 'Cancelled by customer' ? order.cancellationReason : '';
  const cancelledBy = order.cancelledBy === 'shop' ? 'JUHAR (Shop)' : order.cancelledBy === 'customer' ? 'You (Customer)' : order.cancelledBy === 'system' ? 'JUHAR (Payment timed out)' : '';
  // an order paid online and then cancelled is refunded: not yet, or done
  const refundShown = isCancelled && !cod && (order.paymentStatus === 'refund_pending' || order.paymentStatus === 'refunded');
  const refundDone = order.paymentStatus === 'refunded';

  const handlePay = async () => {
    setPaying(true); setPayError('');
    try {
      const outcome = await payForOrder(order.id);
      if (!outcome.paid) setPayError(outcome.message);
      else await load();
    } catch (e) { setPayError(messageOf(e, 'Could not start the payment. Please try again.')); }
    finally { setPaying(false); }
  };

  const handleCancel = async (why: string) => {
    setCancelling(true); setCancelError('');
    try {
      setOrder(await cancelOrder(order.id, why || 'Cancelled by customer'));
      setConfirmCancel(false);
    } catch (e) { setCancelError(messageOf(e, 'Could not cancel this order. Please try again.')); }
    setCancelling(false);
  };

  const copy = async (key: string, text: string) => {
    try { await navigator.clipboard.writeText(text); setCopiedKey(key); setTimeout(() => setCopiedKey(''), 2000); } catch { /* shown on screen to copy by hand */ }
  };

  // Buy Again: the same colour goes back into the cart and the cart opens
  const buyAgain = async (itemId: string, variantId: string, qty: number) => {
    setBuyingId(itemId); setBuyError('');
    try { await addToCart(variantId, qty); router.push('/cart'); }
    catch (e) { setBuyError(messageOf(e, 'Could not add this saree to your cart. It may be sold out.')); }
    setBuyingId(null);
  };

  const stepTimes: Record<string, string | null | undefined> = {
    placed: order.createdAt, confirmed: order.confirmedAt, dispatched: order.dispatchedAt, shipped: order.shippedAt, delivered: order.deliveredAt,
  };
  const currentIdx = postDeliveryLabel ? STEPS.length - 1 : STEPS.indexOf(order.status);
  const addr = order.addressSnapshot;
  const itemCount = (order.items ?? []).reduce((sum, i) => sum + i.qty, 0);
  const itemsLabel = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;
  const placedAt = new Date(order.createdAt);
  const showDelivery = !isCancelled && order.status !== 'delivered' && !postDeliveryLabel && !Number.isNaN(placedAt.getTime());
  const delivery = showDelivery ? formatDeliveryRange(placedAt, DEFAULT_DELIVERY_DAYS.min, DEFAULT_DELIVERY_DAYS.max) : '';
  const supportHref = `mailto:hello@juhar.co.in?subject=${encodeURIComponent(`Help with order ${order.publicNumber}`)}`;

  return (
    <div className="page-container py-4 lg:py-10 pb-8">
      <Link href="/orders" className="inline-flex items-center gap-1.5 font-sans text-label-md text-brand mb-2 lg:mb-4">← Orders</Link>
      <h1 className="page-title text-[24px] lg:text-headline-lg">Order Details</h1>
      <button onClick={() => copy('order', order.publicNumber)} className="flex items-center gap-2 mt-1" aria-label={`Order ID ${order.publicNumber}. Click to copy`}>
        <span className="font-sans text-body-md text-text-secondary">Order ID: <b className="text-text-primary">{order.publicNumber}</b></span>
        {copiedKey === 'order'
          ? <span className="flex items-center gap-1 font-sans text-label-md text-brand"><Check size={18} strokeWidth={2.5} /> Copied</span>
          : <Copy size={18} className="text-brand" strokeWidth={1.6} />}
      </button>
      <p className="font-sans text-body-sm text-text-secondary mt-0.5 mb-5">Placed on {formatDateTime(order.createdAt)}</p>

      {payError && <p role="alert" className="font-sans text-body-sm text-error mb-4">{payError}</p>}

      <div className="lg:grid lg:grid-cols-[1fr_400px] lg:gap-8 lg:items-start">
        <div className="space-y-4">
          {/* Order Cancelled */}
          {isCancelled && (
            <div className="card !p-0 overflow-hidden">
              <div className="flex items-center gap-4 p-4">
                <span className="icon-tile !w-16 !h-16 !rounded-2xl"><PackageX size={38} strokeWidth={1.3} /></span>
                <div className="pl-4 border-l border-border">
                  <p className="font-serif text-[20px] text-text-primary">Order Cancelled</p>
                  <p className="font-sans text-body-sm text-text-secondary">Your order has been cancelled.</p>
                </div>
              </div>
              <div className="divide-y divide-border border-t border-border">
                {!!order.cancelledAt && (
                  <div className="flex items-center gap-3 px-4 py-3"><CalendarDays size={20} className="text-brand" strokeWidth={1.6} /><span className="flex-1 font-sans text-body-md text-text-secondary">Cancelled on</span><span className="font-sans text-body-md font-semibold text-text-primary text-right">{formatDateTime(order.cancelledAt)}</span></div>
                )}
                {!!cancelledBy && (
                  <div className="flex items-center gap-3 px-4 py-3"><User size={20} className="text-brand" strokeWidth={1.6} /><span className="flex-1 font-sans text-body-md text-text-secondary">Cancelled by</span><span className="font-sans text-body-md font-semibold text-text-primary text-right">{cancelledBy}</span></div>
                )}
                {!!reason && (
                  <div className="flex items-center gap-3 px-4 py-3"><MessageSquare size={20} className="text-brand" strokeWidth={1.6} /><span className="flex-1 font-sans text-body-md text-text-secondary">Cancellation Reason</span><span className="font-sans text-body-md font-semibold text-text-primary text-right">{reason}</span></div>
                )}
              </div>
              {refundShown && (
                <div className="flex items-center gap-4 p-4 bg-success/10">
                  <RotateCcw size={28} className="text-success shrink-0" strokeWidth={1.6} />
                  <div className="pl-4 border-l border-border">
                    <p className="font-sans text-title-sm font-bold text-success">{refundDone ? 'Refund Completed' : 'Refund Initiated'}</p>
                    <p className="font-sans text-body-sm text-text-secondary mt-0.5">
                      {refundDone
                        ? `${formatPaise(order.totalPaise)} has been refunded to your original payment method.`
                        : `${formatPaise(order.totalPaise)} will be credited to your original payment method within 5–7 business days.`}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Return / refund state after delivery */}
          {postDeliveryLabel && (
            <div className="card flex items-center gap-2.5">
              <Package size={18} className="text-accent" strokeWidth={1.5} />
              <p className="font-sans text-title-sm text-text-primary">{postDeliveryLabel}</p>
            </div>
          )}

          {/* Order Status */}
          {!isCancelled && (
            <div className="card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-[18px] text-text-primary">Order Status</h2>
                {showDelivery && (
                  <span className="flex items-center gap-2 rounded-xl bg-success/10 px-3 py-2 text-success">
                    <Truck size={24} strokeWidth={1.4} />
                    <span className="leading-tight">
                      <span className="block font-sans text-label-sm text-text-secondary">Estimated Delivery</span>
                      <span className="block font-sans text-label-md font-bold">{delivery}</span>
                    </span>
                  </span>
                )}
              </div>
              <div className="mt-4">
                {STEPS.map((step, idx) => {
                  const isDone = idx <= currentIdx;
                  const isLast = idx === STEPS.length - 1;
                  const when = formatDateTime(stepTimes[step]);
                  return (
                    <div key={step} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${isDone ? 'bg-success' : 'bg-surface border-2 border-border'}`}>
                          {isDone && <Check size={16} className="text-white" strokeWidth={3} />}
                        </span>
                        {!isLast && <span className={`w-0.5 flex-1 min-h-[20px] ${idx < currentIdx ? 'bg-success' : 'bg-border'}`} />}
                      </div>
                      <div className="pb-5">
                        <p className={`font-sans text-title-sm ${isDone ? 'text-success' : 'text-text-primary'}`}>{STEP_LABELS[step]}</p>
                        {isDone && step === 'shipped' && <p className="font-sans text-body-sm text-text-secondary">{STEP_HINTS.shipped}</p>}
                        <p className="font-sans text-body-sm text-text-secondary">{isDone && when ? when : STEP_HINTS[step]}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Items */}
          <div className="card">
            <h2 className="font-serif text-[18px] text-text-primary mb-2">Order Items ({order.items?.length || 0})</h2>
            {buyError && <p role="alert" className="font-sans text-body-sm text-error mb-2">{buyError}</p>}
            {order.items?.map((item, idx) => (
              <div key={item.id}>
                <div className="flex gap-3 py-3">
                  <Link href={item.productSlug ? `/shop/${item.productSlug}` : '#'} className="relative w-[72px] h-[96px] rounded-xl bg-surface-container-low overflow-hidden shrink-0">
                    <ProductImage src={item.imageUrl} alt={item.productTitle} />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link href={item.productSlug ? `/shop/${item.productSlug}` : '#'} className="font-sans text-title-sm text-text-primary hover:text-brand">{item.productTitle}</Link>
                    <p className="font-sans text-body-sm text-text-secondary mt-0.5">{[item.variantName || item.sku, `Qty: ${item.qty}`].join(' · ')}</p>
                    <p className="font-sans text-[16px] font-bold text-text-primary mt-1.5">{formatPaise(item.totalPaise)}</p>
                    {isCancelled && item.variantId && (
                      <button onClick={() => buyAgain(item.id, item.variantId as string, item.qty)} disabled={buyingId === item.id}
                        className="mt-2 h-10 px-4 rounded-full border-[1.5px] border-primary/60 dark:border-[#D9909F]/60 text-brand font-sans text-label-md font-semibold inline-flex items-center gap-2 disabled:opacity-50">
                        <ShoppingCart size={18} strokeWidth={1.7} /> {buyingId === item.id ? 'Adding…' : 'Buy Again'}
                      </button>
                    )}
                  </div>
                </div>
                {idx < order.items.length - 1 && <div className="h-px bg-border" />}
              </div>
            ))}
          </div>

          {/* Tracking */}
          {(order.shipments?.length ?? 0) > 0 && (
            <div className="card">
              <h2 className="font-serif text-[18px] text-text-primary mb-3">Tracking Information</h2>
              {order.shipments?.map((s) => {
                const link = trackingLink(s.carrier, s.trackingUrl);
                return (
                  <div key={s.id} className="space-y-3">
                    <div className="flex items-center gap-3">
                      <span className="icon-tile"><Truck size={22} strokeWidth={1.5} /></span>
                      <div>
                        <p className="font-sans text-body-sm text-text-secondary">Courier Partner</p>
                        <p className="font-sans text-title-sm text-text-primary">{s.carrier}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between rounded-xl bg-surface-container-low p-3">
                      <div className="min-w-0">
                        <p className="font-sans text-body-sm text-text-secondary">Tracking Number</p>
                        <p className="font-sans text-title-sm text-text-primary tracking-wider break-all">{s.trackingId}</p>
                      </div>
                      <button onClick={() => copy(s.id, s.trackingId ?? '')} className="flex items-center gap-1 px-3 py-2 text-brand font-sans text-label-md font-semibold" aria-label="Copy tracking number">
                        {copiedKey === s.id ? <><Check size={16} strokeWidth={2.5} /> Copied</> : <Copy size={16} strokeWidth={1.7} />}
                      </button>
                    </div>
                    {link && (
                      <a href={link} target="_blank" rel="noopener noreferrer"
                        onClick={() => { if (!s.trackingUrl && s.trackingId) copy(s.id, s.trackingId); }}
                        className="btn-primary w-full">
                        Track Shipment
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-4 lg:mt-0 space-y-4 lg:sticky lg:top-24">
          {/* Address */}
          {addr && (
            <div className="card">
              <div className="flex items-center gap-3 mb-3">
                <span className="icon-tile !w-9 !h-9"><MapPin size={18} strokeWidth={1.7} /></span>
                <h2 className="font-serif text-[18px] text-text-primary">Delivery Address</h2>
              </div>
              <p className="font-sans text-title-sm text-text-primary">{addr.recipientName}</p>
              <p className="font-sans text-body-sm text-text-secondary mt-0.5">{addr.recipientPhone}</p>
              <p className="font-sans text-body-md text-text-secondary mt-1.5 leading-relaxed">
                {[addr.line1, addr.line2, addr.landmark, addr.city, addr.state].filter(Boolean).join(', ')} – {addr.pinCode}
              </p>
            </div>
          )}

          {/* Payment Summary */}
          <div className="card">
            <div className="flex items-center gap-3 mb-3">
              <span className="icon-tile !w-9 !h-9"><Wallet size={18} strokeWidth={1.6} /></span>
              <div>
                <p className="font-sans text-title-sm text-text-primary">{cod ? 'Cash on Delivery (COD)' : 'Online Payment'}</p>
                <p className="font-sans text-body-sm text-text-secondary">{cod ? 'Pay cash when your order is delivered' : order.paymentStatus === 'success' ? 'Paid online' : 'Pay online with UPI, card or netbanking'}</p>
              </div>
            </div>
            <div className="h-px bg-border mb-3" />
            <div className="flex items-center gap-3 mb-3">
              <span className="icon-tile !w-9 !h-9"><Receipt size={18} strokeWidth={1.6} /></span>
              <h2 className="font-serif text-[18px] text-text-primary">Payment Summary</h2>
            </div>
            <div className="flex justify-between mb-2"><span className="font-sans text-body-md text-text-secondary">Subtotal ({itemsLabel})</span><span className="font-sans text-body-md text-text-primary">{formatPaise(order.subtotalPaise)}</span></div>
            <div className="flex justify-between mb-2">
              <span className="font-sans text-body-md text-text-secondary">Shipping Charges</span>
              <span className={`font-sans text-body-md ${order.shippingPaise === 0 ? 'text-success font-semibold' : 'text-text-primary'}`}>{order.shippingPaise === 0 ? 'FREE' : formatPaise(order.shippingPaise)}</span>
            </div>
            {order.discountPaise > 0 && (
              <div className="flex justify-between mb-2"><span className="font-sans text-body-md text-text-secondary">Discount</span><span className="font-sans text-body-md text-success">−{formatPaise(order.discountPaise)}</span></div>
            )}
            <div className={`flex justify-between items-center rounded-xl px-3 py-2.5 mt-3 ${refundShown ? 'bg-success/10' : order.paymentStatus === 'refund_pending' ? 'bg-warning/10' : order.paymentStatus === 'refunded' ? 'bg-success/10' : 'bg-accent/10'}`}>
              <div>
                <p className="font-sans text-title-sm text-text-primary">
                  {refundShown ? (refundDone ? 'Amount Refunded' : 'Amount to be Refunded')
                    : order.paymentStatus === 'refund_pending' ? 'Refund in Progress'
                    : order.paymentStatus === 'refunded' ? 'Refunded'
                    : awaitingPayment ? 'Amount to Pay' : 'Total Payable'}
                </p>
                {(awaitingPayment || order.paymentStatus === 'expired') && (
                  <p className="font-sans text-body-sm text-text-secondary">{awaitingPayment ? 'Payment pending' : 'Payment was not completed'}</p>
                )}
              </div>
              <span className="font-sans text-[20px] font-bold text-text-primary">{formatPaise(order.totalPaise)}</span>
            </div>
          </div>

          {awaitingPayment && (
            <button onClick={handlePay} disabled={paying} className="btn-primary w-full">
              {paying ? 'Opening payment…' : `Pay Now · ${formatPaise(order.totalPaise)}`}
            </button>
          )}
          <div className="flex gap-3">
            {canCancel && (
              <button onClick={() => { setConfirmCancel(true); setCancelError(''); }} className="btn-outline flex-1">Cancel Order</button>
            )}
            <a href={supportHref} className="btn-primary flex-1">Contact Support</a>
          </div>
        </div>
      </div>

      <CancelOrderModal
        visible={confirmCancel}
        prepaid={!cod && order.paymentStatus === 'success'}
        cancelling={cancelling}
        error={cancelError}
        onKeep={() => { setConfirmCancel(false); setCancelError(''); }}
        onConfirm={handleCancel}
      />
    </div>
  );
}
