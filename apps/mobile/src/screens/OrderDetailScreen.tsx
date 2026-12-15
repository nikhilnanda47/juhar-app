import React, { useEffect, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Linking, RefreshControl,
} from 'react-native';
import {
  Check,
  Truck,
  MapPin,
  Package,
  Phone,
  MessageCircle,
  ArrowRight,
  Copy,
  X,
} from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing, borderRadius } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { getOrder, cancelOrder, formatPaise, messageOf, type Order } from '../services/api';
import { useCopyToClipboard } from '../utils/useCopyToClipboard';
import LoadFailed from '../components/LoadFailed';
import ProductImage from '../components/ProductImage';
import { describeLoadFailure, type LoadFailure } from '../services/loadFailure';
import { useLatest } from '../utils/hooks';
import type { ScreenNavigation } from '../navigation/types';

const TIMELINE_STEPS = ['placed', 'confirmed', 'dispatched', 'shipped', 'delivered'];
const STEP_LABELS: Record<string, string> = {
  placed: 'Order Placed', confirmed: 'Confirmed', dispatched: 'Dispatched', shipped: 'Shipped', delivered: 'Delivered',
};
const POST_DELIVERY_LABELS: Record<string, string> = {
  return_requested: 'Return Requested', return_approved: 'Return Approved', return_rejected: 'Return Rejected',
  returned: 'Returned', refund_pending: 'Refund in Progress', refunded: 'Refunded',
};

interface Props { navigation: ScreenNavigation; route: { params: { orderId: string } }; }

