# Azayn Health Look Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Azayn Expense wears Azayn Health's look (colours, 7 colour themes, aurora, gradient/lime button, Inter, panels) with a picker in Settings.

**Architecture:** Health's pure colour code (tokens, generator, registry) is copied into `src/ui/look/` and pinned by a golden test and Health's contrast pairs. `ThemeProvider` resolves appearance × colour theme to one variant (`colors`, `action`, `progress`, `aurora`). Shared controls and a `ScreenBackground` re-skin every screen; screens only change which tokens they read.

**Tech Stack:** Expo SDK 58, RN 0.88, `expo-linear-gradient`, `@expo-google-fonts/inter`, `expo-font` (installed), Ionicons, Jest.

**Spec:** `docs/superpowers/specs/2026-12-04-azayn-health-look-design.md`

**Source:** `github.com/azayn-labs/healthu` `develop` @ `26362f7`, `apps/web/mobile/src/shared/ui/{tokens,theme-generator,themes,theme}.ts`, `scripts/themes.golden.json`, components `chip.tsx panel.tsx text-field.tsx action-button.tsx screen-background.tsx segmented-tabs.tsx`, `features/user/profile/color-theme-picker.tsx`.

## Global Constraints

- Defaults: colour theme `azayn` (Azayn Blue), appearance `system`.
- `settings.json` in `Paths.document`: `{ "theme": "system"|"light"|"dark", "colorTheme": "azayn"|"mono"|"green"|"yellow"|"violet"|"orange"|"rose" }`; unknown or missing values read as defaults and are never written back.
- All 7 themes free; no tiers, previews or entitlement code.
- Copied files keep Health's code and values; each starts with a comment naming the source path and commit `26362f7`.
- Theme names: "Azayn Blue", "Mono", "Green", "Yellow", "Violet", "Orange", "Rose".
- No colour literals outside `src/ui/look/` (and tests).
- Every `Text` uses an Inter family: `Inter_400Regular`, `Inter_500Medium`, `Inter_600SemiBold`, `Inter_700Bold`; no `fontWeight` (Android ignores it with custom fonts).
- Health's floating tab bar is not copied; the normal tab bar uses `surface`, `border`, active `primary`, inactive `textTertiary`.
- Keep the earlier behaviour: Follow phone switches live; `Appearance.setColorScheme` mirrors the appearance; icons as before.

## Review Focus

1. Cold start with Orange + Dark stored while the phone is light: no frame in Azayn Blue, light, or the system font. (Task 3 test: nothing but the background renders until fonts are loaded; device check in Task 5.)
2. `settings.json` from the previous build (`{"theme":"dark"}`, no `colorTheme`): keeps Dark, colour theme Azayn Blue. (Task 2 test.)
3. Lime button themes (Mono, Violet, Orange, Rose): button label is charcoal `onAction`, never white. (Task 3 test.)
4. Sync-error banner and "waiting to sync" stay readable and keep icon + word in Green and Yellow. (Task 1 contrast pairs cover `warning`/`warningBg`; Task 4 keeps the icons.)
5. Headers transparent over the aurora: list content must not slide under the header. (Task 4: screens pad by `useHeaderHeight()`; device screenshots.)

---

## File Structure

```
src/ui/look/tokens.ts           copied: palettes, gradient, aurora, shadow, Palette type
src/ui/look/themeGenerator.ts   copied verbatim (pure)
src/ui/look/colorThemes.ts      copied registry without minRank/nameKey; adds `name`
src/ui/look/metrics.ts          copied spacing/radius/fontSize from Health theme.ts; `fonts` map
src/ui/theme.ts                 resolveScheme, ThemePreference, Scheme, column (old palettes removed)
src/ui/themeStore.ts            loadSettings / saveThemePreference / saveColorTheme
src/ui/ThemeProvider.tsx        provider, useTheme, makeStyles
src/ui/ScreenBackground.tsx     aurora ground
src/ui/controls.tsx             Button (gradient), Chip, Section, TextField style helper
src/ui/ThemePicker.tsx          Appearance segmented + colour tiles
```

### Task 1: Health colour code and its checks

**Files:** Create `src/ui/look/{tokens,themeGenerator,colorThemes,metrics}.ts`, `src/ui/__tests__/support/themes.golden.json` (copied); Test `src/ui/__tests__/colorThemes.test.ts`

