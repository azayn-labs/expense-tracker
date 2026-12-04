import { balance, correctionFor, frequency, monthSpent, type Entry } from '../pockets';
import type { Expense } from '../types';

const entry = (o: Partial<Entry>): Entry => ({
  id: Math.random().toString(), kind: 'income', pocketId: 'p1', amountCents: 0, date: '2027-02-01', note: '',
  createdBy: 'u', createdAt: 1, pending: false, ...o,
});
const expense = (o: Partial<Expense>): Expense => ({
  id: Math.random().toString(), visibility: 'shared', pending: false, amountCents: 0, date: '2027-02-10', categoryId: 'food',
  note: '', paidBy: 'u', createdBy: 'u', createdAt: 1, updatedAt: 1, deletedAt: null, pocketId: 'p1', ...o,
});

test('balance: money in, minus money out and what was spent from the pocket (refunds add back)', () => {
  const entries = [
    entry({ kind: 'income', amountCents: 1000 }), entry({ kind: 'transferIn', amountCents: 500 }),
    entry({ kind: 'correction', amountCents: -200 }), entry({ kind: 'transferOut', amountCents: 300 }),
    entry({ kind: 'income', amountCents: 9999, pocketId: 'p2' }),
  ];
  const expenses = [
    expense({ amountCents: 700 }), expense({ amountCents: -100 }), expense({ amountCents: 999, deletedAt: 5 }),
    expense({ amountCents: 50, pocketId: 'p2' }), expense({ amountCents: 40, pocketId: undefined }),
  ];
  expect(balance('p1', entries, expenses)).toBe(1000 + 500 - 200 - 300 - 700 + 100);
});

test('month spending counts only this month, never deleted ones, and refunds lower it', () => {
  const expenses = [
    expense({ amountCents: 700 }), expense({ amountCents: -100 }), expense({ amountCents: 999, deletedAt: 5 }),
    expense({ amountCents: 400, date: '2027-01-31' }), expense({ amountCents: 30, pocketId: 'p2' }),
  ];
  expect(monthSpent('p1', expenses, '2027-02')).toBe(600);
});

test('frequency: how often money is spent from the pocket this month and over 90 days', () => {
  const expenses = [
    expense({ date: '2027-02-02', amountCents: 1000 }), expense({ date: '2027-02-08', amountCents: 2000 }),
    expense({ date: '2027-02-14', amountCents: 3000 }), expense({ date: '2026-12-01', amountCents: 500 }),
    expense({ date: '2026-11-22', amountCents: 500 }), // 90 days before 2027-02-20 is 2026-11-23: outside
  ];
  expect(frequency('p1', expenses, '2027-02-20')).toEqual({ count: 3, everyDays: 6, averageCents: 2000, everyDays90: 25 });
  expect(frequency('p1', [expense({ date: '2027-02-02' })], '2027-02-20')).toMatchObject({ count: 1, everyDays: null });
  expect(frequency('p1', [], '2027-02-20')).toEqual({ count: 0, everyDays: null, averageCents: null, everyDays90: null });
});

test('a correction records the difference to the real balance', () => {
  expect(correctionFor(400, 1000)).toBe(600);
  expect(correctionFor(400, 100)).toBe(-300);
});
