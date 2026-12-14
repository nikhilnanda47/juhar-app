// The three photographs on the Welcome screens come from the media bucket (Cloudflare R2), like every other picture the
// app shows, so they can be replaced without a new app build. Upload them to the bucket as
//   welcome/slide-1.jpg, welcome/slide-2.jpg, welcome/slide-3.jpg
// and set the build setting EXPO_PUBLIC_MEDIA_URL to the bucket's public address (the same value the API has as
// MEDIA_PUBLIC_URL, without a trailing slash). Until then, or if a photo cannot be loaded, the app shows the pictures
// that ship inside it (placeholders), so the Welcome screen is never empty.

export const WELCOME_PHOTO_COUNT = 3;

/** The address of Welcome photo number `index` (0, 1 or 2), or null when no usable media address is set. Never throws. */
export function welcomePhotoUrl(index: number, mediaBase?: string | null): string | null {
  const value = (mediaBase ?? '').trim();
  if (!value || index < 0 || index >= WELCOME_PHOTO_COUNT) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (/replace/i.test(value)) return null;
  return `${value.replace(/\/+$/, '')}/welcome/slide-${index + 1}.jpg`;
}
