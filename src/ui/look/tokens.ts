// Copied verbatim from github.com/azayn-labs/healthu (develop @ 26362f7), apps/web/mobile/src/shared/ui/tokens.ts.
// Azayn Expense wears Azayn Health's look; re-copy deliberately, the golden test pins the result.

// The mobile palettes. This is the Azayn Pay look (apps/mobile/src/theme/tokens.ts in the pay
// repo), in both of its themes. Dark is a near-black navy ground with solid hairline-bordered
// panels a step lighter; light is pay's cool grey ground (#edeff5) with white panels. Both share
// one sky/indigo/violet gradient reserved for primary actions, the logo tile and the aurora wash
// at the top of every screen. Health's own accent is the logo blue (#2f9bff) where pay uses sky
// #38BDF8, so the gradient's first stop is the logo blue and the rest is pay's.
//
// It is NOT a mirror of apps/web/packages/ui/src/styles/tokens.css any more: the web apps keep
// the earlier "Neon Frosted Glass" palette (owner decision 2026-10-09, mobile only). Don't
// reconcile the two by hand-copying values in either direction without asking.
//
// There is deliberately no static `colors` export. Colours depend on the active theme, so
// components read them with `useTheme()` and build their styles with `useStyles(createStyles)`
// (see use-theme.tsx); a module-level `colors` would freeze whichever theme was active at load.
//
// The token NAMES below predate this look. `controlGlass`, `controlGlassActive`, `inputGlass` and
// the `overlay*` family were translucent fills over a blurred photo; they are now solid steps
// (and, for overlayHeavy, the hairline colour), kept under their old names so the ~100 call
// sites inherit the look without a risky rename. Treat the names as legacy and prefer
// `surface*` / `border*` in new code.
export const darkColors = {
  background: '#060912',
  backgroundSecondary: '#0a0e1a',
  backgroundTertiary: '#0e1322',

  surface: '#0a0e1a',
  surface2: '#12172a',
  surface3: '#1a2036',
  surface4: '#222a45',

  // Pay's `border` (panels) and `borderStrong` (controls, raised segments).
  border: '#171c2e',
  borderLight: '#252c47',
  borderStrong: '#252c47',
  divider: '#171c2e',

  textPrimary: '#e7e9f3',
  textSecondary: '#a9aec2',
  // Pay's `textSecondary`. Still 6:1 on the background.
  textTertiary: '#8a8fa3',
  textDisabled: '#585e75',

  primary: '#2f9bff',
  primaryHover: '#55adff',
  primaryActive: '#1f86ec',
  primarySoft: '#10233f',
  // The accent at low alpha: icon wells, selected states, focus washes (pay's `accentSoft`).
  primaryTint: 'rgba(47, 155, 255, 0.12)',

  error: '#f25f5c',
  errorBg: '#351717',
  warning: '#e0b45f',
  warningBg: '#3a2f15',

  // Plan badge pills (Premium, Ultra) shown next to a person's name on their public profile and
  // posts (docs/superpowers/specs/2026-10-09-plan-profile-badges-design.md, section 3.6). Each is
  // a foreground + fill PAIR, and the pair is what carries contrast: fg on its own fill is 8.6:1
  // (premium) and 8.0:1 (ultra) here, 5.6:1 and 6.0:1 in the light palette (>= 4.5:1 in both
  // themes, verified with a small script before the owner signs off the colours). They
  // deliberately reuse none of `primary` (Trainer pills and links own it), `warning` (semantic) or
  // the gradient (reserved for primary actions), so a plan pill can never be mistaken for any of
  // them. Premium and Ultra also differ by ICON and WORD in the pill (plan-badge.tsx), never by
  // colour alone.
  planPremium: '#5fd8b0',
  planPremiumSoft: '#0f2b26',
  planUltra: '#d0a5ff',
  planUltraSoft: '#271a45',
  // The moderator pill. Amber, so it is never mistaken for a plan pill (green / violet) or the Trainer pill (blue).
  planMod: '#ffc15e',
  planModSoft: '#33260c',

  // Text on a gradient or accent fill.
  onPrimary: '#ffffff',
  // The label on the primary BUTTON's fill (the theme's `action`, which is not always the `primary` colour: the
  // lime button of the Violet theme is charcoal-labelled while its `primary` may carry white). White on the blue
  // gradient here; see theme-generator.ts for how the generated themes compute it.
  onAction: '#ffffff',

  // Legacy translucent tints, still useful over any ground (a track, a scrim on a photo).
  overlayLight: 'rgba(255, 255, 255, 0.04)',
  overlayMedium: 'rgba(255, 255, 255, 0.07)',
  // Mostly used as a border colour, so it is pay's borderStrong, solid.
  overlayHeavy: '#252c47',

  // Raised controls that sit on a panel or the ground (buttons, chips, segmented tabs, tiles).
  controlGlass: '#12172a',
  controlGlassActive: '#1a2036',
  // A text input's fill; the border does the work, as in pay.
  inputGlass: '#0a0e1a',
} as const

