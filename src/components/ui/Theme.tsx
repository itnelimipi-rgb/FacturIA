'use client';

import {Moon, Sun} from 'lucide-react';
import {createContext, useContext, useEffect, useId, useSyncExternalStore, type ReactNode} from 'react';

type Theme = 'system' | 'light' | 'dark';
const key = 'facturia-theme';
const changeEvent = 'facturia-theme-change';
const options: {value: Theme; label: string}[] = [
  {value: 'system', label: 'Sistema'},
  {value: 'light', label: 'Claro'},
  {value: 'dark', label: 'Oscuro'},
];

const ThemeContext = createContext<{preference: Theme; setTheme: (theme: Theme) => void}>({preference: 'system', setTheme: () => {}});

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(changeEvent, onChange);
  };
}

function readTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(key);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch {
    // The current preference still works when storage is unavailable.
  }
  const applied = document.documentElement.dataset.theme;
  return applied === 'light' || applied === 'dark' ? applied : 'system';
}

function applyTheme(theme: Theme) {
  if (theme === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}

function saveTheme(theme: Theme) {
  applyTheme(theme);
  try {
    window.localStorage.setItem(key, theme);
  } catch {
    // Use the appearance selected in this tab.
  }
  window.dispatchEvent(new Event(changeEvent));
}

export function ThemeProvider({children}: {children: ReactNode}) {
  const preference = useSyncExternalStore(subscribe, readTheme, (): Theme => 'system');
  useEffect(() => applyTheme(preference), [preference]);
  return <ThemeContext.Provider value={{preference, setTheme: saveTheme}}>{children}</ThemeContext.Provider>;
}

export function ThemeToggle() {
  const {setTheme} = useContext(ThemeContext);
  return (
    <button className="button icon-button theme-toggle" type="button" aria-label="Cambiar tema" onClick={() => {
      const dark = getComputedStyle(document.documentElement).colorScheme === 'dark';
      setTheme(dark ? 'light' : 'dark');
    }}>
      <Sun className="sun-icon" aria-hidden="true" />
      <Moon className="moon-icon" aria-hidden="true" />
    </button>
  );
}

export function ThemeOptions() {
  const {preference, setTheme} = useContext(ThemeContext);
  const group = useId();
  return (
    <fieldset className="segments">
      <legend className="sr-only">Apariencia</legend>
      {options.map(({value, label}) => (
        <label key={value}>
          <input className="sr-only" type="radio" name={group} value={value} checked={preference === value} onChange={() => setTheme(value)} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
