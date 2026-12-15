'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Truck } from 'lucide-react';
import { loadToken, getOrders, formatPaise, type OrderSummary } from '@/lib/api';
import { appendUnique } from '@/lib/paging';
import ProductImage from '@/components/ProductImage';
import { useOnMount } from '@/lib/hooks';

import StatusPill, { ACTIVE_STATUSES, STATUS_LABELS, titleCase } from '@/components/StatusPill';
import EmptyState from '@/components/EmptyState';
import EmptyOrdersArt from '@/components/art/EmptyOrdersArt';
import { useArtColors } from '@/components/art/useArtColors';
import { useTheme } from '@/lib/theme-context';
import { formatDateTime } from '@/lib/format-date';
import { DEFAULT_DELIVERY_DAYS, formatDeliveryRange } from '@/lib/delivery-dates';

// The four tabs under the title. "Active" is every order that is still on its way to the customer.
type Filter = 'all' | 'active' | 'delivered' | 'cancelled';
const FILTER_STATUSES: Record<Filter, string[]> = {
  all: [], active: ACTIVE_STATUSES, delivered: ['delivered'], cancelled: ['cancelled'],
};
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' }, { key: 'active', label: 'Active' },
  { key: 'delivered', label: 'Delivered' }, { key: 'cancelled', label: 'Cancelled' },
];
const EMPTY_FILTER_TEXT: Record<Filter, string> = {
  all: '', active: 'No active orders right now.', delivered: 'No delivered orders yet.', cancelled: 'No cancelled orders.',
};

