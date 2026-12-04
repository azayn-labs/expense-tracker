import {
  categoryDoc, entryDoc, expenseDoc, familyDoc, ruleDoc, inviteDoc, memberDoc, personalCategoryDoc, pocketDoc, privateExpenses, sharedExpenses,
  userDoc, type SpacePath,
} from '../data/paths';
import { addDays, todayLocal } from './dates';
import { repeatSchedule, type Rule, type RuleMode } from './recurring';
import type { Entry, Pocket } from './pockets';
import type { Category, Expense, ExpenseData, Visibility } from './types';

/** `merge` sets only the given fields and keeps the rest of the document (a set with merge). */
/** `remove` (update only): fields deleted from the document. */
export type Write = { op: 'set' | 'merge' | 'update' | 'delete'; path: string; data?: object; remove?: string[] };

export interface User {
  uid: string;
  name: string;
  email: string;
}

export interface ExpenseInput {
  amountCents: number;
  date: string;
  categoryId: string;
  note: string;
  paidBy: string;
  visibility: Visibility;
  /** The pocket it is paid from (same space), or null. */
  pocketId?: string | null;
}

export const DEFAULT_CATEGORIES = [
  { id: 'food', name: 'Food' },
  { id: 'groceries', name: 'Groceries' },
  { id: 'travel', name: 'Travel' },
  { id: 'shopping', name: 'Shopping' },
  { id: 'home', name: 'Home' },
  { id: 'bills', name: 'Bills' },
  { id: 'health', name: 'Health' },
  { id: 'other', name: 'Other' },
];

const memberData = (user: User) => ({ name: user.name, email: user.email, active: true });

export function addCategoryWrites(fid: string, id: string, name: string): Write[] {
  return [{ op: 'set', path: categoryDoc(fid, id), data: { name, archived: false } }];
}

export function archiveCategoryWrites(fid: string, id: string, archived: boolean): Write[] {
  return [{ op: 'update', path: categoryDoc(fid, id), data: { archived } }];
}

export function createFamilyWrites(fid: string, name: string, user: User): Write[] {
  return [
    { op: 'set', path: familyDoc(fid), data: { name, ownerUid: user.uid } },
    { op: 'set', path: memberDoc(fid, user.uid), data: memberData(user) },
    { op: 'merge', path: userDoc(user.uid), data: { familyId: fid } },
    ...DEFAULT_CATEGORIES.flatMap((c) => addCategoryWrites(fid, c.id, c.name)),
  ];
}

export function inviteWrites(email: string, fid: string, uid: string): Write[] {
  return [{ op: 'set', path: inviteDoc(email), data: { familyId: fid, invitedBy: uid } }];
}

export function acceptInviteWrites(fid: string, user: User): Write[] {
  return [
    { op: 'set', path: memberDoc(fid, user.uid), data: memberData(user) },
    { op: 'merge', path: userDoc(user.uid), data: { familyId: fid } },
    { op: 'delete', path: inviteDoc(user.email) },
  ];
}

export function personalCategoryWrites(uid: string, id: string, name: string): Write[] {
  return [{ op: 'set', path: personalCategoryDoc(uid, id), data: { name, archived: false } }];
}

export function archivePersonalCategoryWrites(uid: string, id: string, archived: boolean): Write[] {
  return [{ op: 'update', path: personalCategoryDoc(uid, id), data: { archived } }];
}

/**
 * Turns on the personal space: marks the user record and creates its own categories, the defaults plus any custom
 * family category the person's private expenses already use (same id, shown), so old expenses keep their names.
 */
export function enablePersonalSpaceWrites(uid: string, familyCategories: Category[], usedCategoryIds: string[]): Write[] {
  const defaults = new Set(DEFAULT_CATEGORIES.map((c) => c.id));
  const used = new Set(usedCategoryIds);
  const copied = familyCategories.filter((c) => used.has(c.id) && !defaults.has(c.id));
  return [
    { op: 'merge', path: userDoc(uid), data: { personalSpace: true } },
    ...DEFAULT_CATEGORIES.flatMap((c) => personalCategoryWrites(uid, c.id, c.name)),
    ...copied.flatMap((c) => personalCategoryWrites(uid, c.id, c.name)),
  ];
}

