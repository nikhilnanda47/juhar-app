import React, { useEffect, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Linking, RefreshControl, useWindowDimensions,
} from 'react-native';
import {
  Check, Truck, MapPin, Package, Copy, Wallet, ReceiptText, Headset,
} from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { getOrder, cancelOrder, formatPaise, messageOf, type Order } from '../services/api';
import { useCopyToClipboard } from '../utils/useCopyToClipboard';
import LoadFailed from '../components/LoadFailed';
import ProductImage from '../components/ProductImage';
import IkatMotif from '../components/IkatMotif';
import { formatPhone } from '../utils/formatPhone';
import { formatDeliveryRange, DEFAULT_DELIVERY_DAYS } from '../services/deliveryDates';
import { describeLoadFailure, type LoadFailure } from '../services/loadFailure';
import { useLatest } from '../utils/hooks';
import type { ScreenNavigation } from '../navigation/types';

const TIMELINE_STEPS = ['placed', 'confirmed', 'dispatched', 'shipped', 'delivered'];
const STEP_LABELS: Record<string, string> = {
  placed: 'Order Placed', confirmed: 'Order Confirmed', dispatched: 'Packed & Dispatched', shipped: 'Out for Delivery', delivered: 'Delivered',
};
// what a step says until it has happened
const STEP_HINTS: Record<string, string> = {
  placed: 'Your order has been placed.',
  confirmed: 'We will notify you once your order is confirmed.',
  dispatched: 'Your order will be packed and dispatched soon.',
  shipped: 'Your order is on the way to your address.',
  delivered: 'Your order will be marked as delivered here.',
};

/** "14 Dec 2026, 9:41 PM" */
function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const date = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
  return `${date}, ${time}`;
}
const POST_DELIVERY_LABELS: Record<string, string> = {
  return_requested: 'Return Requested', return_approved: 'Return Approved', return_rejected: 'Return Rejected',
  returned: 'Returned', refund_pending: 'Refund in Progress', refunded: 'Refunded',
};

interface Props { navigation: ScreenNavigation; route: { params: { orderId: string } }; }

