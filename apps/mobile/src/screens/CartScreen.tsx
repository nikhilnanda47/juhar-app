import React, { useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl, useWindowDimensions,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useWishlist } from '../contexts/WishlistContext';
import {
  Trash2, Heart, Minus, Plus, Truck, ArrowRight, CalendarDays, Info, Tag,
} from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { useTopPadding } from '../utils/safeArea';
import Wordmark from '../components/Wordmark';
import IkatMotif from '../components/IkatMotif';
import LoadFailed from '../components/LoadFailed';
import ProductImage from '../components/ProductImage';
import EmptyStateScreen from '../components/EmptyStateScreen';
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
import { formatDeliveryRange, DEFAULT_DELIVERY_DAYS } from '../services/deliveryDates';
import { remainingForFreeShipping, shippingFor, shippingProgressPercent, useShippingRule } from '../services/shipping';
import { useLatest } from '../utils/hooks';
import type { ScreenNavigation } from '../navigation/types';

export default function CartScreen() {
  const navigation = useNavigation<ScreenNavigation>();
  const { colors, isDark } = useTheme();
  const tabOffset = useTabBarOffset();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const brand = isDark ? '#D9909F' : colors.primary; // burgundy that stays readable on the dark surfaces
  const [shippingInfoOpen, setShippingInfoOpen] = useState(false);
  const topPad = useTopPadding(48);
  const { width: windowWidth } = useWindowDimensions();
  const [cart, setCart] = useState<CartResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [failure, setFailure] = useState<LoadFailure | null>(null); // why the bag could not be loaded
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const { rule, loaded: ruleLoaded } = useShippingRule();
  const { isSaved, toggleVariant } = useWishlist();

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

  // "Move to Wishlist": save the colour on the wishlist (unless it is already there), then take it out of the bag.
  // If it could not be saved, it stays in the bag.
  const handleMoveToWishlist = async (item: CartItemResponse) => {
    try {
      if (!isSaved(item.variant.id)) {
        // the heart on the shop card is per saree, so a save needs to know which saree this colour is from; bags saved before
        // the bag carried it look it up by the saree's page address
        const productId = item.variant.productId || (await getProductBySlug(item.variant.productSlug)).id;
        await toggleVariant(item.variant.id, productId);
      }
    } catch { return; /* nothing was saved: the saree stays in the bag */ }
    await handleRemove(item.id);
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
    return (
      <EmptyStateScreen
        title="Cart"
        heading="Your cart is empty"
        message="Explore our collections and find a saree you'll love."
        buttonLabel="Start Shopping"
        onPress={() => navigation.navigate('Shop', { screen: 'ExploreList' })}
        art={(size) => (
          <EmptyCartArt
            size={size}
            primary={colors.primary}
            deep={colors.primaryDark}
            accent={colors.accent}
            backdrop={isDark ? 'rgba(181,149,107,0.12)' : 'rgba(232,150,110,0.15)'}
            backdropInner={isDark ? 'rgba(181,149,107,0.10)' : 'rgba(255,238,228,0.9)'}
            cloth={isDark ? '#F2E6D4' : colors.white}
            basketFill={isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.75)'}
          />
        )}
      />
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

  const count = cart.itemCount;
  const itemsLabel = `${count} ${count === 1 ? 'item' : 'items'}`;
  const remaining = rule ? remainingForFreeShipping(cart.subtotalPaise, rule) : 0;
  const checkout = () => {
    if (!loggedIn) { navigation.navigate('Account'); return; }
    navigation.navigate('SelectAddress');
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 32 + tabOffset }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadCart(); }} tintColor={colors.primary} />}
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
        <Text style={styles.pageTitle} accessibilityRole="header">Cart ({count})</Text>

        {/* Free shipping meter */}
        {rule && (
          <View style={styles.shippingMeter}>
            <View style={styles.shippingRow}>
              <Truck size={34} color={brand} strokeWidth={1.4} />
              <Text style={styles.shippingText}>
                {freeShippingMet
                  ? 'Free shipping unlocked!'
                  : <>Add <Text style={styles.shippingBold}>{formatPaise(remaining)}</Text> more to unlock free shipping.</>}
              </Text>
            </View>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${Math.max(shippingProgress, 3)}%` }]} />
            </View>
            <View style={styles.progressLabels}>
              <Text style={styles.progressLeft}>{formatPaise(cart.subtotalPaise)} / {formatPaise(rule.freeAbovePaise)}</Text>
              <Text style={styles.progressRight}>Free Shipping at {formatPaise(rule.freeAbovePaise)}</Text>
            </View>
          </View>
        )}

        {/* Cart items */}
        {cart.items.map((item) => (
          <CartItemCard
            key={item.id}
            item={item}
            updating={updating === item.id}
            onIncrement={() => handleUpdateQty(item.id, item.quantity + 1)}
            onDecrement={() => handleUpdateQty(item.id, item.quantity - 1)}
            onRemove={() => handleRemove(item.id)}
            onMoveToWishlist={() => handleMoveToWishlist(item)}
          />
        ))}

        {/* Price details */}
        <View style={styles.priceCard}>
          <Text style={styles.priceCardTitle} accessibilityRole="header">Price Details</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Subtotal <Text style={styles.priceLabelSmall}>({itemsLabel})</Text></Text>
            <Text style={styles.priceValue}>{formatPaise(cart.subtotalPaise)}</Text>
          </View>
          <View style={styles.priceRow}>
            <View style={styles.priceLabelRow}>
              <Text style={styles.priceLabel}>Shipping</Text>
              <TouchableOpacity
                onPress={() => setShippingInfoOpen((v) => !v)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel="About shipping charges"
                accessibilityState={{ expanded: shippingInfoOpen }}
              >
                <Info size={18} color={brand} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.priceValue, shippingPaise === 0 && { color: colors.success, fontFamily: 'DMSans-SemiBold' }]}>
              {shippingPaise === null ? 'At checkout' : shippingPaise === 0 ? 'FREE' : formatPaise(shippingPaise)}
            </Text>
          </View>
          {shippingInfoOpen && (
            <Text style={styles.shippingInfo}>
              {rule
                ? `Delivery is free on orders of ${formatPaise(rule.freeAbovePaise)} or more. Below that it is ${formatPaise(rule.flatPaise)}.`
                : 'The delivery charge is shown at checkout.'}
            </Text>
          )}
          <View style={styles.priceDivider} />
          <View style={styles.totalRow}>
            <View style={{ flexShrink: 1 }}>
              <Text style={styles.totalLabel}>Total Payable</Text>
              <Text style={styles.totalTaxNote}>{shippingPaise === null ? 'Shipping is added at checkout' : 'Inclusive of all taxes'}</Text>
            </View>
            <Text style={styles.totalValue}>{formatPaise(totalPaise)}</Text>
          </View>
        </View>

        {totalSavings > 0 && (
          <View style={styles.savingsNote}>
            <Tag size={22} color={colors.success} strokeWidth={1.6} />
            <Text style={styles.savingsText}>You're saving {formatPaise(totalSavings)} on this order.</Text>
          </View>
        )}

        {/* Checkout */}
        <TouchableOpacity style={styles.checkoutBtn} activeOpacity={0.85} onPress={checkout} accessibilityRole="button">
          <Text style={styles.checkoutBtnText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            Proceed to Checkout · {formatPaise(totalPaise)}
          </Text>
          <ArrowRight size={20} color={colors.white} strokeWidth={2} />
        </TouchableOpacity>

        {/* the faint ikat border, running edge to edge under the button */}
        <View style={styles.border} pointerEvents="none">
          {Array.from({ length: Math.ceil(windowWidth / 44) + 1 }, (_, i) => (
            <IkatMotif key={i} variant={i % 4} size={44} primary={colors.primary} accent={colors.accent} />
          ))}
        </View>
      </ScrollView>

    </View>
  );
}

function CartItemCard({
  item, updating, onIncrement, onDecrement, onRemove, onMoveToWishlist,
}: {
  item: CartItemResponse; updating: boolean;
  onIncrement: () => void; onDecrement: () => void; onRemove: () => void; onMoveToWishlist: () => void;
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const brand = isDark ? '#D9909F' : colors.primary;
  const [moving, setMoving] = useState(false);
  const hasCompare = !!item.variant.compareAtPaise && item.variant.compareAtPaise > item.variant.pricePaise;
  const detail = [item.variant.color ? `Colour: ${item.variant.color}` : null, item.variant.name].filter(Boolean).join(' • ');

  const move = async () => {
    if (moving) return;
    setMoving(true);
    await onMoveToWishlist();
    setMoving(false);
  };

  return (
    <View style={styles.itemCard}>
      <View style={styles.itemRow}>
        <View style={styles.itemThumb}>
          <ProductImage uri={item.variant.imageUrl} alt={item.variant.productTitle} />
        </View>

        <View style={styles.itemDetails}>
          <View style={styles.itemTitleRow}>
            <Text style={styles.itemTitle} numberOfLines={2}>{item.variant.productTitle}</Text>
            <TouchableOpacity onPress={onRemove} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityRole="button" accessibilityLabel={`Remove ${item.variant.productTitle} from cart`}>
              <Trash2 size={22} color={brand} strokeWidth={1.5} />
            </TouchableOpacity>
          </View>
          {!!detail && <Text style={styles.itemVariant}>{detail}</Text>}
          <View style={styles.itemPriceRow}>
            <Text style={styles.itemPrice}>{formatPaise(item.variant.pricePaise)}</Text>
            {hasCompare && <Text style={styles.itemCompare}>{formatPaise(item.variant.compareAtPaise!)}</Text>}
          </View>
          <View style={styles.deliveryRow}>
            <CalendarDays size={18} color={colors.textSecondary} strokeWidth={1.5} />
            <Text style={styles.deliveryText} numberOfLines={2}>
              Estimated delivery: <Text style={styles.deliveryBold}>{formatDeliveryRange(new Date(), DEFAULT_DELIVERY_DAYS.min, DEFAULT_DELIVERY_DAYS.max)}</Text>
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.actionRow}>
        <View style={styles.stepper}>
          <TouchableOpacity style={styles.stepBtn} onPress={onDecrement} disabled={updating} accessibilityRole="button" accessibilityLabel="Decrease quantity">
            <Minus size={18} color={colors.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
          <Text style={styles.stepQty}>{updating ? '…' : item.quantity}</Text>
          <TouchableOpacity style={styles.stepBtn} onPress={onIncrement} disabled={updating} accessibilityRole="button" accessibilityLabel="Increase quantity">
            <Plus size={18} color={colors.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={[styles.wishlistLink, moving && { opacity: 0.5 }]}
          onPress={move}
          disabled={moving}
          accessibilityRole="button"
          accessibilityLabel={`Move ${item.variant.productTitle} to wishlist`}
        >
          <Heart size={20} color={brand} strokeWidth={1.6} />
          <Text style={styles.wishlistText}>Move to Wishlist</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const createStyles = (colors: ColorPalette, isDark = false) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: spacing.margin },
  center: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
    backgroundColor: colors.background, paddingHorizontal: spacing.xl, gap: 8,
  },

  // Top bar and title
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: spacing.sm,
  },
  topSide: { width: 44 },
  heartBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-end' },
  pageTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 24, color: colors.textPrimary, marginTop: spacing.sm, marginBottom: spacing.md },

  // Free shipping meter
  shippingMeter: {
    backgroundColor: isDark ? 'rgba(181,149,107,0.10)' : 'rgba(232,150,110,0.10)',
    paddingVertical: 16, paddingHorizontal: 16, borderRadius: 16, marginBottom: spacing.md,
  },
  shippingRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 12 },
  shippingText: { flex: 1, fontFamily: 'DMSans-Medium', fontSize: 15, lineHeight: 21, color: colors.textPrimary },
  shippingBold: { fontFamily: 'DMSans-Bold' },
  progressBar: { height: 8, backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.07)', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 4 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, gap: 8 },
  progressLeft: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textSecondary },
  progressRight: { fontFamily: 'DMSans-Medium', fontSize: 13, color: isDark ? '#D9909F' : colors.primary, flexShrink: 1, textAlign: 'right' },

  // Item card
  itemCard: {
    backgroundColor: colors.surface, borderRadius: 16, padding: 14, marginBottom: spacing.md,
    borderWidth: 1, borderColor: colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  itemRow: { flexDirection: 'row', gap: 14 },
  itemThumb: { width: 96, height: 124, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.placeholder },
  itemDetails: { flex: 1, minWidth: 0 },
  itemTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  itemTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 16, lineHeight: 22, color: colors.textPrimary, flex: 1 },
  itemVariant: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  itemPriceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 6 },
  itemPrice: { fontFamily: 'DMSans-Bold', fontSize: 18, color: colors.textPrimary },
  itemCompare: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textTertiary, textDecorationLine: 'line-through' },
  deliveryRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 10 },
  deliveryText: { flex: 1, fontFamily: 'DMSans-Regular', fontSize: 12.5, lineHeight: 17, color: colors.textPrimary },
  deliveryBold: { fontFamily: 'DMSans-SemiBold' },

  // Quantity and move to wishlist
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, gap: 8 },
  stepper: {
    flexDirection: 'row', alignItems: 'center', height: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.borderMedium,
    backgroundColor: colors.surface, overflow: 'hidden',
  },
  stepBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  stepQty: {
    fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary, width: 44, height: 44, lineHeight: 44, textAlign: 'center',
    borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.border,
  },
  wishlistLink: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, flexShrink: 1 },
  wishlistText: { fontFamily: 'DMSans-Medium', fontSize: 14, color: isDark ? '#D9909F' : colors.primary },

  // Price details
  priceCard: {
    backgroundColor: colors.surface, padding: 18, borderRadius: 16, borderWidth: 1, borderColor: colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  priceCardTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 18, color: colors.textPrimary, marginBottom: 12 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  priceLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  priceLabel: { fontFamily: 'DMSans-Regular', fontSize: 15, color: colors.textSecondary },
  priceLabelSmall: { fontSize: 12.5 },
  priceValue: { fontFamily: 'DMSans-Medium', fontSize: 15, color: colors.textPrimary },
  shippingInfo: { fontFamily: 'DMSans-Regular', fontSize: 12.5, lineHeight: 18, color: colors.textSecondary, marginBottom: 12 },
  priceDivider: { height: 1, backgroundColor: colors.border, marginVertical: 6 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, gap: 8 },
  totalLabel: { fontFamily: 'NotoSerif-Medium', fontSize: 18, color: colors.textPrimary },
  totalTaxNote: { fontFamily: 'DMSans-Regular', fontSize: 12.5, color: colors.textSecondary, marginTop: 2 },
  totalValue: { fontFamily: 'DMSans-Bold', fontSize: 22, color: colors.textPrimary },

  // Savings
  savingsNote: {
    flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: spacing.md, paddingVertical: 14, paddingHorizontal: 16,
    borderRadius: 14, backgroundColor: colors.statusDeliveredBg,
  },
  savingsText: { flex: 1, fontFamily: 'DMSans-Medium', fontSize: 14, color: colors.statusDeliveredText },

  // Checkout button and ikat border
  border: { marginTop: spacing.lg, marginHorizontal: -spacing.margin, flexDirection: 'row', opacity: 0.4, overflow: 'hidden', height: 44 },
  checkoutBtn: {
    height: 52, borderRadius: 26, backgroundColor: colors.primary, paddingHorizontal: 16, marginTop: spacing.lg,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10,
  },
  checkoutBtnText: { flexShrink: 1, fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.white },
});
