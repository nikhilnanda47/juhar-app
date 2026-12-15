// Where a customer can follow a parcel. The shop's own link (when it saved one) comes first; otherwise the tracking page
// of a courier we know. null for a courier we have no page for (the screen then shows no "Track Shipment" button).
const KNOWN_COURIER_PAGES: { match: RegExp; url: string }[] = [
  { match: /india\s*post|speed\s*post/i, url: 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx' },
];

export function trackingLink(carrier: string | null | undefined, savedUrl?: string | null): string | null {
  if (savedUrl && /^https:\/\//i.test(savedUrl.trim())) return savedUrl.trim();
  const known = KNOWN_COURIER_PAGES.find((c) => c.match.test(carrier ?? ''));
  return known ? known.url : null;
}
