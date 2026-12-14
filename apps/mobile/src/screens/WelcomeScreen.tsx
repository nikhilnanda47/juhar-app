import React, { useRef, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated, Image, useWindowDimensions,
  PanResponder,
} from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, type ColorPalette, spacing } from '../theme';
import { welcomePhotoUrl } from '../services/welcomeMedia';

// Everything on the screen except the picture (wordmark and Skip, headline and text, dots, button, gaps) needs about this
// much height, so the picture gets what is left: up to 1.17 times the card's width, and no less than 200 so it stays a picture.
const SPACE_AROUND_PICTURE = 390;
const PICTURE_ASPECT_MAX = 1.17;
const PICTURE_MIN = 200;

// The wordmark is the logo's JUHAR lettering with the gold vine, cut out so it sits on any background (light and dark versions).
const WORDMARK_LIGHT = require('../../assets/welcome/wordmark-light.png');
const WORDMARK_DARK = require('../../assets/welcome/wordmark-dark.png');
const WORDMARK_HEIGHT = 34;
const WORDMARK_ASPECT = 520 / 138;
// A soft band of ikat diamonds along the bottom edge, drawn in the brand colour at low strength.
const IKAT_BAND = require('../../assets/welcome/ikat-band.png');
const IKAT_ASPECT = 1170 / 200;

// The photos are loaded from the media bucket (see services/welcomeMedia.ts). Each slide's `photo` is the built-in
// placeholder shown until the bucket's photo is set up, or if it cannot be loaded.
const MEDIA_BASE = process.env.EXPO_PUBLIC_MEDIA_URL;

const SLIDES = [
  {
    headline: 'Rooted in Tradition',
    body: 'Discover the timeless beauty of Sambalpuri sarees, woven with generations of skill and heritage.',
    photo: require('../../assets/welcome/slide-1.jpg'),
    photoAlt: 'A weaver working at a handloom in Western Odisha',
  },
  {
    headline: 'A World of Sambalpuri',
    body: 'Discover a wide collection of Sambalpuri sarees, from everyday elegance to timeless festive weaves.',
    photo: require('../../assets/welcome/slide-2.jpg'),
    photoAlt: 'Folded Sambalpuri sarees in red, black, mustard and green',
  },
  {
    headline: 'Tradition at\nYour Doorstep',
    body: 'Shop your favourite Sambalpuri sarees from the comfort of your home, delivered right to your doorstep.',
    photo: require('../../assets/welcome/slide-3.jpg'),
    photoAlt: 'A woman in a Sambalpuri saree browsing on her phone at home',
  },
];

function remotePhoto(index: number, failed: boolean): { uri: string } | null {
  if (failed) return null;
  const uri = welcomePhotoUrl(index, MEDIA_BASE);
  return uri ? { uri } : null;
}

interface Props {
  onComplete: () => void;
}

