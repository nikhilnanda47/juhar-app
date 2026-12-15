/** @jest-environment node */
import { NextRequest } from 'next/server';
import { middleware } from './middleware';

const SITE = 'https://juhar.co.in';
const req = (path: string, cookie?: string) =>
  new NextRequest(`${SITE}${path}`, cookie ? { headers: { cookie } } : undefined);

const setEnv = (comingSoon: string | undefined, secret?: string) => {
  if (comingSoon === undefined) delete process.env.COMING_SOON; else process.env.COMING_SOON = comingSoon;
  if (secret === undefined) delete process.env.PREVIEW_SECRET; else process.env.PREVIEW_SECRET = secret;
};
const rewrittenTo = (res: Response) => res.headers.get('x-middleware-rewrite');
const redirectedTo = (res: Response) => res.headers.get('location');
const passesThrough = (res: Response) => res.headers.get('x-middleware-next') === '1';

afterEach(() => setEnv(undefined, undefined));

describe('coming soon gate: switch off (the normal state, and after launch)', () => {
  it.each(['/', '/shop', '/cart', '/orders/abc'])('lets %s through', (path) => {
    setEnv(undefined);
    expect(passesThrough(middleware(req(path)))).toBe(true);
    setEnv('false');
    expect(passesThrough(middleware(req(path)))).toBe(true);
  });

  it('sends /coming-soon to the home page, so old links still land somewhere useful', () => {
    setEnv('false');
    expect(redirectedTo(middleware(req('/coming-soon')))).toBe(`${SITE}/`);
  });
});

describe('coming soon gate: switch on', () => {
  beforeEach(() => setEnv('true', 'letmein'));

  it.each(['/', '/shop', '/shop/some-saree', '/cart', '/account', '/checkout/review', '/anything-else'])(
    'shows the landing page at %s',
    (path) => {
      expect(rewrittenTo(middleware(req(path)))).toBe(`${SITE}/coming-soon`);
    },
  );

  it.each(['/privacy', '/terms', '/data-deletion', '/privacy/', '/faq', '/about', '/faq/'])('keeps the public page %s open', (path) => {
    expect(passesThrough(middleware(req(path)))).toBe(true);
    expect(middleware(req(path)).headers.get('x-robots-tag')).toBeNull();
  });

  it('asks search engines to skip every address except the home address', () => {
    expect(middleware(req('/shop')).headers.get('x-robots-tag')).toBe('noindex, nofollow');
    expect(middleware(req('/')).headers.get('x-robots-tag')).toBeNull();
  });

  it.each(['/brand/juhar-logo-light.webp', '/brand/og-juhar.jpg', '/favicon.ico', '/robots.txt'])('never gates the file %s', (path) => {
    expect(passesThrough(middleware(req(path)))).toBe(true);
  });

  it('serves /coming-soon itself', () => {
    expect(passesThrough(middleware(req('/coming-soon')))).toBe(true);
  });

  it('opens the real site for a browser that holds the right preview cookie', () => {
    expect(passesThrough(middleware(req('/shop', 'juhar_preview=letmein')))).toBe(true);
  });

  it('keeps the gate closed for a wrong cookie', () => {
    expect(rewrittenTo(middleware(req('/shop', 'juhar_preview=guess')))).toBe(`${SITE}/coming-soon`);
  });

  it('?preview=<secret> sets the cookie and cleans the address', () => {
    const res = middleware(req('/shop?preview=letmein&x=1'));
    expect(redirectedTo(res)).toBe(`${SITE}/shop?x=1`);
    expect(res.headers.get('set-cookie')).toMatch(/juhar_preview=letmein.*HttpOnly/i);
  });

  it('?preview=<wrong> sets no cookie', () => {
    const res = middleware(req('/shop?preview=nope'));
    expect(redirectedTo(res)).toBe(`${SITE}/shop`);
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('?preview=off removes the cookie', () => {
    const res = middleware(req('/?preview=off', 'juhar_preview=letmein'));
    expect(res.headers.get('set-cookie')).toMatch(/juhar_preview=;/);
  });

  it('with no PREVIEW_SECRET set, nobody gets past the gate (even with an empty cookie or empty preview)', () => {
    setEnv('true', undefined);
    expect(rewrittenTo(middleware(req('/shop', 'juhar_preview=')))).toBe(`${SITE}/coming-soon`);
    expect(middleware(req('/shop?preview=')).headers.get('set-cookie')).toBeNull();
  });
});
