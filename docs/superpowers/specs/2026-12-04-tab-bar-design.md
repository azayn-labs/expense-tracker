# Azayn Health tab bar: design (small change)

User-approved 2026-12-04 ("I am fine in copying it"); part of the Health look that option B had left out.

- Copy `apps/web/mobile/src/shared/ui/bottom-tab-bar.tsx` from `azayn-labs/healthu` @ `26362f7` nearly verbatim as
  `src/ui/BottomTabBar.tsx`: the floating notch bar, the gradient ball in the theme's `action` fill hopping between
  tabs, only the active tab labelled, reduced motion respected. Only imports change (Azayn's Text, theme, metrics).
- Azayn adds `useStyles(createStyles)` and `useTracking()` to its theme module so the copy compiles unchanged.
- New native dependency `react-native-svg` (one rebuild).
- Wired into the existing Expenses / Report / Settings tabs through the tab navigator's `tabBar` option. The bar is a
  sibling of the screen, as in Health, so nothing slides under it and screens need no bottom padding.
- Rejected: rebuilding a lookalike (more work, drifts from Health).
- Verification: tests for tab roles, labels and selection; device check on the Fold of the hop, the notch and the
  + button above the bar.
