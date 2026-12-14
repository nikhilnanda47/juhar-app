import type { Metadata } from 'next';
import { Instagram, Mail } from 'lucide-react';

// The page every visitor to the website sees while the store is not open yet (see src/middleware.ts for the switch).
// Outside the (site) group on purpose: no header, cart or bottom bar, since there is nothing to shop yet.

const SITE = 'https://juhar.co.in';

export const metadata: Metadata = {
  title: 'Juhar — Handwoven Sambalpuri Sarees, Coming Soon',
  description: 'Juhar brings handwoven Sambalpuri sarees from the weavers of Western Odisha to your doorstep. Our store opens soon.',
  // Every address on the site shows this page while it is closed; only the home address is meant to be found in search
  alternates: { canonical: `${SITE}/` },
  openGraph: {
    title: 'Juhar — Coming Soon',
    description: 'Handwoven Sambalpuri sarees from the weavers of Western Odisha. Our store opens soon.',
    url: `${SITE}/`,
    siteName: 'Juhar',
    type: 'website',
    images: [{ url: `${SITE}/brand/og-juhar.jpg`, width: 1200, height: 630, alt: 'Juhar — a tradition worth wearing' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Juhar — Coming Soon',
    description: 'Handwoven Sambalpuri sarees from the weavers of Western Odisha. Our store opens soon.',
    images: [`${SITE}/brand/og-juhar.jpg`],
  },
};

// Our Instagram page. Set NEXT_PUBLIC_INSTAGRAM_URL (Vercel) to point the button somewhere else.
const INSTAGRAM_URL = process.env.NEXT_PUBLIC_INSTAGRAM_URL || 'https://www.instagram.com/juhar.official/';
const EMAIL = 'hello@juhar.co.in';

const PILLARS = [
  'Handwoven in Western Odisha',
  'Straight from the weaver',
  'Delivered to your door',
];

export default function ComingSoonPage() {
  return (
    // The logo pictures carry their own background (white, and a near-black), so the page takes the same colours
    // and the picture merges into it
    <main className="flex-1 flex flex-col items-center justify-center text-center px-6 py-12 min-h-screen bg-white dark:bg-[#140b09]">
      <div className="max-w-2xl w-full flex flex-col items-center">
        <img
          src="/brand/juhar-logo-light.webp"
          alt="Juhar — a tradition worth wearing"
          width={1000}
          height={1000}
          className="block dark:hidden w-[min(80vw,360px)] sm:w-[360px] h-auto mb-4 select-none"
          draggable={false}
        />
        <img
          src="/brand/juhar-logo-dark.webp"
          alt="Juhar — a tradition worth wearing"
          width={1000}
          height={1000}
          loading="lazy"
          className="hidden dark:block w-[min(80vw,360px)] sm:w-[360px] h-auto mb-4 select-none"
          draggable={false}
        />

        <h1 className="font-serif text-headline-lg-mobile sm:text-headline-lg text-text-primary mb-4">
          Something handwoven is on its way.
        </h1>
        <p className="font-sans text-body-lg text-text-secondary mb-8 max-w-xl">
          Juhar is the greeting of Western Odisha, offered with folded hands. We are bringing you Sambalpuri sarees
          woven by hand in the region&apos;s weaving villages. Our store opens soon.
        </p>

        <span className="inline-block rounded-full border border-accent text-accent-dark dark:text-accent px-5 py-2 font-sans text-label-md uppercase tracking-widest mb-10">
          Coming soon
        </span>

        <ul className="flex flex-col sm:flex-row sm:flex-wrap sm:justify-center items-center gap-3 sm:gap-x-8 text-body-md text-text-secondary mb-10">
          {PILLARS.map((p) => (
            <li key={p} className="flex items-center gap-2 whitespace-nowrap">
              <span aria-hidden="true" className="text-accent">&#9670;</span>
              {p}
            </li>
          ))}
        </ul>

        {INSTAGRAM_URL && (
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary px-8 mb-4"
          >
            <Instagram size={18} aria-hidden="true" />
            Follow our journey
          </a>
        )}
        <a href={`mailto:${EMAIL}`} className="inline-flex items-center gap-2 text-body-md text-text-secondary hover:text-primary">
          <Mail size={16} aria-hidden="true" />
          {EMAIL}
        </a>
      </div>

      <p className="mt-16 text-body-sm text-text-tertiary">&copy; Juhar. All rights reserved.</p>
    </main>
  );
}
