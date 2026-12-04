# Azayn Health look and colour themes: design

Asked for by the user on 2026-12-04, after the light/dark theme shipped (`2026-12-04-theme-and-icons-design.md`).
This replaces that design's palettes and its Theme section; its storage, icons and "follow phone" behaviour stay.

## Intent
- The user wants Azayn Expense to look like their Azayn Health app, which they use daily, including Health's
  choice of colour themes ("the key point").
- Health's mobile code says its look is the shared Azayn Pay look, so this makes Expense a member of the same
  family of apps.
- Source: `github.com/azayn-labs/healthu`, branch `develop`, commit `26362f7`, folder `apps/web/mobile`.

## Decided by the user
- Approach B: Health's colours, all 7 colour themes, the top-of-screen glow ("aurora"), gradient/lime primary
  button, Inter font, Health's panels, borders and corner radii. Azayn keeps its normal bottom tab bar, coloured by
  the theme. Health's floating tab bar is not copied.
- The user looked at the themes on their phone through this session; they use Orange in dark.

## My calls (the user may change them)
- Default for a fresh install: colour theme Azayn Blue, appearance System (both as in Health).
- All 7 themes are free. Health's plan tiers, previews and entitlement code are not copied.
- Both choices live in the existing `settings.json` on the phone: `{ "theme": "system"|"light"|"dark",
  "colorTheme": "azayn"|"mono"|"green"|"yellow"|"violet"|"orange"|"rose" }`. Unknown or missing values read as the
  defaults and are never written back.
- Copied from Health and kept as close to verbatim as possible, each with a header naming the source commit:
  `tokens.ts` (palettes, gradient, aurora), `theme-generator.ts` (pure, no imports), and the theme registry without
  `minRank`. Theme names become plain English strings ("Azayn Blue", "Mono", ...), since Azayn has no i18n.
- Health's contrast checks become Jest tests over every generated theme in both schemes (same pairs, same
  thresholds, Azayn Blue skipped exactly as Health skips it), plus a golden test: the resolved themes equal
  Health's `themes.golden.json` at that commit, ignoring `nameKey` and `minRank`. Health's own changes therefore
  never drift in silently; re-copying is a deliberate step.
- Azayn's own palette and `Palette` type are replaced by Health's token names (`background`, `surface`,
  `textPrimary`, `primary`, `error`, ...). The fixed navy header and navy sign-in pages go: every screen,
  including sign-in and onboarding, stands on the theme's background with the aurora at the top, as in Health.
  Headers are transparent over the aurora, with `textPrimary` titles.
- Components follow Health's equivalents: primary button = the theme's `action` gradient with `onAction` label;
  secondary = raised surface with a strong border; danger = `error` text; chips, cards and inputs follow Health's
  `chip.tsx`, `card.tsx`/`panel.tsx` and `text-field.tsx`; radii and spacing from Health's `theme.ts`.
- Report bars use the theme's `progress` gradient. The sync-error banner uses `warning` on `warningBg`.
- Settings → Theme becomes two parts, as in Health: "Appearance" (Light / Dark / System as a segmented control)
  and "Colour theme" (7 tiles, each showing its progress and button colours like Health's picker; the selected
  one ringed and ticked). Changing either repaints at once.
- Inter (400, 500, 600, 700) via `@expo-google-fonts/inter`. Until the fonts load, the app shows only the theme's
  background, so text never flashes in another font. Status bar icons are dark in light and light in dark.
- The launcher icon and the sign-in logo stay as they are (Task 11).

## Non-goals
- Floating tab bar, plan tiers, previews, account sync of the theme, Health's i18n.

## Anti-goals
- Any text pair below Health's own contrast thresholds in a generated theme.
- A flash of the default theme or font at startup for someone who picked another.
- Colour alone carrying meaning (Green and Yellow sit near success and warning): status keeps its icon and word.

## Approaches considered
| Option | Trade-off | Result |
|---|---|---|
| A. Full copy, including the floating tab bar | Closest match; the tab bar alone is ~430 lines and its own device work | Not chosen |
| **B. Colours, themes, surfaces, glow, font; normal tab bar** | Most of the recognisable look at about half the work of A | **Chosen by the user** |
| C. Colours only | Smallest; would look like a cousin of Health, not a sibling | Not chosen |

## Verification
- Jest: Health's contrast pairs for all 6 generated themes × 2 schemes; golden equality; settings file fallbacks
  for both keys; picker selects and saves; existing form, control and provider tests still pass.
- Device: emulator screenshots of every screen in Azayn Blue light and dark, plus Orange dark and Mono light; the
  Fold cover screen in Orange dark next to Azayn Health for a side-by-side check by the user; cold start with a
  non-default theme shows no default colours or fallback font.

## Left to the builder
- How Health's component styles map onto each Azayn screen, within the rules above.
