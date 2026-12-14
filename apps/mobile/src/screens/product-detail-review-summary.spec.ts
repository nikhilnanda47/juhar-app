// The rating summary on the saree page must be re-read when the screen regains focus,
// otherwise a review just written on the Reviews screens does not show until the saree is reopened.
import { readFileSync } from 'fs';
import { join } from 'path';

const src = readFileSync(join(__dirname, 'ProductDetailScreen.tsx'), 'utf8');

describe('ProductDetailScreen review summary', () => {
  it('fetches the summary inside a focus effect', () => {
    const focusBlocks = src.split('useFocusEffect(').slice(1);
    expect(focusBlocks.some((b) => b.slice(0, 400).includes('getReviewSummary(slug)'))).toBe(true);
  });

  it('does not fetch the summary only once in the product loader', () => {
    const loader = src.slice(src.indexOf('const loadProduct = async'), src.indexOf('const reloadProduct'));
    expect(loader).not.toContain('getReviewSummary');
  });
});
