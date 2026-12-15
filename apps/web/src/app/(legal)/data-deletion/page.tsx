import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail, Trash2 } from 'lucide-react';
import { LegalPage, H, P, UL, ContactBlock } from '@/components/legal/Legal';
import { LEGAL, deletionMailto } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Delete your data — Juhar',
  description: 'How to ask Juhar to delete your account and the personal data linked to it, what we delete, what we must keep, and how long it takes.',
  alternates: { canonical: `${LEGAL.website}/data-deletion` },
};

export default function DataDeletionPage() {
  return (
    <LegalPage
      title="Delete your data"
      icon={Trash2}
      intro={`You can ask ${LEGAL.brand} to delete your account and the personal data linked to it at any time. This page tells you how, what happens, and what we are required to keep. It applies to the ${LEGAL.brand} website and mobile app, and to any data connected to our Meta (Facebook / WhatsApp) app. ${LEGAL.brand} does not use Facebook Login to create accounts, so we do not hold a Facebook profile for you.`}
    >
      <H>How to ask</H>
      <ol className="mt-3 space-y-3 font-sans text-base text-text-secondary leading-relaxed [counter-reset:step] [&>li]:relative [&>li]:pl-11 [&>li]:[counter-increment:step] [&>li]:before:content-[counter(step)] [&>li]:before:absolute [&>li]:before:left-0 [&>li]:before:top-0 [&>li]:before:w-8 [&>li]:before:h-8 [&>li]:before:rounded-full [&>li]:before:bg-primary [&>li]:before:text-white [&>li]:before:flex [&>li]:before:items-center [&>li]:before:justify-center [&>li]:before:text-sm [&>li]:before:font-semibold">
        <li>
          Send an email to <a className="text-brand underline" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> with the subject <strong className="text-text-primary">“Delete my Juhar account”</strong>, and the <strong className="text-text-primary">mobile number</strong> you log in with.
        </li>
        <li>
          We will confirm that the number is yours (usually by sending an OTP to it), so that nobody else can delete your account.
        </li>
        <li>
          We delete your data and email you when it is done. We aim to finish within {LEGAL.requestDays} days of confirming it is you.
        </li>
      </ol>
      <div className="mt-6">
        <a
          href={deletionMailto()}
          className="btn-primary inline-flex w-full sm:w-auto gap-2.5"
        >
          <Mail size={18} strokeWidth={1.75} /> Email us to delete my account
        </a>
      </div>
      <P>
        You can also delete parts of your data yourself, right away: remove saved addresses under Account → Addresses, and remove your wishlist items.
      </P>

      <H>What we delete</H>
      <UL items={[
        'Your account: your mobile number, name and email address.',
        'Your saved delivery addresses.',
        'Your cart and your wishlist.',
        'Your ratings and reviews (we remove them, or keep them without your name, if they help other shoppers and you agree).',
        'Your login on every device: you will be logged out.',
      ]} />

      <H>What we must keep</H>
      <P>
        The law requires us to keep the records of orders and payments we have already made, for tax and accounting purposes, for several years. For these records we keep only what is needed (the order, its items and amounts, the invoice, the payment reference, and the delivery address and name on the parcel). They are no longer linked to a live account, and we use them only to meet legal duties and to deal with a dispute or a claim. When the legal period ends, they are deleted. Our payment gateway and couriers keep their own records under their own policies.
      </P>

      <H>What happens next</H>
      <UL items={[
        'Deleting your account cannot be undone. If you want to shop with us again later, you can create a new account with the same number.',
        'If you have an order that is not delivered yet, or a return or refund still open, we will first finish that, or ask you to wait, so that you do not lose your order or refund.',
        'Backups: deleted data can remain in our backups for a short time before they are overwritten, and is not used in the meantime.',
      ]} />

      <H>Not sure, or want something else?</H>
      <P>
        You can ask us what information we hold about you, ask us to correct it, or withdraw a consent, by writing to the same email address. Read how we use personal information in our{' '}
        <Link href="/privacy" className="text-brand underline">Privacy Policy</Link>.
      </P>

      <ContactBlock />
    </LegalPage>
  );
}
