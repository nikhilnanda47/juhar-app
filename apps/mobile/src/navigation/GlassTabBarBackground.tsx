import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTheme } from '../theme';
import { glassMode, IVORY_LIGHT, GLASS_TINT_LIGHT, GLASS_TINT_DARK, TAB_BAR_RADIUS } from '../utils/tabBar';

// The look of the floating tab bar: frosted glass (the screen's content blurs behind it as it scrolls), with a solid ivory
// bar where blur is slow or switched off.
export default function GlassTabBarBackground() {
  const { isDark, colors } = useTheme();
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceTransparencyEnabled?.()
      .then((on) => { if (alive) setReduceTransparency(on); })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceTransparencyChanged', setReduceTransparency);
    return () => { alive = false; sub?.remove(); };
  }, []);

  const mode = glassMode(Platform.OS, reduceTransparency);
  const edge = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.07)';

  // A drop shadow needs a solid fill behind it, so only the solid bar casts one; the glass bar relies on its bright edge.
  const solidFill = isDark ? colors.surface : IVORY_LIGHT;
  const shadow = mode === 'solid' ? [styles.shadow, { backgroundColor: solidFill }] : null;

  return (
    <View style={[StyleSheet.absoluteFill, styles.clip, shadow, { borderColor: edge }]} pointerEvents="none">
      {mode === 'blur' ? (
        <>
          <BlurView
            intensity={isDark ? 50 : 70}
            tint={isDark ? 'dark' : 'light'}
            style={StyleSheet.absoluteFill}
          />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: isDark ? GLASS_TINT_DARK : GLASS_TINT_LIGHT }]} />
        </>
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: solidFill, borderRadius: TAB_BAR_RADIUS }]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { borderRadius: TAB_BAR_RADIUS, overflow: 'hidden', borderWidth: 1 },
  shadow: {
    overflow: 'visible',
    shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.12, shadowRadius: 18, elevation: 8,
  },
});
