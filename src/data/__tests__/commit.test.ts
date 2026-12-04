jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: () => ({}),
  writeBatch: () => ({ set: jest.fn(), update: jest.fn(), delete: jest.fn(), commit: async () => undefined }),
  // Like the real SDK: a path with an odd number of segments is not a document.
  doc: (_db: unknown, path: string) => { if (path.split('/').length % 2) throw new Error(`Invalid document path: ${path}`); return { path }; },
  collection: jest.fn(), getDocFromServer: jest.fn(), onSnapshot: jest.fn(),
}));

import { commit } from '../store';

test('a bad path becomes a failed promise, never a throw that crashes the press handler', async () => {
  let result: Promise<void> | undefined;
  expect(() => { result = commit([{ op: 'set', path: 'invites/ana/x@gmail.com', data: {} }]); }).not.toThrow();
  await expect(result).rejects.toThrow('Invalid document path');
});
