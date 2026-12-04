import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc } from 'firebase/firestore';
import {
  bookingWrites, deleteRuleWrites, editRuleWrites, enablePersonalSpaceWrites, newExpense, newPocketWrites, newRuleWrites,
  removeMemberWrites, skipWrites, type RuleInput,
} from '../../src/domain/documents';
import type { Rule } from '../../src/domain/recurring';
import { ANA, EVE, OWNER, apply, as, seedFamily, useEnv } from './helpers';

useEnv();

const fam = (uid: string) => ({ space: 'family' as const, fid: 'f1', uid });
const mine = (uid: string) => ({ space: 'personal' as const, fid: 'f1', uid });
const names = { from: 'Salary', to: 'Groceries', person: 'Olu' };
const TODAY = '2026-03-01';
const netflix: RuleInput = { kind: 'expense', mode: 'fixed', amountCents: 1200, note: 'Netflix', schedule: { every: 'month', day: 5 }, startDate: TODAY, categoryId: 'home' };
/** The rule as stored by newRuleWrites (cursor the day before today). */
const stored = (id: string, r: RuleInput, by: string, cursor = '2026-02-28'): Rule => ({ ...r, id, bookedThrough: cursor, active: true, createdBy: by, createdAt: 1 });
const rule = stored('r1', netflix, OWNER.uid);
// Every attempt is a new moment, as on a phone (a replay never carries the original createdAt).
let clock = 2;
const booking = (date: string, r: Rule = rule, uid = ANA.uid, amount = r.amountCents) => bookingWrites(r, fam(uid), mine(uid), date, amount, names, clock++);

beforeEach(async () => {
  await seedFamily();                                                     // OWNER owns f1, ANA is a member
  await apply(as(OWNER), newRuleWrites(fam(OWNER.uid), 'r1', netflix, OWNER.uid, 1, TODAY));
});

test('the creator makes, edits and deletes a rule; others in the family read it but cannot change it', async () => {
  await assertSucceeds(getDoc(doc(as(ANA), 'families/f1/recurring/r1')));
  await assertFails(getDoc(doc(as(EVE), 'families/f1/recurring/r1')));
  await assertFails(apply(as(ANA), editRuleWrites(fam(ANA.uid), 'r1', { amountCents: 1 })));
  await assertSucceeds(apply(as(OWNER), editRuleWrites(fam(OWNER.uid), 'r1', { amountCents: 1500, active: false })));
  await assertFails(apply(as(OWNER), [{ op: 'update', path: 'families/f1/recurring/r1', data: { schedule: { every: 'month', day: 6 } } }]));
  await assertFails(apply(as(ANA), deleteRuleWrites(fam(ANA.uid), 'r1')));
  await assertSucceeds(apply(as(OWNER), deleteRuleWrites(fam(OWNER.uid), 'r1')));
});

test('a rule must be well formed and its creator\'s', async () => {
  await assertFails(apply(as(ANA), newRuleWrites(fam(ANA.uid), 'bad1', { ...netflix, amountCents: 0 }, ANA.uid, 1, TODAY)));
  await assertFails(apply(as(ANA), newRuleWrites(fam(ANA.uid), 'bad2', { ...netflix, schedule: { every: 'month', day: 32 } }, ANA.uid, 1, TODAY)));
  await assertFails(apply(as(ANA), newRuleWrites(fam(ANA.uid), 'bad3', { ...netflix, categoryId: undefined }, ANA.uid, 1, TODAY)));
  await assertFails(apply(as(ANA), newRuleWrites(fam(ANA.uid), 'bad4', netflix, OWNER.uid, 1, TODAY)));
  await assertFails(apply(as(EVE), newRuleWrites(fam(EVE.uid), 'bad5', netflix, EVE.uid, 1, TODAY)));
});

test('a member books a fixed family rule for its creator; the cursor moves to that date', async () => {
  await assertSucceeds(apply(as(ANA), booking('2026-03-05')));
  const booked = await getDoc(doc(as(OWNER), 'families/f1/expenses/r1_2026-03-05'));
  expect(booked.data()).toMatchObject({ createdBy: OWNER.uid, paidBy: OWNER.uid, amountCents: 1200 });
  expect((await getDoc(doc(as(OWNER), 'families/f1/recurring/r1'))).data()?.bookedThrough).toBe('2026-03-05');
});

test('the same date cannot be booked twice: a replay, a second phone and a re-booking after a delete are refused', async () => {
  await assertSucceeds(apply(as(ANA), booking('2026-03-05')));
  await assertFails(apply(as(ANA), booking('2026-03-05')));
  await assertFails(apply(as(OWNER), booking('2026-03-05', rule, OWNER.uid)));
  await apply(as(OWNER), [{ op: 'delete', path: 'families/f1/expenses/r1_2026-03-05' }]);
  await assertFails(apply(as(ANA), booking('2026-03-05')));
  await assertSucceeds(apply(as(ANA), booking('2026-04-05')));
});

