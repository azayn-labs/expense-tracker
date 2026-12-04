# Theme setting and icons: design

Small change inside stage 1. Asked for by the user on 2026-12-04 after first seeing the connected build.

## Intent
- The user wants a dark theme, chosen in Settings: follow the phone, light, or dark.
- The user wants real icons from an icon set instead of text symbols, including icons on categories.
- Why: not stated beyond preference. Assumed: comfort at night and a more finished look.

## Goals
- Settings has "Theme": Follow phone (default), Light, Dark. The change applies at once, without restarting.
- Every screen is readable in both themes on the Fold 7 cover and inner screens and on a normal phone: text, disabled buttons, the write-error banner, the "waiting to sync" marker, danger red.
- Text symbols used as icons are replaced by Ionicons: the add button `+`, the report month arrows `‹ ›`, the date buttons `‹ Earlier` / `Later ›`.
- Buttons for actions get an icon beside their label (back, delete, undo, restore, export, sign out, invite, add category). The "waiting to sync" marker becomes an icon plus text.
- Categories show an icon in the category chips and on each expense row.

## Non-goals
- No icon picker for categories, and no icon stored in Firestore.
- No theme sync between devices or accounts.
- No redesign of layouts, and no new launcher icon (Task 11 is separate).

## Anti-goals
- A flash of the wrong theme at startup.
- Any colour pair in either theme that is hard to read.
- Icon-only buttons for main actions: labels stay.

## Approaches considered (theme storage)
| Option | Trade-off | Result |
|---|---|---|
| **A file on the phone via `expo-file-system` (already installed)** | Read synchronously at startup, so no flash; survives sign-out; per phone | **Chosen by the user** |
| `users/{uid}` in Firestore | Follows the account, but needs a rules change, flashes until loaded, lost on sign-out | Rejected |
| AsyncStorage | New native dependency, asynchronous read (flash), nothing gained | Rejected |

Icons: Ionicons from `@expo/vector-icons`, already used by the tab bar. Category icons: the user chose icons on categories.

## Design
Decided by the user: the three-way setting in Settings; stored on the phone; Ionicons; icons on categories.

My calls (the user may change them):
- Storage: `settings.json` in the app's document folder, `{ "theme": "system" | "light" | "dark" }`. A missing or unreadable file means "system". Not cleared on sign-out.
- `app.config.ts` changes `userInterfaceStyle` to `automatic` and adds `expo-system-ui` (needs a native rebuild).
- Colours: `theme.ts` exports a light and a dark palette with the same keys. Screens read the active palette with a `useTheme()` hook and build styles from it (memoised per palette), instead of module-level `StyleSheet.create` with fixed colours. The hard-coded `#fff` and `#C9C6E8` values move into the palettes.
- Dark palette based on the logo navy `#07033A`: background a near-black navy, cards one step lighter, borders lighter still, violet kept for selected and primary, danger and warning colours adjusted so text on them passes WCAG AA contrast (4.5:1).
- Headers and the sign-in and onboarding screens stay navy in both themes; the status bar stays light. The tab bar (white today) follows the theme's card colour.
- Category icons: a fixed map from default category ids (`food, groceries, travel, shopping, home, bills, health, other`) to Ionicons names; any other id gets a generic tag icon. Lives in `src/ui/`, with a unit test that every default id has an icon.
- The theme choice is pure logic (`system` + phone scheme → light or dark) tested in `src/ui/__tests__`.

## Verification
- Unit tests: theme resolution; every default category has an icon; file read falls back to "system" on a missing or corrupt file.
- Contrast: a unit test computing the contrast ratio of the main text/background pairs in both palettes (at least 4.5:1).
- Device: screenshots of every screen in light and dark on the Fold cover screen and the emulator; the inner screen checked by the user unfolding the phone; switch theme in Settings and see it change without restarting; restart the app in dark and see no light flash.

## Left to the builder
- Exact palette values within the rules above.
- Exact Ionicons names.
