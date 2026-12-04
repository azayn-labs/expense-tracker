import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { hasPendingWrites, signInWithGoogle, watchUser, wipe } from '../data/auth';
import { expenseActions } from '../data/expenses';
import { categories as categoriesPath, familyDoc, memberDoc, members as membersPath, privateExpenses, sharedExpenses, userDoc } from '../data/paths';
import { sessionStatus, type Snap } from '../data/session';
import { signOut } from '../data/signOut';
import { commit, newId, watchCollection, watchDoc, type Doc } from '../data/store';
import {
  addCategoryWrites, archiveCategoryWrites, createFamilyWrites, inviteWrites, removeMemberWrites,
  type ExpenseInput, type User, type Write,
} from '../domain/documents';
import type { Category, Expense, Family, Member, Visibility } from '../domain/types';
import { Connecting, Onboarding, SignIn } from './Gate';

interface Session {
  uid: string;
  family: Family;
  expenses: Expense[];
  categories: Category[];
  members: Member[];
  error: string | null;
  dismissError: () => void;
  add: (input: ExpenseInput) => void;
  edit: (expense: Expense, input: ExpenseInput) => void;
  remove: (expense: Expense) => void;
  restore: (expense: Expense) => void;
  invite: (email: string) => void;
  removeMember: (uid: string) => void;
  addCategory: (name: string) => void;
  setCategoryArchived: (id: string, archived: boolean) => void;
  leave: () => void;
}

const Context = createContext<Session | null>(null);

export function useSession(): Session {
  const session = useContext(Context);
  if (!session) throw new Error('useSession outside SessionProvider');
  return session;
}

/** Tags each result with its path, so data from a previous path is never shown. */
function useDoc(path: string | null, fail: (e: Error) => void): Snap | undefined {
  const [state, setState] = useState<{ path: string; snap: Snap }>();
  useEffect(() => (path ? watchDoc(path, (snap) => setState({ path, snap }), fail) : undefined), [path, fail]);
  return state && state.path === path ? state.snap : undefined;
}

function useDocs(path: string, fail: (e: Error) => void): Doc[] {
  const [docs, setDocs] = useState<Doc[]>([]);
  useEffect(() => watchCollection(path, setDocs, fail), [path, fail]);
  return docs;
}

export const REMOVED = 'You were removed from the family. Your private expenses are kept; ask the owner for a new invite to rejoin.';

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>();
  const [error, setError] = useState<string | null>(null);
  const [actions] = useState(() => ({
    fail: (e: Error) => setError(e.message),
    write: (writes: Write[]) => void commit(writes).catch((e) => setError(e.message)),
  }));
  useEffect(() => watchUser(setUser), []);

  const userSnap = useDoc(user ? userDoc(user.uid) : null, actions.fail);
  const familyId: string | undefined = userSnap?.data?.familyId;
  const memberSnap = useDoc(user && familyId ? memberDoc(familyId, user.uid) : null, actions.fail);
  const state = sessionStatus(user === undefined ? undefined : (user?.uid ?? null), userSnap, memberSnap);
  const removed = state.status === 'noFamily' && state.removed === true;
  // Removal also makes the family's listeners fail with permission-denied; that raw error is replaced by this.
  useEffect(() => { if (removed) setError(REMOVED); }, [removed]);

  const leave = async () => {
    try {
      await signOut({
        hasPendingWrites,
        confirm: () =>
          new Promise((resolve) =>
            Alert.alert('Changes not synced yet', 'Signing out now loses them.', [
              { text: 'Stay signed in', style: 'cancel', onPress: () => resolve(false) },
              { text: 'Sign out anyway', style: 'destructive', onPress: () => resolve(true) },
            ], { onDismiss: () => resolve(false) }),
          ),
        wipe,
      });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  if (state.status === 'signedOut') {
    return <SignIn error={error} onSignIn={() => { setError(null); signInWithGoogle().catch(actions.fail); }} />;
  }
  if (!user || state.status === 'loading' || state.status === 'connecting') {
    return <Connecting error={error} onSignOut={user ? leave : undefined} />;
  }
  if (state.status === 'noFamily') {
    return (
      <Onboarding
        user={user}
        error={error}
        onCreate={(name) => { setError(null); actions.write(createFamilyWrites(newId(), name, user)); }}
        onAccept={(writes) => { setError(null); actions.write(writes); }}
        onSignOut={leave}
      />
    );
  }
  if (state.status !== 'ready') return null;
  return (
    <FamilySession
      key={`${user.uid}/${state.familyId}`}
      user={user}
      familyId={state.familyId}
      error={error}
      dismissError={() => setError(null)}
      leave={leave}
      {...actions}
    >
      {children}
    </FamilySession>
  );
}

interface FamilyProps {
  user: User;
  familyId: string;
  error: string | null;
  dismissError: () => void;
  leave: () => void;
  fail: (e: Error) => void;
  write: (writes: Write[]) => void;
  children: React.ReactNode;
}

function FamilySession({ user, familyId, error, dismissError, leave, fail, write, children }: FamilyProps) {
  const family = useDoc(familyDoc(familyId), fail);
  const shared = useDocs(sharedExpenses(familyId), fail);
  const mine = useDocs(privateExpenses(user.uid), fail);
  const categoryDocs = useDocs(categoriesPath(familyId), fail);
  const memberDocs = useDocs(membersPath(familyId), fail);
  const expense = useMemo(
    () => expenseActions({ uid: user.uid, familyId, commit: write, newId, now: () => Date.now() }),
    [user.uid, familyId, write],
  );

  const toExpense = (visibility: Visibility) => (d: Doc) => ({ ...d.data, id: d.id, visibility, pending: d.pending }) as Expense;
  const value: Session = {
    uid: user.uid,
    family: { id: familyId, name: family?.data?.name ?? '', ownerUid: family?.data?.ownerUid ?? '' },
    expenses: [...shared.map(toExpense('shared')), ...mine.map(toExpense('private'))].sort(
      (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt,
    ),
    categories: categoryDocs.map((d) => ({ ...d.data, id: d.id }) as Category),
    members: memberDocs.map((d) => ({ ...d.data, uid: d.id }) as Member),
    error,
    dismissError,
    ...expense,
    invite: (email) => write(inviteWrites(email, familyId, user.uid)),
    removeMember: (uid) => write(removeMemberWrites(familyId, uid)),
    addCategory: (name) => write(addCategoryWrites(familyId, newId(), name)),
    setCategoryArchived: (id, archived) => write(archiveCategoryWrites(familyId, id, archived)),
    leave,
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
