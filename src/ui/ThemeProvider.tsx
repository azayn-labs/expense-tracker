import { createContext, useContext, useLayoutEffect, useMemo, useState } from 'react';
import { Appearance, useColorScheme } from 'react-native';
import { resolveColorTheme, type ColorThemeId } from './look/colorThemes';
import type { Aurora, Gradient } from './look/themeGenerator';
import type { Palette as HealthPalette } from './look/tokens';
import { resolveScheme, type Scheme, type ThemePreference } from './theme';
import { loadLook, saveLook, type StoredLook } from './themeStore';

// TEMPORARY (removed in the next step of the plan): the old colour names, mapped onto Health's tokens so the
// screens that still read them keep building.
const LEGACY = {
  navy: 'background', onNavy: 'textPrimary', onNavyMuted: 'textSecondary', violet: 'primary',
  accent: 'primary', card: 'surface', text: 'textPrimary', muted: 'textTertiary',
  danger: 'error', warnBackground: 'warningBg', warnText: 'warning', navyField: 'inputGlass',
  navyFieldText: 'textPrimary', navyFieldMuted: 'textTertiary',
} as const satisfies Record<string, keyof HealthPalette>;
type LegacyPalette = { [K in keyof typeof LEGACY]: string };
export type Palette = HealthPalette & LegacyPalette;
const withLegacy = (c: HealthPalette): Palette =>
  ({ ...c, ...Object.fromEntries(Object.entries(LEGACY).map(([k, v]) => [k, c[v]])) }) as Palette;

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
const paletteCache = new Map<HealthPalette, Palette>();

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [look, setLook] = useState<StoredLook>(loadLook);
  const phone = useColorScheme();
  const scheme = resolveScheme(look.theme, phone);
  // Android draws dialogs, switches and the window background itself; tell it the app's choice.
  useLayoutEffect(() => { Appearance.setColorScheme(look.theme === 'system' ? 'unspecified' : look.theme); }, [look.theme]);

  const value = useMemo<Theme>(() => {
    const variant = resolveColorTheme(look.colorTheme)[scheme];
    let colors = paletteCache.get(variant.colors);
    if (!colors) { colors = withLegacy(variant.colors); paletteCache.set(variant.colors, colors); }
    const update = (next: StoredLook) => { setLook(next); saveLook(next); };
    return {
      colors,
      action: variant.action,
      progress: variant.progress,
      aurora: variant.aurora,
      scheme,
      preference: look.theme,
      setPreference: (theme) => update({ ...look, theme }),
      colorThemeId: look.colorTheme,
      setColorTheme: (colorTheme) => update({ ...look, colorTheme }),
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
