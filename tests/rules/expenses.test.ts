import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { moveExpenseWrites, newExpense, removeMemberWrites, type ExpenseInput, type Write } from '../../src/domain/documents';
import { privateExpenses, sharedExpenses } from '../../src/data/paths';
import type { Expense } from '../../src/domain/types';
import { ANA, EVE, OWNER, apply, as, seedFamily, useEnv } from './helpers';

useEnv();
beforeEach(seedFamily);

const input: ExpenseInput = {
  amountCents: 1250, date: '2027-02-03', categoryId: 'food', note: '', paidBy: ANA.uid, visibility: 'shared',
};
const data = newExpense(input, ANA.uid, 1000);
const shared = `${sharedExpenses('f1')}/e1`;
const secret = `${privateExpenses(ANA.uid)}/e1`;
const set = (path: string, d: object = data): Write[] => [{ op: 'set', path, data: d }];
const update = (path: string, d: object): Write[] => [{ op: 'update', path, data: d }];
const remove = (path: string): Write[] => [{ op: 'delete', path }];
const asExpense: Expense = { ...data, id: 'e1', visibility: 'shared', pending: false };

test("nobody else can touch private expenses, including the family owner", async () => {
  await assertSucceeds(apply(as(ANA), set(secret)));
  await assertSucceeds(getDocs(collection(as(ANA), privateExpenses(ANA.uid))));
  for (const other of [OWNER, EVE]) {
    await assertFails(getDoc(doc(as(other), secret)));
    await assertFails(getDocs(collection(as(other), privateExpenses(ANA.uid))));
    await assertFails(apply(as(other), set(`${privateExpenses(ANA.uid)}/e2`)));
    await assertFails(apply(as(other), update(secret, { note: 'x' })));
    await assertFails(apply(as(other), remove(secret)));
  }
});

test('private expenses must be your own', async () => {
  await assertFails(apply(as(ANA), set(secret, { ...data, paidBy: OWNER.uid })));
  await assertFails(apply(as(ANA), set(secret, { ...data, createdBy: OWNER.uid })));
});

test('a shared expense is created as yourself, paid by a member', async () => {
  await assertFails(apply(as(OWNER), set(shared)));
  await assertFails(apply(as(ANA), set(shared, { ...data, paidBy: 'nobody' })));
  await assertFails(apply(as(EVE), set(shared, { ...data, createdBy: EVE.uid })));
  await assertSucceeds(apply(as(ANA), set(shared, { ...data, paidBy: OWNER.uid })));
  await assertSucceeds(getDoc(doc(as(OWNER), shared)));
});

test('only the creator changes or deletes a shared expense', async () => {
  await apply(as(ANA), set(shared));
  await assertFails(apply(as(OWNER), update(shared, { note: 'x' })));
  await assertFails(apply(as(OWNER), remove(shared)));
  await assertSucceeds(apply(as(ANA), update(shared, { note: 'x', updatedAt: 2000 })));
  await assertFails(apply(as(ANA), update(shared, { createdBy: OWNER.uid })));
  await assertFails(apply(as(ANA), update(shared, { createdAt: 5 })));
  await assertFails(apply(as(ANA), update(shared, { paidBy: 'nobody' })));
  await assertSucceeds(apply(as(ANA), remove(shared)));
});

test('a removed member cannot change their old shared expenses', async () => {
  await apply(as(ANA), set(shared));
  await apply(as(OWNER), removeMemberWrites('f1', ANA.uid));
  await assertFails(apply(as(ANA), update(shared, { note: 'x' })));
  await assertFails(apply(as(ANA), remove(shared)));
});

test.each([
  ['non-integer amount', { amountCents: 12.5 }],
  ['zero amount', { amountCents: 0 }],
  ['too large', { amountCents: 100000001 }],
  ['too small', { amountCents: -100000001 }],
  ['bad date', { date: '3.2.2027' }],
  ['long note', { note: 'x'.repeat(501) }],
  ['extra key', { extra: 1 }],
  ['text deletedAt', { deletedAt: 'yes' }],
])('rejects %s', async (_name, change) => {
  await assertFails(apply(as(ANA), set(shared, { ...data, ...change })));
  await assertFails(apply(as(ANA), set(secret, { ...data, ...change })));
});

test('accepts a refund', async () => {
  await assertSucceeds(apply(as(ANA), set(shared, { ...data, amountCents: -500 })));
});

test('moving shared to private hides it, and a later edit of the old record fails', async () => {
  await apply(as(ANA), set(shared));
  await assertSucceeds(apply(as(ANA), moveExpenseWrites(asExpense, 'private', 'f1', ANA.uid, 2000)));
  expect((await getDoc(doc(as(OWNER), shared))).exists()).toBe(false);
  expect((await getDoc(doc(as(ANA), secret))).exists()).toBe(true);
  await assertFails(getDoc(doc(as(OWNER), secret)));
  await assertFails(apply(as(ANA), update(shared, { note: 'late' })));
});

test('moving private to shared works', async () => {
  await apply(as(ANA), set(secret));
  await assertSucceeds(apply(as(ANA), moveExpenseWrites({ ...asExpense, visibility: 'private' }, 'shared', 'f1', ANA.uid, 2000)));
});

test('an edit without deletedAt leaves a deleted expense deleted', async () => {
  await apply(as(ANA), set(shared));
  await apply(as(ANA), update(shared, { deletedAt: 1500 }));
  await apply(as(ANA), update(shared, { note: 'concurrent edit', updatedAt: 1600 }));
  expect((await getDoc(doc(as(ANA), shared))).data()?.deletedAt).toBe(1500);
});

test('an account that never joined a family cannot write private expenses (protects the free quota)', async () => {
  // EVE is signed in but has no user record: she was never in a family.
  const evePath = `${privateExpenses(EVE.uid)}/e1`;
  await assertFails(apply(as(EVE), set(evePath, { ...data, paidBy: EVE.uid, createdBy: EVE.uid })));
});

test('a removed member keeps writing their own private expenses', async () => {
  await assertSucceeds(apply(as(OWNER), removeMemberWrites('f1', ANA.uid)));
  await assertSucceeds(apply(as(ANA), set(secret)));
});
