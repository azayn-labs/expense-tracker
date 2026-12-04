import { bookingWrites, editRuleWrites, newRuleWrites, ruleFromExpense, skipWrites, type RuleInput } from '../documents';
import { repeatSchedule, type Rule } from '../recurring';

const family = { space: 'family' as const, fid: 'f1', uid: 'u' };
const personal = { space: 'personal' as const, fid: 'f1', uid: 'u' };
const names = { from: 'Salary', to: 'Groceries', person: 'Ann' };
const base: RuleInput = { kind: 'expense', mode: 'fixed', amountCents: 1200, note: 'Netflix', schedule: { every: 'month', day: 5 }, startDate: '2027-01-01', categoryId: 'home', pocketId: 'fun' };
const rule = (o: Partial<Rule> = {}): Rule => ({ ...base, id: 'r1', bookedThrough: '2027-02-05', active: true, createdBy: 'ana', createdAt: 1, ...o });

test('a new rule starts its cursor the day before it may first book: never before today', () => {
  const [w] = newRuleWrites(family, 'r1', base, 'u', 7, '2027-02-10');
  expect(w).toEqual({ op: 'set', path: 'families/f1/recurring/r1', data: { ...base, bookedThrough: '2027-02-09', active: true, createdBy: 'u', createdAt: 7 } });
  expect(newRuleWrites(family, 'r1', { ...base, startDate: '2027-03-01' }, 'u', 7, '2027-02-10')[0].data).toMatchObject({ bookedThrough: '2027-02-28' });
  // An explicit cursor (Repeat from an expense) is kept.
  expect(newRuleWrites(family, 'r1', { ...base, bookedThrough: '2027-02-10' }, 'u', 7, '2027-02-10')[0].data).toMatchObject({ bookedThrough: '2027-02-10' });
  // No undefined fields reach Firestore.
  expect(newRuleWrites(family, 'r1', { ...base, endDate: undefined }, 'u', 7, '2027-02-10')[0].data).not.toHaveProperty('endDate');
});

test('booking a fixed family expense: its creator pays, deterministic id, then the cursor', () => {
  expect(bookingWrites(rule(), family, personal, '2027-03-05', 1200, names, 9)).toEqual([
    { op: 'set', path: 'families/f1/expenses/r1_2027-03-05', data: {
      amountCents: 1200, date: '2027-03-05', categoryId: 'home', note: 'Netflix', paidBy: 'ana', createdBy: 'ana',
      createdAt: 9, updatedAt: 9, deletedAt: null, pocketId: 'fun' } },
    { op: 'update', path: 'families/f1/recurring/r1', data: { bookedThrough: '2027-03-05' } },
  ]);
});

test('a personal expense goes to the private expenses', () => {
  expect(bookingWrites(rule({ createdBy: 'u' }), personal, family, '2027-03-05', 1200, names, 9)[0].path).toBe('users/u/privateExpenses/r1_2027-03-05');
});

test('income is one entry with the same id, then the cursor', () => {
  const w = bookingWrites(rule({ kind: 'income', categoryId: undefined, pocketId: 'salary' }), personal, family, '2027-03-05', 300000, names, 9);
  expect(w[0]).toEqual({ op: 'set', path: 'users/u/entries/r1_2027-03-05', data: { kind: 'income', pocketId: 'salary', amountCents: 300000, date: '2027-03-05', note: 'Netflix', createdBy: 'ana', createdAt: 9 } });
  expect(w[1]).toEqual({ op: 'update', path: 'users/u/recurring/r1', data: { bookedThrough: '2027-03-05' } });
});

test('a transfer within a space: both halves from the derived transfer id', () => {
  const w = bookingWrites(rule({ kind: 'transfer', pocketId: 'salary', toPocketId: 'trip', toSpace: 'personal' }), personal, family, '2027-03-05', 500, names, 9);
  expect(w.map((x) => x.path)).toEqual(['users/u/entries/r1_2027-03-05_out', 'users/u/entries/r1_2027-03-05_in', 'users/u/recurring/r1']);
  expect(w[0].data).toMatchObject({ kind: 'transferOut', transferId: 'r1_2027-03-05', createdBy: 'ana' });
});

test('a transfer from personal into the family: the family half names only the person, with no note', () => {
  const w = bookingWrites(rule({ kind: 'transfer', pocketId: 'salary', toPocketId: 'groceries', toSpace: 'family' }), personal, family, '2027-03-05', 60000, names, 9);
  expect(w[1].path).toBe('families/f1/entries/r1_2027-03-05_in');
  expect(w[1].data).toMatchObject({ fromName: 'Ann', note: '' });
  expect(w[1].data).not.toHaveProperty('toName');
});

