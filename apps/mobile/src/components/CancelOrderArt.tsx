import React from 'react';
import Svg, { Rect, Line, Path, Circle, G } from 'react-native-svg';

// The picture at the top of the "Cancel this order?" sheet: a parcel with a small crossed circle at its corner, on a
// soft rounded tile, with three short sparkle lines on each side.
export default function CancelOrderArt({ size, color, tint }: { size: number; color: string; tint: string }) {
  const lines = [-35, 0, 35].flatMap((deg) => {
    const rad = (deg * Math.PI) / 180;
    const [c, s] = [Math.cos(rad), Math.sin(rad)];
    // from radius 52 to 64 around the tile's centre (110, 45); mirrored for the left side
    return [1, -1].map((side) => ({
      key: `${deg}${side}`,
      x1: 110 + side * 52 * c, y1: 45 + 52 * s,
      x2: 110 + side * 64 * c, y2: 45 + 64 * s,
    }));
  });
  return (
    <Svg width={size * (220 / 90)} height={size} viewBox="0 0 220 90" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <G stroke={tint} strokeWidth={3.5} strokeLinecap="round">
        {lines.map((l) => <Line key={l.key} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />)}
      </G>
      <Rect x={70} y={5} width={80} height={80} rx={22} fill={tint} />
      <G fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round">
        <Path d="M110 22 L134 33 L110 44 L86 33 Z M86 33 L86 52 L110 63 L110 44 M134 33 L134 50 M110 63 L122 57" />
      </G>
      <Circle cx={129} cy={62} r={11} fill="#FFFFFF" stroke={color} strokeWidth={3} />
      <Path d="M124.500 57.500 L133.500 66.500 M133.500 57.500 L124.500 66.500" stroke={color} strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}
