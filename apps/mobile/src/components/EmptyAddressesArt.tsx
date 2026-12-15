import React from 'react';
import Svg, { Circle, Line, Path, Polygon, Rect, G } from 'react-native-svg';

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
    <Svg width={size} height={size} viewBox="0 0 240 240" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={120} cy={120} r={116} fill={backdrop} />
      <Circle cx={120} cy={120} r={96} fill={backdropInner} />

      <G stroke={accent} strokeWidth={5} strokeLinecap="round">
        <Line x1={160} y1={34} x2={164} y2={50} />
        <Line x1={176} y1={40} x2={170} y2={54} />
        <Line x1={190} y1={54} x2={178} y2={62} />
      </G>

      <G transform="translate(120 126) scale(1.1) translate(-120 -126)">
      {/* the plant */}
      <G fill={leaf}>
        <Path d="M64 190 C48 180 46 160 56 148 C68 156 70 176 64 190 Z" />
        <Path d="M68 190 C70 172 82 158 96 156 C98 170 88 184 68 190 Z" opacity={0.8} />
      </G>
      <Line x1={66} y1={190} x2={64} y2={166} stroke={accent} strokeWidth={2} strokeLinecap="round" />

      {/* the house */}
      <Polygon points="86,126 128,88 170,126 170,190 86,190" fill={wall} stroke={primary} strokeWidth={3} strokeLinejoin="round" />
      <G fill={primary}>
        <Rect x={112} y={118} width={12} height={12} rx={2} />
        <Rect x={128} y={118} width={12} height={12} rx={2} />
        <Rect x={112} y={134} width={12} height={12} rx={2} />
        <Rect x={128} y={134} width={12} height={12} rx={2} />
      </G>
      <Path d="M126 190 V172 A12 12 0 0 1 150 172 V190 Z" fill={primary} />
      {/* the woven diamond on the wall */}
      <Polygon points={diamond(102, 164, 12)} fill="none" stroke={primary} strokeWidth={2.5} />
      <Polygon points={diamond(102, 164, 5)} fill={primary} />
      {[[102, 148], [102, 180], [86, 164], [118, 164]].map(([x, y]) => <Rect key={`${x}-${y}`} x={x - 2} y={y - 2} width={4} height={4} fill={primary} />)}

      {/* the roof, a thick band with ikat diamonds, and tassels along the left eave */}
      <Path d="M62 126 L128 68 L194 126" fill="none" stroke={primary} strokeWidth={15} strokeLinejoin="round" strokeLinecap="butt" />
      {[...left, ...right].map(([x, y], i) => <Polygon key={i} points={diamond(x, y, 5)} fill="none" stroke={cloth} strokeWidth={2} />)}
      {[...left, ...right].map(([x, y], i) => <Polygon key={`d${i}`} points={diamond(x, y, 1.8)} fill={cloth} />)}
      <G fill={primary}>
        {[64, 71, 78].map((x) => <Rect key={x} x={x - 2} y={132} width={4} height={9} rx={1.5} />)}
      </G>

      {/* the pin */}
      <Path d="M170 192 C170 192 148 168 148 148 A22 22 0 0 1 192 148 C192 168 170 192 170 192 Z" fill={primary} stroke={cloth} strokeWidth={3} strokeLinejoin="round" />
      <Circle cx={170} cy={148} r={8} fill={cloth} />

      {/* the ground */}
      <Line x1={52} y1={191} x2={188} y2={191} stroke={accent} strokeWidth={3} strokeLinecap="round" />
      </G>
    </Svg>
  );
}
