import React from 'react';
import Svg, { Circle, Line, Path, G } from 'react-native-svg';

// The big green tick on the "Order placed!" screen: a filled circle with a white check and three short sparkle lines
// radiating from each side.
export default function OrderPlacedArt({ size, green }: { size: number; green: string }) {
  const lines = [-38, 0, 38].flatMap((deg) => {
    const rad = (deg * Math.PI) / 180;
    const [c, s] = [Math.cos(rad), Math.sin(rad)];
    // from radius 46 to 58 around the circle's centre (110, 45); mirrored for the left side
    return [1, -1].map((side) => ({
      key: `${deg}${side}`,
      x1: 110 + side * 46 * c, y1: 45 + 46 * s,
      x2: 110 + side * 58 * c, y2: 45 + 58 * s,
    }));
  });
  return (
    <Svg width={size * (220 / 90)} height={size} viewBox="0 0 220 90" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <G stroke={green} strokeWidth={4} strokeLinecap="round">
        {lines.map((l) => <Line key={l.key} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />)}
      </G>
      <Circle cx={110} cy={45} r={36} fill={green} />
      <Path d="M94 46 L106 58 L128 34" fill="none" stroke="#FFFFFF" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
