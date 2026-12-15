import React from 'react';
import Svg, { Circle, Ellipse, Line, Path, Polygon, Rect, G, Defs, LinearGradient, Stop } from 'react-native-svg';

// The picture on the empty Cart: a shopping cart holding a stack of folded sarees, with a pallu (the decorated end of a
// saree) hanging over its edge, gold tassels, sparkles, and a soft round backdrop. Drawn in the brand colours so it
// follows light and dark.
export default function EmptyCartArt({ size, primary, deep, accent, backdrop, backdropInner, cloth, basketFill }: {
  size: number;
  primary: string;      // the burgundy of the cart and the sarees
  deep: string;         // the darker burgundy
  accent: string;       // the gold
  backdrop: string;     // the big soft circle
  backdropInner: string;// the lighter circle inside it
  cloth: string;        // the cream of the woven diamonds
  basketFill: string;   // the colour seen through the basket
}) {
  const star = (cx: number, cy: number, r: number) =>
    `M${cx} ${cy - r} Q${cx} ${cy} ${cx + r} ${cy} Q${cx} ${cy} ${cx} ${cy + r} Q${cx} ${cy} ${cx - r} ${cy} Q${cx} ${cy} ${cx} ${cy - r}Z`;
  const diamond = (cx: number, cy: number, r: number) => `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
  const tassels: React.ReactElement[] = [];
  for (let i = 0; i < 6; i++) tassels.push(<Line key={i} x1={174 + i * 5} y1={172} x2={174 + i * 5} y2={183} stroke={accent} strokeWidth={2.2} strokeLinecap="round" />);
  const smallDiamonds: React.ReactElement[] = [];
  for (let i = 0; i < 5; i++) smallDiamonds.push(<Polygon key={i} points={diamond(104 + i * 16, 99, 4)} fill={cloth} />);
  const dots: React.ReactElement[] = [];
  for (let i = 0; i < 7; i++) dots.push(<Circle key={i} cx={102 + i * 10} cy={82} r={1.8} fill={deep} />);

  return (
    <Svg width={size} height={size} viewBox="0 0 240 240" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Defs>
        <LinearGradient id="ecSheen" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={cloth} stopOpacity={0.22} />
          <Stop offset="1" stopColor={cloth} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Circle cx={120} cy={120} r={116} fill={backdrop} />
      <Circle cx={120} cy={120} r={96} fill={backdropInner} />
      <Ellipse cx={122} cy={212} rx={66} ry={6} fill={accent} opacity={0.32} />

      {/* sparkles */}
      <Path d={star(54, 56, 10)} fill={accent} />
      <Path d={star(196, 52, 7)} fill={accent} opacity={0.85} />
      <Path d={star(34, 108, 5)} fill={accent} opacity={0.6} />
      <Circle cx={208} cy={96} r={2.5} fill={accent} opacity={0.7} />
      <Circle cx={80} cy={40} r={2.5} fill={accent} opacity={0.7} />

      {/* the inside of the basket, then the folded sarees stacked in it */}
      <Path d="M80 108 H178 L167 156 Q166 160 161 160 H103 Q98 160 97 155 Z" fill={basketFill} />
      <Rect x={96} y={90} width={80} height={26} rx={8} fill={primary} />
      <Rect x={96} y={90} width={80} height={26} rx={8} fill="url(#ecSheen)" />
      <G>{smallDiamonds}</G>
      <Rect x={102} y={72} width={68} height={22} rx={8} fill={accent} />
      <Rect x={102} y={72} width={68} height={22} rx={8} fill="url(#ecSheen)" />
      <G>{dots}</G>
      <Rect x={108} y={56} width={54} height={20} rx={8} fill={deep} />
      <Line x1={116} y1={66} x2={154} y2={66} stroke={accent} strokeWidth={2} strokeLinecap="round" strokeDasharray="1 5" />

      {/* the cart */}
      <G stroke={primary} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <Path d="M44 78 H68 Q75 78 77 85 L98 150" strokeWidth={7} />
        <Path d="M80 108 H178 L167 156 Q166 160 161 160 H103 Q98 160 97 155 Z" strokeWidth={5} />
        <Line x1={118} y1={108} x2={120} y2={160} strokeWidth={3.5} />
        <Line x1={144} y1={108} x2={143} y2={160} strokeWidth={3.5} />
        <Line x1={88} y1={133} x2={172} y2={133} strokeWidth={3.5} />
        <Path d="M98 150 L103 170 H160" strokeWidth={6} />
        <Circle cx={116} cy={190} r={11} strokeWidth={6} fill={backdropInner} />
        <Circle cx={158} cy={190} r={11} strokeWidth={6} fill={backdropInner} />
      </G>
      <Circle cx={116} cy={190} r={3.5} fill={primary} />
      <Circle cx={158} cy={190} r={3.5} fill={primary} />

      {/* the pallu hanging over the right edge: gold borders, woven diamonds, tassels */}
      <G rotation={5} origin="190, 130">
        <Rect x={172} y={100} width={34} height={74} rx={6} fill={deep} />
        <Rect x={172} y={100} width={34} height={74} rx={6} fill="url(#ecSheen)" />
        <Rect x={172} y={100} width={5} height={74} fill={accent} />
        <Rect x={201} y={100} width={5} height={74} fill={accent} />
        <Polygon points={diamond(189, 122, 8.5)} fill="none" stroke={cloth} strokeWidth={2.5} />
        <Polygon points={diamond(189, 122, 3.2)} fill={cloth} />
        <Polygon points={diamond(189, 148, 8.5)} fill="none" stroke={cloth} strokeWidth={2.5} />
        <Polygon points={diamond(189, 148, 3.2)} fill={cloth} />
        {tassels}
      </G>
    </Svg>
  );
}
