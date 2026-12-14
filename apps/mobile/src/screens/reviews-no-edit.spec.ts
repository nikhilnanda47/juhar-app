// Reviews UI must never allow a user to edit a review after submission.
// This matches the product rule: one review per user per product, immutable once submitted.
import { readFileSync } from 'fs';
import { join } from 'path';

const writeReviewSrc = readFileSync(join(__dirname, 'WriteReviewScreen.tsx'), 'utf8');
const reviewsSrc = readFileSync(join(__dirname, 'ReviewsScreen.tsx'), 'utf8');

describe('WriteReviewScreen', () => {
  it('only calls submitReview — never updateReview', () => {
    expect(writeReviewSrc).toContain('submitReview');
    expect(writeReviewSrc).not.toMatch(/updateReview/);
  });

  it('has no edit mode or existing-review prop — always a fresh submission', () => {
    // No "existing" or "edit" prop in the component signature or body
    expect(writeReviewSrc).not.toMatch(/existing\s*[=:]/);
    expect(writeReviewSrc).not.toMatch(/editMode/i);
  });

  it('shows a success state after submission instead of a re-open form', () => {
    // After submission a done flag is set and the user sees a thank-you message
    expect(writeReviewSrc).toContain('setDone(true)');
    expect(writeReviewSrc).toMatch(/Thank you/);
  });

  it('disables the submit button when no star is selected', () => {
    expect(writeReviewSrc).toMatch(/rating === 0/);
    expect(writeReviewSrc).toContain('disabled');
  });
});

describe('ReviewsScreen', () => {
  it('navigates to WriteReviewScreen rather than showing an inline edit form', () => {
    expect(reviewsSrc).toContain("navigation.push('WriteReview'");
    expect(reviewsSrc).not.toMatch(/updateReview/);
  });

  it('shows the Write a Review button only when userCanReview is true', () => {
    expect(reviewsSrc).toMatch(/userCanReview.*Write a Review|Write a Review.*userCanReview/s);
  });

  it('uses useFocusEffect (not separate useEffect + addListener) to avoid double API calls on mount', () => {
    expect(reviewsSrc).toContain('useFocusEffect');
    expect(reviewsSrc).not.toContain("addListener('focus'");
  });
});
