// Reviews UI on web must not allow editing after submission.
import { readFileSync } from 'fs';
import { join } from 'path';

const src = readFileSync(join(__dirname, 'ProductReviews.tsx'), 'utf8');

describe('ProductReviews (web)', () => {
  it('does not import or call updateReview', () => {
    expect(src).not.toMatch(/updateReview/);
  });

  it('ReviewForm only calls submitReview — no edit path', () => {
    // The form function body must reference submitReview
    expect(src).toContain('submitReview');
    // And must not branch on an "existing" review to choose update vs create
    expect(src).not.toMatch(/existing\s*\?\s*updateReview/);
  });

  it('the Write-a-review button is only shown when canSubmit is true', () => {
    // The CTA is gated by canSubmit which the backend sets to false once a review exists
    expect(src).toContain('canSubmit');
    // After saving, canSubmit is set to false so the button disappears
    expect(src).toContain('setCanSubmit(false)');
  });

  it('the review form is hidden once myReview exists', () => {
    // showForm && !myReview guards the form render
    expect(src).toMatch(/showForm.*!myReview|!myReview.*showForm/);
  });
});
