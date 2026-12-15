// The facts the legal pages (Privacy Policy, Terms of Service, Data Deletion) quote. One place, so a change is made once.
// Anything left empty is simply not printed. Fill in the business details here before launch:
//   businessName      the registered name of the business, e.g. "Juhar Handlooms Private Limited" (or the proprietor's name)
//   address           the registered / principal place of business
//   grievanceOfficer  the person who answers complaints about personal data (Indian law asks for a name and an email)
//   phone             a number customers can call, if you want one shown
export const LEGAL = {
  brand: 'Juhar',
  website: 'https://juhar.co.in',
  email: 'hello@juhar.co.in',
  businessName: '',
  address: '',
  grievanceOfficer: '',
  phone: '',
  /** When the three pages were last changed. Change it whenever their text changes. */
  updated: '15 December 2026',
  /** How long we aim to take to act on a request about personal data, in days */
  requestDays: 30,
  /** How many days after delivery a saree can be returned */
  returnDays: 7,
} as const;

export const LEGAL_PAGES = [
  { href: '/faq', label: 'FAQs' },
  { href: '/about', label: 'About' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms of Service' },
  { href: '/data-deletion', label: 'Delete my data' },
] as const;

/** The mailto link on the Data Deletion page: the subject and the first lines of the email are already filled in. */
export function deletionMailto(): string {
  const subject = 'Delete my Juhar account';
  const body = [
    'Hello Juhar,',
    '',
    'Please delete my account and the personal data linked to it.',
    '',
    'My registered mobile number: +91 ',
    'My name (optional): ',
  ].join('\n');
  return `mailto:${LEGAL.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
