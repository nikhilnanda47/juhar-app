import React from 'react';
import Svg, { Circle, Ellipse, Line, Path, Polygon, Rect, G } from 'react-native-svg';

// The picture on the empty Cart: a shopping cart with a folded ikat saree hanging over its edge, a few sparkle marks,
// all on a soft round backdrop. Drawn in the brand colours so it follows light and dark.
export default function EmptyCartArt({ size, primary, accent, backdrop, cloth }: {
  size: number; primary: string; accent: string; backdrop: string; cloth: string; // cloth: the light colour of the ikat diamonds
}) {
  const fringe: React.ReactElement[] = [];
  for (let i = 0; i < 10; i++) fringe.push(<Line key={i} x1={152 + i * 6.2} y1={183} x2={152 + i * 6.2} y2={192} stroke={primary} strokeWidth={2} strokeLinecap="round" />);
  const diamond = (cx: number, cy: number, r: number) => `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 240 240" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={120} cy={120} r={116} fill={backdrop} />
      <Ellipse cx={124} cy={214} rx={70} ry={6} fill={accent} opacity={0.35} />
      {/* sparkle marks */}
      <G stroke={accent} strokeWidth={5} strokeLinecap="round">
        <Line x1={74} y1={74} x2={86} y2={84} />
        <Line x1={96} y1={56} x2={103} y2={72} />
        <Line x1={120} y1={54} x2={118} y2={70} />
      </G>
      {/* the cart: handle, basket, grid, wheels */}
      <G stroke={primary} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <Path d="M52 92 H76 L100 168 H170" strokeWidth={7} />
        <Path d="M82 116 H176 L164 160 H96 Z" strokeWidth={5} />
        <Line x1={108} y1={116} x2={112} y2={160} strokeWidth={4} />
        <Line x1={136} y1={116} x2={136} y2={160} strokeWidth={4} />
        <Line x1={90} y1={138} x2={170} y2={138} strokeWidth={4} />
        <Circle cx={116} cy={188} r={11} strokeWidth={6} />
        <Circle cx={160} cy={188} r={11} strokeWidth={6} />
      </G>
      {/* the saree, folded over the right edge of the basket */}
      <G rotation={4} origin="180, 140">
        <Rect x={148} y={96} width={64} height={86} rx={7} fill={primary} />
        <Rect x={148} y={96} width={64} height={9} rx={4} fill={cloth} opacity={0.35} />
        <Rect x={148} y={173} width={64} height={9} rx={4} fill={cloth} opacity={0.35} />
        <Polygon points={diamond(180, 126, 13)} fill="none" stroke={cloth} strokeWidth={3} />
        <Polygon points={diamond(180, 126, 5)} fill={cloth} />
        <Polygon points={diamond(180, 156, 13)} fill="none" stroke={cloth} strokeWidth={3} />
        <Polygon points={diamond(180, 156, 5)} fill={cloth} />
        <Circle cx={157} cy={141} r={2.5} fill={cloth} />
        <Circle cx={203} cy={141} r={2.5} fill={cloth} />
        {fringe}
      </G>
    </Svg>
  );
}
