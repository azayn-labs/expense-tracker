# Theme Setting and Icons Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Theme setting (Follow phone / Light / Dark) stored on the phone, every screen readable in both themes, and Ionicons replacing text symbols, with icons on categories.

**Architecture:** `src/ui/theme.ts` holds two palettes with the same keys and a pure `resolveScheme`. A `ThemeProvider` at the root reads the stored preference synchronously and the phone scheme from `useColorScheme`, and exposes the active palette. Screens build styles through `makeStyles(factory)`, memoised per palette, instead of module-level `StyleSheet.create` with fixed colours.

**Tech Stack:** Expo SDK 58, React Native 0.88, `@expo/vector-icons` Ionicons (installed), `expo-file-system` `File`/`Paths` API (installed), `expo-system-ui` (new, needs native rebuild), Jest with `jest-expo`.

**Spec:** `docs/superpowers/specs/2026-12-04-theme-and-icons-design.md`

## Global Constraints

- Preference stored in `settings.json` in `Paths.document` as `{ "theme": "system" | "light" | "dark" }`; missing or unreadable file means `"system"`; not cleared on sign-out.
- `app.config.ts`: `userInterfaceStyle: 'automatic'`; add `expo-system-ui`.
- Both palettes: text on its background passes WCAG AA, contrast at least 4.5:1.
- Dark palette is based on the logo navy `#07033A`; violet `#4B22E8` stays for primary and selected.
- Headers and the sign-in and onboarding screens stay navy in both themes; status bar stays light. The tab bar follows the palette.
- Main actions keep their text label; icons sit beside it. Only `+`, the month arrows and the date arrows become icon-only, each with an `accessibilityLabel`.
- Default category ids `food, groceries, travel, shopping, home, bills, health, other` map to fixed Ionicons; any other id gets `pricetag-outline`. Nothing about icons is stored in Firestore.
- No colour literals outside `src/ui/theme.ts` (white on violet comes from the palette as `onPrimary`).

## Review Focus

1. Phone switches dark/light while the app is open in "Follow phone": the app follows without restart. (Task 1 test: provider re-renders on scheme change.)
2. `settings.json` corrupt or holding an unknown value: app starts in "system", no crash. (Task 1 test.)
3. Disabled buttons and chips (opacity 0.4) on the dark background stay distinguishable from enabled ones. (Task 3 device screenshots; contrast test covers enabled pairs only.)
4. Text inputs in dark: typed text, placeholder and cursor readable; the keyboard follows the scheme (`keyboardAppearance`). (Task 3.)
5. Custom or archived category on a row or chip: shows `pricetag-outline` and the "(hidden)" label, never a missing-glyph box. (Task 2 test.)

---

## File Structure

```
src/ui/theme.ts            palettes, Palette type, resolveScheme, contrastRatio, column (existing file, rewritten)
src/ui/themeStore.ts       loadThemePreference / saveThemePreference (file on the phone)
src/ui/ThemeProvider.tsx   ThemeProvider, useTheme, makeStyles
src/ui/categoryIcons.ts    categoryIcon(id)
src/ui/controls.tsx        Chip and Button gain an optional icon
app/, src/ui/*.tsx         switched to makeStyles; icons added
```

### Task 1: Palettes, preference storage and provider

**Files:**
- Modify: `src/ui/theme.ts`
- Create: `src/ui/themeStore.ts`, `src/ui/ThemeProvider.tsx`
- Test: `src/ui/__tests__/theme.test.ts`, `src/ui/__tests__/themeStore.test.ts`, `src/ui/__tests__/ThemeProvider.test.tsx`

**Interfaces — Produces:**
```ts
// theme.ts
export type ThemePreference = 'system' | 'light' | 'dark';
export type Scheme = 'light' | 'dark';
export interface Palette { navy; violet; onPrimary; background; card; text; muted; border; danger; warnBackground; warnText: string }
export const light: Palette; export const dark: Palette;
export function resolveScheme(pref: ThemePreference, phone: 'light' | 'dark' | null | undefined): Scheme;
export function contrastRatio(a: string, b: string): number; // WCAG relative luminance, #RRGGBB
export const column; // unchanged
// themeStore.ts
export function loadThemePreference(): ThemePreference;   // synchronous
export function saveThemePreference(p: ThemePreference): void; // synchronous, never throws
// ThemeProvider.tsx
export function ThemeProvider({ children }): JSX.Element;
export function useTheme(): { colors: Palette; scheme: Scheme; preference: ThemePreference; setPreference(p: ThemePreference): void };
export function makeStyles<T>(factory: (c: Palette) => T): () => T; // hook, memoised per palette
```
`light` keeps today's values; `colors` export is removed once Task 3 has moved every screen.

