import { spaceReport } from '../report';
import type { Expense } from '../types';

const e = (o: Partial<Expense>): Expense => ({
  id: Math.random().toString(), visibility: 'shared', pending: false, amountCents: 100, date: '2027-02-10', categoryId: 'food',
  note: '', paidBy: 'me', createdBy: 'me', createdAt: 1, updatedAt: 1, deletedAt: null, ...o,
});
const all = [
  e({ amountCents: 1000, categoryId: 'food', paidBy: 'ana', createdBy: 'ana' }),
  e({ amountCents: 300, categoryId: 'home', paidBy: 'me' }),
  e({ visibility: 'private', amountCents: 700, categoryId: 'health' }),
  e({ visibility: 'private', amountCents: 9900, createdBy: 'ana', paidBy: 'ana' }),
  e({ visibility: 'private', amountCents: 50, date: '2027-01-05' }),
];

test('the family report counts only family spending, by category and by payer', () => {
  const r = spaceReport(all, '2027-02', 'family', 'me');
  expect(r.totalCents).toBe(1300);
  expect(r.byCategory.map((l) => [l.id, l.totalCents])).toEqual([['food', 1000], ['home', 300]]);
  expect(r.byPayer.map((l) => [l.id, l.totalCents])).toEqual([['ana', 1000], ['me', 300]]);
});

test("the personal report counts only my personal spending, never anyone else's", () => {
  const r = spaceReport(all, '2027-02', 'personal', 'me');
  expect(r.totalCents).toBe(700);
  expect(r.previousCents).toBe(50);
  expect(r.byCategory.map((l) => [l.id, l.totalCents])).toEqual([['health', 700], ['food', 0]]); // food: last month only
  expect(r.byPayer).toEqual([]);
});
