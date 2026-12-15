import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput, Linking,
  ActivityIndicator, ScrollView, Alert, Platform, RefreshControl, Switch, useWindowDimensions,
} from 'react-native';
import {
  User, MapPin, Heart, Package, HelpCircle, Headphones, Pencil, ShieldCheck, Trash2,
  LogOut, ChevronRight, FileText, ArrowRight, Moon,
} from 'lucide-react-native';
import { useTheme, type ColorPalette, spacing, borderRadius } from '../theme';
import { useTabBarOffset } from '../navigation/useTabBarOffset';
import { useTopPadding } from '../utils/safeArea';
import {
  loadToken,
  requestOtp,
  verifyOtp,
  clearTokens,
  getProfile,
  updateProfile,
  getAddresses,
  getOrders,
  referenceOf, messageOf,
  type UserProfile,
} from '../services/api';
import { useWishlist } from '../contexts/WishlistContext';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import ErrorReference from '../components/ErrorReference';
import LoadFailed from '../components/LoadFailed';
import { DONE_BAR_ID } from '../components/KeyboardDoneBar';
import AuthScreen from '../components/AuthScreen';
import LoginArt from '../components/LoginArt';
import NamasteArt from '../components/NamasteArt';
import { describeLoadFailure, isNetworkError, type LoadFailure } from '../services/loadFailure';
import { FadeInUp } from '../components/AnimatedUI';
import AccountCardBackdrop from '../components/AccountCardBackdrop';
import IkatMotif from '../components/IkatMotif';
import { formatPhone, initialsOf } from '../utils/formatPhone';
import { syncLocalCartToServer } from '../services/localCart';
import { resendAvailableAt, secondsLeft, resendLabel } from '../services/resend';
import { useOnMount } from '../utils/hooks';
import { legalUrl, type LegalPage } from '../services/legalLinks';
import type { ScreenNavigation } from '../navigation/types';

// shown at the bottom of the Account screen
const APP_VERSION: string = require('../../app.json').expo.version;

type Screen = 'loading' | 'loadFailed' | 'login' | 'otp' | 'profile' | 'editName';

