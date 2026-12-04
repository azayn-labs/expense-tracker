import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import {
  acceptInviteWrites, createFamilyWrites, enablePersonalSpaceWrites, inviteWrites, newExpense, personalCategoryWrites,
  removeMemberWrites, type Write,
} from '../../src/domain/documents';
import { personalCategories, privateExpenses } from '../../src/data/paths';
import { ANA, EVE, OWNER, apply, as, env, seedFamily, useEnv } from './helpers';

// Not in founders(): only an invite or a user record can open a personal space for them.
const SAM = { uid: 'sam', name: 'Sam', email: 'sam@x.test' };
const IVY = { uid: 'ivy', name: 'Ivy', email: 'ivy@x.test' };

useEnv();
beforeEach(seedFamily);

const enable = (uid: string) => enablePersonalSpaceWrites(uid, [], []);
// withSecurityRulesDisabled does not pass back its callback's result, so the read is captured here.
async function userRecord(uid: string): Promise<unknown> {
  let data: unknown;
  await env.withSecurityRulesDisabled(async (ctx) => { data = (await getDoc(doc(ctx.firestore(), `users/${uid}`))).data(); });
  return data;
}
const expense = (uid: string) => newExpense(
  { amountCents: 500, date: '2027-02-03', categoryId: 'food', note: '', paidBy: uid, visibility: 'private' }, uid, 1);
const set = (path: string, data: object): Write[] => [{ op: 'set', path, data }];

test('a founder with no family can start a personal space and use it', async () => {
  await assertSucceeds(apply(as(EVE), enable(EVE.uid)));
  await assertSucceeds(apply(as(EVE), set(`${privateExpenses(EVE.uid)}/e1`, expense(EVE.uid))));
});

test('a stranger cannot start a personal space', async () => {
  await assertFails(apply(as(SAM), enable(SAM.uid)));
  await assertFails(apply(as(SAM), personalCategoryWrites(SAM.uid, 'food', 'Food')));
});

test('someone invited can start a personal space, but only with a verified email', async () => {
  await apply(as(OWNER), inviteWrites(IVY.email, 'f1', OWNER.uid));
  await assertFails(apply(as(IVY, { email_verified: false }), enable(IVY.uid)));
  await assertSucceeds(apply(as(IVY), enable(IVY.uid)));
});

test('a family member can start one, and stays in the family', async () => {
  await assertSucceeds(apply(as(ANA), enable(ANA.uid)));
  expect(await userRecord(ANA.uid)).toEqual({ familyId: 'f1', personalSpace: true });
});

test('a removed member can start one', async () => {
  await apply(as(OWNER), removeMemberWrites('f1', ANA.uid));
  await assertSucceeds(apply(as(ANA), enable(ANA.uid)));
});

test('nobody else touches personal categories, including the family owner', async () => {
  await apply(as(ANA), enable(ANA.uid));
  await assertSucceeds(getDocs(collection(as(ANA), personalCategories(ANA.uid))));
  for (const other of [OWNER, EVE]) {
    await assertFails(getDoc(doc(as(other), `${personalCategories(ANA.uid)}/food`)));
    await assertFails(getDocs(collection(as(other), personalCategories(ANA.uid))));
    await assertFails(apply(as(other), personalCategoryWrites(ANA.uid, 'x', 'X')));
    await assertFails(apply(as(other), [{ op: 'delete', path: `${personalCategories(ANA.uid)}/food` }]));
  }
});

test('the user record holds only familyId and personalSpace, and personalSpace stays true', async () => {
  await apply(as(ANA), enable(ANA.uid));
  await assertFails(apply(as(ANA), [{ op: 'merge', path: `users/${ANA.uid}`, data: { personalSpace: false } }]));
  await assertFails(apply(as(ANA), [{ op: 'set', path: `users/${ANA.uid}`, data: { familyId: 'f1' } }]));
  await assertFails(apply(as(ANA), [{ op: 'merge', path: `users/${ANA.uid}`, data: { admin: true } }]));
});

test('personal categories need a name of 1 to 40 characters', async () => {
  await apply(as(ANA), enable(ANA.uid));
  await assertFails(apply(as(ANA), personalCategoryWrites(ANA.uid, 'x', '')));
  await assertFails(apply(as(ANA), personalCategoryWrites(ANA.uid, 'x', 'x'.repeat(41))));
});

test('founding or joining a family later keeps the personal space', async () => {
  await apply(as(EVE), enable(EVE.uid));
  await assertSucceeds(apply(as(EVE), createFamilyWrites('f2', 'Eve home', EVE)));
  expect(await userRecord(EVE.uid)).toEqual({ familyId: 'f2', personalSpace: true });
  await apply(as(OWNER), inviteWrites(IVY.email, 'f1', OWNER.uid));
  await apply(as(IVY), enable(IVY.uid));
  await assertSucceeds(apply(as(IVY), acceptInviteWrites('f1', IVY)));
  expect(await userRecord(IVY.uid)).toEqual({ familyId: 'f1', personalSpace: true });
});

test('a stranger cannot get in through an empty user record (two-step attack)', async () => {
  await assertFails(apply(as(SAM), [{ op: 'set', path: `users/${SAM.uid}`, data: {} }]));
  await assertFails(apply(as(SAM), set(`${privateExpenses(SAM.uid)}/e1`, expense(SAM.uid))));
  await assertFails(apply(as(SAM), enable(SAM.uid)));
});

test('an empty record can never be written, even by a member', async () => {
  await assertFails(apply(as(ANA), [{ op: 'set', path: `users/${ANA.uid}`, data: {} }]));
});
