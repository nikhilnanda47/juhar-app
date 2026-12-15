import { formatPhone, initialsOf } from './formatPhone';

describe('formatPhone', () => {
  it('groups an Indian number as +91 xxxxx xxxxx', () => {
    expect(formatPhone('+919876500010')).toBe('+91 98765 00010');
    expect(formatPhone('919876500010')).toBe('+91 98765 00010');
    expect(formatPhone('+91 98765-00010')).toBe('+91 98765 00010');
  });
  it('leaves anything else as it is', () => {
    expect(formatPhone('+14155550123')).toBe('+14155550123');
    expect(formatPhone('')).toBe('');
    expect(formatPhone(undefined)).toBe('');
    expect(formatPhone(null)).toBe('');
  });
});

describe('initialsOf', () => {
  it('takes the first letters of the first two words', () => {
    expect(initialsOf('Priya Sahu')).toBe('PS');
    expect(initialsOf('  asha   rani  devi ')).toBe('AR');
    expect(initialsOf('Priya')).toBe('P');
  });
  it('is empty without a name', () => {
    expect(initialsOf('')).toBe('');
    expect(initialsOf(null)).toBe('');
    expect(initialsOf('   ')).toBe('');
  });
});
