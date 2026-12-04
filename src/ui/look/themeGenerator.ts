// Copied verbatim from github.com/azayn-labs/healthu (develop @ 26362f7), apps/web/mobile/src/shared/ui/theme-generator.ts.
// Azayn Expense wears Azayn Health's look; re-copy deliberately, the golden test pins the result.

// The colour-theme generator: one small seed in, a full theme (a dark and a light variant) out.
// Spec: docs/superpowers/specs/2026-11-07-app-color-themes-design.md, section 13.
//
// This file is PURE and imports nothing at runtime (only a type, which is erased): `scripts/check-themes.mjs`
// transpiles it and the registry with the `typescript` package the app already has and runs them under plain
// Node, so it must stay free of React Native, Expo and every `@/`-style alias. Keep it that way.
//
// Why a generator: a hand-written theme is ~45 tokens x 2 schemes, each pair needing its own contrast pass. At
// seven themes, and "more later", that is hundreds of values nobody keeps consistent. A seed states only what
// is a decision (the brand colour, whether the button is lime, a few overrides); every readable-tone choice -
// which tone of the brand is safe as TEXT, which label sits on a fill, how dark a progress bar must be on a
// white panel - is a contrast walk, so the rule "never white on lime / orange / yellow" is enforced by
// arithmetic instead of remembered.
//
// `azayn` (the default look) is NOT generated: its palettes stay exactly as written in tokens.ts.
import type { Palette } from './tokens'

export type Gradient = readonly [string, string, ...string[]]
export type Aurora = readonly [string, string, string]

export interface ThemeVariant {
  colors: Palette
  // The fill of the primary button, the logo tile and the tab bar's ball. A solid colour is two equal stops
  // (LinearGradient needs at least two).
  action: Gradient
  // The fill of a progress bar.
  progress: Gradient
  // A surface that carries WHITE text (the active-program strip). Every stop is dark enough for white.
  strip: Gradient
  aurora: Aurora
}

export type ThemeRank = 0 | 2 | 3

export interface ColorTheme {
  id: string
  nameKey: string
  // The plan rank needed to SELECT it (0 free, 2 Premium, 3 Ultra; rank 1 is unused, ranks are never renumbered).
  minRank: ThemeRank
  dark: ThemeVariant
  light: ThemeVariant
}

export type Scheme = 'dark' | 'light'

export interface ThemeSeed {
  id: string
  nameKey: string
  minRank: ThemeRank
  // The brand fill, the colour the owner would recognise the theme by.
  brand: string
  // What the primary button is filled with. 'lime' is refused (at build and test time) for a brand within
  // LIME_CLEARANCE degrees of lime, because the two would blur into each other.
  action: 'brand' | 'lime'
  // Dark progress bars: the brand, or lime. (Light progress bars are always a darkened brand.)
  progressDark?: 'brand' | 'lime'
  // The light progress fill, when a darkened brand is the wrong look (an achromatic brand wants charcoal).
  progressLight?: string
  // The escape hatch for a collision no rule can see. `primary` is applied BEFORE the tokens derived from it.
  overrides?: { dark?: Partial<Palette>; light?: Partial<Palette> }
}

export const LIME = '#b9f500'
export const CHARCOAL = '#18181c'
export const WHITE = '#ffffff'
export const LIME_CLEARANCE = 40
// Pills whose hue is closer than this to the brand are not used (the brand would be mistaken for the plan).
export const PILL_CLEARANCE = 40
// A colour is "achromatic" (no brand hue) when its channels differ by less than this fraction of full scale. Chroma,
// not HSL saturation: saturation reads #f2f2f5 (visually a neutral off-white) as 13% and would send a lightness walk
// down a blue-tinted ramp.
const ACHROMATIC_CHROMA = 0.04

// ---------------------------------------------------------------------------
// Colour maths. sRGB, WCAG 2.x relative luminance, HSL for the lightness walk.
// ---------------------------------------------------------------------------

type Rgb = [number, number, number]
type Hsl = [number, number, number]