export function removeMemberWrites(fid: string, uid: string): Write[] {
  return [{ op: 'update', path: memberDoc(fid, uid), data: { active: false } }];
}

export function newExpense(input: ExpenseInput, uid: string, now: number): ExpenseData {
  return {
    amountCents: input.amountCents,
    date: input.date,
    categoryId: input.categoryId,
    note: input.note,
    paidBy: input.visibility === 'private' ? uid : input.paidBy,
    createdBy: uid,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...(input.pocketId ? { pocketId: input.pocketId } : {}),
  };
}

/** Writes the record at its new location and hard-deletes the old one, keeping the id. */
export function moveExpenseWrites(expense: Expense, to: Visibility, fid: string, uid: string, now: number): Write[] {
  // A booked expense ({rule}_{date}) gets an ordinary id where it lands: there it is no longer a booking.
  const place = (v: Visibility, id: string) => `${v === 'shared' ? sharedExpenses(fid) : privateExpenses(uid)}/${id}`;
  const data: ExpenseData = {
    amountCents: expense.amountCents,
    date: expense.date,
    categoryId: expense.categoryId,
    note: expense.note,
    paidBy: to === 'private' ? uid : expense.paidBy,
    createdBy: expense.createdBy,
    createdAt: expense.createdAt,
    updatedAt: now,
    deletedAt: expense.deletedAt,
    // A pocket belongs to its space: an expense moved to the other space is paid from no pocket there.
    pocketId: null,
  };
  return [
    { op: 'set', path: place(to, expense.id.replace(/_/g, '-')), data },
    { op: 'delete', path: place(expense.visibility, expense.id) },
  ];
}

/**
 * A move between spaces that keeps the category's name: the two spaces have separate category lists, so a category
 * the destination lacks is created there (same id, shown) in the same batch, before the expense.
 */
export function moveWithCategoryWrites(
  expense: Expense, to: Visibility, fid: string, uid: string, now: number, from: Category[], target: Category[],
): Write[] {
  const has = target.some((c) => c.id === expense.categoryId);
  const source = from.find((c) => c.id === expense.categoryId);
  const category: Write[] = has || !source ? [] : to === 'shared'
    ? addCategoryWrites(fid, source.id, source.name)
    : personalCategoryWrites(uid, source.id, source.name);
  return [...category, ...moveExpenseWrites(expense, to, fid, uid, now)];
}

export function newPocketWrites(
  s: SpacePath, id: string, p: Pick<Pocket, 'name' | 'kind' | 'monthlyLimitCents' | 'goalCents' | 'goalDate'>, uid: string, now: number,
): Write[] {
  const data: Record<string, unknown> = { name: p.name, kind: p.kind };
  if (p.monthlyLimitCents) data.monthlyLimitCents = p.monthlyLimitCents;
  if (p.goalCents) data.goalCents = p.goalCents;
  if (p.goalDate) data.goalDate = p.goalDate;
  return [{ op: 'set', path: pocketDoc(s, id), data: { ...data, archived: false, createdBy: uid, createdAt: now } }];
}

export function editPocketWrites(
  s: SpacePath, id: string, changes: PocketChanges,
): Write[] {
  // null clears a limit, goal or date: the field is removed (the rules accept no null values).
  const data = Object.fromEntries(Object.entries(changes).filter(([, v]) => v !== null && v !== undefined));
  const remove = Object.keys(changes).filter((k) => changes[k as keyof PocketChanges] === null);
  return [{ op: 'update', path: pocketDoc(s, id), data, ...(remove.length ? { remove } : {}) }];
}

