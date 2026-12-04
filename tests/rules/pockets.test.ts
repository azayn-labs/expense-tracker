import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc } from 'firebase/firestore';
import {
  deleteTransferWrites, enablePersonalSpaceWrites, editPocketWrites, incomeWrites, newExpense, newPocketWrites, removeMemberWrites,
  transferIds, transferWrites, type Write,
} from '../../src/domain/documents';
import type { Entry } from '../../src/domain/pockets';
import { correctionWrites } from '../../src/domain/documents';
import { ANA, EVE, OWNER, apply, as, seedFamily, useEnv } from './helpers';

useEnv();

const fam = (uid: string) => ({ space: 'family' as const, fid: 'f1', uid });
const mine = (uid: string) => ({ space: 'personal' as const, fid: 'f1', uid });
const spending = { name: 'Groceries', kind: 'spending' as const, monthlyLimitCents: 60000 };

beforeEach(async () => {
  await seedFamily();                                                     // OWNER owns f1, ANA is a member
  await apply(as(OWNER), newPocketWrites(fam(OWNER.uid), 'groceries', spending, OWNER.uid, 1));
  await apply(as(ANA), enablePersonalSpaceWrites(ANA.uid, [], []));
  await apply(as(ANA), newPocketWrites(mine(ANA.uid), 'salary', { name: 'Salary', kind: 'savings' }, ANA.uid, 1));
});

test('family pockets: members read and create; outsiders and removed members get nothing', async () => {
  await assertSucceeds(getDoc(doc(as(ANA), 'families/f1/pockets/groceries')));
  await assertSucceeds(apply(as(ANA), newPocketWrites(fam(ANA.uid), 'trip', { name: 'Trip', kind: 'savings', goalCents: 300000 }, ANA.uid, 1)));
  await assertFails(getDoc(doc(as(EVE), 'families/f1/pockets/groceries')));
  await apply(as(OWNER), removeMemberWrites('f1', ANA.uid));
  await assertFails(getDoc(doc(as(ANA), 'families/f1/pockets/groceries')));
});

test('only the creator edits a pocket, and nobody deletes one', async () => {
  await assertFails(apply(as(ANA), editPocketWrites(fam(ANA.uid), 'groceries', { name: 'Food' })));
  await assertSucceeds(apply(as(OWNER), editPocketWrites(fam(OWNER.uid), 'groceries', { monthlyLimitCents: 50000, archived: true })));
  await assertFails(apply(as(OWNER), [{ op: 'delete', path: 'families/f1/pockets/groceries' }]));
  await assertFails(apply(as(OWNER), editPocketWrites(fam(OWNER.uid), 'groceries', { createdBy: ANA.uid } as never)));
});

test('personal pockets and entries are their owner\'s only', async () => {
  await assertFails(getDoc(doc(as(OWNER), 'users/ana/pockets/salary')));
  await assertFails(apply(as(OWNER), incomeWrites(mine(ANA.uid), 'e1', 'salary', 100, '2027-02-01', '', OWNER.uid, 1)));
  await assertSucceeds(apply(as(ANA), incomeWrites(mine(ANA.uid), 'e1', 'salary', 100, '2027-02-01', '', ANA.uid, 1)));
  await assertFails(getDoc(doc(as(OWNER), 'users/ana/entries/e1')));
});

test('income needs a whole, positive amount and a pocket that exists in that space', async () => {
  await assertSucceeds(apply(as(ANA), incomeWrites(fam(ANA.uid), 'e1', 'groceries', 500, '2027-02-01', '', ANA.uid, 1)));
  for (const cents of [0, -5, 1.5]) await assertFails(apply(as(ANA), incomeWrites(fam(ANA.uid), 'e2', 'groceries', cents, '2027-02-01', '', ANA.uid, 1)));
  await assertFails(apply(as(ANA), incomeWrites(fam(ANA.uid), 'e3', 'salary', 500, '2027-02-01', '', ANA.uid, 1)));   // salary is personal
  await assertFails(apply(as(ANA), incomeWrites(fam(ANA.uid), 'e4', 'nope', 500, '2027-02-01', '', ANA.uid, 1)));
});

const t = transferIds('t1');
const crossIn = () => transferWrites({ s: mine(ANA.uid), pocketId: 'salary', name: 'Salary' }, { s: fam(ANA.uid), pocketId: 'groceries', name: 'Groceries' }, t, 60000, '2027-02-01', '', ANA.uid, 'Ana', 1);

test('transfers within a space and across spaces go through', async () => {
  await apply(as(ANA), newPocketWrites(mine(ANA.uid), 'trip', { name: 'Trip', kind: 'savings' }, ANA.uid, 1));
  await assertSucceeds(apply(as(ANA), transferWrites({ s: mine(ANA.uid), pocketId: 'salary', name: 'Salary' }, { s: mine(ANA.uid), pocketId: 'trip', name: 'Trip' }, transferIds('t0'), 100, '2027-02-01', '', ANA.uid, 'Ana', 1)));
  await assertSucceeds(apply(as(ANA), crossIn()));
  await assertSucceeds(getDoc(doc(as(OWNER), `families/f1/entries/${t.in}`)));
});

