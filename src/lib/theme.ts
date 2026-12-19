import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Theme = 'light' | 'dark' | 'system';

const media =
  typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

function apply(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && Boolean(media?.matches));
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

// Only the colour choice is kept here; nothing sensitive.
export const useTheme = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'light',
      setTheme: (theme) => {
        apply(theme);
        set({ theme });
      },
    }),
    { name: 'dozydesk-theme' },
  ),
);

apply(useTheme.getState().theme);
media?.addEventListener('change', () => apply(useTheme.getState().theme));

export const isDark = () => document.documentElement.dataset.theme === 'dark';
