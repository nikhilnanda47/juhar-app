'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '../../components/AdminLayout';
import OrderActions from '../../components/OrderActions';
import { api, messageOf, type AdminOrderListItem } from '../../services/api';
import { appendUnique, loadAtLeast } from '../../services/paging';
import styles from './orders.module.css';
import { useLatest } from '../../lib/hooks';

const STATUS_OPTIONS = ['all', 'placed', 'confirmed', 'dispatched', 'shipped', 'delivered', 'cancelled'];

// How long an order has waited, in words ("25 min", "5 h", "2 days")
function formatWaiting(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h`;
  const days = Math.floor(minutes / (24 * 60));
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}

function formatPaise(paise: number): string {
  return '₹' + (paise / 100).toLocaleString('en-IN');
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<AdminOrderListItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState('');
  // Only the newest request may change the list (a slow answer for an old filter is dropped)
  const requestId = useRef(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [filterReady, setFilterReady] = useState(false);
  const [counts, setCounts] = useState({ placed: 0, overdue: 0 });
  const [search, setSearch] = useState('');
  const [copiedUser, setCopiedUser] = useState<string | null>(null); // the user id just copied (shows "Copied")

  // The dashboard links here with ?filter=overdue; read it once before the first load
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('filter') === 'overdue') setFilter('overdue');
    setFilterReady(true);
  }, []);

  // One page of the list for the current filter and search
  const fetchOrders = (after?: string, limit = 20) => {
    const params: Record<string, string> = { limit: String(limit) };
    if (filter === 'overdue') params.overdue = 'true';
    else if (filter !== 'all') params.status = filter;
    if (search) params.search = search;
    if (after) params.cursor = after;
    return api.getOrders(params);
  };

  // Start the list again from the top (filter or search changed)
  const loadOrders = async () => {
    const mine = ++requestId.current;
    setLoadError('');
    try {
      const data = await fetchOrders();
      if (mine !== requestId.current) return;
      setOrders(data.items || []);
      setCursor(data.cursor);
      setHasMore(data.hasMore);
      if (data.counts) setCounts(data.counts);
    } catch {
      // AdminLayout handles auth
    } finally {
      if (mine === requestId.current) setLoading(false);
    }
  };

  // Refresh after an action, keeping as many rows on screen as there were
  const refreshOrders = async () => {
    const mine = ++requestId.current;
    try {
      const page = await loadAtLeast(
        (after, limit) => fetchOrders(after, limit),
        Math.max(orders.length, 20),
      );
      const fresh = (await api.getOrders({ limit: '1' })).counts;
      if (mine !== requestId.current) return;
      setOrders(page.items);
      setCursor(page.cursor);
      setHasMore(page.hasMore);
      if (fresh) setCounts(fresh);
    } catch {
      // keep what is on screen
    }
  };

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    const mine = requestId.current;
    setLoadingMore(true);
    setLoadError('');
    try {
      const data = await fetchOrders(cursor);
      if (mine !== requestId.current) return; // the filter changed meanwhile
      setOrders((shown) => appendUnique(shown, data.items || []));
      setCursor(data.cursor);
      setHasMore(data.hasMore);
      if (data.counts) setCounts(data.counts);
    } catch (err) {
      setLoadError(messageOf(err, 'Could not load more orders'));
    } finally {
      setLoadingMore(false);
    }
  };

  // Start again from the top when the filter changes. (loadOrders is read through a box that always holds the newest
  // one: the list should reload when the FILTER changes, not every time the function is recreated.)
  const reloadOrders = useLatest(loadOrders);
  useEffect(() => {
    if (!filterReady) return;
    setLoading(true);
    reloadOrders.current();
  }, [filter, filterReady, reloadOrders]);

  // Copy a customer's user id, the same "user=<id>" that the API logs show
  const copyUserId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
    } catch {
      // clipboard blocked (plain http, old browser): select the text the old way
      const box = document.createElement('textarea');
      box.value = id;
      document.body.appendChild(box);
      box.select();
      document.execCommand('copy');
      document.body.removeChild(box);
    }
    setCopiedUser(id);
    setTimeout(() => setCopiedUser((current) => (current === id ? null : current)), 1500);
  };

  const searchInput = (
    <input
      className={styles.searchInput}
      placeholder="Search by order # or phone..."
      value={search}
      onChange={(e) => setSearch(e.target.value)}
      onKeyDown={(e) => e.key === 'Enter' && loadOrders()}
    />
  );

  return (
    <AdminLayout title="Orders" actions={searchInput}>
      {/* Filter toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.filterGroup}>
          {STATUS_OPTIONS.map((s) => (
            <button
              key={s}
              className={filter === s ? styles.filterActive : styles.filterBtn}
              onClick={() => setFilter(s)}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
          <button
            className={
              filter === 'overdue'
                ? styles.filterActive
                : counts.overdue > 0
                  ? styles.filterOverdue
                  : styles.filterBtn
            }
            onClick={() => setFilter('overdue')}
            title="Cash-on-delivery orders still placed after 24 hours. Their stock stays held until you confirm or cancel them."
          >
            Overdue ({counts.overdue})
          </button>
        </div>
      </div>

      {loading ? (
        <div className={styles.loadingState}>Loading orders...</div>
      ) : (
        <div className={styles.tableCard}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className={styles.mono}>
                    <Link href={`/orders/${order.id}`} className={styles.orderLink} title="Open this order">
                      {order.publicNumber}
                    </Link>
                  </td>
                  <td>
                    <div className={styles.customerName}>{order.customer?.name || '—'}</div>
                    <div className={styles.phone}>{order.customer?.phone}</div>
                    {order.customer?.id && (
                      <div className={styles.userIdRow} title={`User ID: ${order.customer.id}`}>
                        <span className={styles.userId}>ID {order.customer.id.slice(0, 8)}</span>
                        <button
                          className={styles.copyBtn}
                          onClick={() => order.customer && copyUserId(order.customer.id)}
                          aria-label={`Copy user ID ${order.customer.id}`}
                        >
                          {copiedUser === order.customer.id ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    )}
                  </td>
                  <td className={styles.date}>
                    {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    {order.waitingMinutes != null && (
                      <div className={order.overdue ? styles.waitingOverdue : styles.waiting}>
                        waiting {formatWaiting(order.waitingMinutes)}
                      </div>
                    )}
                  </td>
                  <td>
                    {/* what is in the order, at a glance; the order page has the rest */}
                    {(order.items || []).slice(0, 2).map((i, n) => (
                      <div key={n} className={styles.itemLine}>
                        {i.productTitle}{i.variantName ? ` (${i.variantName})` : ''} <span className={styles.itemQty}>×{i.qty}</span>
                      </div>
                    ))}
                    {order.itemCount > 2 && <div className={styles.itemMore}>+{order.itemCount - 2} more</div>}
                  </td>
                  <td className={styles.price}>{formatPaise(order.totalPaise)}</td>
                  <td>
                    <span className={styles.payBadge}>
                      {order.paymentMode === 'cod' ? 'COD' : 'UPI'}
                    </span>
                  </td>
                  <td>
                    <span className={`${styles.statusBadge} ${styles['status_' + order.status]}`}>
                      {order.status}
                    </span>
                    {order.overdue && (
                      <span
                        className={styles.overdueBadge}
                        title="Still placed after 24 hours. Its stock stays held until you confirm or cancel it."
                      >
                        Overdue
                      </span>
                    )}
                  </td>
                  <td>
                    <OrderActions order={order} onChanged={refreshOrders} />
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={8} className={styles.empty}>
                    <div className={styles.emptyIcon}>&#128230;</div>
                    <div>No orders found</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {!loading && orders.length > 0 && (
        <div className={styles.loadMoreBar}>
          <span className={styles.loadMoreInfo}>
            {hasMore ? `Showing ${orders.length} orders` : `All ${orders.length} orders shown`}
          </span>
          {hasMore && (
            <button className={styles.loadMoreBtn} onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? 'Loading...' : 'Load more'}
            </button>
          )}
          {loadError && <span className={styles.loadMoreError}>{loadError}</span>}
        </div>
      )}

    </AdminLayout>
  );
}
