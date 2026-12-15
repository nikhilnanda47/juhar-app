'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MapPin, Plus, Pencil, Trash2, Home, Briefcase, ArrowLeft } from 'lucide-react';
import { loadToken, getAddresses, updateAddress, deleteAddress, referenceOf, type Address, messageOf } from '@/lib/api';
import ErrorReference from '@/components/ErrorReference';
import EmptyState from '@/components/EmptyState';
import EmptyAddressesArt from '@/components/art/EmptyAddressesArt';
import { useArtColors } from '@/components/art/useArtColors';
import { useTheme } from '@/lib/theme-context';

const LABEL_ICONS: Record<string, typeof Home> = { Home, Office: Briefcase };
const MAX_ADDRESSES = 10; // the same limit the API enforces

export default function MyAddressesPage() {
  const router = useRouter();
  const { isDark } = useTheme();
  const art = useArtColors();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [errorRef, setErrorRef] = useState('');

  const reload = async () => {
    try { setAddresses(await getAddresses()); }
    catch (e) { setError(messageOf(e, 'Could not load your addresses. Please try again.')); setErrorRef(referenceOf(e)); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    if (!loadToken()) { router.push('/account'); return; }
    reload();
    // coming back from the edit or add page: read the list again
    window.addEventListener('focus', reload);
    return () => window.removeEventListener('focus', reload);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (id: string, work: () => Promise<unknown>) => {
    if (busyId) return;
    setBusyId(id); setError(''); setErrorRef('');
    try { await work(); await reload(); }
    catch (e) { setError(messageOf(e, 'Something went wrong. Please try again.')); setErrorRef(referenceOf(e)); }
    finally { setBusyId(null); }
  };

  const makeDefault = (a: Address) => run(a.id, () => updateAddress(a.id, { isDefault: true }));
  const remove = (a: Address) => {
    const what = [a.recipientName, a.line1].filter(Boolean).join(', ');
    if (!window.confirm(`Delete this address?\n\n${what}`)) return;
    run(a.id, () => deleteAddress(a.id));
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-[60vh]"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  const full = addresses.length >= MAX_ADDRESSES;

  if (addresses.length === 0 && !error) {
    return (
      <EmptyState
        art={<EmptyAddressesArt size={260} {...art} wall={isDark ? '#2A2421' : '#FFF6EE'} leaf={isDark ? '#7A6448' : '#F0C494'} />}
        heading="No saved addresses yet"
        message="Add a delivery address so checkout is quicker next time."
        buttonLabel="Add New Address"
        href="/account/addresses/new"
        buttonIcon="plus"
      />
    );
  }

  return (
    <div className="page-container py-4 lg:py-10 max-w-[900px] mx-auto">
      <Link href="/account" aria-label="Back to account" className="inline-flex w-10 h-10 items-center text-brand lg:hidden"><ArrowLeft size={24} strokeWidth={1.75} /></Link>
      <h1 className="page-title text-[24px] lg:text-headline-xl">My Addresses</h1>
      <p className="font-sans text-body-md text-text-secondary mt-0.5 mb-4">
        {addresses.length} saved. Your default address is pre-selected at checkout.
      </p>

      {error && <p className="font-sans text-body-sm text-error mb-1" role="alert">{error}</p>}
      <ErrorReference id={errorRef} className="mb-3" />

      <div className="grid gap-3 lg:grid-cols-2">
        {addresses.map((a) => {
          const LabelIcon = LABEL_ICONS[a.label] || MapPin;
          const busy = busyId === a.id;
          return (
            <div key={a.id} className={`rounded-xl border border-border bg-surface p-4 ${busy ? 'opacity-60' : ''}`} data-testid="address-card">
              <div className="flex items-center gap-3">
                <span className="icon-tile !w-9 !h-9"><LabelIcon size={18} strokeWidth={1.6} /></span>
                <span className="font-sans text-title-sm text-text-primary">{a.label}</span>
                {a.isDefault && <span className="px-2.5 py-0.5 rounded-full bg-accent/20 font-sans text-label-sm font-semibold text-text-primary">Default</span>}
              </div>
              <p className="font-sans text-title-sm text-text-primary mt-3">{a.recipientName}</p>
              <p className="font-sans text-body-sm text-text-secondary mt-0.5">{a.recipientPhone}</p>
              <p className="font-sans text-body-md text-text-secondary mt-1.5 leading-relaxed">
                {[a.line1, a.line2, a.landmark, a.city, a.state].filter(Boolean).join(', ')} – {a.pinCode}
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-border">
                <button
                  onClick={() => router.push(`/account/addresses/${a.id}`)}
                  disabled={busy}
                  className="h-9 px-4 rounded-full border-[1.5px] border-primary/60 dark:border-[#D9909F]/60 text-brand font-sans text-label-md font-semibold flex items-center gap-1.5"
                  aria-label={`Edit address for ${a.recipientName}`}
                >
                  <Pencil size={14} strokeWidth={1.7} /> Edit
                </button>
                {!a.isDefault && (
                  <button onClick={() => makeDefault(a)} disabled={busy}
                    className="h-9 px-4 rounded-full border border-border font-sans text-label-md text-text-primary">
                    Make default
                  </button>
                )}
                <button
                  onClick={() => remove(a)}
                  disabled={busy}
                  className="h-9 px-3 rounded-full font-sans text-label-md text-error hover:bg-error/10 flex items-center gap-1.5 ml-auto"
                  aria-label={`Delete address for ${a.recipientName}`}
                >
                  <Trash2 size={14} strokeWidth={1.5} /> Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <button
        onClick={() => router.push('/account/addresses/new')}
        disabled={full}
        className="w-full mt-4 h-14 rounded-xl border-2 border-dashed border-primary/40 dark:border-[#D9909F]/50 flex items-center justify-center gap-2 font-sans text-body-md font-semibold text-brand disabled:opacity-50"
      >
        <Plus size={20} strokeWidth={2} /> {full ? `You can keep up to ${MAX_ADDRESSES} addresses. Delete one to add another.` : 'Add New Address'}
      </button>
    </div>
  );
}
