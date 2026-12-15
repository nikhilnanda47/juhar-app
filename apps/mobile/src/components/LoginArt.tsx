import React from 'react';
import Svg, { Circle, Ellipse, Line, Polygon, Rect, G } from 'react-native-svg';

// The picture on the login screen: a phone showing a person and a password box, leaning against a folded ikat saree
// with tassels, with gold sparkle marks, on a soft round backdrop. Drawn in the brand colours.
export default function LoginArt({ size, primary, accent, backdrop, backdropInner, cloth, phoneFill }: {
  size: number;
  primary: string;        // the burgundy of the saree and the phone outline
  accent: string;         // the gold
  backdrop: string;       // the big soft circle
  backdropInner: string;  // the lighter circle inside it
  cloth: string;          // the cream of the saree's diamonds
  phoneFill: string;      // the phone's screen
}) {
  const diamond = (cx: number, cy: number, r: number) => `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
  const tassels: React.ReactElement[] = [];
  for (let i = 0; i < 10; i++) tassels.push(<Line key={i} x1={54 + i * 7} y1={186} x2={54 + i * 7} y2={197} stroke={primary} strokeWidth={3} strokeLinecap="round" />);
  return (
    <Svg width={size} height={size} viewBox="0 0 240 240" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={120} cy={120} r={116} fill={backdrop} />
      <Circle cx={120} cy={120} r={96} fill={backdropInner} />
      <Ellipse cx={124} cy={206} rx={76} ry={6} fill={accent} opacity={0.3} />

      {/* sparkle marks */}
      <G stroke={accent} strokeWidth={5} strokeLinecap="round">
        <Line x1={166} y1={40} x2={170} y2={55} />
        <Line x1={182} y1={48} x2={174} y2={60} />
        <Line x1={196} y1={62} x2={184} y2={68} />
      </G>

      {/* the saree, standing behind the phone */}
      <G rotation={-7} origin="92, 140">
        <Rect x={54} y={80} width={76} height={106} rx={5} fill={primary} />
        <Rect x={60} y={86} width={64} height={94} rx={3} fill="none" stroke={cloth} strokeWidth={1.8} opacity={0.8} />
        <Polygon points={diamond(80, 112, 11)} fill="none" stroke={cloth} strokeWidth={2.4} />
        <Polygon points={diamond(80, 112, 4)} fill={cloth} />
        <Polygon points={diamond(104, 140, 11)} fill="none" stroke={cloth} strokeWidth={2.4} />
        <Polygon points={diamond(104, 140, 4)} fill={cloth} />
        <Polygon points={diamond(80, 166, 11)} fill="none" stroke={cloth} strokeWidth={2.4} />
        <Polygon points={diamond(80, 166, 4)} fill={cloth} />
        <Polygon points={diamond(104, 100, 7)} fill="none" stroke={cloth} strokeWidth={2} />
        {tassels}
      </G>

      {/* the phone */}
      <G rotation={6} origin="140, 130">
        <Rect x={104} y={62} width={72} height={136} rx={15} fill={phoneFill} stroke={primary} strokeWidth={5} />
        <Rect x={129} y={66} width={22} height={6} rx={3} fill={primary} />
        <Circle cx={140} cy={104} r={9} fill="none" stroke={primary} strokeWidth={4} />
        <Polygon points="122,134 122,126 126,120 154,120 158,126 158,134" fill="none" stroke={primary} strokeWidth={4} strokeLinejoin="round" />
        <Rect x={117} y={150} width={46} height={22} rx={7} fill="none" stroke={accent} strokeWidth={3.5} />
        <Circle cx={128} cy={161} r={2.6} fill={accent} />
        <Circle cx={140} cy={161} r={2.6} fill={accent} />
        <Circle cx={152} cy={161} r={2.6} fill={accent} />
      </G>
    </Svg>
  );
}
