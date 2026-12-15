import { addBusinessDays, formatDeliveryRange } from './delivery-dates';

const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);

describe('addBusinessDays', () => {
  it('counts Monday to Friday only', () => {
    expect(addBusinessDays(d(2026, 12, 14), 5)).toEqual(d(2026, 12, 21)); // Monday + 5 = next Monday
    expect(addBusinessDays(d(2026, 12, 18), 1)).toEqual(d(2026, 12, 21)); // Friday + 1 skips the weekend
  });
  it('starting on a weekend, the first business day is Monday', () => {
    expect(addBusinessDays(d(2026, 12, 19), 1)).toEqual(d(2026, 12, 21)); // Saturday
    expect(addBusinessDays(d(2026, 12, 20), 1)).toEqual(d(2026, 12, 21)); // Sunday
  });
  it('0 days is the same day', () => {
    expect(addBusinessDays(d(2026, 12, 15), 0)).toEqual(d(2026, 12, 15));
  });
});

describe('formatDeliveryRange', () => {
  it('writes a range inside one month', () => {
    expect(formatDeliveryRange(d(2026, 12, 15), 5, 7)).toBe('22 – 24 Dec');
  });
  it('names both months when the range crosses one', () => {
    expect(formatDeliveryRange(d(2026, 12, 23), 5, 7)).toBe('30 Dec – 1 Jan');
  });
  it('writes one date when both ends fall on the same day', () => {
    expect(formatDeliveryRange(d(2026, 12, 15), 3, 3)).toBe('18 Dec');
  });
  it('never ends before it starts', () => {
    expect(formatDeliveryRange(d(2026, 12, 15), 5, 2)).toBe('22 Dec');
  });
});
