// The bottom tab bar is a floating rounded bar: it sits inset from the screen edges with a gap below it, and a soft pill
// behind the active tab. The gap below keeps at least the old 12px, and grows by whatever the phone draws at the bottom
// (an Android three-button or gesture bar, an iPhone's home bar), so the bar and its labels are never covered by it.
// A phone with no bottom strip (or the browser) gets the minimum gap.
export const TAB_BAR_HEIGHT = 68;
export const TAB_BAR_SIDE_MARGIN = 16;
export const TAB_BAR_RADIUS = 32;
const MIN_MARGIN_BOTTOM = 12;

export function tabBarMetrics(bottomInset: number): {
  height: number;
  marginBottom: number;
  marginHorizontal: number;
  borderRadius: number;
} {
  return {
    height: TAB_BAR_HEIGHT,
    marginBottom: Math.max(MIN_MARGIN_BOTTOM, Math.ceil(bottomInset)),
    marginHorizontal: TAB_BAR_SIDE_MARGIN,
    borderRadius: TAB_BAR_RADIUS,
  };
}

// The tint behind the active tab: the brand colour at low opacity (a 6-digit hex colour plus a 2-digit alpha), a little
// stronger on the dark bar so it still shows.
export function activeTabTint(primary: string, isDark = false): string {
  return /^#[0-9a-fA-F]{6}$/.test(primary) ? `${primary}${isDark ? '40' : '1F'}` : 'transparent';
}
