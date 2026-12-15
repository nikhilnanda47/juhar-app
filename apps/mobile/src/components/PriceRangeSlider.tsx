import React, { useMemo, useRef, useState } from 'react';
import { View, StyleSheet, PanResponder, type AccessibilityActionEvent } from 'react-native';
import { useTheme } from '../theme';
import { snapPrice, type PriceRange } from '../services/priceSlider';

const THUMB = 28;
const HIT = 44; // the touch area of a thumb

interface Props {
  range: PriceRange;
  low: number;
  high: number;
  onChange: (low: number, high: number) => void;
  /** true while a thumb is being dragged (the screen stops scrolling meanwhile) */
  onDragging?: (dragging: boolean) => void;
}

// A two-thumb price slider drawn with plain views, so it works on a phone and in a browser with nothing to install.
export default function PriceRangeSlider({ range, low, high, onChange, onDragging }: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const usable = Math.max(1, width - THUMB);
  const span = range.hi - range.lo;

  // The responders are made once, so they read the latest values from here
  const live = useRef({ range, low, high, usable, onChange, onDragging });
  live.current = { range, low, high, usable, onChange, onDragging };
  const startValue = useRef(0);

  const make = (which: 'low' | 'high') => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => {
      startValue.current = which === 'low' ? live.current.low : live.current.high;
      live.current.onDragging?.(true);
    },
    onPanResponderMove: (_e, g) => {
      const l = live.current;
      const raw = startValue.current + (g.dx / l.usable) * (l.range.hi - l.range.lo);
      const next = snapPrice(raw, l.range);
      if (which === 'low') l.onChange(Math.min(next, l.high - l.range.step), l.high);
      else l.onChange(l.low, Math.max(next, l.low + l.range.step));
    },
    onPanResponderRelease: () => live.current.onDragging?.(false),
    onPanResponderTerminate: () => live.current.onDragging?.(false),
  });
  const lowResponder = useMemo(() => make('low'), []);
  const highResponder = useMemo(() => make('high'), []);

  const x = (value: number) => ((value - range.lo) / span) * usable; // the left edge of a thumb's circle
  const lowX = x(low);
  const highX = x(high);

  const nudge = (which: 'low' | 'high') => (e: AccessibilityActionEvent) => {
    const dir = e.nativeEvent.actionName === 'increment' ? 1 : -1;
    if (which === 'low') onChange(Math.max(range.lo, Math.min(low + dir * range.step, high - range.step)), high);
    else onChange(low, Math.min(range.hi, Math.max(high + dir * range.step, low + range.step)));
  };
  const a11y = (which: 'low' | 'high', value: number) => ({
    accessible: true,
    accessibilityRole: 'adjustable' as const,
    accessibilityLabel: which === 'low' ? 'Lowest price' : 'Highest price',
    accessibilityValue: { text: `₹${value.toLocaleString('en-IN')}` },
    accessibilityActions: [{ name: 'increment' as const }, { name: 'decrement' as const }],
    onAccessibilityAction: nudge(which),
  });

  return (
    <View style={styles.wrap} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={[styles.track, { backgroundColor: colors.borderMedium }]} />
      <View style={[styles.fill, { backgroundColor: colors.primary, left: lowX + THUMB / 2, width: Math.max(0, highX - lowX) }]} />
      {width > 0 && (
        <>
          <View
            {...lowResponder.panHandlers}
            {...a11y('low', low)}
            style={[styles.hit, { left: lowX - (HIT - THUMB) / 2 }]}
          >
            <View style={[styles.thumb, { borderColor: colors.primary, backgroundColor: colors.surface }]} />
          </View>
          <View
            {...highResponder.panHandlers}
            {...a11y('high', high)}
            style={[styles.hit, { left: highX - (HIT - THUMB) / 2 }]}
          >
            <View style={[styles.thumb, { borderColor: colors.primary, backgroundColor: colors.surface }]} />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: HIT, justifyContent: 'center' },
  track: { position: 'absolute', left: THUMB / 2, right: THUMB / 2, height: 4, borderRadius: 2 },
  fill: { position: 'absolute', height: 4, borderRadius: 2 },
  hit: { position: 'absolute', top: 0, width: HIT, height: HIT, alignItems: 'center', justifyContent: 'center' },
  thumb: { width: THUMB, height: THUMB, borderRadius: THUMB / 2, borderWidth: 2.5 },
});