export type PocketChanges = {
  name?: string; archived?: boolean;
  monthlyLimitCents?: number | null; goalCents?: number | null; goalDate?: string | null;
};

const entryData = (kind: Entry['kind'], pocketId: string, amountCents: number, date: string, note: string, uid: string, now: number) =>
  ({ kind, pocketId, amountCents, date, note, createdBy: uid, createdAt: now });

export function incomeWrites(s: SpacePath, id: string, pocketId: string, amountCents: number, date: string, note: string, uid: string, now: number): Write[] {
  return [{ op: 'set', path: entryDoc(s, id), data: entryData('income', pocketId, amountCents, date, note, uid, now) }];
}

interface End { s: SpacePath; pocketId: string; name: string }

/** A transfer's two entry ids derive from its transferId, so the rules can check both halves move together. */
export function transferIds(transferId: string) {
  return { out: `${transferId}_out`, in: `${transferId}_in`, transferId };
}

/**
 * Two halves with one transferId, in one batch. Across spaces the family half names only a person (who sent or
 * received it) and never the personal pocket; the personal half may name the family pocket.
 */
export function transferWrites(
  from: End, to: End, ids: { out: string; in: string; transferId: string },
  amountCents: number, date: string, note: string, uid: string, personName: string, now: number,
): Write[] {
  const cross = from.s.space !== to.s.space;
  const out: Record<string, unknown> = { ...entryData('transferOut', from.pocketId, amountCents, date, note, uid, now), transferId: ids.transferId };
  const inn: Record<string, unknown> = { ...entryData('transferIn', to.pocketId, amountCents, date, note, uid, now), transferId: ids.transferId };
  if (cross) {
    out.toName = from.s.space === 'family' ? personName : to.name;
    inn.fromName = to.s.space === 'family' ? personName : from.name;    // The note is personal: the family half never carries it.
    (from.s.space === 'family' ? out : inn).note = '';
  }
  return [
    { op: 'set', path: entryDoc(from.s, ids.out), data: out },
    { op: 'set', path: entryDoc(to.s, ids.in), data: inn },
  ];
}

/** Deletes a transfer: this half and its partner (which may live in the other space), together. */
export function deleteTransferWrites(half: Entry, s: SpacePath, partnerSpace: SpacePath, partnerId: string): Write[] {
  return [{ op: 'delete', path: entryDoc(s, half.id) }, { op: 'delete', path: entryDoc(partnerSpace, partnerId) }];
}

/** Deletes an entry from `current`; a transfer takes its partner along, from `other` when it crossed spaces. */
export function deleteEntryWrites(entry: Entry, current: SpacePath, other: SpacePath): Write[] {
  if (!entry.transferId) return [{ op: 'delete', path: entryDoc(current, entry.id) }];
  const ids = transferIds(entry.transferId);
  const partnerId = entry.id === ids.out ? ids.in : ids.out;
  // Only a cross-space half names the other side (see transferWrites).
  const cross = entry.fromName !== undefined || entry.toName !== undefined;
  return deleteTransferWrites(entry, current, cross ? other : current, partnerId);
}

export function correctionWrites(s: SpacePath, id: string, pocketId: string, current: number, real: number, uid: string, now: number): Write[] {
  const difference = real - current;
  if (difference === 0) return [];
  return [{ op: 'set', path: entryDoc(s, id), data: entryData('correction', pocketId, difference, todayLocal(new Date(now)), 'Balance corrected', uid, now) }];
}


// Recurring rules (phase 4). A booked item's id is `${ruleId}_${date}`; the cursor `bookedThrough` moves in the same
// batch, and the rules accept a booking only for a date after the cursor, so a date is booked at most once.
export type RuleInput = Omit<Rule, 'id' | 'bookedThrough' | 'active' | 'createdBy' | 'createdAt'> & { bookedThrough?: string };
export type RuleChanges = {
  amountCents?: number; note?: string; active?: boolean;
  categoryId?: string | null; pocketId?: string | null; toPocketId?: string | null; endDate?: string | null;
};

