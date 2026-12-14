// The bottom tab bar's size. The bar used a fixed height (80) and bottom padding (12), which ignores the strip the phone
// itself draws at the bottom (an Android three-button or gesture bar, an iPhone's home bar). On a phone where that strip
// overlaps the app, it covered the lower part of the bar and hid the labels. The bar now keeps at least the old padding
// and grows by whatever the phone needs, so a phone with no bottom strip (or the browser) gets exactly the old size.
const CONTENT_HEIGHT = 68; // top padding, icon and label
const MIN_PADDING_BOTTOM = 12;

export function tabBarMetrics(bottomInset: number): { height: number; paddingBottom: number } {
  const paddingBottom = Math.max(MIN_PADDING_BOTTOM, Math.ceil(bottomInset));
  return { height: CONTENT_HEIGHT + paddingBottom, paddingBottom };
}
