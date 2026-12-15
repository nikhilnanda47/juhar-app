import React, { useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, useWindowDimensions,
} from 'react-native';
import { Check, Truck, ShoppingBag, Copy, Wallet, ReceiptText } from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing } from '../theme';
import { useTopPadding } from '../utils/safeArea';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { BounceIn, FadeInUp } from '../components/AnimatedUI';
import { useCopyToClipboard } from '../utils/useCopyToClipboard';
import { getOrder, formatPaise, type Order } from '../services/api';
import Wordmark from '../components/Wordmark';
import IkatMotif from '../components/IkatMotif';
import OrderPlacedArt from '../components/OrderPlacedArt';
import { formatDeliveryRange, DEFAULT_DELIVERY_DAYS } from '../services/deliveryDates';
import ProductImage from '../components/ProductImage';
import type { ScreenNavigation } from '../navigation/types';

interface Props {
  navigation: ScreenNavigation;
  route: { params: { order: Order } };
}

export default function OrderSuccessScreen({ navigation, route }: Props) {
  const { colors, isDark } = useTheme();
  const tabOffset = useTabBarOffset();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const brand = isDark ? '#D9909F' : colors.primary; // burgundy that stays readable on the dark surfaces
  const topPad = useTopPadding(48);
  const { width } = useWindowDimensions();
  const narrow = width < 360;
  const { order } = route.params;
  // The reply to placing the order has no photos; the order itself does. They are looked up once, by item.
  const [photos, setPhotos] = useState<Record<string, string | null>>({});
  useEffect(() => {
    if (!order.id) return;
    getOrder(order.id)
      .then((o) => setPhotos(Object.fromEntries((o.items ?? []).map((i) => [i.id, i.imageUrl ?? null]))))
      .catch(() => {});
  }, [order.id]);

  const { copiedKey, copy } = useCopyToClipboard();
  const handleCopy = () => copy('order', order.publicNumber);

  const items = order.items ?? [];
  const itemCount = items.reduce((sum, i) => sum + i.qty, 0);
  const itemsLabel = `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`;
  // 5 to 7 business days counted from the day the order was placed
  const placedOn = order.createdAt ? new Date(order.createdAt) : new Date();
  const delivery = formatDeliveryRange(Number.isNaN(placedOn.getTime()) ? new Date() : placedOn, DEFAULT_DELIVERY_DAYS.min, DEFAULT_DELIVERY_DAYS.max);
  const paymentLabel = order.paymentMode === 'cod' ? 'Cash on Delivery (COD)' : 'Paid Online';

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingTop: topPad, paddingBottom: 24 + tabOffset }]} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}><Wordmark height={32} /></View>

      <View style={styles.centerContent}>
        {/* the tick, with faint woven diamonds behind it */}
        <View style={styles.tickWrap}>
          <View style={[styles.tickMotif, { left: -4 }]} pointerEvents="none"><IkatMotif variant={0} size={narrow ? 60 : 84} primary={colors.primary} accent={colors.accent} /></View>
          <View style={[styles.tickMotif, { right: -4 }]} pointerEvents="none"><IkatMotif variant={2} size={narrow ? 60 : 84} primary={colors.primary} accent={colors.accent} /></View>
          <BounceIn delay={200}>
            <OrderPlacedArt size={Math.min(96, Math.round(width * 0.25))} green={colors.success} />
          </BounceIn>
        </View>

        <FadeInUp delay={400} duration={500}>
          <Text style={styles.title} accessibilityRole="header">Order placed!</Text>
          <Text style={styles.subtitle}>Thank you for choosing JUHAR and celebrating the beauty of Sambalpuri.</Text>
        </FadeInUp>

        <FadeInUp delay={600} duration={500} style={{ width: '100%' }}>
          {/* Order ID */}
          <TouchableOpacity style={styles.card} onPress={handleCopy} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel={`Order ID ${order.publicNumber}. Tap to copy`}>
            <View style={styles.cardRow}>
              {!narrow && <View style={styles.iconTile}><ShoppingBag size={24} color={brand} strokeWidth={1.5} /></View>}
              <View style={{ flex: 1 }}>
                <Text style={styles.idLabel}>Order ID</Text>
                <Text style={[styles.idNumber, narrow && { fontSize: 18 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{order.publicNumber}</Text>
              </View>
              {copiedKey === 'order'
                ? <View style={styles.copied}><Check size={20} color={brand} strokeWidth={2.5} /><Text style={styles.copiedText}>Copied</Text></View>
                : <Copy size={24} color={brand} strokeWidth={1.5} />}
            </View>
          </TouchableOpacity>

          {/* Order summary */}
          <Text style={styles.sectionTitle}>Order Summary</Text>
          <View style={styles.card}>
            {items.map((item, idx) => (
              <View key={item.id}>
                <View style={styles.itemRow}>
                  <View style={styles.itemThumb}>
                    <ProductImage uri={photos[item.id] ?? item.imageUrl ?? null} alt={item.productTitle} />
                  </View>
                  <View style={styles.itemDetails}>
                    <Text style={styles.itemName} numberOfLines={2}>{item.productTitle}</Text>
                    <Text style={styles.itemMeta}>{[item.variantName, `Qty: ${item.qty}`].filter(Boolean).join(' · ')}</Text>
                    <Text style={styles.itemPrice}>{formatPaise(item.totalPaise)}</Text>
                  </View>
                </View>
                {idx < items.length - 1 && <View style={styles.hairline} />}
              </View>
            ))}
          </View>

          {/* Payment and price */}
          <View style={[styles.card, { marginTop: spacing.md }]}>
            <View style={styles.cardRow}>
              <View style={styles.iconTileSmall}><Wallet size={22} color={brand} strokeWidth={1.5} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.payLabel}>Payment Method</Text>
                <Text style={styles.payValue}>{paymentLabel}</Text>
              </View>
            </View>
            <View style={styles.hairline} />
            <View style={styles.cardRow}>
              <View style={[styles.iconTileSmall, { alignSelf: 'flex-start' }]}><ReceiptText size={22} color={brand} strokeWidth={1.5} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.payLabel}>Price Details</Text>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Subtotal ({itemsLabel})</Text>
                  <Text style={styles.priceValue}>{formatPaise(order.subtotalPaise)}</Text>
                </View>
                <View style={styles.priceRow}>
                  <Text style={styles.priceLabel}>Shipping Charges</Text>
                  <Text style={[styles.priceValue, order.shippingPaise === 0 && { color: colors.success, fontFamily: 'DMSans-SemiBold' }]}>
                    {order.shippingPaise === 0 ? 'FREE' : formatPaise(order.shippingPaise)}
                  </Text>
                </View>
                {order.discountPaise > 0 && (
                  <View style={styles.priceRow}>
                    <Text style={[styles.priceLabel, { color: colors.success }]}>Discount</Text>
                    <Text style={[styles.priceValue, { color: colors.success }]}>−{formatPaise(order.discountPaise)}</Text>
                  </View>
                )}
              </View>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Payable</Text>
              <Text style={styles.totalValue}>{formatPaise(order.totalPaise)}</Text>
            </View>
          </View>

          {/* Delivery date */}
          <View style={styles.deliveryStrip}>
            <Truck size={30} color={colors.success} strokeWidth={1.4} />
            <View style={styles.deliveryDivider} />
            <View>
              <Text style={styles.deliveryLabel}>Estimated delivery</Text>
              <Text style={styles.deliveryDate}>{delivery}</Text>
            </View>
          </View>
        </FadeInUp>

        {/* Actions */}
        <FadeInUp delay={800} duration={400} style={{ width: '100%' }}>
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.primaryBtn}
              activeOpacity={0.85}
              accessibilityRole="button"
              onPress={() => {
                navigation.navigate('Orders', {
                  screen: 'OrderDetail',
                  params: { orderId: order.id },
                  // keep the orders list underneath: if the Orders tab has not been opened yet, the order would otherwise
                  // be the only screen in it and the back arrow would have nowhere to go
                  initial: false,
                });
              }}
            >
              <Text style={styles.primaryBtnText}>View Order</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.ghostBtn} activeOpacity={0.85} accessibilityRole="button" onPress={() => navigation.navigate('Home')}>
              <Text style={styles.ghostBtnText}>Continue Shopping</Text>
            </TouchableOpacity>
          </View>
        </FadeInUp>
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
  content: { paddingHorizontal: spacing.margin },
  topBar: { alignItems: 'center', paddingBottom: spacing.sm },
  centerContent: { alignItems: 'center', maxWidth: 440, alignSelf: 'center', width: '100%' },

  tickWrap: { width: '100%', alignItems: 'center', justifyContent: 'center', marginTop: spacing.md },
  tickMotif: { position: 'absolute', top: 2, opacity: 0.16 },

  title: { fontFamily: 'NotoSerif-Medium', fontSize: 32, lineHeight: 40, color: colors.textPrimary, textAlign: 'center', marginTop: spacing.sm },
  subtitle: { fontFamily: 'DMSans-Regular', fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: 'center', marginTop: 8, marginBottom: spacing.lg, maxWidth: 320 },

  card: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border, width: '100%' },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconTile: { width: 48, height: 48, borderRadius: 10, backgroundColor: tint, justifyContent: 'center', alignItems: 'center' },
  iconTileSmall: { width: 42, height: 42, borderRadius: 10, backgroundColor: tint, justifyContent: 'center', alignItems: 'center' },
  idLabel: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textSecondary },
  idNumber: { fontFamily: 'DMSans-Bold', fontSize: 21, color: brand, marginTop: 1 },
  copied: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  copiedText: { fontFamily: 'DMSans-Medium', fontSize: 13, color: brand },

  sectionTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 19, lineHeight: 26, color: colors.textPrimary, marginTop: spacing.md, marginBottom: 10 },
  itemRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  itemThumb: { width: 96, height: 76, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.placeholder },
  itemDetails: { flex: 1, minWidth: 0 },
  itemName: { fontFamily: 'DMSans-SemiBold', fontSize: 15, lineHeight: 21, color: colors.textPrimary },
  itemMeta: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textSecondary, marginTop: 3 },
  itemPrice: { fontFamily: 'DMSans-Bold', fontSize: 18, color: colors.textPrimary, marginTop: 4 },
  hairline: { height: 1, backgroundColor: colors.border, marginVertical: 12 },

  payLabel: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textSecondary },
  payValue: { fontFamily: 'DMSans-SemiBold', fontSize: 15, color: colors.textPrimary, marginTop: 1 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6, gap: 8 },
  priceLabel: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textPrimary },
  priceValue: { fontFamily: 'DMSans-Medium', fontSize: 14, color: colors.textPrimary },
  totalRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12,
    backgroundColor: tint, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 12,
  },
  totalLabel: { fontFamily: 'DMSans-Bold', fontSize: 17, color: colors.textPrimary },
  totalValue: { fontFamily: 'DMSans-Bold', fontSize: 20, color: colors.textPrimary },

  deliveryStrip: {
    flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.statusDeliveredBg, borderRadius: 14,
    paddingVertical: 14, paddingHorizontal: 16, marginTop: spacing.md,
  },
  deliveryDivider: { width: 1, height: 38, backgroundColor: colors.borderMedium },
  deliveryLabel: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textSecondary },
  deliveryDate: { fontFamily: 'DMSans-Bold', fontSize: 21, color: colors.success, marginTop: 1 },

  actions: { width: '100%', gap: 12, marginTop: spacing.lg },
  primaryBtn: { width: '100%', height: 52, borderRadius: 26, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  primaryBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 17, color: colors.white },
  ghostBtn: {
    width: '100%', height: 52, borderRadius: 26, borderWidth: 1.5, borderColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  ghostBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 17, color: brand },

  border: { marginTop: spacing.lg, marginHorizontal: -spacing.margin, flexDirection: 'row', opacity: 0.4, overflow: 'hidden', height: 44 },
  });
};
