// Small pieces of text on the saree page.

/** "Cotton | Pasapalli" under the saree's name: the fabric and the weave, whichever the saree has. */
export function fabricWeaveLine(fabric: string | null | undefined, weave: string | null | undefined): string {
  return [fabric, weave].map((v) => (v ?? '').trim()).filter(Boolean).join('  |  ');
}

/** The whole-number percentage off, or null when the saree is not marked down. */
export function discountPercent(pricePaise: number, compareAtPaise: number | null | undefined): number | null {
  if (!compareAtPaise || compareAtPaise <= pricePaise) return null;
  const percent = Math.round((1 - pricePaise / compareAtPaise) * 100);
  return percent > 0 ? percent : null;
}
