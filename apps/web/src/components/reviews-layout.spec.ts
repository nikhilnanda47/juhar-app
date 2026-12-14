// Review text is customer-written: long unbroken strings must wrap instead of stretching the page,
// and colours must come from the theme tokens so dark mode stays readable.
import { readFileSync } from 'fs';
import { join } from 'path';

const src = readFileSync(join(__dirname, 'ProductReviews.tsx'), 'utf8');

describe('ProductReviews layout', () => {
  it('wraps long unbroken review titles and bodies', () => {
    expect(src).toMatch(/\[overflow-wrap:anywhere\][^"]*">\{review\.title\}/);
    expect(src).toMatch(/\[overflow-wrap:anywhere\][^"]*">\{review\.body\}/);
  });

  it('uses theme colour tokens, not fixed light-mode greys', () => {
    expect(src).not.toMatch(/\b(text|bg|border)-(gray|amber|green|red)-\d{2,3}\b/);
  });
});
