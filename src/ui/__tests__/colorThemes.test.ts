import golden from './support/themes.golden.json';
import { COLOR_THEME_IDS, COLOR_THEMES, isColorThemeId, resolveColorTheme } from '../look/colorThemes';
import { contrast, WHITE } from '../look/themeGenerator';

type Variant = (typeof COLOR_THEMES)[number]['dark'];

test('themes, ids and names are as in Azayn Health', () => {
  expect(COLOR_THEMES.map((t) => t.id)).toEqual([...COLOR_THEME_IDS]);
  expect(COLOR_THEMES.map((t) => t.name)).toEqual(['Azayn Blue', 'Mono', 'Green', 'Yellow', 'Violet', 'Orange', 'Rose']);
});

test.each(COLOR_THEMES.map((t) => [t.id, t] as const))('%s matches Azayn Health exactly (golden @26362f7)', (id, theme) => {
  const expected = golden.find((g) => g.id === id)!;
  expect({ dark: theme.dark, light: theme.light }).toEqual({ dark: expected.dark, light: expected.light });
});

// Azayn Health's check-themes.mjs, as Jest. Azayn Blue is hand-written and skipped there too.
const generated = COLOR_THEMES.filter((t) => t.id !== 'azayn')
  .flatMap((t) => (['dark', 'light'] as const).map((s) => [`${t.id}/${s}`, t[s], s] as [string, Variant, 'dark' | 'light']));

test.each(generated)('%s is readable', (_, v, scheme) => {
  const c = v.colors;
  const pairs: [string, string, string, number][] = [
    ['text on ground', c.textPrimary, c.background, 4.5],
    ['secondary text on panel', c.textSecondary, c.surface, 4.5],
    ['tertiary text on panel', c.textTertiary, c.surface, 4.5],
    ['primary text on ground', c.primary, c.background, 4.5],
    ['primary text on panel', c.primary, c.surface, 4.5],
    ['primary text on its soft fill', c.primary, c.primarySoft, 4.5],
    ['onPrimary label on primary', c.onPrimary, c.primary, 4.5],
    ['onAction label on the button fill', c.onAction, v.action[0], 4.5],
    ['error on its fill', c.error, c.errorBg, 4.5],
    ['warning on its fill', c.warning, c.warningBg, 4.5],
    ['Premium pill', c.planPremium, c.planPremiumSoft, 4.5],
    ['Ultra pill', c.planUltra, c.planUltraSoft, 4.5],
    ['Moderator pill', c.planMod, c.planModSoft, 4.5],
    ['focus ring vs panel', c.primary, c.surface, 3],
    ...v.progress.flatMap((stop): [string, string, string, number][] => [
      ['progress fill vs track', stop, c.surface3, 3],
      ['progress fill vs panel', stop, c.surface, scheme === 'light' ? 3 : 1],
    ]),
    ...v.strip.map((stop): [string, string, string, number] => ['white text on strip', WHITE, stop, 4.5]),
  ];
  for (const [what, fg, bg, min] of pairs) expect([what, contrast(fg, bg) >= min]).toEqual([what, true]);
});

test('unknown ids fall back to Azayn Blue', () => {
  for (const id of ['nope', null, undefined, 'Rose']) expect(resolveColorTheme(id).id).toBe('azayn');
  expect(isColorThemeId('rose')).toBe(true);
  expect(isColorThemeId('Rose')).toBe(false);
});
