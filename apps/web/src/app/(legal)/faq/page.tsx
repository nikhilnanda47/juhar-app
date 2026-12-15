import type { Metadata } from 'next';
import Link from 'next/link';
import { H } from '@/components/legal/Legal';
import { ContactBlock } from '@/components/legal/Legal';
import { getShippingRule, type ShippingRule } from '@/lib/api';
import { buildFaq, faqStructuredData } from '@/lib/faq';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'FAQs — Juhar',
  description: 'Answers about ordering, payment, delivery, our handloom sarees, cancelling, returns and refunds, and your Juhar account.',
  alternates: { canonical: `${LEGAL.website}/faq` },
};

// The delivery charge is read from the API (never typed into the page) and the page is rebuilt every 10 minutes, so a changed
// shipping rule shows up here soon after it is changed.
export const revalidate = 600;

export default async function FaqPage() {
  let rule: ShippingRule | null = null;
  try { rule = await getShippingRule({ next: { revalidate } }); } catch { rule = null; }
  const groups = buildFaq(rule);

  return (
    <article className="max-w-3xl w-full mx-auto px-5 sm:px-6 py-10 sm:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqStructuredData(groups)).replace(/</g, '\\u003c') }} />
      <h1 className="font-serif text-3xl sm:text-4xl text-text-primary">Frequently asked questions</h1>
      <p className="font-sans text-base text-text-secondary leading-relaxed mt-4">
        Quick answers about ordering, delivery, our sarees and returns. Cannot find yours? Write to{' '}
        <a className="text-primary underline" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
      </p>

      {groups.map((group) => (
        <section key={group.title} aria-labelledby={`faq-${group.title}`}>
          <H><span id={`faq-${group.title}`}>{group.title}</span></H>
          <div className="rounded-2xl bg-surface border border-black/5 dark:border-white/10 divide-y divide-black/5 dark:divide-white/10 overflow-hidden">
            {group.items.map((item) => (
              <details key={item.q} className="group">
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none px-5 py-4 font-sans text-base font-medium text-text-primary [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <svg className="shrink-0 w-5 h-5 text-primary transition-transform group-open:rotate-180" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 8 5 5 5-5" /></svg>
                </summary>
                <div className="px-5 pb-5 -mt-1 font-sans text-base text-text-secondary leading-relaxed">
                  <p>{item.a}</p>
                  {item.more && <p className="mt-3"><Link href={item.more.href} className="text-primary underline underline-offset-2">{item.more.label}</Link></p>}
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}

      <ContactBlock heading="Still need help?" />
    </article>
  );
}
