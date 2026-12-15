import Link from 'next/link';
import Image from 'next/image';

// The JUHAR lettering with the gold vine (cut out of the logo so it sits on any background): a light and a dark version,
// swapped by the theme. Used in the header and the checkout pages, like the app's top bar.
const ASPECT = 520 / 138;

export default function Wordmark({ height = 34, href = '/' }: { height?: number; href?: string | null }) {
  const width = Math.round(height * ASPECT);
  const img = (
    <>
      <Image src="/brand/wordmark-light.png" alt="Juhar" width={width} height={height} priority className="dark:hidden" style={{ height, width }} />
      <Image src="/brand/wordmark-dark.png" alt="Juhar" width={width} height={height} priority className="hidden dark:block" style={{ height, width }} />
    </>
  );
  return href ? <Link href={href} aria-label="Juhar home" className="inline-flex">{img}</Link> : <span className="inline-flex">{img}</span>;
}
