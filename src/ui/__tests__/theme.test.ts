import { contrastRatio, dark, light, resolveScheme, type ThemePreference } from '../theme';

test.each<[ThemePreference, 'light' | 'dark' | null, 'light' | 'dark']>([
  ['system', 'dark', 'dark'],
  ['system', 'light', 'light'],
  ['system', null, 'light'],
  ['light', 'dark', 'light'],
  ['dark', 'light', 'dark'],
])('resolveScheme(%s, %s) is %s', (pref, phone, scheme) => expect(resolveScheme(pref, phone)).toBe(scheme));

test('contrastRatio follows WCAG', () => {
  expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
  expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  expect(contrastRatio('#767676', '#FFFFFF')).toBeCloseTo(4.54, 1);
});

test.each([['light', light], ['dark', dark]] as const)('%s palette is readable (AA, 4.5:1)', (_, c) => {
  const pairs: [string, string, string][] = [
    ['text/background', c.text, c.background], ['text/card', c.text, c.card],
    ['muted/background', c.muted, c.background], ['muted/card', c.muted, c.card],
    ['danger/background', c.danger, c.background], ['danger/card', c.danger, c.card],
    ['onPrimary/violet', c.onPrimary, c.violet], ['warnText/warnBackground', c.warnText, c.warnBackground],
    ['accent/card', c.accent, c.card], ['onNavy/navy', c.onNavy, c.navy], ['onNavyMuted/navy', c.onNavyMuted, c.navy],
    ['navyFieldText/navyField', c.navyFieldText, c.navyField], ['navyFieldMuted/navyField', c.navyFieldMuted, c.navyField],
  ];
  for (const [name, fg, bg] of pairs) expect([name, contrastRatio(fg, bg) >= 4.5]).toEqual([name, true]);
});

test.each([['light', light], ['dark', dark]] as const)('%s: fields on the navy pages stand out (3:1)', (_, c) => {
  expect(contrastRatio(c.navyField, c.navy)).toBeGreaterThanOrEqual(3);
});

test('palettes have the same keys', () => expect(Object.keys(dark).sort()).toEqual(Object.keys(light).sort()));
