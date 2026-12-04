const mockDisk = new Map<string, string>();
let mockFailWrites = false;

jest.mock('expo-file-system', () => ({
  Paths: { document: 'doc://' },
  File: class {
    uri: string;
    constructor(dir: string, name: string) { this.uri = dir + name; }
    get exists() { return mockDisk.has(this.uri); }
    textSync() { if (!mockDisk.has(this.uri)) throw new Error('missing'); return mockDisk.get(this.uri)!; }
    create() { if (mockFailWrites) throw new Error('mockDisk full'); }
    write(text: string) { if (mockFailWrites) throw new Error('mockDisk full'); mockDisk.set(this.uri, text); }
  },
}));

import { loadThemePreference, saveThemePreference } from '../themeStore';

beforeEach(() => { mockDisk.clear(); mockFailWrites = false; });

test('missing file means system', () => expect(loadThemePreference()).toBe('system'));

test.each([
  ['{"theme":"dark"}', 'dark'],
  ['{"theme":"light"}', 'light'],
  ['not json', 'system'],
  ['{"theme":"blue"}', 'system'],
  ['null', 'system'],
])('file %j loads as %s', (text, pref) => {
  mockDisk.set('doc://settings.json', text);
  expect(loadThemePreference()).toBe(pref);
});

test('save then load round-trips', () => {
  saveThemePreference('dark');
  expect(loadThemePreference()).toBe('dark');
});

test('a failed save does not throw', () => {
  mockFailWrites = true;
  expect(() => saveThemePreference('dark')).not.toThrow();
});
