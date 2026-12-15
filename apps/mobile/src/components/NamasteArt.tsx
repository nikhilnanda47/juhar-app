import React from 'react';
import Svg, { Circle, Ellipse, Line, Path, Polygon, Rect, G, ClipPath, Defs } from 'react-native-svg';

// The picture on the "What should we call you?" screen: a woman greeting with folded hands (namaste), in a blouse and an
// ikat saree, with gold earrings and bangles and a few sparkle marks, on a soft round backdrop. Drawn in the brand colours.
export default function NamasteArt({ size, primary, deep, accent, backdrop, backdropInner, cloth, skin }: {
  size: number;
  primary: string;        // blouse and saree
  deep: string;           // hair and the darker burgundy
  accent: string;         // the gold
  backdrop: string;       // the big soft circle
  backdropInner: string;  // the lighter circle inside it
  cloth: string;          // the cream of the ikat diamonds
  skin: string;           // face, neck and hands
}) {
  const diamond = (cx: number, cy: number, r: number) => `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 240 240" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Defs>
        <ClipPath id="nmClip"><Circle cx={120} cy={120} r={116} /></ClipPath>
      </Defs>
      <Circle cx={120} cy={120} r={116} fill={backdrop} />
      <Circle cx={120} cy={120} r={96} fill={backdropInner} />

      {/* sparkle marks */}
      <G stroke={accent} strokeWidth={5} strokeLinecap="round">
        <Line x1={172} y1={34} x2={176} y2={50} />
        <Line x1={188} y1={42} x2={180} y2={55} />
        <Line x1={202} y1={58} x2={188} y2={64} />
      </G>

      <G clipPath="url(#nmClip)">
        {/* the bun and the neck, behind the face */}
        <Circle cx={86} cy={98} r={13} fill={deep} />
        <Rect x={110} y={112} width={20} height={20} fill={skin} />

        {/* blouse (shoulders and sleeves) */}
        <Path d="M44 240 Q44 142 92 128 L148 128 Q196 142 196 240 Z" fill={deep} />
        {/* the saree: over the right shoulder, across the chest, down to the right */}
        <Path d="M104 128 L148 128 Q192 140 196 240 L92 240 Q116 176 104 128 Z" fill={primary} />
        <Path d="M104 128 L112 128 Q128 180 112 240 L92 240 Q116 176 104 128 Z" fill={cloth} opacity={0.35} />
        <Polygon points={diamond(158, 160, 8)} fill="none" stroke={cloth} strokeWidth={2.2} />
        <Polygon points={diamond(178, 184, 8)} fill="none" stroke={cloth} strokeWidth={2.2} />
        <Polygon points={diamond(150, 200, 8)} fill="none" stroke={cloth} strokeWidth={2.2} />
        <Polygon points={diamond(176, 150, 4)} fill={cloth} />
        <Polygon points={diamond(172, 214, 5)} fill={cloth} />

        {/* forearms and the folded hands */}
        <G stroke={skin} strokeWidth={12} strokeLinecap="round">
          <Line x1={70} y1={236} x2={106} y2={176} />
          <Line x1={170} y1={236} x2={134} y2={176} />
        </G>
        <Path d="M120 140 Q108 154 108 176 Q120 184 132 176 Q132 154 120 140 Z" fill={skin} stroke={deep} strokeWidth={2.5} strokeLinejoin="round" />
        <Line x1={120} y1={146} x2={120} y2={178} stroke={deep} strokeWidth={2} strokeLinecap="round" />
        {/* gold bangles */}
        <G stroke={accent} strokeWidth={3.5} strokeLinecap="round" fill="none">
          <Path d="M88 208 Q96 216 106 210" />
          <Path d="M152 208 Q144 216 134 210" />
        </G>
      </G>

      {/* the face, hair, bindi and earrings */}
      <Ellipse cx={120} cy={86} rx={27} ry={32} fill={skin} />
      <Path d="M92 88 Q90 46 120 44 Q150 46 148 88 Q142 66 120 62 Q98 66 92 88 Z" fill={deep} />
      <Circle cx={120} cy={70} r={2.6} fill={primary} />
      <G stroke={deep} strokeWidth={2} strokeLinecap="round" fill="none">
        <Path d="M106 88 Q111 92 116 88" />
        <Path d="M124 88 Q129 92 134 88" />
        <Path d="M112 104 Q120 110 128 104" />
      </G>
      <Ellipse cx={92} cy={104} rx={3.2} ry={6.5} fill={accent} />
      <Ellipse cx={148} cy={104} rx={3.2} ry={6.5} fill={accent} />
    </Svg>
  );
}
