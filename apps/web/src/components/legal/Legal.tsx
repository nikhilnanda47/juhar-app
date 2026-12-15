import Link from 'next/link';
import { Mail, type LucideIcon } from 'lucide-react';
import { LEGAL, LEGAL_PAGES } from '@/lib/legal';

// The building blocks of the legal pages: a page with a title and date, section headings, paragraphs and bullet lists.
// Plain, readable text on the shop's own colours; the same look in light and dark.

/** The round tinted tile with a line icon that opens each information page and each group of FAQs */
export function IconTile({ icon: Icon, size = 'md' }: { icon: LucideIcon; size?: 'sm' | 'md' | 'lg' }) {
  const box = size === 'lg' ? 'w-14 h-14' : size === 'sm' ? 'w-9 h-9' : 'w-11 h-11';
  return <span className={`${box} rounded-2xl bg-primary/10 text-brand flex items-center justify-center shrink-0`}><Icon size={size === 'lg' ? 28 : size === 'sm' ? 18 : 22} strokeWidth={1.5} /></span>;
}

export function LegalPage({ title, intro, icon, children }: { title: string; intro: string; icon?: LucideIcon; children: React.ReactNode }) {
  return (
    <article className="max-w-3xl w-full mx-auto px-5 sm:px-6 py-8 sm:py-12">
      <div className="flex items-center gap-4">
        {icon && <IconTile icon={icon} size="lg" />}
        <div>
          <h1 className="page-title text-[28px] sm:text-4xl leading-tight">{title}</h1>
          <span className="inline-block mt-2 px-3 py-1 rounded-full bg-accent/15 font-sans text-label-sm font-semibold text-text-secondary">Last updated: {LEGAL.updated}</span>
        </div>
      </div>
      <p className="card font-sans text-base text-text-secondary leading-relaxed mt-6">{intro}</p>
      {children}
    </article>
  );
}

export function H({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-serif text-xl sm:text-2xl text-text-primary mt-10 mb-3 flex items-center gap-3">
      <span className="w-1.5 h-6 rounded-full bg-accent shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </h2>
  );
}

export function P({ children }: { children: React.ReactNode }) {
  return <p className="font-sans text-base text-text-secondary leading-relaxed mt-3">{children}</p>;
}

// A woven diamond in front of each point, like the motifs on the saree
export const BULLET = "relative pl-6 before:content-[''] before:absolute before:left-0.5 before:top-[0.62em] before:w-2 before:h-2 before:rotate-45 before:bg-accent";

export function UL({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="mt-3 space-y-3 font-sans text-base text-text-secondary leading-relaxed">
      {items.map((item, i) => <li key={i} className={BULLET}>{item}</li>)}
    </ul>
  );
}

/** The contact block used at the end of each page: only the details that are filled in are printed. */
export function ContactBlock({ heading = 'Contact us' }: { heading?: string }) {
  return (
    <>
      <H>{heading}</H>
      <div className="card font-sans text-base text-text-secondary leading-relaxed">
        <div className="flex items-start gap-4">
          <IconTile icon={Mail} />
          <div className="min-w-0">
            <p className="text-text-primary font-medium">{LEGAL.businessName || LEGAL.brand}</p>
            {LEGAL.address && <p>{LEGAL.address}</p>}
            <p>
              Email: <a className="text-brand underline" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
            </p>
            {LEGAL.phone && <p>Phone: {LEGAL.phone}</p>}
          </div>
        </div>
        <p className="mt-4 pt-4 border-t border-border">
          <span className="text-text-primary font-medium">Grievance Officer:</span>{' '}
          {LEGAL.grievanceOfficer ? `${LEGAL.grievanceOfficer}, ` : 'The Grievance Officer, '}
          {LEGAL.brand}. Write to us at the email above with the subject “Grievance”; we will acknowledge your complaint within 48 hours and aim to resolve it within {LEGAL.requestDays} days.
        </p>
        <a href={`mailto:${LEGAL.email}`} className="btn-primary mt-5 gap-2.5 sm:inline-flex sm:w-auto"><Mail size={18} strokeWidth={1.8} /> Email us</a>
      </div>
    </>
  );
}

/** The FAQ, About and the three legal pages, linked to each other at the foot of every one */
export function LegalLinks() {
  return (
    <nav aria-label="Information and legal pages" className="flex flex-wrap gap-x-6 gap-y-2 font-sans text-sm">
      {LEGAL_PAGES.map((p) => (
        <Link key={p.href} href={p.href} className="text-brand underline underline-offset-2">{p.label}</Link>
      ))}
    </nav>
  );
}