test('a confirmed variable item uses the adjusted amount; a skip only moves the cursor', () => {
  expect(bookingWrites(rule({ mode: 'variable' }), family, personal, '2027-03-05', 4321, names, 9)[0].data).toMatchObject({ amountCents: 4321 });
  expect(skipWrites(rule(), family, '2027-03-05')).toEqual([{ op: 'update', path: 'families/f1/recurring/r1', data: { bookedThrough: '2027-03-05' } }]);
});

test('Repeat from an expense: the schedule comes from its date', () => {
  expect(repeatSchedule('month', '2027-03-31')).toEqual({ every: 'month', day: 31 });
  expect(repeatSchedule('week', '2027-03-01')).toEqual({ every: 'week', weekday: 1 });
  expect(repeatSchedule('year', '2027-03-01')).toEqual({ every: 'year', monthDay: '03-01' });
});

test('Repeat from an expense copies it; this month and older dates are never booked again', () => {
  const input = { amountCents: 1200, date: '2027-01-05', categoryId: 'home', note: 'Rent', paidBy: 'u', visibility: 'shared' as const, pocketId: 'fun' };
  expect(ruleFromExpense(input, 'month', 'variable', '2027-02-10', 'e1')).toEqual({
    kind: 'expense', mode: 'variable', amountCents: 1200, note: 'Rent', schedule: { every: 'month', day: 5 },
    startDate: '2027-01-05', categoryId: 'home', pocketId: 'fun', bookedThrough: '2027-02-10', paidBy: 'u', fromExpense: 'e1',
  });
  expect(ruleFromExpense({ ...input, date: '2027-02-10', pocketId: null }, 'month', 'fixed', '2027-02-10', 'e1')).toMatchObject({ bookedThrough: '2027-02-10' });
  expect(ruleFromExpense({ ...input, pocketId: null }, 'month', 'fixed', '2027-02-10', 'e1')).not.toHaveProperty('pocketId');
  expect(() => ruleFromExpense({ ...input, amountCents: -500 }, 'month', 'fixed', '2027-02-10', 'e1')).toThrow();
});

test('editing a rule: cleared fields are removed', () => {
  expect(editRuleWrites(family, 'r1', { endDate: null, amountCents: 900 })).toEqual([
    { op: 'update', path: 'families/f1/recurring/r1', data: { amountCents: 900 }, remove: ['endDate'] },
  ]);
});

describe('review fixes', () => {
  const { moveExpenseWrites, resumeRuleWrites } = jest.requireActual('../documents');

  test('a booked expense moved to the other space gets an ordinary id there (not a booking id)', () => {
    const e = { id: 'r1_2027-03-05', visibility: 'shared', pending: false, amountCents: 1200, date: '2027-03-05', categoryId: 'home',
      note: '', paidBy: 'u', createdBy: 'u', createdAt: 1, updatedAt: 1, deletedAt: null };
    const [set, del] = moveExpenseWrites(e, 'private', 'f1', 'u', 5);
    expect(set.path).toBe('users/u/privateExpenses/r1-2027-03-05');
    expect(del.path).toBe('families/f1/expenses/r1_2027-03-05');
    // An ordinary expense keeps its id.
    expect(moveExpenseWrites({ ...e, id: 'abc' }, 'private', 'f1', 'u', 5)[0].path).toBe('users/u/privateExpenses/abc');
  });

  test('resuming a paused rule skips the paused dates: the cursor moves to yesterday', () => {
    expect(resumeRuleWrites(family, rule({ active: false, bookedThrough: '2027-03-05' }), '2027-07-10')).toEqual([
      { op: 'update', path: 'families/f1/recurring/r1', data: { active: true, bookedThrough: '2027-07-09' } },
    ]);
    // A cursor already ahead (a start in the future) stays.
    expect(resumeRuleWrites(family, rule({ active: false, bookedThrough: '2027-08-01' }), '2027-07-10')[0].data).toEqual({ active: true });
  });

  test('a rule books the payer it was made with; Repeat keeps the payer and remembers its expense', () => {
    expect(bookingWrites(rule({ paidBy: 'olu' }), family, personal, '2027-03-05', 1200, names, 9)[0].data).toMatchObject({ paidBy: 'olu', createdBy: 'ana' });
    const input = { amountCents: 1200, date: '2027-02-10', categoryId: 'home', note: 'Rent', paidBy: 'olu', visibility: 'shared' as const };
    expect(ruleFromExpense(input, 'month', 'fixed', '2027-02-10', 'e9')).toMatchObject({ paidBy: 'olu', fromExpense: 'e9' });
    // A personal expense is always the owner's: no payer on the rule.
    expect(ruleFromExpense({ ...input, visibility: 'private' }, 'month', 'fixed', '2027-02-10', 'e9')).not.toHaveProperty('paidBy');
  });
});