// Every token is a plain string to the rest of the app; only the two palettes below know the
// literal values.
export type Palette = { [K in keyof typeof darkColors]: string }

// Pay's light theme: #edeff5 ground, white panels, #f0f1f6 raised controls, #1a1d29 text.
// Two deliberate departures, both about legibility on white. The accent used for TEXT and
// icons is a darker blue than the logo's (#2f9bff is 2.9:1 on white; #1670d4 is 4.9:1), while
// FILLS - the gradient, badges - keep the logo blue. And the tertiary text is a step darker than
// pay's #8a8fa3 (3.3:1 on white) so small captions stay readable.
export const lightColors: Palette = {
  background: '#edeff5',
  backgroundSecondary: '#f4f5fa',
  backgroundTertiary: '#e7e9f1',

  surface: '#ffffff',
  surface2: '#f0f1f6',
  surface3: '#e5e7f0',
  surface4: '#d3d7e6',

  border: '#e5e7f0',
  borderLight: '#d3d7e6',
  borderStrong: '#d3d7e6',
  divider: '#e5e7f0',

  textPrimary: '#1a1d29',
  textSecondary: '#4a4f63',
  textTertiary: '#6b7085',
  textDisabled: '#a5a9bb',

  primary: '#1670d4',
  primaryHover: '#1f7fe6',
  primaryActive: '#0f5fb8',
  primarySoft: '#dcebfc',
  primaryTint: 'rgba(22, 112, 212, 0.10)',

  // Was #d93a37, which is 3.99:1 on its own fill (#fdecec) and 3.96:1 on the ground. #c9302d is 4.66:1 and 4.63:1
  // (2026-11-07, same contrast pass as the warning below; a separate small fix, not part of the colour themes).
  error: '#c9302d',
  errorBg: '#fdecec',
  // Was #9a6a00, which is 4.21:1 on its own fill (#fbf1d9) and 4.12:1 on the ground - under the 4.5:1 small text
  // needs. #8f6200 is 4.77:1 on the fill and 4.67:1 on the ground (2026-11-07, found while contrast-checking the
  // colour themes; a separate small fix, not part of them).
  warning: '#8f6200',
  warningBg: '#fbf1d9',

  // Plan badge pills. The light foregrounds are darker than the dark theme's, exactly as `primary`
  // is, so the fg/fill pair stays >= 4.5:1 on the pale fill (5.6:1 premium, 6.0:1 ultra).
  planPremium: '#096b52',
  planPremiumSoft: '#d9f5ec',
  planUltra: '#6b32b8',
  planUltraSoft: '#eddffc',
  planMod: '#8a5400',
  planModSoft: '#fdecc8',

  onPrimary: '#ffffff',
  onAction: '#ffffff',

  overlayLight: 'rgba(26, 29, 41, 0.04)',
  overlayMedium: 'rgba(26, 29, 41, 0.07)',
  overlayHeavy: '#d3d7e6',

  controlGlass: '#f0f1f6',
  controlGlassActive: '#e5e7f0',
  inputGlass: '#ffffff',
}

export type ThemeName = 'light' | 'dark'

export const palettes: Record<ThemeName, Palette> = { dark: darkColors, light: lightColors }

// The signature gradient: logo blue -> indigo -> violet. Primary buttons, the logo tile and the
// bar a metric fills with. Not a general-purpose fill (pay's rule, kept). The same in both
// themes, as in pay.
export const gradientColors = ['#2f9bff', '#4f46e5', '#7c3aed'] as const

// The same gradient with a DARKER first stop, for a surface that carries white TEXT (the active-program strip). The logo blue
// `#2f9bff` gives white only about 2.9:1, under the 4.5:1 small text needs; these stops give white 5.0:1, 6.3:1 and 5.7:1. The same in
// both themes. Do not use it for a metric fill (that is `gradientColors`).
export const stripGradientColors = ['#1670d4', '#4f46e5', '#7c3aed'] as const

// The wash pooling at the top of every screen, fading to nothing. Same stops as pay's, with the
// blue swapped for the logo blue; a touch stronger on the light ground, where it has to read
// against near-white.
export const auroraColors: Record<ThemeName, readonly [string, string, string]> = {
  dark: ['rgba(47, 155, 255, 0.20)', 'rgba(124, 58, 237, 0.14)', 'rgba(124, 58, 237, 0)'],
  light: ['rgba(47, 155, 255, 0.24)', 'rgba(124, 58, 237, 0.10)', 'rgba(124, 58, 237, 0)'],
}

// One elevation, on purpose: a quiet lift, never a glow (pay's design review made this a hard
// constraint). Android needs `elevation`, iOS the shadow* properties.
export const shadow = {
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 6,
  },
} as const
