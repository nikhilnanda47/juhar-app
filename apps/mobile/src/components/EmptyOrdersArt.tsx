import React from 'react';
import Svg, { Circle, Ellipse, Line, Path, Polygon, G } from 'react-native-svg';

// The picture on the Orders screen when logged out or with no orders yet: two cardboard parcels, the small one on the
// big one, each tied with a woven ikat ribbon, and a few gold sparkle marks, on a soft round backdrop.
export default function EmptyOrdersArt({ size, primary, accent, backdrop, backdropInner, cloth, front, side, top }: {
  size: number;
  primary: string;        // the burgundy of the outlines and ribbons
  accent: string;         // the gold
  backdrop: string;       // the big soft circle
  backdropInner: string;  // the lighter circle inside it
  cloth: string;          // the cream of the ribbon's diamonds
  front: string; side: string; top: string; // the three faces of a parcel
}) {
  const diamond = (cx: number, cy: number, r: number) => `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
  // one parcel: front face x..x+w, y..y+h, with depth dx, dy going back and up to the right; the ribbon runs over the top and down the front
  const parcel = (x: number, y: number, w: number, h: number, dx: number, dy: number, rx: number, rw: number, rows: number[]) => (
    <G>
      <Polygon points={`${x + w},${y} ${x + w + dx},${y - dy} ${x + w + dx},${y - dy + h} ${x + w},${y + h}`} fill={side} />
      <Polygon points={`${x},${y} ${x + dx},${y - dy} ${x + w + dx},${y - dy} ${x + w},${y}`} fill={top} />
      <Polygon points={`${x},${y} ${x + w},${y} ${x + w},${y + h} ${x},${y + h}`} fill={front} />
      {/* ribbon: across the top, then down the front */}
      <Polygon points={`${x + rx},${y} ${x + rx + rw},${y} ${x + rx + rw + dx},${y - dy} ${x + rx + dx},${y - dy}`} fill={primary} />
      <Polygon points={`${x + rx},${y} ${x + rx + rw},${y} ${x + rx + rw},${y + h} ${x + rx},${y + h}`} fill={primary} />
      {rows.map((cy) => (
        <G key={cy}>
          <Polygon points={diamond(x + rx + rw / 2, cy, rw * 0.36)} fill="none" stroke={cloth} strokeWidth={2} />
          <Polygon points={diamond(x + rx + rw / 2, cy, rw * 0.13)} fill={cloth} />
        </G>
      ))}
      <G stroke={primary} strokeWidth={3} strokeLinejoin="round" fill="none">
        <Polygon points={`${x},${y} ${x + w},${y} ${x + w},${y + h} ${x},${y + h}`} />
        <Polygon points={`${x + w},${y} ${x + w + dx},${y - dy} ${x + w + dx},${y - dy + h} ${x + w},${y + h}`} />
        <Polygon points={`${x},${y} ${x + dx},${y - dy} ${x + w + dx},${y - dy} ${x + w},${y}`} />
      </G>
    </G>
  );
  return (
    <Svg width={size} height={size} viewBox="0 0 240 240" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={120} cy={120} r={116} fill={backdrop} />
      <Circle cx={120} cy={120} r={96} fill={backdropInner} />
      <Ellipse cx={122} cy={200} rx={86} ry={7} fill={accent} opacity={0.3} />
      {/* sparkle marks, top right */}
      <G stroke={accent} strokeWidth={5} strokeLinecap="round">
        <Line x1={160} y1={52} x2={163} y2={66} />
        <Line x1={176} y1={58} x2={168} y2={70} />
        <Line x1={190} y1={72} x2={178} y2={78} />
      </G>
      <Path d="M52 70 Q52 74 48 74 Q52 74 52 78 Q52 74 56 74 Q52 74 52 70Z" fill={accent} opacity={0.7} />
      <Circle cx={196} cy={116} r={2.5} fill={accent} opacity={0.6} />
      {/* big parcel, then the small one on top of it */}
      <G transform="translate(-21 -27) scale(1.18)">
        {parcel(46, 132, 96, 58, 28, 16, 34, 22, [146, 163, 179])}
        {parcel(74, 94, 50, 36, 18, 11, 16, 16, [112])}
      </G>
    </Svg>
  );
}
