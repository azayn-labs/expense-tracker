import {
  categoryDoc, familyDoc, inviteDoc, memberDoc, personalCategoryDoc, privateExpenses, sharedExpenses, userDoc,
} from '../data/paths';
import type { Category, Expense, ExpenseData, Visibility } from './types';

/** `merge` sets only the given fields and keeps the rest of the document (a set with merge). */
export type Write = { op: 'set' | 'merge' | 'update' | 'delete'; path: string; data?: object };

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
