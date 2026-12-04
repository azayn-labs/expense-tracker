import { createContext, useContext, useLayoutEffect, useMemo, useState } from 'react';
import { tracking } from './look/metrics';
import { Appearance, useColorScheme } from 'react-native';
import { resolveColorTheme, type ColorThemeId } from './look/colorThemes';
import type { Aurora, Gradient } from './look/themeGenerator';
import type { Palette } from './look/tokens';
import { resolveScheme, type Scheme, type ThemePreference } from './theme';
import { loadLook, saveLook, type StoredLook } from './themeStore';

export type { Palette };

interface Theme {
  colors: Palette;
  action: Gradient;
  progress: Gradient;
  aurora: Aurora;
  scheme: Scheme;
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
  colorThemeId: ColorThemeId;
  setColorTheme: (id: ColorThemeId) => void;
}

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [look, setLook] = useState<StoredLook>(loadLook);
  const phone = useColorScheme();
  const scheme = resolveScheme(look.theme, phone);
  // Android draws dialogs, switches and the window background itself; tell it the app's choice.
  useLayoutEffect(() => { Appearance.setColorScheme(look.theme === 'system' ? 'unspecified' : look.theme); }, [look.theme]);

  const value = useMemo<Theme>(() => {
    const variant = resolveColorTheme(look.colorTheme)[scheme];
    // Save only the changed choice: the file also holds the space, which this provider's copy may have outdated.
    const update = (patch: Partial<StoredLook>) => { setLook({ ...look, ...patch }); saveLook(patch); };
    return {
      colors: variant.colors,
      action: variant.action,
      progress: variant.progress,
      aurora: variant.aurora,
      scheme,
      preference: look.theme,
      setPreference: (theme) => update({ theme }),
      colorThemeId: look.colorTheme,
      setColorTheme: (colorTheme) => update({ colorTheme }),
    };
  }, [scheme, look]);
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

/** Azayn Health's style hook, for code copied from it: `createStyles` must be a stable module-level function. */
export function useStyles<T>(createStyles: (c: Palette) => T): T {
  const { colors } = useTheme();
  return useMemo(() => createStyles(colors), [createStyles, colors]);
}

/** Azayn Health's letter-spacing hook. Azayn is English only, so the Latin values always apply. */
export function useTracking(): typeof tracking {
  return tracking;
}
