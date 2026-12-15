import React, { useMemo } from 'react';
import {
  View, StyleSheet, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, useWindowDimensions, Keyboard,
} from 'react-native';
import { ArrowLeft, Sun, Moon } from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { useTopPadding } from '../utils/safeArea';
import Wordmark from './Wordmark';
import IkatMotif from './IkatMotif';
import DismissKeyboard from './DismissKeyboard';
import KeyboardDoneBar from './KeyboardDoneBar';

// The frame of the log-in screens: a back arrow, the wordmark in the middle, a light/dark switch on the right, the
// content centred below (it scrolls when the keyboard leaves too little room), and a faint ikat border along the bottom.
export default function AuthScreen({ onBack, backLabel, children }: {
  onBack: () => void;
  backLabel: string;
  children: React.ReactNode;
}) {
  const { colors, isDark, toggleTheme } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const tabOffset = useTabBarOffset();
  const topPad = useTopPadding(48);
  const { width, height } = useWindowDimensions();
  const motifs: number[] = [];
  for (let i = 0; i < Math.ceil(width / 44) + 1; i++) motifs.push(i);

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {height >= 720 && (
        <View style={[styles.border, { bottom: tabOffset + 4 }]} pointerEvents="none">
          {motifs.map((i) => <IkatMotif key={i} variant={i % 4} size={44} primary={colors.primary} accent={colors.accent} />)}
        </View>
      )}
      <View style={[styles.topBar, { paddingTop: topPad }]}>
        <TouchableOpacity
          style={styles.sideBtn}
          onPress={() => { Keyboard.dismiss(); onBack(); }}
          accessibilityRole="button"
          accessibilityLabel={backLabel}
        >
          <ArrowLeft size={24} color={colors.primary} strokeWidth={1.75} />
        </TouchableOpacity>
        <Wordmark height={32} />
        <TouchableOpacity
          style={[styles.sideBtn, { alignItems: 'flex-end' }]}
          onPress={toggleTheme}
          accessibilityRole="button"
          accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {isDark ? <Sun size={22} color={colors.textSecondary} strokeWidth={1.5} /> : <Moon size={22} color={colors.textSecondary} strokeWidth={1.5} />}
        </TouchableOpacity>
      </View>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabOffset + 24 }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <DismissKeyboard>
          <View style={styles.inner}>{children}</View>
        </DismissKeyboard>
      </ScrollView>
      <KeyboardDoneBar />
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  border: { position: 'absolute', left: 0, right: 0, height: 44, flexDirection: 'row', overflow: 'hidden', opacity: 0.16 },
  topBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.margin, paddingBottom: spacing.sm,
  },
  sideBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'flex-start' },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: spacing.margin },
  inner: { alignItems: 'center', width: '100%' },
});
