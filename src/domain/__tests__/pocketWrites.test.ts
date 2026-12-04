import {
  correctionWrites, deleteEntryWrites, deleteTransferWrites, editPocketWrites, incomeWrites, moveWithCategoryWrites, newExpense, newPocketWrites, transferWrites,
} from '../documents';
import type { Entry } from '../pockets';
import type { Expense } from '../types';

const family = { space: 'family' as const, fid: 'f1', uid: 'u' };
const personal = { space: 'personal' as const, fid: 'f1', uid: 'u' };

test('a new pocket in the family space', () => {
  expect(newPocketWrites(family, 'p1', { name: 'Groceries', kind: 'spending', monthlyLimitCents: 60000 }, 'u', 7)).toEqual([
    { op: 'set', path: 'families/f1/pockets/p1', data: { name: 'Groceries', kind: 'spending', monthlyLimitCents: 60000, archived: false, createdBy: 'u', createdAt: 7 } },
  ]);
});

test('income is one entry in the pocket', () => {
  expect(incomeWrites(personal, 'e1', 'salary', 320000, '2027-02-01', 'Feb', 'u', 7)).toEqual([
    { op: 'set', path: 'users/u/entries/e1', data: { kind: 'income', pocketId: 'salary', amountCents: 320000, date: '2027-02-01', note: 'Feb', createdBy: 'u', createdAt: 7 } },
  ]);
});

const ids = { out: 'o1', in: 'i1', transferId: 't1' };

test('a transfer in one space is two halves with one transferId', () => {
  const ws = transferWrites({ s: family, pocketId: 'a', name: 'A' }, { s: family, pocketId: 'b', name: 'B' }, ids, 500, '2027-02-01', 'x', 'u', 'Ben', 7);
  expect(ws.map((w) => [w.path, (w.data as Entry).kind, (w.data as Entry).pocketId, (w.data as Entry).transferId])).toEqual([
    ['families/f1/entries/o1', 'transferOut', 'a', 't1'], ['families/f1/entries/i1', 'transferIn', 'b', 't1'],
  ]);
});

test('personal to family: the family half names only the sender, nothing of the personal side', () => {
  const ws = transferWrites({ s: personal, pocketId: 'salary', name: 'Salary' }, { s: family, pocketId: 'groceries', name: 'Groceries' }, ids, 60000, '2027-02-01', '', 'u', 'Ben', 7);
  const [mine, theirs] = ws;
  expect(mine.path).toBe('users/u/entries/o1');
  expect(mine.data).toMatchObject({ kind: 'transferOut', pocketId: 'salary', toName: 'Groceries' });
  expect(theirs.path).toBe('families/f1/entries/i1');
  expect(theirs.data).toEqual({ kind: 'transferIn', pocketId: 'groceries', amountCents: 60000, date: '2027-02-01', note: '', createdBy: 'u', createdAt: 7, transferId: 't1', fromName: 'Ben' });
});

test('family to personal: the family half names only the receiver', () => {
  const ws = transferWrites({ s: family, pocketId: 'groceries', name: 'Groceries' }, { s: personal, pocketId: 'salary', name: 'Salary' }, ids, 1000, '2027-02-01', '', 'u', 'Ben', 7);
  expect(ws[0].data).toMatchObject({ kind: 'transferOut', toName: 'Ben' });
  expect(ws[0].data).not.toHaveProperty('fromName');
  expect(JSON.stringify(ws[0].data)).not.toContain('Salary');
  expect(ws[1].data).toMatchObject({ kind: 'transferIn', fromName: 'Groceries' });
});

test('deleting a transfer deletes both halves, also in the other space', () => {
  const half = (o: Partial<Entry>): Entry => ({ id: 'x', kind: 'transferOut', pocketId: 'salary', amountCents: 1, date: '2027-02-01', note: '', createdBy: 'u', createdAt: 1, pending: false, transferId: 't1', ...o });
  const out = half({ id: 'o1' });
  expect(deleteTransferWrites(out, personal, family, 'i1')).toEqual([
    { op: 'delete', path: 'users/u/entries/o1' }, { op: 'delete', path: 'families/f1/entries/i1' },
  ]);
});

