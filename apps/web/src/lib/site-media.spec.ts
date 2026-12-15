import { welcomePhotoUrl, placeholderPhotoUrl, photoToShow } from './site-media';

describe('welcomePhotoUrl', () => {
  it('points at welcome/slide-N.jpg in the media bucket', () => {
    expect(welcomePhotoUrl(0, 'https://media.juhar.co.in')).toBe('https://media.juhar.co.in/welcome/slide-1.jpg');
    expect(welcomePhotoUrl(2, 'https://pub-abc.r2.dev')).toBe('https://pub-abc.r2.dev/welcome/slide-3.jpg');
  });
  it('ignores a trailing slash and spaces', () => {
    expect(welcomePhotoUrl(1, '  https://media.juhar.co.in/ ')).toBe('https://media.juhar.co.in/welcome/slide-2.jpg');
  });
  it('is null when no media address is set, so the built-in pictures are used', () => {
    expect(welcomePhotoUrl(0, undefined)).toBeNull();
    expect(welcomePhotoUrl(0, '')).toBeNull();
    expect(welcomePhotoUrl(0, '   ')).toBeNull();
  });
  it('is null for an address that is not usable, never an error (the app must still start)', () => {
    expect(welcomePhotoUrl(0, 'not a url')).toBeNull();
    expect(welcomePhotoUrl(0, 'ftp://media.juhar.co.in')).toBeNull();
    expect(welcomePhotoUrl(0, 'https://REPLACE-WITH-MEDIA-URL')).toBeNull();
  });
  it('is null for a page number that does not exist', () => {
    expect(welcomePhotoUrl(-1, 'https://media.juhar.co.in')).toBeNull();
    expect(welcomePhotoUrl(3, 'https://media.juhar.co.in')).toBeNull();
  });
});

import { homeBannerUrl } from './site-media';

describe('homeBannerUrl', () => {
  it('points at home/banner-N.jpg in the media bucket', () => {
    expect(homeBannerUrl(0, 'https://media.juhar.co.in')).toBe('https://media.juhar.co.in/home/banner-1.jpg');
    expect(homeBannerUrl(2, 'https://media.juhar.co.in/')).toBe('https://media.juhar.co.in/home/banner-3.jpg');
  });
  it('is null without a usable media address or for a banner that does not exist', () => {
    expect(homeBannerUrl(0, undefined)).toBeNull();
    expect(homeBannerUrl(0, 'nope')).toBeNull();
    expect(homeBannerUrl(3, 'https://media.juhar.co.in')).toBeNull();
  });
});

describe('placeholderPhotoUrl', () => {
  it('is the first Home banner picture, shown in place of the saree photos', () => {
    expect(placeholderPhotoUrl('https://pub-abc.r2.dev')).toBe('https://pub-abc.r2.dev/home/banner-1.jpg');
  });
  it('is null when no media address is set', () => {
    expect(placeholderPhotoUrl(undefined)).toBeNull();
  });
});

describe('photoToShow', () => {
  it('shows the banner instead of the saree photo while the stand-in is on', () => {
    expect(photoToShow('https://x/p/1.jpg', 'https://pub-abc.r2.dev')).toBe('https://pub-abc.r2.dev/home/banner-1.jpg');
    expect(photoToShow(null, 'https://pub-abc.r2.dev')).toBe('https://pub-abc.r2.dev/home/banner-1.jpg');
  });
  it('keeps the saree photo when no media address is set (nothing to stand in with)', () => {
    expect(photoToShow('https://x/p/1.jpg', undefined)).toBe('https://x/p/1.jpg');
    expect(photoToShow(undefined, undefined)).toBeNull();
  });
});
