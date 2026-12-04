// The colour-theme registry, from github.com/azayn-labs/healthu (develop @ 26362f7),
// apps/web/mobile/src/shared/ui/themes.ts: the same seeds, unchanged. Azayn Expense drops Health's plan tiers
// (every theme is free here) and its i18n keys, so each theme carries a plain English name instead.
import { auroraColors, darkColors, gradientColors, lightColors, stripGradientColors } from './tokens'
import { buildTheme, type ThemeSeed, type ThemeVariant } from './themeGenerator'

export const COLOR_THEME_IDS = ['azayn', 'mono', 'green', 'yellow', 'violet', 'orange', 'rose'] as const
export type ColorThemeId = (typeof COLOR_THEME_IDS)[number]

export const DEFAULT_COLOR_THEME_ID: ColorThemeId = 'azayn'

export interface ColorTheme {
  id: ColorThemeId
  name: string
  dark: ThemeVariant
  light: ThemeVariant
}

// Health's hand-written default look.
const AZAYN: ColorTheme = {
  id: 'azayn',
  name: 'Azayn Blue',
  dark: { colors: darkColors, action: gradientColors, progress: gradientColors, strip: stripGradientColors, aurora: auroraColors.dark },
  light: { colors: lightColors, action: gradientColors, progress: gradientColors, strip: stripGradientColors, aurora: auroraColors.light },
}

// Health's seeds. `nameKey` and `minRank` are what the copied generator expects; Azayn ignores both.
const SEEDS: readonly (ThemeSeed & { name: string })[] = [
  {
    id: 'mono',
    name: 'Mono',
    nameKey: 'settings.colorThemeNames.mono',
    minRank: 2,
    brand: '#f2f2f5',
    action: 'lime',
    progressDark: 'lime',
    progressLight: '#18181c',
    overrides: { light: { primary: '#18181c' } },
  },
  { id: 'green', name: 'Green', nameKey: 'settings.colorThemeNames.green', minRank: 2, brand: '#00d68f', action: 'brand' },
  { id: 'yellow', name: 'Yellow', nameKey: 'settings.colorThemeNames.yellow', minRank: 2, brand: '#ffd60a', action: 'brand' },
  { id: 'violet', name: 'Violet', nameKey: 'settings.colorThemeNames.violet', minRank: 3, brand: '#723bfa', action: 'lime' },
  { id: 'orange', name: 'Orange', nameKey: 'settings.colorThemeNames.orange', minRank: 3, brand: '#ff6b1a', action: 'lime' },
  { id: 'rose', name: 'Rose', nameKey: 'settings.colorThemeNames.rose', minRank: 3, brand: '#ff4fa0', action: 'lime' },
]

export const COLOR_THEMES: readonly ColorTheme[] = [
  AZAYN,
  ...SEEDS.map((seed) => {
    const { dark, light } = buildTheme(seed)
    return { id: seed.id as ColorThemeId, name: seed.name, dark, light }
  }),
]

export function isColorThemeId(value: unknown): value is ColorThemeId {
  return typeof value === 'string' && (COLOR_THEME_IDS as readonly string[]).includes(value)
}

// An id the app does not know reads as the default. Display only: never write the fallback back.
export function resolveColorTheme(id: string | null | undefined): ColorTheme {
  return COLOR_THEMES.find((theme) => theme.id === id) ?? AZAYN
}
