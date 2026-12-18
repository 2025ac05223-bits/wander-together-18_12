import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemePreference = 'system' | 'light' | 'dark';

interface ThemeState {
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
}

export const useTheme = create<ThemeState>()(
  persist((set) => ({ preference: 'system', setPreference: (preference) => set({ preference }) }), {
    name: 'wander-together:theme',
  }),
);

const media = () => window.matchMedia('(prefers-color-scheme: dark)');

export function applyTheme(preference: ThemePreference) {
  const dark = preference === 'dark' || (preference === 'system' && media().matches);
  document.documentElement.classList.toggle('dark', dark);
}

/** Keeps the <html> class in sync with the preference and the OS setting. */
export function initTheme() {
  applyTheme(useTheme.getState().preference);
  useTheme.subscribe((s) => applyTheme(s.preference));
  media().addEventListener('change', () => applyTheme(useTheme.getState().preference));
}
