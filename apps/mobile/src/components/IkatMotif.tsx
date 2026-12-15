import React from 'react';
import Svg, { Rect } from 'react-native-svg';

// A small ikat-style motif drawn as a grid of little squares (like the diamonds woven into a Sambalpuri saree).
// Four designs, picked by `variant`; `primary` is the main colour and `accent` the second.
const N = 9;
const C = 4;

type Cell = 'p' | 'a' | null;

function cellFor(variant: number, r: number, c: number): Cell {
  const dr = Math.abs(r - C);
  const dc = Math.abs(c - C);
  switch (((variant % 4) + 4) % 4) {
    case 0: // a diamond outline with a smaller one inside
      if (dr + dc === 4) return 'p';
      if (dr + dc === 2) return 'a';
      return dr + dc === 0 ? 'p' : null;
    case 1: // a flower: a cross with diagonal petals
      if (dr === 0 || dc === 0) return 'p';
      return dr === dc && dr <= 3 ? 'a' : null;
    case 2: // two triangles meeting in the middle
      if (dc <= dr) return dc === dr && dr !== 0 ? 'p' : 'a';
      return null;
    default: // a solid diamond with a border
      if (dr + dc > 4) return null;
      return dr + dc === 4 || dr + dc === 3 ? 'p' : 'a';
  }
}

export default function IkatMotif({ variant, size = 44, primary, accent }: { variant: number; size?: number; primary: string; accent: string }) {
  const cells: React.ReactElement[] = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const cell = cellFor(variant, r, c);
      if (cell) cells.push(<Rect key={`${r}-${c}`} x={c + 0.06} y={r + 0.06} width={0.88} height={0.88} fill={cell === 'p' ? primary : accent} />);
    }
  }
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${N} ${N}`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {cells}
    </Svg>
  );
}