export default function ProfileScreen() {
  const navigation = useNavigation<ScreenNavigation>();
  const { colors, isDark, toggleTheme } = useTheme();
  const tabOffset = useTabBarOffset();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const topPad = useTopPadding(36);
  const { width: windowWidth } = useWindowDimensions();
  // the legal pages are on the website: open them in the phone's browser
  const openLegal = (page: LegalPage) => { Linking.openURL(legalUrl(page, process.env.EXPO_PUBLIC_WEB_URL)).catch(() => {}); };

  const [screen, setScreen] = useState<Screen>('loading');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [editName, setEditName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [errorRef, setErrorRef] = useState(''); // the API's reference for the failed request
  const [failure, setFailure] = useState<LoadFailure | null>(null); // why the account could not be read at start
  const [resendAt, setResendAt] = useState(0);   // when "Resend code" works again (ms)
  const [now, setNow] = useState(() => Date.now());
  const [resending, setResending] = useState(false);
  const [resentNote, setResentNote] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [orderCount, setOrderCount] = useState(0);
  const [addressCount, setAddressCount] = useState(0);
  const { total: savedCount, refreshWishlist } = useWishlist();
  // the Saved count is read again whenever this screen comes into view
  useFocusEffect(useCallback(() => { refreshWishlist(); }, [refreshWishlist]));

  // read the saved login once, when the screen first opens
  useOnMount(() => { checkAuth(); });

  // tick once a second while the code screen counts down to "Resend code"
  const resendLeft = secondsLeft(resendAt, now);
  useEffect(() => {
    if (screen !== 'otp' || resendLeft <= 0) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [screen, resendLeft]);

  const checkAuth = async () => {
    const hasToken = await loadToken();
    if (hasToken) {
      try {
        const p = await getProfile();
        setProfile(p);
        setFailure(null);
        setScreen('profile');
        // Fetch counts
        fetchCounts();
      } catch (err) {
        // No signal is not a logout: keep the login and offer to try again. (A rejected login is already cleared by
        // the API client when it fails to refresh.)
        if (isNetworkError(err)) { setFailure(describeLoadFailure(err)); setScreen('loadFailed'); return; }
        await clearTokens();
        setScreen('login');
      }
    } else {
      setScreen('login');
    }
  };

  const fetchCounts = async () => {
    try {
      // limit 1: only the total is needed, and it counts every order, not just the first page
      const [orders, addrs] = await Promise.all([getOrders({ limit: 1 }), getAddresses()]);
      setOrderCount(orders.total);
      setAddressCount(addrs.length);
    } catch {}
  };

  const handleRequestOtp = async () => {
    const fullPhone = '+91' + phone;
    setBusy(true);
    setError(''); setErrorRef('');
    try {
      await requestOtp(fullPhone);
      const t = Date.now(); setNow(t); setResendAt(resendAvailableAt(t)); setResentNote(false);
      setScreen('otp');
    } catch (err) {
      setError(messageOf(err, 'Failed to send OTP'));
      setErrorRef(referenceOf(err));
    } finally {
      setBusy(false);
    }
  };

  // Ask for another code for the same number (after the wait). The old code stops working when the new one is sent.
  const handleResendOtp = async () => {
    if (resending || secondsLeft(resendAt, Date.now()) > 0) return;
    setResending(true); setError(''); setErrorRef(''); setResentNote(false);
    try {
      await requestOtp('+91' + phone);
      const t = Date.now(); setNow(t); setResendAt(resendAvailableAt(t));
      setOtp(''); setResentNote(true);
    } catch (err) {
      setError(messageOf(err, 'Could not send a new code'));
      setErrorRef(referenceOf(err));
    } finally {
      setResending(false);
    }
  };

  const handleVerifyOtp = async () => {
    const fullPhone = '+91' + phone;
    setBusy(true);
    setError(''); setErrorRef('');
    try {
      const result = await verifyOtp(fullPhone, otp);
      // Sync guest cart to server after login
      await syncLocalCartToServer().catch(() => {});
      const p = await getProfile();
      setProfile(p);
      fetchCounts();
      if (result.isNewUser || !p.name) {
        setEditName('');
        setScreen('editName');
      } else {
        setScreen('profile');
      }
    } catch (err) {
      setError(messageOf(err, 'Invalid OTP'));
      setErrorRef(referenceOf(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveName = async () => {
    if (!editName.trim() || editName.trim().length < 2) return;
    setBusy(true);
    setError(''); setErrorRef('');
    try {
      const p = await updateProfile({ name: editName.trim() });
      setProfile(p);
      setScreen('profile');
    } catch (err) {
      setError(messageOf(err, 'Failed to save name'));
      setErrorRef(referenceOf(err));
    } finally {
      setBusy(false);
    }
  };

  const doLogout = async () => {
    await clearTokens();
    setProfile(null);
    setPhone('');
    setOtp('');
    setScreen('login');
  };

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to log out?')) doLogout();
    } else {
      Alert.alert('Log out', 'Are you sure you want to log out?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', style: 'destructive', onPress: doLogout },
      ]);
    }
  };

  if (screen === 'loading') {
    return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  }

  if (screen === 'loadFailed' && failure) {
    return <LoadFailed failure={failure} onRetry={async () => { setScreen('loading'); await checkAuth(); }} />;
  }

  // ── Not Logged In ──
  if (screen === 'login') {
    const artSize = Math.min(240, Math.round(windowWidth * 0.58));
    return (
      <AuthScreen onBack={() => navigation.navigate('Home')} backLabel="Back to Home">
        <LoginArt
          size={artSize}
          primary={colors.primary}
          accent={colors.accent}
          backdrop={isDark ? 'rgba(181,149,107,0.12)' : 'rgba(232,150,110,0.15)'}
          backdropInner={isDark ? 'rgba(181,149,107,0.10)' : 'rgba(255,238,228,0.9)'}
          cloth={isDark ? '#F2E6D4' : colors.white}
          phoneFill={isDark ? '#242424' : colors.white}
        />
        <Text style={styles.loginHeading} accessibilityRole="header">Welcome to JUHAR</Text>
        <Text style={styles.loginSub}>Enter your mobile number to log in or create an account.</Text>

        <View style={styles.loginField}>
          <Text style={styles.loginLabel}>Mobile Number</Text>
          <View style={styles.loginPhoneRow}>
            <Text style={styles.loginPrefix}>+91</Text>
            <View style={styles.loginPrefixLine} />
            <TextInput
              style={styles.loginPhoneInput}
              value={phone}
              onChangeText={(t) => setPhone(t.replace(/[^0-9]/g, ''))}
              onSubmitEditing={() => { if (!busy && phone.length >= 10) handleRequestOtp(); }}
              placeholder="Enter 10-digit mobile number"
              placeholderTextColor={colors.textTertiary}
              keyboardType="number-pad"
              maxLength={10}
              accessibilityLabel="Mobile number, 10 digits"
              inputAccessoryViewID={DONE_BAR_ID}
            />
          </View>
        </View>

        {error ? <Text style={styles.loginError}>{error}</Text> : null}
        <ErrorReference id={errorRef} />

        <TouchableOpacity
          style={[styles.loginBtn, (busy || phone.length < 10) && styles.disabledBtn]}
          onPress={handleRequestOtp}
          disabled={busy || phone.length < 10}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text style={styles.loginBtnText}>{busy ? 'Sending...' : 'Get OTP'}</Text>
          {!busy && <ArrowRight size={20} color={colors.white} strokeWidth={2} />}
        </TouchableOpacity>

        <Text style={styles.loginTerms}>
          By continuing, you agree to our{'\n'}
          <Text style={styles.loginTermsLink} accessibilityRole="link" onPress={() => openLegal('terms')}>Terms & Conditions</Text> and <Text style={styles.loginTermsLink} accessibilityRole="link" onPress={() => openLegal('privacy')}>Privacy Policy.</Text>
        </Text>
      </AuthScreen>
    );
  }

  // ── OTP Verify ──
  if (screen === 'otp') {
    return (
      <AuthScreen
        onBack={() => { setOtp(''); setError(''); setErrorRef(''); setScreen('login'); }}
        backLabel="Back, change number"
      >
        <Text style={styles.loginHeading} accessibilityRole="header">Verify your number</Text>
        <Text style={styles.loginSub}>
          OTP sent to{' '}
          <Text style={{ color: colors.textPrimary, fontFamily: 'DMSans-Bold' }}>+91 {phone}</Text>
        </Text>

        <View style={styles.loginField}>
          <Text style={styles.loginLabel}>OTP Code</Text>
          <TextInput
            style={styles.loginOtpInput}
            value={otp}
            onChangeText={setOtp}
            onSubmitEditing={() => { if (!busy && otp.length >= 6) handleVerifyOtp(); }}
            placeholder="123456"
            placeholderTextColor={colors.textTertiary}
            keyboardType="number-pad"
            maxLength={6}
            accessibilityLabel="OTP code, 6 digits"
            inputAccessoryViewID={DONE_BAR_ID}
            autoFocus
          />
        </View>

        {error ? <Text style={styles.loginError}>{error}</Text> : null}
        <ErrorReference id={errorRef} />

        <TouchableOpacity
          style={[styles.loginBtn, (busy || otp.length < 6) && styles.disabledBtn]}
          onPress={handleVerifyOtp}
          disabled={busy || otp.length < 6}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text style={styles.loginBtnText}>{busy ? 'Verifying...' : 'Verify'}</Text>
          {!busy && <ArrowRight size={20} color={colors.white} strokeWidth={2} />}
        </TouchableOpacity>

        {resentNote && !error ? <Text style={[styles.noteText, { marginTop: spacing.md }]} accessibilityLiveRegion="polite">New code sent.</Text> : null}

        <TouchableOpacity
          onPress={handleResendOtp}
          disabled={resending || resendLeft > 0}
          accessibilityRole="button"
          accessibilityState={{ disabled: resending || resendLeft > 0 }}
        >
          <Text style={[styles.ghostLink, (resending || resendLeft > 0) && styles.ghostLinkOff]}>{resendLabel(resendLeft, resending)}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => { setOtp(''); setError(''); setErrorRef(''); setScreen('login'); }}>
          <Text style={styles.ghostLink}>Change number</Text>
        </TouchableOpacity>
      </AuthScreen>
    );
  }

  // ── Name Capture ──
  if (screen === 'editName') {
    const artSize = Math.min(240, Math.round(windowWidth * 0.58));
    return (
      <AuthScreen onBack={() => setScreen('profile')} backLabel="Skip for now">
        <NamasteArt
          size={artSize}
          primary={colors.primary}
          deep={colors.primaryDark}
          accent={colors.accent}
          backdrop={isDark ? 'rgba(181,149,107,0.12)' : 'rgba(232,150,110,0.15)'}
          backdropInner={isDark ? 'rgba(181,149,107,0.10)' : 'rgba(255,238,228,0.9)'}
          cloth={isDark ? '#F2E6D4' : colors.white}
          skin={isDark ? '#EBD3C0' : '#FBEBDD'}
        />
        <Text style={styles.loginHeading} accessibilityRole="header">What should we call you?</Text>
        <Text style={styles.loginSub}>Let's personalise your JUHAR experience.</Text>

        <View style={styles.loginField}>
          <Text style={styles.loginLabel}>Your Name</Text>
          <View style={styles.loginPhoneRow}>
            <User size={20} color={colors.textSecondary} strokeWidth={1.5} />
            <TextInput
              style={[styles.loginPhoneInput, { marginLeft: 12 }]}
              value={editName}
              onChangeText={setEditName}
              onSubmitEditing={() => { if (!busy && editName.trim().length >= 2) handleSaveName(); }}
              placeholder="Enter your name"
              placeholderTextColor={colors.textTertiary}
              accessibilityLabel="Your name"
              autoCapitalize="words"
              autoFocus
            />
          </View>
        </View>

        {error ? <Text style={styles.loginError}>{error}</Text> : null}
        <ErrorReference id={errorRef} />

        <TouchableOpacity
          style={[styles.loginBtn, (busy || editName.trim().length < 2) && styles.disabledBtn]}
          onPress={handleSaveName}
          disabled={busy || editName.trim().length < 2}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <Text style={styles.loginBtnText}>{busy ? 'Saving...' : 'Continue'}</Text>
          {!busy && <ArrowRight size={20} color={colors.white} strokeWidth={2} />}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setScreen('profile')} accessibilityRole="button" hitSlop={{ top: 8, bottom: 8, left: 16, right: 16 }}>
          <Text style={[styles.ghostLink, styles.skipLink]}>Skip for now</Text>
        </TouchableOpacity>
      </AuthScreen>
    );
  }

  // ── Profile (logged in) ──
  const initials = initialsOf(profile?.name);
  const motifs: number[] = [];
  for (let i = 0; i < Math.ceil(windowWidth / 44) + 1; i++) motifs.push(i);
  const narrow = windowWidth < 360;           // the tiles drop their arrows and use smaller names on very narrow phones
  const brand = isDark ? '#D9A0AC' : colors.primary;      // burgundy that stays readable on the dark surfaces
  const refresh = async () => {
    setRefreshing(true);
    try { const p = await getProfile(); setProfile(p); } catch {}
    await fetchCounts();
    setRefreshing(false);
  };
  const editProfile = () => { setEditName(profile?.name || ''); setScreen('editName'); };
  const openSite = () => { Linking.openURL(legalUrl('privacy', process.env.EXPO_PUBLIC_WEB_URL).replace(/\/privacy$/, '')).catch(() => {}); };
  const openSupport = () => { Linking.openURL('mailto:hello@juhar.co.in?subject=' + encodeURIComponent('Help with my JUHAR account')).catch(() => {}); };
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  const row = (key: string, Icon: typeof User, label: string, onPress: () => void, opts?: { link?: boolean; last?: boolean }) => (
    <View key={key}>
      <TouchableOpacity style={styles.menuItem} activeOpacity={0.7} onPress={onPress} accessibilityRole={opts?.link ? 'link' : 'button'}>
        <Icon size={22} color={brand} strokeWidth={1.5} />
        <Text style={styles.menuLabel}>{label}</Text>
        <ChevronRight size={18} color={colors.textSecondary} strokeWidth={2} />
      </TouchableOpacity>
      {!opts?.last && <View style={styles.menuDivider} />}
    </View>
  );

  return (
    <View style={styles.scrollContainer}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: topPad, paddingBottom: 100 + tabOffset }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
      >
        <Text style={styles.pageTitle} accessibilityRole="header">Account</Text>

        {/* Profile card */}
        <FadeInUp delay={0} duration={500}>
        <View style={styles.profileCard}>
          <AccountCardBackdrop deep={colors.primaryDark} primary={colors.primary} radius={18} />
          <View style={styles.avatar}>
            {initials ? (
              <Text style={styles.avatarText}>{initials}</Text>
            ) : (
              <User size={28} color={colors.primaryDark} strokeWidth={2} />
            )}
          </View>
          <View style={styles.cardDivider} />
          <View style={styles.profileInfo}>
            <Text style={styles.profileName} numberOfLines={1}>{profile?.name || 'Juhar Customer'}</Text>
            <Text style={styles.profilePhone}>{formatPhone(profile?.phone)}</Text>
          </View>
          <TouchableOpacity style={styles.editBtn} onPress={editProfile} accessibilityRole="button" accessibilityLabel="Edit profile" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Pencil size={20} color={colors.white} strokeWidth={1.75} />
          </TouchableOpacity>
        </View>
        </FadeInUp>

        {/* Orders, Wishlist, Addresses */}
        <FadeInUp delay={120} duration={500}>
        <View style={styles.tilesRow}>
          {[
            { key: 'orders', Icon: Package, label: 'My Orders', sub: plural(orderCount, 'order', 'orders'), go: () => navigation.navigate('Orders') },
            { key: 'wishlist', Icon: Heart, label: 'My Wishlist', sub: plural(savedCount, 'item', 'items'), go: () => navigation.navigate('Wishlist') },
            { key: 'addresses', Icon: MapPin, label: 'Addresses', sub: `${addressCount} saved`, go: () => navigation.navigate('Addresses') },
          ].map(({ key, Icon, label, sub, go }) => (
            <TouchableOpacity key={key} style={[styles.tile, narrow && { paddingHorizontal: 9 }]} onPress={go} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={`${label}, ${sub}`}>
              <Icon size={26} color={brand} strokeWidth={1.5} />
              <Text style={[styles.tileLabel, narrow && { fontSize: 12 }]} numberOfLines={2}>{label}</Text>
              <View style={styles.tileSubRow}>
                <Text style={styles.tileSub} numberOfLines={1}>{sub}</Text>
                {!narrow && <ChevronRight size={16} color={colors.textSecondary} strokeWidth={2} />}
              </View>
            </TouchableOpacity>
          ))}
        </View>
        </FadeInUp>

        {/* Preferences */}
        <FadeInUp delay={200} duration={500}>
        <Text style={styles.sectionTitle} accessibilityRole="header">Preferences</Text>
        <View style={styles.menuCard}>
          <View style={styles.menuItem}>
            <Moon size={22} color={brand} strokeWidth={1.5} />
            <Text style={styles.menuLabel}>Dark Mode</Text>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              accessibilityLabel="Dark mode"
              trackColor={{ false: colors.surfaceMuted, true: colors.primary }}
              thumbColor={colors.white}
              {...({ activeThumbColor: colors.white } as object)}
            />
          </View>
        </View>
        </FadeInUp>

        {/* Help & Information */}
        <FadeInUp delay={280} duration={500}>
        <Text style={styles.sectionTitle} accessibilityRole="header">Help & Information</Text>
        <View style={styles.menuCard}>
          {row('faq', HelpCircle, 'FAQs', openSite, { link: true })}
          {row('help', Headphones, 'Help & Support', openSupport, { link: true })}
          {row('about', FileText, 'About JUHAR', openSite, { link: true })}
          {row('terms', FileText, 'Terms & Conditions', () => openLegal('terms'), { link: true })}
          {row('privacy', ShieldCheck, 'Privacy Policy', () => openLegal('privacy'), { link: true })}
          {row('delete', Trash2, 'Delete my account & data', () => openLegal('data-deletion'), { link: true, last: true })}
        </View>
        </FadeInUp>

        {/* Log out */}
        <FadeInUp delay={340} duration={500}>
        <TouchableOpacity style={[styles.logoutBtn, { borderColor: brand }]} onPress={handleLogout} activeOpacity={0.7} accessibilityRole="button">
          <LogOut size={22} color={brand} strokeWidth={1.75} />
          <Text style={[styles.logoutText, { color: brand }]}>Log Out</Text>
        </TouchableOpacity>
        </FadeInUp>

        <FadeInUp delay={400} duration={400}>
        <View style={styles.versionWrap}>
          <Text style={styles.versionText}>JUHAR · Version {APP_VERSION}</Text>
        </View>
        </FadeInUp>

        {/* the faint ikat border, running edge to edge under the last line */}
        <View style={styles.border} pointerEvents="none">
          {motifs.map((i) => <IkatMotif key={i} variant={i % 4} size={44} primary={colors.primary} accent={colors.accent} />)}
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ColorPalette) => StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },

  // ── Log-in screens ──
  loginHeading: { fontFamily: 'NotoSerif-Medium', fontSize: 24, lineHeight: 31, color: colors.textPrimary, marginTop: spacing.lg, textAlign: 'center' },
  loginSub: { fontFamily: 'DMSans-Regular', fontSize: 14, lineHeight: 21, color: colors.textSecondary, marginTop: 8, textAlign: 'center', maxWidth: 280 },
  loginField: { alignSelf: 'stretch', marginTop: spacing.lg },
  loginLabel: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.textPrimary, marginBottom: 8 },
  loginPhoneRow: {
    flexDirection: 'row', alignItems: 'center', height: 52, borderRadius: 14, borderWidth: 1,
    borderColor: colors.borderMedium, backgroundColor: colors.surface, paddingHorizontal: 16,
  },
  loginPrefix: { fontFamily: 'DMSans-Medium', fontSize: 15, color: colors.textPrimary },
  loginPrefixLine: { width: 1, height: 22, backgroundColor: colors.borderMedium, marginHorizontal: 14 },
  loginPhoneInput: { flex: 1, minWidth: 0, height: 50, fontFamily: 'DMSans-Regular', fontSize: 15, color: colors.textPrimary, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}) },
  loginOtpInput: {
    height: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.borderMedium, backgroundColor: colors.surface,
    textAlign: 'center', fontSize: 22, letterSpacing: 8, fontFamily: 'DMSans-SemiBold', color: colors.textPrimary,
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : {}),
  },
  loginError: { alignSelf: 'stretch', fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.error, marginTop: 10 },
  loginBtn: {
    alignSelf: 'stretch', marginTop: spacing.lg, height: 52, borderRadius: 26, backgroundColor: colors.primary,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  loginBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 15, color: colors.white },
  loginTerms: { fontFamily: 'DMSans-Regular', fontSize: 12, lineHeight: 19, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.lg },
  skipLink: { textDecorationLine: 'underline', fontFamily: 'DMSans-Medium', marginTop: spacing.lg },
  loginTermsLink: { textDecorationLine: 'underline', color: colors.textSecondary },

  // Buttons
  primaryBtn: {
    width: '100%', backgroundColor: colors.primary, borderRadius: borderRadius.md, height: 48,
    justifyContent: 'center', alignItems: 'center', marginTop: spacing.sm,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  disabledBtn: { opacity: 0.4 },
  primaryBtnText: { fontFamily: 'DMSans-SemiBold', fontSize: 14, color: colors.white },
  ghostLink: { fontFamily: 'DMSans-Regular', fontSize: 14, color: colors.primary, marginTop: spacing.md },
  ghostLinkOff: { color: colors.textTertiary },
  errorText: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.error, marginBottom: spacing.sm },
  noteText: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary, marginBottom: spacing.sm },

  // ── Account (logged in) ──
  scrollContainer: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: spacing.margin },
  border: { marginTop: spacing.lg, marginHorizontal: -spacing.margin, flexDirection: 'row', opacity: 0.4, overflow: 'hidden', height: 44 },
  pageTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 26, lineHeight: 34, color: colors.textPrimary },
  sectionTitle: { fontFamily: 'NotoSerif-Medium', fontSize: 18, lineHeight: 24, color: colors.textPrimary, marginTop: spacing.lg, marginBottom: 10 },

  // Profile card
  profileCard: {
    marginTop: spacing.md, minHeight: 92, paddingVertical: 14, paddingLeft: 14, paddingRight: 10, borderRadius: 18,
    flexDirection: 'row', alignItems: 'center',
    shadowColor: colors.primaryDark, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 10, elevation: 3,
  },
  avatar: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#FBE3CC',
    justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontFamily: 'NotoSerif-Medium', fontSize: 22, color: colors.primaryDark, letterSpacing: 0.5 },
  cardDivider: { width: 1, alignSelf: 'stretch', marginVertical: 4, marginHorizontal: 14, backgroundColor: 'rgba(255,255,255,0.28)' },
  profileInfo: { flex: 1, minWidth: 0 },
  profileName: { fontFamily: 'NotoSerif-Medium', fontSize: 20, lineHeight: 26, color: colors.white },
  profilePhone: { fontFamily: 'DMSans-Regular', fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.88)', marginTop: 2 },
  editBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },

  // Orders, Wishlist, Addresses
  tilesRow: { flexDirection: 'row', marginTop: spacing.md, gap: 10 },
  tile: {
    flex: 1, minWidth: 0, paddingVertical: 14, paddingHorizontal: 12, borderRadius: 16,
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  tileLabel: { fontFamily: 'NotoSerif-Medium', fontSize: 14, lineHeight: 20, color: colors.textPrimary, marginTop: 10 },
  tileSubRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, gap: 2 },
  tileSub: { fontFamily: 'DMSans-Regular', fontSize: 12, color: colors.textSecondary, flexShrink: 1 },

  // Lists
  menuCard: {
    borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 6, elevation: 1,
  },
  menuItem: { minHeight: 50, paddingVertical: 4, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 16 },
  menuLabel: { flex: 1, minWidth: 0, fontFamily: 'DMSans-Medium', fontSize: 15, lineHeight: 22, color: colors.textPrimary },
  menuDivider: { height: 1, backgroundColor: colors.border, marginHorizontal: 16 },

  // Log out
  logoutBtn: {
    marginTop: spacing.lg, height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: colors.primary,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12,
  },
  logoutText: { fontFamily: 'DMSans-SemiBold', fontSize: 16, color: colors.primary },

  versionWrap: { marginTop: spacing.lg, alignItems: 'center' },
  versionText: { fontFamily: 'DMSans-Regular', fontSize: 13, color: colors.textSecondary },
});
