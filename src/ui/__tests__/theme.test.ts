import { resolveScheme, type ThemePreference } from '../theme';

test.each<[ThemePreference, 'light' | 'dark' | null, 'light' | 'dark']>([
  ['system', 'dark', 'dark'],
  ['system', 'light', 'light'],
  ['system', null, 'light'],
  ['light', 'dark', 'light'],
  ['dark', 'light', 'dark'],
])('resolveScheme(%s, %s) is %s', (pref, phone, scheme) => expect(resolveScheme(pref, phone)).toBe(scheme));
