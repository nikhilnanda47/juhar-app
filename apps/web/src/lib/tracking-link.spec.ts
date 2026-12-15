import { trackingLink } from './tracking-link';

describe('trackingLink', () => {
  it("uses the shop's own link when it is a secure web address", () => {
    expect(trackingLink('Delhivery', ' https://track.example.com/abc ')).toBe('https://track.example.com/abc');
  });
  it('ignores a saved link that is not https', () => {
    expect(trackingLink('Delhivery', 'javascript:alert(1)')).toBeNull();
    expect(trackingLink('India Post', 'http://insecure.example.com')).toContain('indiapost.gov.in');
  });
  it('knows the India Post tracking page, however the courier is written', () => {
    expect(trackingLink('India Post')).toContain('indiapost.gov.in');
    expect(trackingLink('speed post')).toContain('indiapost.gov.in');
  });
  it('has nothing for a courier it does not know', () => {
    expect(trackingLink('Some Courier')).toBeNull();
    expect(trackingLink(null)).toBeNull();
  });
});
