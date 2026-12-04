import { createMemoryStore, type Doc } from '../memoryStore';

test('watchers see current and later documents of one collection only', async () => {
  const store = createMemoryStore();
  await store.commit([{ op: 'set', path: 'a/1', data: { n: 1 } }]);
  let seen: Doc[] = [];
  const stop = store.watch('a', (docs) => (seen = docs));
  expect(seen).toEqual([{ id: '1', data: { n: 1 }, pending: false }]);
  await store.commit([
    { op: 'update', path: 'a/1', data: { m: 2 } },
    { op: 'set', path: 'a/1/sub/x', data: {} },
  ]);
  expect(seen).toEqual([{ id: '1', data: { n: 1, m: 2 }, pending: false }]);
  await store.commit([{ op: 'delete', path: 'a/1' }]);
  expect(seen).toEqual([]);
  stop();
  await store.commit([{ op: 'set', path: 'a/2', data: {} }]);
  expect(seen).toEqual([]);
});

test('updating a missing document rejects and changes nothing', async () => {
  const store = createMemoryStore();
  await expect(store.commit([
    { op: 'set', path: 'a/1', data: {} },
    { op: 'update', path: 'a/9', data: {} },
  ])).rejects.toThrow();
  let seen: Doc[] = [];
  store.watch('a', (docs) => (seen = docs));
  expect(seen).toEqual([]);
});
