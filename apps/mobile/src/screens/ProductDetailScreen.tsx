import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, TextInput, RefreshControl,
  Animated as RNAnimated, Platform, Share,
} from 'react-native';
import {
  ChevronLeft, Heart, Share as ShareIcon, Check, CheckCircle,
  Package, RefreshCw, Banknote, ShoppingBag, Zap,
} from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing, borderRadius } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { useTopPadding } from '../utils/safeArea';
import { FadeInUp } from '../components/AnimatedUI';
import { addToLocalCart } from '../services/localCart';
import {
  getProductBySlug,
  getProducts,
  getReviewSummary,
  formatPaise,
  addToCart,
  checkDelivery,
  isLoggedIn,
  referenceOf, messageOf,
  type DeliveryCheck,
  type Product,
  type ProductVariant,
  type ReviewSummary,
} from '../services/api';
import { useWishlist } from '../contexts/WishlistContext';
import { showAlert } from '../utils/showAlert';
import * as Clipboard from 'expo-clipboard';
import { shareProduct, resolveWebBase } from '../services/share';
import LoadFailed from '../components/LoadFailed';
import ProductImage from '../components/ProductImage';
import { firstPhotoIndexOfVariant, thumbnailForVariant } from '../services/photos';
import { describeLoadFailure, type LoadFailure } from '../services/loadFailure';
import ErrorReference from '../components/ErrorReference';
import { useLatest } from '../utils/hooks';
import type { ScreenNavigation } from '../navigation/types';


interface Props {
  route: { params: { slug: string } };
  navigation: ScreenNavigation;
}

// what a ScrollView's ref gives back (scrollTo and friends)
type ScrollViewHandle = React.ComponentProps<typeof ScrollView> extends { ref?: React.Ref<infer T> } ? T : never;