test('correcting the balance records the difference, nothing when it already matches', () => {
  expect(correctionWrites(family, 'c1', 'p1', 400, 1000, 'u', 7)[0].data).toMatchObject({ kind: 'correction', amountCents: 600 });
  expect(correctionWrites(family, 'c1', 'p1', 400, 400, 'u', 7)).toEqual([]);
});

test('an expense remembers its pocket, and drops it when it moves to the other space', () => {
  const input = { amountCents: 500, date: '2027-02-01', categoryId: 'food', note: '', paidBy: 'u', visibility: 'shared' as const };
  expect(newExpense({ ...input, pocketId: 'p1' }, 'u', 1)).toMatchObject({ pocketId: 'p1' });
  expect(newExpense({ ...input, pocketId: null }, 'u', 1)).not.toHaveProperty('pocketId');
  const e: Expense = { ...newExpense({ ...input, pocketId: 'p1' }, 'u', 1), id: 'e1', visibility: 'shared', pending: false };
  const ws = moveWithCategoryWrites(e, 'private', 'f1', 'u', 2, [], [{ id: 'food', name: 'Food', archived: false }]);
  expect(ws.find((w) => w.path === 'users/u/privateExpenses/e1')?.data).toMatchObject({ pocketId: null });
});

test('deleting an entry: plain alone, a transfer with its partner in the right space', () => {
  const e = (o: Partial<Entry>): Entry => ({ id: 'x', kind: 'income', pocketId: 'p', amountCents: 1, date: '2027-02-01', note: '', createdBy: 'u', createdAt: 1, pending: false, ...o });
  expect(deleteEntryWrites(e({ id: 'n1' }), family, personal)).toEqual([{ op: 'delete', path: 'families/f1/entries/n1' }]);
  // Same space: both halves here.
  expect(deleteEntryWrites(e({ id: 't1_in', kind: 'transferIn', transferId: 't1' }), family, personal)).toEqual([
    { op: 'delete', path: 'families/f1/entries/t1_in' }, { op: 'delete', path: 'families/f1/entries/t1_out' },
  ]);
  // Cross space: the half names the other side, so its partner is in the other space.
  expect(deleteEntryWrites(e({ id: 't2_out', kind: 'transferOut', transferId: 't2', toName: 'Ann' }), personal, family)).toEqual([
    { op: 'delete', path: 'users/u/entries/t2_out' }, { op: 'delete', path: 'families/f1/entries/t2_in' },
  ]);
});

test('editing a pocket: a cleared limit, goal or date is removed from the document', () => {
  expect(editPocketWrites(family, 'p1', { name: 'Food', monthlyLimitCents: null, goalDate: null })).toEqual([
    { op: 'update', path: 'families/f1/pockets/p1', data: { name: 'Food' }, remove: ['monthlyLimitCents', 'goalDate'] },
  ]);
  expect(editPocketWrites(family, 'p1', { archived: true })).toEqual([{ op: 'update', path: 'families/f1/pockets/p1', data: { archived: true } }]);
});

test('a cross-space transfer keeps its note on the personal half only', () => {
  const ids = { out: 't_out', in: 't_in', transferId: 't' };
  const [out, inn] = transferWrites({ s: personal, pocketId: 'salary', name: 'Salary' }, { s: family, pocketId: 'food', name: 'Food' }, ids, 100, '2027-02-01', 'bonus', 'u', 'Ann', 1);
  expect(out.data).toMatchObject({ note: 'bonus' });
  expect(inn.data).toMatchObject({ note: '' });
  const [back] = transferWrites({ s: family, pocketId: 'food', name: 'Food' }, { s: personal, pocketId: 'salary', name: 'Salary' }, ids, 100, '2027-02-01', 'refund', 'u', 'Ann', 1);
  expect(back.data).toMatchObject({ note: '' });
});
