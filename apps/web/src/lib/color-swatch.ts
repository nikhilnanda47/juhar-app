// The round colour swatches in the Shop's filter sheet: the circle for a colour's name from the catalog.
const SWATCHES: Record<string, string> = {
  red: '#C62F36', black: '#111111', blue: '#1649B5', green: '#2F7D3A', yellow: '#FBD664', maroon: '#8B1E2D',
  purple: '#7A3FA0', pink: '#EE93C4', white: '#FFFFFF', grey: '#A5A5A5', gray: '#A5A5A5', beige: '#E5D5B3',
  orange: '#EE8A2B', brown: '#7B4B2A', cream: '#F6EBD0', ivory: '#F8F2E0', gold: '#C9A24B', mustard: '#D9A520',
  navy: '#1C2A5A', teal: '#1E8C8C', turquoise: '#2DB5B0', magenta: '#C2185B', olive: '#6B7A2A', rust: '#B4521F',
  peach: '#F5B895', lavender: '#B9A4DB', silver: '#C4C4C4', violet: '#6A3FA0', coral: '#F0705C',
  emerald: '#1B8A5A', indigo: '#3F3A8C', sapphire: '#1F3A93', 'sky blue': '#6EB6E8',
  'peacock blue': '#1B4965', 'forest green': '#283618', 'deep maroon': '#6E2334',
};

/** The swatch colour for a colour name ("Maroon", "Dark Green", "Red & Black"), or null when the name is not one we know. */
export function swatchColor(name: string): string | null {
  const key = name.trim().toLowerCase();
  if (SWATCHES[key]) return SWATCHES[key];
  // a name made of several words ("Dark Green", "Red & Black"): the first colour word in it
  const word = key.split(/[^a-z]+/).find((w) => SWATCHES[w]);
  return word ? SWATCHES[word] : null;
}

/** Whether a mark drawn on this swatch should be dark (a light swatch) rather than white. */
export function swatchIsLight(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const luminance = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return luminance > 0.62;
}
