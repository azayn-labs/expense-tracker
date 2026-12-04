import {
  categoryDoc, entryDoc, familyDoc, inviteDoc, memberDoc, personalCategoryDoc, pocketDoc, privateExpenses, sharedExpenses,
  userDoc, type SpacePath,
} from '../data/paths';
import { todayLocal } from './dates';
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
  const place = (v: Visibility) => `${v === 'shared' ? sharedExpenses(fid) : privateExpenses(uid)}/${expense.id}`;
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
    { op: 'set', path: place(to), data },
    { op: 'delete', path: place(expense.visibility) },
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

