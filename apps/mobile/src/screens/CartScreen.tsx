import React, { useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl, useWindowDimensions,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useWishlist } from '../contexts/WishlistContext';
import {
  Trash2, Heart, Minus, Plus, Package,
  ChevronLeft, Truck, ArrowRight, Leaf,
} from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing, borderRadius } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { useTopPadding } from '../utils/safeArea';
import RefreshButton from '../components/RefreshButton';
import LoadFailed from '../components/LoadFailed';
import ProductImage from '../components/ProductImage';
import Wordmark from '../components/Wordmark';
import IkatMotif from '../components/IkatMotif';
import EmptyCartArt from '../components/EmptyCartArt';
import { describeLoadFailure, type LoadFailure } from '../services/loadFailure';
import {
  loadToken,
  getCart,
  getProductBySlug,
  updateCartItem,
  removeCartItem,
  formatPaise,
  type CartResponse,
  type CartItemResponse,
} from '../services/api';
import {
  getLocalCart, updateLocalCartItem, removeLocalCartItem,
  localCartToResponse,
} from '../services/localCart';
import { remainingForFreeShipping, shippingFor, shippingProgressPercent, useShippingRule } from '../services/shipping';
import { useLatest } from '../utils/hooks';
import type { ScreenNavigation } from '../navigation/types';

