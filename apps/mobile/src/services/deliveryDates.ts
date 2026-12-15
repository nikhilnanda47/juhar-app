// "Estimated delivery: 20 – 22 Dec": the dates a delivery of N to M business days would land on, counted from a day.
// Business days are Monday to Friday (public holidays are not known here, so it is an estimate, as the screen says).

/** The delivery time shown before a PIN code is known (the same 5 to 7 business days the API's PIN check answers with). */
export const DEFAULT_DELIVERY_DAYS = { min: 5, max: 7 } as const;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** The date that is `days` business days after `from` (0 gives `from` itself). */
export function addBusinessDays(from: Date, days: number): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let left = Math.max(0, Math.floor(days));
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day !== 0 && day !== 6) left--;
  }
  return d;
}

/** "20 – 22 Dec", or "29 Dec – 2 Jan" when the range crosses a month, or "22 Dec" when both ends are the same day. */
export function formatDeliveryRange(from: Date, minDays: number, maxDays: number): string {
  const a = addBusinessDays(from, minDays);
  const b = addBusinessDays(from, Math.max(minDays, maxDays));
  const sameDay = a.getTime() === b.getTime();
  if (sameDay) return `${a.getDate()} ${MONTHS[a.getMonth()]}`;
  if (a.getMonth() === b.getMonth()) return `${a.getDate()} – ${b.getDate()} ${MONTHS[b.getMonth()]}`;
  return `${a.getDate()} ${MONTHS[a.getMonth()]} – ${b.getDate()} ${MONTHS[b.getMonth()]}`;
}
