import React, { useState } from 'react';
import { View, StyleSheet, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import IkatMotif from './IkatMotif';
import { mixHex } from '../utils/mixHex';

// The burgundy card at the top of the Account screen: a gradient from the deep burgundy on the left to the brand burgundy on
// the right, with a faint ikat pattern woven across it that is hidden behind the name and shows up on the right.
const CELL = 30;

export default function AccountCardBackdrop({ deep, primary, radius }: { deep: string; primary: string; radius: number }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => setSize({ w: Math.round(e.nativeEvent.layout.width), h: Math.round(e.nativeEvent.layout.height) });
  const cols = Math.ceil(size.w / CELL);
  const rows = Math.ceil(size.h / CELL);
  const cells: number[] = [];
  for (let i = 0; i < cols * rows; i++) cells.push(i);
  return (
    <View style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]} pointerEvents="none" onLayout={onLayout}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="acBase" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={deep} />
            <Stop offset="1" stopColor={primary} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#acBase)" />
      </Svg>
      <View style={[styles.pattern, { width: cols * CELL }]}>
        {cells.map((i) => (
          <IkatMotif key={i} variant={(i + Math.floor(i / Math.max(cols, 1))) % 4} size={CELL} primary="rgba(255,255,255,0.16)" accent="rgba(255,255,255,0.08)" />
        ))}
      </View>
      {/* the same gradient laid over the pattern, solid on the left and see-through on the right, so the pattern fades in */}
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="acFade" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={deep} stopOpacity={1} />
            <Stop offset="0.5" stopColor={mixHex(deep, primary, 0.5)} stopOpacity={1} />
            <Stop offset="1" stopColor={primary} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#acFade)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  pattern: { position: 'absolute', top: 0, left: 0, bottom: 0, flexDirection: 'row', flexWrap: 'wrap', overflow: 'hidden' },
});
