export type ThemeMode = 'light' | 'dark';

/**
 * Pick the theme to display.
 * - A previously saved preference ('dark' | 'light') always wins.
 * - With no saved preference, follow the OS colour scheme.
 * - Fall back to light if the scheme is unknown.
 */
export function resolveInitialTheme(saved: string | null, systemPrefersDark: boolean): ThemeMode {
  if (saved === 'dark' || saved === 'light') return saved;
  return systemPrefersDark ? 'dark' : 'light';
}
