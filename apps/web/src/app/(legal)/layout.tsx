import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import SiteFooter from '@/components/SiteFooter';
import Wordmark from '@/components/Wordmark';

// The frame of the public information pages (Privacy Policy, Terms of Service, Data Deletion, FAQs, About): the wordmark and a
// way back to the shop, no cart or shop bar. They must open for anyone (the mobile app and Meta link to them), so the "coming soon"
// gate lets them through (middleware.ts).
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-30 bg-background/90 backdrop-blur border-b border-border">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-10 h-16 flex items-center justify-between">
          <Link href="/" aria-label="Back to the shop" className="w-10 h-10 -ml-2 flex items-center justify-center text-brand sm:hidden"><ArrowLeft size={24} strokeWidth={1.75} /></Link>
          <Wordmark href="/" height={34} />
          <Link href="/" className="hidden sm:inline-flex h-10 items-center px-5 rounded-full border-[1.5px] border-primary/60 dark:border-[#D9909F]/60 font-sans text-label-md font-semibold text-brand">Back to the shop</Link>
          <span className="w-10 sm:hidden" aria-hidden="true" />
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <SiteFooter showShopLinks={false} />
    </>
  );
}
