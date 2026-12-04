import { activity, balance, canManage, correctionFor, frequency, goalPlan, monthSpent, type Entry } from '../pockets';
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

test('goal plan: what is still needed a month, counting this month; overdue after the date; done when reached', () => {
  // Feb, Mar, Apr: 3 months for 3.000 € still missing.
  expect(goalPlan(300000, 0, '2027-04-30', '2027-02-10')).toEqual({ state: 'saving', months: 3, perMonthCents: 100000 });
  // Rounds up so the goal is not missed by a cent.
  expect(goalPlan(1000, 0, '2027-04-01', '2027-02-10')).toEqual({ state: 'saving', months: 3, perMonthCents: 334 });
  // The goal month itself still counts.
  expect(goalPlan(50000, 0, '2027-02-28', '2027-02-10')).toEqual({ state: 'saving', months: 1, perMonthCents: 50000 });
  expect(goalPlan(50000, 0, '2027-02-09', '2027-02-10')).toEqual({ state: 'overdue', missingCents: 50000 });
  expect(goalPlan(50000, 60000, '2027-01-01', '2027-02-10')).toEqual({ state: 'reached' });
  expect(goalPlan(50000, 0, undefined, '2027-02-10')).toBeNull();
});

test("activity: the pocket's expenses and entries together, newest first, deleted expenses left out", () => {
  const a = entry({ id: 'a', date: '2027-02-01', createdAt: 1 });
  const b = expense({ id: 'b', date: '2027-02-05', createdAt: 2 });
  const c = entry({ id: 'c', date: '2027-02-05', createdAt: 3 });
  const gone = expense({ id: 'gone', deletedAt: 9 });
  const other = expense({ id: 'other', pocketId: 'p2' });
  expect(activity('p1', [a, c, entry({ id: 'x', pocketId: 'p2' })], [b, gone, other]).map((i) => i.item.id)).toEqual(['c', 'b', 'a']);
  expect(activity('p1', [a], [b])[0]).toMatchObject({ type: 'expense' });
});

test('who manages a pocket: its creator; the family owner once the creator has left', () => {
  const p = { id: 'p', name: 'Trip', kind: 'savings' as const, archived: false, createdBy: 'ana', createdAt: 1 };
  const members = (active: boolean) => [{ uid: 'own', name: 'O', email: '', active: true }, { uid: 'ana', name: 'A', email: '', active }];
  expect(canManage(p, 'ana', 'own', members(true))).toBe(true);
  expect(canManage(p, 'own', 'own', members(true))).toBe(false);
  expect(canManage(p, 'own', 'own', members(false))).toBe(true);
  expect(canManage(p, 'bob', 'own', members(false))).toBe(false);
});