export default function ProductDetailScreen({ route, navigation }: Props) {
  const { slug } = route.params;
  const { colors } = useTheme();
  const tabOffset = useTabBarOffset();
  const topPad = useTopPadding(48);
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [product, setProduct] = useState<Product | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorRef, setErrorRef] = useState(''); // the API's reference for the failed request
  const [failure, setFailure] = useState<LoadFailure | null>(null); // why the saree could not be loaded
  const [addingToCart, setAddingToCart] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const { loaded: wishlistLoaded, isSaved, savedVariantOf, toggleVariant } = useWishlist();
  const pickedVariant = useRef(false); // true once the customer chose a colour themselves
  const [pinCode, setPinCode] = useState('');
  // The delivery answer for the PIN code typed in. It belongs to that PIN code only: typing again clears it.
  const [delivery, setDelivery] = useState<DeliveryCheck | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);
  const [pinError, setPinError] = useState('');
  const [pinErrorRef, setPinErrorRef] = useState('');
  const pinRequest = useRef(0); // only the newest question may show its answer
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary | null>(null);
  // The photo gallery: a row of full-width photos you swipe through, with dots underneath
  const [photoIndex, setPhotoIndex] = useState(0);
  const [heroWidth, setHeroWidth] = useState(0);
  const heroScroll = useRef<ScrollViewHandle>(null);
  const jumpedFor = useRef<string | null>(null); // the colour the gallery last jumped to
  const [toastVisible, setToastVisible] = useState(false);
  const toastAnim = useRef(new RNAnimated.Value(0)).current;

  const showToast = () => {
    setToastVisible(true);
    RNAnimated.sequence([
      RNAnimated.timing(toastAnim, { toValue: 1, duration: 300, useNativeDriver: Platform.OS !== 'web' }),
      RNAnimated.delay(2200),
      RNAnimated.timing(toastAnim, { toValue: 0, duration: 300, useNativeDriver: Platform.OS !== 'web' }),
    ]).start(() => setToastVisible(false));
  };

  const photos = (product?.media ?? []).filter((m) => (m.type ?? 'image') === 'image');
  const goToPhoto = useCallback((index: number) => {
    setPhotoIndex(index);
    heroScroll.current?.scrollTo({ x: index * heroWidth, animated: true });
  }, [heroWidth]);
  // A new saree opens on its first photo
  useEffect(() => { setPhotoIndex(0); jumpedFor.current = null; heroScroll.current?.scrollTo({ x: 0, animated: false }); }, [slug]);
  // Picking a colour that has its own photo shows that photo (once per pick, so swiping afterwards is left alone)
  useEffect(() => {
    if (!selectedVariant || heroWidth === 0 || jumpedFor.current === selectedVariant.id) return;
    jumpedFor.current = selectedVariant.id;
    const own = firstPhotoIndexOfVariant(photos, selectedVariant.id);
    if (own >= 0) goToPhoto(own);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- photos only changes with the product, which the colour follows
  }, [selectedVariant?.id, heroWidth, goToPhoto]);

  useFocusEffect(
    useCallback(() => {
      setAddedToCart(false);
    }, [])
  );

  // The rating summary is read every time this screen comes back into view (not just when the saree loads), so a review
  // written on the Reviews screens shows up here straight away instead of after the saree is reopened.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      getReviewSummary(slug)
        .then((sum) => { if (!cancelled) setReviewSummary(sum); })
        .catch(() => {});
      return () => { cancelled = true; };
    }, [slug])
  );

  // Arriving from a saved item (or a heart on the shop): open on the colour that is saved, so the
  // heart reads "saved" instead of showing another colour as not saved
  useEffect(() => {
    if (!product || !wishlistLoaded || pickedVariant.current) return;
    const savedId = savedVariantOf(product.id);
    const variant = savedId ? product.variants.find((v) => v.id === savedId) : null;
    if (variant) setSelectedVariant(variant);
  }, [product, wishlistLoaded, savedVariantOf]);

  const loadProduct = async () => {
    try {
      setError(''); setErrorRef(''); setFailure(null);
      const data = await getProductBySlug(slug);
      setProduct(data);
      pickedVariant.current = false;
      if (data.variants.length > 0) setSelectedVariant(data.variants[0]);
      try {
        const related = await getProducts({ limit: '6' });
        setRelatedProducts((related.items || []).filter((p) => p.slug !== slug).slice(0, 6));
      } catch {}
    } catch (err) {
      setError(messageOf(err, 'Product not found'));
      setErrorRef(referenceOf(err));
      setFailure(describeLoadFailure(err));
    } finally {
      setLoading(false);
    }
  };

  // the saree is read when the screen opens, and again if it is opened for another one. (loadProduct is read through a box
  // that always holds the newest one: it should reload when the SAREE changes, not whenever the function is recreated.)
  const reloadProduct = useLatest(loadProduct);
  useEffect(() => { reloadProduct.current(); }, [slug, reloadProduct]);

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  // The phone is offline, or the server failed: say so, with a way to try again (a missing saree is shown below)
  if (failure && failure.kind !== 'not_found') {
    return (
      <LoadFailed
        failure={failure}
        onRetry={loadProduct}
        secondary={{ label: 'Go Back', onPress: () => navigation.goBack() }}
      />
    );
  }

  if (error || !product) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error || 'Product not found'}</Text>
        <ErrorReference id={errorRef} />
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.ghostLink}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const stock = selectedVariant?.available ?? 0;
  const discount = selectedVariant?.compareAtPaise && selectedVariant.compareAtPaise > selectedVariant.pricePaise
    ? Math.round((1 - selectedVariant.pricePaise / selectedVariant.compareAtPaise) * 100)
    : null;

  // Share this saree: the phone's share sheet with the link to its page on the website, and nothing else.
  // Where there is no share sheet (the browser preview), the link is copied instead.
  const onShare = async () => {
    if (!product) return;
    const { outcome, url } = await shareProduct(product, {
      // our content is "a message, or a link, plus a title"; React Native's type insists on a message, which iOS
      // would then add (an empty one) next to the link, so the type is adapted here instead of the content
      share: (content) => Share.share(content as Parameters<typeof Share.share>[0]),
      copy: async (text) => { await Clipboard.setStringAsync(text); },
      webBase: resolveWebBase(process.env.EXPO_PUBLIC_WEB_URL),
      platform: Platform.OS,
    });
    if (outcome === 'copied') showAlert('Link copied', url);
    else if (outcome === 'failed') showAlert('Could not share', `You can copy the link yourself:\n${url}`);
  };

  // Ask the API whether we deliver to the PIN code typed in (the same rule checkout holds to)
  const askDelivery = async () => {
    if (pinCode.length !== 6 || checkingPin) return;
    const mine = ++pinRequest.current;
    setCheckingPin(true); setPinError(''); setPinErrorRef(''); setDelivery(null);
    try {
      const answer = await checkDelivery(pinCode);
      if (mine === pinRequest.current) setDelivery(answer);
    } catch (err) {
      if (mine === pinRequest.current) {
        setPinError(messageOf(err, 'Could not check this PIN code right now. Please try again.'));
        setPinErrorRef(referenceOf(err));
      }
    } finally {
      if (mine === pinRequest.current) setCheckingPin(false);
    }
  };

  const handleAddToCart = async () => {
    if (!selectedVariant || !product) return;
    setAddingToCart(true);
    try {
      if (isLoggedIn()) {
        await addToCart(selectedVariant.id, 1);
      } else {
        await addToLocalCart({
          variantId: selectedVariant.id,
          quantity: 1,
          productId: product.id,
          productTitle: product.title,
          productSlug: product.slug,
          variantName: selectedVariant.name,
          color: selectedVariant.color,
          sku: selectedVariant.sku,
          pricePaise: selectedVariant.pricePaise,
          compareAtPaise: selectedVariant.compareAtPaise,
          available: selectedVariant.available,
          imageUrl: thumbnailForVariant(photos, selectedVariant.id), // so the bag shows the photo without asking again
        });
      }
      setAddedToCart(true);
      showToast();
    } catch (err) {
      const reference = referenceOf(err);
      showAlert('Error', `${messageOf(err, 'Failed to add to cart')}${reference ? `\n\nReference: ${reference}` : ''}`);
    } finally {
      setAddingToCart(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={async () => {
            setRefreshing(true);
            await loadProduct();
            setRefreshing(false);
          }} tintColor={colors.primary} />
        }
      >
        {/* Top Action Bar */}
        <View style={[styles.topBar, { paddingTop: topPad }]}>
          <TouchableOpacity style={styles.circleBtn} onPress={() => navigation.goBack()}>
            <ChevronLeft size={20} color={colors.textPrimary} strokeWidth={2} />
          </TouchableOpacity>
          <View style={styles.topBarRight}>
            <TouchableOpacity style={styles.circleBtn} onPress={() => selectedVariant && product && toggleVariant(selectedVariant.id, product.id)} accessibilityLabel="Save this colour">
              <Heart
                size={20}
                color={selectedVariant && isSaved(selectedVariant.id) ? colors.primary : colors.textPrimary}
                fill={selectedVariant && isSaved(selectedVariant.id) ? colors.primary : 'none'}
                strokeWidth={2}
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.circleBtn} onPress={onShare} accessibilityLabel="Share this saree">
              <ShareIcon size={20} color={colors.textPrimary} strokeWidth={2} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Hero Image */}
        <View style={styles.heroWrap}>
          <View style={styles.heroImage} onLayout={(e) => setHeroWidth(e.nativeEvent.layout.width)}>
            <View style={styles.heroPlaceholder} />
            {photos.length > 0 && heroWidth > 0 && (
              <ScrollView
                ref={heroScroll}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                style={StyleSheet.absoluteFill}
                onMomentumScrollEnd={(e) => setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / heroWidth))}
              >
                {photos.map((m, i) => (
                  <View key={m.id} style={{ width: heroWidth, height: '100%', overflow: 'hidden' }}>
                    <ProductImage uri={m.url} alt={m.altText || `${product?.title ?? 'Saree'}, photo ${i + 1} of ${photos.length}`} />
                  </View>
                ))}
              </ScrollView>
            )}
            <View style={styles.giBadge}>
              <View style={styles.giDot} />
              <Text style={styles.giText}>GI CERTIFIED LOOM</Text>
            </View>
          </View>
          {photos.length > 1 && (
            <View style={styles.dotRow}>
              {photos.map((m, i) => (
                <TouchableOpacity
                  key={m.id}
                  onPress={() => goToPhoto(i)}
                  accessibilityLabel={`Photo ${i + 1} of ${photos.length}`}
                  accessibilityState={{ selected: i === photoIndex }}
                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                >
                  <View style={[styles.dot, i === photoIndex && styles.dotActive]} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Title & Price */}
        <FadeInUp delay={100} duration={500}>
        <View style={styles.infoSection}>
          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.clusterLabel}>
                {(product.origin || 'HANDCRAFT').toUpperCase()}
              </Text>
              <Text style={styles.productTitle}>{product.title}</Text>
            </View>
            {stock > 0 && stock <= 3 && (
              <View style={styles.scarcityBadge}>
                <Zap size={12} color={colors.error} strokeWidth={2} />
                <Text style={styles.scarcityText}>Only {stock} left</Text>
              </View>
            )}
          </View>

          {selectedVariant && (
            <View style={styles.priceRow}>
              <Text style={styles.mainPrice}>{formatPaise(selectedVariant.pricePaise)}</Text>
              {selectedVariant.compareAtPaise && selectedVariant.compareAtPaise > selectedVariant.pricePaise && (
                <Text style={styles.comparePrice}>{formatPaise(selectedVariant.compareAtPaise)}</Text>
              )}
              {discount && (
                <View style={styles.discountPill}>
                  <Text style={styles.discountText}>{discount}% off</Text>
                </View>
              )}
            </View>
          )}
          <Text style={styles.taxNote}>Inclusive of all taxes and handloom cess</Text>
        </View>
        </FadeInUp>

        <View style={styles.divider} />

        {/* Colour Variant Swatches */}
        {product.variants.length > 1 && (
          <>
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Colour</Text>
                <Text style={styles.sectionMeta}>
                  {selectedVariant?.color || selectedVariant?.name || 'Default'} (Selected)
                </Text>
              </View>
              <View style={styles.swatchRow}>
                {product.variants.map((v) => {
                  const isSelected = selectedVariant?.id === v.id;
                  return (
                    <TouchableOpacity
                      key={v.id}
                      style={[styles.swatch, isSelected && styles.swatchActive]}
                      onPress={() => { pickedVariant.current = true; setSelectedVariant(v); }}
                      accessibilityLabel={`Colour ${v.color || v.name || v.sku}`}
                      accessibilityState={{ selected: isSelected }}
                    >
                      <View style={[styles.swatchInner, { backgroundColor: getColorHex(v.color || '') }]} />
                      {isSelected && (
                        <View style={styles.swatchCheck}>
                          <Check size={12} color={colors.white} strokeWidth={3} />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
            <View style={styles.divider} />
          </>
        )}

        {/* Check Delivery */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Check delivery</Text>
          <View style={styles.pinRow}>
            <TextInput
              style={styles.pinInput}
              value={pinCode}
              onChangeText={(t) => { setPinCode(t.replace(/[^0-9]/g, '')); pinRequest.current++; setDelivery(null); setPinError(''); setPinErrorRef(''); setCheckingPin(false); }}
              onSubmitEditing={askDelivery}
              accessibilityLabel="PIN code to check delivery for"
              placeholder="Enter PIN code"
              placeholderTextColor={colors.textTertiary}
              keyboardType="number-pad"
              maxLength={6}
            />
            <TouchableOpacity
              style={[styles.pinCheckBtn, (pinCode.length < 6 || checkingPin) && { opacity: 0.4 }]}
              onPress={askDelivery}
              disabled={pinCode.length < 6 || checkingPin}
            >
              <Text style={styles.pinCheckText}>{checkingPin ? 'Checking...' : 'Check'}</Text>
            </TouchableOpacity>
          </View>
          {delivery?.serviceable && delivery.days && (
            <View style={styles.pinResults}>
              <View style={styles.pinResultRow}>
                <CheckCircle size={16} color={colors.success} strokeWidth={2} />
                <Text style={styles.pinResultText}>Delivery in {delivery.days.min}-{delivery.days.max} days</Text>
              </View>
              {delivery.codAvailable && (
                <View style={styles.pinResultRow}>
                  <CheckCircle size={16} color={colors.success} strokeWidth={2} />
                  <Text style={styles.pinResultText}>Cash on delivery available</Text>
                </View>
              )}
            </View>
          )}
          {delivery && !delivery.serviceable && (
            <View style={styles.pinResults}>
              <Text style={styles.pinProblemText}>{delivery.message}</Text>
            </View>
          )}
          {pinError ? <View style={styles.pinResults}><Text style={styles.pinProblemText}>{pinError}</Text></View> : null}
          <ErrorReference id={pinErrorRef} />
        </View>

        <View style={styles.divider} />

        {/* Details Table */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Details</Text>
          <DetailRow label="Fabric" value={product.fabric} even={false} colors={colors} />
          <DetailRow label="Weave" value={product.weaveMethod} even={true} colors={colors} />
          <DetailRow label="Origin" value={product.origin} even={false} colors={colors} />
          <DetailRow label="Length" value={product.length} even={true} colors={colors} />
          <DetailRow label="Blouse Piece" value={product.blousePiece} even={false} colors={colors} />
          <DetailRow label="Wash Care" value={product.careInstructions} even={true} colors={colors} />
        </View>

        <View style={styles.divider} />

        {/* Delivery & Returns */}
        <View style={styles.section}>
          <View style={styles.deliveryItems}>
            <DeliveryItem icon={<Package size={18} color={colors.textPrimary} strokeWidth={1.5} />} title="5-7 business days" sub="Hand-packed securely in reusable muslin" colors={colors} />
            <DeliveryItem icon={<RefreshCw size={18} color={colors.textPrimary} strokeWidth={1.5} />} title="7-day hassle-free returns" sub="No questions asked pick-up" colors={colors} />
            <DeliveryItem icon={<Banknote size={18} color={colors.textPrimary} strokeWidth={1.5} />} title="Cash on delivery" sub="Inspect before payment" colors={colors} />
          </View>
        </View>

        <View style={styles.divider} />

        {/* Reviews — tap to open the dedicated reviews screen */}
        <TouchableOpacity
          style={styles.reviewsRow}
          activeOpacity={0.7}
          onPress={() => product && navigation.push('Reviews', { slug, productTitle: product.title })}
        >
          <View style={styles.reviewsRowLeft}>
            <Text style={styles.reviewsRowTitle}>Reviews & Ratings</Text>
            {reviewSummary && reviewSummary.total > 0 ? (
              <View style={styles.reviewsRowMeta}>
                <Text style={styles.reviewsStars}>
                  {'★'.repeat(Math.round(reviewSummary.average ?? 0))}{'☆'.repeat(5 - Math.round(reviewSummary.average ?? 0))}
                </Text>
                <Text style={styles.reviewsRowCount}>
                  {reviewSummary.average?.toFixed(1)} · {reviewSummary.total} review{reviewSummary.total !== 1 ? 's' : ''}
                </Text>
              </View>
            ) : (
              <Text style={styles.reviewsRowCount}>No reviews yet — be the first!</Text>
            )}
          </View>
          <ChevronLeft size={18} color={colors.textTertiary} style={{ transform: [{ rotate: '180deg' }] }} />
        </TouchableOpacity>

        <View style={styles.divider} />

        {/* You May Also Like */}
        {relatedProducts.length > 0 && (
          <View style={styles.relatedSection}>
            <View style={styles.relatedHeader}>
              <Text style={styles.relatedTitle}>You may also like</Text>
              <Text style={styles.relatedMetaLabel}>RELATED WEAVES</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.relatedScroll}>
              {relatedProducts.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  style={styles.relatedCard}
                  activeOpacity={0.85}
                  onPress={() => navigation.push('ProductDetail', { slug: p.slug })}
                >
                  <View style={styles.relatedImage}>
                    <ProductImage uri={p.primaryImage?.url} alt={p.primaryImage?.alt || p.title} />
                  </View>
                  <View style={styles.relatedMeta2}>
                    <Text style={styles.relatedOrigin}>
                      {(p.origin || 'Odisha').split(',')[0].toUpperCase()}
                    </Text>
                    <Text style={styles.relatedName} numberOfLines={1}>{p.title}</Text>
                    <Text style={styles.relatedPrice}>{formatPaise(p.startingPricePaise ?? 0)}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={{ height: 100 + tabOffset }} />
      </ScrollView>

      {/* Toast notification */}
      {toastVisible && (
        <RNAnimated.View
          style={[
            styles.toast,
            { bottom: 100 + tabOffset },
            {
              opacity: toastAnim,
              transform: [{ translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
            },
          ]}
        >
          <Check size={16} color="#fff" strokeWidth={2.5} />
          <Text style={styles.toastText}>Added to bag!</Text>
        </RNAnimated.View>
      )}

      {/* Sticky Bottom Bar */}
      <View style={[styles.stickyBar, { bottom: tabOffset, paddingBottom: 14 }]}>
        <View style={styles.stickyPriceCol}>
          <Text style={styles.stickyPriceLabel}>PRICE</Text>
          <Text style={styles.stickyPrice}>
            {selectedVariant ? formatPaise(selectedVariant.pricePaise) : ''}
          </Text>
        </View>
        <TouchableOpacity
          style={[
            styles.addToCartBtn,
            addedToCart && styles.addToCartSuccess,
            (stock <= 0 || addingToCart) && !addedToCart && styles.addToCartDisabled,
          ]}
          disabled={stock <= 0 || addingToCart}
          activeOpacity={0.85}
          onPress={addedToCart ? () => navigation.navigate('Cart') : handleAddToCart}
        >
          <ShoppingBag size={18} color={colors.white} strokeWidth={2} />
          <Text style={styles.addToCartText}>
            {addedToCart ? 'Go to Bag →' : addingToCart ? 'Adding...' : stock > 0 ? 'Add to Bag' : 'Out of Stock'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function DetailRow({ label, value, even, colors }: { label: string; value: string | null | undefined; even: boolean; colors: ColorPalette }) {
  const styles = useMemo(() => createStyles(colors), [colors]); // hooks first: before the early return below
  if (!value) return null;
  return (
    <View style={[styles.detailRow, even && styles.detailRowEven]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function DeliveryItem({ icon, title, sub, colors }: { icon: React.ReactNode; title: string; sub: string; colors: ColorPalette }) {
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.deliveryItem}>
      <View style={styles.deliveryIcon}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={styles.deliveryTitle}>{title}</Text>
        <Text style={styles.deliverySub}>{sub}</Text>
      </View>
    </View>
  );
}

function getColorHex(colorName: string): string {
  const map: Record<string, string> = {
    red: '#C0392B', blue: '#2E86C1', green: '#27AE60', black: '#1A1A1A',
    white: '#F5F5F5', maroon: '#6E2334', gold: '#B5956B', yellow: '#F1C40F',
    pink: '#E91E63', orange: '#E67E22', purple: '#8E44AD',
    'deep maroon': '#6E2334', 'peacock blue': '#1B4965', 'forest green': '#283618',
  };
  return map[colorName.toLowerCase()] || '#CCCCCC';
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: {},
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  errorText: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.error, marginBottom: 12 },
  ghostLink: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.primary },

  // Top Bar
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.margin, paddingTop: 48, paddingBottom: spacing.sm,
  },
  topBarRight: { flexDirection: 'row', gap: 8 },
  circleBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.surfaceAlt, justifyContent: 'center', alignItems: 'center',
  },

  // Hero
  heroWrap: { paddingHorizontal: spacing.margin, paddingBottom: spacing.sm },
  heroImage: {
    width: '100%', aspectRatio: 3 / 4, borderRadius: borderRadius.md,
    overflow: 'hidden', backgroundColor: colors.placeholder, position: 'relative',
  },
  heroPlaceholder: { ...StyleSheet.absoluteFill, backgroundColor: colors.surfaceMuted },
  giBadge: {
    position: 'absolute', bottom: 12, left: 12,
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.surfaceOverlay, paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: borderRadius.full,
  },
  giDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success },
  giText: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.textPrimary, letterSpacing: 1 },

  dotRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 12 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.borderMedium },
  dotActive: { backgroundColor: colors.primary, transform: [{ scale: 1.25 }] },

  // Info
  infoSection: { paddingHorizontal: spacing.margin, paddingTop: spacing.sm, paddingBottom: spacing.md },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  clusterLabel: {
    fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.accent,
    letterSpacing: 2, marginBottom: 4,
  },
  productTitle: {
    fontFamily: 'NotoSerif-Regular', fontSize: 20, lineHeight: 26,
    color: colors.textPrimary,
  },
  scarcityBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: colors.errorBg, paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: borderRadius.full, flexShrink: 0,
  },
  scarcityText: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.error },

  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 10 },
  mainPrice: { fontFamily: 'DMSans-SemiBold', fontSize: 20, color: colors.textPrimary, letterSpacing: -0.4 },
  comparePrice: {
    fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textTertiary,
    textDecorationLine: 'line-through',
  },
  discountPill: {
    backgroundColor: colors.warningBg, paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  discountText: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.accentDark },
  taxNote: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary, marginTop: 6 },

  // Shared
  reviewsRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.md, paddingVertical: spacing.md,
  },
  reviewsRowLeft: { flex: 1 },
  reviewsRowTitle: { fontSize: 15, fontFamily: 'DMSans-SemiBold', color: colors.textPrimary, marginBottom: 4 },
  reviewsRowMeta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  reviewsStars: { color: '#F59E0B', fontSize: 14, letterSpacing: 1 },
  reviewsRowCount: { fontSize: 13, color: colors.textSecondary, fontFamily: 'DMSans-Regular' },
  divider: { height: 1, backgroundColor: colors.borderMedium },
  section: { paddingHorizontal: spacing.margin, paddingVertical: spacing.md },
  sectionHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12,
  },
  sectionTitle: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.textPrimary, letterSpacing: -0.2 },
  sectionMeta: { fontFamily: 'DMSans-Medium', fontSize: 12, color: colors.textSecondary },

  // Swatches
  swatchRow: { flexDirection: 'row', gap: 12 },
  swatch: {
    width: 36, height: 36, borderRadius: 18, padding: 2,
    justifyContent: 'center', alignItems: 'center',
  },
  swatchActive: { backgroundColor: colors.primary },
  // a thin outline, so a black swatch does not disappear on the dark background (nor a white one on the light)
  swatchInner: { width: '100%', height: '100%', borderRadius: 16, borderWidth: 1, borderColor: colors.borderMedium },
  // a dark disc behind the tick, so it shows on a light colour as well as a dark one
  swatchCheck: {
    position: 'absolute', justifyContent: 'center', alignItems: 'center',
    width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.45)',
  },

  // PIN
  pinRow: { flexDirection: 'row', gap: 8 },
  pinInput: {
    flex: 1, height: 48, paddingHorizontal: 14,
    borderRadius: 8, backgroundColor: colors.surface,
    fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textPrimary,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  pinCheckBtn: {
    height: 48, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center',
    borderRadius: 8, backgroundColor: colors.surfaceMuted,
  },
  pinCheckText: { fontFamily: 'DMSans-Medium', fontSize: 13, color: colors.textPrimary },
  pinResults: {
    marginTop: 12, padding: 12, borderRadius: 8, backgroundColor: colors.surfaceAlt, gap: 6,
  },
  pinResultRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pinResultText: { fontFamily: 'DMSans-Medium', fontSize: 12, color: colors.success },
  pinProblemText: { fontFamily: 'DMSans-Medium', fontSize: 12, color: colors.error },

  // Details Table
  detailsTable: {
    borderRadius: 8, overflow: 'hidden', backgroundColor: colors.surface,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  detailRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 10,
  },
  detailRowEven: { backgroundColor: colors.surfaceAlt },
  detailLabel: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary },
  detailValue: { fontFamily: 'DMSans-Medium', fontSize: 12, color: colors.textPrimary },

  // Delivery
  deliveryItems: { gap: 12 },
  deliveryItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  deliveryIcon: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceAlt,
    justifyContent: 'center', alignItems: 'center',
  },
  deliveryTitle: { fontFamily: 'DMSans-Medium', fontSize: 14, color: colors.textPrimary },
  deliverySub: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary },

  // Related
  relatedSection: { paddingVertical: spacing.md },
  relatedHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.margin, marginBottom: 12,
  },
  relatedTitle: { fontFamily: 'NotoSerif-Regular', fontSize: 17, color: colors.textPrimary },
  relatedMetaLabel: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.accent, letterSpacing: 1.5 },
  relatedScroll: { paddingHorizontal: spacing.margin, gap: 12 },
  relatedCard: {
    width: 160, backgroundColor: colors.surface, borderRadius: borderRadius.md,
    overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1,
  },
  relatedImage: { width: '100%', aspectRatio: 3 / 4, overflow: 'hidden', backgroundColor: colors.placeholder },
  relatedMeta2: { padding: 10 },
  relatedOrigin: {
    fontFamily: 'DMSans-SemiBold', fontSize: 10, color: colors.textSecondary,
    letterSpacing: 1, textTransform: 'uppercase',
  },
  relatedName: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textPrimary, marginTop: 2 },
  relatedPrice: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.accent, marginTop: 4, letterSpacing: -0.3 },

  // Toast
  toast: {
    position: 'absolute', bottom: 100, left: spacing.margin, right: spacing.margin,
    backgroundColor: colors.toastBg,
    borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 8,
    zIndex: 50,
  },
  toastText: {
    fontFamily: 'DMSans-SemiBold', fontSize: 14, color: '#fff', letterSpacing: -0.1,
  },

  // Sticky Bar
  stickyBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: colors.stickyBar,
    paddingHorizontal: spacing.margin, paddingVertical: 12, paddingBottom: 28,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 5,
  },
  stickyPriceCol: { paddingRight: 8 },
  stickyPriceLabel: {
    fontFamily: 'DMSans-SemiBold', fontSize: 10, color: colors.textTertiary,
    letterSpacing: 1.5, textTransform: 'uppercase',
  },
  stickyPrice: { fontFamily: 'DMSans-SemiBold', fontSize: 20, color: colors.textPrimary, letterSpacing: -0.4 },
  addToCartBtn: {
    flex: 1, height: 48, borderRadius: 6,
    backgroundColor: colors.primaryDark, flexDirection: 'row',
    justifyContent: 'center', alignItems: 'center', gap: 8,
  },
  addToCartSuccess: { backgroundColor: colors.success },
  addToCartDisabled: { opacity: 0.4 },
  addToCartText: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.white, letterSpacing: -0.2 },
});