test('a booking must move the cursor to its own date, in the same batch, at the rule\'s amount', async () => {
  const [item, cursor] = booking('2026-03-05');
  await assertFails(apply(as(ANA), [item]));                                             // no cursor
  await assertFails(apply(as(ANA), [cursor]));                                           // cursor without the item
  await assertFails(apply(as(ANA), [item, { ...cursor, data: { bookedThrough: '2026-03-06' } }]));
  await assertFails(apply(as(ANA), booking('2026-03-05', rule, ANA.uid, 9999)));        // fixed amount changed
  const forged = { ...item, data: { ...newExpense({ amountCents: 1200, date: '2026-03-05', categoryId: 'home', note: '', paidBy: ANA.uid, visibility: 'shared' }, ANA.uid, 2) } };
  await assertFails(apply(as(ANA), [forged, cursor]));                                   // not the creator's
  await assertFails(apply(as(ANA), [{ ...item, data: { ...(item.data as object), date: '2026-03-06' } }, cursor])); // date differs from the id
});

test('a paused rule books nothing', async () => {
  await apply(as(OWNER), editRuleWrites(fam(OWNER.uid), 'r1', { active: false }));
  await assertFails(apply(as(ANA), booking('2026-03-05', { ...rule, active: false })));
});

test('variable rules are confirmed or skipped by their creator only', async () => {
  const gas = stored('v1', { ...netflix, mode: 'variable', note: 'Gas' }, OWNER.uid);
  await apply(as(OWNER), newRuleWrites(fam(OWNER.uid), 'v1', { ...netflix, mode: 'variable', note: 'Gas' }, OWNER.uid, 1, TODAY));
  await assertFails(apply(as(ANA), booking('2026-03-05', gas)));
  await assertFails(apply(as(ANA), skipWrites(gas, fam(ANA.uid), '2026-03-05')));
  await assertSucceeds(apply(as(OWNER), booking('2026-03-05', gas, OWNER.uid, 4321)));   // adjusted amount
  await assertSucceeds(apply(as(OWNER), skipWrites(gas, fam(OWNER.uid), '2026-04-05')));
  await assertFails(apply(as(OWNER), skipWrites(gas, fam(OWNER.uid), '2026-04-05')));    // cursor only moves forward
});

test('a member cannot skip a fixed rule by moving its cursor without booking', async () => {
  await assertFails(apply(as(ANA), skipWrites(rule, fam(ANA.uid), '2026-03-05')));
});

test("a rule whose creator left the family no longer books; the owner may delete it", async () => {
  await apply(as(ANA), newRuleWrites(fam(ANA.uid), 'a1', netflix, ANA.uid, 1, TODAY));
  const anas = stored('a1', netflix, ANA.uid);
  await apply(as(OWNER), removeMemberWrites('f1', ANA.uid));
  await assertFails(apply(as(OWNER), booking('2026-03-05', anas, OWNER.uid)));
  await assertSucceeds(apply(as(OWNER), deleteRuleWrites(fam(OWNER.uid), 'a1')));
});

test('personal rules and their bookings are the owner\'s only', async () => {
  await apply(as(ANA), enablePersonalSpaceWrites(ANA.uid, [], []));
  await apply(as(ANA), newRuleWrites(mine(ANA.uid), 'p1', netflix, ANA.uid, 1, TODAY));
  const p = stored('p1', netflix, ANA.uid);
  await assertFails(getDoc(doc(as(OWNER), 'users/ana/recurring/p1')));
  await assertFails(apply(as(OWNER), newRuleWrites(mine(ANA.uid), 'p2', netflix, OWNER.uid, 1, TODAY)));
  await assertSucceeds(apply(as(ANA), bookingWrites(p, mine(ANA.uid), fam(ANA.uid), '2026-03-05', 1200, names, 2)));
  await assertFails(apply(as(ANA), bookingWrites(p, mine(ANA.uid), fam(ANA.uid), '2026-03-05', 1200, names, 3)));
  await assertFails(getDoc(doc(as(OWNER), 'users/ana/privateExpenses/p1_2026-03-05')));
});

test('a recurring transfer from personal into the family books both halves; the family sees only the name', async () => {
  await apply(as(OWNER), enablePersonalSpaceWrites(OWNER.uid, [], []));
  await apply(as(OWNER), newPocketWrites(mine(OWNER.uid), 'salary', { name: 'Salary', kind: 'savings' }, OWNER.uid, 1));
  await apply(as(OWNER), newPocketWrites(fam(OWNER.uid), 'groceries', { name: 'Groceries', kind: 'spending' }, OWNER.uid, 1));
  const input: RuleInput = { kind: 'transfer', mode: 'fixed', amountCents: 60000, note: 'monthly', schedule: { every: 'month', day: 5 }, startDate: TODAY, pocketId: 'salary', toPocketId: 'groceries', toSpace: 'family' };
  await assertSucceeds(apply(as(OWNER), newRuleWrites(mine(OWNER.uid), 't1', input, OWNER.uid, 1, TODAY)));
  const t = stored('t1', input, OWNER.uid);
  await assertSucceeds(apply(as(OWNER), bookingWrites(t, mine(OWNER.uid), fam(OWNER.uid), '2026-03-05', 60000, names, 2)));
  const half = await getDoc(doc(as(ANA), 'families/f1/entries/t1_2026-03-05_in'));
  expect(half.data()).toMatchObject({ fromName: 'Olu', note: '', amountCents: 60000 });
  await assertFails(apply(as(OWNER), bookingWrites(t, mine(OWNER.uid), fam(OWNER.uid), '2026-03-05', 60000, names, 2)));
});