- [ ] **Step 1: Write failing tests**
```ts
test.each([['system','dark','dark'],['system','light','light'],['system',null,'light'],['light','dark','light'],['dark','light','dark']])
  ('resolveScheme(%s,%s) is %s', (p, phone, s) => expect(resolveScheme(p as any, phone as any)).toBe(s));
test('contrastRatio', () => { expect(contrastRatio('#000000','#FFFFFF')).toBeCloseTo(21, 0); expect(contrastRatio('#FFFFFF','#FFFFFF')).toBeCloseTo(1, 5); });
test.each([['light', light], ['dark', dark]])('%s palette is readable', (_, c) => {
  for (const [fg, bg] of [[c.text,c.background],[c.text,c.card],[c.muted,c.background],[c.muted,c.card],
    [c.danger,c.background],[c.danger,c.card],[c.onPrimary,c.violet],[c.warnText,c.warnBackground],[c.violet,c.card]])
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(4.5);
});
test('palettes have the same keys', () => expect(Object.keys(dark).sort()).toEqual(Object.keys(light).sort()));
```
themeStore (mock `expo-file-system` with an in-memory `File`): missing file → `'system'`; `'{"theme":"dark"}'` → `'dark'`; `'not json'` → `'system'`; `'{"theme":"blue"}'` → `'system'`; save then load round-trips; save when `write` throws does not throw.
ThemeProvider (mock `useColorScheme` and themeStore): preference `system` with phone `dark` gives `colors === dark`; changing the mocked phone scheme and re-rendering gives `light`; `setPreference('dark')` switches colours and calls `saveThemePreference('dark')`.
`[c.violet, c.card]` covers violet text such as the row action label. If light `violet` on `card` fails 4.5:1, report it rather than changing brand colours silently.
- [ ] **Step 2:** `npx jest src/ui/__tests__/theme src/ui/__tests__/ThemeProvider` fails (missing exports).
- [ ] **Step 3:** Implement. Pick dark values that pass the test. Light `muted` and `danger` may be darkened only if their test fails. `ThemeProvider` holds the preference in state, initialised from `loadThemePreference()`.
- [ ] **Step 4:** Tests pass; `npm run typecheck` passes.
- [ ] **Step 5:** Commit `feat: light and dark palettes with a stored theme preference`.

### Task 2: Category icons

**Files:** Create `src/ui/categoryIcons.ts`; Test `src/ui/__tests__/categoryIcons.test.ts`

**Interfaces — Produces:** `type IconName = React.ComponentProps<typeof Ionicons>['name']`; `categoryIcon(id: string): IconName`.
Map: food `restaurant-outline`, groceries `cart-outline`, travel `airplane-outline`, shopping `bag-handle-outline`, home `home-outline`, bills `receipt-outline`, health `medkit-outline`, other `ellipsis-horizontal-circle-outline`; fallback `pricetag-outline`.

- [ ] **Step 1: Failing tests:** every id in `DEFAULT_CATEGORIES` returns a name present in `Ionicons.glyphMap`; ids `'x1y2'` and `''` return `'pricetag-outline'`; the 8 defaults return 8 distinct icons.
- [ ] **Step 2:** Fails. **Step 3:** Implement. **Step 4:** Passes.
- [ ] **Step 5:** Commit `feat: category icons`.

### Task 3: Themed screens and icons

