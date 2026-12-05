import { resolveInitialTheme } from './theme-utils';

describe('resolveInitialTheme', () => {
  describe('saved preference wins over system', () => {
    it('uses saved "dark" even when system is light', () => {
      expect(resolveInitialTheme('dark', false)).toBe('dark');
    });

    it('uses saved "light" even when system is dark', () => {
      expect(resolveInitialTheme('light', true)).toBe('light');
    });

    it('uses saved "dark" when system is also dark', () => {
      expect(resolveInitialTheme('dark', true)).toBe('dark');
    });

    it('uses saved "light" when system is also light', () => {
      expect(resolveInitialTheme('light', false)).toBe('light');
    });
  });

  describe('no saved preference — follows system', () => {
    it('defaults to dark when system prefers dark', () => {
      expect(resolveInitialTheme(null, true)).toBe('dark');
    });

    it('defaults to light when system prefers light', () => {
      expect(resolveInitialTheme(null, false)).toBe('light');
    });

    it('treats an empty string as no preference (follows system)', () => {
      expect(resolveInitialTheme('', true)).toBe('dark');
      expect(resolveInitialTheme('', false)).toBe('light');
    });

    it('ignores an unrecognised saved value and falls back to system', () => {
      expect(resolveInitialTheme('system', true)).toBe('dark');
      expect(resolveInitialTheme('auto', false)).toBe('light');
    });
  });
});
