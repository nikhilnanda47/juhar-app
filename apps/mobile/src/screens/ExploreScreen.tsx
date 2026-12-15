import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl, TextInput, Platform,
} from 'react-native';
import { Search as SearchIcon, SlidersHorizontal, Heart, ChevronDown, ChevronRight, ArrowRight, Check, X } from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing, borderRadius } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { useTopPadding } from '../utils/safeArea';
import {
  getCategories, getProducts, getProductFilters, formatPaise,
  type Category, type Product, type ProductFilterOptions, messageOf} from '../services/api';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import { useWishlist } from '../contexts/WishlistContext';
import { appendUnique } from '../services/paging';
import {
  NO_FILTERS, SORT_OPTIONS, activeFilterCount, effectiveSearch, filterChips,
  removeFilter, shopQuery, sortButtonLabel, type ShopFilters, type ShopSort,
} from '../services/shopList';
import { FadeInUp } from '../components/AnimatedUI';
import Wordmark from '../components/Wordmark';
import ShopFilterSheet from '../components/ShopFilterSheet';
import KeyboardDoneBar, { DONE_BAR_ID } from '../components/KeyboardDoneBar';
import LoadFailed from '../components/LoadFailed';
import ProductImage from '../components/ProductImage';
import { describeLoadFailure, type LoadFailure } from '../services/loadFailure';
import type { ScreenNavigation } from '../navigation/types';


interface Props {
  navigation: ScreenNavigation;
}

