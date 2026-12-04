const mockDisk = new Map<string, string>();
let mockFailWrites = false;

jest.mock('expo-file-system', () => ({
  Paths: { document: 'doc://' },
  File: class {
    uri: string;
    constructor(dir: string, name: string) { this.uri = dir + name; }
    get exists() { return mockDisk.has(this.uri); }
    textSync() { if (!mockDisk.has(this.uri)) throw new Error('missing'); return mockDisk.get(this.uri)!; }
    create() { if (mockFailWrites) throw new Error('disk full'); }
    write(text: string) { if (mockFailWrites) throw new Error('disk full'); mockDisk.set(this.uri, text); }
  },
}));

import { loadLook, saveLook } from '../themeStore';

const FILE = 'doc://settings.json';
beforeEach(() => { mockDisk.clear(); mockFailWrites = false; });

test('missing file means the defaults', () => expect(loadLook()).toEqual({ theme: 'system', colorTheme: 'azayn' }));

test.each([
  ['{"theme":"dark"}', { theme: 'dark', colorTheme: 'azayn' }], // written by the previous build
  ['{"theme":"light","colorTheme":"orange"}', { theme: 'light', colorTheme: 'orange' }],
  ['{"theme":"blue","colorTheme":"teal"}', { theme: 'system', colorTheme: 'azayn' }],
  ['{"colorTheme":"Rose"}', { theme: 'system', colorTheme: 'azayn' }],
  ['not json', { theme: 'system', colorTheme: 'azayn' }],
  ['null', { theme: 'system', colorTheme: 'azayn' }],
])('file %s loads as %j', (text, look) => {
  mockDisk.set(FILE, text);
  expect(loadLook()).toEqual(look);
});

test('save then load round-trips', () => {
  saveLook({ theme: 'dark', colorTheme: 'rose' });
  expect(loadLook()).toEqual({ theme: 'dark', colorTheme: 'rose' });
});

test('an unknown colour theme read from disk is never written back', () => {
  mockDisk.set(FILE, '{"theme":"dark","colorTheme":"teal"}');
  loadLook();
  expect(mockDisk.get(FILE)).toBe('{"theme":"dark","colorTheme":"teal"}');
});

test('a failed save does not throw', () => {
  mockFailWrites = true;
  expect(() => saveLook({ theme: 'dark', colorTheme: 'mono' })).not.toThrow();
});

test('the space choice is kept, and unknown values are dropped', () => {
  mockDisk.set(FILE, '{"theme":"dark","colorTheme":"rose","space":"personal"}');
  expect(loadLook()).toEqual({ theme: 'dark', colorTheme: 'rose', space: 'personal' });
  mockDisk.set(FILE, '{"space":"office"}');
  expect(loadLook().space).toBeUndefined();
});

test('saving one choice keeps the others in the file', () => {
  saveLook({ theme: 'dark', colorTheme: 'rose' });
  saveLook({ space: 'personal' });
  expect(loadLook()).toEqual({ theme: 'dark', colorTheme: 'rose', space: 'personal' });
  saveLook({ theme: 'light' });
  expect(loadLook()).toEqual({ theme: 'light', colorTheme: 'rose', space: 'personal' });
});