export function hexToRgb(hex: string): Rgb {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

export function rgbToHex([r, g, b]: Rgb): string {
  const part = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${part(r)}${part(g)}${part(b)}`
}

function channel(v: number): number {
  const s = v / 255
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex)
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

function rgbToHsl([r, g, b]: Rgb): Hsl {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0)
  else if (max === gn) h = (bn - rn) / d + 2
  else h = (rn - gn) / d + 4
  return [h * 60, s, l]
}

function hslToRgb([h, s, l]: Hsl): Rgb {
  if (s === 0) return [l * 255, l * 255, l * 255]
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const hk = h / 360
  const to = (t: number) => {
    let x = t
    if (x < 0) x += 1
    if (x > 1) x -= 1
    if (x < 1 / 6) return p + (q - p) * 6 * x
    if (x < 1 / 2) return q
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6
    return p
  }
  return [to(hk + 1 / 3) * 255, to(hk) * 255, to(hk - 1 / 3) * 255]
}

export function hueOf(hex: string): number {
  return rgbToHsl(hexToRgb(hex))[0]
}

export function isAchromatic(hex: string): boolean {
  const [r, g, b] = hexToRgb(hex)
  return (Math.max(r, g, b) - Math.min(r, g, b)) / 255 < ACHROMATIC_CHROMA
}

// The shortest way round the colour wheel, 0..180.
export function hueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

// `fg` over `bg` at `alpha`, as an opaque hex. Used for the soft fills, which the rest of the app expects as a
// solid colour (a translucent fill would change with whatever sits under it).
export function mix(fg: string, bg: string, alpha: number): string {
  const f = hexToRgb(fg)
  const b = hexToRgb(bg)
  return rgbToHex([0, 1, 2].map((i) => f[i] * alpha + b[i] * (1 - alpha)) as Rgb)
}

export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function shiftLightness(hex: string, delta: number): string {
  const [h, s, l] = rgbToHsl(hexToRgb(hex))
  // An achromatic colour stays a pure grey however far it is walked.
  return rgbToHex(hslToRgb([h, isAchromatic(hex) ? 0 : s, Math.max(0, Math.min(1, l + delta))]))
}

// Moves a colour's lightness one percent at a time, in `direction`, until `ok` accepts it. Returns the colour
// unchanged when it is already fine, and the extreme reached when nothing is (the check script then reports
// it, rather than this function pretending it succeeded).
function walk(hex: string, direction: 'lighter' | 'darker', ok: (candidate: string) => boolean): string {
  let current = hex
  for (let i = 0; i < 100 && !ok(current); i++) {
    current = shiftLightness(current, direction === 'lighter' ? 0.01 : -0.01)
  }
  return current
}

// The label that reads best on `fill`: charcoal or white, whichever has the higher contrast.
export function pickLabel(fill: string): string {
  return contrast(CHARCOAL, fill) >= contrast(WHITE, fill) ? CHARCOAL : WHITE
}

// ---------------------------------------------------------------------------
// Shared neutrals: the charcoal family for dark, the warm off-white family for light. Every generated theme uses
// them, so a theme differs by its brand, not by how grey its panels are.
// ---------------------------------------------------------------------------

const DARK = {
  background: '#18181c',
  backgroundSecondary: '#1c1c21',
  backgroundTertiary: '#212127',
  surface: '#1f1f25',
  surface2: '#26262e',
  surface3: '#2f2f39',
  surface4: '#3a3a46',
  border: '#2a2a33',
  borderLight: '#3a3a46',
  borderStrong: '#3a3a46',
  divider: '#2a2a33',
  textPrimary: '#f2f2f5',
  textSecondary: '#b4b4c0',
  textTertiary: '#9090a0',
  textDisabled: '#5a5a68',
  error: '#f25f5c',
  errorBg: '#351717',
  warning: '#e0b45f',
  warningBg: '#3a2f15',
} as const

const LIGHT = {
  background: '#f6f6f1',
  backgroundSecondary: '#fafaf6',
  backgroundTertiary: '#eeeee7',
  surface: '#ffffff',
  surface2: '#f0f0ea',
  surface3: '#e6e6de',
  surface4: '#d2d2c8',
  border: '#e6e6de',
  borderLight: '#d2d2c8',
  borderStrong: '#d2d2c8',
  divider: '#e6e6de',
  textPrimary: '#18181c',
  textSecondary: '#4a4a55',
  textTertiary: '#6a6a78',
  textDisabled: '#a8a8b4',
  // The same tones as tokens.ts's light error and warning (the 2026-11-07 contrast fixes).
  error: '#c9302d',
  errorBg: '#fdecec',
  warning: '#8f6200',
  warningBg: '#fbf1d9',
} as const

// The plan-pill colours a theme may use, in the order they are handed out (Premium, Ultra, Moderator). Any whose
// hue is within PILL_CLEARANCE of the brand is skipped, so a Premium pill is never the brand's own colour.
const PILL_POOL = ['#5cc8ff', '#d0a5ff', '#ff9ecf', '#ffc15e', '#7ee0a8'] as const

function pillColours(brand: string): string[] {
  if (isAchromatic(brand)) return [...PILL_POOL]
  const brandHue = hueOf(brand)
  return PILL_POOL.filter((c) => hueDistance(hueOf(c), brandHue) >= PILL_CLEARANCE)
}

// ---------------------------------------------------------------------------
// The generator.
// ---------------------------------------------------------------------------

function buildVariant(seed: ThemeSeed, scheme: Scheme): ThemeVariant {
  const dark = scheme === 'dark'
  const n = dark ? DARK : LIGHT
  const overrides = seed.overrides?.[scheme] ?? {}
  const brand = seed.brand.toLowerCase()

  if (seed.action === 'lime' && !isAchromatic(brand)) {
    if (hueDistance(hueOf(brand), hueOf(LIME)) < LIME_CLEARANCE) {
      throw new Error(`theme ${seed.id}: a lime button would blur into the brand ${brand}; use action 'brand'`)
    }
  }

  // `primary` is the readable accent: text, icons and links, and ALSO the fill of the ~60 selected states and
  // badges that already pair it with `onPrimary`. So it has to be readable as text on the ground, the panel and
  // its own soft fill, and it carries a computed label.
  const softOf = (p: string) => mix(p, n.background, dark ? 0.16 : 0.12)
  const readable = (p: string) =>
    contrast(p, n.background) >= 4.5 && contrast(p, n.surface) >= 4.5 && contrast(p, softOf(p)) >= 4.5
  const primary = (overrides.primary as string | undefined) ?? walk(brand, dark ? 'lighter' : 'darker', readable)
  const primarySoft = softOf(primary)

  const fill = seed.action === 'lime' ? LIME : brand
  const action: Gradient = [fill, fill]

  // Progress: dark bars use the brand (or lime) lifted until 3:1 against the track; light bars use a darkened
  // brand clearing 3:1 against both the white panel and the track.
  const track = n.surface3
  let progress: Gradient
  if (dark) {
    const base = seed.progressDark === 'lime' ? LIME : brand
    const p = walk(base, 'lighter', (c) => contrast(c, track) >= 3)
    progress = [p, p]
  } else {
    const p =
      seed.progressLight ??
      walk(brand, 'darker', (c) => contrast(c, WHITE) >= 3 && contrast(c, track) >= 3)
    progress = [p, p]
  }

  // The strip carries white text, so every stop is walked darker until white clears 5.0:1 (a bit more at each
  // stop for a quiet gradient). The same in both schemes, like the other themes' strip.
  const strip: Gradient = [
    walk(brand, 'darker', (c) => contrast(WHITE, c) >= 5.0),
    walk(brand, 'darker', (c) => contrast(WHITE, c) >= 6.3),
    walk(brand, 'darker', (c) => contrast(WHITE, c) >= 7.5),
  ]

  const aurora: Aurora = dark
    ? [withAlpha(brand, 0.3), withAlpha(brand, 0.1), withAlpha(brand, 0)]
    : [withAlpha(brand, 0.22), withAlpha(brand, 0.08), withAlpha(brand, 0)]

  // Pills: a foreground and a soft fill, the pair carrying >= 4.5:1.
  const pool = pillColours(brand)
  const pill = (base: string): { fg: string; soft: string } => {
    if (dark) {
      const soft = mix(base, n.background, 0.16)
      return { fg: walk(base, 'lighter', (c) => contrast(c, soft) >= 4.5), soft }
    }
    const soft = mix(base, WHITE, 0.14)
    return { fg: walk(base, 'darker', (c) => contrast(c, soft) >= 4.5), soft }
  }
  const premium = pill(pool[0])
  const ultra = pill(pool[1])
  const mod = pill(pool[2])

  const colors: Palette = {
    ...n,
    primary,
    primaryHover: shiftLightness(primary, 0.06),
    primaryActive: shiftLightness(primary, -0.06),
    primarySoft,
    primaryTint: withAlpha(primary, dark ? 0.16 : 0.1),
    planPremium: premium.fg,
    planPremiumSoft: premium.soft,
    planUltra: ultra.fg,
    planUltraSoft: ultra.soft,
    planMod: mod.fg,
    planModSoft: mod.soft,
    onPrimary: pickLabel(primary),
    onAction: pickLabel(fill),
    overlayLight: dark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(24, 24, 28, 0.04)',
    overlayMedium: dark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(24, 24, 28, 0.07)',
    overlayHeavy: n.borderStrong,
    controlGlass: n.surface2,
    controlGlassActive: n.surface3,
    inputGlass: n.surface,
    ...overrides,
  }

  return { colors, action, progress, strip, aurora }
}

export function buildTheme(seed: ThemeSeed): ColorTheme {
  return {
    id: seed.id,
    nameKey: seed.nameKey,
    minRank: seed.minRank,
    dark: buildVariant(seed, 'dark'),
    light: buildVariant(seed, 'light'),
  }
}
