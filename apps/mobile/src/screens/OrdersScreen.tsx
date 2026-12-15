import React, { useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Package, ArrowRight } from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing, borderRadius } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { useTopPadding } from '../utils/safeArea';
import RefreshButton from '../components/RefreshButton';
import LoadFailed from '../components/LoadFailed';
import ProductImage from '../components/ProductImage';
import EmptyStateScreen from '../components/EmptyStateScreen';
import EmptyOrdersArt from '../components/EmptyOrdersArt';
import { describeLoadFailure, type LoadFailure } from '../services/loadFailure';
import { loadToken, getOrders, formatPaise, type OrderSummary } from '../services/api';
import { appendUnique } from '../services/paging';
import type { ScreenNavigation } from '../navigation/types';

const getStatusStyles = (colors: ColorPalette): Record<string, { bg: string; text: string }> => ({
  placed: { bg: colors.surfaceMuted, text: colors.primary },
  confirmed: { bg: colors.statusConfirmedBg, text: colors.statusConfirmedText },
  dispatched: { bg: colors.statusPackedBg, text: colors.statusPackedText },
  shipped: { bg: colors.statusShippedBg, text: colors.statusShippedText },
  delivered: { bg: colors.accentBg, text: colors.accentDark },
  cancelled: { bg: colors.statusCancelledBg, text: colors.statusCancelledText },
});

interface Props { navigation: ScreenNavigation; }

