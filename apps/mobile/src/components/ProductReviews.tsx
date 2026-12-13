import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ActivityIndicator, StyleSheet,
} from 'react-native';
import { useTheme, type ColorPalette, spacing, borderRadius } from '../theme';
import {
  getReviewSummary, getReviews, getMyReview, canReview as fetchCanReview,
  submitReview, updateReview, deleteReview, isLoggedIn, messageOf,
  type Review, type ReviewSummary,
} from '../services/api';

// ── Star row ─────────────────────────────────────────────
function Stars({ value, size = 14, interactive = false, onChange }: {
  value: number; size?: number; interactive?: boolean; onChange?: (v: number) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <TouchableOpacity
          key={star}
          disabled={!interactive}
          onPress={() => onChange?.(star)}
          activeOpacity={interactive ? 0.6 : 1}
        >
          <Text style={{ fontSize: size, color: star <= value ? '#f59e0b' : '#d1d5db' }}>★</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

// ── Summary bar ───────────────────────────────────────────
function SummaryBar({ summary, colors }: { summary: ReviewSummary; colors: ColorPalette }) {
  const s = createStyles(colors);
  return (
    <View style={s.summaryRow}>
      <View style={s.summaryLeft}>
        <Text style={s.avgNum}>{summary.average?.toFixed(1) ?? '—'}</Text>
        <Stars value={Math.round(summary.average ?? 0)} size={16} />
        <Text style={s.totalText}>{summary.total} review{summary.total !== 1 ? 's' : ''}</Text>
      </View>
      <View style={s.summaryBars}>
        {[5, 4, 3, 2, 1].map((star) => {
          const count = summary.breakdown[star] ?? 0;
          const pct = summary.total > 0 ? count / summary.total : 0;
          return (
            <View key={star} style={s.barRow}>
              <Text style={s.barLabel}>{star}★</Text>
              <View style={s.barTrack}>
                <View style={[s.barFill, { width: `${Math.round(pct * 100)}%` as unknown as number }]} />
              </View>
              <Text style={s.barCount}>{count}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ── Review form ───────────────────────────────────────────
function ReviewForm({ slug, existing, colors, onSaved }: {
  slug: string; existing: Review | null; colors: ColorPalette; onSaved: (r: Review) => void;
}) {
  const s = createStyles(colors);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (rating === 0) { setError('Please select a star rating.'); return; }
    setSubmitting(true);
    setError('');
    try {
      const fn = existing ? updateReview : submitReview;
      const saved = await fn(slug, { rating, title: title.trim() || undefined, body: body.trim() || undefined });
      onSaved(saved);
    } catch (err) {
      setError(messageOf(err, 'Could not save your review. Please try again.'));
    }
    setSubmitting(false);
  };

  return (
    <View style={s.formCard}>
      <Text style={s.formTitle}>{existing ? 'Edit your review' : 'Write a review'}</Text>
      <View style={{ marginBottom: 12 }}>
        <Text style={s.formLabel}>Your rating</Text>
        <Stars value={rating} size={28} interactive onChange={setRating} />
      </View>
      <TextInput
        style={s.input}
        placeholder="Summary (optional)"
        placeholderTextColor={colors.textTertiary}
        value={title}
        maxLength={100}
        onChangeText={setTitle}
      />
      <TextInput
        style={[s.input, { height: 90, textAlignVertical: 'top' }]}
        placeholder="Tell others about this product…"
        placeholderTextColor={colors.textTertiary}
        value={body}
        maxLength={2000}
        multiline
        onChangeText={setBody}
      />
      {!!error && <Text style={s.formError}>{error}</Text>}
      <TouchableOpacity style={s.submitBtn} onPress={handleSubmit} disabled={submitting} activeOpacity={0.8}>
        <Text style={s.submitBtnText}>{submitting ? 'Saving…' : existing ? 'Update review' : 'Submit review'}</Text>
      </TouchableOpacity>
    </View>
  );
}

// ── Single review card ────────────────────────────────────
function ReviewCard({ review, isOwn, colors, onDelete }: {
  review: Review; isOwn: boolean; colors: ColorPalette; onDelete?: () => void;
}) {
  const s = createStyles(colors);
  return (
    <View style={s.reviewCard}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        <Stars value={review.rating} size={13} />
        {review.verified && <Text style={s.verifiedBadge}>✓ Verified</Text>}
        {isOwn && <Text style={s.ownBadge}>Your review</Text>}
      </View>
      {!!review.title && <Text style={s.reviewTitle}>{review.title}</Text>}
      {!!review.body && <Text style={s.reviewBody}>{review.body}</Text>}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
        <Text style={s.reviewMeta}>{review.reviewer}</Text>
        <Text style={s.reviewMeta}>·</Text>
        <Text style={s.reviewMeta}>
          {new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </Text>
        {isOwn && onDelete && (
          <>
            <Text style={s.reviewMeta}>·</Text>
            <TouchableOpacity onPress={onDelete}><Text style={s.deleteLink}>Delete</Text></TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );
}

// ── Main export ───────────────────────────────────────────
export default function ProductReviews({ slug }: { slug: string }) {
  const { colors } = useTheme();
  const s = createStyles(colors);
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [myReview, setMyReview] = useState<Review | null>(null);
  const [canSubmit, setCanSubmit] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const loggedIn = isLoggedIn();
  const loaded = useRef(false);

  const refreshAll = () => {
    getReviewSummary(slug).then(setSummary).catch(() => {});
    getReviews(slug).then((page) => {
      setReviews(page.items);
      setHasMore(page.hasMore);
      setCursor(page.nextCursor);
    }).catch(() => {});
  };

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    refreshAll();
    if (loggedIn) {
      getMyReview(slug).then((r) => setMyReview(r.review)).catch(() => {});
      fetchCanReview(slug).then((r) => setCanSubmit(r.canReview)).catch(() => {});
    }
  }, [slug]);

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

  const handleSaved = (saved: Review) => {
    setMyReview(saved);
    setCanSubmit(false);
    setShowForm(false);
    refreshAll();
  };

  const handleDelete = async () => {
    try {
      await deleteReview(slug);
      setMyReview(null);
      setCanSubmit(true);
      refreshAll();
    } catch {}
  };

  return (
    <View style={s.section}>
      <Text style={s.heading}>Reviews & Ratings</Text>

      {summary && summary.total > 0 && <SummaryBar summary={summary} colors={colors} />}

      {loggedIn && canSubmit && !showForm && (
        <TouchableOpacity style={s.writeBtn} onPress={() => setShowForm(true)} activeOpacity={0.8}>
          <Text style={s.writeBtnText}>+ Write a review</Text>
        </TouchableOpacity>
      )}

      {loggedIn && (showForm || myReview) && (
        <ReviewForm slug={slug} existing={myReview} colors={colors} onSaved={handleSaved} />
      )}

      {myReview && (
        <ReviewCard review={myReview} isOwn colors={colors} onDelete={handleDelete} />
      )}

      {reviews.filter((r) => r.id !== myReview?.id).map((r) => (
        <ReviewCard key={r.id} review={r} isOwn={false} colors={colors} />
      ))}

      {reviews.length === 0 && !myReview && (
        <Text style={s.emptyText}>
          {loggedIn ? 'No reviews yet. Buy this saree and be the first to review it!' : 'No reviews yet.'}
        </Text>
      )}

      {hasMore && (
        <TouchableOpacity onPress={loadMore} disabled={loadingMore} activeOpacity={0.7} style={{ marginTop: 8 }}>
          <Text style={s.loadMore}>{loadingMore ? 'Loading…' : 'Load more reviews'}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function createStyles(colors: ColorPalette) {
  return StyleSheet.create({
    section: { marginTop: 32, paddingBottom: 24 },
    heading: { fontFamily: 'DMSans-Bold', fontSize: 18, color: colors.textPrimary, marginBottom: 16 },

    summaryRow: { flexDirection: 'row', gap: 16, marginBottom: 20 },
    summaryLeft: { alignItems: 'center', minWidth: 72 },
    avgNum: { fontFamily: 'DMSans-Bold', fontSize: 36, color: '#f59e0b' },
    totalText: { fontFamily: 'DMSans-Regular', fontSize: 11, color: colors.textSecondary, marginTop: 2 },
    summaryBars: { flex: 1, justifyContent: 'center', gap: 4 },
    barRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    barLabel: { fontFamily: 'DMSans-Regular', fontSize: 11, color: colors.textSecondary, width: 24 },
    barTrack: { flex: 1, height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: 'hidden' },
    barFill: { height: 6, backgroundColor: '#f59e0b', borderRadius: 3 },
    barCount: { fontFamily: 'DMSans-Regular', fontSize: 11, color: colors.textSecondary, width: 20, textAlign: 'right' },

    formCard: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: spacing.md, marginBottom: 16, borderWidth: 1, borderColor: colors.border },
    formTitle: { fontFamily: 'DMSans-SemiBold', fontSize: 15, color: colors.textPrimary, marginBottom: 12 },
    formLabel: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textSecondary, marginBottom: 6 },
    input: {
      borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md,
      paddingHorizontal: 12, paddingVertical: 8, fontSize: 14,
      fontFamily: 'DMSans-Regular', color: colors.textPrimary,
      backgroundColor: colors.surface, marginBottom: 10,
    },
    formError: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.error, marginBottom: 8 },
    submitBtn: { backgroundColor: '#f59e0b', borderRadius: borderRadius.md, paddingVertical: 10, alignItems: 'center' },
    submitBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: '#fff' },

    reviewCard: {
      borderBottomWidth: 1, borderBottomColor: colors.border,
      paddingVertical: 14, marginBottom: 2,
    },
    reviewTitle: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.textPrimary, marginBottom: 2 },
    reviewBody: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textSecondary, lineHeight: 20 },
    reviewMeta: { fontFamily: 'DMSans-Regular', fontSize: 11, color: colors.textTertiary },
    verifiedBadge: { fontFamily: 'DMSans-SemiBold', fontSize: 10, color: '#16a34a', backgroundColor: '#dcfce7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
    ownBadge: { fontFamily: 'DMSans-SemiBold', fontSize: 10, color: '#d97706', backgroundColor: '#fef3c7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
    deleteLink: { fontFamily: 'DMSans-SemiBold', fontSize: 11, color: colors.error },

    writeBtn: { borderWidth: 1, borderColor: '#f59e0b', borderRadius: borderRadius.md, paddingVertical: 8, paddingHorizontal: 14, alignSelf: 'flex-start', marginBottom: 16 },
    writeBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 13, color: '#d97706' },
    emptyText: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textTertiary, paddingVertical: 12 },
    loadMore: { fontFamily: 'DMSans-SemiBold', fontSize: 13, color: '#d97706' },
  });
}