export default function ExploreScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const tabOffset = useTabBarOffset();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const topPad = useTopPadding(56);
  // two cards per row, sized from the grid's real width once it is on screen (see HomeScreen's collection tiles)
  const [gridWidth, setGridWidth] = useState(0);
  const cardWidth = gridWidth > 0 ? Math.floor((gridWidth - spacing.margin * 2 - spacing.gutter - 2) / 2) : 0; // 2 px of slack, as on Home
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const { refreshWishlist } = useWishlist();
  // the hearts are read again whenever the Shop comes back into view (something may have changed elsewhere)
  useFocusEffect(useCallback(() => { refreshWishlist(); }, [refreshWishlist]));
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  // A tap on a Home collection tile arrives as a category in the screen's parameters: choose that chip, then clear the
  // parameter so it is applied once (the chips can then be changed freely, and tapping the same tile again works)
  const wantedSlug = (useRoute().params as { categorySlug?: string } | undefined)?.categorySlug;
  useEffect(() => {
    if (!wantedSlug || categories.length === 0) return; // wait for the chips to load
    const match = categories.find((c) => c.slug === wantedSlug);
    if (match) setSelectedCategory(match.id);
    navigation.setParams({ categorySlug: undefined });
  }, [wantedSlug, categories, navigation]);
  // The Home search bar opens the Shop with the search box ready to type in: focus it once the screen has loaded, then clear the
  // parameter so it happens once
  const searchRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const wantSearchFocus = !!(useRoute().params as { focusSearch?: boolean } | undefined)?.focusSearch;
  const [sort, setSort] = useState<ShopSort>('newest');
  const [sortOpen, setSortOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filters, setFilters] = useState<ShopFilters>(NO_FILTERS); // the filters in use
  const [filterOptions, setFilterOptions] = useState<ProductFilterOptions | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0); // every saree that matches, not just the ones loaded
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true); // first load of the screen
  useEffect(() => {
    if (!wantSearchFocus || loading) return;
    // focus first, then clear the parameter (clearing it re-runs this effect, which must not cancel the focus)
    const t = setTimeout(() => {
      searchRef.current?.focus();
      navigation.setParams({ focusSearch: undefined });
    }, 150);
    return () => clearTimeout(t);
  }, [wantSearchFocus, loading, navigation]);
  const [listLoading, setListLoading] = useState(false); // a new category, sort, search or filter is loading
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [failure, setFailure] = useState<LoadFailure | null>(null); // the same failure, for the offline screen
  // Only the newest request may change the list (a slow answer for an old choice is dropped)
  const requestId = useRef(0);

  // Search suggestions
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [suggLoading, setSuggLoading] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false); // the box is being typed in
  const [suggOpen, setSuggOpen] = useState(false); // the suggestions list is in use (it stays when the keyboard is put away)
  const suggReqId = useRef(0);

  // Wait for a pause in typing before asking the API
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const searchTerm = effectiveSearch(debouncedSearch); // a single letter is not searched

  // Fetch suggestions when debouncedSearch changes
  useEffect(() => {
    const q = debouncedSearch.trim();
    if (q.length < 2) { setSuggestions([]); setSuggLoading(false); return; }
    const mine = ++suggReqId.current;
    setSuggLoading(true);
    getProducts({ search: q, limit: '5', sortBy: 'newest' })
      .then((d) => { if (mine === suggReqId.current) setSuggestions(d.items); })
      .catch(() => { if (mine === suggReqId.current) setSuggestions([]); })
      .finally(() => { if (mine === suggReqId.current) setSuggLoading(false); });
  }, [debouncedSearch]);

  const showSugg = suggOpen && debouncedSearch.trim().length >= 2;

  const handleSearchFocus = () => {
    setSearchFocused(true);
    setSuggOpen(true);
  };

  // Putting the keyboard away (Done, dragging the list, tapping outside) leaves the suggestions as they are; they close
  // with "View all results", Search on the keyboard, the ✕, or by opening a saree
  const handleSearchBlur = () => setSearchFocused(false);

  const closeSugg = () => setSuggOpen(false);

  // The first page of the list for the current category, sort, search and filters
  const loadFirstPage = useCallback(async () => {
    const mine = ++requestId.current;
    setLoadError('');
    try {
      const page = await getProducts(shopQuery({ categoryId: selectedCategory, search: searchTerm, sort, filters }));
      if (mine !== requestId.current) return;
      setProducts(page.items);
      setCursor(page.cursor);
      setHasMore(page.hasMore);
      setTotal(page.total);
      setError(''); setFailure(null);
    } catch (err) {
      if (mine === requestId.current) { setError(messageOf(err, 'Failed to load catalog')); setFailure(describeLoadFailure(err)); }
    } finally {
      if (mine === requestId.current) {
        setLoading(false);
        setListLoading(false);
        setRefreshing(false);
      }
    }
  }, [selectedCategory, searchTerm, sort, filters]);

  const loadCategories = useCallback(async () => {
    try {
      const cats = await getCategories();
      setCategories(cats.filter((c) => c.active !== false));
    } catch {
      // the list below still works without the chips
    }
  }, []);

  useEffect(() => {
    loadCategories();
    getProductFilters().then(setFilterOptions).catch(() => {});
  }, [loadCategories]);

  // Runs on the first load and again whenever the category, sort, search or filters change
  const firstLoad = useRef(true);
  useEffect(() => {
    if (!firstLoad.current) setListLoading(true);
    firstLoad.current = false;
    loadFirstPage();
  }, [loadFirstPage]);

  const selectCategory = (catId: string | null) => setSelectedCategory(catId);

  const chooseSort = (next: ShopSort) => {
    setSortOpen(false);
    setSort(next);
  };

  const openSheet = () => setSheetOpen(true);

  // How many sarees a choice of filters in the sheet would show (the category, search and sort stay as they are)
  const countFor = useCallback(
    (f: ShopFilters) => getProducts(shopQuery({ categoryId: selectedCategory, search: searchTerm, sort, filters: f, limit: 1 })).then((page) => page.total),
    [selectedCategory, searchTerm, sort],
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadCategories();
    loadFirstPage();
  };

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    const mine = requestId.current;
    setLoadingMore(true);
    setLoadError('');
    try {
      const page = await getProducts(shopQuery({ categoryId: selectedCategory, search: searchTerm, sort, filters, cursor }));
      if (mine !== requestId.current) return; // the category, sort, search or filters changed meanwhile
      setProducts((shown) => appendUnique(shown, page.items));
      setCursor(page.cursor);
      setHasMore(page.hasMore);
      setTotal(page.total);
    } catch {
      setLoadError('Could not load more sarees. Tap to try again.');
    } finally {
      setLoadingMore(false);
    }
  };

  const chips = filterChips(filters);

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingBottom: 100 + tabOffset }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      // the keyboard goes away when the list is dragged or a tap lands outside a button; buttons still work with it up
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      {/* Brand header: the wordmark, and the wishlist. There is no visible "Shop" title (the tab bar says it), but screen readers still hear it. */}
      <View style={[styles.brandRow, { paddingTop: topPad }]}>
        <View accessible accessibilityRole="header" accessibilityLabel="Juhar, Shop">
          <Wordmark height={36} />
        </View>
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

      {/* Search Bar */}
      <View style={[styles.searchBar, searchFocused && styles.searchBarFocused]}>
        <SearchIcon size={20} color={colors.textTertiary} strokeWidth={1.5} />
        <TextInput
          ref={searchRef}
          style={styles.searchInput}
          placeholder="Search sarees, colours, weaves..."
          placeholderTextColor={colors.textTertiary}
          value={search}
          onChangeText={(text) => { setSearch(text); setSuggOpen(true); }}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search sarees"
          onFocus={handleSearchFocus}
          onBlur={handleSearchBlur}
          onSubmitEditing={closeSugg}
          inputAccessoryViewID={DONE_BAR_ID}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => { setSearch(''); setSuggestions([]); closeSugg(); }} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }} accessibilityLabel="Clear search">
            <View style={styles.clearDot}><X size={14} color={colors.white} strokeWidth={3} /></View>
          </TouchableOpacity>
        )}
      </View>

      {/* Search suggestions: while the customer types, they replace the list */}
      {showSugg && (
        <View style={styles.suggPanel}>
          <Text style={styles.suggHeading} accessibilityRole="header">Search Suggestions</Text>
          {suggLoading && (
            <View style={styles.suggCenter}>
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={styles.suggLoadingText}>Searching…</Text>
            </View>
          )}
          {!suggLoading && suggestions.length === 0 && (
            <View style={styles.suggCenter}>
              <SearchIcon size={28} color={colors.textTertiary} strokeWidth={1.5} />
              <Text style={styles.suggEmptyTitle}>No results for &ldquo;{debouncedSearch.trim()}&rdquo;</Text>
              <Text style={styles.suggEmptyBody}>Try a different word or browse by category</Text>
            </View>
          )}
          {!suggLoading && suggestions.map((product, idx) => {
            const price = product.startingPricePaise ?? 0;
            const sub = [product.fabric, product.weaveMethod].filter(Boolean).join('  |  ');
            return (
              <TouchableOpacity
                key={product.id}
                style={[styles.suggRow, idx < suggestions.length - 1 && styles.suggRowBorder]}
                onPress={() => { closeSugg(); navigation.navigate('ProductDetail', { slug: product.slug }); }}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityLabel={`${product.title}, ${formatPaise(price)}`}
              >
                <View style={styles.suggThumb}>
                  <ProductImage uri={product.primaryImage?.url} alt={product.title} />
                </View>
                <View style={styles.suggInfo}>
                  <Text style={styles.suggTitle} numberOfLines={1}>{product.title}</Text>
                  {sub ? <Text style={styles.suggSub} numberOfLines={1}>{sub}</Text> : null}
                  <Text style={styles.suggPriceText}>{formatPaise(price)}</Text>
                </View>
                <ChevronRight size={22} color={colors.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
            );
          })}
          {!suggLoading && suggestions.length > 0 && (
            <TouchableOpacity
              style={styles.viewAllBtn}
              onPress={() => { closeSugg(); searchRef.current?.blur(); }}
              activeOpacity={0.8}
              accessibilityRole="button"
            >
              <Text style={styles.viewAllText}>View all results</Text>
              <ArrowRight size={20} color={colors.primary} strokeWidth={2} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Category chips, sort, product grid — hidden while suggestions are open */}
      {!showSugg && <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipScroll}
        contentContainerStyle={styles.chipContent}
      >
        <TouchableOpacity
          style={[styles.chip, !selectedCategory && styles.chipActive]}
          onPress={() => selectCategory(null)}
        >
          <Text style={[styles.chipText, !selectedCategory && styles.chipTextActive]}>All</Text>
        </TouchableOpacity>
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            style={[styles.chip, selectedCategory === cat.id && styles.chipActive]}
            onPress={() => selectCategory(cat.id)}
          >
            <Text style={[styles.chipText, selectedCategory === cat.id && styles.chipTextActive]}>
              {cat.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Filters that are on */}
      {chips.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chipContent}>
          {chips.map((chip) => (
            <TouchableOpacity
              key={`${chip.key}:${chip.value ?? ''}`}
              style={styles.activeFilterChip}
              onPress={() => setFilters(removeFilter(filters, chip.key, chip.value))}
              accessibilityLabel={`Remove filter ${chip.label}`}
            >
              <Text style={styles.activeFilterText}>{chip.label}</Text>
              <X size={14} color={colors.primary} strokeWidth={2.5} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Count, Filter and Sort */}
      <View style={styles.countSortRow}>
        <Text style={styles.countText} numberOfLines={1}>{total} {total === 1 ? 'Saree' : 'Sarees'}</Text>
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.pillBtn, chips.length > 0 && styles.pillBtnOn]}
            onPress={openSheet}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={chips.length > 0 ? `Filters, ${activeFilterCount(filters)} on` : 'Filters'}
          >
            <SlidersHorizontal size={16} color={colors.primary} strokeWidth={1.75} />
            <Text style={styles.pillBtnText}>Filter</Text>
            {chips.length > 0 && (
              <View style={styles.filterBadge}><Text style={styles.filterBadgeText}>{activeFilterCount(filters)}</Text></View>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.pillBtn} onPress={() => setSortOpen((open) => !open)} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel="Sort">
            <Text style={styles.pillBtnText}>{sortButtonLabel(sort)}</Text>
            <ChevronDown size={16} color={colors.primary} strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      {sortOpen && (
        <View style={styles.sortMenu}>
          {SORT_OPTIONS.map((o) => (
            <TouchableOpacity key={o.value} style={styles.sortOption} onPress={() => chooseSort(o.value)} activeOpacity={0.7}>
              <Text style={[styles.sortOptionText, o.value === sort && styles.sortOptionTextActive]}>{o.label}</Text>
              {o.value === sort && <Check size={16} color={colors.primary} strokeWidth={2.5} />}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {listLoading && <ActivityIndicator style={{ marginVertical: spacing.md }} color={colors.primary} />}

      {/* Product Grid */}
      <View style={[styles.grid, listLoading && { opacity: 0.4 }]} onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}>
        {cardWidth > 0 && products.map((product, idx) => (
          <View key={product.id} style={{ width: cardWidth }}>
            <FadeInUp delay={idx * 80} duration={400} distance={12}>
              <ProductCard
                product={product}
                onPress={() => navigation.navigate('ProductDetail', { slug: product.slug })}
              />
            </FadeInUp>
          </View>
        ))}
      </View>

      {products.length > 0 && (
        <View style={styles.loadMoreWrap}>
          {hasMore && (
            <TouchableOpacity style={styles.loadMoreBtn} onPress={loadMore} disabled={loadingMore} activeOpacity={0.8}>
              {loadingMore
                ? <ActivityIndicator size="small" color={colors.primary} />
                : <Text style={styles.loadMoreText}>Load more sarees</Text>}
            </TouchableOpacity>
          )}
          {!!loadError && <Text style={styles.loadErrorText}>{loadError}</Text>}
          <Text style={styles.shownText}>
            {hasMore ? `Showing ${products.length} of ${total} sarees` : `All ${products.length} ${products.length === 1 ? 'saree' : 'sarees'} shown`}
          </Text>
        </View>
      )}

      {products.length === 0 && !loading && !listLoading && failure?.kind === 'offline' && (
        <View style={styles.offlineWrap}>
          <LoadFailed failure={failure} onRetry={loadFirstPage} />
        </View>
      )}

      {products.length === 0 && !loading && !listLoading && failure?.kind !== 'offline' && (
        <View style={styles.emptyState}>
          <SearchIcon size={48} color={colors.textTertiary} strokeWidth={1.5} />
          <Text style={styles.emptyTitle}>
            {error ? 'Could not load sarees' : searchTerm ? `No results for "${searchTerm}"` : 'No sarees found'}
          </Text>
          <Text style={styles.emptySubtext}>
            {error ? error : searchTerm || chips.length > 0 ? 'Try a different search or fewer filters' : 'Try a different category'}
          </Text>
          {!error && (searchTerm || chips.length > 0 || selectedCategory) && (
            <TouchableOpacity
              style={styles.browseAllBtn}
              onPress={() => { setSearch(''); setFilters(NO_FILTERS); setSelectedCategory(null); }}
            >
              <Text style={styles.browseAllText}>Browse all</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
      </>}

      <View style={{ height: spacing.lg }} />

      <KeyboardDoneBar />

      {/* Filter sheet */}
      <ShopFilterSheet
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        filters={filters}
        options={filterOptions}
        onApply={setFilters}
        countFor={countFor}
      />
    </ScrollView>
  );
}

function ProductCard({ product, onPress }: { product: Product; onPress: () => void }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const price = product.startingPricePaise ?? 0;
  const compare = product.compareAtPaise ?? null;
  const lowStock = product.totalStock !== undefined && product.totalStock > 0 && product.totalStock <= 3;
  // The heart is for the whole saree: filled when any colour of it is saved. (The list sends
  // firstVariantId, the colour the card's price belongs to, and no variants array.)
  const { isProductSaved, toggleProduct } = useWishlist();
  const wishlisted = isProductSaved(product.id);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
      {/* Image */}
      <View style={styles.cardImageWrap}>
        <View style={styles.cardImage}>
          <ProductImage uri={product.primaryImage?.url} alt={product.primaryImage?.alt || product.title} />
        </View>

        {/* Wishlist Button */}
        <TouchableOpacity
          style={styles.wishlistBtn}
          onPress={(e) => { e.stopPropagation?.(); toggleProduct(product.id, product.firstVariantId); }}
          accessibilityLabel={wishlisted ? 'Remove from wishlist' : 'Save this saree'}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Heart
            size={18}
            color={colors.primary}
            fill={wishlisted ? colors.primary : 'none'}
            strokeWidth={2}
          />
        </TouchableOpacity>
      </View>

      {/* Info */}
      <View style={styles.cardMeta}>
        <Text style={styles.cardTitle} numberOfLines={1}>{product.title}</Text>
        <Text style={styles.cardSubtitle} numberOfLines={1}>
          {product.fabric || product.weaveMethod || 'Handloom'}
        </Text>
        <View style={styles.cardPriceRow}>
          <Text style={styles.cardPrice}>{formatPaise(price)}</Text>
          {compare && compare > price && (
            <Text style={styles.cardCompare}>{formatPaise(compare)}</Text>
          )}
        </View>
        {lowStock && (
          <View style={styles.stockRow}>
            <View style={styles.stockDot} />
            <Text style={styles.stockTextError}>{product.totalStock === 1 ? '1 piece left' : `Only ${product.totalStock} left`}</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 100 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },

  // Brand header
  brandRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: spacing.margin, paddingBottom: spacing.sm,
  },
  heartBtn: { padding: 4 },

  // Suggestions panel
  suggPanel: { marginHorizontal: spacing.margin, marginTop: spacing.md },
  suggHeading: { fontFamily: 'NotoSerif-Medium', fontSize: 22, lineHeight: 28, color: colors.textPrimary, marginBottom: 4 },
  suggCenter: { alignItems: 'center', paddingVertical: 24, gap: 8, paddingHorizontal: spacing.margin },
  suggLoadingText: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textTertiary },
  suggEmptyTitle: { fontFamily: 'DMSans-Medium', fontSize: 15, color: colors.textPrimary, textAlign: 'center' },
  suggEmptyBody: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textSecondary, textAlign: 'center' },
  suggRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, gap: 14 },
  suggRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  suggThumb: { width: 88, height: 70, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.placeholder, flexShrink: 0 },
  suggInfo: { flex: 1, minWidth: 0, gap: 3 },
  suggTitle: { fontFamily: 'DMSans-Medium', fontSize: 16, lineHeight: 21, color: colors.textPrimary },
  suggSub: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textSecondary },
  suggPriceText: { fontFamily: 'DMSans-Bold', fontSize: 18, color: colors.textPrimary, letterSpacing: -0.3, marginTop: 2 },
  viewAllBtn: {
    marginTop: spacing.md, height: 54, borderRadius: 27, borderWidth: 1.5, borderColor: colors.primary,
    backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  viewAllText: { fontFamily: 'DMSans-SemiBold', fontSize: 17, color: colors.primary },

  // Search Bar
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.margin,
    height: 48,
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.borderMedium,
    paddingHorizontal: 16,
    gap: 10,
  },
  searchBarFocused: { borderColor: colors.primary, borderWidth: 1.5 },
  clearDot: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.textTertiary, alignItems: 'center', justifyContent: 'center' },
  searchInput: {
    flex: 1,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}), // no browser focus box: the bar's own border shows focus
    fontFamily: 'DMSans-Regular',
    fontSize: 15,
    color: colors.textPrimary,
    height: '100%',
  },

  // Chips
  chipScroll: { marginTop: 14 },
  chipContent: { paddingHorizontal: spacing.margin, gap: 8 },
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderMedium,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontFamily: 'DMSans-Medium',
    fontSize: 14,
    color: colors.textBrand,
  },
  chipTextActive: {
    color: colors.white,
  },

  // Count, Filter and Sort
  countSortRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.margin,
    marginTop: 16,
    marginBottom: 14,
    rowGap: 10,
    columnGap: 8,
    flexWrap: 'wrap', // on a very narrow screen the buttons drop under the count instead of squeezing it
  },
  countText: {
    flexShrink: 0,
    fontFamily: 'DMSans-Medium',
    fontSize: 15,
    color: colors.textPrimary,
  },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 'auto' },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 38,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.borderMedium,
    backgroundColor: colors.surface,
  },
  pillBtnOn: { borderColor: colors.primary },
  pillBtnText: {
    fontFamily: 'DMSans-Medium',
    fontSize: 14,
    color: colors.primary,
  },
  sortMenu: {
    marginHorizontal: spacing.margin,
    marginBottom: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sortOptionText: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.textPrimary },
  sortOptionTextActive: { fontFamily: 'DMSans-SemiBold', color: colors.primary },

  // Filters
  filterBadge: {
    minWidth: 18, height: 18, borderRadius: 9,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  filterBadgeText: { fontFamily: 'DMSans-Bold', fontSize: 11, color: colors.white },
  activeFilterChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.primary,
  },
  activeFilterText: { fontFamily: 'DMSans-Medium', fontSize: 13, color: colors.primary },
  browseAllBtn: {
    marginTop: spacing.md, paddingVertical: 12, paddingHorizontal: 32, borderRadius: 6, borderWidth: 1, borderColor: colors.primary,
  },
  browseAllText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.primary },

  // Load more
  loadMoreWrap: {
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing.margin,
    paddingTop: spacing.lg,
  },
  loadMoreBtn: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  loadMoreText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.primary },
  offlineWrap: { minHeight: 360 },
  loadErrorText: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.error, textAlign: 'center' },
  shownText: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textTertiary },

  // Grid
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.margin,
    gap: spacing.gutter,
  },

  // Product Card (it fills its grid slot, whose width is set where the grid is drawn)
  card: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  cardImageWrap: {
    width: '100%',
    aspectRatio: 4 / 3,
    overflow: 'hidden',
    backgroundColor: colors.placeholder,
    position: 'relative',
  },
  cardImage: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    backgroundColor: colors.placeholder,
  },

  // Wishlist
  wishlistBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceOverlay,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Card Meta
  cardMeta: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
  },
  cardTitle: {
    fontFamily: 'DMSans-Regular',
    fontSize: 15,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  cardSubtitle: {
    fontFamily: 'DMSans-Regular',
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  cardPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 6,
  },
  cardPrice: {
    fontFamily: 'DMSans-Bold',
    fontSize: 18,
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  cardCompare: {
    fontFamily: 'DMSans-Regular',
    fontSize: 12,
    color: colors.textTertiary,
    textDecorationLine: 'line-through',
  },

  // Stock
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stockDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.error,
  },
  stockTextError: {
    fontFamily: 'DMSans-SemiBold',
    fontSize: 11,
    color: colors.error,
    letterSpacing: 0.3,
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 8,
  },
  emptyTitle: {
    fontFamily: 'NotoSerif-Regular',
    fontSize: 20,
    color: colors.textPrimary,
    marginTop: 8,
  },
  emptySubtext: {
    fontFamily: 'DMSans-Regular',
    fontSize: 14,
    color: colors.textSecondary,
  },
});
