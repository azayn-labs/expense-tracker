// spacing, radius, fontSize and tracking copied verbatim from github.com/azayn-labs/healthu (develop @ 26362f7),
// apps/web/mobile/src/shared/ui/theme.ts. `fonts` is Azayn's: Inter families by weight (Android ignores fontWeight
// with a custom font, so every text style names its family).

// Spacing / radius / type scale that complements the color tokens in tokens.ts.
// Screens and the UI kit read from here so spacing and corner radii stay
// consistent across every feature module instead of ad-hoc per-screen numbers.
// Radii and the type scale follow Azayn Pay's (rounder than before: panels and buttons
// sit at `lg`).
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
} as const

export const fontSize = {
  xs: 12,
  sm: 13,
  md: 14,
  lg: 16,
  xl: 18,
  xxl: 22,
  display: 28,
} as const

// Letter-spacing for the small uppercase labels and the big headings: the "instrument panel"
// feel is mostly this. Never applied to Arabic, whose letters must stay joined.
export const tracking = {
  label: 1.2,
  tight: -0.5,
  button: 0.3,
} as const

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
} as const