export default function WelcomeScreen({ onComplete }: Props) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets(); // keep the top bar below the status bar and the button above the home bar
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  // a short phone (iPhone SE, small Android) gets a shorter picture instead of a button pushed off the screen
  const cardWidth = windowWidth - spacing.margin * 2;
  const pictureHeight = Math.max(
    PICTURE_MIN,
    Math.min(cardWidth * PICTURE_ASPECT_MAX, windowHeight - SPACE_AROUND_PICTURE - insets.top - Math.max(0, insets.bottom - 22)),
  );
  const [current, setCurrent] = useState(0);
  const [photoFailed, setPhotoFailed] = useState<boolean[]>(() => SLIDES.map(() => false));
  const fadeAnims = useRef(SLIDES.map((_, i) => new Animated.Value(i === 0 ? 1 : 0))).current;
  const textOpacity = useRef(new Animated.Value(1)).current;
  const textTranslate = useRef(new Animated.Value(0)).current;

  const goToSlide = (index: number) => {
    if (index < 0 || index >= SLIDES.length || index === current) return;
    Animated.parallel([
      Animated.timing(fadeAnims[current], { toValue: 0, duration: 500, useNativeDriver: true }),
      Animated.timing(fadeAnims[index], { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(textOpacity, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(textTranslate, { toValue: 8, duration: 150, useNativeDriver: true }),
    ]).start(() => {
      setCurrent(index);
      Animated.parallel([
        Animated.timing(textOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(textTranslate, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start();
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 20,
      onPanResponderRelease: (_, gs) => {
        if (gs.dx < -40 && current < SLIDES.length - 1) goToSlide(current + 1);
        else if (gs.dx > 40 && current > 0) goToSlide(current - 1);
      },
    })
  ).current;

  const handleNext = () => {
    if (current < SLIDES.length - 1) {
      goToSlide(current + 1);
    } else {
      onComplete();
    }
  };

  const isLast = current === SLIDES.length - 1;
  const slide = SLIDES[current];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Image
        source={IKAT_BAND}
        style={[styles.ikat, { width: windowWidth, height: windowWidth / IKAT_ASPECT, tintColor: colors.primary, opacity: isDark ? 0.14 : 0.1 }]}
        pointerEvents="none"
        accessible={false}
      />

      <View style={styles.topBar}>
        <Image
          source={isDark ? WORDMARK_DARK : WORDMARK_LIGHT}
          style={{ height: WORDMARK_HEIGHT, width: WORDMARK_HEIGHT * WORDMARK_ASPECT }}
          resizeMode="contain"
          accessibilityLabel="Juhar"
        />
        <TouchableOpacity style={styles.skipBtn} onPress={onComplete}>
          <Text style={styles.skipText}>Skip</Text>
          <ArrowRight size={18} color={colors.primary} strokeWidth={2} />
        </TouchableOpacity>
      </View>

      <View style={[styles.imageContainer, { height: pictureHeight }]} {...panResponder.panHandlers}>
        {SLIDES.map((s, i) => (
          <Animated.View
            key={i}
            style={[styles.slideVisual, { opacity: fadeAnims[i], zIndex: i === current ? 1 : 0 }]}
          >
            <Image
              source={remotePhoto(i, photoFailed[i]) ?? s.photo}
              style={styles.slidePhoto}
              resizeMode="cover"
              accessibilityLabel={s.photoAlt}
              onError={() => setPhotoFailed((prev) => prev.map((f, k) => (k === i ? true : f)))}
            />
          </Animated.View>
        ))}
      </View>

      <Animated.View style={[styles.textBlock, { opacity: textOpacity, transform: [{ translateY: textTranslate }] }]}>
        <Text style={styles.headline}>{slide.headline}</Text>
        <Text style={styles.bodyText}>{slide.body}</Text>
      </Animated.View>

      <View style={styles.dotsRow}>
        {SLIDES.map((_, i) => (
          <TouchableOpacity key={i} onPress={() => goToSlide(i)} hitSlop={{ top: 12, bottom: 12, left: 6, right: 6 }}>
            <View style={[styles.dot, i === current ? styles.dotActive : styles.dotInactive]} />
          </TouchableOpacity>
        ))}
      </View>

      <View style={[styles.ctaWrap, { paddingBottom: Math.max(24, insets.bottom + 8) }]}>
        <TouchableOpacity style={styles.ctaBtn} onPress={handleNext} activeOpacity={0.85}>
          <Text style={styles.ctaText}>{isLast ? 'Start Exploring' : 'Next'}</Text>
          <ArrowRight size={20} color={colors.white} strokeWidth={2} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.margin },
  ikat: { position: 'absolute', left: 0, bottom: 0 },

  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    height: 48, marginTop: 8, marginBottom: 8,
  },
  skipBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingLeft: 12 },
  skipText: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.primary },

  imageContainer: {
    width: '100%', // the height is set in the component (an aspect ratio together with a maximum height makes a phone shrink the width)
    borderRadius: 28, overflow: 'hidden', position: 'relative', backgroundColor: colors.placeholder,
  },
  slideVisual: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  slidePhoto: { width: '100%', height: '100%' },

  textBlock: { alignItems: 'center', marginTop: 24, paddingHorizontal: 4, minHeight: 150 },
  headline: {
    fontFamily: 'NotoSerif-Medium', fontSize: 28, lineHeight: 34,
    color: colors.textPrimary, letterSpacing: -0.3, textAlign: 'center', marginBottom: 10,
  },
  bodyText: {
    fontFamily: 'DMSans-Regular', fontSize: 16, lineHeight: 24,
    color: colors.textBrand, textAlign: 'center', maxWidth: 330,
  },

  dotsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16, marginBottom: 24 },
  dot: { height: 8, borderRadius: 4 },
  dotActive: { width: 26, backgroundColor: colors.primary },
  dotInactive: { width: 8, backgroundColor: colors.borderMedium },

  ctaWrap: { marginTop: 'auto', paddingTop: 8 },
  ctaBtn: {
    width: '100%', height: 56, borderRadius: 28, backgroundColor: colors.primary,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 6, elevation: 3,
  },
  ctaText: { fontFamily: 'DMSans-SemiBold', fontSize: 17, color: colors.white },
});
