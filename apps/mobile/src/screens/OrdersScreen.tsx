import React, { useState, useCallback, useMemo, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl, useWindowDimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { ArrowRight, Heart, Package, Truck, CheckCircle2, XCircle, RotateCcw } from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { useTopPadding } from '../utils/safeArea';
import LoadFailed from '../components/LoadFailed';
import ProductImage from '../components/ProductImage';
import EmptyStateScreen from '../components/EmptyStateScreen';
import EmptyOrdersArt from '../components/EmptyOrdersArt';
import Wordmark from '../components/Wordmark';
import IkatMotif from '../components/IkatMotif';
import { describeLoadFailure, type LoadFailure } from '../services/loadFailure';
import { loadToken, getOrders, formatPaise, type OrderSummary } from '../services/api';
import { appendUnique } from '../services/paging';
import { formatDateTime } from '../utils/formatDateTime';
import { formatDeliveryRange, DEFAULT_DELIVERY_DAYS } from '../services/deliveryDates';
import type { ScreenNavigation } from '../navigation/types';

// The four tabs under the title. "Active" is every order that is still on its way to the customer.
type Filter = 'all' | 'active' | 'delivered' | 'cancelled';
const ACTIVE_STATUSES = ['placed', 'confirmed', 'dispatched', 'shipped'];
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

const STATUS_LABELS: Record<string, string> = {
  placed: 'Order Placed', confirmed: 'Confirmed', dispatched: 'Dispatched', shipped: 'Shipped',
  delivered: 'Delivered', cancelled: 'Cancelled',
};
const titleCase = (status: string) => status.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/** how many orders a tab holds, from the per-status counts the API sends */
const countFor = (counts: Record<string, number>, filter: Filter) =>
  filter === 'all'
    ? Object.values(counts).reduce((sum, n) => sum + n, 0)
    : FILTER_STATUSES[filter].reduce((sum, status) => sum + (counts[status] ?? 0), 0);

interface Props { navigation: ScreenNavigation; }

export default function OrdersScreen({ navigation }: Props) {
  const { colors, isDark } = useTheme();
  const tabOffset = useTabBarOffset();
  const topPad = useTopPadding(48);
  const { width } = useWindowDimensions();
  const narrow = width < 360;
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const brand = isDark ? '#D9909F' : colors.primary; // burgundy that stays readable on the dark surfaces
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0); // orders in the tab being shown, not just the ones loaded
  const [counts, setCounts] = useState<Record<string, number>>({}); // orders in each status, whatever the tab
  const [filter, setFilter] = useState<Filter>('all');
  const filterRef = useRef<Filter>('all'); // the tab the screen reloads when it is focused again
  const [switching, setSwitching] = useState(false); // a tab was tapped and its orders are on their way
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [failure, setFailure] = useState<LoadFailure | null>(null); // why the first page could not be loaded
  // the picture for the screens with no orders to show
  const ordersArt = (size: number) => (
    <EmptyOrdersArt
      size={size}
      primary={colors.primary}
      accent={colors.accent}
      backdrop={isDark ? 'rgba(181,149,107,0.12)' : 'rgba(232,150,110,0.15)'}
      backdropInner={isDark ? 'rgba(181,149,107,0.10)' : 'rgba(255,238,228,0.9)'}
      cloth={isDark ? '#F2E6D4' : colors.white}
      front={isDark ? '#3B312D' : '#FBEBDD'}
      side={isDark ? '#2B2421' : '#F0C7A3'}
      top={isDark ? '#4A3D38' : '#FFF6EE'}
    />
  );

  useFocusEffect(useCallback(() => { checkAndLoad(); }, []));

  // Reads the first page of a tab (screen focused, pull to refresh, or another tab tapped)
  const checkAndLoad = async (tab: Filter = filterRef.current) => {
    const hasToken = await loadToken();
    setLoggedIn(hasToken);
    if (hasToken) {
      try {
        const page = await getOrders(FILTER_STATUSES[tab].length ? { status: FILTER_STATUSES[tab].join(',') } : {});
        if (tab !== filterRef.current) return; // another tab was tapped meanwhile: its answer is the one that counts
        setOrders(page.items);
        setCursor(page.cursor);
        setHasMore(page.hasMore);
        setTotal(page.total);
        setCounts(page.counts);
        setLoadError(''); setFailure(null);
      } catch (err) {
        if (tab !== filterRef.current) return;
        setOrders([]);
        setHasMore(false);
        setTotal(0);
        setFailure(describeLoadFailure(err, 'Could not load your orders.'));
      }
    }
    setLoading(false);
    setRefreshing(false);
    setSwitching(false);
  };

  const chooseFilter = (tab: Filter) => {
    if (tab === filter) return;
    filterRef.current = tab;
    setFilter(tab);
    setSwitching(true);
    checkAndLoad(tab);
  };

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    setLoadError('');
    try {
      const statuses = FILTER_STATUSES[filter];
      const page = await getOrders({ cursor, ...(statuses.length ? { status: statuses.join(',') } : {}) });
      setOrders((shown) => appendUnique(shown, page.items));
      setCursor(page.cursor);
      setHasMore(page.hasMore);
      setTotal(page.total);
    } catch {
      setLoadError('Could not load more orders. Tap to try again.');
    } finally {
      setLoadingMore(false);
    }
  };

  // the colours and icon of each status pill
  const pillFor = (status: string): { bg: string; text: string; Icon: typeof Package } => {
    switch (status) {
      case 'placed': return { bg: colors.statusPackedBg, text: colors.statusPackedText, Icon: Package };
      case 'confirmed': return { bg: isDark ? 'rgba(217,144,159,0.16)' : 'rgba(139,58,74,0.10)', text: brand, Icon: Package };
      case 'dispatched': return { bg: colors.statusConfirmedBg, text: colors.statusConfirmedText, Icon: Package };
      case 'shipped': return { bg: colors.statusPlacedBg, text: colors.statusPlacedText, Icon: Truck };
      case 'delivered': return { bg: colors.statusDeliveredBg, text: colors.statusDeliveredText, Icon: CheckCircle2 };
      case 'cancelled': return { bg: colors.statusCancelledBg, text: colors.statusCancelledText, Icon: XCircle };
      default: return { bg: isDark ? 'rgba(217,144,159,0.16)' : 'rgba(139,58,74,0.10)', text: brand, Icon: RotateCcw };
    }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  if (!loggedIn) {
    return (
      <EmptyStateScreen
        title="Orders"
        heading="Log in to view your orders"
        message="Track your deliveries and view your order history in one place."
        buttonLabel="Log In"
        onPress={() => navigation.navigate('Account')}
        art={ordersArt}
      />
    );
  }

  // Could not load the orders: do not say "No orders yet" to someone who has some
  if (orders.length === 0 && failure) {
    return <LoadFailed failure={failure} onRetry={() => checkAndLoad()} />;
  }

  if (orders.length === 0 && filter === 'all') {
    return (
      <EmptyStateScreen
        title="Orders"
        heading="No orders yet"
        message="When you place an order, you can track it here."
        buttonLabel="Start Shopping"
        onPress={() => navigation.navigate('Shop', { screen: 'ExploreList' })}
        art={ordersArt}
      />
    );
  }

  const allCount = countFor(counts, 'all');

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: 32 + tabOffset }]}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); checkAndLoad(); }} tintColor={colors.primary} />}
    >
      {/* Top bar: the wordmark in the middle and the wishlist heart on the right */}
      <View style={[styles.topBar, { paddingTop: topPad }]}>
        <View style={styles.topSide} />
        <Wordmark height={32} />
        <View style={[styles.topSide, { alignItems: 'flex-end' }]}>
          <TouchableOpacity
            style={styles.heartBtn}
            onPress={() => navigation.navigate('Account', { screen: 'Wishlist' })}
            accessibilityRole="button"
            accessibilityLabel="My wishlist"
          >
            <Heart size={26} color={brand} strokeWidth={1.75} />
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.pageTitle} accessibilityRole="header">Orders</Text>
      <Text style={styles.subtitle}>{allCount} {allCount === 1 ? 'order' : 'orders'}</Text>

      {/* The tabs: All, Active, Delivered, Cancelled, each with how many orders it holds */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll} contentContainerStyle={styles.tabs}>
        {FILTERS.map(({ key, label }) => {
          const on = key === filter;
          return (
            <TouchableOpacity
              key={key}
              style={[styles.tab, on && styles.tabOn]}
              onPress={() => chooseFilter(key)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${label} (${countFor(counts, key)})`}
            >
              <Text style={[styles.tabText, on && styles.tabTextOn]}>{label} ({countFor(counts, key)})</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {switching && <ActivityIndicator style={{ marginVertical: 24 }} color={colors.primary} />}
      {!switching && orders.length === 0 && (
        <Text style={styles.emptyFilter}>{EMPTY_FILTER_TEXT[filter]}</Text>
      )}

      {!switching && orders.map((order) => {
        const pill = pillFor(order.status);
        const firstItem = order.items?.[0];
        const moreCount = (order.itemCount || order.items?.length || 0) - 1;
        const onItsWay = ACTIVE_STATUSES.includes(order.status);

        return (
          <TouchableOpacity
            key={order.id}
            style={styles.orderCard}
            onPress={() => navigation.navigate('OrderDetail', { orderId: order.id })}
            activeOpacity={0.9}
            accessibilityRole="button"
            accessibilityLabel={`Order ${order.publicNumber}, ${STATUS_LABELS[order.status] ?? titleCase(order.status)}`}
          >
            <View style={[styles.cardHeader, narrow && { flexDirection: 'column' }]}>
              <View style={{ flex: narrow ? undefined : 1, minWidth: 0 }}>
                <Text style={styles.orderNumber} numberOfLines={1}>{order.publicNumber}</Text>
                <Text style={styles.orderDate}>Placed on {formatDateTime(order.createdAt)}</Text>
              </View>
              <View style={[styles.statusPill, { backgroundColor: pill.bg }, narrow && { marginTop: 8 }]}>
                <pill.Icon size={narrow ? 14 : 16} color={pill.text} strokeWidth={1.8} />
                <Text style={[styles.statusText, { color: pill.text }]} numberOfLines={1}>
                  {STATUS_LABELS[order.status] ?? titleCase(order.status)}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.itemRow}>
              <View style={styles.itemThumb}>
                <ProductImage uri={firstItem?.imageUrl} alt={firstItem?.productTitle || 'Handloom saree'} />
              </View>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName} numberOfLines={2}>
                  {firstItem?.productTitle || 'Handloom Saree'}
                </Text>
                <Text style={styles.itemMeta} numberOfLines={1}>
                  {firstItem?.variantName ? `${firstItem.variantName} · ` : ''}Qty: {firstItem?.qty || 1}
                </Text>
                {moreCount > 0 && (
                  <Text style={styles.moreItems}>+{moreCount} more item{moreCount > 1 ? 's' : ''}</Text>
                )}
                <View style={styles.priceRow}>
                  <Text style={styles.itemPrice}>{formatPaise(firstItem?.totalPaise ?? order.totalPaise)}</Text>
                  {onItsWay && !narrow && (
                    <View style={styles.deliveryChip}>
                      <Truck size={20} color={colors.success} strokeWidth={1.5} />
                      <View>
                        <Text style={styles.deliveryLabel}>Est. Delivery</Text>
                        <Text style={styles.deliveryDates}>
                          {formatDeliveryRange(new Date(order.createdAt), DEFAULT_DELIVERY_DAYS.min, DEFAULT_DELIVERY_DAYS.max)}
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              </View>
            </View>
            {onItsWay && narrow && (
              <Text style={styles.deliveryLine}>
                Est. Delivery {formatDeliveryRange(new Date(order.createdAt), DEFAULT_DELIVERY_DAYS.min, DEFAULT_DELIVERY_DAYS.max)}
              </Text>
            )}

            <View style={styles.divider} />

            <View style={styles.cardFooter}>
              <Text style={styles.totalLabel}>Order Total: <Text style={styles.totalValue}>{formatPaise(order.totalPaise)}</Text></Text>
              <View style={styles.viewDetailsBtn}>
                <Text style={styles.viewDetailsText}>View Details</Text>
                <ArrowRight size={18} color={brand} strokeWidth={2} />
              </View>
            </View>
          </TouchableOpacity>
        );
      })}

      {hasMore && !switching && (
        <TouchableOpacity style={styles.outlineBtn} onPress={loadMore} disabled={loadingMore} activeOpacity={0.8} accessibilityRole="button">
          {loadingMore
            ? <ActivityIndicator size="small" color={colors.primary} />
            : <Text style={styles.outlineBtnText}>Load more orders</Text>}
        </TouchableOpacity>
      )}
      {!!loadError && <Text style={styles.loadError}>{loadError}</Text>}
      {hasMore && !switching && (
        <Text style={styles.shownNote}>Showing {orders.length} of {total} orders</Text>
      )}

      {/* the faint ikat border, running edge to edge under the last card */}
      <View style={styles.border} pointerEvents="none">
        {Array.from({ length: Math.ceil(width / 44) + 1 }, (_, i) => (
          <IkatMotif key={i} variant={i % 4} size={44} primary={colors.primary} accent={colors.accent} />
        ))}
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: ColorPalette, isDark: boolean) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: spacing.margin },
  center: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: colors.background, paddingHorizontal: spacing.xl, gap: 8,
  },
  outlineBtn: {
    marginTop: spacing.xs, borderWidth: 1.5, borderColor: colors.primary,
    borderRadius: 26, height: 48, paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center',
  },
  outlineBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: isDark ? '#D9909F' : colors.primary },
  loadError: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.error, textAlign: 'center', marginTop: 8 },
  shownNote: { fontFamily: 'DMSans-Regular', fontSize: 12.5, color: colors.textSecondary, textAlign: 'center', marginTop: 10 },
  emptyFilter: { fontFamily: 'DMSans-Regular', fontSize: 15, color: colors.textSecondary, textAlign: 'center', marginVertical: 36 },

  // Top bar and title
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: spacing.sm },
  topSide: { width: 44 },
  heartBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-end' },
  pageTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 26, lineHeight: 34, color: colors.textPrimary, marginTop: spacing.sm },
  subtitle: { fontFamily: 'DMSans-Regular', fontSize: 15, color: colors.textSecondary, marginTop: 2 },

  // The tabs
  tabsScroll: { marginHorizontal: -spacing.margin, flexGrow: 0 },
  tabs: { paddingHorizontal: spacing.margin, paddingVertical: spacing.md, gap: 6 },
  tab: {
    height: 40, paddingHorizontal: 9, borderRadius: 20, borderWidth: 1.5, borderColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  tabOn: { backgroundColor: colors.primary },
  tabText: { fontFamily: 'DMSans-SemiBold', fontSize: 13, color: isDark ? '#D9909F' : colors.primary },
  tabTextOn: { color: colors.white },

  // An order
  orderCard: {
    backgroundColor: colors.surface, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, marginBottom: spacing.md,
    borderWidth: 1, borderColor: colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  orderNumber: { fontFamily: 'DMSans-Bold', fontSize: 16, color: colors.textPrimary },
  orderDate: { fontFamily: 'DMSans-Regular', fontSize: 12.5, color: colors.textSecondary, marginTop: 2 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 20, flexShrink: 0 },
  statusText: { fontFamily: 'DMSans-SemiBold', fontSize: 13.5 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: 10 },

  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemThumb: { width: 76, height: 100, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.placeholder },
  itemInfo: { flex: 1, minWidth: 0, justifyContent: 'center' },
  itemName: { fontFamily: 'DMSans-SemiBold', fontSize: 15, lineHeight: 20, color: colors.textPrimary },
  itemMeta: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textSecondary, marginTop: 3 },
  moreItems: { fontFamily: 'DMSans-SemiBold', fontSize: 12, color: isDark ? '#D9909F' : colors.primary, marginTop: 3 },
  itemPrice: { fontFamily: 'DMSans-Bold', fontSize: 19, color: colors.textPrimary },

  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 4 },
  deliveryChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 10, flexShrink: 1,
    backgroundColor: isDark ? 'rgba(61,139,99,0.15)' : 'rgba(61,139,99,0.10)',
  },
  deliveryLabel: { fontFamily: 'DMSans-Regular', fontSize: 11, color: colors.textSecondary },
  deliveryDates: { fontFamily: 'DMSans-Bold', fontSize: 14, color: colors.success },
  deliveryLine: { fontFamily: 'DMSans-SemiBold', fontSize: 13, color: colors.success, marginTop: 8 },

  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  totalLabel: { fontFamily: 'DMSans-Regular', fontSize: 15, color: colors.textPrimary },
  totalValue: { fontFamily: 'DMSans-Bold', fontSize: 15, color: colors.textPrimary },
  viewDetailsBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  viewDetailsText: { fontFamily: 'DMSans-SemiBold', fontSize: 15, color: isDark ? '#D9909F' : colors.primary },

  border: { marginTop: spacing.md, marginHorizontal: -spacing.margin, flexDirection: 'row', opacity: 0.4, overflow: 'hidden', height: 44 },
});