export default function CartScreen() {
  const navigation = useNavigation<ScreenNavigation>();
  const { colors, isDark } = useTheme();
  const tabOffset = useTabBarOffset();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const topPad = useTopPadding(48);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<LoadFailure | null>(null); // why the bag could not be loaded
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const { rule, loaded: ruleLoaded } = useShippingRule();

  const checkAndLoad = async () => {
    const hasToken = await loadToken();
    setLoggedIn(hasToken);
    await loadCart(hasToken);
  };
  // the bag is read again every time this screen comes into view. (checkAndLoad is read through a box that always holds
  // the newest one, so this runs on coming into view, not whenever the function is recreated.)
  const reloadBag = useLatest(checkAndLoad);
  useFocusEffect(useCallback(() => { reloadBag.current(); }, [reloadBag]));

  const loadCart = async (authenticated?: boolean) => {
    const isAuth = authenticated ?? loggedIn;
    try {
      if (isAuth) {
        setCart(await getCart());
      } else {
        // Load local guest cart
        const localItems = await getLocalCart();
        setCart(localCartToResponse(localItems));
      }
      setFailure(null);
    } catch (err) {
      setCart({ items: [], subtotalPaise: 0, itemCount: 0 });
      setFailure(describeLoadFailure(err, 'Could not load your bag.'));
    }
    finally { setLoading(false); setRefreshing(false); }
  };

  const handleUpdateQty = async (itemId: string, newQty: number) => {
    setUpdating(itemId);
    try {
      if (loggedIn) {
        const data = newQty <= 0 ? await removeCartItem(itemId) : await updateCartItem(itemId, newQty);
        setCart(data);
      } else {
        // Local cart: itemId is "local-{variantId}"
        const variantId = itemId.replace('local-', '');
        const items = newQty <= 0
          ? await removeLocalCartItem(variantId)
          : await updateLocalCartItem(variantId, newQty);
        setCart(localCartToResponse(items));
      }
    } catch {}
    setUpdating(null);
  };

  const handleRemove = async (itemId: string) => {
    setUpdating(itemId);
    try {
      if (loggedIn) {
        setCart(await removeCartItem(itemId));
      } else {
        const variantId = itemId.replace('local-', '');
        const items = await removeLocalCartItem(variantId);
        setCart(localCartToResponse(items));
      }
    } catch {}
    setUpdating(null);
  };

  if (loading || !ruleLoaded) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  // Could not read the bag: do not say "Your bag is empty" to someone who has things in it
  if ((!cart || cart.items.length === 0) && failure) {
    return <LoadFailed failure={failure} onRetry={() => loadCart()} />;
  }

  if (!cart || cart.items.length === 0) {
    const artSize = Math.min(260, Math.round(windowWidth * 0.62));
    const motifs: number[] = [];
    for (let i = 0; i < Math.ceil(windowWidth / 44) + 1; i++) motifs.push(i);
    return (
      <View style={styles.container}>
        {/* a faint ikat border along the bottom, behind everything (left out on a short screen, where it would cross the button) */}
        {windowHeight >= 720 && (
          <View style={[styles.emptyBorder, { bottom: tabOffset + 4 }]} pointerEvents="none">
            {motifs.map((i) => <IkatMotif key={i} variant={i % 4} size={44} primary={colors.primary} accent={colors.accent} />)}
          </View>
        )}
        <View style={[styles.emptyTopBar, { paddingTop: topPad }]}>
          <View style={styles.emptyTopSide} />
          <Wordmark height={32} />
          <View style={[styles.emptyTopSide, { alignItems: 'flex-end' }]}>
            <TouchableOpacity
              style={styles.emptyHeart}
              onPress={() => navigation.navigate('Account', { screen: 'Wishlist' })}
              accessibilityRole="button"
              accessibilityLabel="My wishlist"
            >
              <Heart size={26} color={colors.primary} strokeWidth={1.75} />
            </TouchableOpacity>
          </View>
        </View>
        <Text style={styles.emptyScreenTitle} accessibilityRole="header">Cart</Text>
        <View style={[styles.emptyBody, { paddingBottom: tabOffset + 24 }]}>
          <EmptyCartArt
            size={artSize}
            primary={colors.primary}
            deep={colors.primaryDark}
            accent={colors.accent}
            backdrop={isDark ? 'rgba(181,149,107,0.12)' : 'rgba(232,150,110,0.15)'}
            backdropInner={isDark ? 'rgba(181,149,107,0.10)' : 'rgba(255,238,228,0.9)'}
            cloth={isDark ? '#F2E6D4' : colors.white}
            basketFill={isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.75)'}
          />
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptySubtext}>Explore our collections and find a saree you'll love.</Text>
          <TouchableOpacity
            style={styles.emptyBtn}
            onPress={() => navigation.navigate('Shop', { screen: 'ExploreList' })}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Text style={styles.primaryBtnText}>Start Shopping</Text>
            <ArrowRight size={20} color={colors.white} strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // null = the shipping rule could not be loaded; show "at checkout" instead of guessing
  const shippingPaise = rule ? shippingFor(cart.subtotalPaise, rule) : null;
  const totalPaise = cart.subtotalPaise + (shippingPaise ?? 0);
  const freeShippingMet = shippingPaise === 0;
  const shippingProgress = rule ? shippingProgressPercent(cart.subtotalPaise, rule) : 0;
  const totalSavings = cart.items.reduce((sum, item) => {
    const compare = item.variant.compareAtPaise || item.variant.pricePaise;
    return sum + (compare - item.variant.pricePaise) * item.quantity;
  }, 0) + (rule && shippingPaise === 0 ? rule.flatPaise : 0); // free shipping saves the flat charge

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadCart(); }} tintColor={colors.primary} />}
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: topPad }]}>
          <View style={styles.headerLeft}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
              <ChevronLeft size={20} color={colors.textPrimary} strokeWidth={2} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>My Bag ({cart.itemCount})</Text>
          </View>
          <RefreshButton onRefresh={loadCart} />
        </View>

        {/* Free Shipping Meter */}
        {rule && <View style={styles.shippingMeter}>
          <View style={styles.shippingRow}>
            <View style={styles.shippingLeft}>
              <Truck size={16} color={colors.accent} strokeWidth={2} />
              <Text style={styles.shippingText}>
                {freeShippingMet
                  ? 'Free delivery unlocked!'
                  : `${formatPaise(remainingForFreeShipping(cart.subtotalPaise, rule))} more for free shipping`
                }
              </Text>
            </View>
            {freeShippingMet && <Text style={styles.shippingGoal}>{formatPaise(rule.freeAbovePaise)} met</Text>}
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${shippingProgress}%` }]} />
          </View>
        </View>}

        {/* Cart Items */}
        {cart.items.map((item) => (
          <CartItemCard
            key={item.id}
            item={item}
            updating={updating === item.id}
            onIncrement={() => handleUpdateQty(item.id, item.quantity + 1)}
            onDecrement={() => handleUpdateQty(item.id, item.quantity - 1)}
            onRemove={() => handleRemove(item.id)}
          />
        ))}

        {/* Price Details */}
        <View style={styles.priceCard}>
          <Text style={styles.priceCardTitle}>Price Details ({cart.itemCount} Items)</Text>
          <PriceRow label={`Subtotal (${cart.itemCount} items)`} value={formatPaise(cart.subtotalPaise)} colors={colors} />
          <PriceRow
            label="Shipping"
            value={shippingPaise === null ? 'At checkout' : shippingPaise === 0 ? 'FREE' : formatPaise(shippingPaise)}
            valueColor={shippingPaise === 0 ? colors.accent : undefined}
            colors={colors}
          />
          <View style={styles.priceDivider} />
          <View style={styles.totalRow}>
            <View>
              <Text style={styles.totalLabel}>Total Amount</Text>
              <Text style={styles.totalTaxNote}>{shippingPaise === null ? 'Shipping is added at checkout' : 'Inclusive of all taxes'}</Text>
            </View>
            <Text style={styles.totalValue}>{formatPaise(totalPaise)}</Text>
          </View>
          {freeShippingMet && (
            <View style={styles.freeShipNote}>
              <Leaf size={16} color={colors.accent} strokeWidth={2} />
              <Text style={styles.freeShipText}>Free shipping applied on orders above {formatPaise(rule!.freeAbovePaise)}</Text>
            </View>
          )}
        </View>

        <View style={{ height: 100 + tabOffset }} />
      </ScrollView>

      {/* Sticky Bottom Bar */}
      <View style={[styles.stickyBar, { bottom: tabOffset, paddingBottom: 14 }]}>
        <View style={styles.stickyLeft}>
          <Text style={styles.stickyLabel}>PAYABLE TOTAL</Text>
          <View style={styles.stickyPriceRow}>
            <Text style={styles.stickyPrice}>{formatPaise(totalPaise)}</Text>
            {totalSavings > 0 && (
              <Text style={styles.stickySaved}>Saved {formatPaise(totalSavings)}</Text>
            )}
          </View>
        </View>
        <TouchableOpacity
          style={styles.checkoutBtn}
          activeOpacity={0.85}
          onPress={() => {
            if (!loggedIn) {
              navigation.navigate('Account');
              return;
            }
            navigation.navigate('SelectAddress');
          }}
        >
          <Text style={styles.checkoutBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>Proceed to Checkout</Text>
          <ArrowRight size={18} color={colors.white} strokeWidth={2} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function CartItemCard({
  item, updating, onIncrement, onDecrement, onRemove,
}: {
  item: CartItemResponse; updating: boolean;
  onIncrement: () => void; onDecrement: () => void; onRemove: () => void;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { isSaved, toggleVariant } = useWishlist();
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const saved = isSaved(item.variant.id);
  const discount = item.variant.compareAtPaise && item.variant.compareAtPaise > item.variant.pricePaise
    ? Math.round((1 - item.variant.pricePaise / item.variant.compareAtPaise) * 100) : null;

  const handleWishlist = async () => {
    if (wishlistBusy) return;
    setWishlistBusy(true);
    try {
      // The heart on the shop card is per saree, so a save needs to know which saree this colour is from.
      // Bags saved before the bag carried it look it up by the saree's page address.
      const productId = item.variant.productId || (await getProductBySlug(item.variant.productSlug)).id;
      await toggleVariant(item.variant.id, productId);
    } catch { /* could not look it up: nothing was saved, the heart stays as it was */ }
    setWishlistBusy(false);
  };

  return (
    <View style={styles.itemCard}>
      <View style={styles.itemRow}>
        {/* Thumbnail */}
        <View style={styles.itemThumb}>
          <View style={styles.thumbPlaceholder}>
            <ProductImage uri={item.variant.imageUrl} alt={item.variant.productTitle} />
          </View>
        </View>

        {/* Details */}
        <View style={styles.itemDetails}>
          <View style={styles.itemTitleRow}>
            <Text style={styles.itemTitle} numberOfLines={1}>{item.variant.productTitle}</Text>
            <TouchableOpacity onPress={onRemove} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Trash2 size={18} color={colors.textTertiary} strokeWidth={1.5} />
            </TouchableOpacity>
          </View>
          <Text style={styles.itemVariant}>
            {[item.variant.color ? `Color: ${item.variant.color}` : null, item.variant.name].filter(Boolean).join(' • ')}
          </Text>
          <View style={styles.itemPriceRow}>
            <Text style={styles.itemPrice}>{formatPaise(item.variant.pricePaise)}</Text>
            {item.variant.compareAtPaise && item.variant.compareAtPaise > item.variant.pricePaise && (
              <Text style={styles.itemCompare}>{formatPaise(item.variant.compareAtPaise)}</Text>
            )}
            {discount && <Text style={styles.itemDiscount}>{discount}% off</Text>}
          </View>
          <View style={styles.deliveryRow}>
            <Package size={14} color={colors.accent} strokeWidth={2} />
            <Text style={styles.deliveryText}>Delivery by 5–7 days</Text>
          </View>
        </View>
      </View>

      {/* Action Row */}
      <View style={styles.actionRow}>
        <View style={styles.stepper}>
          <TouchableOpacity
            style={styles.stepBtn}
            onPress={onDecrement}
            disabled={updating}
          >
            <Minus size={14} color={colors.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={styles.stepQty}>{updating ? '…' : item.quantity}</Text>
          <TouchableOpacity style={styles.stepBtn} onPress={onIncrement} disabled={updating}>
            <Plus size={14} color={colors.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={[styles.wishlistLink, wishlistBusy && { opacity: 0.5 }]}
          onPress={handleWishlist}
          disabled={wishlistBusy}
        >
          <Heart
            size={16}
            color={saved ? colors.primary : colors.textTertiary}
            fill={saved ? colors.primary : 'none'}
            strokeWidth={1.5}
          />
          <Text style={[styles.wishlistText, saved && { color: colors.primary }]}>
            {saved ? 'Saved' : 'Save to Wishlist'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function PriceRow({ label, value, valueColor, colors }: { label: string; value: string; valueColor?: string; colors: ColorPalette }) {
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.priceRow}>
      <Text style={styles.priceLabel}>{label}</Text>
      <Text style={[styles.priceValue, valueColor ? { color: valueColor, fontFamily: 'DMSans-SemiBold' } : {}]}>{value}</Text>
    </View>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: spacing.margin, paddingBottom: 140 },
  center: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: colors.background, paddingHorizontal: spacing.xl, gap: 8,
  },
  emptyBorder: {
    position: 'absolute', left: 0, right: 0, height: 44, flexDirection: 'row', overflow: 'hidden', opacity: 0.16,
  },
  emptyTopBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.margin, paddingBottom: spacing.sm,
  },
  emptyTopSide: { width: 44 },
  emptyHeart: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-end' },
  emptyScreenTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 24, color: colors.textPrimary, paddingHorizontal: spacing.margin, marginTop: spacing.sm },
  emptyBody: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.margin },
  emptyTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 22, color: colors.textPrimary, marginTop: spacing.lg, textAlign: 'center' },
  emptySubtext: { fontFamily: 'DMSans-Regular', fontSize: 14, lineHeight: 21, color: colors.textSecondary, marginTop: 8, textAlign: 'center', maxWidth: 280 },
  emptyBtn: {
    alignSelf: 'stretch', marginTop: spacing.lg, height: 50, borderRadius: 25, backgroundColor: colors.primary,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  primaryBtn: {
    marginTop: spacing.md, backgroundColor: colors.primary,
    borderRadius: 6, paddingVertical: 12, paddingHorizontal: 32,
  },
  primaryBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.white },
  outlineBtn: {
    marginTop: spacing.md, borderWidth: 1, borderColor: colors.primary,
    borderRadius: 6, paddingVertical: 12, paddingHorizontal: 32,
  },
  outlineBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.primary },

  // Header
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingTop: 48, paddingBottom: spacing.sm,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceMuted,
    justifyContent: 'center', alignItems: 'center',
  },
  headerTitle: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary, letterSpacing: -0.2 },

  // Free Shipping Meter
  shippingMeter: {
    backgroundColor: colors.surface, padding: spacing.md, borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  shippingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  shippingLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  shippingText: { fontFamily: 'DMSans-Medium', fontSize: 12, color: colors.accent },
  shippingGoal: { fontFamily: 'DMSans-Medium', fontSize: 12, color: colors.accent },
  progressBar: { width: '100%', height: 6, backgroundColor: colors.surfaceMuted, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.accent, borderRadius: 3 },

  // Item Card
  itemCard: {
    backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: spacing.md,
    marginBottom: spacing.gutter,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  itemRow: { flexDirection: 'row', gap: 12 },
  itemThumb: { width: 80, height: 106, borderRadius: 6, overflow: 'hidden', backgroundColor: colors.placeholder },
  thumbPlaceholder: { flex: 1, backgroundColor: colors.placeholder },
  itemDetails: { flex: 1 },
  itemTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 4 },
  itemTitle: { fontFamily: 'DMSans-SemiBold', fontSize: 15, color: colors.textPrimary, flex: 1, letterSpacing: -0.2 },
  itemVariant: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  itemPriceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: 4 },
  itemPrice: { fontFamily: 'DMSans-Bold', fontSize: 16, color: colors.textPrimary, letterSpacing: -0.3 },
  itemCompare: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textTertiary, textDecorationLine: 'line-through' },
  itemDiscount: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.primary, marginLeft: 4 },
  deliveryRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  deliveryText: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary },

  // Action Row
  actionRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 10, paddingTop: 8, paddingHorizontal: 8, paddingVertical: 6,
    backgroundColor: colors.surfaceAlt, borderRadius: 8,
  },
  stepper: {
    flexDirection: 'row', alignItems: 'center', height: 32,
    backgroundColor: colors.surface, borderRadius: 6, paddingHorizontal: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 2, elevation: 1,
  },
  stepBtn: { width: 28, height: 28, justifyContent: 'center', alignItems: 'center' },
  stepQty: { fontFamily: 'DMSans-SemiBold', fontSize: 13, color: colors.textPrimary, width: 32, textAlign: 'center' },
  wishlistLink: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 4 },
  wishlistText: { fontFamily: 'DMSans-Medium', fontSize: 13, color: colors.textTertiary, letterSpacing: 0.2 },


  // Price Card
  priceCard: {
    backgroundColor: colors.surface, padding: spacing.md, borderRadius: borderRadius.md,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  priceCardTitle: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary, marginBottom: 10, letterSpacing: -0.2 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  priceLabel: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textSecondary },
  priceValue: { fontFamily: 'DMSans-Medium', fontSize: 14, color: colors.textPrimary },
  priceDivider: { height: 1, backgroundColor: colors.surfaceMuted, marginVertical: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingTop: 4 },
  totalLabel: { fontFamily: 'DMSans-Bold', fontSize: 16, color: colors.textPrimary },
  totalTaxNote: { fontFamily: 'DMSans-Regular', fontSize: 11, color: colors.textTertiary, marginTop: 2 },
  totalValue: { fontFamily: 'NotoSerif-Regular', fontSize: 20, color: colors.textPrimary },
  freeShipNote: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.surfaceAlt, padding: 10, borderRadius: 8, marginTop: 10,
  },
  freeShipText: { fontFamily: 'DMSans-Medium', fontSize: 12, color: colors.accent },

  // Sticky Bar
  stickyBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: colors.stickyBar,
    paddingHorizontal: spacing.margin, paddingVertical: 12, paddingBottom: 28,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 5,
  },
  stickyLeft: { flexShrink: 0 },
  stickyLabel: { fontFamily: 'DMSans-SemiBold', fontSize: 10, color: colors.textTertiary, letterSpacing: 1.5 },
  // the saving sits under the price (not beside it): side by side they took most of the bar and squeezed the button
  stickyPriceRow: { flexDirection: 'column', alignItems: 'flex-start' },
  stickyPrice: { fontFamily: 'NotoSerif-Regular', fontSize: 20, color: colors.textPrimary },
  stickySaved: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.accent },
  checkoutBtn: {
    flex: 1, minWidth: 150, height: 48, borderRadius: 6, backgroundColor: colors.primary, paddingHorizontal: 10,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  checkoutBtnText: { flexShrink: 1, fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.white, letterSpacing: -0.2 },
});
