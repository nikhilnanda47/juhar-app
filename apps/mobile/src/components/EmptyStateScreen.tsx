import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useWindowDimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Heart, ArrowRight, ArrowLeft, Plus } from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { useTopPadding } from '../utils/safeArea';
import Wordmark from './Wordmark';
import IkatMotif from './IkatMotif';
import type { ScreenNavigation } from '../navigation/types';

// The layout shared by the empty / logged-out screens of the tabs (empty Cart, Orders when logged out or with no orders):
// the wordmark with the wishlist heart, the screen's title, a picture, a heading, one line of text and one big button,
// with a faint ikat border along the bottom. The picture is passed in as `art` and told how big to be.
// A screen that was opened from another one (the Wishlist) passes `onBack`: it gets a back arrow where the others have nothing,
// and no wishlist heart (it would open the screen you are already on).
export default function EmptyStateScreen({ title, heading, message, buttonLabel, onPress, art, onBack, buttonIcon = 'arrow' }: {
  title: string;          // the screen's own name, e.g. "Cart"
  heading: string;        // e.g. "Your cart is empty"
  message: string;
  buttonLabel: string;
  onPress: () => void;
  art: (size: number) => React.ReactNode;
  onBack?: () => void;
  buttonIcon?: 'arrow' | 'plus'; // an arrow after the label (the default), or a plus before it
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const navigation = useNavigation<ScreenNavigation>();
  const tabOffset = useTabBarOffset();
  const topPad = useTopPadding(48);
  const { width, height } = useWindowDimensions();
  const artSize = Math.min(260, Math.round(width * 0.62));
  const motifs: number[] = [];
  for (let i = 0; i < Math.ceil(width / 44) + 1; i++) motifs.push(i);

  return (
    <View style={styles.container}>
      {/* a faint ikat border along the bottom, behind everything (left out on a short screen, where it would cross the button) */}
      {height >= 720 && (
        <View style={[styles.border, { bottom: tabOffset + 4 }]} pointerEvents="none">
          {motifs.map((i) => <IkatMotif key={i} variant={i % 4} size={44} primary={colors.primary} accent={colors.accent} />)}
        </View>
      )}
      <View style={[styles.topBar, { paddingTop: topPad }]}>
        <View style={styles.topSide}>
          {onBack && (
            <TouchableOpacity style={[styles.heart, styles.back]} onPress={onBack} accessibilityRole="button" accessibilityLabel="Back">
              <ArrowLeft size={24} color={colors.primary} strokeWidth={1.75} />
            </TouchableOpacity>
          )}
        </View>
        <Wordmark height={32} />
        <View style={[styles.topSide, { alignItems: 'flex-end' }]}>
          {!onBack && <TouchableOpacity
            style={styles.heart}
            onPress={() => navigation.navigate('Account', { screen: 'Wishlist' })}
            accessibilityRole="button"
            accessibilityLabel="My wishlist"
          >
            <Heart size={26} color={colors.primary} strokeWidth={1.75} />
          </TouchableOpacity>}
        </View>
      </View>
      <Text style={styles.screenTitle} accessibilityRole="header">{title}</Text>
      <View style={[styles.body, { paddingBottom: tabOffset + 24 }]}>
        {art(artSize)}
        <Text style={styles.heading}>{heading}</Text>
        <Text style={styles.message}>{message}</Text>
        <TouchableOpacity style={styles.button} onPress={onPress} activeOpacity={0.85} accessibilityRole="button">
          {buttonIcon === 'plus' && <Plus size={20} color={colors.white} strokeWidth={2} />}
          <Text style={styles.buttonText}>{buttonLabel}</Text>
          {buttonIcon === 'arrow' && <ArrowRight size={20} color={colors.white} strokeWidth={2} />}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  border: { position: 'absolute', left: 0, right: 0, height: 44, flexDirection: 'row', overflow: 'hidden', opacity: 0.16 },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.margin, paddingBottom: spacing.sm,
  },
  topSide: { width: 44 },
  heart: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-end' },
  back: { alignItems: 'flex-start' },
  screenTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 24, color: colors.textPrimary, paddingHorizontal: spacing.margin, marginTop: spacing.sm },
  body: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.margin },
  heading: { fontFamily: 'NotoSerif-Medium', fontSize: 22, lineHeight: 29, color: colors.textPrimary, marginTop: spacing.lg, textAlign: 'center' },
  message: { fontFamily: 'DMSans-Regular', fontSize: 14, lineHeight: 21, color: colors.textSecondary, marginTop: 8, textAlign: 'center', maxWidth: 260 },
  button: {
    alignSelf: 'stretch', marginTop: spacing.lg, height: 50, borderRadius: 25, backgroundColor: colors.primary,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  buttonText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.white },
});
