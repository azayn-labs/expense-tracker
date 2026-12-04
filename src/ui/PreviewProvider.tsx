import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { expenseActions } from '../data/expenses';
import { createMemoryStore, type Doc, type Store } from '../data/memoryStore';
import { categoryDoc, memberDoc, privateExpenses, sharedExpenses } from '../data/paths';
import { addDays, todayLocal } from '../domain/dates';
import { createFamilyWrites, newExpense, type ExpenseInput, type Write } from '../domain/documents';
import type { Category, Expense, Member, Visibility } from '../domain/types';

// Preview only: sample people and spending, held in memory until Firebase is connected.
const UID = 'me';
const FAMILY = 'preview';

function sampleWrites(today: string): Write[] {
  const samples: [number, number, string, string, string, Visibility][] = [
    [4250, 0, 'groceries', 'Weekly shop', UID, 'shared'],
    [1890, -1, 'food', 'Lunch', 'alex', 'shared'],
    [6000, -2, 'travel', 'Fuel', UID, 'shared'],
    [2500, -3, 'shopping', 'Surprise present', UID, 'private'],
    [7999, -33, 'bills', 'Internet and phone', 'alex', 'shared'],
    [3120, -35, 'groceries', 'Market', UID, 'shared'],
  ];
  return [
    ...createFamilyWrites(FAMILY, 'Preview family', { uid: UID, name: 'You', email: '' }),
    { op: 'set', path: memberDoc(FAMILY, 'alex'), data: { name: 'Alex (sample)', email: '', active: true } },
    ...samples.map(([amountCents, offset, categoryId, note, who, visibility], i): Write => ({
      op: 'set',
      path: `${visibility === 'shared' ? sharedExpenses(FAMILY) : privateExpenses(UID)}/sample${i}`,
      data: newExpense({ amountCents, date: addDays(today, offset), categoryId, note, paidBy: who, visibility }, who, i),
    })),
  ];
}

interface Session {
  uid: string;
  expenses: Expense[];
  categories: Category[];
  members: Member[];
  error: string | null;
  add: (input: ExpenseInput) => void;
  edit: (expense: Expense, input: ExpenseInput) => void;
  remove: (expense: Expense) => void;
  restore: (expense: Expense) => void;
}

const Context = createContext<Session | null>(null);

export function useSession(): Session {
  const session = useContext(Context);
  if (!session) throw new Error('useSession outside PreviewProvider');
  return session;
}

function useDocs(store: Store, path: string): Doc[] {
  const [docs, setDocs] = useState<Doc[]>([]);
  useEffect(() => store.watch(path, setDocs), [store, path]);
  return docs;
}

export function PreviewProvider({ children }: { children: React.ReactNode }) {
  const [store] = useState(() => {
    const s = createMemoryStore();
    void s.commit(sampleWrites(todayLocal(new Date())));
    return s;
  });
  const [error, setError] = useState<string | null>(null);
  const actions = useMemo(() => {
    let n = 0;
    return expenseActions({
      uid: UID,
      familyId: FAMILY,
      commit: (writes) => void store.commit(writes).catch((e) => setError(String(e.message ?? e))),
      newId: () => `p${Date.now()}-${n++}`,
      now: () => Date.now(),
    });
  }, [store]);

  const shared = useDocs(store, sharedExpenses(FAMILY));
  const mine = useDocs(store, privateExpenses(UID));
  const categoryDocs = useDocs(store, categoryDoc(FAMILY, '').slice(0, -1));
  const memberDocs = useDocs(store, memberDoc(FAMILY, '').slice(0, -1));

  const toExpense = (visibility: Visibility) => (d: Doc) => ({ ...d.data, id: d.id, visibility, pending: d.pending }) as Expense;
  const value: Session = {
    uid: UID,
    expenses: [...shared.map(toExpense('shared')), ...mine.map(toExpense('private'))].sort(
      (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt,
    ),
    categories: categoryDocs.map((d) => ({ ...d.data, id: d.id }) as Category),
    members: memberDocs.map((d) => ({ ...d.data, uid: d.id }) as Member),
    error,
    ...actions,
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