**Files:** Modify `src/ui/controls.tsx`, `src/ui/ExpenseRow.tsx`, `src/ui/ExpenseForm.tsx`, `src/ui/Gate.tsx`, `src/ui/SessionProvider.tsx` (only if it renders coloured UI), `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `app/(tabs)/index.tsx`, `app/(tabs)/report.tsx`, `app/(tabs)/settings.tsx`, `app/deleted.tsx`, `app/expense/[id].tsx`; Test `src/ui/__tests__/ExpenseForm.test.tsx`, `src/ui/__tests__/controls.test.tsx`

**Interfaces — Consumes:** Task 1 `useTheme`, `makeStyles`; Task 2 `categoryIcon`, `IconName`. **Produces:** `Chip` and `Button` accept `icon?: IconName` (rendered before the label, same colour as the label, size 18). `Chip` accepts `accessibilityLabel?: string` and `label` may be empty when `icon` is set.

- [ ] **Step 1: Failing tests:**
  - controls: `Button` with `icon="trash-outline"` renders the label and an icon; `Chip` with only `icon` and `accessibilityLabel="Previous month"` is found by that label.
  - ExpenseForm: buttons labelled `Earlier date` and `Later date` exist (icon-only); category chips render an icon for `food`; existing tests still pass.
  - ExpenseForm in dark (wrap in `ThemeProvider` with themeStore mocked to `'dark'`): the amount input's `style` colour equals `dark.text`, and `keyboardAppearance` is `'dark'`.
- [ ] **Step 2:** Fails.
- [ ] **Step 3:** Implement:
  - Wrap the root in `ThemeProvider` outside `SessionProvider`. Stack `contentStyle` and tab `sceneStyle` use `colors.background`; tab bar `backgroundColor: colors.card`, `borderTopColor: colors.border`, inactive tint `colors.muted`.
  - Every `StyleSheet.create` with colours becomes `const useStyles = makeStyles((c) => StyleSheet.create({...}))`. All `#fff` become `c.onPrimary`; Gate's `#C9C6E8` moves into the palette.
  - All `TextInput`s get `keyboardAppearance={scheme}` and `placeholderTextColor={colors.muted}`.
  - Icons: FAB `add` (label "Add expense"); report month `chevron-back` / `chevron-forward` ("Previous month" / "Next month"); date `chevron-back` / `chevron-forward` ("Earlier date" / "Later date"); undo bar `arrow-undo-outline`; Delete `trash-outline`; Recently deleted `time-outline`; Export `download-outline`; Sign out `log-out-outline`; Invite `person-add-outline`; Add category `add-circle-outline`; restore in deleted list `arrow-undo-outline`.
  - ExpenseRow: category icon left of the text, in `colors.muted`; pending shows `cloud-upload-outline` plus "waiting to sync"; private shows `lock-closed-outline` next to "Only me".
  - Category chips in the form and Settings show `categoryIcon(c.id)`.
- [ ] **Step 4:** `npm run typecheck && npm test` pass; `grep -rnE "'#[0-9A-Fa-f]{3,8}'" app src | grep -v theme.ts` prints nothing.
- [ ] **Step 5:** Commit `feat: themed screens and icons`.

### Task 4: Theme setting, native config, device check

**Files:** Modify `app/(tabs)/settings.tsx`, `app.config.ts`, `package.json`, `package-lock.json`

**Interfaces — Consumes:** `useTheme().preference/setPreference`.

- [ ] **Step 1:** Failing test `src/ui/__tests__/ThemePicker.test.tsx` (wrapped in `ThemeProvider`, themeStore mocked): `ThemePicker` shows "Follow phone", "Light", "Dark" with "Follow phone" selected; pressing "Dark" marks Dark selected and calls `saveThemePreference('dark')`. Run: fails.
- [ ] **Step 2:** Implement `ThemePicker()` in `src/ui/ThemePicker.tsx`: a `Section` "Theme" with three Chips, "Follow phone" (`phone-portrait-outline`), "Light" (`sunny-outline`), "Dark" (`moon-outline`). Place it in Settings above Recently deleted. Test passes.
- [ ] **Step 3:** `npx expo install expo-system-ui`; set `userInterfaceStyle: 'automatic'`. `npx expo config --type public | grep userInterfaceStyle` shows `automatic`.
- [ ] **Step 4:** Tell the user a rebuild is starting. `npx expo prebuild -p android --clean`, then `cd android && NODE_ENV=production ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a`. Check the APK's signing SHA-1 is still `5e8f16…f625` (prebuild `--clean` regenerates the template debug key).
- [ ] **Step 5:** Install on the Fold and the emulator. Screenshot on the emulator in Light and Dark: Expenses (with a pending and a private row), add form with keypad open and closed, Report, Settings, Recently deleted. Screenshot the Fold cover screen in Dark. Switch the emulator's system theme (`adb shell cmd uimode night yes|no`) while on "Follow phone": app follows. Force-stop and reopen in Dark: no light flash. Ask the user to check the inner screen.
- [ ] **Step 6:** `npm run typecheck && npm test && npm run test:rules` pass. Commit `feat: theme setting`.
