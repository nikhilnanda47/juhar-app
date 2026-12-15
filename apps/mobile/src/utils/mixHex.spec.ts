import { mixHex } from './mixHex';

describe('mixHex', () => {
  it('returns the ends and the middle', () => {
    expect(mixHex('#000000', '#ffffff', 0)).toBe('#000000');
    expect(mixHex('#000000', '#ffffff', 1)).toBe('#ffffff');
    expect(mixHex('#6B1D2A', '#8B3A4A', 0.5)).toBe('#7b2c3a');
  });
});
