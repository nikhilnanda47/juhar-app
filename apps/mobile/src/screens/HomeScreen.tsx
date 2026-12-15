import React, { useEffect, useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  useWindowDimensions,
  type NativeSyntheticEvent,
  type NativeScrollEvent,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Search, Heart, ArrowRight } from 'lucide-react-native';
import { useTheme, type ColorPalette } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { useTopPadding } from '../utils/safeArea';
import { spacing } from '../theme';
import { getProducts, getCategories, formatPaise, type Product, type Category } from '../services/api';
import { homeBannerUrl } from '../services/siteMedia';
import { useWishlist } from '../contexts/WishlistContext';
import { FadeInUp, ScalePress } from '../components/AnimatedUI';
import LoadFailed from '../components/LoadFailed';
import ProductImage from '../components/ProductImage';
import BucketPhoto from '../components/BucketPhoto';
import Wordmark from '../components/Wordmark';
import { describeLoadFailure, type LoadFailure } from '../services/loadFailure';
import type { ScreenNavigation } from '../navigation/types';

// The banner pictures come from the media bucket (see services/siteMedia.ts).
const MEDIA_BASE = process.env.EXPO_PUBLIC_MEDIA_URL;

// The banner: a few slides, swiped sideways. (Slides 2 and 3 are first drafts of the wording.)
const BANNERS = [
  {
    eyebrow: 'ROOTED IN TRADITION',
    title: 'Discover the Beauty of Sambalpuri',
    cta: 'Explore Collection',
    alt: 'A woman in a red and black Sambalpuri saree',
  },
  {
    eyebrow: 'NEW ARRIVALS',
    title: 'Fresh from the Loom',
    cta: 'See What’s New',
    alt: 'Folded Sambalpuri sarees in red, black, mustard and green',
  },
  {
    eyebrow: 'HANDWOVEN IN ODISHA',
    title: 'Every Saree Tells a Story',
    cta: 'Shop Sarees',
    alt: 'A weaver at a handloom',
  },
];
const BANNER_HEIGHT = 190;
const ARRIVALS_SHOWN = 6;

