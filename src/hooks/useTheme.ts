import { useCallback, useEffect, useState } from 'react';
import type { ThemeMode, VtuberProfile } from '../types/songbook';

const THEME_STORAGE_KEY = 'vtuber_songbook_theme_v1';

function hexToRgbTuple(hex: string): string | null {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

export function useTheme(profile: VtuberProfile | null) {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return 'dark';
  });

  useEffect(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (!saved && profile?.theme?.defaultMode) {
      setMode(profile.theme.defaultMode);
    }
  }, [profile?.theme?.defaultMode]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.setAttribute('data-theme', mode);

    if (profile?.theme) {
      const accent = profile.theme.accentColor;
      const secondary = profile.theme.secondaryColor;
      const accentRgb = hexToRgbTuple(accent);
      const secondaryRgb = hexToRgbTuple(secondary);

      if (accent && accentRgb) {
        root.style.setProperty('--accent', accent);
        root.style.setProperty('--accent-rgb', accentRgb);
      }
      if (secondary && secondaryRgb) {
        root.style.setProperty('--accent-2', secondary);
        root.style.setProperty('--accent-2-rgb', secondaryRgb);
      }
    }

    if (profile?.name) {
      document.title = `${profile.name} 노래책`;
    }

    // Force style flush then re-enable transitions on next frame
    void root.offsetHeight;
    const raf = window.requestAnimationFrame(() => {
      root.classList.remove('theme-switching');
    });

    return () => window.cancelAnimationFrame(raf);
  }, [mode, profile]);

  const toggleMode = useCallback(() => {
    setMode((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem(THEME_STORAGE_KEY, next);
      return next;
    });
  }, []);

  return { mode, setMode, toggleMode };
}
