import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useTheme, type ColorPalette, spacing, borderRadius } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { submitReview, messageOf } from '../services/api';
import type { ScreenNavigation } from '../navigation/types';

type RouteParams = { slug: string; productTitle: string };

function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'center' }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <TouchableOpacity key={s} onPress={() => onChange(s)} activeOpacity={0.7} hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}>
          <Text style={{ fontSize: 44, color: s <= value ? '#F59E0B' : '#D1D5DB' }}>★</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function WriteReviewScreen() {
  const { colors } = useTheme();
  const tabOffset = useTabBarOffset();
  const navigation = useNavigation<ScreenNavigation>();
  const route = useRoute<{ key: string; name: string; params: RouteParams }>();
  const { slug, productTitle } = route.params;
  const styles = createStyles(colors);

  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) { setError('Please tap a star to rate this product.'); return; }
    setSubmitting(true);
    setError('');
    try {
      await submitReview(slug, {
        rating,
        title: title.trim() || undefined,
        body: body.trim() || undefined,
      });
      setDone(true);
    } catch (err) {
      setError(messageOf(err, 'Could not submit your review. Please try again.'));
    }
    setSubmitting(false);
  };

  if (done) {
    return (
      <View style={styles.successContainer}>
        <Text style={styles.successIcon}>🎉</Text>
        <Text style={styles.successTitle}>Thank you!</Text>
        <Text style={styles.successSub}>Your review has been submitted.</Text>
        <TouchableOpacity style={styles.doneBtn} onPress={() => navigation.goBack()} activeOpacity={0.85}>
          <Text style={styles.doneBtnText}>Done</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

        {/* Product name */}
        <Text style={styles.productName} numberOfLines={2}>{productTitle}</Text>

        {/* Stars */}
        <View style={styles.ratingSection}>
          <Text style={styles.tapLabel}>Tap to rate</Text>
          <StarPicker value={rating} onChange={setRating} />
          {rating > 0 && (
            <Text style={styles.ratingLabel}>
              {['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][rating]}
            </Text>
          )}
        </View>

        {/* Review text */}
        <View style={styles.textSection}>
          <Text style={styles.sectionLabel}>Tell us more (optional)</Text>
          <TextInput
            style={styles.titleInput}
            placeholder="Summary"
            placeholderTextColor={colors.textTertiary}
            value={title}
            onChangeText={setTitle}
            maxLength={100}
            returnKeyType="next"
          />
          <TextInput
            style={styles.bodyInput}
            placeholder="Why this rating?"
            placeholderTextColor={colors.textTertiary}
            value={body}
            onChangeText={setBody}
            maxLength={2000}
            multiline
            textAlignVertical="top"
          />
        </View>

        {!!error && <Text style={styles.error}>{error}</Text>}
      </ScrollView>

      {/* Fixed submit button */}
      <View style={[styles.footer, { marginBottom: tabOffset }]}>
        <TouchableOpacity
          style={[styles.submitBtn, (submitting || rating === 0) && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={submitting || rating === 0}
          activeOpacity={0.85}
        >
          {submitting
            ? <ActivityIndicator color="#fff" size="small" />
            : <Text style={styles.submitBtnText}>Submit Review</Text>}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 24 },

  productName: {
    fontSize: 18, fontFamily: 'DMSerif-Regular', color: colors.textPrimary,
    paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.sm,
    textAlign: 'center',
  },

  ratingSection: {
    alignItems: 'center', paddingVertical: spacing.xl,
    borderBottomWidth: 1, borderBottomColor: colors.border,
    paddingHorizontal: spacing.md,
  },
  tapLabel: { fontSize: 13, color: colors.textTertiary, fontFamily: 'DMSans-Regular', marginBottom: 16 },
  ratingLabel: { marginTop: 12, fontSize: 15, fontFamily: 'DMSans-Medium', color: '#F59E0B' },

  textSection: { paddingHorizontal: spacing.md, paddingTop: spacing.lg },
  sectionLabel: { fontSize: 13, color: colors.textSecondary, fontFamily: 'DMSans-Medium', marginBottom: 10 },
  titleInput: {
    borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md,
    paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 15, fontFamily: 'DMSans-Regular', color: colors.textPrimary,
    backgroundColor: colors.surface, marginBottom: 10,
  },
  bodyInput: {
    borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md,
    paddingHorizontal: 14, paddingTop: 12, paddingBottom: 12,
    fontSize: 15, fontFamily: 'DMSans-Regular', color: colors.textPrimary,
    backgroundColor: colors.surface, minHeight: 120,
  },

  error: { color: '#EF4444', fontSize: 13, fontFamily: 'DMSans-Regular', paddingHorizontal: spacing.md, marginTop: 8 },

  footer: {
    paddingHorizontal: spacing.md, paddingBottom: 32, paddingTop: 12,
    backgroundColor: colors.background,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  submitBtn: {
    backgroundColor: colors.primary, borderRadius: borderRadius.lg,
    paddingVertical: 14, alignItems: 'center',
  },
  submitBtnDisabled: { opacity: 0.5 },
  submitBtnText: { color: '#fff', fontSize: 16, fontFamily: 'DMSans-SemiBold' },

  successContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    padding: spacing.xl, gap: 12,
  },
  successIcon: { fontSize: 56 },
  successTitle: { fontSize: 24, fontFamily: 'DMSerif-Regular', color: colors.textPrimary },
  successSub: { fontSize: 15, color: colors.textSecondary, fontFamily: 'DMSans-Regular', textAlign: 'center' },
  doneBtn: {
    marginTop: 16, backgroundColor: colors.primary,
    borderRadius: borderRadius.lg, paddingVertical: 14, paddingHorizontal: 48,
  },
  doneBtnText: { color: '#fff', fontSize: 16, fontFamily: 'DMSans-SemiBold' },
});
