jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: () => ({}),
  writeBatch: () => ({ set: jest.fn(), update: jest.fn(), delete: jest.fn(), commit: async () => undefined }),
  // Like the real SDK: a path with an odd number of segments is not a document.
  doc: (_db: unknown, path: string) => { if (path.split('/').length % 2) throw new Error(`Invalid document path: ${path}`); return { path }; },
  deleteField: () => 'DELETE',
  collection: jest.fn(), getDocFromServer: jest.fn(), onSnapshot: jest.fn(),
}));

import { commit } from '../store';

test('a bad path becomes a failed promise, never a throw that crashes the press handler', async () => {
  let result: Promise<void> | undefined;
  expect(() => { result = commit([{ op: 'set', path: 'invites/ana/x@gmail.com', data: {} }]); }).not.toThrow();
  await expect(result).rejects.toThrow('Invalid document path');
});

test('a merge write is a set with merge, so other fields of the document stay', async () => {
  const set = jest.fn();
  const firestore = jest.requireMock('@react-native-firebase/firestore');
  const original = firestore.writeBatch;
  firestore.writeBatch = () => ({ set, update: jest.fn(), delete: jest.fn(), commit: async () => undefined });
  await commit([{ op: 'merge', path: 'users/u', data: { personalSpace: true } }]);
  expect(set).toHaveBeenCalledWith({ path: 'users/u' }, { personalSpace: true }, { merge: true });
  firestore.writeBatch = original;
});

test('an update can remove fields', async () => {
  const update = jest.fn();
  const firestore = jest.requireMock('@react-native-firebase/firestore');
  const original = firestore.writeBatch;
  firestore.writeBatch = () => ({ set: jest.fn(), update, delete: jest.fn(), commit: async () => undefined });
  await commit([{ op: 'update', path: 'users/u/pockets/p', data: { name: 'Food' }, remove: ['monthlyLimitCents'] }]);
  expect(update).toHaveBeenCalledWith({ path: 'users/u/pockets/p' }, { name: 'Food', monthlyLimitCents: 'DELETE' });
  firestore.writeBatch = original;
});
