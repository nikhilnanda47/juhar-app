import React, { useRef, useMemo } from 'react';
import { View, StyleSheet, Animated, Easing, Image, useWindowDimensions } from 'react-native';
import { useTheme } from '../theme';
import { useOnMount } from '../utils/hooks';

interface Props {
  onFinish: () => void;
}

// How long the intro shows before the app opens.
const SPLASH_MS = 2500;
// The logo pictures carry their own background, so the screen behind them is set to the same colour (no visible edge).
const LOGO_LIGHT = require('../../assets/brand/juhar-logo-light.webp');
const LOGO_DARK = require('../../assets/brand/juhar-logo-dark.webp');
const BG_LIGHT = '#FFFFFF';
const BG_DARK = '#140B09';

const BAR_WIDTH = 132;
const BAR_HEIGHT = 3;

export default function SplashScreen({ onFinish }: Props) {
  const { colors, isDark } = useTheme();
  const { width } = useWindowDimensions();
  const logoSize = Math.min(width * 0.82, 340);
  const styles = useMemo(() => createStyles(isDark ? BG_DARK : BG_LIGHT, logoSize), [isDark, logoSize]);

  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.96)).current;
  const loaderOpacity = useRef(new Animated.Value(0)).current;
  const fill = useRef(new Animated.Value(-BAR_WIDTH)).current;

  // the intro plays once, when the app opens
  useOnMount(() => {
    Animated.parallel([
      Animated.timing(logoOpacity, { toValue: 1, duration: 900, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
      Animated.timing(logoScale, { toValue: 1, duration: 900, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
    ]).start();

    // the loading bar appears under the logo, then fills up until the app opens
    Animated.timing(loaderOpacity, { toValue: 1, duration: 500, delay: 400, useNativeDriver: true }).start();
    Animated.timing(fill, {
      toValue: 0, duration: SPLASH_MS - 300, delay: 300, useNativeDriver: true, easing: Easing.inOut(Easing.quad),
    }).start();

    const timer = setTimeout(onFinish, SPLASH_MS);
    return () => clearTimeout(timer);
  });

  return (
    <View style={styles.container}>
      <Animated.View style={{ opacity: logoOpacity, transform: [{ scale: logoScale }] }}>
        <Image
          source={isDark ? LOGO_DARK : LOGO_LIGHT}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="Juhar. A tradition worth wearing."
        />
      </Animated.View>
      <Animated.View
        style={[styles.track, { backgroundColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(107,29,42,0.12)', opacity: loaderOpacity }]}
        accessibilityRole="progressbar"
        accessibilityLabel="Loading"
      >
        <Animated.View style={[styles.fill, { backgroundColor: isDark ? colors.accent : colors.primary, transform: [{ translateX: fill }] }]} />
      </Animated.View>
    </View>
  );
}

const createStyles = (background: string, logoSize: number) => StyleSheet.create({
  container: { flex: 1, backgroundColor: background, justifyContent: 'center', alignItems: 'center', paddingBottom: 48 },
  logo: { width: logoSize, height: logoSize },
  track: { width: BAR_WIDTH, height: BAR_HEIGHT, borderRadius: BAR_HEIGHT / 2, overflow: 'hidden', marginTop: 20 },
  fill: { width: BAR_WIDTH, height: BAR_HEIGHT, borderRadius: BAR_HEIGHT / 2 },
});
