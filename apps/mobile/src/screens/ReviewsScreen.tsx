import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTheme, type ColorPalette, spacing, borderRadius } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import {
  getReviews, getReviewSummary, canReview as fetchCanReview, isLoggedIn,
  type Review, type ReviewSummary,
} from '../services/api';
import type { ScreenNavigation } from '../navigation/types';

type RouteParams = { slug: string; productTitle: string };

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Text key={s} style={{ fontSize: size, color: s <= Math.round(value) ? '#F59E0B' : '#D1D5DB' }}>★</Text>
      ))}
    </View>
  );
}

function ReviewCard({ review, colors }: { review: Review; colors: ColorPalette }) {
  const styles = cardStyles(colors);
  const date = new Date(review.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <Stars value={review.rating} size={15} />
        <Text style={styles.meta}>{review.reviewer} · {date}</Text>
      </View>
      {review.verified && <Text style={styles.verified}>✓ Verified Purchase</Text>}
      {!!review.title && <Text style={styles.title}>{review.title}</Text>}
      {!!review.body && <Text style={styles.body}>{review.body}</Text>}
    </View>
  );
}

function SummaryHeader({ summary, colors }: { summary: ReviewSummary; colors: ColorPalette }) {
  const styles = summaryStyles(colors);
  return (
    <View style={styles.section}>
      <View style={styles.topRow}>
        <Text style={styles.average}>{summary.average?.toFixed(1) ?? '—'}</Text>
        <View>
          <Stars value={Math.round(summary.average ?? 0)} size={24} />
          <Text style={styles.count}>{summary.total} review{summary.total !== 1 ? 's' : ''}</Text>
        </View>
      </View>
      <View style={styles.bars}>
        {[5, 4, 3, 2, 1].map((star) => {
          const count = summary.breakdown[star] ?? 0;
          const pct = summary.total > 0 ? count / summary.total : 0;
          return (
            <View key={star} style={styles.barRow}>
              <Text style={styles.barLabel}>{star}★</Text>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { flex: pct }]} />
                <View style={{ flex: 1 - pct }} />
              </View>
              <Text style={styles.barCount}>{count}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default function ReviewsScreen() {
  const { colors } = useTheme();
  const tabOffset = useTabBarOffset();
  const navigation = useNavigation<ScreenNavigation>();
  const route = useRoute<{ key: string; name: string; params: RouteParams }>();
  const { slug, productTitle } = route.params;
  const styles = createStyles(colors);

  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [userCanReview, setUserCanReview] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [sum, page] = await Promise.all([getReviewSummary(slug), getReviews(slug)]);
      setSummary(sum);
      setReviews(page.items);
      setHasMore(page.hasMore);
      setCursor(page.nextCursor);
    } catch {}
    setLoading(false);
    setRefreshing(false);
  }, [slug]);

  // Single focus effect handles both initial load and re-entry from WriteReviewScreen.
  // Using useFocusEffect (not useEffect + addListener) prevents the double API call on mount.
  useFocusEffect(
    useCallback(() => {
      load(reviews.length > 0); // silent refresh if already loaded, full load on first visit
      if (isLoggedIn()) {
        fetchCanReview(slug).then((r) => setUserCanReview(r.canReview)).catch(() => {});
      }
    }, [slug, load]) // eslint-disable-line react-hooks/exhaustive-deps
  );

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await getReviews(slug, cursor);
      setReviews((prev) => [...prev, ...page.items]);
      setHasMore(page.hasMore);
      setCursor(page.nextCursor);
    } finally {
      setLoadingMore(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={reviews}
        keyExtractor={(r) => r.id}
        renderItem={({ item }) => <ReviewCard review={item} colors={colors} />}
        ListHeaderComponent={summary ? <SummaryHeader summary={summary} colors={colors} /> : undefined}
        ListEmptyComponent={
          <Text style={styles.empty}>No reviews yet.</Text>
        }
        ListFooterComponent={
          hasMore ? (
            <TouchableOpacity onPress={loadMore} style={styles.loadMoreBtn} activeOpacity={0.7}>
              <Text style={styles.loadMoreText}>{loadingMore ? 'Loading…' : 'Load more reviews'}</Text>
            </TouchableOpacity>
          ) : <View style={{ height: 24 }} />
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); load(true); }}
            tintColor={colors.primary}
          />
        }
        contentContainerStyle={[styles.list, { paddingBottom: 100 + tabOffset }]}
      />

      {userCanReview && (
        <View style={[styles.footer, { bottom: tabOffset, paddingBottom: 14 }]}>
          <TouchableOpacity
            style={styles.writeBtn}
            activeOpacity={0.85}
            onPress={() => navigation.push('WriteReview', { slug, productTitle })}
          >
            <Text style={styles.writeBtnText}>Write a Review</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  list: { paddingBottom: 100 },
  empty: { textAlign: 'center', color: colors.textTertiary, fontSize: 14, paddingVertical: 32, paddingHorizontal: spacing.md },
  loadMoreBtn: { alignItems: 'center', paddingVertical: 16 },
  loadMoreText: { color: colors.primary, fontSize: 14, fontFamily: 'DMSans-Medium' },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: spacing.md, paddingBottom: 28, paddingTop: 12,
    backgroundColor: colors.background,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  writeBtn: {
    backgroundColor: colors.primary, borderRadius: borderRadius.lg,
    paddingVertical: 14, alignItems: 'center',
  },
  writeBtnText: { color: '#fff', fontSize: 16, fontFamily: 'DMSans-SemiBold' },
});

const summaryStyles = (colors: ColorPalette) => StyleSheet.create({
  section: {
    paddingHorizontal: spacing.md, paddingVertical: spacing.lg,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 16 },
  average: { fontSize: 52, fontFamily: 'DMSerif-Regular', color: colors.textPrimary, lineHeight: 56 },
  count: { color: colors.textTertiary, fontSize: 13, marginTop: 4, fontFamily: 'DMSans-Regular' },
  bars: { gap: 6 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  barLabel: { fontSize: 13, color: colors.textSecondary, width: 22, textAlign: 'right', fontFamily: 'DMSans-Regular' },
  barTrack: { flex: 1, flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.border },
  barFill: { backgroundColor: '#F59E0B', borderRadius: 4 },
  barCount: { fontSize: 13, color: colors.textTertiary, width: 20, textAlign: 'right', fontFamily: 'DMSans-Regular' },
});

const cardStyles = (colors: ColorPalette) => StyleSheet.create({
  card: {
    paddingHorizontal: spacing.md, paddingVertical: spacing.md,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  meta: { color: colors.textTertiary, fontSize: 13, fontFamily: 'DMSans-Regular' },
  verified: { color: '#16A34A', fontSize: 12, fontFamily: 'DMSans-Medium', marginBottom: 6 },
  title: { fontSize: 14, fontFamily: 'DMSans-SemiBold', color: colors.textPrimary, marginBottom: 4, marginTop: 2 },
  body: { fontSize: 14, color: colors.textSecondary, lineHeight: 20, fontFamily: 'DMSans-Regular' },
});
