import type { Write } from '../domain/documents';

export interface Doc {
  id: string;
  data: Record<string, any>;
  pending: boolean;
}

export interface Store {
  commit(writes: Write[]): Promise<void>;
  watch(collectionPath: string, listener: (docs: Doc[]) => void): () => void;
}

/** Preview stand-in for Firestore. Nothing is saved or synced. */
export function createMemoryStore(): Store {
  let docs = new Map<string, Record<string, any>>();
  const watchers = new Set<() => void>();

  return {
    async commit(writes) {
      const next = new Map(docs); // a batch applies completely or not at all
      for (const w of writes) {
        if (w.op === 'delete') next.delete(w.path);
        else if (w.op === 'set') next.set(w.path, { ...w.data });
        else {
          const current = next.get(w.path);
          if (!current) throw new Error(`No document at ${w.path}`);
          next.set(w.path, { ...current, ...w.data });
        }
      }
      docs = next;
      watchers.forEach((notify) => notify());
    },
    watch(collectionPath, listener) {
      const prefix = `${collectionPath}/`;
      const notify = () =>
        listener(
          [...docs]
            .filter(([path]) => path.startsWith(prefix) && !path.slice(prefix.length).includes('/'))
            .map(([path, data]) => ({ id: path.slice(prefix.length), data, pending: false })),
        );
      watchers.add(notify);
      notify();
      return () => void watchers.delete(notify);
    },
  };
}