export default function OrderDetailScreen({ route, navigation }: Props) {
  const { orderId } = route.params;
  const { colors } = useTheme();
  const tabOffset = useTabBarOffset();
  const styles = useMemo(() => createStyles(colors), [colors]);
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
      contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 + tabOffset }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={async () => {
          setRefreshing(true);
          try { setOrder(await getOrder(orderId)); } catch {}
          setRefreshing(false);
        }} tintColor={colors.primary} />
      }
    >
      {/* Sub-bar */}
      <View style={styles.subBar}>
        <View style={styles.subBarLeft}>
          <View style={styles.codBadge}><Text style={styles.codText}>{order.paymentMode === 'cod' ? 'COD Order' : 'UPI Order'}</Text></View>
          <Text style={styles.subBarDot}>·</Text>
          <Text style={styles.subBarDate}>
            {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
          </Text>
        </View>
        {canCancel && (
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => { setConfirmCancel(true); setCancelError(''); }}
            disabled={cancelling}
          >
            <X size={13} color={colors.error} strokeWidth={2.5} />
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>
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
            >
              <Text style={styles.cancelConfirmNoText}>Keep my order</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelConfirmYes}
              onPress={handleCancel}
              disabled={cancelling}
            >
              <Text style={styles.cancelConfirmYesText}>{cancelling ? 'Cancelling…' : 'Yes, cancel'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* 1. Order Status */}
      <Text style={styles.sectionTitle}>Order Status</Text>
      <View style={styles.card}>
        {isCancelled ? (
          <View style={styles.cancelledBanner}>
            <Text style={styles.cancelledText}>Order Cancelled</Text>
            {order.cancellationReason && <Text style={styles.cancelReason}>{order.cancellationReason}</Text>}
          </View>
        ) : (
          <View>
            {TIMELINE_STEPS.map((step, idx) => {
              const isDone = idx <= currentIdx;
              const isFuture = idx > currentIdx;
              const isLast = idx === TIMELINE_STEPS.length - 1;
              const timestamp = stepTimes[step];
              return (
                <View key={step} style={styles.timelineRow}>
                  <View style={styles.timelineLeft}>
                    <View style={[
                      styles.timelineNode,
                      isDone && styles.nodeComplete,
                    ]}>
                      {isDone && <Check size={13} color="#fff" strokeWidth={3} />}
                      {isFuture && <View style={styles.nodeFutureDot} />}
                    </View>
                    {!isLast && (
                      <View style={[styles.timelineLine, isDone && styles.timelineLineDone]} />
                    )}
                  </View>
                  <View style={[styles.timelineContent, isFuture && { opacity: 0.5 }]}>
                    <View style={styles.timelineContentRow}>
                      <Text style={[styles.stepLabel, (idx === currentIdx) && styles.stepLabelCurrent]}>
                        {STEP_LABELS[step]}
                      </Text>
                      {timestamp && (
                        <Text style={styles.stepTime}>
                          {new Date(timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                      )}
                    </View>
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
          <Package size={16} color={colors.accent} strokeWidth={1.5} />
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
                  <View style={styles.trackingIconWrap}>
                    <Truck size={20} color={colors.accent} strokeWidth={1.5} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.trackingLabel}>Courier Partner</Text>
                    <Text style={styles.trackingCarrier}>{s.carrier}</Text>
                  </View>
                </View>
                <View style={styles.trackingIdBox}>
                  <View>
                    <Text style={styles.trackingIdLabel}>TRACKING CONSIGNMENT NO.</Text>
                    <Text style={styles.trackingId}>{s.trackingId}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.copyBtn}
                    onPress={() => copy(s.id, s.trackingId ?? '')}
                  >
                    <Text style={styles.copyBtnText}>{copiedKey === s.id ? 'Copied' : 'Copy'}</Text>
                    {copiedKey === s.id
                      ? <Check size={14} color={colors.primary} strokeWidth={2.5} />
                      : <Copy size={14} color={colors.primary} strokeWidth={2} />}
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        </>
      )}

      {/* 3. Items */}
      <Text style={styles.sectionTitle}>{`Items (${order.items?.length || 0})`}</Text>
      <View style={styles.card}>
        {order.items?.map((item, idx) => (
          <View key={item.id}>
            <TouchableOpacity
              style={styles.itemRow}
              activeOpacity={0.7}
              onPress={() => item.productSlug && navigation.push('ProductDetail', { slug: item.productSlug })}
            >
              <View style={styles.itemThumb}>
                <ProductImage uri={item.imageUrl} alt={item.productTitle} />
              </View>
              <View style={styles.itemDetails}>
                <Text style={styles.itemName} numberOfLines={1}>{item.productTitle}</Text>
                <Text style={styles.itemMeta}>{item.variantName || item.sku}</Text>
                <View style={styles.itemFooter}>
                  <Text style={styles.itemQty}>{item.variantName?.split(' ')[0] || ''} · Qty: {item.qty}</Text>
                  <Text style={styles.itemPrice}>{formatPaise(item.totalPaise)}</Text>
                </View>
              </View>
            </TouchableOpacity>
            {idx < order.items.length - 1 && <View style={styles.itemDivider} />}
          </View>
        ))}
      </View>

      {/* 4. Delivery Address */}
      {addr && (
        <>
          <Text style={styles.sectionTitle}>Delivery Address</Text>
          <View style={styles.card}>
            <View style={styles.addrRow}>
              <View style={styles.addrIconWrap}>
                <MapPin size={20} color={colors.primary} strokeWidth={1.5} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.addrNameRow}>
                  <Text style={styles.addrName}>{addr.recipientName}</Text>
                  <View style={styles.addrLabelBadge}>
                    <Text style={styles.addrLabelText}>HOME</Text>
                  </View>
                </View>
                <Text style={styles.addrLine}>
                  {[addr.line1, addr.line2, addr.landmark].filter(Boolean).join(', ')}
                </Text>
                <Text style={styles.addrLine}>
                  {addr.city}, {addr.state} — {addr.pinCode}
                </Text>
                <View style={styles.addrPhoneRow}>
                  <Phone size={14} color={colors.textTertiary} strokeWidth={1.5} />
                  <Text style={styles.addrPhone}>{addr.recipientPhone}</Text>
                </View>
              </View>
            </View>
          </View>
        </>
      )}

      {/* 5. Payment Summary */}
      <Text style={styles.sectionTitle}>Payment Summary</Text>
      <View style={styles.card}>
        <View style={styles.payModeRow}>
          <Text style={styles.payModeLabel}>Payment Method</Text>
          <View style={styles.payModeBadge}>
            <Text style={styles.payModeText}>
              {order.paymentMode === 'cod' ? 'Cash on Delivery' : 'UPI'}
            </Text>
          </View>
        </View>
        <View style={styles.payDivider} />
        <View style={styles.payRow}>
          <Text style={styles.payLabel}>Subtotal ({order.items?.length || 0} items)</Text>
          <Text style={styles.payValue}>{formatPaise(order.subtotalPaise)}</Text>
        </View>
        <View style={styles.payRow}>
          <Text style={styles.payLabel}>Shipping</Text>
          <Text style={order.shippingPaise === 0 ? styles.payFree : styles.payValue}>
            {order.shippingPaise === 0 ? 'FREE' : formatPaise(order.shippingPaise)}
          </Text>
        </View>
        <View style={styles.payDivider} />
        {order.paymentStatus === 'refund_pending' ? (
          <View style={[styles.payTotalRow, styles.refundRow]}>
            <View>
              <Text style={[styles.payTotalLabel, { color: colors.warning }]}>Refund in Progress</Text>
              <Text style={[styles.payTotalSub, { color: colors.warning }]}>5–7 business days</Text>
            </View>
            <Text style={[styles.payTotalValue, { color: colors.warning }]}>{formatPaise(order.totalPaise)}</Text>
          </View>
        ) : order.paymentStatus === 'refunded' ? (
          <View style={[styles.payTotalRow, styles.refundedRow]}>
            <View>
              <Text style={[styles.payTotalLabel, { color: colors.success }]}>Refunded</Text>
              <Text style={[styles.payTotalSub, { color: colors.success }]}>Refund completed</Text>
            </View>
            <Text style={[styles.payTotalValue, { color: colors.success }]}>{formatPaise(order.totalPaise)}</Text>
          </View>
        ) : (
          <View style={styles.payTotalRow}>
            <View>
              <Text style={styles.payTotalLabel}>Total to Pay</Text>
              <Text style={styles.payTotalSub}>
                {order.paymentMode === 'cod' ? 'Pay cash on handover' : 'UPI payment'}
              </Text>
            </View>
            <Text style={styles.payTotalValue}>{formatPaise(order.totalPaise)}</Text>
          </View>
        )}
      </View>

      {/* 6. WhatsApp Support */}
      <View style={styles.supportCard}>
        <View style={styles.supportLeft}>
          <View style={styles.supportIconWrap}>
            <MessageCircle size={24} color={colors.whatsapp} strokeWidth={1.5} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.supportTitle}>Need help with this order?</Text>
            <Text style={styles.supportSub}>Chat with weaver support on WhatsApp</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.supportBtn}
          onPress={() => Linking.openURL(`https://wa.me/919876543210?text=Order%20${order.publicNumber}`)}
        >
          <Text style={styles.supportBtnText}>Open</Text>
          <ArrowRight size={14} color={colors.primary} strokeWidth={2} />
        </TouchableOpacity>
      </View>

      <View style={{ height: spacing.xl }} />
    </ScrollView>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: spacing.margin, paddingBottom: 100 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  errorText: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.error },

  subBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, paddingBottom: 4 },
  subBarLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  codBadge: { backgroundColor: colors.accentBg, paddingHorizontal: 8, paddingVertical: 2, borderRadius: borderRadius.full },
  codText: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.accentDark, letterSpacing: 0.5 },
  subBarDot: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textTertiary },
  subBarDate: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textTertiary },
  cancelBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderWidth: 1, borderColor: colors.error, borderRadius: borderRadius.sm,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  cancelBtnText: { fontFamily: 'DMSans-Medium', fontSize: 12, color: colors.error },

  sectionTitle: {
    fontFamily: 'NotoSerif-Regular', fontSize: 20, color: colors.textPrimary,
    marginTop: spacing.xl, marginBottom: 10,
  },
  card: {
    backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.md,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },

  // Timeline
  timelineRow: { flexDirection: 'row', minHeight: 52 },
  timelineLeft: { width: 24, alignItems: 'center' },
  timelineNode: {
    width: 24, height: 24, borderRadius: 12, backgroundColor: colors.surfaceMuted,
    justifyContent: 'center', alignItems: 'center', zIndex: 1,
  },
  nodeComplete: { backgroundColor: colors.success },
  nodeFutureDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.borderMedium },
  timelineLine: { flex: 1, width: 2, backgroundColor: colors.surfaceMuted, marginVertical: 2 },
  timelineLineDone: { backgroundColor: colors.success },
  timelineContent: { flex: 1, paddingLeft: 12, paddingBottom: 12 },
  timelineContentRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stepLabel: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary, letterSpacing: -0.2 },
  stepLabelCurrent: { color: colors.primary },
  stepTime: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textTertiary },

  cancelConfirmCard: {
    backgroundColor: colors.errorBg, borderRadius: borderRadius.md,
    padding: spacing.md, marginTop: spacing.md,
    borderWidth: 1, borderColor: colors.error,
  },
  cancelConfirmTitle: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary, marginBottom: 4 },
  cancelConfirmBody: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textSecondary, marginBottom: 8 },
  cancelConfirmError: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.error, marginBottom: 8 },
  cancelConfirmActions: { flexDirection: 'row', gap: 10 },
  cancelConfirmNo: {
    flex: 1, paddingVertical: 10, borderRadius: borderRadius.sm,
    backgroundColor: colors.surfaceAlt, alignItems: 'center',
  },
  cancelConfirmNoText: { fontFamily: 'DMSans-Medium', fontSize: 14, color: colors.textPrimary },
  cancelConfirmYes: {
    flex: 1, paddingVertical: 10, borderRadius: borderRadius.sm,
    backgroundColor: colors.error, alignItems: 'center',
  },
  cancelConfirmYesText: { fontFamily: 'DMSans-Medium', fontSize: 14, color: '#fff' },

  cancelledBanner: { backgroundColor: colors.statusCancelledBg, borderRadius: 8, padding: 12 },
  cancelledText: { fontFamily: 'DMSans-Medium', fontSize: 14, color: colors.statusCancelledText },
  cancelReason: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.statusCancelledText, marginTop: 4 },

  postDeliveryCard: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: spacing.md },
  postDeliveryText: { fontFamily: 'DMSans-Medium', fontSize: 14, color: colors.textPrimary },

  refundRow: { backgroundColor: colors.warningBg, borderRadius: 8, padding: 10 },
  refundedRow: { backgroundColor: colors.successBg, borderRadius: 8, padding: 10 },

  trackingHeader: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  trackingIconWrap: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceAlt,
    justifyContent: 'center', alignItems: 'center',
  },
  trackingLabel: { fontFamily: 'DMSans-Medium', fontSize: 13, color: colors.textTertiary, letterSpacing: 0.2 },
  trackingCarrier: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary, letterSpacing: -0.2 },
  trackingIdBox: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: colors.surfaceAlt, borderRadius: borderRadius.md, padding: 10,
  },
  trackingIdLabel: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.textTertiary, letterSpacing: 1.5 },
  trackingId: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary, letterSpacing: 1, marginTop: 2 },
  copyBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 2, elevation: 1,
  },
  copyBtnText: { fontFamily: 'DMSans-Medium', fontSize: 13, color: colors.primary },

  itemRow: { flexDirection: 'row', gap: 12, paddingVertical: 10 },
  itemThumb: { width: 60, height: 80, borderRadius: 8, overflow: 'hidden', backgroundColor: colors.placeholder },
  itemDetails: { flex: 1, justifyContent: 'space-between' },
  itemName: { fontFamily: 'DMSans-Medium', fontSize: 16, color: colors.textPrimary },
  itemMeta: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textTertiary, marginTop: 2 },
  itemFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  itemQty: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary },
  itemPrice: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.primary, letterSpacing: -0.3 },
  itemDivider: { height: 1, backgroundColor: colors.surfaceMuted },

  addrRow: { flexDirection: 'row', gap: 12 },
  addrIconWrap: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceAlt,
    justifyContent: 'center', alignItems: 'center',
  },
  addrNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  addrName: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary, letterSpacing: -0.2 },
  addrLabelBadge: { backgroundColor: colors.surfaceMuted, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 },
  addrLabelText: { fontFamily: 'DMSans-SemiBold', fontSize: 10, color: colors.textTertiary, letterSpacing: 1 },
  addrLine: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textSecondary, marginTop: 4, lineHeight: 22 },
  addrPhoneRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  addrPhone: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textTertiary },

  payModeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 8 },
  payModeLabel: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textTertiary },
  payModeBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.accentBg, paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  payModeText: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.accentDark, letterSpacing: 0.3 },
  payDivider: { height: 1, backgroundColor: colors.surfaceMuted, marginVertical: 8 },
  payRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  payLabel: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textSecondary },
  payValue: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textPrimary },
  payFree: { fontFamily: 'DMSans-Medium', fontSize: 12, color: colors.success, letterSpacing: 1, textTransform: 'uppercase' },
  payTotalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingTop: 4 },
  payTotalLabel: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary, letterSpacing: -0.2 },
  payTotalSub: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textTertiary, marginTop: 2 },
  payTotalValue: { fontFamily: 'DMSans-Bold', fontSize: 20, color: colors.primary, letterSpacing: -0.4 },

  supportCard: {
    backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.md,
    marginTop: spacing.lg,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  supportLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  supportIconWrap: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.successBg,
    justifyContent: 'center', alignItems: 'center',
  },
  supportTitle: { fontFamily: 'DMSans-Medium', fontSize: 16, color: colors.textPrimary, letterSpacing: -0.2 },
  supportSub: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textTertiary },
  supportBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.surfaceAlt, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 8,
  },
  supportBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 13, color: colors.primary },
});
