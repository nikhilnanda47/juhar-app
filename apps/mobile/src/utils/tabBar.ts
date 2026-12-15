// The bottom tab bar is a floating rounded bar: it sits inset from the screen edges with a gap below it, and a soft pill
// behind the active tab. The gap below keeps at least the old 12px, and grows by whatever the phone draws at the bottom
// (an Android three-button or gesture bar, an iPhone's home bar), so the bar and its labels are never covered by it.
// A phone with no bottom strip (or the browser) gets the minimum gap.
export const TAB_BAR_HEIGHT = 68;
export const TAB_BAR_SIDE_MARGIN = 16;
export const TAB_BAR_RADIUS = 32;
const MIN_MARGIN_BOTTOM = 12;
// On a wide screen (a tablet, a browser window) the bar stops growing here and stays centred, instead of stretching across.
export const TAB_BAR_MAX_WIDTH = 520;

// The gap between each side of the screen and the bar: the normal margin on a phone, more on a wide screen so the bar is
// never wider than TAB_BAR_MAX_WIDTH. The bar always spans the screen minus this gap on both sides, so it fits any width.
export function tabBarSideInset(windowWidth: number): number {
  if (!(windowWidth > 0)) return TAB_BAR_SIDE_MARGIN;
  return Math.max(TAB_BAR_SIDE_MARGIN, (windowWidth - TAB_BAR_MAX_WIDTH) / 2);
}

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

// The gap between the top of the floating bar and anything that sits above it (a sticky bar, a toast).
const GAP_ABOVE_BAR = 8;

// How much of the screen's bottom the floating bar covers, gap included. The bar floats over the screens (so what they
// scroll shows through the glass), so every screen adds this much space under its last item, and sticky bars sit this
// far up from the bottom.
export function tabBarFootprint(bottomInset: number): number {
  const m = tabBarMetrics(bottomInset);
  return m.height + m.marginBottom + GAP_ABOVE_BAR;
}

// The glass look needs the phone to blur what is behind the bar on every frame while the screen scrolls. That is smooth on
// iPhones and in browsers, but slow on many Android phones (and a blurred bar is hard to read for people who turned on
// "Reduce transparency"). Those get a solid ivory bar instead, which looks the same shape and costs nothing.
export function glassMode(os: string, reduceTransparency: boolean): 'blur' | 'solid' {
  if (reduceTransparency) return 'solid';
  return os === 'ios' || os === 'web' ? 'blur' : 'solid';
}

// Solid ivory fallback, and the warm tint laid over the blur.
export const IVORY_LIGHT = '#FBF8EF';
export const GLASS_TINT_LIGHT = 'rgba(251,248,239,0.62)';
export const GLASS_TINT_DARK = 'rgba(30,30,30,0.5)';
