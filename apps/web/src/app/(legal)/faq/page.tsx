import type { Metadata } from 'next';
import Link from 'next/link';
import { ShoppingBag, Truck, Sparkles, RotateCcw, User, HelpCircle, type LucideIcon } from 'lucide-react';
import { ContactBlock, IconTile } from '@/components/legal/Legal';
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

// A small line icon for each group of questions, picked by words in the group's title (falls back to a question mark)
function groupIcon(title: string): LucideIcon {
  const t = title.toLowerCase();
  if (/deliver|ship/.test(t)) return Truck;
  if (/return|refund|cancel/.test(t)) return RotateCcw;
  if (/account|login|log in/.test(t)) return User;
  if (/saree|product|handloom|care/.test(t)) return Sparkles;
  if (/order|pay/.test(t)) return ShoppingBag;
  return HelpCircle;
}

export default async function FaqPage() {
  let rule: ShippingRule | null = null;
  try { rule = await getShippingRule({ next: { revalidate } }); } catch { rule = null; }
  const groups = buildFaq(rule);

  return (
    <article className="max-w-3xl w-full mx-auto px-5 sm:px-6 py-8 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqStructuredData(groups)).replace(/</g, '\\u003c') }} />
      <div className="flex items-center gap-4">
        <IconTile icon={HelpCircle} size="lg" />
        <h1 className="page-title text-[28px] sm:text-4xl leading-tight">Frequently asked questions</h1>
      </div>
      <p className="card font-sans text-base text-text-secondary leading-relaxed mt-6">
        Quick answers about ordering, delivery, our sarees and returns. Cannot find yours? Write to{' '}
        <a className="text-brand underline" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
      </p>

      {groups.map((group) => {
        const Icon = groupIcon(group.title);
        return (
          <section key={group.title} aria-labelledby={`faq-${group.title}`} className="mt-10">
            <h2 className="flex items-center gap-3 font-serif text-xl sm:text-2xl text-text-primary mb-4">
              <IconTile icon={Icon} size="sm" />
              <span id={`faq-${group.title}`}>{group.title}</span>
            </h2>
            <div className="space-y-3">
              {group.items.map((item) => (
                <details key={item.q} className="group rounded-2xl bg-surface border border-border open:border-primary/50 dark:open:border-[#D9909F]/50 transition-colors">
                  <summary className="flex items-center justify-between gap-4 cursor-pointer list-none px-5 py-4 font-sans text-base font-medium text-text-primary rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
                    <span>{item.q}</span>
                    <span className="shrink-0 w-8 h-8 rounded-full bg-primary/10 text-brand flex items-center justify-center">
                      <svg className="w-4 h-4 transition-transform group-open:rotate-180" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 8 5 5 5-5" /></svg>
                    </span>
                  </summary>
                  <div className="px-5 pb-5 -mt-1 font-sans text-base text-text-secondary leading-relaxed">
                    <p>{item.a}</p>
                    {item.more && <p className="mt-3"><Link href={item.more.href} className="text-brand underline underline-offset-2">{item.more.label}</Link></p>}
                  </div>
                </details>
              ))}
            </div>
          </section>
        );
      })}

      <ContactBlock heading="Still need help?" />
    </article>
  );
}
