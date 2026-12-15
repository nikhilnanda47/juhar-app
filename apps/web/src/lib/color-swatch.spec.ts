import { swatchColor, swatchIsLight } from './color-swatch';

describe('swatchColor', () => {
  it('knows the common colours, in any letter case', () => {
    expect(swatchColor('Maroon')).toBe('#8B1E2D');
    expect(swatchColor('  BLACK ')).toBe('#111111');
  });
  it('finds a colour word inside a longer name', () => {
    expect(swatchColor('Dark Green')).toBe('#2F7D3A');
    expect(swatchColor('Red & Black')).toBe('#C62F36');
  });
  it('knows a few two-word shades exactly', () => {
    expect(swatchColor('Peacock Blue')).toBe('#1B4965');
  });
  it('returns null for a name it does not know', () => {
    expect(swatchColor('Multicolour')).toBeNull();
    expect(swatchColor('')).toBeNull();
  });
});

describe('swatchIsLight', () => {
  it('tells light swatches from dark ones', () => {
    expect(swatchIsLight('#FFFFFF')).toBe(true);
    expect(swatchIsLight('#FBD664')).toBe(true);
    expect(swatchIsLight('#111111')).toBe(false);
    expect(swatchIsLight('#8B1E2D')).toBe(false);
  });
});