/** how many orders a tab holds, from the per-status counts the API sends */
const countFor = (counts: Record<string, number>, filter: Filter) =>
  filter === 'all'
    ? Object.values(counts).reduce((sum, n) => sum + n, 0)
    : FILTER_STATUSES[filter].reduce((sum, status) => sum + (counts[status] ?? 0), 0);

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState('');
  // orders the customer has in each status, and in all (the chips and the header read these)
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [activeFilter, setActiveFilter] = useState<Filter>('all');
  const [total, setTotal] = useState(0); // orders in the tab being shown, not just the ones loaded
  const { isDark } = useTheme();
  const art = useArtColors();
  // Only the newest request may change the list (a slow answer for an old filter is dropped)
  const requestId = useRef(0);

  const allOrders = countFor(counts, 'all');
  const statusOf = (filter: Filter) => (filter === 'all' ? undefined : FILTER_STATUSES[filter].join(','));

  const loadFirstPage = async (filter: Filter) => {
    const mine = ++requestId.current;
    setListLoading(true);
    setLoadError('');
    try {
      const page = await getOrders({ status: statusOf(filter) });
      if (mine !== requestId.current) return;
      setOrders(page.items);
      setCursor(page.cursor);
      setHasMore(page.hasMore);
      setCounts(page.counts);
      setTotal(page.total);
    } catch {
      if (mine === requestId.current) setLoadError('Could not load your orders. Please try again.');
    } finally {
      if (mine === requestId.current) { setListLoading(false); setLoading(false); }
    }
  };

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    const mine = requestId.current;
    setLoadingMore(true);
    setLoadError('');
    try {
      const page = await getOrders({ status: statusOf(activeFilter), cursor });
      if (mine !== requestId.current) return; // the filter changed meanwhile
      setOrders((shown) => appendUnique(shown, page.items));
      setCursor(page.cursor);
      setHasMore(page.hasMore);
      setCounts(page.counts);
      setTotal(page.total);
    } catch {
      setLoadError('Could not load more orders. Please try again.');
    } finally {
      setLoadingMore(false);
    }
  };

  // the first page of orders, once, when the page opens
  useOnMount(() => {
    const hasToken = loadToken();
    setLoggedIn(hasToken);
    if (hasToken) loadFirstPage('all');
    else setLoading(false);
  });

  const changeFilter = (filter: Filter) => {
    setActiveFilter(filter);
    loadFirstPage(filter);
  };

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  const ordersArt = <EmptyOrdersArt size={260} {...art} front={isDark ? '#3B312D' : '#FBEBDD'} side={isDark ? '#2B2421' : '#F0C7A3'} top={isDark ? '#4A3D38' : '#FFF6EE'} />;

  if (!loggedIn) return (
    <EmptyState art={ordersArt} heading="Log in to view your orders" message="Track your deliveries and view your order history in one place." buttonLabel="Log In" href="/account" />
  );

  if (orders.length === 0 && activeFilter === 'all' && !listLoading && !loadError) return (
    <EmptyState art={ordersArt} heading="No orders yet" message="When you place an order, you can track it here." buttonLabel="Start Shopping" href="/shop" />
  );

  return (
    <div className="page-container py-4 lg:py-10 max-w-[900px] mx-auto">
      <h1 className="page-title text-[24px] lg:text-headline-xl">Orders</h1>
      <p className="font-sans text-body-md text-text-secondary mt-0.5 mb-4">{allOrders} {allOrders === 1 ? 'order' : 'orders'}</p>

      {/* Tabs with their counts */}
      <div className="flex gap-2 mb-5 overflow-x-auto" role="tablist" aria-label="Order status">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            role="tab"
            aria-selected={activeFilter === key}
            onClick={() => changeFilter(key)}
            className={`h-10 px-3 flex flex-1 items-center justify-center rounded-full font-sans text-label-md font-semibold whitespace-nowrap transition-all border-[1.5px] ${
              activeFilter === key ? 'bg-primary text-white border-primary' : 'border-primary/60 dark:border-[#D9909F]/60 text-brand'
            }`}
          >
            {label} ({countFor(counts, key)})
          </button>
        ))}
      </div>

      {listLoading && <div className="flex justify-center py-8"><div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}
      {!listLoading && orders.length === 0 && !loadError && (
        <p className="text-center font-sans text-body-md text-text-secondary py-10">{EMPTY_FILTER_TEXT[activeFilter]}</p>
      )}

      <div className="space-y-4">
        {!listLoading && orders.map((order) => {
          const firstItem = order.items?.[0];
          const moreCount = (order.itemCount || order.items?.length || 0) - 1;
          const onItsWay = ACTIVE_STATUSES.includes(order.status);
          return (
            <Link key={order.id} href={`/orders/${order.id}`} className="block card !p-0 hover:shadow-md transition-shadow" aria-label={`Order ${order.publicNumber}, ${STATUS_LABELS[order.status] ?? titleCase(order.status)}`}>
              <div className="flex flex-wrap items-start justify-between gap-2 p-4">
                <div className="min-w-0">
                  <p className="font-sans text-title-sm text-text-primary">{order.publicNumber}</p>
                  <p className="font-sans text-body-sm text-text-secondary mt-0.5">Placed on {formatDateTime(order.createdAt)}</p>
                </div>
                <StatusPill status={order.status} />
              </div>
              <div className="h-px bg-border" />
              <div className="flex gap-3 p-4">
                <div className="relative w-[76px] h-[100px] rounded-xl bg-surface-container-low overflow-hidden shrink-0">
                  <ProductImage src={firstItem?.imageUrl} alt={firstItem?.productTitle || 'Handloom saree'} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-serif text-[16px] leading-snug text-text-primary line-clamp-2">{firstItem?.productTitle || 'Handloom Saree'}</p>
                  <p className="font-sans text-body-sm text-text-secondary mt-1 truncate">
                    {firstItem?.variantName ? `${firstItem.variantName} · ` : ''}Qty: {firstItem?.qty || 1}
                  </p>
                  {moreCount > 0 && <p className="font-sans text-body-sm text-brand font-semibold mt-0.5">+{moreCount} more item{moreCount > 1 ? 's' : ''}</p>}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2">
                    <span className="font-sans text-[17px] font-bold text-text-primary">{formatPaise(firstItem?.totalPaise ?? order.totalPaise)}</span>
                    {onItsWay && (
                      <span className="flex items-center gap-2 text-success">
                        <Truck size={20} strokeWidth={1.5} />
                        <span className="leading-tight">
                          <span className="block font-sans text-label-sm text-text-secondary">Est. Delivery</span>
                          <span className="block font-sans text-label-md font-bold">{formatDeliveryRange(new Date(order.createdAt), DEFAULT_DELIVERY_DAYS.min, DEFAULT_DELIVERY_DAYS.max)}</span>
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="h-px bg-border" />
              <div className="flex items-center justify-between p-4">
                <p className="font-sans text-body-md text-text-secondary">Order Total: <b className="text-text-primary">{formatPaise(order.totalPaise)}</b></p>
                <span className="flex items-center gap-1.5 font-sans text-label-md font-semibold text-brand">View Details <ArrowRight size={18} strokeWidth={2} /></span>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="flex flex-col items-center mt-6 gap-3 text-center">
        {loadError && <p role="alert" className="font-sans text-body-sm text-error">{loadError}</p>}
        {hasMore && !listLoading && (
          <button onClick={loadMore} disabled={loadingMore} className="btn-outline px-8 w-full max-w-[360px]">
            {loadingMore ? 'Loading...' : 'Load more orders'}
          </button>
        )}
        {orders.length > 0 && (
          <p className="font-sans text-body-sm text-text-tertiary">
            {hasMore ? `Showing ${orders.length} of ${total} orders` : `All ${total} ${activeFilter === 'all' ? '' : activeFilter + ' '}${total === 1 ? 'order' : 'orders'} shown`}
          </p>
        )}
      </div>
    </div>
  );
}
