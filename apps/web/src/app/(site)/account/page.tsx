'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  User, MapPin, Heart, Package, HelpCircle, MessageCircle, LogOut, ChevronRight, FileText, Shield, Info, Trash2, Pencil, ArrowRight, Smartphone,
} from 'lucide-react';
import {
  loadToken,
  requestOtp,
  verifyOtp,
  clearTokens,
  getProfile,
  updateProfile,
  getAddresses,
  getOrders,
  referenceOf,
  type UserProfile, messageOf } from '@/lib/api';
import { useWishlist } from '@/lib/wishlist-context';
import { readLocalCart, clearLocalCart } from '@/lib/cart-events';
import { useTheme } from '@/lib/theme-context';
import ErrorReference from '@/components/ErrorReference';
import { resendAvailableAt, secondsLeft, resendLabel } from '@/lib/resend';
import LoadFailed from '@/components/LoadFailed';
import { describeLoadFailure, isNetworkError, type LoadFailure } from '@/lib/load-failure';
import { useLatest } from '@/lib/hooks';
import LoginArt from '@/components/art/LoginArt';
import NamasteArt from '@/components/art/NamasteArt';
import { useArtColors } from '@/components/art/useArtColors';
import IkatMotif from '@/components/IkatMotif';

type Screen = 'loading' | 'loadFailed' | 'login' | 'otp' | 'profile' | 'editName';

