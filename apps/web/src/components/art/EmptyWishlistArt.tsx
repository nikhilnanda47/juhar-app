import React from 'react';

// The picture on the Wishlist screen when it is empty or logged out: a heart woven like a Sambalpuri saree (a row of ikat
// diamonds, a striped border and a row of tassels), with gold sparkle marks, on a soft round backdrop.
const HEART = 'M120 198 C58 152 38 122 38 92 C38 66 58 50 80 50 C98 50 112 60 120 74 C128 60 142 50 160 50 C182 50 202 66 202 92 C202 122 182 152 120 198 Z';

export default function EmptyWishlistArt({ size, primary, deep, accent, backdrop, backdropInner, cloth }: {
  size: number;
  primary: string;        // the heart
  deep: string;           // its outline
  accent: string;         // the gold: sparkles and the stripe
  backdrop: string;       // the big soft circle
  backdropInner: string;  // the lighter circle inside it
  cloth: string;          // the cream of the woven pattern
}) {
  const diamond = (cx: number, cy: number, r: number) => `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
  const tassels: number[] = [];
  for (let x = 66; x <= 176; x += 14) tassels.push(x);
  return (
    <svg width={size} height={size} viewBox="0 0 240 240" aria-hidden="true">
      <defs>
        <clipPath id="whHeart"><path d={HEART} /></clipPath>
      </defs>
      <circle cx={120} cy={120} r={116} fill={backdrop} />
      <circle cx={120} cy={120} r={96} fill={backdropInner} />

      <g stroke={accent} strokeWidth={5} strokeLinecap="round">
        <line x1={176} y1={30} x2={180} y2={46} />
        <line x1={192} y1={38} x2={184} y2={51} />
        <line x1={206} y1={54} x2={192} y2={60} />
      </g>

      <path d={HEART} fill={primary} />
      <g clipPath="url(#whHeart)">
        {/* the row of ikat diamonds, with small feathery ones between them */}
        {[82, 120, 158].map((cx) => (
          <g key={cx}>
            <polygon points={diamond(cx, 92, 19)} fill="none" stroke={cloth} strokeWidth={3} />
            <polygon points={diamond(cx, 92, 7)} fill="none" stroke={cloth} strokeWidth={2.5} />
            <polygon points={diamond(cx, 92, 2.5)} fill={cloth} />
          </g>
        ))}
        {[101, 139].map((cx) => <polygon key={`t${cx}`} points={diamond(cx, 64, 6)} fill={cloth} opacity={0.35} />)}
        {[101, 139].map((cx) => <polygon key={`b${cx}`} points={diamond(cx, 116, 6)} fill={cloth} opacity={0.35} />)}
        {/* the striped border */}
        <rect x={30} y={126} width={180} height={3} fill={cloth} />
        <rect x={30} y={131} width={180} height={13} fill={accent} />
        <rect x={30} y={146} width={180} height={3} fill={cloth} />
        {/* the row of tassels */}
        {tassels.map((x) => (
          <g key={x}>
            <rect x={x} y={156} width={4} height={14} fill={cloth} />
            <rect x={x - 1.5} y={170} width={7} height={3} fill={cloth} opacity={0.6} />
          </g>
        ))}
      </g>
      <path d={HEART} fill="none" stroke={deep} strokeWidth={3.5} strokeLinejoin="round" />
    </svg>
  );
}
