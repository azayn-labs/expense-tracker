import {
  acceptInviteWrites, createFamilyWrites, DEFAULT_CATEGORIES, enablePersonalSpaceWrites, type Write,
} from '../documents';
import { spaceOf, visibilityOf } from '../types';

const user = { uid: 'u', name: 'U', email: 'u@x.test' };
const byPath = (ws: Write[]) => Object.fromEntries(ws.map((w) => [w.path, w]));

test('turning on a personal space marks the user and creates the default categories', () => {
  const ws = enablePersonalSpaceWrites('u', [], []);
  expect(ws[0]).toEqual({ op: 'merge', path: 'users/u', data: { personalSpace: true } });
  expect(ws.slice(1)).toEqual(DEFAULT_CATEGORIES.map((c) => ({
    op: 'set', path: `users/u/categories/${c.id}`, data: { name: c.name, archived: false },
  })));
});

test('custom family categories used by private expenses are copied, once, and shown', () => {
  const family = [{ id: 'pets', name: 'Pets', archived: true }, { id: 'food', name: 'Food', archived: false }];
  const ws = enablePersonalSpaceWrites('u', family, ['pets', 'food', 'gone']);
  const paths = ws.map((w) => w.path);
  expect(byPath(ws)['users/u/categories/pets']).toEqual({ op: 'set', path: 'users/u/categories/pets', data: { name: 'Pets', archived: false } });
  expect(paths.filter((p) => p === 'users/u/categories/food')).toHaveLength(1);
  expect(paths).not.toContain('users/u/categories/gone');
});

test('founding or joining a family merges into the user record, never replaces it', () => {
  for (const ws of [createFamilyWrites('f1', 'Fam', user), acceptInviteWrites('f1', user)]) {
    const u = ws.filter((w) => w.path === 'users/u');
    expect(u).toEqual([{ op: 'merge', path: 'users/u', data: { familyId: 'f1' } }]);
  }
});

test('spaces map to where expenses are stored', () => {
  expect(spaceOf('shared')).toBe('family');
  expect(spaceOf('private')).toBe('personal');
  expect(visibilityOf('family')).toBe('shared');
  expect(visibilityOf('personal')).toBe('private');
});
