// The price slider in the Shop's filter sheet: its range comes from the catalog, and it turns back into the same
// "lowest / highest rupees" filter the rest of the Shop already uses (so the API request is unchanged).
import type { ShopFilters } from './shopList';
import { parseRupees } from './shopList';

export interface PriceRange { lo: number; hi: number; step: number }

/** The slider's ends and step, in rupees, from the catalog's cheapest and dearest price (in paise); null when there is no range to choose from. */
export function priceSliderRange(minPaise: number | null | undefined, maxPaise: number | null | undefined): PriceRange | null {
  if (minPaise == null || maxPaise == null || !(minPaise >= 0) || !(maxPaise > minPaise)) return null;
  const minR = minPaise / 100;
  const maxR = maxPaise / 100;
  const span = maxR - minR;
  const step = span > 10_000 ? 500 : span > 2_000 ? 100 : 50;
  const lo = Math.floor(minR / step) * step;
  let hi = Math.ceil(maxR / step) * step;
  if (hi <= lo) hi = lo + step;
  return { lo, hi, step };
}

/** A value rounded to the step and kept inside the range. */
export function snapPrice(value: number, range: PriceRange): number {
  const snapped = Math.round(value / range.step) * range.step;
  return Math.min(range.hi, Math.max(range.lo, snapped));
}

/** The two slider positions for the filters in the draft: no limit typed means the end of the slider. */
export function filterToSlider(f: Pick<ShopFilters, 'minRupees' | 'maxRupees'>, range: PriceRange): { low: number; high: number } {
  const min = parseRupees(f.minRupees);
  const max = parseRupees(f.maxRupees);
  let low = min === null ? range.lo : snapPrice(min, range);
  let high = max === null ? range.hi : snapPrice(max, range);
  if (high - low < range.step) { // limits that cross or touch (typed elsewhere): keep one step between the thumbs
    if (low + range.step <= range.hi) high = low + range.step; else low = high - range.step;
  }
  return { low, high };
}

/** The filter for two slider positions: a thumb at its end of the slider means "no limit" on that side. */
export function sliderToFilter(low: number, high: number, range: PriceRange): Pick<ShopFilters, 'minRupees' | 'maxRupees'> {
  return {
    minRupees: low <= range.lo ? '' : String(low),
    maxRupees: high >= range.hi ? '' : String(high),
  };
}

/** The text under a thumb: "₹1,000", and "₹10,000+" for the top end (it means "or more"). */
export function priceLabel(value: number, range: PriceRange, isHigh: boolean): string {
  return '₹' + value.toLocaleString('en-IN') + (isHigh && value >= range.hi ? '+' : '');
}
