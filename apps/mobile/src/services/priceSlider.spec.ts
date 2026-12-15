import { filterToSlider, priceLabel, priceSliderRange, sliderToFilter, snapPrice } from './priceSlider';

describe('priceSliderRange', () => {
  it('rounds the catalog range out to a step', () => {
    expect(priceSliderRange(120_000, 1_050_000)).toEqual({ lo: 1200, hi: 10_500, step: 100 });
    expect(priceSliderRange(100_000, 2_000_000)).toEqual({ lo: 1000, hi: 20_000, step: 500 });
  });
  it('uses a finer step for a narrow range', () => {
    expect(priceSliderRange(100_000, 150_000)).toEqual({ lo: 1000, hi: 1500, step: 50 });
  });
  it('is null when there is nothing to choose between', () => {
    expect(priceSliderRange(null, null)).toBeNull();
    expect(priceSliderRange(500_000, 500_000)).toBeNull();
    expect(priceSliderRange(900_000, 100_000)).toBeNull();
  });
});

describe('snapPrice', () => {
  const range = { lo: 1000, hi: 10_000, step: 100 };
  it('rounds to the step and stays inside the range', () => {
    expect(snapPrice(2_349, range)).toBe(2300);
    expect(snapPrice(50, range)).toBe(1000);
    expect(snapPrice(99_999, range)).toBe(10_000);
  });
});

describe('filterToSlider / sliderToFilter', () => {
  const range = { lo: 1000, hi: 10_000, step: 100 };
  it('puts a thumb at its end when there is no limit', () => {
    expect(filterToSlider({ minRupees: '', maxRupees: '' }, range)).toEqual({ low: 1000, high: 10_000 });
  });
  it('reads typed limits, clamped', () => {
    expect(filterToSlider({ minRupees: '2,500', maxRupees: '5000' }, range)).toEqual({ low: 2500, high: 5000 });
    expect(filterToSlider({ minRupees: '50', maxRupees: '99999' }, range)).toEqual({ low: 1000, high: 10_000 });
  });
  it('keeps a step between thumbs that cross', () => {
    expect(filterToSlider({ minRupees: '5000', maxRupees: '3000' }, range)).toEqual({ low: 5000, high: 5100 });
  });
  it('sends no limit for a thumb at the end of the slider', () => {
    expect(sliderToFilter(1000, 10_000, range)).toEqual({ minRupees: '', maxRupees: '' });
    expect(sliderToFilter(2500, 6000, range)).toEqual({ minRupees: '2500', maxRupees: '6000' });
    expect(sliderToFilter(1000, 6000, range)).toEqual({ minRupees: '', maxRupees: '6000' });
  });
});

describe('priceLabel', () => {
  const range = { lo: 1000, hi: 10_000, step: 100 };
  it('writes rupees with Indian grouping and a + at the top end', () => {
    expect(priceLabel(1000, range, false)).toBe('₹1,000');
    expect(priceLabel(10_000, range, true)).toBe('₹10,000+');
    expect(priceLabel(10_000, range, false)).toBe('₹10,000');
    expect(priceLabel(1_00_000, { ...range, hi: 1_00_000 }, true)).toBe('₹1,00,000+');
  });
});
