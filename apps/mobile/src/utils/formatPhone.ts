/** "+919876500010" → "+91 98765 00010". Anything that is not an Indian +91 number with 10 digits is returned as it came. */
export function formatPhone(raw?: string | null): string {
  const value = (raw ?? '').trim();
  const m = /^\+?91\s?(\d{10})$/.exec(value.replace(/[\s-]/g, ''));
  if (!m) return value;
  return `+91 ${m[1].slice(0, 5)} ${m[1].slice(5)}`;
}

/** The initials in the avatar: the first letters of the first two words ("Priya Sahu" → "PS"); empty when there is no name. */
export function initialsOf(name?: string | null): string {
  return (name ?? '').trim().split(/\s+/).filter(Boolean).map((w) => Array.from(w)[0]).join('').toUpperCase().slice(0, 2);
}
