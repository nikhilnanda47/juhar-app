import React from 'react';
import { Image } from 'react-native';
import { useTheme } from '../theme';

// The JUHAR lettering with the gold vine, cut out of the logo so it sits on any background (a light and a dark version).
const LIGHT = require('../../assets/brand/wordmark-light.png');
const DARK = require('../../assets/brand/wordmark-dark.png');
const ASPECT = 520 / 138;

export default function Wordmark({ height = 34 }: { height?: number }) {
  const { isDark } = useTheme();
  return (
    <Image
      source={isDark ? DARK : LIGHT}
      style={{ height, width: height * ASPECT }}
      resizeMode="contain"
      accessibilityLabel="Juhar"
      accessible
    />
  );
}
