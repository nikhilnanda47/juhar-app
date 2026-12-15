import React from 'react';

// The picture on the Saved Addresses screen when there are none: a little house with an ikat-woven roof hung with tassels,
// a window, a woven diamond on the wall and an arched door, a burgundy location pin beside it, a leafy plant and gold
// sparkle marks, on a soft round backdrop.
export default function EmptyAddressesArt({ size, primary, accent, backdrop, backdropInner, cloth, wall, leaf }: {
  size: number;
  primary: string;        // burgundy: roof, window, door, pin, outlines
  accent: string;         // the gold: sparkles and the ground line
  backdrop: string;       // the big soft circle
  backdropInner: string;  // the lighter circle inside it
  cloth: string;          // the cream of the roof's diamonds and the pin's dot
  wall: string;           // the house wall
  leaf: string;           // the plant
}) {
  const diamond = (cx: number, cy: number, r: number) => `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
  // diamonds along the two slopes of the roof: from the eave to the ridge at (128,70)
  const along = (x1: number, y1: number, x2: number, y2: number) => [0.18, 0.38, 0.58, 0.78].map((t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
  const left = along(66, 124, 128, 70);
  const right = along(190, 124, 128, 70);
  return (
    <svg width={size} height={size} viewBox="0 0 240 240" aria-hidden="true">
      <circle cx={120} cy={120} r={116} fill={backdrop} />
      <circle cx={120} cy={120} r={96} fill={backdropInner} />

      <g stroke={accent} strokeWidth={5} strokeLinecap="round">
        <line x1={160} y1={34} x2={164} y2={50} />
        <line x1={176} y1={40} x2={170} y2={54} />
        <line x1={190} y1={54} x2={178} y2={62} />
      </g>

      <g transform="translate(120 126) scale(1.1) translate(-120 -126)">
      {/* the plant */}
      <g fill={leaf}>
        <path d="M64 190 C48 180 46 160 56 148 C68 156 70 176 64 190 Z" />
        <path d="M68 190 C70 172 82 158 96 156 C98 170 88 184 68 190 Z" opacity={0.8} />
      </g>
      <line x1={66} y1={190} x2={64} y2={166} stroke={accent} strokeWidth={2} strokeLinecap="round" />

      {/* the house */}
      <polygon points="86,126 128,88 170,126 170,190 86,190" fill={wall} stroke={primary} strokeWidth={3} strokeLinejoin="round" />
      <g fill={primary}>
        <rect x={112} y={118} width={12} height={12} rx={2} />
        <rect x={128} y={118} width={12} height={12} rx={2} />
        <rect x={112} y={134} width={12} height={12} rx={2} />
        <rect x={128} y={134} width={12} height={12} rx={2} />
      </g>
      <path d="M126 190 V172 A12 12 0 0 1 150 172 V190 Z" fill={primary} />
      {/* the woven diamond on the wall */}
      <polygon points={diamond(102, 164, 12)} fill="none" stroke={primary} strokeWidth={2.5} />
      <polygon points={diamond(102, 164, 5)} fill={primary} />
      {[[102, 148], [102, 180], [86, 164], [118, 164]].map(([x, y]) => <rect key={`${x}-${y}`} x={x - 2} y={y - 2} width={4} height={4} fill={primary} />)}

      {/* the roof, a thick band with ikat diamonds, and tassels along the left eave */}
      <path d="M62 126 L128 68 L194 126" fill="none" stroke={primary} strokeWidth={15} strokeLinejoin="round" strokeLinecap="butt" />
      {[...left, ...right].map(([x, y], i) => <polygon key={i} points={diamond(x, y, 5)} fill="none" stroke={cloth} strokeWidth={2} />)}
      {[...left, ...right].map(([x, y], i) => <polygon key={`d${i}`} points={diamond(x, y, 1.8)} fill={cloth} />)}
      <g fill={primary}>
        {[64, 71, 78].map((x) => <rect key={x} x={x - 2} y={132} width={4} height={9} rx={1.5} />)}
      </g>

      {/* the pin */}
      <path d="M170 192 C170 192 148 168 148 148 A22 22 0 0 1 192 148 C192 168 170 192 170 192 Z" fill={primary} stroke={cloth} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={170} cy={148} r={8} fill={cloth} />

      {/* the ground */}
      <line x1={52} y1={191} x2={188} y2={191} stroke={accent} strokeWidth={3} strokeLinecap="round" />
      </g>
    </svg>
  );
}