export default function OrderDetailScreen({ route, navigation }: Props) {
  const { orderId } = route.params;
  const { colors, isDark } = useTheme();
  const tabOffset = useTabBarOffset();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const brand = isDark ? '#D9909F' : colors.primary; // burgundy that stays readable on the dark surfaces
  const { width } = useWindowDimensions();
  const narrow = width < 360;
  const { copiedKey, copy } = useCopyToClipboard();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failure, setFailure] = useState<LoadFailure | null>(null); // why the order could not be loaded
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const load = async () => {
    try { setOrder(await getOrder(orderId)); setFailure(null); } catch (err) { setFailure(describeLoadFailure(err, 'Could not load this order.')); }
    setLoading(false);
  };
  // read the order when the screen opens, and again if it is opened for another order. (load is read through a box that
  // always holds the newest one: the order should reload when the ORDER changes, not whenever the function is recreated.)
  const reload = useLatest(load);
  useEffect(() => { reload.current(); }, [orderId, reload]);

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  if (!order && failure && failure.kind !== 'not_found') return <LoadFailed failure={failure} onRetry={load} />;
  if (!order) return <View style={styles.center}><Text style={styles.errorText}>Order not found</Text></View>;

  // when each step of the timeline happened (the order's own timestamps)
  const stepTimes: Record<string, string | null | undefined> = {
    placed: order.createdAt,
    confirmed: order.confirmedAt,
    dispatched: order.dispatchedAt,
    shipped: order.shippedAt,
    delivered: order.deliveredAt,
  };
  const currentIdx = TIMELINE_STEPS.indexOf(order.status);
  const isCancelled = order.status === 'cancelled';
  const postDeliveryLabel = POST_DELIVERY_LABELS[order.status];
  const canCancel = order.status === 'placed' || order.status === 'confirmed';
  const addr = order.addressSnapshot;
  const itemCount = (order.items ?? []).reduce((sum, i) => sum + i.qty, 0);
  const itemsLabel = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;
  const placedAt = new Date(order.createdAt);
  // 5 to 7 business days from the day it was placed; not shown once delivered or cancelled
  const showDelivery = !isCancelled && order.status !== 'delivered' && !postDeliveryLabel && !Number.isNaN(placedAt.getTime());
  const delivery = showDelivery ? formatDeliveryRange(placedAt, DEFAULT_DELIVERY_DAYS.min, DEFAULT_DELIVERY_DAYS.max) : '';
  const supportMail = () => {
    Linking.openURL(`mailto:hello@juhar.co.in?subject=${encodeURIComponent(`Help with order ${order.publicNumber}`)}`).catch(() => {});
  };

  const handleCancel = async () => {
    setCancelling(true);
    setCancelError('');
    try {
      setOrder(await cancelOrder(orderId, 'Cancelled by customer'));
      setConfirmCancel(false);
    } catch (err) {
      setCancelError(messageOf(err, 'Could not cancel. Please try again.'));
    }
    setCancelling(false);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: 32 + tabOffset }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={async () => {
          setRefreshing(true);
          try { setOrder(await getOrder(orderId)); } catch {}
          setRefreshing(false);
        }} tintColor={colors.primary} />
      }
    >
      {/* Title, order ID and when it was placed */}
      <Text style={styles.pageTitle} accessibilityRole="header">Order Details</Text>
      <TouchableOpacity style={styles.idRow} onPress={() => copy('order', order.publicNumber)} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={`Order ID ${order.publicNumber}. Tap to copy`}>
        <Text style={styles.idText} numberOfLines={1}>Order ID: <Text style={styles.idNumber}>{order.publicNumber}</Text></Text>
        {copiedKey === 'order'
          ? <><Check size={20} color={brand} strokeWidth={2.5} /><Text style={styles.copiedText}>Copied</Text></>
          : <Copy size={20} color={brand} strokeWidth={1.6} />}
      </TouchableOpacity>
      <Text style={styles.placedText}>Placed on {formatDateTime(order.createdAt)}</Text>

      {/* 1. Order Status */}
      <View style={[styles.card, { marginTop: spacing.md }]}>
        <View style={styles.statusHead}>
          <Text style={styles.cardTitle}>Order Status</Text>
          {showDelivery && (
            <View style={styles.deliveryChip}>
              <Truck size={narrow ? 22 : 28} color={colors.success} strokeWidth={1.4} />
              <View>
                <Text style={styles.deliveryChipLabel}>Estimated Delivery</Text>
                <Text style={styles.deliveryChipDate}>{delivery}</Text>
              </View>
            </View>
          )}
        </View>

        {isCancelled ? (
          <View style={styles.cancelledBanner}>
            <Text style={styles.cancelledText}>Order Cancelled</Text>
            {order.cancellationReason && <Text style={styles.cancelReason}>{order.cancellationReason}</Text>}
          </View>
        ) : (
          <View style={{ marginTop: 14 }}>
            {TIMELINE_STEPS.map((step, idx) => {
              const isDone = idx <= currentIdx;
              const isLast = idx === TIMELINE_STEPS.length - 1;
              const when = formatDateTime(stepTimes[step]);
              return (
                <View key={step} style={styles.timelineRow}>
                  <View style={styles.timelineLeft}>
                    <View style={[styles.timelineNode, isDone && styles.nodeComplete]}>
                      {isDone && <Check size={16} color="#fff" strokeWidth={3} />}
                    </View>
                    {!isLast && <View style={[styles.timelineLine, idx < currentIdx && styles.timelineLineDone]} />}
                  </View>
                  <View style={styles.timelineContent}>
                    <Text style={[styles.stepLabel, isDone && styles.stepLabelDone]}>{STEP_LABELS[step]}</Text>
                    <Text style={styles.stepNote}>{isDone && when ? when : STEP_HINTS[step]}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Post-delivery return/refund status */}
      {postDeliveryLabel && (
        <View style={[styles.card, styles.postDeliveryCard]}>
          <Package size={18} color={colors.accent} strokeWidth={1.5} />
          <Text style={styles.postDeliveryText}>{postDeliveryLabel}</Text>
        </View>
      )}

      {/* 2. Tracking */}
      {(order.shipments?.length ?? 0) > 0 && (
        <>
          <Text style={styles.sectionTitle}>Tracking Information</Text>
          <View style={styles.card}>
            {order.shipments?.map((s) => (
              <View key={s.id}>
                <View style={styles.trackingHeader}>
                  <View style={styles.iconTileSmall}><Truck size={22} color={brand} strokeWidth={1.5} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.mutedLabel}>Courier Partner</Text>
                    <Text style={styles.trackingCarrier}>{s.carrier}</Text>
                  </View>
                </View>
                <View style={styles.trackingIdBox}>
                  <View style={{ flexShrink: 1 }}>
                    <Text style={styles.trackingIdLabel}>Tracking consignment no.</Text>
                    <Text style={styles.trackingId}>{s.trackingId}</Text>
                  </View>
                  <TouchableOpacity style={styles.copyBtn} onPress={() => copy(s.id, s.trackingId ?? '')} accessibilityRole="button">
                    <Text style={styles.copyBtnText}>{copiedKey === s.id ? 'Copied' : 'Copy'}</Text>
                    {copiedKey === s.id
                      ? <Check size={14} color={brand} strokeWidth={2.5} />
                      : <Copy size={14} color={brand} strokeWidth={2} />}
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        </>
      )}

      {/* 3. Items */}
      <Text style={styles.sectionTitle}>{`Order Items (${itemCount})`}</Text>
      <View style={styles.card}>
        {order.items?.map((item, idx) => (
          <View key={item.id}>
            <TouchableOpacity
              style={styles.itemRow}
              activeOpacity={0.7}
              onPress={() => item.productSlug && navigation.push('ProductDetail', { slug: item.productSlug })}
              accessibilityRole="button"
              accessibilityLabel={item.productTitle}
            >
              <View style={styles.itemThumb}>
                <ProductImage uri={item.imageUrl} alt={item.productTitle} />
              </View>
              <View style={styles.itemDetails}>
                <Text style={styles.itemName} numberOfLines={2}>{item.productTitle}</Text>
                <Text style={styles.itemMeta}>{[item.variantName, `Qty: ${item.qty}`].filter(Boolean).join(' · ')}</Text>
                <Text style={styles.itemPrice}>{formatPaise(item.totalPaise)}</Text>
              </View>
            </TouchableOpacity>
            {idx < order.items.length - 1 && <View style={styles.hairline} />}
          </View>
        ))}
      </View>

      {/* 4. Delivery Address */}
      {addr && (
        <>
          <Text style={styles.sectionTitle}>Delivery Address</Text>
          <View style={styles.card}>
            <View style={styles.addrRow}>
              <View style={styles.iconTileSmall}><MapPin size={22} color={brand} strokeWidth={1.6} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.addrName}>{addr.recipientName}</Text>
                <Text style={styles.addrPhone}>{formatPhone(addr.recipientPhone)}</Text>
                <Text style={styles.addrLine}>
                  {[[addr.line1, addr.line2, addr.landmark, addr.city, addr.state].filter(Boolean).join(', '), addr.pinCode].filter(Boolean).join(' – ')}
                </Text>
              </View>
            </View>
          </View>
        </>
      )}

      {/* 5. Payment Summary */}
      <Text style={styles.sectionTitle}>Payment Summary</Text>
      <View style={styles.card}>
        <View style={styles.payModeRow}>
          <View style={styles.iconTileSmall}><Wallet size={22} color={brand} strokeWidth={1.5} /></View>
          <Text style={styles.payModeLabel}>Payment Method</Text>
          <View style={styles.payModeValue}>
            <Text style={styles.payModeText}>{order.paymentMode === 'cod' ? 'Cash on Delivery (COD)' : 'UPI'}</Text>
            {order.paymentMode === 'cod' && <Text style={styles.payModeSub}>Pay when your order is delivered.</Text>}
          </View>
        </View>
        <View style={styles.hairline} />
        <View style={styles.payModeRow}>
          <View style={[styles.iconTileSmall, { alignSelf: 'flex-start' }]}><ReceiptText size={22} color={brand} strokeWidth={1.5} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.payModeLabel}>Price Details</Text>
            <View style={styles.payRow}>
              <Text style={styles.payLabel}>Subtotal ({itemsLabel})</Text>
              <Text style={styles.payValue}>{formatPaise(order.subtotalPaise)}</Text>
            </View>
            <View style={styles.payRow}>
              <Text style={styles.payLabel}>Shipping Charges</Text>
              <Text style={[styles.payValue, order.shippingPaise === 0 && { color: colors.success, fontFamily: 'DMSans-SemiBold' }]}>
                {order.shippingPaise === 0 ? 'FREE' : formatPaise(order.shippingPaise)}
              </Text>
            </View>
            {order.discountPaise > 0 && (
              <View style={styles.payRow}>
                <Text style={[styles.payLabel, { color: colors.success }]}>Discount</Text>
                <Text style={[styles.payValue, { color: colors.success }]}>−{formatPaise(order.discountPaise)}</Text>
              </View>
            )}
          </View>
        </View>
        {order.paymentStatus === 'refund_pending' ? (
          <View style={[styles.payTotalRow, styles.refundRow]}>
            <View style={{ flexShrink: 1 }}>
              <Text style={[styles.payTotalLabel, { color: colors.warning }]}>Refund in Progress</Text>
              <Text style={[styles.payTotalSub, { color: colors.warning }]}>5–7 business days</Text>
            </View>
            <Text style={[styles.payTotalValue, { color: colors.warning }]}>{formatPaise(order.totalPaise)}</Text>
          </View>
        ) : order.paymentStatus === 'refunded' ? (
          <View style={[styles.payTotalRow, styles.refundedRow]}>
            <View style={{ flexShrink: 1 }}>
              <Text style={[styles.payTotalLabel, { color: colors.success }]}>Refunded</Text>
              <Text style={[styles.payTotalSub, { color: colors.success }]}>Refund completed</Text>
            </View>
            <Text style={[styles.payTotalValue, { color: colors.success }]}>{formatPaise(order.totalPaise)}</Text>
          </View>
        ) : (
          <View style={styles.payTotalRow}>
            <Text style={styles.payTotalLabel}>Total Payable</Text>
            <Text style={styles.payTotalValue}>{formatPaise(order.totalPaise)}</Text>
          </View>
        )}
      </View>

      {/* Cancel confirmation */}
      {confirmCancel && (
        <View style={styles.cancelConfirmCard}>
          <Text style={styles.cancelConfirmTitle}>Cancel this order?</Text>
          <Text style={styles.cancelConfirmBody}>This cannot be undone. The artisan will be notified.</Text>
          {cancelError ? <Text style={styles.cancelConfirmError}>{cancelError}</Text> : null}
          <View style={styles.cancelConfirmActions}>
            <TouchableOpacity
              style={styles.cancelConfirmNo}
              onPress={() => { setConfirmCancel(false); setCancelError(''); }}
              disabled={cancelling}
              accessibilityRole="button"
            >
              <Text style={styles.cancelConfirmNoText}>Keep my order</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelConfirmYes} onPress={handleCancel} disabled={cancelling} accessibilityRole="button">
              <Text style={styles.cancelConfirmYesText}>{cancelling ? 'Cancelling…' : 'Yes, cancel'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Actions */}
      <View style={styles.actions}>
        {canCancel && !confirmCancel && (
          <TouchableOpacity
            style={styles.outlineBtn}
            onPress={() => { setConfirmCancel(true); setCancelError(''); }}
            disabled={cancelling}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Text style={styles.outlineBtnText}>Cancel Order</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.filledBtn} onPress={supportMail} activeOpacity={0.85} accessibilityRole="button">
          <Headset size={20} color={colors.white} strokeWidth={1.75} />
          <Text style={styles.filledBtnText}>{narrow ? "Support" : "Contact Support"}</Text>
        </TouchableOpacity>
      </View>

      {/* the faint ikat border, running edge to edge under the buttons */}
      <View style={styles.border} pointerEvents="none">
        {Array.from({ length: Math.ceil(width / 44) + 1 }, (_, i) => (
          <IkatMotif key={i} variant={i % 4} size={44} primary={colors.primary} accent={colors.accent} />
        ))}
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: ColorPalette, isDark = false) => {
  const tint = isDark ? 'rgba(217,144,159,0.14)' : 'rgba(139,58,74,0.09)';
  const brand = isDark ? '#D9909F' : colors.primary;
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: spacing.margin, paddingTop: spacing.sm },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  errorText: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.error },

  pageTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 26, lineHeight: 34, color: colors.textPrimary },
  idRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, alignSelf: 'flex-start', maxWidth: '100%' },
  idText: { flexShrink: 1, fontFamily: 'DMSans-Regular', fontSize: 15, color: colors.textPrimary },
  idNumber: { fontFamily: 'DMSans-Bold' },
  copiedText: { fontFamily: 'DMSans-Medium', fontSize: 13, color: brand },
  placedText: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textSecondary, marginTop: 4 },

  sectionTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 19, lineHeight: 26, color: colors.textPrimary, marginTop: spacing.lg, marginBottom: 10 },
  card: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 19, color: colors.textPrimary },
  hairline: { height: 1, backgroundColor: colors.border, marginVertical: 12 },
  iconTileSmall: { width: 42, height: 42, borderRadius: 10, backgroundColor: tint, justifyContent: 'center', alignItems: 'center' },
  mutedLabel: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textSecondary },

  // Status
  statusHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  deliveryChip: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.statusDeliveredBg, borderRadius: 12,
    paddingVertical: 8, paddingHorizontal: 12,
  },
  deliveryChipLabel: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textSecondary },
  deliveryChipDate: { fontFamily: 'DMSans-Bold', fontSize: 18, color: colors.success },

  timelineRow: { flexDirection: 'row' },
  timelineLeft: { width: 32, alignItems: 'center' },
  timelineNode: {
    width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: colors.borderMedium, backgroundColor: colors.surface,
    justifyContent: 'center', alignItems: 'center', zIndex: 1,
  },
  nodeComplete: { backgroundColor: colors.success, borderColor: colors.success },
  timelineLine: { flex: 1, width: 2, backgroundColor: colors.borderMedium, marginVertical: 2 },
  timelineLineDone: { backgroundColor: colors.success },
  timelineContent: { flex: 1, paddingLeft: 12, paddingBottom: 16, marginTop: -2 },
  stepLabel: { fontFamily: 'DMSans-Medium', fontSize: 17, color: colors.textSecondary },
  stepLabelDone: { fontFamily: 'DMSans-SemiBold', color: colors.success },
  stepNote: { fontFamily: 'DMSans-Regular', fontSize: 13.5, lineHeight: 19, color: colors.textSecondary, marginTop: 2 },

  cancelledBanner: { backgroundColor: colors.statusCancelledBg, borderRadius: 10, padding: 12, marginTop: 14 },
  cancelledText: { fontFamily: 'DMSans-Medium', fontSize: 15, color: colors.statusCancelledText },
  cancelReason: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.statusCancelledText, marginTop: 4 },
  postDeliveryCard: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: spacing.md },
  postDeliveryText: { fontFamily: 'DMSans-Medium', fontSize: 15, color: colors.textPrimary },

  // Tracking
  trackingHeader: { flexDirection: 'row', gap: 12, marginBottom: 12, alignItems: 'center' },
  trackingCarrier: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary },
  trackingIdBox: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8,
    backgroundColor: tint, borderRadius: 12, padding: 12,
  },
  trackingIdLabel: { fontFamily: 'DMSans-Regular', fontSize: 12.5, color: colors.textSecondary },
  trackingId: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary, letterSpacing: 0.5, marginTop: 2 },
  copyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 10, borderWidth: 1, borderColor: colors.border,
  },
  copyBtnText: { fontFamily: 'DMSans-Medium', fontSize: 13, color: brand },

  // Items
  itemRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  itemThumb: { width: 96, height: 76, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.placeholder },
  itemDetails: { flex: 1, minWidth: 0 },
  itemName: { fontFamily: 'DMSans-SemiBold', fontSize: 15, lineHeight: 21, color: colors.textPrimary },
  itemMeta: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textSecondary, marginTop: 3 },
  itemPrice: { fontFamily: 'DMSans-Bold', fontSize: 18, color: colors.textPrimary, marginTop: 4 },

  // Address
  addrRow: { flexDirection: 'row', gap: 12 },
  addrName: { fontFamily: 'DMSans-SemiBold', fontSize: 15, color: colors.textPrimary },
  addrPhone: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textPrimary, marginTop: 1 },
  addrLine: { fontFamily: 'DMSans-Regular', fontSize: 14, lineHeight: 21, color: colors.textPrimary, marginTop: 4 },

  // Payment
  payModeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  payModeLabel: { flexShrink: 0, fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textSecondary },
  payModeValue: { flex: 1, alignItems: 'flex-end' },
  payModeText: { fontFamily: 'DMSans-SemiBold', fontSize: 14.5, color: colors.textPrimary, textAlign: 'right' },
  payModeSub: { fontFamily: 'DMSans-Regular', fontSize: 12.5, color: colors.textSecondary, marginTop: 2, textAlign: 'right' },
  payRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, gap: 8 },
  payLabel: { fontFamily: 'DMSans-Regular', fontSize: 14.5, color: colors.textPrimary },
  payValue: { fontFamily: 'DMSans-Medium', fontSize: 14.5, color: colors.textPrimary },
  payTotalRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, gap: 8,
    backgroundColor: tint, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12,
  },
  payTotalLabel: { fontFamily: 'DMSans-Bold', fontSize: 17, color: colors.textPrimary },
  payTotalSub: { fontFamily: 'DMSans-Regular', fontSize: 12.5, marginTop: 2 },
  payTotalValue: { fontFamily: 'DMSans-Bold', fontSize: 20, color: colors.textPrimary },
  refundRow: { backgroundColor: colors.warningBg },
  refundedRow: { backgroundColor: colors.successBg },

  // Cancel confirmation
  cancelConfirmCard: {
    backgroundColor: colors.errorBg, borderRadius: 14, padding: 14, marginTop: spacing.md, borderWidth: 1, borderColor: colors.error,
  },
  cancelConfirmTitle: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary, marginBottom: 4 },
  cancelConfirmBody: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textSecondary, marginBottom: 8 },
  cancelConfirmError: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.error, marginBottom: 8 },
  cancelConfirmActions: { flexDirection: 'row', gap: 10 },
  cancelConfirmNo: { flex: 1, paddingVertical: 12, borderRadius: 24, backgroundColor: colors.surface, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  cancelConfirmNoText: { fontFamily: 'DMSans-Medium', fontSize: 14, color: colors.textPrimary },
  cancelConfirmYes: { flex: 1, paddingVertical: 12, borderRadius: 24, backgroundColor: colors.error, alignItems: 'center' },
  cancelConfirmYesText: { fontFamily: 'DMSans-Medium', fontSize: 14, color: '#fff' },

  // Buttons
  actions: { flexDirection: 'row', gap: 10, marginTop: spacing.lg },
  outlineBtn: {
    flex: 1, height: 52, borderRadius: 26, borderWidth: 1.5, borderColor: colors.primary, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8,
  },
  outlineBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 15, color: brand },
  filledBtn: {
    flex: 1, height: 52, borderRadius: 26, backgroundColor: colors.primary, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, paddingHorizontal: 8,
  },
  filledBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 15, color: colors.white },
  border: { marginTop: spacing.lg, marginHorizontal: -spacing.margin, flexDirection: 'row', opacity: 0.4, overflow: 'hidden', height: 44 },
  });
};
