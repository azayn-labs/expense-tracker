export type Visibility = 'shared' | 'private';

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
