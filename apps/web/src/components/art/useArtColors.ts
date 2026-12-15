'use client';

import { useTheme } from '@/lib/theme-context';

// The colours the pictures are drawn in (the same as the app's), by light or dark theme
export function useArtColors() {
  const { isDark } = useTheme();
  return {
    primary: '#8B3A4A',
    deep: '#6B1D2A',
    accent: '#B5956B',
    backdrop: isDark ? 'rgba(181,149,107,0.12)' : 'rgba(232,150,110,0.15)',
    backdropInner: isDark ? 'rgba(181,149,107,0.10)' : 'rgba(255,238,228,0.9)',
    cloth: isDark ? '#F2E6D4' : '#FFFFFF',
  };
}
