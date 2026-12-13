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
        <div className="text-4xl font-bold text-amber-500">{summary.average?.toFixed(1) ?? '—'}</div>
        <StarRating value={Math.round(summary.average ?? 0)} size={16} />
        <div className="text-xs text-gray-500 mt-1">{summary.total} review{summary.total !== 1 ? 's' : ''}</div>
      </div>
      <div className="flex-1 space-y-1">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = summary.breakdown[star] ?? 0;
          const pct = summary.total > 0 ? Math.round((count / summary.total) * 100) : 0;
          return (
            <div key={star} className="flex items-center gap-2 text-xs text-gray-600">
              <span className="w-4 text-right">{star}</span>
              <span style={{ color: '#f59e0b' }}>★</span>
              <div className="flex-1 bg-gray-200 rounded-full h-2 overflow-hidden">
                <div className="bg-amber-400 h-2 rounded-full transition-all" style={{ width: `${pct}%` }} />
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
    <form onSubmit={handleSubmit} className="border border-gray-200 rounded-xl p-4 mb-6 bg-gray-50">
      <h3 className="font-semibold mb-3 text-gray-800">Write a review</h3>
      <div className="mb-3">
        <span className="text-sm text-gray-600 mr-2">Your rating</span>
        <StarRating value={rating} interactive onChange={setRating} size={28} />
      </div>
      <input
        type="text"
        placeholder="Summary (optional)"
        value={title}
        maxLength={100}
        onChange={(e) => setTitle(e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:ring-2 focus:ring-amber-400"
      />
      <textarea
        placeholder="Tell others about this product…"
        value={body}
        maxLength={2000}
        rows={4}
        onChange={(e) => setBody(e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
      />
      {error && <p className="text-red-600 text-sm mb-2">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold px-5 py-2 rounded-lg disabled:opacity-60"
      >
        {submitting ? 'Submitting…' : 'Submit review'}
      </button>
    </form>
  );
}

// ── Single review card ────────────────────────────────────
function ReviewCard({ review, isOwn, onDelete }: { review: Review; isOwn: boolean; onDelete?: () => void }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (!onDelete) return;
    setDeleting(true);
    onDelete();
  };

  return (
    <div className="border-b border-gray-100 pb-4 mb-4 last:border-0 last:mb-0">
      <div className="flex items-center gap-2 mb-1">
        <StarRating value={review.rating} size={14} />
        {review.verified && (
          <span className="text-xs text-green-600 font-medium bg-green-50 px-1.5 py-0.5 rounded">Verified purchase</span>
        )}
        {isOwn && (
          <span className="text-xs text-amber-600 font-medium bg-amber-50 px-1.5 py-0.5 rounded">Your review</span>
        )}
      </div>
      {review.title && <p className="font-semibold text-sm text-gray-800 mb-1">{review.title}</p>}
      {review.body && <p className="text-sm text-gray-600 leading-relaxed mb-2">{review.body}</p>}
      <div className="flex items-center gap-3 text-xs text-gray-400">
        <span>{review.reviewer}</span>
        <span>·</span>
        <span>{new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
        {isOwn && onDelete && (
          <>
            <span>·</span>
            <button onClick={handleDelete} disabled={deleting} className="text-red-500 hover:underline">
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
      <h2 className="text-xl font-bold mb-4 text-gray-900">Reviews & Ratings</h2>

      {summary && summary.total > 0 && <SummaryBar summary={summary} />}

      {/* CTA for logged-in customers who can review */}
      {loggedIn && canSubmit && !showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="mb-5 text-sm font-semibold text-amber-600 border border-amber-400 rounded-lg px-4 py-2 hover:bg-amber-50"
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
        <p className="text-gray-400 text-sm py-4">
          {loggedIn
            ? 'No reviews yet. Buy this saree and be the first to review it!'
            : 'No reviews yet.'}
        </p>
      )}

      {hasMore && (
        <button
          onClick={loadMore}
          disabled={loadingMore}
          className="text-sm text-amber-600 hover:underline disabled:opacity-60 mt-2"
        >
          {loadingMore ? 'Loading…' : 'Load more reviews'}
        </button>
      )}
    </section>
  );
}
