export type Visibility = 'shared' | 'private';

/** What the person sees: the family space is stored as `shared`, the personal space as `private`. */
export type Space = 'family' | 'personal';
export const spaceOf = (v: Visibility): Space => (v === 'shared' ? 'family' : 'personal');
export const visibilityOf = (s: Space): Visibility => (s === 'family' ? 'shared' : 'private');

export interface ExpenseData {
  amountCents: number;
  date: string;
  categoryId: string;
  note: string;
  paidBy: string;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
  /** The pocket it was paid from, in the same space; absent or null for none. */
  pocketId?: string | null;
}

/** `visibility` comes from where the record is stored; it is not a stored field. */
export interface Expense extends ExpenseData {
  id: string;
  visibility: Visibility;
  pending: boolean;
}

export interface Category {
  id: string;
  name: string;
  archived: boolean;
}

export interface Member {
  uid: string;
  name: string;
  email: string;
  active: boolean;
}

export interface Family {
  id: string;
  name: string;
  ownerUid: string;
}
