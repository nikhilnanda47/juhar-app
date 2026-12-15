import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, TextInput, RefreshControl,
  Animated as RNAnimated, Platform, Share, useWindowDimensions,
} from 'react-native';
import {
  ChevronLeft, X, ChevronDown, ChevronUp, ChevronRight, ArrowRight, Heart, Share as ShareIcon, Check, CheckCircle,
  Package, RefreshCw, Banknote, ShoppingCart, Zap, Maximize2, MapPin, Leaf, HandHeart, Sparkles, ShieldCheck, RotateCcw,
  FileText, Layers, Crown, Truck, Star, CalendarDays, BadgeIndianRupee,
} from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing, borderRadius } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { useTopPadding } from '../utils/safeArea';
import { FadeInUp } from '../components/AnimatedUI';
import { addToLocalCart } from '../services/localCart';
import { formatDeliveryRange } from '../services/deliveryDates';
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
import Wordmark from '../components/Wordmark';
import PhotoViewer from '../components/PhotoViewer';
import { fabricWeaveLine, discountPercent } from '../services/productDisplay';
import { firstPhotoIndexOfVariant, thumbnailForVariant } from '../services/photos';
import KeyboardDoneBar, { DONE_BAR_ID } from '../components/KeyboardDoneBar';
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
  const { colors, isDark } = useTheme();
  const brand = isDark ? '#D9909F' : colors.primary; // burgundy that stays readable on the dark surfaces
  const tabOffset = useTabBarOffset();
  const topPad = useTopPadding(48);
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const [product, setProduct] = useState<Product | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorRef, setErrorRef] = useState(''); // the API's reference for the failed request
  const [failure, setFailure] = useState<LoadFailure | null>(null); // why the saree could not be loaded
  const [addingToCart, setAddingToCart] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const { loaded: wishlistLoaded, isSaved, savedVariantOf, toggleVariant, isProductSaved, toggleProduct } = useWishlist();
  const pickedVariant = useRef(false); // true once the customer chose a colour themselves
  const [pinCode, setPinCode] = useState('');
  // The delivery answer for the PIN code typed in. It belongs to that PIN code only: typing again clears it.
  const [delivery, setDelivery] = useState<DeliveryCheck | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);
  const [pinError, setPinError] = useState('');
  const [pinErrorRef, setPinErrorRef] = useState('');
  const pinRequest = useRef(0); // only the newest question may show its answer
  const pinInput = useRef<React.ElementRef<typeof TextInput>>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary | null>(null);
  // The photo gallery: a row of full-width photos you swipe through, with dots underneath
  const [photoIndex, setPhotoIndex] = useState(0);
  const [heroWidth, setHeroWidth] = useState(0);
  const heroScroll = useRef<ScrollViewHandle>(null);
  const jumpedFor = useRef<string | null>(null); // the colour the gallery last jumped to
  const { width: windowWidth } = useWindowDimensions();
  const contentWidth = windowWidth - spacing.margin * 2;
  const thumbScroll = useRef<ScrollViewHandle>(null);
  const [viewerOpen, setViewerOpen] = useState(false); // the photos full screen
  const [openPanels, setOpenPanels] = useState<Record<string, boolean>>({}); // which of Description, Details, Care, Shipping are open
  const togglePanel = (key: string) => setOpenPanels((p) => ({ ...p, [key]: !p[key] }));
  const [toastVisible, setToastVisible] = useState(false);
  const toastAnim = useRef(new RNAnimated.Value(0)).current;

  // The green "Added to your cart" message at the top: it fades in, stays a moment and fades out; the cross closes it at once.
  const showToast = () => {
    toastAnim.stopAnimation();
    toastAnim.setValue(0);
    setToastVisible(true);
    RNAnimated.sequence([
      RNAnimated.timing(toastAnim, { toValue: 1, duration: 250, useNativeDriver: Platform.OS !== 'web' }),
      RNAnimated.delay(2800),
      RNAnimated.timing(toastAnim, { toValue: 0, duration: 250, useNativeDriver: Platform.OS !== 'web' }),
    ]).start(({ finished }) => { if (finished) setToastVisible(false); });
  };
  const hideToast = () => {
    toastAnim.stopAnimation();
    RNAnimated.timing(toastAnim, { toValue: 0, duration: 150, useNativeDriver: Platform.OS !== 'web' }).start(() => setToastVisible(false));
  };

  const photos = (product?.media ?? []).filter((m) => (m.type ?? 'image') === 'image');
  const goToPhoto = useCallback((index: number) => {
    setPhotoIndex(index);
    heroScroll.current?.scrollTo({ x: index * heroWidth, animated: true });
  }, [heroWidth]);
  // The thumbnail strip scrolls to keep the photo on show in view
  useEffect(() => {
    thumbScroll.current?.scrollTo({ x: Math.max(0, photoIndex * (THUMB_W(contentWidth) + THUMB_GAP) - THUMB_W(contentWidth)), animated: true });
  }, [photoIndex, contentWidth]);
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
  const discount = selectedVariant ? discountPercent(selectedVariant.pricePaise, selectedVariant.compareAtPaise) : null;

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
      return true;
    } catch (err) {
      const reference = referenceOf(err);
      showAlert('Error', `${messageOf(err, 'Failed to add to cart')}${reference ? `\n\nReference: ${reference}` : ''}`);
      return false;
    } finally {
      setAddingToCart(false);
    }
  };

  // Buy Now: put the saree in the cart (unless it is already there from this visit) and open the cart to check out
  const handleBuyNow = async () => {
    const ok = addedToCart || (await handleAddToCart());
    if (ok) navigation.navigate('Cart', { screen: 'CartView' });
  };

  const thumbW = THUMB_W(contentWidth);
  const subtitle = fabricWeaveLine(product.fabric, product.weaveMethod);
  const relatedWidth = Math.min(200, Math.floor(contentWidth * 0.42));
  const detailRows: [string, string | null | undefined][] = [
    ['Fabric', product.fabric], ['Weave', product.weaveMethod], ['Origin', product.origin],
    ['Length', product.length], ['Blouse Piece', product.blousePiece],
  ];
  const hasDetails = detailRows.some(([, v]) => !!v);
  const description = (product.description || product.shortDescription || '').trim();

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
        keyboardShouldPersistTaps="handled"
      >
        {/* Top bar: back, the wordmark in the middle, wishlist and share */}
        <View style={[styles.topBar, { paddingTop: topPad }]}>
          <View style={styles.topBarSide}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Back">
              <ChevronLeft size={26} color={colors.primary} strokeWidth={1.75} />
            </TouchableOpacity>
          </View>
          <Wordmark height={32} />
          <View style={styles.topBarRight}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => selectedVariant && product && toggleVariant(selectedVariant.id, product.id)} accessibilityLabel="Save this colour">
              <Heart
                size={24}
                color={colors.primary}
                fill={selectedVariant && isSaved(selectedVariant.id) ? colors.primary : 'none'}
                strokeWidth={1.75}
              />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={onShare} accessibilityLabel="Share this saree">
              <ShareIcon size={24} color={colors.primary} strokeWidth={1.75} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Photos: swipe through them, tap the corner button to see one full screen */}
        <View style={styles.heroWrap}>
          <View style={styles.heroImage} onLayout={(e) => setHeroWidth(e.nativeEvent.layout.width)}>
            <View style={styles.heroPlaceholder} />
            {photos.length === 0 && <ProductImage uri={null} alt={product?.title ?? 'Saree'} />}
            {photos.length > 0 && heroWidth > 0 && (
              <ScrollView
                ref={heroScroll}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                style={StyleSheet.absoluteFill}
                scrollEventThrottle={16}
                onScroll={(e) => {
                  const i = Math.round(e.nativeEvent.contentOffset.x / heroWidth);
                  if (i >= 0 && i < photos.length) setPhotoIndex(i);
                }}
              >
                {photos.map((m, i) => (
                  <View key={m.id} style={{ width: heroWidth, height: '100%', overflow: 'hidden' }}>
                    <ProductImage uri={m.url} alt={m.altText || `${product?.title ?? 'Saree'}, photo ${i + 1} of ${photos.length}`} />
                  </View>
                ))}
              </ScrollView>
            )}
            {photos.length > 0 && (
              <TouchableOpacity
                style={styles.expandBtn}
                onPress={() => setViewerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="View photos full screen"
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Maximize2 size={20} color={colors.primary} strokeWidth={2} />
              </TouchableOpacity>
            )}
          </View>
          {photos.length > 1 && (
            <>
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
              <ScrollView ref={thumbScroll} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbRow}>
                {photos.map((m, i) => (
                  <TouchableOpacity
                    key={m.id}
                    onPress={() => goToPhoto(i)}
                    activeOpacity={0.8}
                    style={[styles.thumb, { width: thumbW, height: Math.round(thumbW * 0.92) }, i === photoIndex && styles.thumbActive]}
                    accessibilityRole="button"
                    accessibilityLabel={`Show photo ${i + 1}`}
                    accessibilityState={{ selected: i === photoIndex }}
                  >
                    <View style={styles.thumbInner}>
                      <ProductImage uri={m.thumbnailUrl || m.url} alt={m.altText || `Photo ${i + 1}`} />
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </>
          )}
        </View>

        {/* Name, fabric and weave, price */}
        <FadeInUp delay={100} duration={500}>
        <View style={styles.infoSection}>
          <Text style={styles.productTitle} accessibilityRole="header">{product.title}</Text>
          {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}

          {selectedVariant && (
            <View style={styles.priceRow}>
              <Text style={styles.mainPrice}>{formatPaise(selectedVariant.pricePaise)}</Text>
              {selectedVariant.compareAtPaise && selectedVariant.compareAtPaise > selectedVariant.pricePaise && (
                <Text style={styles.comparePrice}>{formatPaise(selectedVariant.compareAtPaise)}</Text>
              )}
              {discount !== null && (
                <View style={styles.discountPill}>
                  <Text style={styles.discountText}>{discount}% OFF</Text>
                </View>
              )}
            </View>
          )}
          <Text style={styles.taxNote}>Inclusive of all taxes</Text>
          {stock > 0 && stock <= 3 && (
            <View style={styles.scarcityBadge}>
              <Zap size={12} color={colors.error} strokeWidth={2} />
              <Text style={styles.scarcityText}>{stock === 1 ? 'Only 1 piece left' : `Only ${stock} left`}</Text>
            </View>
          )}
        </View>
        </FadeInUp>

        {/* What makes it special: four small promises in one bordered strip */}
        <View style={styles.trustStrip}>
          {[
            { key: 'handloom', label: 'Handloom', icon: HandHeart },
            { key: 'fabric', label: product.fabric || 'Natural fibre', icon: /cotton|linen|khadi|natural/i.test(product.fabric || 'natural') ? Leaf : Sparkles },
            { key: 'authentic', label: 'Authentic Sambalpuri', icon: ShieldCheck },
            { key: 'returns', label: 'Easy Returns', icon: RotateCcw },
          ].map((item) => (
            <View key={item.key} style={styles.trustItem}>
              <View style={styles.trustIcon}><item.icon size={22} color={isDark ? '#D9909F' : colors.primary} strokeWidth={1.6} /></View>
              <Text style={styles.trustLabel} numberOfLines={2}>{item.label}</Text>
            </View>
          ))}
        </View>

        {/* Colour: each colour shows its own photo */}
        {product.variants.length > 1 && (
          <View style={styles.colourSection}>
            <Text style={styles.colourHeading}>
              <Text style={styles.colourLabel}>Colour: </Text>
              {selectedVariant?.color || selectedVariant?.name || 'Default'}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.swatchRow}>
              {product.variants.map((v) => {
                const isSelected = selectedVariant?.id === v.id;
                const photo = thumbnailForVariant(photos, v.id);
                return (
                  <TouchableOpacity
                    key={v.id}
                    style={[styles.swatch, isSelected && styles.swatchActive]}
                    onPress={() => { pickedVariant.current = true; setSelectedVariant(v); }}
                    accessibilityRole="button"
                    accessibilityLabel={`Colour ${v.color || v.name || v.sku}`}
                    accessibilityState={{ selected: isSelected }}
                  >
                    <View style={[styles.swatchInner, { backgroundColor: getColorHex(v.color || '') }]}>
                      {photo ? <ProductImage uri={photo} alt={`${v.color || v.name || 'Colour'} photo`} /> : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Check delivery */}
        <View style={styles.pinCard}>
          <View style={styles.pinTitleRow}>
            <MapPin size={20} color={brand} strokeWidth={1.75} />
            <Text style={styles.pinTitle}>Check Delivery</Text>
          </View>
          <View style={styles.pinRow}>
            <TextInput
              ref={pinInput}
              style={[styles.pinInput, delivery && styles.pinInputDone]}
              value={pinCode}
              onChangeText={(t) => { setPinCode(t.replace(/[^0-9]/g, '')); pinRequest.current++; setDelivery(null); setPinError(''); setPinErrorRef(''); setCheckingPin(false); }}
              onSubmitEditing={askDelivery}
              accessibilityLabel="PIN code to check delivery for"
              placeholder={windowWidth < 350 ? '6-digit PIN code' : 'Enter 6-digit PIN code'}
              placeholderTextColor={colors.textTertiary}
              keyboardType="number-pad"
              maxLength={6}
              inputAccessoryViewID={DONE_BAR_ID}
            />
            {delivery ? (
              // an answer is showing: "Change" takes the customer back to the box to type another PIN code
              <TouchableOpacity
                style={styles.pinAction}
                onPress={() => { pinRequest.current++; setDelivery(null); setPinError(''); setPinErrorRef(''); setTimeout(() => pinInput.current?.focus(), 0); }}
                accessibilityRole="button"
                accessibilityLabel="Change PIN code"
              >
                <Text style={styles.pinActionText}>Change</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.pinAction, (pinCode.length < 6 || checkingPin) && { opacity: 0.4 }]}
                onPress={askDelivery}
                disabled={pinCode.length < 6 || checkingPin}
                accessibilityRole="button"
              >
                <Text style={styles.pinActionText}>{checkingPin ? 'Checking...' : 'Check'}</Text>
              </TouchableOpacity>
            )}
          </View>
          {delivery?.serviceable && delivery.days && (
            <View style={styles.pinResults}>
              <View style={styles.pinResultRow}>
                <CheckCircle size={20} color={colors.success} strokeWidth={2} />
                <Text style={styles.pinAvailable}>Delivery available</Text>
              </View>
              <View style={styles.pinResultRow}>
                <CalendarDays size={20} color={colors.textSecondary} strokeWidth={1.5} />
                <Text style={styles.pinResultText}>
                  Estimated delivery: <Text style={styles.pinResultBold}>{formatDeliveryRange(new Date(), delivery.days.min, delivery.days.max)}</Text>
                </Text>
              </View>
              {delivery.codAvailable && (
                <View style={styles.pinResultRow}>
                  <BadgeIndianRupee size={20} color={colors.textSecondary} strokeWidth={1.5} />
                  <Text style={styles.pinResultText}>Cash on Delivery available</Text>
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

        {/* Description, details, care, shipping: each opens and closes */}
        <View style={styles.panels}>
          {!!description && (
            <Panel icon={FileText} title="Description" open={!!openPanels.description} onToggle={() => togglePanel('description')} styles={styles} colors={colors}>
              <Text style={styles.panelText}>{description}</Text>
            </Panel>
          )}
          {hasDetails && (
            <Panel icon={Layers} title="Product Details" open={!!openPanels.details} onToggle={() => togglePanel('details')} styles={styles} colors={colors}>
              {detailRows.map(([label, value], i) => <DetailRow key={label} label={label} value={value} even={i % 2 === 1} colors={colors} />)}
            </Panel>
          )}
          {!!product.careInstructions && (
            <Panel icon={Crown} title="Care Instructions" open={!!openPanels.care} onToggle={() => togglePanel('care')} styles={styles} colors={colors}>
              <Text style={styles.panelText}>{product.careInstructions}</Text>
            </Panel>
          )}
          <Panel icon={Truck} title="Shipping & Returns" open={!!openPanels.shipping} onToggle={() => togglePanel('shipping')} styles={styles} colors={colors}>
            <View style={styles.deliveryItems}>
              <DeliveryItem icon={<Package size={18} color={colors.textPrimary} strokeWidth={1.5} />} title="5-7 business days" sub="Hand-packed securely in reusable muslin" colors={colors} />
              <DeliveryItem icon={<RefreshCw size={18} color={colors.textPrimary} strokeWidth={1.5} />} title="7-day hassle-free returns" sub="No questions asked pick-up" colors={colors} />
              <DeliveryItem icon={<Banknote size={18} color={colors.textPrimary} strokeWidth={1.5} />} title="Cash on delivery" sub="Inspect before payment" colors={colors} />
            </View>
          </Panel>

          {/* Reviews: tap to open the reviews screen */}
          <TouchableOpacity
            style={styles.panelHeader}
            activeOpacity={0.7}
            onPress={() => product && navigation.push('Reviews', { slug, productTitle: product.title })}
            accessibilityRole="button"
          >
            <Star size={24} color={brand} strokeWidth={1.5} />
            <View style={{ flex: 1 }}>
              <Text style={styles.panelTitle}>Reviews & Ratings</Text>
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
            <ChevronRight size={20} color={colors.textSecondary} strokeWidth={1.75} />
          </TouchableOpacity>
        </View>

        {/* You may also like */}
        {relatedProducts.length > 0 && (
          <View style={styles.relatedSection}>
            <View style={styles.relatedHeader}>
              <Text style={styles.relatedTitle} accessibilityRole="header">You May Also Like</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Shop', { screen: 'ExploreList' })}
                style={styles.viewAll}
                accessibilityRole="button"
              >
                <Text style={styles.viewAllText}>View All</Text>
                <ArrowRight size={16} color={colors.primary} strokeWidth={2} />
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.relatedScroll} snapToInterval={relatedWidth + 12} decelerationRate="fast">
              {relatedProducts.map((p) => {
                const saved = isProductSaved(p.id);
                return (
                  <TouchableOpacity
                    key={p.id}
                    style={{ width: relatedWidth }}
                    activeOpacity={0.85}
                    onPress={() => navigation.push('ProductDetail', { slug: p.slug })}
                  >
                    <View style={styles.relatedImage}>
                      <ProductImage uri={p.primaryImage?.url} alt={p.primaryImage?.alt || p.title} />
                      <TouchableOpacity
                        style={styles.relatedHeart}
                        onPress={(e) => { e.stopPropagation?.(); toggleProduct(p.id, p.firstVariantId); }}
                        accessibilityLabel={saved ? 'Remove from wishlist' : 'Save this saree'}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Heart size={20} color={colors.primary} fill={saved ? colors.primary : 'none'} strokeWidth={2} />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.relatedName} numberOfLines={1}>{p.title}</Text>
                    {!!fabricWeaveLine(p.fabric, p.weaveMethod) && (
                      <Text style={styles.relatedSub} numberOfLines={1}>{fabricWeaveLine(p.fabric, p.weaveMethod)}</Text>
                    )}
                    <Text style={styles.relatedPrice}>{formatPaise(p.startingPricePaise ?? 0)}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        <View style={{ height: 110 + tabOffset }} />
      </ScrollView>

      <KeyboardDoneBar />
      <PhotoViewer visible={viewerOpen} photos={photos} startIndex={photoIndex} title={product.title} onClose={() => setViewerOpen(false)} />

      {/* "Added to your cart": a green message over the top of the photo, with a cross to close it */}
      {toastVisible && (
        <RNAnimated.View
          accessibilityLiveRegion="polite"
          accessibilityRole="alert"
          style={[
            styles.toast,
            { top: topPad + 58 },
            windowWidth < 360 && { left: 24, right: 24 }, // on a very narrow phone the message needs the room to stay on one line
            {
              opacity: toastAnim,
              transform: [{ translateY: toastAnim.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) }],
            },
          ]}
        >
          <View style={styles.toastCheck}><Check size={16} color="#1E6B2E" strokeWidth={3} /></View>
          <Text style={styles.toastText}>Added to your cart</Text>
          <TouchableOpacity onPress={hideToast} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }} accessibilityRole="button" accessibilityLabel="Close message">
            <X size={20} color="#fff" strokeWidth={2.25} />
          </TouchableOpacity>
        </RNAnimated.View>
      )}

      {/* Sticky bottom bar: Add to Cart and Buy Now */}
      <View style={[styles.stickyBar, { bottom: tabOffset, paddingBottom: 14 }]}>
        <TouchableOpacity
          style={[
            styles.addToCartBtn,
            (stock <= 0 || addingToCart) && !addedToCart && styles.addToCartDisabled,
          ]}
          disabled={stock <= 0 || addingToCart}
          activeOpacity={0.85}
          onPress={addedToCart ? () => navigation.navigate('Cart') : handleAddToCart}
          accessibilityRole="button"
        >
          <ShoppingCart size={20} color={colors.primary} strokeWidth={1.75} />
          <Text style={styles.addToCartText}>
            {addedToCart ? 'Go to Cart' : addingToCart ? 'Adding...' : 'Add to Cart'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.buyNowBtn, (stock <= 0 || addingToCart) && styles.addToCartDisabled]}
          disabled={stock <= 0 || addingToCart}
          activeOpacity={0.85}
          onPress={handleBuyNow}
          accessibilityRole="button"
        >
          <Text style={styles.buyNowText}>{stock > 0 ? 'Buy Now' : 'Out of Stock'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// One of the folding sections (Description, Product Details, ...): a burgundy line icon, the title and a chevron, and the
// content (lined up under the title) when open.
function Panel({ icon: Icon, title, open, onToggle, children, styles, colors }: {
  icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  title: string; open: boolean; onToggle: () => void; children: React.ReactNode;
  styles: ReturnType<typeof createStyles>; colors: ColorPalette;
}) {
  const { isDark } = useTheme();
  return (
    <View style={styles.panel}>
      <TouchableOpacity
        style={styles.panelHeader}
        onPress={onToggle}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={title}
      >
        <Icon size={24} color={isDark ? '#D9909F' : colors.primary} strokeWidth={1.5} />
        <Text style={[styles.panelTitle, { flex: 1 }]}>{title}</Text>
        {open ? <ChevronUp size={20} color={colors.textSecondary} strokeWidth={1.75} /> : <ChevronDown size={20} color={colors.textSecondary} strokeWidth={1.75} />}
      </TouchableOpacity>
      {open && <View style={styles.panelBody}>{children}</View>}
    </View>
  );
}

// the strip of photo thumbnails: five fit across; more can be scrolled to
const THUMB_GAP = 10;
const THUMB_W = (contentWidth: number) => Math.floor((contentWidth - THUMB_GAP * 4) / 5);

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

const createStyles = (colors: ColorPalette, isDark = false) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: {},
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  errorText: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.error, marginBottom: 12 },
  ghostLink: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.primary },

  // Top bar: back, wordmark, heart and share (plain icons, no circles)
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.margin - 6, paddingBottom: spacing.sm,
  },
  // both sides are the same width, so the wordmark sits exactly in the middle
  topBarSide: { width: 88, flexDirection: 'row', alignItems: 'center' },
  topBarRight: { width: 88, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' },
  iconBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },

  // Photos
  heroWrap: { paddingHorizontal: spacing.margin, paddingBottom: spacing.sm },
  heroImage: {
    width: '100%', aspectRatio: 16 / 11, borderRadius: borderRadius.lg,
    overflow: 'hidden', backgroundColor: colors.placeholder, position: 'relative',
  },
  heroPlaceholder: { ...StyleSheet.absoluteFill, backgroundColor: colors.surfaceMuted },
  expandBtn: {
    position: 'absolute', right: 12, bottom: 12, width: 40, height: 40, borderRadius: 12,
    backgroundColor: colors.surfaceOverlay, justifyContent: 'center', alignItems: 'center',
  },
  dotRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 14 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.borderMedium },
  dotActive: { width: 22, backgroundColor: colors.primary },
  thumbRow: { gap: THUMB_GAP, marginTop: 14 },
  thumb: { borderRadius: 12, borderWidth: 1.5, borderColor: 'transparent', padding: 2 },
  thumbActive: { borderColor: colors.primary },
  thumbInner: { flex: 1, borderRadius: 9, overflow: 'hidden', backgroundColor: colors.placeholder },

  // Name and price
  infoSection: { paddingHorizontal: spacing.margin, paddingTop: spacing.sm, paddingBottom: spacing.md },
  productTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 21, lineHeight: 27, color: colors.textPrimary },
  subtitle: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textSecondary, marginTop: 6 },
  priceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  mainPrice: { fontFamily: 'DMSans-Bold', fontSize: 22, color: colors.textPrimary, letterSpacing: -0.5 },
  comparePrice: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textTertiary, textDecorationLine: 'line-through' },
  discountPill: { backgroundColor: colors.warningBg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: borderRadius.full },
  discountText: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.accentDark, letterSpacing: 0.5 },
  taxNote: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary, marginTop: 6 },
  scarcityBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', marginTop: 10,
    backgroundColor: colors.errorBg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: borderRadius.full,
  },
  scarcityText: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.error },

  // Four promises in a bordered strip
  trustStrip: {
    flexDirection: 'row', marginHorizontal: spacing.margin, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.borderMedium, borderRadius: borderRadius.lg,
    paddingVertical: 16, paddingHorizontal: 4,
  },
  trustItem: { flex: 1, alignItems: 'center', paddingHorizontal: 3, gap: 10 },
  trustIcon: {
    width: 46, height: 46, borderRadius: 23, justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(139,58,74,0.10)',
  },
  trustLabel: {
    fontFamily: 'DMSans-Medium', fontSize: 11, lineHeight: 14, color: colors.textPrimary,
    textAlign: 'center', minHeight: 28,
  },

  // Colour
  colourSection: { paddingHorizontal: spacing.margin, paddingTop: spacing.lg },
  colourHeading: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.textPrimary },
  colourLabel: { fontFamily: 'DMSans-Regular', color: colors.textSecondary },
  swatchRow: { gap: 12, paddingTop: 12, paddingBottom: 2 },
  swatch: { width: 64, height: 64, borderRadius: 14, borderWidth: 1.5, borderColor: 'transparent', padding: 2 },
  swatchActive: { borderColor: colors.primary },
  swatchInner: { flex: 1, borderRadius: 11, overflow: 'hidden', borderWidth: 1, borderColor: colors.borderMedium },

  // Check delivery
  pinCard: {
    marginHorizontal: spacing.margin, marginTop: spacing.lg, padding: spacing.md, borderRadius: 16,
    backgroundColor: isDark ? 'rgba(181,149,107,0.10)' : 'rgba(232,150,110,0.10)',
  },
  pinTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  pinTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 16, color: colors.textPrimary },
  pinRow: {
    flexDirection: 'row', alignItems: 'center', height: 48, paddingLeft: 14, paddingRight: 4,
    borderRadius: 12, borderWidth: 1, borderColor: colors.borderMedium, backgroundColor: colors.surface,
  },
  pinInput: {
    flex: 1, minWidth: 0, height: 46, fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textPrimary,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  pinInputDone: { fontFamily: 'DMSans-SemiBold', fontSize: 15 },
  pinAction: { height: 44, paddingHorizontal: 12, justifyContent: 'center', alignItems: 'center' },
  pinActionText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: isDark ? '#D9909F' : colors.primary },
  pinResults: { marginTop: 14, gap: 10 },
  pinResultRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pinAvailable: { fontFamily: 'DMSans-SemiBold', fontSize: 15, color: colors.success },
  pinResultText: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textPrimary, flexShrink: 1 },
  pinResultBold: { fontFamily: 'DMSans-SemiBold' },
  pinProblemText: { fontFamily: 'DMSans-Medium', fontSize: 13, color: colors.error },

  // Folding sections, in one rounded card
  panels: {
    marginHorizontal: spacing.margin, marginTop: spacing.md, paddingHorizontal: 16, borderRadius: 16,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  panel: { borderBottomWidth: 1, borderBottomColor: colors.border },
  panelHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, minHeight: 56,
  },
  panelTitle: { fontFamily: 'DMSans-SemiBold', fontSize: 15, color: colors.textPrimary },
  panelBody: { paddingLeft: 38, paddingBottom: 16 },
  panelText: { fontFamily: 'DMSans-Regular', fontSize: 13, lineHeight: 20, color: colors.textSecondary },
  reviewsRowMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  reviewsStars: { color: '#F59E0B', fontSize: 14, letterSpacing: 1 },
  reviewsRowCount: { fontSize: 13, color: colors.textSecondary, fontFamily: 'DMSans-Regular', marginTop: 2 },

  detailRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12,
    paddingHorizontal: 12, paddingVertical: 10,
  },
  detailRowEven: { backgroundColor: colors.surfaceAlt },
  detailLabel: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary },
  detailValue: { fontFamily: 'DMSans-Medium', fontSize: 12, color: colors.textPrimary, flexShrink: 1, textAlign: 'right' },

  deliveryItems: { gap: 12 },
  deliveryItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  deliveryIcon: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceAlt,
    justifyContent: 'center', alignItems: 'center',
  },
  deliveryTitle: { fontFamily: 'DMSans-Medium', fontSize: 13, color: colors.textPrimary },
  deliverySub: { fontFamily: 'DMSans-Regular', fontSize: 11, color: colors.textSecondary },

  // You may also like
  relatedSection: { paddingTop: spacing.lg },
  relatedHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.margin, marginBottom: 14,
  },
  relatedTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 17, color: colors.textPrimary, flexShrink: 1 },
  viewAll: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, justifyContent: 'center' },
  viewAllText: { fontFamily: 'DMSans-SemiBold', fontSize: 13, color: colors.primary },
  relatedScroll: { paddingHorizontal: spacing.margin, gap: 12 },
  relatedImage: { width: '100%', aspectRatio: 4 / 3, borderRadius: borderRadius.md, overflow: 'hidden', backgroundColor: colors.placeholder },
  relatedHeart: {
    position: 'absolute', top: 8, right: 8, width: 34, height: 34, borderRadius: 17,
    backgroundColor: colors.surfaceOverlay, justifyContent: 'center', alignItems: 'center',
  },
  relatedName: { fontFamily: 'DMSans-SemiBold', fontSize: 13, color: colors.textPrimary, marginTop: 10 },
  relatedSub: { fontFamily: 'DMSans-Regular', fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  relatedPrice: { fontFamily: 'DMSans-Bold', fontSize: 14, color: colors.textPrimary, marginTop: 4 },

  // Toast: a green pill centred near the top
  toast: {
    position: 'absolute', left: 56, right: 56,
    backgroundColor: '#1E6B2E',
    borderRadius: 24, paddingVertical: 10, paddingLeft: 12, paddingRight: 16,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 12, elevation: 8,
    zIndex: 50,
  },
  toastCheck: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  toastText: { flex: 1, fontFamily: 'DMSans-SemiBold', fontSize: 15, color: '#fff' },

  // Sticky bar: Add to Cart (outlined) and Buy Now (filled)
  stickyBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: colors.stickyBar,
    paddingHorizontal: spacing.margin, paddingTop: 12, paddingBottom: 28,
    flexDirection: 'row', alignItems: 'center', gap: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 5,
  },
  addToCartBtn: {
    flex: 1, height: 48, borderRadius: 10, borderWidth: 1.5, borderColor: colors.primary,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
  },
  addToCartDisabled: { opacity: 0.4 },
  addToCartText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.primary },
  buyNowBtn: {
    flex: 1, height: 48, borderRadius: 10, backgroundColor: colors.primary,
    justifyContent: 'center', alignItems: 'center',
  },
  buyNowText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.white },
});
