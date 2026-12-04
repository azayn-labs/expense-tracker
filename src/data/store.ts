import {
  collection, deleteField, doc, getDocFromServer, getFirestore, onSnapshot, writeBatch,
} from '@react-native-firebase/firestore';
import type { Write } from '../domain/documents';
import type { Snap } from './session';

export interface Doc {
  id: string;
  data: Record<string, any>;
  pending: boolean;
}

/**
 * Resolves only once the server has the batch, so the UI must not wait for it. Async, so even a synchronous
 * failure (an invalid path) arrives as a rejection the caller's .catch handles, never as a crash.
 */
export async function commit(writes: Write[]): Promise<void> {
  const db = getFirestore();
  const batch = writeBatch(db);
  for (const w of writes) {
    const ref = doc(db, w.path);
    if (w.op === 'set') batch.set(ref, w.data as Record<string, unknown>);
    else if (w.op === 'merge') batch.set(ref, w.data as Record<string, unknown>, { merge: true });
    else if (w.op === 'update') {
      const removed = Object.fromEntries((w.remove ?? []).map((field) => [field, deleteField()]));
      batch.update(ref, { ...w.data, ...removed } as Record<string, never>);
    }
    else batch.delete(ref);
  }
  return batch.commit();
}

export function newId(): string {
  return doc(collection(getFirestore(), 'ids')).id;
}

export function watchCollection(path: string, next: (docs: Doc[], fromCache: boolean) => void, fail: (e: Error) => void) {
  return onSnapshot(
    collection(getFirestore(), path),
    { includeMetadataChanges: true },
    (snapshot: any) =>
      next(
        snapshot.docs.map((d: any) => ({ id: d.id, data: d.data(), pending: d.metadata.hasPendingWrites })),
        snapshot.metadata.fromCache,
      ),
    fail,
  );
}

export function watchDoc(path: string, next: (snap: Snap) => void, fail: (e: Error) => void) {
  return onSnapshot(
    doc(getFirestore(), path),
    { includeMetadataChanges: true },
    (s: any) => next({ data: s.data(), fromCache: s.metadata.fromCache, pending: s.metadata.hasPendingWrites }),
    fail,
  );
}

export async function readFromServer(path: string): Promise<Record<string, any> | undefined> {
  const s: any = await getDocFromServer(doc(getFirestore(), path));
  return s.data();
}
