import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { hasPendingWrites, signInWithGoogle, watchUser, wipe } from '../data/auth';
import { expenseActions } from '../data/expenses';
import {
  categories as categoriesPath, familyDoc, memberDoc, members as membersPath, personalCategories, privateExpenses, sharedExpenses,
  userDoc,
} from '../data/paths';
import { readyToEnablePersonal, sessionStatus, type FamilyState, type Load, type Snap } from '../data/session';
import { signOut } from '../data/signOut';
import { commit, newId, watchCollection, watchDoc, type Doc } from '../data/store';
import {
  acceptInviteWrites, addCategoryWrites, archiveCategoryWrites, archivePersonalCategoryWrites, createFamilyWrites,
  enablePersonalSpaceWrites, inviteWrites, moveWithCategoryWrites, personalCategoryWrites, removeMemberWrites,
  type ExpenseInput, type User, type Write,
} from '../domain/documents';
import { visibilityOf, type Category, type Expense, type Family, type Member, type Space, type Visibility } from '../domain/types';
import { errorToShow } from './errors';
import { Connecting, Onboarding, SignIn } from './Gate';
import { SpaceProvider, useSpace } from './SpaceProvider';
import { useRef } from 'react';

interface Session {
  uid: string;
  user: User;
  /** The family, when the person is an active member; null otherwise (see familyState). */
  family: Family | null;
  familyState: FamilyState;
  personal: boolean;
  /** The current space's expenses, newest first. */
  expenses: Expense[];
  /** The current space's categories. */
  categories: Category[];
  /** Family members (empty without a family); private expenses only ever name their owner. */
  members: Member[];
  error: string | null;
  dismissError: () => void;
  add: (input: ExpenseInput) => void;
  edit: (expense: Expense, input: ExpenseInput) => void;
  move: (expense: Expense, to: Space) => void;
  remove: (expense: Expense) => void;
  restore: (expense: Expense) => void;
  invite: (email: string) => void;
  removeMember: (uid: string) => void;
  addCategory: (name: string) => void;
  setCategoryArchived: (id: string, archived: boolean) => void;
  createFamily: (name: string) => void;
  acceptInvite: (familyId: string) => void;
  startPersonal: () => void;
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

const NO_DOCS: Doc[] = [];
const NOT_LOADED: Load = { loaded: false, fromCache: true, empty: true };

/** Like useDoc: results are tagged with their path, and no path means nothing to listen to. */
function useDocsLoad(path: string | null, fail: (e: Error) => void): { docs: Doc[]; load: Load } {
  const [state, setState] = useState<{ path: string; docs: Doc[]; fromCache: boolean }>();
  useEffect(
    () => (path ? watchCollection(path, (docs, fromCache) => setState({ path, docs, fromCache }), fail) : undefined),
    [path, fail],
  );
  if (!state || state.path !== path) return { docs: NO_DOCS, load: NOT_LOADED };
  return { docs: state.docs, load: { loaded: true, fromCache: state.fromCache, empty: state.docs.length === 0 } };
}

function useDocs(path: string | null, fail: (e: Error) => void): Doc[] {
  return useDocsLoad(path, fail).docs;
}

export const REMOVED = 'You were removed from the family. Your personal space and its expenses are kept; ask the owner for a new invite to rejoin.';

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
  const removedAtWelcome = state.status === 'welcome' && state.removed === true;
  // Removal also makes the family's listeners fail with permission-denied; that raw error is replaced by this.
  useEffect(() => { if (removedAtWelcome) setError(REMOVED); }, [removedAtWelcome]);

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
  if (state.status === 'welcome') {
    return (
      <Onboarding
        user={user}
        error={error}
        onStartPersonal={() => { setError(null); actions.write(enablePersonalSpaceWrites(user.uid, [], [])); }}
        onCreate={(name) => { setError(null); actions.write(createFamilyWrites(newId(), name, user)); }}
        onAccept={(writes) => { setError(null); actions.write(writes); }}
        onSignOut={leave}
      />
    );
  }
  if (state.status !== 'ready') return null;
  const familyReady = state.family.state === 'ready' ? state.family.familyId : null;
  return (
    <SpaceProvider hasFamily={familyReady !== null}>
      <ReadySession
        key={`${user.uid}/${familyReady ?? '-'}`}
        user={user}
        userSnap={userSnap}
        familyState={state.family}
        familyId={familyReady}
        personal={state.personal}
        error={error}
        dismissError={() => setError(null)}
        leave={leave}
        {...actions}
      >
        {children}
      </ReadySession>
    </SpaceProvider>
  );
}

