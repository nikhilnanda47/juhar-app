import { legalUrl } from './legalLinks';

describe('legalUrl', () => {
  it('points at the page on the website', () => {
    expect(legalUrl('privacy', 'https://juhar.co.in')).toBe('https://juhar.co.in/privacy');
    expect(legalUrl('terms', 'https://juhar.co.in/')).toBe('https://juhar.co.in/terms');
    expect(legalUrl('data-deletion', 'https://staging.juhar.co.in')).toBe('https://staging.juhar.co.in/data-deletion');
    expect(legalUrl('faq', 'https://juhar.co.in')).toBe('https://juhar.co.in/faq');
    expect(legalUrl('about', 'https://juhar.co.in')).toBe('https://juhar.co.in/about');
  });
  it('uses the public site when no address is set', () => {
    expect(legalUrl('terms', undefined)).toBe('https://juhar.co.in/terms');
  });
  it('never throws on a bad setting: it falls back to the public site', () => {
    expect(legalUrl('privacy', 'not a url')).toBe('https://juhar.co.in/privacy');
    expect(legalUrl('privacy', 'https://REPLACE-ME')).toBe('https://juhar.co.in/privacy');
  });
});
