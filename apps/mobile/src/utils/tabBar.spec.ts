import { activeTabTint, glassMode, tabBarFootprint, tabBarMetrics, tabBarSideInset } from './tabBar';

describe('tabBarMetrics', () => {
  it('floats the bar 12px above the bottom where the phone has no bottom strip (the browser, older phones)', () => {
    expect(tabBarMetrics(0)).toEqual({ height: 68, marginBottom: 12, marginHorizontal: 16, borderRadius: 32 });
  });
  it('keeps the minimum gap for a small strip', () => {
    expect(tabBarMetrics(8).marginBottom).toBe(12);
  });
  it('lifts the bar above the strip a phone draws at the bottom, so it is never covered', () => {
    expect(tabBarMetrics(24).marginBottom).toBe(24); // gesture bar
    expect(tabBarMetrics(48).marginBottom).toBe(48); // three-button bar
    expect(tabBarMetrics(34).marginBottom).toBe(34); // an iPhone with a home bar
  });
  it('rounds a fractional inset up, never down', () => {
    expect(tabBarMetrics(24.4).marginBottom).toBe(25);
  });
  it('keeps the bar the same height whatever the strip, so the bar looks the same on every phone', () => {
    expect(tabBarMetrics(0).height).toBe(tabBarMetrics(48).height);
  });
});

describe('activeTabTint', () => {
  it('is the brand colour at low opacity', () => {
    expect(activeTabTint('#8B3A4A')).toBe('#8B3A4A1F');
  });
  it('is stronger on the dark bar', () => {
    expect(activeTabTint('#8B3A4A', true)).toBe('#8B3A4A40');
  });
  it('falls back to no tint for a colour it cannot add opacity to', () => {
    expect(activeTabTint('rgb(1,2,3)')).toBe('transparent');
  });
});

describe('tabBarFootprint', () => {
  it('is the bar, the gap under it and a small gap above it, so sticky bars and content clear the floating bar', () => {
    expect(tabBarFootprint(0)).toBe(68 + 12 + 8);
    expect(tabBarFootprint(34)).toBe(68 + 34 + 8); // an iPhone with a home bar
  });
});

describe('glassMode', () => {
  it('blurs on iPhones and in the browser', () => {
    expect(glassMode('ios', false)).toBe('blur');
    expect(glassMode('web', false)).toBe('blur');
  });
  it('uses the solid ivory bar on Android, where a live blur can make scrolling slow', () => {
    expect(glassMode('android', false)).toBe('solid');
  });
  it('uses the solid ivory bar when the person turned on Reduce transparency', () => {
    expect(glassMode('ios', true)).toBe('solid');
    expect(glassMode('web', true)).toBe('solid');
  });
});

describe('tabBarSideInset', () => {
  it('keeps the normal margin on phones of any width', () => {
    expect(tabBarSideInset(320)).toBe(16);
    expect(tabBarSideInset(390)).toBe(16);
    expect(tabBarSideInset(430)).toBe(16);
  });
  it('centres a bar no wider than the maximum on a wide screen', () => {
    expect(768 - 2 * tabBarSideInset(768)).toBe(520);
    expect(1280 - 2 * tabBarSideInset(1280)).toBe(520);
  });
  it('falls back to the normal margin for an unknown width', () => {
    expect(tabBarSideInset(0)).toBe(16);
    expect(tabBarSideInset(NaN)).toBe(16);
  });
});