export default function HomeScreen() {
  const navigation = useNavigation<ScreenNavigation>();
  const { colors } = useTheme();
  const tabOffset = useTabBarOffset();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const topPad = useTopPadding(56);
  const { width: windowWidth } = useWindowDimensions();
  const bannerWidth = windowWidth - spacing.margin * 2;
  const [bannerIndex, setBannerIndex] = useState(0);
  // two tiles / cards per row: sized from the grid's real width once it is on screen (a width worked out at start-up was
  // wrong in a window of another size, and percentage widths did not draw on the phone)
  const [gridWidth, setGridWidth] = useState(0);
  const tileSize = gridWidth > 0 ? Math.floor((gridWidth - spacing.gutter - 2) / 2) : 0; // 2 px of slack: a rounded-up width must never push the second tile onto a new row
  // New Arrivals slide sideways: about two and a bit cards are visible, so the next one peeks in from the right edge
  const arrivalWidth = Math.min(220, Math.floor(bannerWidth * 0.44));
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [failure, setFailure] = useState<LoadFailure | null>(null); // why the first load failed
  const { refreshWishlist, isProductSaved, toggleProduct } = useWishlist();
  // the hearts are read again whenever Home comes back into view (something may have changed elsewhere)
  useFocusEffect(useCallback(() => { refreshWishlist(); }, [refreshWishlist]));

  const fetchData = async () => {
    try {
      const [productsData, catsData] = await Promise.all([
        getProducts({ limit: '8', sortBy: 'newest' }),
        getCategories(),
      ]);
      setNewArrivals(productsData.items || []);
      setCategories((catsData || []).filter((c) => c.active !== false).slice(0, 4));
      setFailure(null);
    } catch (err) { setFailure(describeLoadFailure(err, 'Could not load the collection.')); }
  };

  useEffect(() => { fetchData(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const onBannerScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / bannerWidth);
    setBannerIndex(Math.max(0, Math.min(BANNERS.length - 1, i)));
  };

  // Nothing could be loaded (offline, or the server is down): say so, with a way to try again, instead of an empty page
  if (failure && newArrivals.length === 0 && categories.length === 0) {
    return <LoadFailed failure={failure} onRetry={fetchData} />;
  }

  const goShop = () => navigation.navigate('Shop', { screen: 'ExploreList' });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingBottom: spacing.lg + tabOffset }]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      {/* Brand header: the wordmark, and the wishlist */}
      <FadeInUp delay={0} duration={600}>
        <View style={[styles.subHeader, { paddingTop: topPad }]}>
          <Wordmark height={36} />
          <TouchableOpacity
            style={styles.heartBtn}
            onPress={() => navigation.navigate('Account', { screen: 'Wishlist' })}
            accessibilityRole="button"
            accessibilityLabel="My wishlist"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Heart size={28} color={colors.primary} strokeWidth={1.75} />
          </TouchableOpacity>
        </View>

        {/* Search: opens the Shop with the search box ready to type in */}
        <TouchableOpacity
          style={styles.searchBar}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('Shop', { screen: 'ExploreList', params: { focusSearch: true } })}
          accessibilityRole="search"
          accessibilityLabel="Search sarees, colours, weaves"
        >
          <Search size={20} color={colors.textTertiary} strokeWidth={1.75} />
          <Text style={styles.searchPlaceholder}>Search sarees, colours, weaves...</Text>
        </TouchableOpacity>
      </FadeInUp>

      {/* Banner */}
      <FadeInUp delay={150} duration={700}>
        <View style={styles.heroWrap}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={onBannerScroll}
            scrollEventThrottle={16}
            style={{ width: bannerWidth }}
            decelerationRate="fast"
          >
            {BANNERS.map((b, i) => (
              <ScalePress key={i} onPress={goShop} scale={0.99}>
                <View style={[styles.hero, { width: bannerWidth }]}>
                  <View style={styles.heroPhotoWrap}>
                    <BucketPhoto remoteUrl={homeBannerUrl(i, MEDIA_BASE)} style={styles.heroPhoto} alt={b.alt} />
                    <View style={styles.heroFade} />
                  </View>
                  <View style={styles.heroText}>
                    <Text style={styles.heroEyebrow}>{b.eyebrow}</Text>
                    <View style={styles.heroRule} />
                    <Text style={styles.heroTitle}>{b.title}</Text>
                    <View style={styles.heroCta}>
                      <Text style={styles.heroCtaText}>{b.cta}</Text>
                      <ArrowRight size={16} color={colors.white} strokeWidth={2} />
                    </View>
                  </View>
                </View>
              </ScalePress>
            ))}
          </ScrollView>
          <View style={styles.bannerDots}>
            {BANNERS.map((_, i) => (
              <View key={i} style={[styles.bannerDot, i === bannerIndex ? styles.bannerDotActive : styles.bannerDotInactive]} />
            ))}
          </View>
        </View>
      </FadeInUp>

      {/* Shop by Collection */}
      <FadeInUp delay={300} duration={600}>
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Shop by Collection</Text>
          <TouchableOpacity onPress={goShop} accessibilityRole="button">
            <Text style={styles.seeAll}>View all →</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.collectionsGrid} onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}>
          {tileSize > 0 && categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.collectionCard, { width: tileSize }]}
              activeOpacity={0.85}
              onPress={() => navigation.navigate('Shop', {
                screen: 'ExploreList',
                params: { categorySlug: cat.slug },
              })}
            >
              <View style={[styles.collectionImage, { height: Math.round(tileSize * 0.52) }]}>
                <ProductImage uri={cat.coverImage?.url} alt={cat.coverImage?.alt || cat.name} />
              </View>
              <View style={styles.collectionLabel}>
                <Text style={styles.collectionName} numberOfLines={1}>{cat.name}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      </FadeInUp>

      {/* New Arrivals */}
      <FadeInUp delay={450} duration={600}>
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>New Arrivals</Text>
          <TouchableOpacity onPress={goShop} accessibilityRole="button">
            <Text style={styles.seeAll}>View all →</Text>
          </TouchableOpacity>
        </View>
        {newArrivals.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.arrivalsScroll}
            contentContainerStyle={styles.arrivalsRow}
            snapToInterval={arrivalWidth + spacing.gutter}
            snapToAlignment="start"
            decelerationRate="fast"
          >
            {newArrivals.slice(0, ARRIVALS_SHOWN).map((product) => {
              const price = product.startingPricePaise ?? 0;
              const compare = product.compareAtPaise ?? null;
              const lowStock = product.totalStock !== undefined && product.totalStock > 0 && product.totalStock <= 3;
              // the heart is for the whole saree: filled when any colour of it is saved
              const saved = isProductSaved(product.id);
              return (
                <TouchableOpacity
                  key={product.id}
                  style={[styles.arrivalCard, { width: arrivalWidth }]}
                  activeOpacity={0.85}
                  onPress={() => navigation.navigate('Shop', {
                    screen: 'ProductDetail',
                    params: { slug: product.slug },
                  })}
                >
                  <View style={styles.arrivalImage}>
                    <ProductImage uri={product.primaryImage?.url} alt={product.primaryImage?.alt || product.title} />
                    <TouchableOpacity
                      style={styles.arrivalHeart}
                      onPress={(e) => { e.stopPropagation?.(); toggleProduct(product.id, product.firstVariantId); }}
                      accessibilityLabel={saved ? 'Remove from wishlist' : 'Save this saree'}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Heart size={16} color={saved ? colors.primary : colors.textTertiary} fill={saved ? colors.primary : 'none'} strokeWidth={2} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.arrivalMeta}>
                    <Text style={styles.arrivalTitle} numberOfLines={1}>{product.title}</Text>
                    <View style={styles.priceRow}>
                      <Text style={styles.arrivalPrice}>{formatPaise(price)}</Text>
                      {compare && compare > price && (
                        <Text style={styles.arrivalCompare}>{formatPaise(compare)}</Text>
                      )}
                    </View>
                    {lowStock && (
                      <Text style={styles.arrivalLowStock}>
                        {product.totalStock === 1 ? '1 piece left' : `Only ${product.totalStock} woven`}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : (
          <View style={styles.shimmerRow}>
            {[0, 1].map((i) => (
              <View key={i} style={styles.shimmerCard} />
            ))}
          </View>
        )}
      </View>
      </FadeInUp>

    </ScrollView>
  );
}

// the banner's text side fades into the picture: the banner colour, from solid to see-through
const fadeFrom = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `linear-gradient(to right, ${hex}, ${hex} 25%, rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, 0))`;
};

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: 100,
  },

  // ── Header ──
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.margin,
    paddingBottom: spacing.sm,
  },
  heartBtn: { padding: 4 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    marginHorizontal: spacing.margin,
    paddingHorizontal: 16,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.borderMedium,
    backgroundColor: colors.surface,
  },
  searchPlaceholder: { fontFamily: 'DMSans-Regular', fontSize: 15, color: colors.textTertiary },

  // ── Banner ──
  heroWrap: {
    paddingHorizontal: spacing.margin,
    marginTop: spacing.md,
  },
  hero: {
    height: BANNER_HEIGHT,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: colors.primaryDark,
  },
  heroPhotoWrap: { position: 'absolute', top: 0, right: 0, bottom: 0, width: '58%' },
  heroPhoto: { width: '100%', height: '100%' },
  heroFade: {
    position: 'absolute', top: 0, left: 0, bottom: 0, width: '60%',
    backgroundColor: 'transparent',
    backgroundImage: fadeFrom(colors.primaryDark),
  },
  heroText: { position: 'absolute', top: 0, left: 0, bottom: 0, width: '64%', paddingLeft: 20, paddingVertical: 18, justifyContent: 'center' },
  heroEyebrow: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.accent, letterSpacing: 1.6 },
  heroRule: { width: 26, height: 2, backgroundColor: colors.accent, marginTop: 6, marginBottom: 8 },
  heroTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 24, lineHeight: 28, color: colors.white, letterSpacing: -0.3 },
  heroCta: {
    flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start',
    marginTop: 12, height: 36, paddingHorizontal: 14, borderRadius: 18,
    borderWidth: 1.5, borderColor: colors.accent,
  },
  heroCtaText: { fontFamily: 'DMSans-Medium', fontSize: 13, color: colors.white },
  bannerDots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 10 },
  bannerDot: { height: 6, borderRadius: 3 },
  bannerDotActive: { width: 18, backgroundColor: colors.primary },
  bannerDotInactive: { width: 6, backgroundColor: colors.borderMedium },

  // ── Sections ──
  section: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.margin,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontFamily: 'NotoSerif-Medium',
    fontSize: 22,
    lineHeight: 28,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  seeAll: {
    fontFamily: 'DMSans-Medium',
    fontSize: 14,
    color: colors.primary,
  },

  // ── Collections Grid ──
  collectionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.gutter,
  },
  collectionCard: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  collectionImage: {
    width: '100%',
    backgroundColor: colors.placeholder,
    overflow: 'hidden',
  },
  collectionLabel: { paddingVertical: 8, paddingHorizontal: 8, alignItems: 'center' },
  collectionName: {
    fontFamily: 'NotoSerif-Medium',
    fontSize: 16,
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },

  // ── New Arrivals ──
  // the row runs to both screen edges (cancelling the section's side padding) so cards slide off the edge, and the first
  // card still lines up with the rest of the page
  arrivalsScroll: {
    marginHorizontal: -spacing.margin,
  },
  arrivalsRow: {
    paddingHorizontal: spacing.margin,
    gap: spacing.gutter,
  },
  arrivalCard: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  arrivalImage: {
    width: '100%',
    aspectRatio: 4 / 3,
    overflow: 'hidden',
    backgroundColor: colors.placeholder,
  },
  arrivalHeart: {
    position: 'absolute', top: 8, right: 8, width: 32, height: 32, borderRadius: 16,
    backgroundColor: colors.surfaceOverlay, justifyContent: 'center', alignItems: 'center',
  },
  arrivalMeta: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
  },
  arrivalTitle: {
    fontFamily: 'DMSans-Regular',
    fontSize: 15,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 4,
  },
  arrivalPrice: {
    fontFamily: 'DMSans-Bold',
    fontSize: 17,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  arrivalCompare: {
    fontFamily: 'DMSans-Regular',
    fontSize: 12,
    color: colors.textTertiary,
    textDecorationLine: 'line-through',
  },
  arrivalLowStock: {
    fontFamily: 'DMSans-SemiBold',
    fontSize: 11,
    color: colors.accent,
    marginTop: 4,
    letterSpacing: -0.1,
  },

  // ── Shimmer Placeholder ──
  shimmerRow: {
    flexDirection: 'row',
    gap: spacing.gutter,
  },
  shimmerCard: {
    flex: 1,
    height: 200,
    backgroundColor: colors.placeholder,
    borderRadius: 16,
  },
});
