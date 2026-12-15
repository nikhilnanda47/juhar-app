'use client';

import { useEffect, useState } from 'react';
import { placeholderPhotoUrl, photoToShow } from '@/lib/site-media';

const MEDIA_BASE = process.env.NEXT_PUBLIC_MEDIA_URL;
const STAND_IN = placeholderPhotoUrl(MEDIA_BASE);

/**
 * A saree photo that fills its box. The box needs `relative` and a shape (for example `aspect-[3/4]`) and its soft
 * background shows until the photo arrives. While BANNER_FOR_ALL_PHOTOS is on (lib/site-media.ts), the first Home banner
 * picture from the media bucket (R2) is shown in place of EVERY saree photo, as in the app, and in place of a missing or
 * broken one; if that cannot be loaded either, the soft background stays, so a missing photo never leaves a broken-image icon.
 */
export default function ProductImage({
  src, alt, eager = false, className = '', keepOwn = false,
}: {
  src?: string | null;
  alt: string;
  /** the first photo on a page: load it at once instead of when it scrolls into view */
  eager?: boolean;
  className?: string;
  /** a picture that is not a saree photo (a Home banner): never swapped for the stand-in */
  keepOwn?: boolean;
}) {
  const url = keepOwn ? (src ?? null) : photoToShow(src, MEDIA_BASE); // the stand-in while it is switched on
  const [failed, setFailed] = useState(false);
  const [standInFailed, setStandInFailed] = useState(false);
  useEffect(() => setFailed(false), [url]); // a new address gets a fresh try

  const showStandIn = !url || failed;
  const source = showStandIn ? (standInFailed ? null : STAND_IN) : url;
  if (!source) return null;
  return (
    <img
      src={source}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onError={() => (showStandIn ? setStandInFailed(true) : setFailed(true))}
      className={`absolute inset-0 w-full h-full object-cover ${className}`}
    />
  );
}
