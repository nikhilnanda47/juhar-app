import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, useWindowDimensions,
} from 'react-native';
import { MapPin, Truck, Tag, Banknote, Smartphone } from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { getAddresses, getCart, placeOrder, getPaymentConfig, formatPaise, referenceOf, messageOf, type Address, type CartResponse } from '../services/api';
import ErrorReference from '../components/ErrorReference';
import ProductImage from '../components/ProductImage';
import IkatMotif from '../components/IkatMotif';
import { formatPhone } from '../utils/formatPhone';
import { formatDeliveryRange, DEFAULT_DELIVERY_DAYS } from '../services/deliveryDates';
import { shippingFor, useShippingRule } from '../services/shipping';
import { useOnMount } from '../utils/hooks';
import type { ScreenNavigation } from '../navigation/types';

interface Props {
  navigation: ScreenNavigation;
  route: { params: { addressId: string } };
}

export default function OrderReviewScreen({ navigation, route }: Props) {
  const { colors, isDark } = useTheme();
  const tabOffset = useTabBarOffset();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const brand = isDark ? '#D9909F' : colors.primary; // burgundy that stays readable on the dark surfaces
  const { width } = useWindowDimensions();
  const narrow = width < 360;
  const { addressId } = route.params;
  const [address, setAddress] = useState<Address | null>(null);
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [errorRef, setErrorRef] = useState(''); // the API's reference for the failed request
  const [paymentMode, setPaymentMode] = useState<'cod' | 'upi'>('cod');
  const [onlineEnabled, setOnlineEnabled] = useState(false); // the API says whether online payment is switched on
  const { rule, loaded: ruleLoaded } = useShippingRule();

  // the address and the bag, once, when the screen opens
  useOnMount(() => { loadData(); });

  const loadData = async () => {
    try {
      const [addrs, cartData] = await Promise.all([getAddresses(), getCart()]);
      setAddress(addrs.find((a) => a.id === addressId) || null);
      setCart(cartData);
    } catch {}
    getPaymentConfig().then((c) => setOnlineEnabled(c.enabled)).catch(() => setOnlineEnabled(false));
    setLoading(false);
  };

  // null = the shipping rule could not be loaded; the order total is always worked out by the API when you place it
  const shippingPaise = rule ? shippingFor(cart?.subtotalPaise ?? 0, rule) : null;
  const totalPaise = (cart?.subtotalPaise ?? 0) + (shippingPaise ?? 0);
  // what the customer saves against the printed prices, plus the delivery charge when it is waived
  const totalSavings = (cart?.items ?? []).reduce((sum, item) => {
    const compare = item.variant.compareAtPaise || item.variant.pricePaise;
    return sum + (compare - item.variant.pricePaise) * item.quantity;
  }, 0) + (rule && shippingPaise === 0 ? rule.flatPaise : 0);

  const handlePlaceOrder = async () => {
    setPlacing(true);
    setError(''); setErrorRef('');
    try {
      const idempotencyKey = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const order = await placeOrder({ addressId, paymentMode, idempotencyKey });
      // online payment: the order is saved first (its stock is held for 30 minutes), then it is paid for
      if (paymentMode === 'upi') navigation.replace('Payment', { order, from: 'checkout' });
      else navigation.replace('OrderSuccess', { order });
    } catch (err) {
      setError(messageOf(err, 'Could not place order. Please try again.'));
      setErrorRef(referenceOf(err));
    } finally {
      setPlacing(false);
    }
  };

  if (loading || !ruleLoaded) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  if (!cart || cart.items.length === 0) {
    return <View style={styles.center}><Text style={styles.emptyText}>Your cart is empty</Text></View>;
  }

  const itemsLabel = `${cart.itemCount} ${cart.itemCount === 1 ? 'item' : 'items'}`;
  const delivery = formatDeliveryRange(new Date(), DEFAULT_DELIVERY_DAYS.min, DEFAULT_DELIVERY_DAYS.max);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: 32 + tabOffset }]}>
        <Text style={styles.pageTitle} accessibilityRole="header">Order Review</Text>
        <Text style={styles.pageSub}>Review your order details before placing it.</Text>

        {/* Delivery address */}
        {address && (
          <View style={styles.card}>
            <View style={styles.addrRow}>
              <View style={styles.iconTile}>
                <MapPin size={22} color={brand} strokeWidth={1.6} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.addrHead}>
                  <Text style={styles.cardTitle}>Delivery Address</Text>
                  <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 6 }} accessibilityRole="button" accessibilityLabel="Change delivery address">
                    <Text style={styles.changeText}>Change</Text>
                  </TouchableOpacity>
                </View>
                <Text style={styles.addrName}>{address.recipientName}</Text>
                <Text style={styles.addrLine}>
                  {[[address.line1, address.line2, address.landmark, address.city, address.state].filter(Boolean).join(', '), address.pinCode].filter(Boolean).join(' – ')}
                </Text>
                <Text style={styles.addrPhone}>{formatPhone(address.recipientPhone)}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Items */}
        <Text style={styles.sectionTitle}>Order Items ({cart.itemCount})</Text>
        <View style={styles.card}>
          {cart.items.map((item, idx) => (
            <View key={item.id}>
              <View style={styles.itemRow}>
                <View style={styles.itemThumb}>
                  <ProductImage uri={item.variant.imageUrl} alt={item.variant.productTitle} />
                </View>
                <View style={styles.itemDetails}>
                  <Text style={styles.itemName} numberOfLines={2}>{item.variant.productTitle}</Text>
                  <Text style={styles.itemMeta}>
                    {[item.variant.color, `Qty: ${item.quantity}`].filter(Boolean).join(' · ')}
                  </Text>
                  <Text style={styles.itemPrice}>{formatPaise(item.lineTotalPaise)}</Text>
                </View>
              </View>
              {idx < cart.items.length - 1 && <View style={styles.itemDivider} />}
            </View>
          ))}
        </View>

        {/* Payment */}
        <Text style={styles.sectionTitle}>Payment Method</Text>
        <TouchableOpacity
          style={[styles.payCard, paymentMode === 'cod' && styles.payCardOn]}
          onPress={() => setPaymentMode('cod')}
          activeOpacity={0.85}
          accessibilityRole="radio"
          accessibilityState={{ selected: paymentMode === 'cod' }}
        >
          <Banknote size={34} color={paymentMode === 'cod' ? brand : colors.textSecondary} strokeWidth={1.4} />
          <View style={{ flex: 1 }}>
            <Text style={styles.payLabel}>Cash on Delivery (COD)</Text>
            <Text style={styles.paySub}>Pay when your order is delivered.</Text>
          </View>
          <View style={[styles.radio, paymentMode === 'cod' && styles.radioActive]}>{paymentMode === 'cod' && <View style={styles.radioDot} />}</View>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.payCard, paymentMode === 'upi' && styles.payCardOn, !onlineEnabled && { opacity: 0.5 }]}
          onPress={() => onlineEnabled && setPaymentMode('upi')}
          disabled={!onlineEnabled}
          activeOpacity={0.85}
          accessibilityRole="radio"
          accessibilityState={{ selected: paymentMode === 'upi', disabled: !onlineEnabled }}
        >
          <Smartphone size={34} color={paymentMode === 'upi' ? brand : colors.textSecondary} strokeWidth={1.4} />
          <View style={{ flex: 1 }}>
            <Text style={styles.payLabel}>Pay Online</Text>
            <Text style={styles.paySub}>{onlineEnabled ? 'UPI, cards and netbanking.' : 'Not available right now'}</Text>
          </View>
          <View style={[styles.radio, paymentMode === 'upi' && styles.radioActive]}>{paymentMode === 'upi' && <View style={styles.radioDot} />}</View>
        </TouchableOpacity>

        {/* Price details */}
        <Text style={styles.sectionTitle}>Price Details</Text>
        <View style={styles.card}>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Subtotal ({itemsLabel})</Text>
            <Text style={styles.priceValue}>{formatPaise(cart.subtotalPaise)}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Shipping Charges</Text>
            <Text style={[styles.priceValue, shippingPaise === 0 && { color: colors.success, fontFamily: 'DMSans-SemiBold' }, shippingPaise === null && styles.priceNote]}>
              {shippingPaise === null ? 'Added when you place the order' : shippingPaise === 0 ? 'FREE' : formatPaise(shippingPaise)}
            </Text>
          </View>
          <View style={styles.priceDivider} />
          <View style={styles.priceRow}>
            <Text style={styles.totalLabel}>{shippingPaise === null ? 'Subtotal' : 'Total Payable'}</Text>
            <Text style={styles.totalValue}>{formatPaise(totalPaise)}</Text>
          </View>
        </View>

        {/* Delivery date and saving */}
        <View style={[styles.infoStrip, narrow && { flexDirection: 'column', alignItems: 'stretch', gap: 12 }]}>
          <View style={[styles.infoHalf, narrow && { flexBasis: 'auto', flexGrow: 0 }]}>
            <Truck size={26} color={colors.success} strokeWidth={1.4} />
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.infoLabel}>Estimated delivery</Text>
              <Text style={styles.infoDate}>{delivery}</Text>
            </View>
          </View>
          {totalSavings > 0 && (
            <>
              <View style={[styles.infoDivider, narrow && { width: undefined, height: 1, alignSelf: 'stretch' }]} />
              <View style={[styles.infoHalf, narrow && { flexBasis: 'auto', flexGrow: 0 }]}>
                <Tag size={24} color={colors.success} strokeWidth={1.4} />
                <View style={{ flexShrink: 1 }}>
                  <Text style={styles.infoSave}>You save {formatPaise(totalSavings)}</Text>
                  <Text style={styles.infoLabel}>on this order</Text>
                </View>
              </View>
            </>
          )}
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{`Order failed: ${error}`}</Text>
            <ErrorReference id={errorRef} />
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.placeBtn, placing && { opacity: 0.5 }]}
          onPress={handlePlaceOrder}
          disabled={placing}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text style={styles.placeBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {placing ? 'Securing Order...' : shippingPaise !== null ? `${paymentMode === 'upi' ? 'Pay' : 'Place Order'} · ${formatPaise(totalPaise)}` : paymentMode === 'upi' ? 'Pay Online' : 'Place Order'}
          </Text>
        </TouchableOpacity>

        {/* the faint ikat border, running edge to edge under the button */}
        <View style={styles.border} pointerEvents="none">
          {Array.from({ length: Math.ceil(width / 44) + 1 }, (_, i) => (
            <IkatMotif key={i} variant={i % 4} size={44} primary={colors.primary} accent={colors.accent} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ColorPalette, isDark = false) => {
  const tint = isDark ? 'rgba(217,144,159,0.14)' : 'rgba(139,58,74,0.09)';
  const brand = isDark ? '#D9909F' : colors.primary;
  return StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: spacing.margin, paddingTop: spacing.sm },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  emptyText: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textSecondary },

  pageTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 26, lineHeight: 34, color: colors.textPrimary },
  pageSub: { fontFamily: 'DMSans-Regular', fontSize: 14, lineHeight: 21, color: colors.textSecondary, marginTop: 2, marginBottom: spacing.md },
  sectionTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 19, lineHeight: 26, color: colors.textPrimary, marginTop: spacing.md, marginBottom: 10 },

  card: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 17, color: colors.textPrimary },

  // Address
  addrRow: { flexDirection: 'row', gap: 12 },
  iconTile: { width: 44, height: 44, borderRadius: 10, backgroundColor: tint, justifyContent: 'center', alignItems: 'center' },
  addrHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  changeText: { fontFamily: 'DMSans-Medium', fontSize: 14, color: brand, textDecorationLine: 'underline' },
  addrName: { fontFamily: 'DMSans-SemiBold', fontSize: 15, color: colors.textPrimary },
  addrLine: { fontFamily: 'DMSans-Regular', fontSize: 14, lineHeight: 21, color: colors.textPrimary, marginTop: 2 },
  addrPhone: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textPrimary, marginTop: 2 },

  // Items
  itemRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  itemThumb: { width: 96, height: 72, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.placeholder },
  itemDetails: { flex: 1, minWidth: 0 },
  itemName: { fontFamily: 'DMSans-SemiBold', fontSize: 15, lineHeight: 21, color: colors.textPrimary },
  itemMeta: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textSecondary, marginTop: 3 },
  itemPrice: { fontFamily: 'DMSans-Bold', fontSize: 18, color: colors.textPrimary, marginTop: 4 },
  itemDivider: { height: 1, backgroundColor: colors.border, marginVertical: 12 },

  // Payment
  payCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.surface, borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: colors.border, marginBottom: 10,
  },
  payCardOn: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: tint },
  payLabel: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary },
  paySub: { fontFamily: 'DMSans-Regular', fontSize: 13, lineHeight: 18, color: colors.textSecondary, marginTop: 2 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.borderMedium, justifyContent: 'center', alignItems: 'center' },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary },

  // Price
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 12 },
  priceLabel: { fontFamily: 'DMSans-Regular', fontSize: 15, color: colors.textPrimary },
  priceValue: { fontFamily: 'DMSans-Medium', fontSize: 15, color: colors.textPrimary },
  priceNote: { flexShrink: 1, textAlign: 'right', fontSize: 13, color: colors.textSecondary },
  priceDivider: { height: 1, backgroundColor: colors.border, marginBottom: 12 },
  totalLabel: { fontFamily: 'DMSans-Bold', fontSize: 18, color: colors.textPrimary },
  totalValue: { fontFamily: 'DMSans-Bold', fontSize: 20, color: colors.textPrimary },

  // Delivery date and saving
  infoStrip: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.statusDeliveredBg, borderRadius: 14,
    paddingVertical: 14, paddingHorizontal: 12, marginTop: spacing.md, gap: 8,
  },
  infoHalf: { flexGrow: 1, flexShrink: 1, flexBasis: 0, flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 0 },
  infoDivider: { width: 1, alignSelf: 'stretch', backgroundColor: colors.borderMedium },
  infoLabel: { fontFamily: 'DMSans-Regular', fontSize: 12.5, color: colors.textSecondary },
  infoDate: { fontFamily: 'DMSans-Bold', fontSize: 17, color: colors.success, marginTop: 1 },
  infoSave: { fontFamily: 'DMSans-SemiBold', fontSize: 15, color: colors.success },

  errorBanner: {
    marginTop: spacing.md, backgroundColor: isDark ? 'rgba(220,100,100,0.14)' : 'rgba(196,74,74,0.10)',
    borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14,
  },
  errorBannerText: { fontFamily: 'DMSans-Medium', fontSize: 13, lineHeight: 19, color: colors.error },

  placeBtn: {
    alignSelf: 'stretch', height: 54, borderRadius: 27, backgroundColor: colors.primary, marginTop: spacing.md,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16,
  },
  placeBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 17, color: colors.white },
  border: { marginTop: spacing.lg, marginHorizontal: -spacing.margin, flexDirection: 'row', opacity: 0.4, overflow: 'hidden', height: 44 },
  });
};
