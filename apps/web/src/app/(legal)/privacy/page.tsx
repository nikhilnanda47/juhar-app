import type { Metadata } from 'next';
import Link from 'next/link';
import { Shield } from 'lucide-react';
import { LegalPage, H, P, UL, ContactBlock } from '@/components/legal/Legal';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Privacy Policy — Juhar',
  description: 'How Juhar collects, uses, shares and protects your personal information on the website and the mobile app, and the choices you have.',
  alternates: { canonical: `${LEGAL.website}/privacy` },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      icon={Shield}
      intro={`This policy explains what personal information ${LEGAL.brand} collects when you use our website (${LEGAL.website.replace('https://', '')}) and our mobile app, why we collect it, who we share it with, how long we keep it and what you can do about it. We write it to follow the Digital Personal Data Protection Act, 2023 and the Information Technology Act, 2000 and its rules. By using ${LEGAL.brand} you agree to it; if you do not agree, please do not use the service.`}
    >
      <H>1. Who we are</H>
      <P>
        {LEGAL.brand} sells handwoven Sambalpuri sarees from Western Odisha directly to customers in India. In this policy “{LEGAL.brand}”, “we”, “us” and “our” mean the business that runs the {LEGAL.brand} website, the {LEGAL.brand} mobile app and the tools our staff use to run them. For the personal information described here, we decide why and how it is used.
      </P>

      <H>2. What we collect</H>
      <P>We collect only what we need to sell and deliver sarees to you.</P>
      <UL items={[
        <><strong className="text-text-primary">Your mobile number.</strong> It is how you log in: we send a one-time password (OTP) to it. There is no password to remember.</>,
        <><strong className="text-text-primary">Your name and email address</strong>, if you give them. The name is used on your account and orders. A review you write is shown with the name on your account (or “Customer” if you have not given one).</>,
        <><strong className="text-text-primary">Delivery addresses.</strong> The recipient’s name and phone number, the address, landmark, city, district, state and PIN code. You can edit or delete saved addresses yourself.</>,
        <><strong className="text-text-primary">Your orders.</strong> What you bought, prices, delivery fees, the status of the order and delivery, cancellations, returns and refunds, and any note you add to an order.</>,
        <><strong className="text-text-primary">Payment details we receive.</strong> The payment method used (for example cash on delivery, UPI or card), the amount, the status and the payment gateway’s reference number. <strong className="text-text-primary">We never see or store your card number, UPI PIN, CVV or bank password.</strong> Online payments are handled by the payment gateway, on its own secure page.</>,
        <><strong className="text-text-primary">Things you save or write.</strong> Your cart, your wishlist, and ratings and reviews.</>,
        <><strong className="text-text-primary">Technical information.</strong> Our servers keep logs of requests (time, the page or action, a reference number, your account ID and IP address) so we can fix errors and keep the service secure. If you contact us about a problem, we may ask for the reference number shown with an error message.</>,
        <><strong className="text-text-primary">What your device stores.</strong> The website and app keep a login token, your light/dark choice and, if you add sarees to the cart before logging in, that cart, on your own device. These are needed for the service to work.</>,
        <>Messages you send us (for example by email or WhatsApp) and what is in them.</>,
      ]} />
      <P>
        We do not use advertising trackers, we do not run third-party analytics or advertising pixels today, and we do not collect your location, contacts, photos or microphone. If this changes we will update this policy first.
      </P>

      <H>3. Why we use it</H>
      <UL items={[
        'To log you in and keep your account secure (the OTP).',
        'To take, confirm, pack, ship and deliver your order, and to check that we can deliver to your PIN code.',
        'To take payment and to give refunds.',
        'To handle cancellations, returns and complaints, and to answer your questions.',
        'To send you service messages about your order, by SMS, WhatsApp or email: confirmation, dispatch, delivery and refund updates.',
        'To show the reviews you wrote, and to ask you to review a saree after it is delivered.',
        'To prevent fraud and misuse, to find and fix problems, and to improve the shop.',
        'To keep the records that tax, accounting and other laws require, and to answer lawful requests from authorities.',
      ]} />
      <P>
        We use your information because you asked us for something (consent and contract), because the law requires it, or because it is reasonably needed to run a safe shop. <strong className="text-text-primary">We do not send marketing messages without asking you first</strong>, and you can say no at any time. We do not sell your personal information.
      </P>

      <H>4. Who we share it with</H>
      <P>Only the people who need it to do their part of the job, and only what they need:</P>
      <UL items={[
        <><strong className="text-text-primary">Delivery partners (couriers).</strong> Your name, phone number and delivery address, so they can bring your order.</>,
        <><strong className="text-text-primary">Payment gateway.</strong> The order amount and the details needed to take the payment and refunds.</>,
        <><strong className="text-text-primary">SMS and messaging providers.</strong> Your mobile number and the message, to send the OTP and order updates (for example MSG91 for SMS, and Meta’s WhatsApp Business Platform for WhatsApp messages).</>,
        <><strong className="text-text-primary">Technology providers who run {LEGAL.brand} for us.</strong> They host our website, servers, database and product photos (Vercel, Railway, Supabase and Cloudflare, or providers like them). They can process your data only on our instructions and to run the service.</>,
        <><strong className="text-text-primary">Authorities and advisers.</strong> Government bodies, courts or police when the law requires, and our accountants and lawyers when needed, under a duty of confidence.</>,
        <><strong className="text-text-primary">A buyer of the business</strong>, if {LEGAL.brand} is ever sold or merged, who must keep to this policy.</>,
      ]} />

      <H>5. Where your information is kept</H>
      <P>
        Our database is in Mumbai, India. Our servers are in Singapore, our website is served through Vercel’s network and photos through Cloudflare’s network, so your information may pass through, or be processed in, countries outside India. We choose providers that use industry-standard security, and we do not send your personal information to countries the Government of India has restricted.
      </P>

      <H>6. How long we keep it</H>
      <UL items={[
        'Account details (mobile number, name, email), addresses, cart, wishlist and reviews: for as long as you have an account, and deleted when you ask us to delete your account (see section 8).',
        'OTP codes: for a few minutes only.',
        'Orders, invoices, payments, delivery and refund records: for as long as tax, accounting and consumer laws require us to keep them (several years). When your account is deleted, we keep these records but remove or detach what we can, and use them only for those legal purposes.',
        'Server logs: for a limited time, then deleted.',
      ]} />

      <H>7. How we protect it</H>
      <P>
        Connections to our website, app and servers use HTTPS. Logging in needs an OTP sent to your phone, and sessions can end by logging out. Access to customer information is limited to staff who need it, and staff sign in with their own accounts. No system is perfectly secure, so we cannot promise absolute security. If a breach affects your personal information we will tell you and the authorities as the law requires.
      </P>

      <H>8. Your choices and rights</H>
      <P>Under the Digital Personal Data Protection Act, 2023 you have the right to:</P>
      <UL items={[
        'know what personal information of yours we hold and how it is used;',
        'ask us to correct information that is wrong or incomplete (you can also edit your name and addresses in the app and on the website);',
        'ask us to erase your personal information, and to close your account;',
        'withdraw a consent you gave, as easily as you gave it (this does not undo what we did before);',
        'have your complaint heard and answered by our Grievance Officer, and to complain to the Data Protection Board of India if you are not satisfied;',
        'nominate another person to exercise these rights if you die or cannot act for yourself.',
      ]} />
      <P>
        To delete your account and data, follow the steps on our{' '}
        <Link href="/data-deletion" className="text-brand underline">Data Deletion page</Link>. For anything else, write to{' '}
        <a className="text-brand underline" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. We may need to confirm it is you (for example by an OTP to your registered number) before we act. We aim to answer within {LEGAL.requestDays} days.
      </P>

      <H>9. Children</H>
      <P>
        {LEGAL.brand} is meant for adults. You must be 18 or older to create an account and place an order. We do not knowingly collect information from children. If you think a child has given us information, tell us and we will delete it.
      </P>

      <H>10. Links to other services</H>
      <P>
        Our website or app may link to other sites (for example our Instagram page), and payment, delivery or messaging providers have their own privacy policies. We are not responsible for how they use information. If you message us on WhatsApp, Meta also processes that conversation under its own terms and privacy policy.
      </P>

      <H>11. Changes to this policy</H>
      <P>
        We may change this policy, for example when we add a feature or the law changes. We will put the new version here with a new “Last updated” date, and tell you in the app or by message if the change is important. If you keep using {LEGAL.brand} after a change, it applies to you.
      </P>

      <ContactBlock heading="12. Contact and grievances" />
    </LegalPage>
  );
}
