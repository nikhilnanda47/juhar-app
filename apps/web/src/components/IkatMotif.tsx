// A small ikat-style motif drawn as a grid of little squares (like the diamonds woven into a Sambalpuri saree),
// the same four designs as the app. `variant` picks the design; colours default to the brand burgundy and bronze.
const N = 9;
const C = 4;
type Cell = 'p' | 'a' | null;

function cellFor(variant: number, r: number, c: number): Cell {
  const dr = Math.abs(r - C);
  const dc = Math.abs(c - C);
  switch (((variant % 4) + 4) % 4) {
    case 0:
      if (dr + dc === 4) return 'p';
      if (dr + dc === 2) return 'a';
      return dr + dc === 0 ? 'p' : null;
    case 1:
      if (dr === 0 || dc === 0) return 'p';
      return dr === dc && dr <= 3 ? 'a' : null;
    case 2:
      if (dc <= dr) return dc === dr && dr !== 0 ? 'p' : 'a';
      return null;
    default:
      if (dr + dc > 4) return null;
      return dr + dc === 4 || dr + dc === 3 ? 'p' : 'a';
  }
}

export default function IkatMotif({ variant, size = 44 }: { variant: number; size?: number }) {
  const cells = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const cell = cellFor(variant, r, c);
      if (cell) cells.push(<rect key={`${r}-${c}`} x={c + 0.06} y={r + 0.06} width={0.88} height={0.88} fill={cell === 'p' ? 'rgb(var(--color-primary))' : 'rgb(var(--color-accent))'} />);
    }
  }
  return <svg width={size} height={size} viewBox={`0 0 ${N} ${N}`} aria-hidden="true">{cells}</svg>;
}

/** The faint ikat border that runs across a page, as under the app's main buttons. */
export function IkatBorder({ className = '' }: { className?: string }) {
  return (
    <div className={`flex overflow-hidden opacity-20 pointer-events-none select-none ${className}`} aria-hidden="true">
      {Array.from({ length: 40 }, (_, i) => <IkatMotif key={i} variant={i % 4} size={44} />)}
    </div>
  );
}
