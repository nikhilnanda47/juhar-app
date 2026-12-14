'use client';

import { useEffect, useRef, useState } from 'react';
import StarRating from './StarRating';
import {
  getReviews, getReviewSummary, getMyReview, canReview as fetchCanReview,
  submitReview, deleteReview, isLoggedIn, messageOf,
  type Review, type ReviewSummary,
} from '@/lib/api';

// ── Summary bar ──────────────────────────────────────────
function SummaryBar({ summary }: { summary: ReviewSummary }) {
  return (
    <div className="flex gap-6 items-center mb-6">
      <div className="text-center min-w-[72px]">
        <div className="text-4xl font-bold text-accent">{summary.average?.toFixed(1) ?? '—'}</div>
        <StarRating value={Math.round(summary.average ?? 0)} size={16} />
        <div className="text-xs text-text-tertiary mt-1">{summary.total} review{summary.total !== 1 ? 's' : ''}</div>
      </div>
      <div className="flex-1 space-y-1">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = summary.breakdown[star] ?? 0;
          const pct = summary.total > 0 ? Math.round((count / summary.total) * 100) : 0;
          return (
            <div key={star} className="flex items-center gap-2 text-xs text-text-secondary">
              <span className="w-4 text-right">{star}</span>
              <span className="text-accent">★</span>
              <div className="flex-1 bg-surface-container-high rounded-full h-2 overflow-hidden">
                <div className="bg-accent h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
              </div>
              <span className="w-6 text-right">{count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Review form (submit only — editing is not permitted after submission) ──
function ReviewForm({ slug, onSaved }: {
  slug: string;
  onSaved: (r: Review) => void;
}) {
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) { setError('Please select a star rating.'); return; }
    setSubmitting(true);
    setError('');
    try {
      const saved = await submitReview(slug, { rating, title: title.trim() || undefined, body: body.trim() || undefined });
      onSaved(saved);
    } catch (err) {
      setError(messageOf(err, 'Could not submit your review. Please try again.'));
    }
    setSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="border border-border rounded-xl p-4 mb-6 bg-surface-container-low">
      <h3 className="font-semibold mb-3 text-text-primary">Write a review</h3>
      <div className="mb-3">
        <span className="text-sm text-text-secondary mr-2">Your rating</span>
        <StarRating value={rating} interactive onChange={(v) => { setRating(v); setError(''); }} size={28} />
      </div>
      <input
        type="text"
        placeholder="Summary (optional)"
        value={title}
        maxLength={100}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full border border-border bg-surface text-text-primary rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:ring-2 focus:ring-accent"
      />
      <textarea
        placeholder="Tell others about this product…"
        value={body}
        maxLength={2000}
        rows={4}
        onChange={(e) => setBody(e.target.value)}
        className="w-full border border-border bg-surface text-text-primary rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-accent resize-none"
      />
      {error && <p className="text-error text-sm mb-2">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="bg-accent hover:bg-accent-dark text-white text-sm font-semibold px-5 py-2 rounded-lg disabled:opacity-60"
      >
        {submitting ? 'Submitting…' : 'Submit review'}
      </button>
    </form>
  );
}

// ── Single review card ────────────────────────────────────
function ReviewCard({ review, isOwn, onDelete }: { review: Review; isOwn: boolean; onDelete?: () => void | Promise<void> }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!onDelete) return;
    setDeleting(true);
    Promise.resolve(onDelete()).finally(() => setDeleting(false));
  };

  return (
    <div className="border-b border-border pb-4 mb-4 min-w-0 last:border-0 last:mb-0">
      <div className="flex items-center gap-2 mb-1">
        <StarRating value={review.rating} size={14} />
        {review.verified && (
          <span className="text-xs text-success font-medium bg-success/10 px-1.5 py-0.5 rounded">Verified purchase</span>
        )}
        {isOwn && (
          <span className="text-xs text-accent font-medium bg-accent/10 px-1.5 py-0.5 rounded">Your review</span>
        )}
      </div>
      {review.title && <p className="font-semibold text-sm text-text-primary mb-1 break-words [overflow-wrap:anywhere]">{review.title}</p>}
      {review.body && <p className="text-sm text-text-secondary leading-relaxed mb-2 break-words [overflow-wrap:anywhere]">{review.body}</p>}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-tertiary">
        <span>{review.reviewer}</span>
        <span>·</span>
        <span>{new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        {isOwn && onDelete && (
          <>
            <span>·</span>
            <button onClick={handleDelete} disabled={deleting} className="text-error hover:underline">
              {deleting ? 'Deleting…' : 'Delete'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────
export default function ProductReviews({ slug }: { slug: string }) {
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

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;

    getReviewSummary(slug).then(setSummary).catch(() => {});
    getReviews(slug).then((page) => {
      setReviews(page.items);
      setHasMore(page.hasMore);
      setCursor(page.nextCursor);
    }).catch(() => {});

    if (loggedIn) {
      getMyReview(slug).then((r) => setMyReview(r.review)).catch(() => {});
      fetchCanReview(slug).then((r) => setCanSubmit(r.canReview)).catch(() => {});
    }
  }, [slug, loggedIn]);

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
    // refresh summary and list
    getReviewSummary(slug).then(setSummary).catch(() => {});
    getReviews(slug).then((page) => {
      setReviews(page.items);
      setHasMore(page.hasMore);
      setCursor(page.nextCursor);
    }).catch(() => {});
  };

  const handleDelete = async () => {
    try {
      await deleteReview(slug);
      setMyReview(null);
      setCanSubmit(true);
      getReviewSummary(slug).then(setSummary).catch(() => {});
      getReviews(slug).then((page) => {
        setReviews(page.items);
        setHasMore(page.hasMore);
        setCursor(page.nextCursor);
      }).catch(() => {});
    } catch {}
  };

  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold mb-4 text-text-primary">Reviews & Ratings</h2>

      {summary && summary.total > 0 && <SummaryBar summary={summary} />}

      {/* CTA for logged-in customers who can review */}
      {loggedIn && canSubmit && !showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="mb-5 text-sm font-semibold text-accent border border-accent rounded-lg px-4 py-2 hover:bg-accent/10"
        >
          + Write a review
        </button>
      )}

      {/* Review form — only for first-time submission; editing is not allowed */}
      {loggedIn && showForm && !myReview && (
        <ReviewForm slug={slug} onSaved={handleSaved} />
      )}

      {/* Own review in the list */}
      {myReview && (
        <ReviewCard review={myReview} isOwn onDelete={handleDelete} />
      )}

      {/* Other reviews */}
      {reviews.filter((r) => r.id !== myReview?.id).map((r) => (
        <ReviewCard key={r.id} review={r} isOwn={false} />
      ))}

      {reviews.length === 0 && !myReview && (
        <p className="text-text-tertiary text-sm py-4">
          {loggedIn
            ? 'No reviews yet. Buy this saree and be the first to review it!'
            : 'No reviews yet.'}
        </p>
      )}

      {hasMore && (
        <button
          onClick={loadMore}
          disabled={loadingMore}
          className="text-sm text-accent hover:underline disabled:opacity-60 mt-2"
        >
          {loadingMore ? 'Loading…' : 'Load more reviews'}
        </button>
      )}
    </section>
  );
}