test('the family half of a cross-space transfer cannot carry personal details', async () => {
  const [out, inn] = crossIn();
  await assertFails(apply(as(ANA), [out, { ...inn, data: { ...(inn.data as object), toName: 'Salary' } }]));
  await assertFails(apply(as(ANA), [out, { ...inn, data: { ...(inn.data as object), extra: 1 } }]));
});

test('half a transfer can never be written or deleted on its own', async () => {
  const [out, inn] = crossIn();
  await assertFails(apply(as(ANA), [inn]));
  await assertFails(apply(as(ANA), [out]));
  await apply(as(ANA), crossIn());
  const half = { id: t.in, transferId: 't1' } as Entry;
  await assertFails(apply(as(ANA), [{ op: 'delete', path: `families/f1/entries/${t.in}` }]));
  await assertFails(apply(as(OWNER), deleteTransferWrites(half, fam(ANA.uid), mine(ANA.uid), t.out)));
  await assertSucceeds(apply(as(ANA), deleteTransferWrites(half, fam(ANA.uid), mine(ANA.uid), t.out)));
});

test('entries cannot be edited, only deleted by their creator', async () => {
  await apply(as(ANA), incomeWrites(fam(ANA.uid), 'e1', 'groceries', 500, '2027-02-01', '', ANA.uid, 1));
  await assertFails(apply(as(ANA), [{ op: 'update', path: 'families/f1/entries/e1', data: { amountCents: 900 } }]));
  await assertFails(apply(as(OWNER), [{ op: 'delete', path: 'families/f1/entries/e1' }]));
  await assertSucceeds(apply(as(ANA), [{ op: 'delete', path: 'families/f1/entries/e1' }]));
});

const expenseIn = (pocketId: string | null, visibility: 'shared' | 'private') =>
  newExpense({ amountCents: 500, date: '2027-02-01', categoryId: 'food', note: '', paidBy: ANA.uid, visibility, pocketId }, ANA.uid, 1);

test('an expense can only be paid from a pocket in its own space', async () => {
  await assertSucceeds(apply(as(ANA), [{ op: 'set', path: 'families/f1/expenses/x1', data: expenseIn('groceries', 'shared') }]));
  await assertFails(apply(as(ANA), [{ op: 'set', path: 'families/f1/expenses/x2', data: expenseIn('salary', 'shared') }]));
  await assertSucceeds(apply(as(ANA), [{ op: 'set', path: 'users/ana/privateExpenses/x3', data: expenseIn('salary', 'private') }]));
  await assertFails(apply(as(ANA), [{ op: 'set', path: 'users/ana/privateExpenses/x4', data: expenseIn('groceries', 'private') }]));
  await assertSucceeds(apply(as(ANA), [{ op: 'set', path: 'families/f1/expenses/x5', data: expenseIn(null, 'shared') }]));
  await assertSucceeds(apply(as(ANA), [{ op: 'set', path: 'families/f1/expenses/x6', data: { ...expenseIn(null, 'shared'), pocketId: null } }]));
});

test('a cross-space transfer never carries a note into the family', async () => {
  const writes = transferWrites({ s: mine(ANA.uid), pocketId: 'salary', name: 'Salary' }, { s: fam(ANA.uid), pocketId: 'groceries', name: 'Groceries' }, transferIds('n1'), 100, '2027-02-01', 'bonus kept in Savings', ANA.uid, 'Ana', 1);
  await assertSucceeds(apply(as(ANA), writes));
  const family = await getDoc(doc(as(OWNER), `families/f1/entries/${transferIds('n1').in}`));
  expect(family.data()?.note).toBe('');
  // A hand-made family half with a note is refused.
  const leaky = writes.map((w) => (w.path.startsWith('families/') ? { ...w, path: w.path.replace('n1', 'n2'), data: { ...w.data, transferId: 'n2', note: 'secret' } } : { ...w, path: w.path.replace('n1', 'n2'), data: { ...w.data, transferId: 'n2' } }));
  await assertFails(apply(as(ANA), leaky));
});

test('clearing a limit removes the field, and a negative correction is allowed', async () => {
  await assertSucceeds(apply(as(OWNER), editPocketWrites(fam(OWNER.uid), 'groceries', { monthlyLimitCents: null })));
  expect((await getDoc(doc(as(OWNER), 'families/f1/pockets/groceries'))).data()).not.toHaveProperty('monthlyLimitCents');
  await assertSucceeds(apply(as(ANA), correctionWrites(fam(ANA.uid), 'c1', 'groceries', 500, 200, ANA.uid, 1)));
});

test("a removed member's pockets pass to the owner to manage", async () => {
  await apply(as(ANA), newPocketWrites(fam(ANA.uid), 'trip', { name: 'Trip', kind: 'savings' }, ANA.uid, 1));
  await assertFails(apply(as(OWNER), editPocketWrites(fam(OWNER.uid), 'trip', { archived: true })));   // Ana is still here
  await apply(as(OWNER), removeMemberWrites('f1', ANA.uid));
  await assertSucceeds(apply(as(OWNER), editPocketWrites(fam(OWNER.uid), 'trip', { archived: true })));
});
