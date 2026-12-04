import { createContext, useContext, useLayoutEffect, useMemo, useState } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import { dark, light, resolveScheme, type Palette, type Scheme, type ThemePreference } from './theme';
import { loadThemePreference, saveThemePreference } from './themeStore';

interface Theme {
  colors: Palette;
  scheme: Scheme;
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
}

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setState] = useState<ThemePreference>(loadThemePreference);
  const phone = useColorScheme();
  const scheme = resolveScheme(preference, phone);
  // Android draws dialogs, switches and the window background itself; tell it the app's choice.
  useLayoutEffect(() => { Appearance.setColorScheme(preference === 'system' ? 'unspecified' : preference); }, [preference]);
  const value = useMemo<Theme>(() => ({
    colors: scheme === 'dark' ? dark : light,
    scheme,
    preference,
    setPreference: (p) => { setState(p); saveThemePreference(p); },
  }), [scheme, preference]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside ThemeProvider');
  return theme;
}

/** Builds a style hook whose styles are created once per palette. */
export function makeStyles<T>(factory: (c: Palette) => T): () => T {
  const cache = new Map<Palette, T>();
  return function useStyles() {
    const { colors } = useTheme();
    let styles = cache.get(colors);
    if (!styles) { styles = factory(colors); cache.set(colors, styles); }
    return styles;
  };
}
