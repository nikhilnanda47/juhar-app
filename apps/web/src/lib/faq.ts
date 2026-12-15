import { LEGAL } from './legal';
import { formatPaise, type ShippingRule } from './api';

// The questions on the FAQ page. Every answer repeats something the Terms of Service or the app already says (returns window,
// delivery time, cancelling, refunds), so change both together. The delivery charge is NOT typed in here: it is read from the
// API's shipping rule, the same one that charges at checkout. If the rule cannot be read, the answer says where to see it.

export interface FaqItem {
  q: string;
  /** plain text (it is also published as structured data for search engines) */
  a: string;
  /** an optional link shown after the answer */
  more?: { href: string; label: string };
}

export interface FaqGroup {
  title: string;
  items: FaqItem[];
}

export function deliveryChargeAnswer(rule: ShippingRule | null): string {
  if (!rule || !(rule.flatPaise > 0)) {
    return 'Any delivery charge is shown in your cart, and again at checkout, before you pay. Nothing is added after that.';
  }
  const flat = formatPaise(rule.flatPaise);
  if (rule.freeAbovePaise > 0) {
    return `Delivery costs ${flat} per order, and it is free when your sarees add up to ${formatPaise(rule.freeAbovePaise)} or more. The amount is shown in your cart, and again at checkout, before you pay.`;
  }
  return `Delivery costs ${flat} per order. The amount is shown in your cart, and again at checkout, before you pay.`;
}

export function buildFaq(rule: ShippingRule | null): FaqGroup[] {
  const email = LEGAL.email;
  return [
    {
      title: 'Ordering and payment',
      items: [
        {
          q: 'How do I place an order?',
          a: 'Choose a saree, pick a colour if there is more than one, and add it to your cart. At checkout, choose or add a delivery address and a payment method, check the summary and place the order. You log in with your mobile number and a one-time password; there is no password to remember.',
        },
        {
          q: 'How can I pay?',
          a: 'You can pay by cash on delivery or online (UPI, cards, net banking and wallets). The methods you can use are shown at checkout. Online payments are handled by our payment gateway, so we never see your card or UPI details.',
        },
        {
          q: 'Is cash on delivery available?',
          a: 'Yes, at the PIN codes we deliver to. Please keep the exact amount ready for the delivery person.',
        },
        {
          q: 'Are taxes included in the price?',
          a: 'Yes. Prices are in rupees and include applicable taxes unless the page says otherwise.',
        },
        {
          q: 'I paid, but my order did not go through. What now?',
          a: 'If money was taken but the order was not placed, it is returned to you by the same method, normally within 5 to 7 working days. If it has not arrived after that, write to us with your phone number and we will look into it.',
        },
      ],
    },
    {
      title: 'Delivery',
      items: [
        {
          q: 'Where do you deliver?',
          a: 'We deliver across India. Put your PIN code in the box on a saree’s page to check before you order. We cannot deliver to army and field post offices.',
        },
        {
          q: 'How long does delivery take?',
          a: 'Usually 5 to 7 business days. This is an estimate, not a promise: weather, strikes or the courier can cause delays.',
        },
        {
          q: 'What does delivery cost?',
          a: deliveryChargeAnswer(rule),
        },
        {
          q: 'How do I track my order?',
          a: 'Open Orders in the app, or Orders on the website, and tap your order. It shows where the order is, from placed to delivered.',
        },
        {
          q: 'My parcel arrived damaged, or it is not what I ordered.',
          a: `Please open and look at your parcel when it arrives. If something is wrong, write to us within 48 hours of delivery with photos and your order number, and we will make it right.`,
        },
      ],
    },
    {
      title: 'Our sarees',
      items: [
        {
          q: 'Are your sarees really handloom?',
          a: 'Every saree page says how it was woven (for example handloom ikat) and where it comes from. We label this honestly and do not call a powerloom saree handloom.',
        },
        {
          q: 'The colour or pattern looks a little different from the photo.',
          a: 'Handloom sarees are woven by hand, so small differences in the weave, the placement of motifs, the soft blur of the ikat and the shade are normal. Colours can also look different on different screens. We take the photographs to show each saree as truly as we can.',
        },
        {
          q: 'Does the saree come with a blouse piece?',
          a: 'The saree’s page lists its fabric, length and whether a blouse piece is included. If you are not sure, write to us before you order.',
        },
        {
          q: 'How should I look after my saree?',
          a: 'As a general rule: dry-clean it, or wash it by hand in cold water with a mild detergent, on its own, for the first few washes, because ikat dyes can bleed. Do not wring or scrub it, dry it in the shade, and iron it on the reverse side at a low heat. Store it folded in a soft cotton or muslin cloth, and refold it now and then so the creases do not set. If the saree has a care label, follow that.',
        },
      ],
    },
    {
      title: 'Cancelling, returns and refunds',
      items: [
        {
          q: 'Can I cancel my order?',
          a: 'Yes, before it is dispatched. Open the order in the app or on the website and cancel it, or write to us. Once it has been dispatched it cannot be cancelled, but you can return it once it arrives. If you had paid, a cancelled order is refunded in full.',
        },
        {
          q: 'Can I return a saree?',
          a: `Yes. You can return a saree within ${LEGAL.returnDays} days of delivery if you are not happy with it. It must be unused, unwashed and unaltered (no stitching, falls, pico or blouse stitching), with its tags and in its original packaging. Write to ${email} with your order number to start a return. We cannot take back a saree that was used, washed, altered, damaged by you or returned late, or one that was made or changed specially for you.`,
          more: { href: '/terms', label: 'Read the full returns terms' },
        },
        {
          q: 'When will I get my refund?',
          a: 'After we receive and check the saree, we refund the price you paid for it, to the original payment method. It usually reaches you within 5 to 7 working days after we approve it; your bank may take a little longer. For cash on delivery orders we will ask for a UPI ID or bank account to send the refund to. The delivery charge is refunded only if the return is because we sent the wrong or a damaged item.',
        },
      ],
    },
    {
      title: 'Your account',
      items: [
        {
          q: 'How do I log in?',
          a: 'Enter your mobile number, and we send a one-time password (OTP) to it by SMS. Enter that code and you are in. There is no password.',
        },
        {
          q: 'I did not get my OTP.',
          a: 'Check that the number is right and that your phone has signal, then wait a moment and use “Resend code”. If you have asked for several codes in a short time, you will be asked to wait a few minutes before trying again.',
        },
        {
          q: 'How do I change my name or my addresses?',
          a: 'Open Account. Tap the pencil on your card to change your name, and tap Addresses to add, edit or remove an address.',
        },
        {
          q: 'How do I delete my account and my data?',
          a: 'The Data Deletion page tells you how to ask, by an email that is already filled in for you. We delete your account and the personal data linked to it, except what the law asks us to keep (such as records of past orders and invoices).',
          more: { href: '/data-deletion', label: 'How to delete your data' },
        },
      ],
    },
  ];
}

/** The same questions as structured data (schema.org FAQPage), so search engines can show them. */
export function faqStructuredData(groups: FaqGroup[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: groups.flatMap((g) => g.items).map((i) => ({
      '@type': 'Question',
      name: i.q,
      acceptedAnswer: { '@type': 'Answer', text: i.a },
    })),
  };
}