const defined = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

export function newRuleWrites(s: SpacePath, id: string, r: RuleInput, uid: string, now: number, today: string): Write[] {
  const first = r.startDate > today ? r.startDate : today;
  const bookedThrough = r.bookedThrough ?? addDays(first, -1);
  return [{ op: 'set', path: ruleDoc(s, id), data: defined({ ...r, bookedThrough, active: true, createdBy: uid, createdAt: now }) }];
}

export function editRuleWrites(s: SpacePath, id: string, changes: RuleChanges): Write[] {
  const data = Object.fromEntries(Object.entries(changes).filter(([, v]) => v !== null && v !== undefined));
  const remove = Object.keys(changes).filter((k) => changes[k as keyof RuleChanges] === null);
  return [{ op: 'update', path: ruleDoc(s, id), data, ...(remove.length ? { remove } : {}) }];
}

export function deleteRuleWrites(s: SpacePath, id: string): Write[] {
  return [{ op: 'delete', path: ruleDoc(s, id) }];
}

const cursor = (rule: Rule, s: SpacePath, date: string): Write => ({ op: 'update', path: ruleDoc(s, rule.id), data: { bookedThrough: date } });

/**
 * Books one due date of a rule that lives in `s`; `other` is the other space (a transfer's far end may be there).
 * The item is the rule creator's, whoever's phone books it.
 */
export function bookingWrites(
  rule: Rule, s: SpacePath, other: SpacePath, date: string, amountCents: number,
  names: { from: string; to: string; person: string }, now: number,
): Write[] {
  const id = `${rule.id}_${date}`;
  let items: Write[];
  if (rule.kind === 'expense') {
    const data = newExpense({
      amountCents, date, categoryId: rule.categoryId ?? 'other', note: rule.note, paidBy: rule.paidBy ?? rule.createdBy,
      visibility: s.space === 'family' ? 'shared' : 'private', pocketId: rule.pocketId ?? null,
    }, rule.createdBy, now);
    items = [{ op: 'set', path: expenseDoc(s, id), data }];
  } else if (rule.kind === 'income') {
    items = incomeWrites(s, id, rule.pocketId!, amountCents, date, rule.note, rule.createdBy, now);
  } else {
    const to = rule.toSpace && rule.toSpace !== s.space ? other : s;
    items = transferWrites(
      { s, pocketId: rule.pocketId!, name: names.from }, { s: to, pocketId: rule.toPocketId!, name: names.to },
      transferIds(id), amountCents, date, rule.note, rule.createdBy, names.person, now,
    );
  }
  return [...items, cursor(rule, s, date)];
}

/** Resumes a paused rule from today: the dates it was paused for are not booked. */
export function resumeRuleWrites(s: SpacePath, rule: Rule, today: string): Write[] {
  const yesterday = addDays(today, -1);
  return [{ op: 'update', path: ruleDoc(s, rule.id), data: rule.bookedThrough < yesterday ? { active: true, bookedThrough: yesterday } : { active: true } }];
}

export function skipWrites(rule: Rule, s: SpacePath, date: string): Write[] {
  return [cursor(rule, s, date)];
}

/** A rule made from an expense with Repeat: its date sets the schedule; nothing up to today is booked again. */
export function ruleFromExpense(e: ExpenseInput, every: 'month' | 'week' | 'year', mode: RuleMode, today: string, expenseId: string): RuleInput & { bookedThrough: string } {
  if (e.amountCents <= 0) throw new Error('A refund cannot repeat');
  return {
    kind: 'expense', mode, amountCents: e.amountCents, note: e.note, schedule: repeatSchedule(every, e.date),
    startDate: e.date, categoryId: e.categoryId, ...(e.pocketId ? { pocketId: e.pocketId } : {}),
    ...(e.visibility === 'shared' ? { paidBy: e.paidBy } : {}), fromExpense: expenseId,
    bookedThrough: e.date > today ? e.date : today,
  };
}
