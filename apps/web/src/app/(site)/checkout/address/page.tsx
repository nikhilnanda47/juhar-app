'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, Plus, ArrowRight, Pencil, Truck, Home, Briefcase } from 'lucide-react';
import { loadToken, getAddresses, type Address } from '@/lib/api';
import { DEFAULT_DELIVERY_DAYS, formatDeliveryRange } from '@/lib/delivery-dates';
import CheckoutSteps from '@/components/CheckoutSteps';
import EmptyAddressesArt from '@/components/art/EmptyAddressesArt';
import { useTheme } from '@/lib/theme-context';
import { useArtColors } from '@/components/art/useArtColors';

const LABEL_ICONS: Record<string, typeof Home> = { Home, Office: Briefcase };

export default function SelectAddressPage() {
  const router = useRouter();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { isDark } = useTheme();
  const art = useArtColors();

  useEffect(() => {
    if (!loadToken()) { router.push('/account'); return; }
    getAddresses().then((a) => {
      setAddresses(a);
      const def = a.find(addr => addr.isDefault);
      setSelected(def?.id || a[0]?.id || null);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [router]);

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  const delivery = formatDeliveryRange(new Date(), DEFAULT_DELIVERY_DAYS.min, DEFAULT_DELIVERY_DAYS.max);

  return (
    <div className="page-container py-4 lg:py-10 max-w-[760px] mx-auto">
      <CheckoutSteps step={1} backHref="/cart" />

      <div className="text-center mb-6">
        <h1 className="page-title text-[26px] lg:text-headline-lg">Delivery Address</h1>
        <p className="font-sans text-body-md text-text-secondary mt-1">Choose where you&apos;d like your order delivered.</p>
      </div>

      {addresses.length === 0 ? (
        <div className="flex flex-col items-center text-center py-4">
          <EmptyAddressesArt size={220} {...art} wall={isDark ? '#2A2421' : '#FFF6EE'} leaf={isDark ? '#7A6448' : '#F0C494'} />
          <h2 className="page-title text-[22px] mt-5">No saved addresses yet</h2>
          <p className="font-sans text-body-md text-text-secondary mt-2">Add a delivery address to continue with your order.</p>
          <button onClick={() => router.push('/checkout/address/new')} className="btn-primary mt-6 w-full max-w-[360px] gap-2.5">
            <Plus size={20} strokeWidth={2} /> Add New Address
          </button>
        </div>
      ) : (
        <>
          <div className="mb-4">
            <span className="inline-block px-4 py-1.5 rounded-full bg-accent/15 text-text-primary font-sans text-label-md font-semibold">
              {addresses.length} saved {addresses.length === 1 ? 'address' : 'addresses'}
            </span>
          </div>

          <div className="space-y-3">
            {addresses.map((addr) => {
              const isSelected = selected === addr.id;
              const LabelIcon = LABEL_ICONS[addr.label] || MapPin;
              return (
                // a div, not a button: the card holds the Edit button, and a button cannot sit inside a button
                <div
                  key={addr.id}
                  role="radio"
                  aria-checked={isSelected}
                  tabIndex={0}
                  onClick={() => setSelected(addr.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(addr.id); } }}
                  className={`rounded-xl bg-surface p-4 cursor-pointer transition-all ${isSelected ? 'border-2 border-primary dark:border-[#D9909F]' : 'border border-border hover:border-text-tertiary'}`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 ${isSelected ? 'border-primary dark:border-[#D9909F]' : 'border-border'}`}>
                      {isSelected && <span className="w-3 h-3 rounded-full bg-primary dark:bg-[#D9909F]" />}
                    </span>
                    <span className="icon-tile !w-9 !h-9"><LabelIcon size={18} strokeWidth={1.6} /></span>
                    <span className="font-sans text-title-sm text-text-primary">{addr.label}</span>
                    {addr.isDefault && <span className="px-2.5 py-0.5 rounded-full bg-accent/20 font-sans text-label-sm font-semibold text-text-primary">Default</span>}
                    <button
                      className="ml-auto flex items-center gap-1 font-sans text-label-md font-semibold text-brand underline"
                      aria-label={`Edit address for ${addr.recipientName}`}
                      onClick={(e) => { e.stopPropagation(); router.push(`/account/addresses/${addr.id}`); }}>
                      <Pencil size={13} strokeWidth={1.8} /> Edit
                    </button>
                  </div>
                  <p className="font-sans text-title-sm text-text-primary mt-3">{addr.recipientName}</p>
                  <p className="font-sans text-body-sm text-text-secondary mt-0.5">{addr.recipientPhone}</p>
                  <p className="font-sans text-body-md text-text-secondary mt-1.5 leading-relaxed">
                    {[addr.line1, addr.line2, addr.landmark, addr.city, addr.state].filter(Boolean).join(', ')} – {addr.pinCode}
                  </p>
                  <div className="flex items-center gap-3 mt-3 pt-3 border-t border-border">
                    <span className="w-9 h-9 rounded-full bg-success/15 text-success flex items-center justify-center"><Truck size={18} strokeWidth={1.6} /></span>
                    <div>
                      <p className="font-sans text-body-sm text-text-secondary">Estimated delivery</p>
                      <p className="font-sans text-body-md font-bold text-success">{delivery}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => router.push('/checkout/address/new')}
            className="w-full mt-4 h-14 rounded-xl border-2 border-dashed border-primary/40 dark:border-[#D9909F]/50 flex items-center justify-center gap-2 font-sans text-body-md font-semibold text-brand"
          >
            <Plus size={20} strokeWidth={2} /> Add New Address
          </button>

          {selected && (
            <button onClick={() => router.push(`/checkout/review?addressId=${selected}`)} className="btn-primary w-full mt-4 gap-2.5">
              Deliver Here <ArrowRight size={20} />
            </button>
          )}
        </>
      )}
    </div>
  );
}