interface ReadyProps {
  user: User;
  userSnap: Snap | undefined;
  familyState: FamilyState;
  familyId: string | null;
  personal: boolean;
  error: string | null;
  dismissError: () => void;
  leave: () => void;
  fail: (e: Error) => void;
  write: (writes: Write[]) => void;
  children: React.ReactNode;
}

function ReadySession({ user, userSnap, familyState, familyId, personal, error, dismissError, leave, fail, write, children }: ReadyProps) {
  const { space } = useSpace();
  // Family data only while an active member (removed members are refused); personal data while it exists. The
  // private expenses are also read before the personal space is turned on, to copy the categories they use.
  const family = useDoc(familyId ? familyDoc(familyId) : null, fail);
  const shared = useDocs(familyId ? sharedExpenses(familyId) : null, fail);
  const { docs: familyCategoryDocs, load: familyCategoriesLoad } = useDocsLoad(familyId ? categoriesPath(familyId) : null, fail);
  const memberDocs = useDocs(familyId ? membersPath(familyId) : null, fail);
  const { docs: mine, load: mineLoad } = useDocsLoad(privateExpenses(user.uid), fail);
  const personalCategoryDocs = useDocs(personal ? personalCategories(user.uid) : null, fail);

  const toCategory = (d: Doc) => ({ ...d.data, id: d.id }) as Category;
  const familyCategories = familyCategoryDocs.map(toCategory);

  // Existing members (from before spaces) get their personal space once, with the categories their private
  // expenses use, once both lists have really loaded (readyToEnablePersonal).
  const enabled = useRef(false);
  useEffect(() => {
    if (enabled.current || !readyToEnablePersonal(userSnap, familyId !== null, familyCategoriesLoad, mineLoad)) return;
    enabled.current = true;
    write(enablePersonalSpaceWrites(user.uid, familyCategories, mine.map((d) => d.data.categoryId as string)));
  });

  const expense = useMemo(
    () => expenseActions({ uid: user.uid, familyId, commit: write, newId, now: () => Date.now() }),
    [user.uid, familyId, write],
  );
  const toExpense = (visibility: Visibility) => (d: Doc) => ({ ...d.data, id: d.id, visibility, pending: d.pending }) as Expense;
  const current = space === 'family' ? shared.map(toExpense('shared')) : mine.map(toExpense('private'));
  const need = (id: string | null): string => {
    if (!id) throw new Error('Not in a family');
    return id;
  };

  const value: Session = {
    uid: user.uid,
    user,
    family: familyId ? { id: familyId, name: family?.data?.name ?? '', ownerUid: family?.data?.ownerUid ?? '' } : null,
    familyState,
    personal,
    expenses: current.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt),
    categories: space === 'family' ? familyCategories : personalCategoryDocs.map(toCategory),
    members: memberDocs.map((d) => ({ ...d.data, uid: d.id }) as Member),
    error: errorToShow(error, familyState.state),
    dismissError,
    ...expense,
    move: (e, to) => {
      if (!familyId) return; // a move needs the family (either direction); the form hides it otherwise
      const personalCategories = personalCategoryDocs.map(toCategory);
      const [from, target] = to === 'family' ? [personalCategories, familyCategories] : [familyCategories, personalCategories];
      write(moveWithCategoryWrites(e, visibilityOf(to), familyId, user.uid, Date.now(), from, target));
    },
    invite: (email) => write(inviteWrites(email, need(familyId), user.uid)),
    removeMember: (uid) => write(removeMemberWrites(need(familyId), uid)),
    addCategory: (name) =>
      write(space === 'family' ? addCategoryWrites(need(familyId), newId(), name) : personalCategoryWrites(user.uid, newId(), name)),
    setCategoryArchived: (id, archived) =>
      write(space === 'family' ? archiveCategoryWrites(need(familyId), id, archived) : archivePersonalCategoryWrites(user.uid, id, archived)),
    createFamily: (name) => write(createFamilyWrites(newId(), name, user)),
    acceptInvite: (fid) => write(acceptInviteWrites(fid, user)),
    startPersonal: () => write(enablePersonalSpaceWrites(user.uid, familyCategories, mine.map((d) => d.data.categoryId as string))),
    leave,
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