export default function AccountPage() {
  const { isDark, toggleTheme } = useTheme();
  const art = useArtColors();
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
  const [orderCount, setOrderCount] = useState(0);
  const [addressCount, setAddressCount] = useState(0);
  const { total: wishlistCount, refreshWishlist } = useWishlist();

  // tick once a second while the code screen counts down to "Resend code"
  const resendLeft = secondsLeft(resendAt, now);
  useEffect(() => {
    if (screen !== 'otp' || resendLeft <= 0) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [screen, resendLeft]);

  const checkAuth = async () => {
    const hasToken = loadToken();
    if (hasToken) {
      try {
        setProfile(await getProfile());
        setScreen('profile');
        fetchCounts();
      } catch (e) {
        // No signal is not a logout: keep the login and offer to try again. (A rejected login is already cleared by
        // the API client when it fails to refresh.)
        if (isNetworkError(e)) { setFailure(describeLoadFailure(e)); setScreen('loadFailed'); return; }
        clearTokens(); setScreen('login');
      }
    } else setScreen('login');
  };

  const fetchCounts = async () => {
    try {
      // limit 1: only the total is needed, and it counts every order, not just the first page
      const [orders, addrs] = await Promise.all([getOrders({ limit: 1 }), getAddresses()]);
      setOrderCount(orders.total);
      setAddressCount(addrs.length);
    } catch {}
  };

  // read the saved login and the saved sarees when the page opens. (checkAuth is read through a box that always holds the
  // newest one, so this runs when refreshWishlist changes, not whenever checkAuth is recreated.)
  const startUp = useLatest(checkAuth);
  useEffect(() => { startUp.current(); refreshWishlist(); }, [refreshWishlist, startUp]);

  const handleRequestOtp = async () => {
    setBusy(true); setError(''); setErrorRef('');
    try {
      await requestOtp('+91' + phone);
      const t = Date.now(); setNow(t); setResendAt(resendAvailableAt(t)); setResentNote(false);
      setScreen('otp');
    }
    catch (e) { setError(messageOf(e, 'Failed to send OTP')); setErrorRef(referenceOf(e)); }
    finally { setBusy(false); }
  };

  // Ask for another code for the same number (after the wait). The old code stops working when the new one is sent.
  const handleResendOtp = async () => {
    if (resending || secondsLeft(resendAt, Date.now()) > 0) return;
    setResending(true); setError(''); setErrorRef(''); setResentNote(false);
    try {
      await requestOtp('+91' + phone);
      const t = Date.now(); setNow(t); setResendAt(resendAvailableAt(t));
      setOtp(''); setResentNote(true);
    } catch (e) { setError(messageOf(e, 'Could not send a new code')); setErrorRef(referenceOf(e)); }
    finally { setResending(false); }
  };

  const handleVerifyOtp = async () => {
    setBusy(true); setError(''); setErrorRef('');
    try {
      const result = await verifyOtp('+91' + phone, otp);
      // Sync local cart
      const localCart = readLocalCart();
      if (localCart.length > 0) {
        const { addToCart } = await import('@/lib/api');
        for (const item of localCart) {
          try { await addToCart(item.variantId, item.quantity); } catch {}
        }
        clearLocalCart();
      }
      const p = await getProfile(); setProfile(p);
      fetchCounts();
      if (result.isNewUser || !p.name) { setEditName(''); setScreen('editName'); }
      else setScreen('profile');
    } catch (e) { setError(messageOf(e, 'Invalid OTP')); setErrorRef(referenceOf(e)); }
    finally { setBusy(false); }
  };

  const handleSaveName = async () => {
    if (!editName.trim() || editName.trim().length < 2) return;
    setBusy(true); setError(''); setErrorRef('');
    try { const p = await updateProfile({ name: editName.trim() }); setProfile(p); setScreen('profile'); }
    catch (e) { setError(messageOf(e, 'Failed to save name')); setErrorRef(referenceOf(e)); }
    finally { setBusy(false); }
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to log out?')) {
      clearTokens(); setProfile(null); setPhone(''); setOtp(''); setScreen('login');
    }
  };

  if (screen === 'loadFailed' && failure) return <LoadFailed failure={failure} onRetry={async () => { setScreen('loading'); await checkAuth(); }} />;

  if (screen === 'loading') return <div className="flex items-center justify-center min-h-[60vh]"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  const authFrame = (children: React.ReactNode) => (
    <div className="page-container flex flex-col items-center justify-center min-h-[72vh] py-8 text-center">
      <div className="w-full max-w-[420px] flex flex-col items-center">{children}</div>
    </div>
  );
  const policyLinks = (
    <p className="font-sans text-body-sm text-text-secondary text-center mt-5 max-w-[320px]">
      By continuing, you agree to our <Link href="/terms" className="text-brand underline">Terms &amp; Conditions</Link> and <Link href="/privacy" className="text-brand underline">Privacy Policy</Link>.
    </p>
  );

  // Login
  if (screen === 'login') return authFrame(
    <>
      <LoginArt size={200} {...art} phoneFill={isDark ? '#242424' : '#FFFFFF'} />
      <h1 className="page-title text-[26px] mt-5">Welcome to JUHAR</h1>
      <p className="font-sans text-body-md text-text-secondary mt-1.5 mb-6">Enter your mobile number to log in or create an account.</p>

      <label className="self-start font-sans text-label-md font-semibold text-text-primary mb-2" htmlFor="phone">Mobile Number</label>
      <div className="w-full h-14 flex items-center rounded-xl border border-border bg-surface px-4 gap-3 focus-within:border-primary">
        <Smartphone size={20} className="text-text-tertiary shrink-0" strokeWidth={1.5} />
        <span className="font-sans text-body-lg text-text-primary font-medium">+91</span>
        <span className="w-px h-6 bg-border" />
        <input
          id="phone" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
          onKeyDown={(e) => { if (e.key === 'Enter' && phone.length === 10 && !busy) handleRequestOtp(); }}
          placeholder="Enter 10-digit mobile number" maxLength={10} autoFocus
          className="flex-1 min-w-0 bg-transparent font-sans text-body-lg text-text-primary outline-none"
        />
      </div>

      {error && <p role="alert" className="self-start font-sans text-body-sm text-error mt-2">{error}</p>}
      <ErrorReference id={errorRef} className="self-start mt-1" />

      <button className="btn-primary w-full mt-5 gap-2.5" onClick={handleRequestOtp} disabled={busy || phone.length < 10}>
        {busy ? 'Sending...' : <>Get OTP <ArrowRight size={20} /></>}
      </button>
      {policyLinks}
    </>,
  );

  // OTP
  if (screen === 'otp') return authFrame(
    <>
      <LoginArt size={160} {...art} phoneFill={isDark ? '#242424' : '#FFFFFF'} />
      <h1 className="page-title text-[26px] mt-4">Verify your number</h1>
      <p className="font-sans text-body-md text-text-secondary mt-1.5 mb-6">OTP sent to <strong className="text-text-primary">+91 {phone}</strong></p>

      <label className="self-start font-sans text-label-md font-semibold text-text-primary mb-2" htmlFor="otp">OTP Code</label>
      <input
        id="otp" type="text" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
        onKeyDown={(e) => { if (e.key === 'Enter' && otp.length === 6 && !busy) handleVerifyOtp(); }}
        placeholder="Enter 6-digit code" maxLength={6} autoFocus
        className="w-full h-14 rounded-xl border border-border bg-surface px-4 font-sans text-[22px] text-center tracking-[10px] font-semibold text-text-primary outline-none focus:border-primary placeholder:tracking-normal placeholder:text-body-lg placeholder:font-normal placeholder:text-text-tertiary"
      />

      {error && <p role="alert" className="self-start font-sans text-body-sm text-error mt-2">{error}</p>}
      <ErrorReference id={errorRef} className="self-start mt-1" />
      {resentNote && !error && <p role="status" className="self-start font-sans text-body-sm text-text-secondary mt-2">New code sent.</p>}

      <button className="btn-primary w-full mt-5 gap-2.5" onClick={handleVerifyOtp} disabled={busy || otp.length < 6}>
        {busy ? 'Verifying...' : <>Verify <ArrowRight size={20} /></>}
      </button>
      <div className="flex items-center justify-between w-full mt-5">
        <button className="font-sans text-label-md font-semibold text-brand underline disabled:text-text-tertiary disabled:no-underline"
          onClick={handleResendOtp} disabled={resending || resendLeft > 0}>
          {resendLabel(resendLeft, resending)}
        </button>
        <button className="font-sans text-label-md font-semibold text-brand underline" onClick={() => { setOtp(''); setError(''); setErrorRef(''); setScreen('login'); }}>
          Change number
        </button>
      </div>
    </>,
  );

  // Name capture
  if (screen === 'editName') return authFrame(
    <>
      <NamasteArt size={200} {...art} skin={isDark ? '#EBD3C0' : '#FBEBDD'} />
      <h1 className="page-title text-[26px] mt-5">What should we call you?</h1>
      <p className="font-sans text-body-md text-text-secondary mt-1.5 mb-6">Let&apos;s personalise your JUHAR experience.</p>

      <label className="self-start font-sans text-label-md font-semibold text-text-primary mb-2" htmlFor="name">Your Name</label>
      <div className="w-full h-14 flex items-center rounded-xl border border-border bg-surface px-4 gap-3 focus-within:border-primary">
        <User size={20} className="text-text-tertiary shrink-0" strokeWidth={1.5} />
        <input
          id="name" type="text" value={editName} onChange={(e) => setEditName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && editName.trim().length >= 2 && !busy) handleSaveName(); }}
          placeholder="Enter your name" autoFocus
          className="flex-1 min-w-0 bg-transparent font-sans text-body-lg outline-none"
        />
      </div>

      {error && <p role="alert" className="self-start font-sans text-body-sm text-error mt-2">{error}</p>}
      <ErrorReference id={errorRef} className="self-start mt-1" />

      <button className="btn-primary w-full mt-5 gap-2.5" onClick={handleSaveName} disabled={busy || editName.trim().length < 2}>
        {busy ? 'Saving...' : <>Continue <ArrowRight size={20} /></>}
      </button>
      <button className="font-sans text-label-md font-semibold text-brand underline mt-5" onClick={() => setScreen('profile')}>
        Skip for now
      </button>
    </>,
  );

  // Profile
  const initials = profile?.name ? profile.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) : '';
  const phoneShown = profile?.phone ? profile.phone.replace(/^(\+91)(\d{5})(\d{5})$/, '$1 $2 $3') : '';
  const helpMail = 'mailto:hello@juhar.co.in?subject=' + encodeURIComponent('Help with my JUHAR account');
  const rows: { Icon: typeof HelpCircle; label: string; href: string; external?: boolean }[] = [
    { Icon: HelpCircle, label: 'FAQs', href: '/faq' },
    { Icon: MessageCircle, label: 'Help & Support', href: helpMail, external: true },
    { Icon: Info, label: 'About JUHAR', href: '/about' },
    { Icon: FileText, label: 'Terms & Conditions', href: '/terms' },
    { Icon: Shield, label: 'Privacy Policy', href: '/privacy' },
    { Icon: Trash2, label: 'Delete my account & data', href: '/data-deletion' },
  ];

  return (
    <div className="page-container py-4 lg:py-10 max-w-[900px] mx-auto">
      <h1 className="page-title text-[24px] lg:text-headline-xl mb-4 lg:mb-6">Account</h1>

      {/* Profile card: burgundy gradient with a faint ikat pattern on the right */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-primary-dark to-primary p-5 flex items-center gap-4 text-white">
        <div className="absolute inset-y-0 right-0 w-1/2 opacity-[0.18] [mask-image:linear-gradient(to_left,black,transparent)] flex items-center overflow-hidden brightness-0 invert" aria-hidden>
          {[0, 1, 2, 3].map((i) => <IkatMotif key={i} variant={i % 4} size={96} />)}
        </div>
        <span className="relative w-16 h-16 rounded-full bg-[#F5D8C8] text-primary font-serif text-[24px] flex items-center justify-center shrink-0">{initials || <User size={28} />}</span>
        <span className="relative w-px self-stretch bg-white/25" />
        <div className="relative flex-1 min-w-0">
          <p className="font-serif text-[22px] truncate">{profile?.name || 'JUHAR Customer'}</p>
          <p className="font-sans text-body-md text-white/80 mt-0.5">{phoneShown}</p>
        </div>
        <button onClick={() => { setEditName(profile?.name || ''); setScreen('editName'); }} aria-label="Edit your name"
          className="relative w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10">
          <Pencil size={20} strokeWidth={1.6} />
        </button>
      </div>

      {/* Three tiles */}
      <div className="grid grid-cols-3 gap-3 mt-4">
        {[
          { href: '/orders', Icon: Package, label: 'My Orders', sub: `${orderCount} ${orderCount === 1 ? 'order' : 'orders'}` },
          { href: '/wishlist', Icon: Heart, label: 'My Wishlist', sub: `${wishlistCount} ${wishlistCount === 1 ? 'item' : 'items'}` },
          { href: '/account/addresses', Icon: MapPin, label: 'Addresses', sub: `${addressCount} saved` },
        ].map(({ href, Icon, label, sub }) => (
          <Link key={label} href={href} className="card !p-3 flex flex-col items-center gap-1.5 text-center hover:shadow-md transition-shadow">
            <Icon size={26} className="text-brand" strokeWidth={1.4} />
            <span className="font-sans text-label-md font-semibold text-text-primary leading-tight">{label}</span>
            <span className="font-sans text-label-sm text-text-secondary">{sub}</span>
          </Link>
        ))}
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start">
        <div>
          <h2 className="font-serif text-[18px] text-text-primary mt-6 mb-2">Preferences</h2>
          <div className="card !p-0">
            <button onClick={toggleTheme} className="w-full h-14 px-4 flex items-center justify-between rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary" role="switch" aria-checked={isDark} aria-label="Dark Mode">
              <span className="font-sans text-body-md text-text-primary">Dark Mode</span>
              <span className={`w-11 h-6 rounded-full relative transition-colors ${isDark ? 'bg-primary' : 'bg-surface-container-high'}`}>
                <span className={`absolute top-1 left-0 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${isDark ? 'translate-x-6' : 'translate-x-1'}`} />
              </span>
            </button>
          </div>
        </div>

        <div>
          <h2 className="font-serif text-[18px] text-text-primary mt-6 mb-2">Help &amp; Information</h2>
          <div className="card !p-0 divide-y divide-border">
            {rows.map(({ Icon, label, href, external }) => {
              const inner = (
                <>
                  <Icon size={20} className="text-brand" strokeWidth={1.5} />
                  <span className="flex-1 font-sans text-body-md text-text-primary">{label}</span>
                  <ChevronRight size={18} className="text-text-tertiary" />
                </>
              );
              return external
                ? <a key={label} href={href} className="h-14 px-4 flex items-center gap-4">{inner}</a>
                : <Link key={label} href={href} className="h-14 px-4 flex items-center gap-4">{inner}</Link>;
            })}
          </div>
        </div>
      </div>

      <button onClick={handleLogout} className="btn-outline w-full mt-6 gap-2">
        <LogOut size={20} strokeWidth={1.6} /> Log Out
      </button>
      <p className="font-sans text-body-sm text-text-tertiary text-center mt-4">JUHAR</p>
    </div>
  );
}
