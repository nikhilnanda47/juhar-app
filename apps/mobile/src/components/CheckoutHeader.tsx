import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ArrowLeft, Check } from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing } from '../theme';
import { useTopPadding } from '../utils/safeArea';
import Wordmark from './Wordmark';

const STEPS = ['Address', 'Review', 'Payment'];

// The top of the checkout screens: a back arrow, the wordmark in the middle and the three steps (Address, Review, Payment)
// with the current one filled in burgundy. Steps already passed show a tick. Used as the navigation header of those screens.
// Without a `step` only the back arrow and the wordmark show (the address form, when it is opened from My Addresses).
export default function CheckoutHeader({ step, onBack }: {
  step?: 1 | 2 | 3;     // the step the customer is on; left out where the screen is not part of the checkout (no step row)
  onBack: () => void;
}) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const brand = isDark ? '#D9909F' : colors.primary; // burgundy that stays readable on the dark surfaces
  const topPad = useTopPadding(48);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.back} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back">
          <ArrowLeft size={24} color={brand} strokeWidth={1.75} />
        </TouchableOpacity>
        <Wordmark height={32} />
        <View style={styles.back} />
      </View>

      {step !== undefined && <View style={styles.steps} accessible accessibilityLabel={`Step ${step} of 3: ${STEPS[step - 1]}`}>
        {/* the lines between the circles, drawn from the middle of one column to the middle of the next */}
        <View style={styles.lines} pointerEvents="none">
          {[0, 1].map((i) => (
            <View key={i} style={[styles.line, { backgroundColor: i < step ? colors.primary : colors.borderMedium }]} />
          ))}
        </View>
        {STEPS.map((label, i) => {
          const n = i + 1;
          const done = n < step;
          const active = n === step;
          return (
            <View key={label} style={styles.step}>
              <View style={[styles.circle, (active || done) ? styles.circleOn : styles.circleOff]}>
                {done
                  ? <Check size={16} color={colors.white} strokeWidth={3} />
                  : <Text style={[styles.circleText, { color: active ? colors.white : colors.textSecondary }]}>{n}</Text>}
              </View>
              <Text style={[styles.label, { color: active ? brand : colors.textSecondary }, active && styles.labelActive]}>{label}</Text>
            </View>
          );
        })}
      </View>}
    </View>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  container: { backgroundColor: colors.background, paddingHorizontal: spacing.margin, paddingBottom: spacing.sm },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-start' },
  steps: { flexDirection: 'row', marginTop: spacing.sm },
  step: { flex: 1, alignItems: 'center' },
  // the lines sit behind the circles, level with their middle, from the centre of the first column to the centre of the last
  lines: { position: 'absolute', top: 15, left: '16.66%', right: '16.66%', height: 2, flexDirection: 'row' },
  line: { flex: 1, height: 2 },
  circle: { width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  circleOn: { backgroundColor: colors.primary },
  circleOff: { backgroundColor: colors.background, borderWidth: 1.5, borderColor: colors.borderMedium },
  circleText: { fontFamily: 'DMSans-SemiBold', fontSize: 15 },
  label: { fontFamily: 'DMSans-Medium', fontSize: 13, marginTop: 6 },
  labelActive: { fontFamily: 'DMSans-SemiBold' },
});
