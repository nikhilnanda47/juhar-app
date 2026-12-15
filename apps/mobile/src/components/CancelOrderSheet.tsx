import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, Pressable } from 'react-native';
import { ChevronDown, ShieldCheck, Check } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, type ColorPalette } from '../theme';
import CancelOrderArt from './CancelOrderArt';

export const CANCEL_REASONS = [
  'Changed my mind',
  'Ordered by mistake',
  'Found a better price elsewhere',
  'Delivery is taking too long',
  'Want to change the address, size or colour',
  'Other',
];

interface Props {
  visible: boolean;
  /** an order paid for online gets a refund; one paid on delivery has nothing to refund */
  prepaid: boolean;
  cancelling: boolean;
  error: string;
  /** keep the order: close the sheet */
  onKeep: () => void;
  /** cancel it, with the reason the customer picked (empty when they did not) */
  onConfirm: (reason: string) => void;
}

// The bottom sheet asked before an order is cancelled: an optional reason, what happens to the money, and the two buttons.
export default function CancelOrderSheet({ visible, prepaid, cancelling, error, onKeep, onConfirm }: Props) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const brand = isDark ? '#D9909F' : colors.primary;
  const tint = isDark ? 'rgba(217,144,159,0.18)' : 'rgba(139,58,74,0.10)';
  const bottomInset = useSafeAreaInsets().bottom;
  const [reason, setReason] = useState('');
  const [open, setOpen] = useState(false);

  // each time the sheet opens it starts with no reason chosen
  useEffect(() => { if (visible) { setReason(''); setOpen(false); } }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={cancelling ? undefined : onKeep}>
      <Pressable style={styles.backdrop} onPress={cancelling ? undefined : onKeep} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: Math.max(bottomInset, 16) + 8 }]}>
        <View style={styles.handle} />
        <ScrollView bounces={false} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.art}><CancelOrderArt size={90} color={brand} tint={tint} /></View>
          <Text style={styles.title} accessibilityRole="header">Cancel this order?</Text>
          <Text style={styles.body}>Are you sure you want to cancel your order? This action cannot be undone.</Text>

          <Text style={styles.label}>Reason for cancellation (optional)</Text>
          <TouchableOpacity
            style={styles.select}
            onPress={() => setOpen((o) => !o)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Reason for cancellation"
            accessibilityState={{ expanded: open }}
          >
            <Text style={[styles.selectText, !reason && styles.selectPlaceholder]} numberOfLines={1}>{reason || 'Select a reason'}</Text>
            <ChevronDown size={20} color={colors.textSecondary} style={open ? { transform: [{ rotate: '180deg' }] } : undefined} />
          </TouchableOpacity>
          {open && (
            <View style={styles.options}>
              {CANCEL_REASONS.map((r, i) => (
                <TouchableOpacity
                  key={r}
                  style={[styles.option, i > 0 && styles.optionBorder]}
                  onPress={() => { setReason(r); setOpen(false); }}
                  accessibilityRole="button"
                  accessibilityLabel={r}
                >
                  <Text style={[styles.optionText, r === reason && { color: brand }]}>{r}</Text>
                  {r === reason && <Check size={18} color={brand} strokeWidth={2.2} />}
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.refund}>
            <ShieldCheck size={30} color={colors.success} strokeWidth={1.5} />
            <View style={styles.refundDivider} />
            <View style={{ flex: 1 }}>
              {prepaid ? (
                <>
                  <Text style={styles.refundTitle}>Refund Information</Text>
                  <Text style={styles.refundBody}>The amount you paid online will be refunded to your original payment method within 5–7 business days.</Text>
                </>
              ) : (
                <>
                  <Text style={styles.refundTitle}>Nothing to refund</Text>
                  <Text style={styles.refundBody}>This is a Cash on Delivery order, so you have not paid anything yet.</Text>
                </>
              )}
            </View>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity style={styles.keepBtn} onPress={onKeep} disabled={cancelling} activeOpacity={0.85} accessibilityRole="button">
            <Text style={styles.keepText}>Keep My Order</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => onConfirm(reason)} disabled={cancelling} activeOpacity={0.85} accessibilityRole="button">
            <Text style={styles.cancelText}>{cancelling ? 'Cancelling…' : 'Yes, Cancel Order'}</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}

const createStyles = (colors: ColorPalette, isDark: boolean) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: 20, paddingTop: 10, maxHeight: '92%',
  },
  handle: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, marginBottom: 14 },
  art: { alignItems: 'center', marginBottom: 6 },
  title: { fontFamily: 'NotoSerif-Medium', fontSize: 26, color: colors.textPrimary, textAlign: 'center', marginBottom: 8 },
  body: { fontFamily: 'DMSans-Regular', fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: 'center', marginBottom: 20 },
  label: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.textPrimary, marginBottom: 8 },
  select: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8,
    height: 52, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  selectText: { flex: 1, fontFamily: 'DMSans-Regular', fontSize: 15, color: colors.textPrimary },
  selectPlaceholder: { color: colors.textSecondary },
  options: { marginTop: 6, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: 'hidden' },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 16, paddingVertical: 13 },
  optionBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  optionText: { flex: 1, fontFamily: 'DMSans-Regular', fontSize: 15, color: colors.textPrimary },
  refund: {
    flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 16, padding: 14, borderRadius: 14,
    backgroundColor: isDark ? 'rgba(61,139,99,0.15)' : 'rgba(61,139,99,0.1)',
  },
  refundDivider: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: colors.border },
  refundTitle: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.success, marginBottom: 2 },
  refundBody: { fontFamily: 'DMSans-Regular', fontSize: 13, lineHeight: 19, color: colors.textSecondary },
  error: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.error, marginTop: 12, textAlign: 'center' },
  keepBtn: { marginTop: 22, height: 54, borderRadius: 27, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  keepText: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.white },
  cancelBtn: {
    marginTop: 12, height: 54, borderRadius: 27, borderWidth: 1.5, borderColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  cancelText: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: isDark ? '#D9909F' : colors.primary },
});