**Interfaces — Produces:**
```ts
// tokens.ts: darkColors, lightColors, Palette, gradientColors, stripGradientColors, auroraColors, shadow (as Health)
// themeGenerator.ts: Gradient, Aurora, ThemeVariant, buildTheme, contrast, WHITE (as Health; ThemeSeed/ColorTheme without minRank/nameKey, plus name)
// colorThemes.ts
export const COLOR_THEME_IDS = ['azayn','mono','green','yellow','violet','orange','rose'] as const;
export type ColorThemeId = (typeof COLOR_THEME_IDS)[number];
export const DEFAULT_COLOR_THEME_ID: ColorThemeId = 'azayn';
export interface ColorTheme { id: ColorThemeId; name: string; dark: ThemeVariant; light: ThemeVariant }
export const COLOR_THEMES: readonly ColorTheme[];
export function isColorThemeId(v: unknown): v is ColorThemeId;
export function resolveColorTheme(id: string | null | undefined): ColorTheme;
// metrics.ts: spacing, radius, fontSize (Health values); fonts = { regular: 'Inter_400Regular', medium: 'Inter_500Medium', semibold: 'Inter_600SemiBold', bold: 'Inter_700Bold' }
```

- [ ] **Step 1: Failing tests** in `colorThemes.test.ts`:
  - golden: for every theme, `{dark, light}` deep-equals the golden entry with the same id (golden's `nameKey`/`minRank` ignored); ids equal `COLOR_THEME_IDS`; names in order equal the Global Constraints list.
  - Health's contrast pairs for every theme except `azayn`, both schemes, thresholds as in Health's `check-themes.mjs` (text pairs 4.5; progress vs `surface3` 3; progress vs `surface` 3 light / 1 dark; focus ring `primary` vs `surface` 3; white on every `strip` stop 4.5). Pill pairs included.
  - `resolveColorTheme('nope')`, `(null)`, `(undefined)` → Azayn Blue; `isColorThemeId('rose')` true, `('Rose')` false.
- [ ] **Step 2:** `npx jest src/ui/__tests__/colorThemes` fails (modules missing).
- [ ] **Step 3:** Copy the four files and the golden; strip `minRank`/`nameKey`/rank types; add `name`.
- [ ] **Step 4:** Passes; `npm run typecheck` passes.
- [ ] **Step 5:** Commit `feat: Azayn Health colour themes`.

### Task 2: Stored choices and provider

**Files:** Modify `src/ui/theme.ts`, `src/ui/themeStore.ts`, `src/ui/ThemeProvider.tsx`; Test `src/ui/__tests__/{theme,themeStore,ThemeProvider}.test.ts(x)`

**Interfaces — Consumes:** Task 1. **Produces:**
```ts
// themeStore.ts
export interface StoredLook { theme: ThemePreference; colorTheme: ColorThemeId }
export function loadLook(): StoredLook;                          // sync, never throws
export function saveLook(look: StoredLook): void;                // never throws
// ThemeProvider.tsx
useTheme(): { colors: Palette; action: Gradient; progress: Gradient; aurora: Aurora; scheme: Scheme;
  preference: ThemePreference; setPreference(p): void; colorThemeId: ColorThemeId; setColorTheme(id): void }
makeStyles(factory: (c: Palette) => T): () => T                  // unchanged
```
- [ ] **Step 1: Failing tests:**
  - themeStore: `{"theme":"dark"}` → `{theme:'dark', colorTheme:'azayn'}`; `{"theme":"light","colorTheme":"orange"}` round-trips; `{"colorTheme":"teal"}` → azayn; bad JSON → defaults; save of one key keeps the other; failed write does not throw.
  - ThemeProvider: stored `orange` + `dark` → `colors === resolveColorTheme('orange').dark.colors`, `action` equals Orange dark's action; `setColorTheme('mono')` repaints and saves `{theme, colorTheme:'mono'}`; existing follow-phone and `Appearance.setColorScheme` tests kept.
  - theme.test: remove the old palette contrast tests; keep `resolveScheme`.
- [ ] **Step 2:** Fail. **Step 3:** Implement; delete `light`, `dark`, `contrastRatio`, old `Palette` from `theme.ts`. Screens will not typecheck until Task 4: keep a temporary `legacy` adaptor in `ThemeProvider` that maps the old key names (`navy→background`, `card→surface`, `text→textPrimary`, `muted→textTertiary`, `violet→primary`, `accent→primary`, `onPrimary→onPrimary`, `danger→error`, `warnBackground→warningBg`, `warnText→warning`, `border→borderStrong`, `onNavy→textPrimary`, `onNavyMuted→textSecondary`, `navyField→inputGlass`, `navyFieldText→textPrimary`, `navyFieldMuted→textTertiary`) so the app still builds; Task 4 removes it.
- [ ] **Step 4:** `npm run typecheck && npx jest` pass. **Step 5:** Commit `feat: store and provide the colour theme`.

### Task 3: Shared look: fonts, background, controls

**Files:** Create `src/ui/ScreenBackground.tsx`, `src/ui/FontGate.tsx`; Modify `src/ui/controls.tsx`, `app/_layout.tsx`, `package.json`; Test `src/ui/__tests__/{controls,FontGate}.test.tsx`

**Interfaces — Produces:** `ScreenBackground({children, style?})`; `FontGate({children})` (renders only a `View` with `colors.background` until `useFonts` resolves); `Button({label, icon?, onPress, disabled?, kind?: 'primary'|'secondary'|'danger'})`; `Chip` (unchanged props); `inputStyle(c: Palette)` returns Health's text-field box style; `Section` unchanged.
- [ ] **Step 1:** `npx expo install expo-linear-gradient @expo-google-fonts/inter`. Jest maps `expo-linear-gradient` to a `View` stand-in in `src/ui/__tests__/support/` that exposes `colors` as a prop.
- [ ] **Step 2: Failing tests:**
  - primary Button under Orange dark: gradient `colors` equal Orange dark `action`; label colour equals `onAction` and is not `#ffffff` (lime fill).
  - secondary Button: no gradient; background `controlGlass`, border `borderStrong`. Danger: label `error`.
  - selected Chip: background `primaryTint`, border `primary`, label `primary`; unselected: `controlGlass`, `borderStrong`, label `textSecondary` (Health `chip.tsx`).
  - FontGate: with `useFonts` mocked `[false]`, children are not rendered; `[true]` renders them.
- [ ] **Step 3:** Implement from Health's `action-button.tsx`, `chip.tsx`, `text-field.tsx`, `screen-background.tsx` (aurora height 380). Root layout: `ThemeProvider > FontGate > SessionProvider > Stack`; `StatusBar` style `light` in dark, `dark` in light.
- [ ] **Step 4:** Pass. **Step 5:** Commit `feat: Azayn Health controls, aurora and Inter`.

### Task 4: Screens

**Files:** Modify `app/_layout.tsx`, `app/(tabs)/{_layout,index,report,settings}.tsx`, `app/deleted.tsx`, `src/ui/{ExpenseRow,ExpenseForm,Gate}.tsx`, `src/ui/ThemeProvider.tsx` (remove `legacy`); Test `src/ui/__tests__/ExpenseForm.test.tsx`

**Interfaces — Consumes:** Tasks 2-3.
- [ ] **Step 1: Failing test:** ExpenseForm under Orange dark: amount input colour `textPrimary`, placeholder `textTertiary`, `selectionColor` `primary`; Save is a primary Button (lime gradient).
- [ ] **Step 2:** Fail. **Step 3:** Restyle:
  - Every screen wrapped in `ScreenBackground`; Stack and Tabs headers `headerTransparent: true`, `headerTintColor: textPrimary`, title font `fonts.semibold`; content padded by `useHeaderHeight()`.
  - Tab bar: `surface`, top border `border`, active `primary`, inactive `textTertiary`.
  - Cards (rows, report cards): `surface`, 1px `border`, radius `radius.lg`, `shadow.card` per Health `panel.tsx`.
  - Inputs use `inputStyle`; `placeholderTextColor` `textTertiary`; `selectionColor`/`cursorColor` `primary`.
  - Report bars: `LinearGradient` with `progress`, track `surface3`.
  - Sync banner and Gate errors: `warning` on `warningBg` (errors `error` on `errorBg`), icon kept.
  - Gate pages: `ScreenBackground`, text `textPrimary`/`textSecondary`, input `inputStyle`.
  - Every text style uses `fonts.*`, no `fontWeight`.
  - Remove the `legacy` adaptor; `grep -rnE "fontWeight|'#[0-9A-Fa-f]{3,8}'" app src | grep -v -e src/ui/look -e __tests__` prints nothing.
- [ ] **Step 4:** `npm run typecheck && npx jest` pass. **Step 5:** Commit `feat: Azayn Health look on every screen`.

### Task 5: Theme picker, build, device check

**Files:** Modify `src/ui/ThemePicker.tsx`; Test `src/ui/__tests__/ThemePicker.test.tsx`
- [ ] **Step 1: Failing tests:** sections "Appearance" (buttons "Light", "Dark", "System", selected follows preference) and "Colour theme" (7 buttons named as in Global Constraints; pressing "Orange" marks it selected with accessibility state `selected` and saves `colorTheme:'orange'`).
- [ ] **Step 2:** Fail. **Step 3:** Implement after Health's `segmented-tabs.tsx` and `color-theme-picker.tsx` tile (mini preview: a progress bar in the theme's `progress` and a button bar in its `action`, both from the current scheme; selected tile ringed in `primary` with a checkmark). No tier groups.
- [ ] **Step 4:** Pass; `npm run typecheck && npx jest && npm run test:rules` pass. Commit `feat: colour theme picker`.
- [ ] **Step 5:** Tell the user a rebuild starts. `npx expo prebuild -p android --clean`, `assembleRelease` (arm64), signer SHA-1 still `5e8f16…f625`. Install on the Fold and the emulator.
- [ ] **Step 6:** Emulator screenshots: Azayn Blue light and dark (list, form, report, settings, sign-in not needed), Orange dark, Mono light. Cold start with Orange + Dark while the emulator is light: no Azayn Blue/light/system-font frame. Fold cover: set Azayn to Orange via Settings only if the user asks; otherwise screenshot as it is.
