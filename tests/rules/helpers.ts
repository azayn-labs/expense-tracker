import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteField, doc, writeBatch, type Firestore } from 'firebase/firestore';
import { acceptInviteWrites, createFamilyWrites, inviteWrites, type Write } from '../../src/domain/documents';

export const OWNER = { uid: 'owner', name: 'Olu', email: 'olu@x.test' };
export const ANA = { uid: 'ana', name: 'Ana', email: 'ana@x.test' };
export const EVE = { uid: 'eve', name: 'Eve', email: 'eve@x.test' };
type User = typeof OWNER;

// The deployed list of founders is replaced with the test users.
function testRules(): string {
  const rules = readFileSync('firestore.rules', 'utf8');
  const list = /function founders\(\) \{ return \[[^\]]*\]; \}/;
  if (!list.test(rules)) throw new Error('founders() list not found in firestore.rules');
  return rules.replace(list, `function founders() { return ${JSON.stringify([OWNER.email, ANA.email, EVE.email])}; }`);
}

export let env: RulesTestEnvironment;

export function useEnv() {
  beforeAll(async () => {
    env = await initializeTestEnvironment({
      projectId: 'demo-azayn',
      firestore: { rules: testRules() },
    });
  });
  beforeEach(() => env.clearFirestore());
  afterAll(() => env.cleanup());
}

export function as(user: User, token: { email?: string; email_verified?: boolean } = {}): Firestore {
  return env
    .authenticatedContext(user.uid, { email: user.email, email_verified: true, ...token })
    .firestore() as unknown as Firestore;
}

export function apply(db: Firestore, writes: Write[]): Promise<void> {
  const batch = writeBatch(db);
  for (const w of writes) {
    const ref = doc(db, w.path);
    if (w.op === 'set') batch.set(ref, w.data!);
    else if (w.op === 'merge') batch.set(ref, w.data!, { merge: true });
    else if (w.op === 'update') batch.update(ref, { ...w.data, ...Object.fromEntries((w.remove ?? []).map((f) => [f, deleteField()])) });
    else batch.delete(ref);
  }
  return batch.commit();
}

/** Family "f1" owned by OWNER with ANA as a member. */
export async function seedFamily() {
  await apply(as(OWNER), createFamilyWrites('f1', 'Home', OWNER));
  await apply(as(OWNER), inviteWrites(ANA.email, 'f1', OWNER.uid));
  await apply(as(ANA), acceptInviteWrites('f1', ANA));
}
