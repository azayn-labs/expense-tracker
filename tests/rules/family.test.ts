import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import {
  acceptInviteWrites, addCategoryWrites, archiveCategoryWrites, createFamilyWrites, inviteWrites, removeMemberWrites,
} from '../../src/domain/documents';
import { categoryDoc, familyDoc, inviteDoc, memberDoc, sharedExpenses, userDoc } from '../../src/data/paths';
import { ANA, EVE, OWNER, apply, as, env, seedFamily, useEnv } from './helpers';

useEnv();

const readsFamily = (db: ReturnType<typeof as>): (() => Promise<unknown>)[] => [
  () => getDoc(doc(db, familyDoc('f1'))),
  () => getDoc(doc(db, memberDoc('f1', OWNER.uid))),
  () => getDocs(collection(db, 'families/f1/members')),
  () => getDocs(collection(db, 'families/f1/categories')),
  () => getDocs(collection(db, sharedExpenses('f1'))),
];

test('creating a family with its first member and categories succeeds', async () => {
  await assertSucceeds(apply(as(OWNER), createFamilyWrites('f1', 'Home', OWNER)));
});

test('creating a family owned by someone else fails', async () => {
  await assertFails(apply(as(EVE), createFamilyWrites('f1', 'Home', OWNER)));
});

test('only the owner can invite', async () => {
  await seedFamily();
  await assertFails(apply(as(ANA), inviteWrites(EVE.email, 'f1', ANA.uid)));
  await assertFails(apply(as(EVE), inviteWrites('z@x.test', 'f1', EVE.uid)));
  await assertSucceeds(apply(as(OWNER), inviteWrites(EVE.email, 'f1', OWNER.uid)));
});

test("another family cannot overwrite an invite", async () => {
  await seedFamily();
  await apply(as(OWNER), inviteWrites('new@x.test', 'f1', OWNER.uid));
  await apply(as(EVE), createFamilyWrites('f2', 'Other', EVE));
  await assertFails(apply(as(EVE), inviteWrites('new@x.test', 'f2', EVE.uid)));
});

test('the invited verified email can accept, in any letter case', async () => {
  await apply(as(OWNER), createFamilyWrites('f1', 'Home', OWNER));
  await apply(as(OWNER), inviteWrites(' Ana@X.test ', 'f1', OWNER.uid));
  const ana = { ...ANA, email: 'ANA@x.test' };
  await assertSucceeds(getDoc(doc(as(ana), inviteDoc(ana.email))));
  await assertSucceeds(apply(as(ana), acceptInviteWrites('f1', ana)));
});

test('a different or unverified email cannot accept', async () => {
  await apply(as(OWNER), createFamilyWrites('f1', 'Home', OWNER));
  await apply(as(OWNER), inviteWrites(ANA.email, 'f1', OWNER.uid));
  await assertFails(apply(as(EVE), acceptInviteWrites('f1', EVE)));
  await assertFails(getDoc(doc(as(EVE), inviteDoc(ANA.email))));
  await assertFails(apply(as(ANA, { email_verified: false }), acceptInviteWrites('f1', ANA)));
});

test('accepting must consume the invite', async () => {
  await apply(as(OWNER), createFamilyWrites('f1', 'Home', OWNER));
  await apply(as(OWNER), inviteWrites(ANA.email, 'f1', OWNER.uid));
  await assertFails(apply(as(ANA), acceptInviteWrites('f1', ANA).filter((w) => w.op !== 'delete')));
});

test('looking for a non-existent invite of your own is allowed', async () => {
  await assertSucceeds(getDoc(doc(as(EVE), inviteDoc(EVE.email))));
});

test('an active member cannot create or join a second family', async () => {
  await seedFamily();
  await assertFails(apply(as(ANA), createFamilyWrites('f2', 'Second', ANA)));
  await apply(as(EVE), createFamilyWrites('f3', 'Eves', EVE));
  await apply(as(EVE), inviteWrites(ANA.email, 'f3', EVE.uid));
  await assertFails(apply(as(ANA), acceptInviteWrites('f3', ANA)));
});

test('a removed member can create a new family', async () => {
  await seedFamily();
  await apply(as(OWNER), removeMemberWrites('f1', ANA.uid));
  await assertSucceeds(apply(as(ANA), createFamilyWrites('f2', 'Second', ANA)));
});

test('members can read the family', async () => {
  await seedFamily();
  for (const read of readsFamily(as(ANA))) await assertSucceeds(read());
});

test('outsiders and removed members read nothing of the family', async () => {
  await seedFamily();
  for (const read of readsFamily(as(EVE))) await assertFails(read());
  await apply(as(OWNER), removeMemberWrites('f1', ANA.uid));
  for (const read of readsFamily(as(ANA))) await assertFails(read());
  await assertSucceeds(getDoc(doc(as(ANA), memberDoc('f1', ANA.uid))));
  await assertSucceeds(getDoc(doc(as(ANA), userDoc(ANA.uid))));
  await assertFails(getDoc(doc(as(EVE), userDoc(ANA.uid))));
});

test('only the owner removes members, and never themselves', async () => {
  await seedFamily();
  await assertFails(apply(as(ANA), removeMemberWrites('f1', OWNER.uid)));
  await assertFails(apply(as(OWNER), removeMemberWrites('f1', OWNER.uid)));
  await assertSucceeds(apply(as(OWNER), removeMemberWrites('f1', ANA.uid)));
});

test('a removed member returns only with a new invite', async () => {
  await seedFamily();
  await apply(as(OWNER), removeMemberWrites('f1', ANA.uid));
  await assertFails(apply(as(ANA), acceptInviteWrites('f1', ANA)));
  await assertFails(apply(as(ANA), [{ op: 'update', path: memberDoc('f1', ANA.uid), data: { active: true } }]));
  await apply(as(OWNER), inviteWrites(ANA.email, 'f1', OWNER.uid));
  await assertSucceeds(apply(as(ANA), acceptInviteWrites('f1', ANA)));
});

test('members manage categories; outsiders and deletion are refused', async () => {
  await seedFamily();
  await assertSucceeds(apply(as(ANA), addCategoryWrites('f1', 'c9', 'Pets')));
  await assertSucceeds(apply(as(ANA), archiveCategoryWrites('f1', 'c9', true)));
  await assertFails(apply(as(EVE), addCategoryWrites('f1', 'c8', 'X')));
  await assertFails(apply(as(OWNER), [{ op: 'delete', path: categoryDoc('f1', 'c9') }]));
});

test('unauthenticated users get nothing', async () => {
  await seedFamily();
  const db = env.unauthenticatedContext().firestore() as unknown as ReturnType<typeof as>;
  await assertFails(getDoc(doc(db, familyDoc('f1'))));
});

test('only approved, verified addresses can found a family', async () => {
  const mal = { uid: 'mal', name: 'Mal', email: 'mal@x.test' };
  await assertFails(apply(as(mal), createFamilyWrites('f9', 'Nope', mal)));
  await assertFails(apply(as(OWNER, { email_verified: false }), createFamilyWrites('f1', 'Home', OWNER)));
});

test('an address that cannot found a family can still be invited into one', async () => {
  const mal = { uid: 'mal', name: 'Mal', email: 'mal@x.test' };
  await apply(as(OWNER), createFamilyWrites('f1', 'Home', OWNER));
  await apply(as(OWNER), inviteWrites(mal.email, 'f1', OWNER.uid));
  await assertSucceeds(apply(as(mal), acceptInviteWrites('f1', mal)));
});
