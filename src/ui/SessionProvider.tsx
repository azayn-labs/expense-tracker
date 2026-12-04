import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { hasPendingWrites, signInWithGoogle, watchUser, wipe } from '../data/auth';
import { expenseActions } from '../data/expenses';
import {
  entries as entriesPath, pockets as pocketsPath, recurring as recurringPath, type SpacePath,
  categories as categoriesPath, familyDoc, memberDoc, members as membersPath, personalCategories, privateExpenses, sharedExpenses,
  userDoc,
} from '../data/paths';
import { readyToEnablePersonal, sessionStatus, type FamilyState, type Load, type Snap } from '../data/session';
import { signOut } from '../data/signOut';
import { commit, newId, watchCollection, watchDoc, type Doc } from '../data/store';
import {
  acceptInviteWrites, addCategoryWrites, archiveCategoryWrites, archivePersonalCategoryWrites, createFamilyWrites,
  correctionWrites, deleteEntryWrites, editPocketWrites, enablePersonalSpaceWrites, incomeWrites, inviteWrites,
  moveWithCategoryWrites, newPocketWrites, type PocketChanges, personalCategoryWrites, removeMemberWrites, transferIds, transferWrites,
  type ExpenseInput, type User, type Write,
  bookingWrites, deleteRuleWrites, editRuleWrites, newRuleWrites, ruleFromExpense, skipWrites, type RuleChanges, type RuleInput,
} from '../domain/documents';
import { planBookings, type DueItem } from '../domain/booking';
import { todayLocal } from '../domain/dates';
import type { Rule, RuleMode } from '../domain/recurring';
import { visibilityOf, type Category, type Expense, type Family, type Member, type Space, type Visibility } from '../domain/types';
import { balance, type Entry, type Pocket } from '../domain/pockets';
import { errorToShow } from './errors';
import { useConfirm } from './useConfirm';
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
  /** The current space's pockets (archived included) and entries. */
  pockets: Pocket[];
  entries: Entry[];
  /** The other space's open pockets, as transfer targets (empty when that space cannot be used). */
  otherSpacePockets: Pocket[];
  createPocket: (p: Pick<Pocket, 'name' | 'kind' | 'monthlyLimitCents' | 'goalCents' | 'goalDate'>) => void;
  editPocket: (id: string, changes: PocketChanges) => void;
  addIncome: (pocketId: string, amountCents: number, date: string, note: string) => void;
  /** `from` is always in the current space; `to` may be in either. */
  transfer: (fromPocketId: string, to: { space: Space; pocketId: string }, amountCents: number, date: string, note: string) => void;
  deleteEntry: (entry: Entry) => void;
  correctBalance: (pocketId: string, realCents: number) => void;
  /** The current space's recurring rules; variable dates waiting for this person; family rules whose creator left. */
  rules: Rule[];
  due: DueItem[];
  stoppedRules: Rule[];
  /** How many recurring items this phone just booked (for a one-time notice). */
  bookedNotice: number | null;
  dismissBookedNotice: () => void;
  createRule: (r: RuleInput) => void;
  editRule: (id: string, changes: RuleChanges) => void;
  deleteRule: (id: string) => void;
  confirmDue: (item: DueItem, amountCents: number) => void;
  skipDue: (item: DueItem) => void;
  /** Saves a new expense and a rule repeating it (Repeat in the expense form). */
  addRepeating: (input: ExpenseInput, every: 'month' | 'week' | 'year', mode: RuleMode) => void;
  /** Makes an existing expense repeat from its date. */
  repeatExpense: (e: Expense, every: 'month' | 'week' | 'year', mode: RuleMode) => void;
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
  const { confirm, sheet } = useConfirm();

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
        confirm: () => confirm({
          title: 'Changes not synced yet', message: 'Signing out now loses them.',
          action: 'Sign out anyway', icon: 'log-out-outline', destructive: true, cancel: 'Stay signed in',
        }),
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
    return <>{sheet}<Connecting error={error} onSignOut={user ? leave : undefined} /></>;
  }
  if (state.status === 'welcome') {
    return (
      <>{sheet}<Onboarding
        user={user}
        error={error}
        onStartPersonal={() => { setError(null); actions.write(enablePersonalSpaceWrites(user.uid, [], [])); }}
        onCreate={(name) => { setError(null); actions.write(createFamilyWrites(newId(), name, user)); }}
        onAccept={(writes) => { setError(null); actions.write(writes); }}
        onSignOut={leave}
      /></>
    );
  }
  if (state.status !== 'ready') return null;
  const familyReady = state.family.state === 'ready' ? state.family.familyId : null;
  return (
    <SpaceProvider hasFamily={familyReady !== null}>
      {sheet}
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
  // Pockets of both spaces (the other one as transfer targets); entries only for the space on screen.
  const familyPath: SpacePath = { space: 'family', fid: familyId, uid: user.uid };
  const personalPath: SpacePath = { space: 'personal', fid: familyId, uid: user.uid };
  const familyPocketDocs = useDocs(familyId ? pocketsPath(familyPath) : null, fail);
  const personalPocketDocs = useDocs(personal ? pocketsPath(personalPath) : null, fail);
  const currentPath = space === 'family' ? familyPath : personalPath;
  const spaceUsable = space === 'family' ? familyId !== null : personal;
  const entryDocs = useDocs(spaceUsable ? entriesPath(currentPath) : null, fail);
  const { docs: ruleDocs, load: ruleLoad } = useDocsLoad(spaceUsable ? recurringPath(currentPath) : null, fail);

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

  const toPocket = (d: Doc) => ({ ...d.data, id: d.id }) as Pocket;
  const familyPockets = familyPocketDocs.map(toPocket);
  const personalPockets = personalPocketDocs.map(toPocket);
  const currentEntries = entryDocs.map((d) => ({ ...d.data, id: d.id, pending: d.pending }) as Entry);
  const otherPath = space === 'family' ? personalPath : familyPath;
  const myName = memberDocs.find((d) => d.id === user.uid)?.data?.name ?? user.name;

  // Recurring: this phone books the fixed items that are due, once the rules came from the server (a cached cursor
  // could be stale; the rules would refuse it anyway). Booked keys are remembered so a re-render does not repeat a
  // write before the snapshot catches up.
  const rules = ruleDocs.map((d) => ({ ...d.data, id: d.id }) as Rule);
  const activeMembers = memberDocs.filter((d) => d.data.active === true).map((d) => d.id);
  const today = todayLocal(new Date());
  const plan = planBookings(rules, today, user.uid, space, activeMembers);
  const allPockets = { family: familyPockets, personal: personalPockets };
  const pocketName = (sp: Space, id?: string) => allPockets[sp].find((p) => p.id === id)?.name ?? '';
  const namesFor = (rule: Rule) => ({ from: pocketName(space, rule.pocketId), to: pocketName(rule.toSpace ?? space, rule.toPocketId), person: myName });
  const book = (rule: Rule, date: string, cents: number) =>
    write(bookingWrites(rule, currentPath, otherPath, date, cents, namesFor(rule), Date.now()));
  const booked = useRef(new Set<string>());
  const [bookedNotice, setBookedNotice] = useState<number | null>(null);
  useEffect(() => {
    if (!ruleLoad.loaded || ruleLoad.fromCache) return;
    const fresh = plan.book.filter((b) => !booked.current.has(`${space}/${b.rule.id}_${b.date}`));
    if (fresh.length === 0) return;
    for (const b of fresh) {
      booked.current.add(`${space}/${b.rule.id}_${b.date}`);
      book(b.rule, b.date, b.rule.amountCents);
    }
    setBookedNotice((n) => (n ?? 0) + fresh.length);
  });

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
    pockets: space === 'family' ? familyPockets : personalPockets,
    entries: currentEntries,
    otherSpacePockets: (space === 'family' ? personalPockets : (familyId ? familyPockets : [])).filter((p) => !p.archived),
    createPocket: (p) => write(newPocketWrites(currentPath, newId(), p, user.uid, Date.now())),
    editPocket: (id, changes) => write(editPocketWrites(currentPath, id, changes)),
    addIncome: (pocketId, cents, date, note) => write(incomeWrites(currentPath, newId(), pocketId, cents, date, note, user.uid, Date.now())),
    transfer: (fromPocketId, to, cents, date, note) => {
      const pools = { family: familyPockets, personal: personalPockets };
      const from = pools[space].find((p) => p.id === fromPocketId);
      const target = pools[to.space].find((p) => p.id === to.pocketId);
      if (!from || !target) return;
      write(transferWrites(
        { s: currentPath, pocketId: from.id, name: from.name },
        { s: to.space === space ? currentPath : otherPath, pocketId: target.id, name: target.name },
        transferIds(newId()), cents, date, note, user.uid, myName, Date.now(),
      ));
    },
    deleteEntry: (entry) => write(deleteEntryWrites(entry, currentPath, otherPath)),
    correctBalance: (pocketId, realCents) =>
      write(correctionWrites(currentPath, newId(), pocketId, balance(pocketId, currentEntries, current), realCents, user.uid, Date.now())),
    rules,
    due: plan.due,
    stoppedRules: plan.stopped,
    bookedNotice,
    dismissBookedNotice: () => setBookedNotice(null),
    createRule: (r) => write(newRuleWrites(currentPath, newId(), r, user.uid, Date.now(), today)),
    editRule: (id, changes) => write(editRuleWrites(currentPath, id, changes)),
    deleteRule: (id) => write(deleteRuleWrites(currentPath, id)),
    confirmDue: (item, cents) => book(item.rule, item.date, cents),
    skipDue: (item) => write(skipWrites(item.rule, currentPath, item.date)),
    addRepeating: (input, every, mode) => {
      expense.add(input);
      write(newRuleWrites(currentPath, newId(), ruleFromExpense(input, every, mode, today), user.uid, Date.now(), today));
    },
    repeatExpense: (e, every, mode) =>
      write(newRuleWrites(currentPath, newId(), ruleFromExpense({ ...e, pocketId: e.pocketId ?? null }, every, mode, today), user.uid, Date.now(), today)),
  };
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