export default function OrdersScreen({ navigation }: Props) {
  const { colors, isDark } = useTheme();
  const tabOffset = useTabBarOffset();
  const topPad = useTopPadding(56);
  const styles = useMemo(() => createStyles(colors), [colors]);
  const statusStyles = useMemo(() => getStatusStyles(colors), [colors]);
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0); // every order of this customer, not just the ones loaded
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

  // Reads the first page again (screen focused, or pull to refresh)
  const checkAndLoad = async () => {
    const hasToken = await loadToken();
    setLoggedIn(hasToken);
    if (hasToken) {
      try {
        const page = await getOrders();
        setOrders(page.items);
        setCursor(page.cursor);
        setHasMore(page.hasMore);
        setTotal(page.total);
        setLoadError(''); setFailure(null);
      } catch (err) {
        setOrders([]);
        setHasMore(false);
        setTotal(0);
        setFailure(describeLoadFailure(err, 'Could not load your orders.'));
      }
    }
    setLoading(false);
    setRefreshing(false);
  };

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    setLoadError('');
    try {
      const page = await getOrders({ cursor });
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
    return <LoadFailed failure={failure} onRetry={checkAndLoad} />;
  }

  if (orders.length === 0) {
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

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 + tabOffset }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); checkAndLoad(); }} tintColor={colors.primary} />}
    >
      <View style={[styles.header, { paddingTop: topPad }]}>
        <Text style={styles.pageTitle}>My Orders</Text>
        <RefreshButton onRefresh={() => { setRefreshing(true); checkAndLoad(); }} />
      </View>

      <View style={styles.summaryBanner}>
        <View style={styles.summaryLeft}>
          <Package size={18} color={colors.accent} strokeWidth={2} />
          <Text style={styles.summaryText}>{total || orders.length} Handcrafted Orders</Text>
        </View>
        <Text style={styles.summaryLabel}>ARTISAN CERTIFIED</Text>
      </View>

      {orders.map((order) => {
        const sc = statusStyles[order.status] || statusStyles.placed;
        const firstItem = order.items?.[0];
        const moreCount = (order.itemCount || order.items?.length || 0) - 1;

        return (
          <TouchableOpacity
            key={order.id}
            style={styles.orderCard}
            onPress={() => navigation.navigate('OrderDetail', { orderId: order.id })}
            activeOpacity={0.9}
          >
            <View style={styles.cardHeader}>
              <View>
                <Text style={styles.orderNumber}>{order.publicNumber}</Text>
                <Text style={styles.orderDate}>
                  {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
                <Text style={[styles.statusText, { color: sc.text }]}>
                  {order.status.replace('_', ' ').toUpperCase()}
                </Text>
              </View>
            </View>

            <View style={styles.itemPreview}>
              <View style={styles.itemThumb}>
                <ProductImage uri={firstItem?.imageUrl} alt={firstItem?.productTitle || 'Handloom saree'} />
              </View>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName} numberOfLines={1}>
                  {firstItem?.productTitle || 'Handloom Saree'}
                </Text>
                <Text style={styles.itemMeta}>
                  {firstItem?.variantName || ''} · Qty: {firstItem?.qty || 1}
                </Text>
                {moreCount > 0 && (
                  <Text style={styles.moreItems}>+{moreCount} more item{moreCount > 1 ? 's' : ''}</Text>
                )}
              </View>
            </View>

            <View style={styles.cardFooter}>
              <View>
                <Text style={styles.totalLabel}>ORDER TOTAL</Text>
                <Text style={styles.totalValue}>{formatPaise(order.totalPaise)}</Text>
              </View>
              <View style={styles.viewDetailsBtn}>
                <Text style={styles.viewDetailsText}>View Details</Text>
                <ArrowRight size={16} color={colors.primary} strokeWidth={2} />
              </View>
            </View>
          </TouchableOpacity>
        );
      })}

      {hasMore && (
        <TouchableOpacity style={styles.outlineBtn} onPress={loadMore} disabled={loadingMore} activeOpacity={0.8}>
          {loadingMore
            ? <ActivityIndicator size="small" color={colors.primary} />
            : <Text style={styles.outlineBtnText}>Load more orders</Text>}
        </TouchableOpacity>
      )}
      {!!loadError && <Text style={styles.loadError}>{loadError}</Text>}

      <View style={styles.supportNote}>
        <View style={styles.supportBar} />
        <Text style={styles.supportText}>
          {hasMore ? `Showing ${orders.length} of ${total} orders` : `All ${orders.length} orders shown`} · Need help with an order?
        </Text>
        <TouchableOpacity>
          <Text style={styles.supportLink}>Contact support</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: spacing.margin, paddingBottom: 100 },
  center: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: colors.background, paddingHorizontal: spacing.xl, gap: 8,
  },
  emptyTitle: { fontFamily: 'NotoSerif-Regular', fontSize: 20, color: colors.textPrimary, marginTop: spacing.md },
  emptySubtext: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textSecondary },
  primaryBtn: {
    marginTop: spacing.md, backgroundColor: colors.primary, borderRadius: 6,
    paddingVertical: 12, paddingHorizontal: 32,
  },
  primaryBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.white },
  outlineBtn: {
    marginTop: spacing.md, borderWidth: 1, borderColor: colors.primary,
    borderRadius: 6, paddingVertical: 12, paddingHorizontal: 32, alignItems: 'center',
  },
  outlineBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.primary },
  loadError: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.error, textAlign: 'center', marginTop: 8 },

  header: { paddingTop: 56, marginBottom: spacing.md, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pageTitle: { fontFamily: 'NotoSerif-Regular', fontSize: 22, color: colors.textPrimary, letterSpacing: -0.2 },

  summaryBanner: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.md, paddingVertical: 10,
    backgroundColor: colors.surfaceAlt, borderRadius: borderRadius.md, marginBottom: spacing.md,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  summaryLeft: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  summaryText: { fontFamily: 'DMSans-Medium', fontSize: 12, color: colors.textSecondary },
  summaryLabel: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.accent, letterSpacing: 1.5 },

  orderCard: {
    backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.md,
    marginBottom: spacing.md,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },

  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  orderNumber: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary, letterSpacing: -0.2 },
  orderDate: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: borderRadius.full },
  statusText: { fontFamily: 'DMSans-SemiBold', fontSize: 11, letterSpacing: 1, textTransform: 'uppercase' },

  itemPreview: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.surfaceAlt, padding: 4, borderRadius: 8, marginTop: spacing.md,
  },
  itemThumb: { width: 48, height: 64, borderRadius: 8, overflow: 'hidden', backgroundColor: colors.placeholder },
  itemInfo: { flex: 1, justifyContent: 'center' },
  itemName: { fontFamily: 'DMSans-Medium', fontSize: 14, color: colors.textPrimary },
  itemMeta: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  moreItems: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.primary, marginTop: 4 },

  cardFooter: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: spacing.md, paddingTop: spacing.sm,
  },
  totalLabel: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.textTertiary, letterSpacing: 1 },
  totalValue: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary, letterSpacing: -0.3 },
  viewDetailsBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  viewDetailsText: { fontFamily: 'DMSans-Medium', fontSize: 13, color: colors.primary, letterSpacing: 0.2 },

  supportNote: { alignItems: 'center', marginTop: spacing.md, gap: 4 },
  supportBar: { width: 32, height: 4, borderRadius: 2, backgroundColor: colors.surfaceMuted, marginBottom: 4 },
  supportText: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary, textAlign: 'center' },
  supportLink: { fontFamily: 'DMSans-Medium', fontSize: 13, color: colors.primary, textDecorationLine: 'underline' },
});
