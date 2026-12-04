# Azayn Health tab bar: design (small change)

User-approved 2026-12-04 ("I am fine in copying it"); part of the Health look that option B had left out.

- Copy `apps/web/mobile/src/shared/ui/bottom-tab-bar.tsx` from `azayn-labs/healthu` @ `26362f7` nearly verbatim as
  `src/ui/BottomTabBar.tsx`: the floating notch bar, the gradient ball in the theme's `action` fill hopping between
  tabs, only the active tab labelled, reduced motion respected. Only imports change (Azayn's Text, theme, metrics).
- Azayn adds `useStyles(createStyles)` and `useTracking()` to its theme module so the copy compiles unchanged.
- New native dependency `react-native-svg` (one rebuild).
- Wired into the existing Expenses / Report / Settings tabs through the tab navigator's `tabBar` option.
- **Departure from Health (user, after seeing it on the Fold):** Health keeps the bar as a sibling below the screen,
  which cut the Settings content off in a hard line. Azayn lays the bar over the screens (`src/ui/FloatingTabBar.tsx`)
  so content flows underneath; tab screens add `useTabBarSpace()` bottom padding, and the + button and Undo bar sit
  above the bar.
- Rejected: rebuilding a lookalike (more work, drifts from Health).
- Verification: tests for tab roles, labels and selection; device check on the Fold of the hop, the notch and the
  + button above the bar.
