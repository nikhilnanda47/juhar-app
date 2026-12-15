import { DEFAULT_WEB_URL, resolveWebBase } from './share';

// The addresses of the three legal pages on the website. They are read through the same website address setting as share
// links (EXPO_PUBLIC_WEB_URL; the public site when unset). A bad setting must never break a screen, so it falls back to the
// public site instead of throwing.

export type LegalPage = 'privacy' | 'terms' | 'data-deletion';

export function legalUrl(page: LegalPage, webBase?: string | null): string {
  let base: string;
  try {
    base = resolveWebBase(webBase);
  } catch {
    base = DEFAULT_WEB_URL;
  }
  return `${base}/${page}`;
}
