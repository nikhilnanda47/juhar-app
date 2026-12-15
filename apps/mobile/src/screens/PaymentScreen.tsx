import React, { useCallback, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { ShieldCheck, RotateCw, XCircle, Clock } from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing } from '../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTopPadding } from '../utils/safeArea';
import { useOnMount } from '../utils/hooks';
import Wordmark from '../components/Wordmark';
import ErrorReference from '../components/ErrorReference';
import RazorpayCheckout from '../components/RazorpayCheckout';
import { startPayment, verifyPayment, formatPaise, messageOf, referenceOf } from '../services/api';
import { checkoutOptionsFor, type CheckoutOptions, type CheckoutResult } from '../services/razorpay';
import type { PaymentParams, ScreenNavigation } from '../navigation/types';

interface Props {
  navigation: ScreenNavigation;
  route: { params: PaymentParams };
}

// Paying for an online-payment order. The order already exists (its stock is held for 30 minutes); this screen opens
// Razorpay's checkout, then asks the API to check the result. The order counts as paid only when the API says so.
type Phase = 'starting' | 'paying' | 'verifying' | 'dismissed' | 'failed';

export default function PaymentScreen({ navigation, route }: Props) {
  const { colors, isDark } = useTheme();
  const styles = useMemo(() => createStyles(colors, isDark), [colors, isDark]);
  const brand = isDark ? '#D9909F' : colors.primary;
  const topPad = useTopPadding(48);
  const insets = useSafeAreaInsets();
  const { order, from } = route.params;
  const [phase, setPhase] = useState<Phase>('starting');
  const [message, setMessage] = useState('');
  const [ref, setRef] = useState('');
  const [options, setOptions] = useState<CheckoutOptions | null>(null);
  const finished = useRef(false);

  const goToOrder = useCallback(() => {
    if (from === 'orders') navigation.goBack(); // back to the order page, which reads the order again
    else navigation.replace('OrderSuccess', { order: { ...order, paymentStatus: 'success' } });
  }, [from, navigation, order]);

  // The order page lives in the Orders tab. From the checkout, leave this stack and open it there with the list beneath it.
  const viewOrder = () => {
    if (from === 'orders') { navigation.goBack(); return; }
    navigation.popToTop();
    navigation.navigate('Orders', { screen: 'OrderDetail', params: { orderId: order.id }, initial: false });
  };

  const fail = (p: Phase, text: string, reference = '') => {
    setMessage(text); setRef(reference); setPhase(p); setOptions(null);
  };

  const confirm = useCallback(async (proof: Parameters<typeof verifyPayment>[0]) => {
    setPhase('verifying'); setOptions(null);
    try {
      await verifyPayment(proof);
      finished.current = true;
      goToOrder();
    } catch (err) {
      // The money may have left the account even though we could not confirm it just now
      fail('failed', `${messageOf(err, 'We could not confirm your payment.')} If money was deducted, it is returned automatically in a few days. You can also check your order in My Orders.`, referenceOf(err));
    }
  }, [goToOrder]);

  const begin = useCallback(async () => {
    setPhase('starting'); setMessage(''); setRef('');
    try {
      const start = await startPayment(order.id);
      if (start.mockPayment) { // the fake gateway of a development server has no checkout window
        await confirm(start.mockPayment);
        return;
      }
      setOptions(checkoutOptionsFor(start, colors.primary));
      setPhase('paying');
    } catch (err) {
      fail('failed', messageOf(err, 'We could not start the payment. Please try again.'), referenceOf(err));
    }
  }, [order.id, colors.primary, confirm]);

  useOnMount(() => { begin(); });

  const onResult = useCallback((result: CheckoutResult) => {
    if (finished.current) return;
    if (result.type === 'success') confirm(result.proof);
    else if (result.type === 'dismiss') fail('dismissed', 'You closed the payment window. Your order is saved and held for you for a short time.');
    else fail('failed', result.message);
  }, [confirm]);

  // On a phone the checkout fills the screen under the header; in a browser it opens as a window over the page
  if (phase === 'paying' && options && Platform.OS !== 'web') {
    // the tab bar is hidden on this screen; keep the checkout clear of the notch and the home indicator
    return (
      <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <RazorpayCheckout options={options} onResult={onResult} />
      </View>
    );
  }

  const busy = phase === 'starting' || phase === 'verifying' || phase === 'paying';
  const Icon = phase === 'dismissed' ? Clock : XCircle;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.top}><Wordmark height={32} /></View>
      {phase === 'paying' && options && Platform.OS === 'web' && <RazorpayCheckout options={options} onResult={onResult} />}
      <View style={styles.body}>
        {busy ? (
          <>
            <ActivityIndicator size="large" color={brand} />
            <Text style={styles.title} accessibilityRole="header">
              {phase === 'verifying' ? 'Confirming your payment…' : phase === 'paying' ? 'Waiting for your payment…' : 'Opening secure payment…'}
            </Text>
            <Text style={styles.sub}>Please do not close the app or press back.</Text>
          </>
        ) : (
          <>
            <Icon size={46} color={phase === 'dismissed' ? brand : colors.error} strokeWidth={1.4} />
            <Text style={styles.title} accessibilityRole="header">{phase === 'dismissed' ? 'Payment not completed' : 'Payment failed'}</Text>
            <Text style={styles.sub}>{message}</Text>
            <ErrorReference id={ref} />
            <TouchableOpacity style={styles.primaryBtn} onPress={begin} activeOpacity={0.85} accessibilityRole="button">
              <RotateCw size={18} color={colors.white} strokeWidth={1.8} />
              <Text style={styles.primaryText}>Try Again · {formatPaise(order.totalPaise)}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={viewOrder} activeOpacity={0.85} accessibilityRole="button">
              <Text style={styles.secondaryText}>View My Order</Text>
            </TouchableOpacity>
          </>
        )}
        <View style={styles.secure}>
          <ShieldCheck size={16} color={colors.success} strokeWidth={1.6} />
          <Text style={styles.secureText}>Secure payment by Razorpay · UPI, cards and netbanking</Text>
        </View>
      </View>
    </View>
  );
}

const createStyles = (colors: ColorPalette, isDark: boolean) => {
  const brand = isDark ? '#D9909F' : colors.primary;
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    top: { alignItems: 'center', paddingVertical: spacing.sm },
    body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.margin + 8, gap: 14 },
    title: { fontFamily: 'NotoSerif-Medium', fontSize: 22, lineHeight: 30, color: colors.textPrimary, textAlign: 'center' },
    sub: { fontFamily: 'DMSans-Regular', fontSize: 14, lineHeight: 21, color: colors.textSecondary, textAlign: 'center' },
    primaryBtn: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, alignSelf: 'stretch',
      height: 52, borderRadius: 27, backgroundColor: colors.primary, marginTop: 8,
    },
    primaryText: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.white },
    secondaryBtn: {
      alignSelf: 'stretch', height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center',
      borderWidth: 1.5, borderColor: brand,
    },
    secondaryText: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: brand },
    secure: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 18 },
    secureText: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary },
  });
};
