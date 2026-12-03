import { resolveInitialTheme } from './theme-utils';

describe('resolveInitialTheme', () => {
  describe('saved preference wins over system', () => {
    it('uses saved "dark" even when system is light', () => {
      expect(resolveInitialTheme('dark', 'light')).toBe('dark');
    });

    it('uses saved "light" even when system is dark', () => {
      expect(resolveInitialTheme('light', 'dark')).toBe('light');
    });

    it('uses saved "dark" when system is also dark', () => {
      expect(resolveInitialTheme('dark', 'dark')).toBe('dark');
    });

    it('uses saved "light" when system is also light', () => {
      expect(resolveInitialTheme('light', 'light')).toBe('light');
    });
  });

  describe('no saved preference — follows system', () => {
    it('defaults to dark when system scheme is dark', () => {
      expect(resolveInitialTheme(null, 'dark')).toBe('dark');
    });

    it('defaults to light when system scheme is light', () => {
      expect(resolveInitialTheme(null, 'light')).toBe('light');
    });

    it('defaults to light when system scheme is null (unknown)', () => {
      expect(resolveInitialTheme(null, null)).toBe('light');
    });

    it('treats an unrecognised saved value as no preference (follows system)', () => {
      expect(resolveInitialTheme('system', 'dark')).toBe('dark');
      expect(resolveInitialTheme('auto', 'light')).toBe('light');
    });
  });
});
