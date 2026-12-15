import { discountPercent, fabricWeaveLine } from './productDisplay';

describe('fabricWeaveLine', () => {
  it('joins the fabric and the weave', () => {
    expect(fabricWeaveLine('Cotton', 'Pasapalli')).toBe('Cotton  |  Pasapalli');
  });
  it('shows whichever there is, and nothing when there is neither', () => {
    expect(fabricWeaveLine('Cotton', null)).toBe('Cotton');
    expect(fabricWeaveLine(undefined, ' Bomkai ')).toBe('Bomkai');
    expect(fabricWeaveLine(null, '')).toBe('');
  });
});

describe('discountPercent', () => {
  it('rounds the percentage off', () => {
    expect(discountPercent(280000, 320000)).toBe(13);
    expect(discountPercent(50000, 100000)).toBe(50);
  });
  it('is null when there is no markdown', () => {
    expect(discountPercent(100000, null)).toBeNull();
    expect(discountPercent(100000, 100000)).toBeNull();
    expect(discountPercent(100000, 90000)).toBeNull();
    expect(discountPercent(99999, 100000)).toBeNull(); // rounds to 0
  });
});
