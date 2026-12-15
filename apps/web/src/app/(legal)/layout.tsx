import Link from 'next/link';
import { LegalLinks } from '@/components/legal/Legal';
import { LEGAL } from '@/lib/legal';

// The frame of the public information pages (Privacy Policy, Terms of Service, Data Deletion, FAQs, About): just the name and
// a way home, no cart or shop bar. They must open for anyone (the mobile app and Meta link to them), so the "coming soon"
// gate lets them through (middleware.ts).
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="bg-surface shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="max-w-3xl mx-auto px-5 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-baseline gap-2" aria-label="Juhar home">
            <span className="font-serif text-2xl text-primary">Juhar</span>
            <span className="font-sans text-sm text-text-secondary">ଜୁହାର୍</span>
          </Link>
          <Link href="/" className="font-sans text-sm text-primary underline underline-offset-2">Back to the shop</Link>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-black/5 dark:border-white/10">
        <div className="max-w-3xl mx-auto px-5 sm:px-6 py-8 flex flex-col gap-4">
          <LegalLinks />
          <p className="font-sans text-xs text-text-secondary">© {new Date().getFullYear()} {LEGAL.businessName || LEGAL.brand}. Handwoven Sambalpuri sarees.</p>
        </div>
      </footer>
    </>
  );
}
