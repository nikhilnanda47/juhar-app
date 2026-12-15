import { NextResponse, type NextRequest } from 'next/server';

// "Coming soon" switch for the website (the API, admin panel and mobile app are not affected).
//
//   COMING_SOON=true   every page of the website shows the Coming Soon page instead.
//   anything else      the website works as normal, and /coming-soon sends visitors to the home page.
//
// Set it in the Vercel project's Environment Variables for PRODUCTION only (so preview deployments stay open), and redeploy
// after changing it. To go live: delete it or set it to false, then redeploy.
//
// Team access while the gate is closed: open  https://juhar.co.in/?preview=<PREVIEW_SECRET>  once. That browser then sees the
// real site for 30 days. Open  /?preview=off  to go back to what visitors see. PREVIEW_SECRET is another Vercel variable
// (a long random word); with it unset nobody can get past the gate.

const COOKIE = 'juhar_preview';
const LANDING = '/coming-soon';

// Public documents that must open for anyone, even while the store is closed (Meta and other services check these links
// when an app is set up, and the law asks for them to be available). The legal, FAQ and About pages live in app/(legal) (the mobile app links to them).
const ALWAYS_OPEN = ['/privacy', '/terms', '/data-deletion', '/faq', '/about'];

export function middleware(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  // Pictures, icons and other files (the logo on the Coming Soon page itself) are never gated. Real pages have no dot.
  if (/\.[a-z0-9]+$/i.test(pathname)) return NextResponse.next();

  // The legal pages are open to everyone, whatever the switch says
  if (ALWAYS_OPEN.includes(pathname.replace(/\/+$/, ''))) return NextResponse.next();

  const closed = process.env.COMING_SOON === 'true';

  if (!closed) {
    // Gate off: the landing page has no reason to exist, so old links to it land on the home page
    if (pathname === LANDING) return NextResponse.redirect(new URL('/', req.url));
    return NextResponse.next();
  }

  const secret = process.env.PREVIEW_SECRET;

  // ?preview=<secret> opens the gate for this browser, ?preview=off closes it again. Either way, the address is cleaned.
  const asked = searchParams.get('preview');
  if (asked !== null) {
    const clean = req.nextUrl.clone();
    clean.searchParams.delete('preview');
    const res = NextResponse.redirect(clean);
    if (asked === 'off') {
      res.cookies.delete(COOKIE);
    } else if (secret && asked === secret) {
      res.cookies.set(COOKIE, secret, { httpOnly: true, secure: req.nextUrl.protocol === 'https:', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
    }
    return res;
  }

  if (secret && req.cookies.get(COOKIE)?.value === secret) return NextResponse.next();

  if (pathname === LANDING) return NextResponse.next();

  // Show the landing page at the address that was asked for. Only the home address is meant for search engines.
  const res = NextResponse.rewrite(new URL(LANDING, req.url));
  if (pathname !== '/') res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}

export const config = {
  // Pages only: not the framework's own files (/_next) nor the icon
  matcher: ['/((?!_next/|favicon.ico).*)'],
};
