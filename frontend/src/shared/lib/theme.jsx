import { createContext, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router';

export const THEME_STORAGE_KEY = 'km-theme';
const PORTALS = ['farmer', 'mitra', 'admin'];

/** Which portal a path belongs to. Drives the accent colour and the admin dark default. */
export function portalFromPath(pathname) {
  const first = pathname.split('/')[1];
  return PORTALS.includes(first) ? first : 'landing';
}

/** `stored` is 'light', 'dark', 'system' or null (never chosen). Admin starts dark until a choice is made. */
export function resolveTheme({ stored, portal, systemDark }) {
  if (stored === 'light' || stored === 'dark') return stored;
  if (stored === 'system') return systemDark ? 'dark' : 'light';
  if (portal === 'admin') return 'dark';
  return systemDark ? 'dark' : 'light';
}

function readStored() {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return ['light', 'dark', 'system'].includes(value) ? value : null;
  } catch {
    return null;
  }
}

function persist(choice) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, choice);
  } catch {
    /* storage unavailable: the choice lasts for this visit only */
  }
}

const query = () => (window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null);
const ThemeContext = createContext(null);

/** Applies data-theme and data-portal to the root element. Must sit inside the router. */
export function ThemeProvider({ children }) {
  const { pathname } = useLocation();
  const portal = portalFromPath(pathname);
  const [stored, setStored] = useState(readStored);
  const [systemDark, setSystemDark] = useState(() => query()?.matches ?? false);

  useEffect(() => {
    const list = query();
    if (!list) return undefined;
    const update = () => setSystemDark(list.matches);
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, []);

  const resolved = resolveTheme({ stored, portal, systemDark });

  useEffect(() => {
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.portal = portal;
  }, [resolved, portal]);

  function setChoice(choice) {
    setStored(choice);
    persist(choice);
  }

  const value = {
    choice: stored ?? (portal === 'admin' ? 'dark' : 'system'),
    resolved,
    portal,
    setChoice,
  };
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}
