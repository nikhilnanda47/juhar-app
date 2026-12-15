// Pictures the website shows that are not saree photos (the Welcome screens, the Home banner) come from the media bucket
// (Cloudflare R2), like every other picture, so they can be replaced without a new deploy. The bucket's public
// address is the build setting NEXT_PUBLIC_MEDIA_URL (the same value the API has as MEDIA_PUBLIC_URL, no trailing slash).
// Until it is set, or if a picture cannot be loaded, a soft placeholder box is shown instead (no photo ships inside the website).
//
// Bucket keys:  welcome/slide-1.jpg .. slide-3.jpg   (Welcome screens)
//               home/banner-1.jpg  .. banner-3.jpg   (Home banner)

export const WELCOME_PHOTO_COUNT = 3;
export const HOME_BANNER_COUNT = 3;

/** The address of `key` in the media bucket, or null when no usable media address is set. Never throws. */
export function siteMediaUrl(key: string, mediaBase?: string | null): string | null {
  const value = (mediaBase ?? '').trim();
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (/replace/i.test(value)) return null;
  return `${value.replace(/\/+$/, '')}/${key}`;
}

/** Welcome photo number `index` (0, 1 or 2). */
export function welcomePhotoUrl(index: number, mediaBase?: string | null): string | null {
  if (index < 0 || index >= WELCOME_PHOTO_COUNT) return null;
  return siteMediaUrl(`welcome/slide-${index + 1}.jpg`, mediaBase);
}

/** Home banner picture number `index` (0, 1 or 2). */
export function homeBannerUrl(index: number, mediaBase?: string | null): string | null {
  if (index < 0 || index >= HOME_BANNER_COUNT) return null;
  return siteMediaUrl(`home/banner-${index + 1}.jpg`, mediaBase);
}

/**
 * For now, the first Home banner picture is shown in place of EVERY saree photo (the sample pictures in the database
 * are not wanted on screen yet), and in place of a missing one. Set this to false to show each saree's own photos again.
 */
export const BANNER_FOR_ALL_PHOTOS = true;

/** The stand-in picture (the first Home banner), or null when it is switched off or no media address is set. */
export function placeholderPhotoUrl(mediaBase?: string | null): string | null {
  return BANNER_FOR_ALL_PHOTOS ? homeBannerUrl(0, mediaBase) : null;
}

/** The address to show for a saree photo whose own address is `url`: the stand-in while it is switched on, else `url`. */
export function photoToShow(url: string | null | undefined, mediaBase?: string | null): string | null {
  return placeholderPhotoUrl(mediaBase) ?? url ?? null;
}
