import { monthlyReport } from '../report';
import type { Expense } from '../types';

let n = 0;
const e = (over: Partial<Expense>): Expense => ({
  id: String(++n), visibility: 'shared', pending: false, amountCents: 100, date: '2027-02-10',
  categoryId: 'food', note: '', paidBy: 'me', createdBy: 'me', createdAt: 1, updatedAt: 1, deletedAt: null, ...over,
});
const run = (list: Expense[]) => monthlyReport(list, '2027-02', 'me');

test('totals shared spending by category and payer, largest first', () => {
  const r = run([
    e({ amountCents: 100 }),
    e({ amountCents: 500, categoryId: 'travel', paidBy: 'ana', createdBy: 'ana' }),
    e({ amountCents: 200 }),
    e({ amountCents: 900, date: '2027-03-01' }),
  ]);
  expect(r.sharedCents).toBe(800);
  expect(r.byCategory).toEqual([
    { id: 'travel', totalCents: 500, previousCents: 0 },
    { id: 'food', totalCents: 300, previousCents: 0 },
  ]);
  expect(r.byPayer.map((l) => [l.id, l.totalCents])).toEqual([['ana', 500], ['me', 300]]);
});

test('refunds reduce totals', () => {
  expect(run([e({ amountCents: 1000 }), e({ amountCents: -250 })]).sharedCents).toBe(750);
});

test('deleted expenses are excluded', () => {
  const r = run([e({ deletedAt: 5 }), e({ deletedAt: 5, visibility: 'private' })]);
  expect([r.sharedCents, r.privateCents, r.byCategory.length]).toEqual([0, 0, 0]);
});

test('private expenses appear only in the private total', () => {
  const r = run([e({ visibility: 'private', amountCents: 400 }), e({ visibility: 'private', amountCents: 30, date: '2027-01-02' })]);
  expect([r.privateCents, r.previousPrivateCents, r.sharedCents]).toEqual([400, 30, 0]);
  expect(r.byCategory).toEqual([]);
  expect(r.byPayer).toEqual([]);
});

test("another user's private expense is ignored entirely", () => {
  const r = run([e({ visibility: 'private', createdBy: 'ana', paidBy: 'ana' })]);
  expect([r.privateCents, r.sharedCents, r.byCategory.length]).toEqual([0, 0, 0]);
});

test('a category spent only last month still has a line', () => {
  const r = run([e({ date: '2027-01-31', amountCents: 700 })]);
  expect(r.previousSharedCents).toBe(700);
  expect(r.byCategory).toEqual([{ id: 'food', totalCents: 0, previousCents: 700 }]);
});

test('unknown categories and removed payers are still counted', () => {
  const r = run([e({ categoryId: 'gone', paidBy: 'removed' })]);
  expect(r.byCategory[0]).toMatchObject({ id: 'gone', totalCents: 100 });
  expect(r.byPayer[0]).toMatchObject({ id: 'removed', totalCents: 100 });
});
