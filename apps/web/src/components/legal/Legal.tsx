import Link from 'next/link';
import { LEGAL, LEGAL_PAGES } from '@/lib/legal';

// The building blocks of the legal pages: a page with a title and date, section headings, paragraphs and bullet lists.
// Plain, readable text on the shop's own colours; the same look in light and dark.

export function LegalPage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <article className="max-w-3xl w-full mx-auto px-5 sm:px-6 py-10 sm:py-14">
      <h1 className="font-serif text-3xl sm:text-4xl text-text-primary">{title}</h1>
      <p className="font-sans text-sm text-text-secondary mt-3">Last updated: {LEGAL.updated}</p>
      <p className="font-sans text-base text-text-secondary leading-relaxed mt-6">{intro}</p>
      {children}
    </article>
  );
}

export function H({ children }: { children: React.ReactNode }) {
  return <h2 className="font-serif text-xl sm:text-2xl text-text-primary mt-10 mb-3">{children}</h2>;
}

export function P({ children }: { children: React.ReactNode }) {
  return <p className="font-sans text-base text-text-secondary leading-relaxed mt-3">{children}</p>;
}

export function UL({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc pl-6 mt-3 space-y-2 font-sans text-base text-text-secondary leading-relaxed marker:text-primary">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}

/** The contact block used at the end of each page: only the details that are filled in are printed. */
export function ContactBlock({ heading = 'Contact us' }: { heading?: string }) {
  return (
    <>
      <H>{heading}</H>
      <div className="font-sans text-base text-text-secondary leading-relaxed mt-3">
        <p className="text-text-primary font-medium">{LEGAL.businessName || LEGAL.brand}</p>
        {LEGAL.address && <p>{LEGAL.address}</p>}
        <p>
          Email: <a className="text-primary underline" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
        </p>
        {LEGAL.phone && <p>Phone: {LEGAL.phone}</p>}
        <p className="mt-3">
          <span className="text-text-primary font-medium">Grievance Officer:</span>{' '}
          {LEGAL.grievanceOfficer ? `${LEGAL.grievanceOfficer}, ` : 'The Grievance Officer, '}
          {LEGAL.brand}. Write to us at the email above with the subject “Grievance”; we will acknowledge your complaint within 48 hours and aim to resolve it within {LEGAL.requestDays} days.
        </p>
      </div>
    </>
  );
}

/** The FAQ, About and the three legal pages, linked to each other at the foot of every one */
export function LegalLinks() {
  return (
    <nav aria-label="Information and legal pages" className="flex flex-wrap gap-x-6 gap-y-2 font-sans text-sm">
      {LEGAL_PAGES.map((p) => (
        <Link key={p.href} href={p.href} className="text-primary underline underline-offset-2">{p.label}</Link>
      ))}
    </nav>
  );
}
