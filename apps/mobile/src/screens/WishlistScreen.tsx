import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, useWindowDimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Heart, ShoppingCart, Grid3x3 } from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { addToCart, getCart, formatPaise, isLoggedIn, referenceOf, messageOf } from '../services/api';
import { onCartChanged } from '../services/cartEvents';
import { useWishlist } from '../contexts/WishlistContext';
import { showAlert } from '../utils/showAlert';
import ProductImage from '../components/ProductImage';
import CheckoutHeader from '../components/CheckoutHeader';
import IkatMotif from '../components/IkatMotif';
import { swatchColor } from '../services/colorSwatch';
import EmptyStateScreen from '../components/EmptyStateScreen';
import EmptyWishlistArt from '../components/EmptyWishlistArt';
import type { ScreenNavigation } from '../navigation/types';

const CARD_GAP = 14;

interface Props {
  navigation: ScreenNavigation;
}

export default function WishlistScreen({ navigation }: Props) {
  const { colors, isDark } = useTheme();
  const tabOffset = useTabBarOffset();
  const { width } = useWindowDimensions();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const brand = isDark ? '#D9909F' : colors.primary; // burgundy that stays readable on the dark surfaces
  const cardWidth = Math.floor((width - spacing.margin * 2 - CARD_GAP) / 2);
  const { loaded, items, toggleVariant, total, refreshWishlist } = useWishlist();
  const [addingId, setAddingId] = useState<string | null>(null);
  // Which of these are in the bag right now. It is read from the bag itself, so "Go to Bag" goes away
  // when the bag is emptied somewhere else instead of staying until the app restarts.
  const [inBag, setInBag] = useState<Set<string>>(new Set());

  // Opening the screen always asks again, so it is never older than the last time the customer looked
  useFocusEffect(useCallback(() => { refreshWishlist(); }, [refreshWishlist]));

  const readBag = useCallback(() => {
    if (!isLoggedIn()) return Promise.resolve();
    return getCart().then((cart) => setInBag(new Set(cart.items.map((i) => i.variant.id)))).catch(() => {});
  }, []);
  useFocusEffect(useCallback(() => { readBag(); }, [readBag])); // coming back to this screen
  useEffect(() => onCartChanged(() => { readBag(); }), [readBag]); // the bag changed while this screen is open

  // the picture of the empty and logged-out screens (the same peach backdrop as the other empty screens)
  const wishlistArt = (size: number) => (
    <EmptyWishlistArt
      size={size}
      primary={colors.primary}
      deep={colors.primaryDark}
      accent={colors.accent}
      backdrop={isDark ? 'rgba(181,149,107,0.12)' : 'rgba(232,150,110,0.15)'}
      backdropInner={isDark ? 'rgba(181,149,107,0.10)' : 'rgba(255,238,228,0.9)'}
      cloth={isDark ? '#F2E6D4' : colors.white}
    />
  );

  // Wait for the answer instead of saying "no saved items" to someone who has some
  if (!loaded) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  if (!isLoggedIn()) {
    return (
      <EmptyStateScreen
        title="Wishlist"
        heading={total > 0 ? `${total} on your wishlist on this phone` : 'Sign in to see your wishlist'}
        message={total > 0 ? `Sign in to keep ${total === 1 ? 'it' : 'them'} in your account.` : 'Save the sarees you love and find them here whenever you like.'}
        buttonLabel="Sign In"
        onPress={() => navigation.navigate('Account')}
        onBack={() => navigation.goBack()}
        art={wishlistArt}
      />
    );
  }

  const handleAddToCart = async (variantId: string) => {
    setAddingId(variantId);
    try {
      await addToCart(variantId, 1);
      setInBag((prev) => new Set(prev).add(variantId)); // the bag change event re-reads it too
    } catch (err) {
      // used to fail without a word
      const reference = referenceOf(err);
      showAlert('Could not add to bag', `${messageOf(err, 'Please try again.')}${reference ? `\n\nReference: ${reference}` : ''}`);
    }
    setAddingId(null);
  };

  if (total === 0) {
    return (
      <EmptyStateScreen
        title="Wishlist"
        heading="Your wishlist is empty"
        message="Save the sarees you love and find them here whenever you like."
        buttonLabel="Browse Sarees"
        onPress={() => navigation.navigate('Shop', { screen: 'ExploreList' })}
        onBack={() => navigation.goBack()}
        art={wishlistArt}
      />
    );
  }

  return (
    <View style={styles.container}>
      <CheckoutHeader onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={[styles.list, { paddingBottom: spacing.margin + tabOffset }]} showsVerticalScrollIndicator={false}>
        <Text style={styles.title} accessibilityRole="header">Wishlist</Text>
        <Text style={styles.subtitle}>{total} saved {total === 1 ? 'saree' : 'sarees'}</Text>

        <View style={styles.grid}>
          {items.map((item) => {
            const v = item.variant;
            const p = v.product;
            const off = v.compareAtPaise && v.compareAtPaise > v.pricePaise
              ? Math.round(((v.compareAtPaise - v.pricePaise) / v.compareAtPaise) * 100) : 0;
            const dot = v.color ? swatchColor(v.color) : null;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.card, { width: cardWidth }]}
                // a product that is no longer sold has no page to open
                activeOpacity={v.isListed ? 0.85 : 1}
                onPress={() => v.isListed && navigation.navigate('Shop', { screen: 'ProductDetail', params: { slug: p.slug } })}
                accessibilityRole="button"
                accessibilityLabel={p.title}
              >
                <View style={styles.image}>
                  <ProductImage uri={v.imageUrl} alt={p.title} />
                  {off > 0 && (
                    <View style={styles.offPill}><Text style={styles.offText}>{off}% OFF</Text></View>
                  )}
                  <TouchableOpacity
                    style={styles.heartBtn}
                    onPress={() => toggleVariant(v.id, p.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${p.title} from wishlist`}
                  >
                    <Heart size={20} color={colors.primary} fill={colors.primary} strokeWidth={1.8} />
                  </TouchableOpacity>
                </View>

                <Text style={styles.cardTitle} numberOfLines={2}>{p.title}</Text>
                <View style={styles.chips}>
                  {!!p.fabric && (
                    <View style={styles.chip}>
                      <Grid3x3 size={14} color={colors.textSecondary} strokeWidth={1.6} />
                      <Text style={styles.chipText} numberOfLines={1}>{p.fabric}</Text>
                    </View>
                  )}
                  {!!v.color && (
                    <View style={styles.chip}>
                      <View style={[styles.dot, { backgroundColor: dot ?? colors.accent }]} />
                      <Text style={styles.chipText} numberOfLines={1}>{v.color}</Text>
                    </View>
                  )}
                </View>

                <View style={styles.priceRow}>
                  <Text style={styles.price}>{formatPaise(v.pricePaise)}</Text>
                  {!!off && <Text style={styles.comparePrice}>{formatPaise(v.compareAtPaise as number)}</Text>}
                </View>

                <View style={{ flex: 1 }} />{/* pushes the button to the card's bottom, so the buttons of two cards side by side line up */}
                {!v.isAvailable ? (
                  <Text style={styles.outOfStock}>{v.isListed ? 'Out of Stock' : 'No longer available'}</Text>
                ) : inBag.has(v.id) ? (
                  <TouchableOpacity
                    style={[styles.cartBtn, styles.cartBtnOn]}
                    onPress={() => navigation.navigate('Cart', { screen: 'CartView' })}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={`Go to cart, ${p.title} is in it`}
                  >
                    <ShoppingCart size={18} color={colors.white} strokeWidth={1.8} />
                    <Text style={[styles.cartBtnText, { color: colors.white }]}>Go to Cart</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={[styles.cartBtn, addingId === v.id && { opacity: 0.6 }]}
                    onPress={() => handleAddToCart(v.id)}
                    disabled={addingId === v.id}
                    activeOpacity={0.85}
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${p.title} to cart`}
                  >
                    <ShoppingCart size={18} color={brand} strokeWidth={1.8} />
                    <Text style={styles.cartBtnText}>{addingId === v.id ? 'Adding…' : 'Add to Cart'}</Text>
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* the faint ikat border, running edge to edge under the cards */}
        <View style={styles.border} pointerEvents="none">
          {Array.from({ length: Math.ceil(width / 44) + 1 }, (_, i) => (
            <IkatMotif key={i} variant={i % 4} size={44} primary={colors.primary} accent={colors.accent} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function createStyles(colors: ColorPalette, isDark: boolean) {
  const brand = isDark ? '#D9909F' : colors.primary;
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
    list: { paddingHorizontal: spacing.margin },
    title: { fontFamily: 'NotoSerif-Medium', fontSize: 26, lineHeight: 34, color: colors.textPrimary, marginTop: spacing.sm },
    subtitle: { fontFamily: 'DMSans-Regular', fontSize: 15, color: colors.textSecondary, marginTop: 2, marginBottom: spacing.lg },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: CARD_GAP },
    card: {
      backgroundColor: colors.surface, borderRadius: 16, padding: 8, borderWidth: 1, borderColor: colors.border,
      shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
    },
    image: { width: '100%', aspectRatio: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.placeholder },
    offPill: { position: 'absolute', top: 8, left: 8, backgroundColor: colors.primary, borderRadius: 14, paddingHorizontal: 9, paddingVertical: 4 },
    offText: { fontFamily: 'DMSans-Bold', fontSize: 11.5, color: colors.white },
    heartBtn: {
      position: 'absolute', top: 8, right: 8, width: 34, height: 34, borderRadius: 10,
      backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
    },
    cardTitle: { fontFamily: 'DMSans-SemiBold', fontSize: 14.5, lineHeight: 20, color: colors.textPrimary, marginTop: 10, minHeight: 40, paddingHorizontal: 2 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8, paddingHorizontal: 2 },
    chip: {
      flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 14, maxWidth: '100%',
      backgroundColor: isDark ? 'rgba(181,149,107,0.16)' : 'rgba(232,150,110,0.14)',
    },
    chipText: { fontFamily: 'DMSans-Regular', fontSize: 12.5, color: colors.textPrimary, flexShrink: 1 },
    dot: { width: 12, height: 12, borderRadius: 6, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.25)' },
    priceRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 8, marginTop: 10, paddingHorizontal: 2 },
    price: { fontFamily: 'DMSans-Bold', fontSize: 18, color: colors.textPrimary },
    comparePrice: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textTertiary, textDecorationLine: 'line-through' },
    outOfStock: { fontFamily: 'DMSans-SemiBold', fontSize: 13, color: colors.error, marginTop: 14, marginBottom: 12, textAlign: 'center' },
    cartBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, height: 44, borderRadius: 12, marginTop: 12,
      borderWidth: 1.5, borderColor: colors.primary,
    },
    cartBtnOn: { backgroundColor: colors.primary },
    cartBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 14.5, color: brand },
    border: { marginTop: spacing.lg, marginHorizontal: -spacing.margin, flexDirection: 'row', opacity: 0.4, overflow: 'hidden', height: 44 },
  });
}
