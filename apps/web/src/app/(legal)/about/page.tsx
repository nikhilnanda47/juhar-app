import type { Metadata } from 'next';
import Link from 'next/link';
import { H, P, UL, ContactBlock } from '@/components/legal/Legal';
import { LEGAL } from '@/lib/legal';
import { IkatBorder } from '@/components/IkatMotif';

export const metadata: Metadata = {
  title: 'About Juhar',
  description: 'Juhar sells handwoven Sambalpuri sarees from Western Odisha: what Sambalpuri ikat is, how we describe our sarees, and how ordering works.',
  alternates: { canonical: `${LEGAL.website}/about` },
};

export default function AboutPage() {
  return (
    <article className="max-w-3xl w-full mx-auto px-5 sm:px-6 py-8 sm:py-12">
      <section className="rounded-3xl overflow-hidden bg-gradient-to-br from-primary to-[#4A0E1E] text-white">
        <div className="px-6 sm:px-10 pt-10 pb-8 text-center">
          <p className="font-sans text-label-md font-semibold uppercase tracking-[0.2em] text-white/70">Handwoven in Western Odisha</p>
          <h1 className="font-serif text-4xl sm:text-5xl mt-3 text-white">About {LEGAL.brand}</h1>
          <p className="font-sans text-base sm:text-lg leading-relaxed mt-5 text-white/85 max-w-xl mx-auto">
            {LEGAL.brand} sells handwoven Sambalpuri sarees from Western Odisha, straight to your door anywhere in India.
            “Juhar” (ଜୁହାର୍) is the warm, everyday greeting of Western Odisha. It is how we would like you to be welcomed here.
          </p>
        </div>
        <IkatBorder className="h-11 opacity-90" />
      </section>

      <H>What is a Sambalpuri saree?</H>
      <P>
        A Sambalpuri saree is woven in the ikat tradition of Western Odisha, around Sambalpur, Bargarh and Sonepur. Before weaving begins,
        the threads are tied in places and dyed, so that the pattern is already in the thread. This is called <em>bandha</em>, which means “tied”.
        The weaver then lines those threads up on the loom so the motifs appear in the cloth, with the slightly soft edge that ikat is known for.
        Shells, wheels, flowers and temple borders are some of the motifs you will see.
      </P>
      <P>Because every thread is tied, dyed and lined up by hand, no two sarees are exactly alike, and one saree takes days of work.</P>

      <H>How we describe our sarees</H>
      <UL items={[
        'Every saree page says how the saree was woven (for example handloom ikat) and where it comes from. We do not call a powerloom saree handloom.',
        'We list the fabric, the length and whether a blouse piece is included.',
        'We photograph each saree as truly as we can. Small differences in colour and pattern are part of handloom, and we say so up front.',
        'Prices are in rupees and include applicable taxes. The delivery charge, if there is one, is shown before you pay.',
      ]} />

      <H>How ordering works</H>
      <UL items={[
        'Browse the collection on the website or in the app, and add a saree to your cart.',
        'Log in with your mobile number and a one-time password. There is no password to remember.',
        'Pay by cash on delivery or online. We deliver across India, usually in 5 to 7 business days.',
        <>If you are not happy, you can return a saree within {LEGAL.returnDays} days of delivery. See the <Link href="/faq" className="text-brand underline">FAQs</Link> and the <Link href="/terms" className="text-brand underline">Terms of Service</Link> for the details.</>,
      ]} />

      <H>Our promise about your information</H>
      <P>
        We ask only for what we need to deliver your order, and we do not sell your personal information. Read the{' '}
        <Link href="/privacy" className="text-brand underline">Privacy Policy</Link> for the details, and delete your account whenever you like.
      </P>

      <ContactBlock heading="Talk to us" />
    </article>
  );
}
