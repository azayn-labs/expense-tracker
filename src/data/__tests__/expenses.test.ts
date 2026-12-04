import { expenseActions } from '../expenses';
import type { ExpenseInput, Write } from '../../domain/documents';
import type { Expense } from '../../domain/types';

const commit = jest.fn<void, [Write[]]>();
const actions = expenseActions({ uid: 'me', familyId: 'f1', commit, newId: () => 'n1', now: () => 500 });
const input: ExpenseInput = { amountCents: 100, date: '2027-02-01', categoryId: 'food', note: '', paidBy: 'ana', visibility: 'shared' };
const existing: Expense = {
  id: 'e1', visibility: 'shared', pending: false, amountCents: 100, date: '2027-02-01', categoryId: 'food',
  note: '', paidBy: 'ana', createdBy: 'me', createdAt: 1, updatedAt: 1, deletedAt: null,
};
beforeEach(() => commit.mockClear());

test('adds shared and private expenses to their own places', () => {
  expect(actions.add(input)).toBe('n1'); // the id, synchronously: never a promise to wait on
  expect(commit.mock.calls[0][0][0]).toMatchObject({ op: 'set', path: 'families/f1/expenses/n1', data: { paidBy: 'ana' } });
  actions.add({ ...input, visibility: 'private' });
  expect(commit.mock.calls[1][0][0]).toMatchObject({ path: 'users/me/privateExpenses/n1', data: { paidBy: 'me' } });
});

test('an edit sends only editable fields, never deletedAt', () => {
  actions.edit(existing, { ...input, amountCents: 900 });
  expect(commit).toHaveBeenCalledWith([{
    op: 'update', path: 'families/f1/expenses/e1',
    data: { amountCents: 900, date: '2027-02-01', categoryId: 'food', note: '', paidBy: 'ana', updatedAt: 500 },
  }]);
});

test('changing visibility moves the record with the new values', () => {
  actions.edit(existing, { ...input, amountCents: 900, visibility: 'private' });
  const [set, del] = commit.mock.calls[0][0];
  expect(set).toMatchObject({ op: 'set', path: 'users/me/privateExpenses/e1', data: { amountCents: 900, paidBy: 'me', createdAt: 1 } });
  expect(del).toEqual({ op: 'delete', path: 'families/f1/expenses/e1' });
});

test('delete and restore set deletedAt', () => {
  actions.remove(existing);
  actions.restore({ ...existing, visibility: 'private' });
  expect(commit.mock.calls[0][0][0]).toMatchObject({ path: 'families/f1/expenses/e1', data: { deletedAt: 500 } });
  expect(commit.mock.calls[1][0][0]).toMatchObject({ path: 'users/me/privateExpenses/e1', data: { deletedAt: null } });
});

test('an expense paid from a pocket keeps it, and an edit can change or remove it', () => {
  actions.add({ ...input, pocketId: 'groceries' });
  expect(commit.mock.calls[0][0][0]).toMatchObject({ data: { pocketId: 'groceries' } });
  actions.edit({ ...existing, pocketId: 'groceries' }, { ...input, pocketId: 'trip' });
  expect(commit.mock.calls[1][0][0].data).toMatchObject({ pocketId: 'trip' });
  actions.edit({ ...existing, pocketId: 'groceries' }, { ...input, pocketId: null });
  expect(commit.mock.calls[2][0][0].data).toMatchObject({ pocketId: null });
});

test('an edit that does not mention a pocket leaves it alone', () => {
  actions.edit({ ...existing, pocketId: 'groceries' }, { ...input, amountCents: 300 });
  expect(commit.mock.calls[0][0][0].data).not.toHaveProperty('pocketId');
});

test('add returns the new expense id (Repeat links its rule to it)', () => {
  const id = actions.add(input);
  expect(typeof id).toBe('string');
  expect(commit.mock.calls[0][0][0].path.endsWith(`/${id}`)).toBe(true);
});
