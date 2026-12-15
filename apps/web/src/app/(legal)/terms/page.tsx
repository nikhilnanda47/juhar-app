import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText } from 'lucide-react';
import { LegalPage, H, P, UL, ContactBlock } from '@/components/legal/Legal';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Terms of Service — Juhar',
  description: 'The terms for buying from Juhar on our website and mobile app: orders, prices, payment, delivery, cancellations, returns and refunds.',
  alternates: { canonical: `${LEGAL.website}/terms` },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      icon={FileText}
      intro={`These terms are the agreement between you and ${LEGAL.brand} for using our website (${LEGAL.website.replace('https://', '')}) and mobile app and for buying from us. Please read them with our Privacy Policy. By creating an account, placing an order or otherwise using ${LEGAL.brand}, you accept these terms.`}
    >
      <H>1. Who can use {LEGAL.brand}</H>
      <P>
        You must be 18 or older and able to make a legal contract in India. We deliver only within India. You are responsible for what happens under your account, so keep your phone and the OTPs we send to it to yourself.
      </P>

      <H>2. Your account</H>
      <P>
        You log in with your mobile number and a one-time password. Give us correct details (your name, your delivery address and a phone number that works), and keep them up to date, so that we can reach you and deliver. We may suspend or close an account that is used for fraud, abuse or against these terms.
      </P>

      <H>3. Our sarees</H>
      <P>
        Our sarees are woven by hand. Small differences in weave, motif placement, ikat blur and shade are part of handloom and are not defects. Colours can look different on different screens, and the photographs are our best effort to show the saree. We describe each saree’s fabric, weave, length and blouse piece as accurately as we can; if you find a description that is wrong, tell us.
      </P>

      <H>4. Prices and taxes</H>
      <P>
        All prices are in Indian rupees (₹) and include applicable taxes unless the page says otherwise. The delivery charge, if any, is shown in your cart and at checkout before you pay. We may change prices at any time, but a price changes for you only before you place an order. If we find an obvious pricing mistake, we may cancel the order and refund you in full.
      </P>

      <H>5. Placing an order</H>
      <P>
        When you place an order, you offer to buy. We accept it when we confirm it to you; until then we may decline it, for example because the saree is out of stock, we cannot deliver to your PIN code, the details look wrong or we suspect fraud. If we cancel an order we will tell you and refund anything you have paid. Adding a saree to your cart does not hold it for you.
      </P>

      <H>6. Payment</H>
      <P>
        You can pay by the methods shown at checkout, which may include cash on delivery and online payment (UPI, cards, net banking and wallets) through our payment gateway. For cash on delivery, please keep the exact amount ready. Online payments are processed by the gateway, not by us, and we never see your card or UPI details. If money is taken but the order does not go through, it will be returned to you by the same method, normally in 5 to 7 working days.
      </P>

      <H>7. Delivery</H>
      <UL items={[
        'We check whether we can deliver to your PIN code before you order. Delivery times shown (for example 5 to 7 business days) are estimates, not promises; weather, strikes or the courier can cause delays.',
        'You must give a correct address and be reachable by phone. If delivery fails because of a wrong address or because no one accepts the parcel, we may charge for re-delivery, or cancel the order and refund you less the shipping cost we paid.',
        'Please open and look at your parcel when it arrives. If it is damaged or not what you ordered, tell us within 48 hours of delivery with photos, and we will make it right.',
        'Ownership and risk pass to you when the parcel is delivered to you.',
      ]} />

      <H>8. Cancelling an order</H>
      <P>
        You can cancel an order before it is dispatched, from the order page in the app or on the website, or by writing to us. Once it has been dispatched, it can no longer be cancelled, but you may return it as described below. A cancelled order that you have paid for is refunded in full.
      </P>

      <H>9. Returns and refunds</H>
      <UL items={[
        <>You may return a saree within <strong className="text-text-primary">{LEGAL.returnDays} days of delivery</strong> if you are not happy with it.</>,
        'It must be unused, unwashed and unaltered (no stitching, falls, pico or blouse stitching), with its tags, and in its original packaging.',
        <>Start a return by writing to <a className="text-brand underline" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a> with your order number. We will arrange a pick-up where we can.</>,
        'Once we receive and check the saree, we refund the price you paid for it. The delivery charge is refunded only if the return is because we sent the wrong or a damaged item.',
        'Refunds go to the original payment method. For cash on delivery orders we will ask for a UPI ID or bank account to send the refund to. Refunds usually reach you within 5 to 7 working days after we approve them; your bank may take a little longer.',
        'We cannot take back a saree that is used, washed, altered, damaged by you, or returned late, or one that was made or changed specially for you.',
        'Small differences that are part of handloom (see section 3) are not a reason for a refund, but if you are unhappy, talk to us and we will do our best.',
      ]} />
      <P>These terms do not take away any right you have under Indian consumer law.</P>

      <H>10. Reviews and what you post</H>
      <P>
        You can review sarees you have received. Your review must be honest, be about the saree and its delivery, and be lawful: no abuse, hate, private information about others, advertising or anything copied from someone else. You keep ownership of your review, but you allow us to show it on our website and app and to use it to promote {LEGAL.brand}. We may hide or remove reviews that break these rules.
      </P>

      <H>11. Using {LEGAL.brand} properly</H>
      <P>You agree not to:</P>
      <UL items={[
        'use the service for anything unlawful or to cheat us or others;',
        'try to break into, overload, copy or reverse-engineer our website, app or systems;',
        'use bots or scripts to collect prices, photos or reviews, or to place orders;',
        'give false information or use someone else’s phone number or account.',
      ]} />

      <H>12. Our content</H>
      <P>
        The {LEGAL.brand} name, logo, photographs, text, designs and the website and app are ours or used with permission, and are protected by law. You may use them to shop with us. You may not copy, sell or publish them without our written permission.
      </P>

      <H>13. Our responsibility</H>
      <P>
        We take care to run {LEGAL.brand} well, but the website and app are provided “as is”, and we cannot promise they will always be available or free of errors. To the extent the law allows, our responsibility for any order is limited to the price you paid for it, and we are not responsible for indirect or consequential loss, or for delays or failures caused by things outside our control (such as a courier, a payment or network provider, weather or a strike). Nothing here limits responsibility that cannot be limited by law.
      </P>

      <H>14. Privacy</H>
      <P>
        How we handle your personal information is described in our <Link href="/privacy" className="text-brand underline">Privacy Policy</Link>. You can ask us to delete your account on the <Link href="/data-deletion" className="text-brand underline">Data Deletion page</Link>.
      </P>

      <H>15. Changes to these terms</H>
      <P>
        We may change these terms, for example when we add a feature or the law changes. The new version appears here with a new “Last updated” date. An order you have already placed stays under the terms that applied when you placed it. If you keep using {LEGAL.brand} after a change, you accept it.
      </P>

      <H>16. Law and disputes</H>
      <P>
        These terms are governed by the laws of India. If we cannot settle a problem by talking, it is for the courts in India that have jurisdiction to decide. Please write to us first; most problems can be solved quickly.
      </P>

      <ContactBlock heading="17. Contact and complaints" />
    </LegalPage>
  );
}
