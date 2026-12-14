import { tabBarMetrics } from './tabBar';

describe('tabBarMetrics', () => {
  it('keeps the old size where the phone has no bottom strip (the browser, older phones)', () => {
    expect(tabBarMetrics(0)).toEqual({ height: 80, paddingBottom: 12 });
  });
  it('keeps the old size for a small strip', () => {
    expect(tabBarMetrics(8)).toEqual({ height: 80, paddingBottom: 12 });
  });
  it('grows by the strip a phone draws at the bottom, so the labels stay visible', () => {
    expect(tabBarMetrics(24)).toEqual({ height: 92, paddingBottom: 24 }); // gesture bar
    expect(tabBarMetrics(48)).toEqual({ height: 116, paddingBottom: 48 }); // three-button bar
    expect(tabBarMetrics(34)).toEqual({ height: 102, paddingBottom: 34 }); // an iPhone with a home bar
  });
  it('rounds a fractional inset up, never down', () => {
    expect(tabBarMetrics(24.4)).toEqual({ height: 93, paddingBottom: 25 });
  });
});