test('an ordinary expense or entry cannot use a booking-style id to dodge the checks', async () => {
  const fake = newExpense({ amountCents: 100, date: '2026-03-05', categoryId: 'home', note: '', paidBy: ANA.uid, visibility: 'shared' }, ANA.uid, 2);
  await assertFails(apply(as(ANA), [{ op: 'set', path: 'families/f1/expenses/nope_2026-03-05', data: fake }]));
});

describe('review fixes', () => {
  // The emulator's clock is the real one: book dates that are not in the future relative to it.
  const past = '2026-01-05';
  const old = stored('o1', { ...netflix, startDate: '2025-12-01' }, OWNER.uid, '2025-12-31');
  beforeEach(async () => {
    await apply(as(OWNER), newRuleWrites(fam(OWNER.uid), 'o1', { ...netflix, startDate: '2025-12-01', bookedThrough: '2025-12-31' }, OWNER.uid, 1, '2025-12-31'));
  });

  test('a booking must carry the rule\'s category, note, pocket and payer', async () => {
    const [item, cursor] = booking(past, old);
    const forge = (patch: object) => [{ ...item, data: { ...(item.data as object), ...patch } }, cursor];
    await assertFails(apply(as(ANA), forge({ note: 'Casino' })));
    await assertFails(apply(as(ANA), forge({ categoryId: 'food' })));
    await assertFails(apply(as(ANA), forge({ paidBy: ANA.uid })));
    await assertSucceeds(apply(as(ANA), [item, cursor]));
  });

  test('nobody books a date in the future', async () => {
    await assertFails(apply(as(ANA), booking('2031-01-05', old)));
    await assertFails(apply(as(OWNER), booking('2031-01-05', old, OWNER.uid)));
  });

  test('a rule may record another member as the payer', async () => {
    const rent = { ...netflix, startDate: '2025-12-01', bookedThrough: '2025-12-31', paidBy: ANA.uid, fromExpense: 'e1' };
    await assertSucceeds(apply(as(OWNER), newRuleWrites(fam(OWNER.uid), 'p1', rent, OWNER.uid, 1, '2025-12-31')));
    const p = stored('p1', rent, OWNER.uid, '2025-12-31');
    const [item] = booking(past, p, OWNER.uid);
    expect(item.data).toMatchObject({ paidBy: ANA.uid });
    await assertSucceeds(apply(as(OWNER), booking(past, p, OWNER.uid)));
    await assertFails(apply(as(OWNER), newRuleWrites(fam(OWNER.uid), 'p2', { ...rent, paidBy: EVE.uid }, OWNER.uid, 1, '2025-12-31')));
  });

  test('a booked expense can be moved to the other space by its creator', async () => {
    await apply(as(OWNER), enablePersonalSpaceWrites(OWNER.uid, [], []));
    await apply(as(OWNER), booking(past, old, OWNER.uid));
    const { moveExpenseWrites } = jest.requireActual('../../src/domain/documents');
    const e = { ...(await getDoc(doc(as(OWNER), `families/f1/expenses/o1_${past}`))).data(), id: `o1_${past}`, visibility: 'shared', pending: false };
    await assertSucceeds(apply(as(OWNER), moveExpenseWrites(e, 'private', 'f1', OWNER.uid, 9)));
  });

  test('resuming may move the cursor forward together with active; nothing else may', async () => {
    const { resumeRuleWrites } = jest.requireActual('../../src/domain/documents');
    await apply(as(OWNER), editRuleWrites(fam(OWNER.uid), 'o1', { active: false }));
    await assertFails(apply(as(ANA), resumeRuleWrites(fam(ANA.uid), { ...old, active: false }, '2026-07-10')));
    await assertSucceeds(apply(as(OWNER), resumeRuleWrites(fam(OWNER.uid), { ...old, active: false }, '2026-07-10')));
    expect((await getDoc(doc(as(OWNER), 'families/f1/recurring/o1'))).data()).toMatchObject({ active: true, bookedThrough: '2026-07-09' });
    await assertFails(apply(as(OWNER), [{ op: 'update', path: 'families/f1/recurring/o1', data: { amountCents: 5, bookedThrough: '2026-08-01' } }]));
  });
});
