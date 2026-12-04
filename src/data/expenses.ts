import { moveExpenseWrites, newExpense, type ExpenseInput, type Write } from '../domain/documents';
import type { Expense, Visibility } from '../domain/types';
import { privateExpenses, sharedExpenses } from './paths';

interface Deps {
  uid: string;
  /** null without a family: only the personal space can be written. */
  familyId: string | null;
  /** Fire and forget: a Firestore write resolves only once the server has it. */
  commit: (writes: Write[]) => void;
  newId: () => string;
  now: () => number;
}

export function expenseActions({ uid, familyId, commit, newId, now }: Deps) {
  const collectionOf = (v: Visibility) => {
    if (v === 'private') return privateExpenses(uid);
    if (!familyId) throw new Error('Not in a family');
    return sharedExpenses(familyId);
  };
  const pathOf = (e: Expense) => `${collectionOf(e.visibility)}/${e.id}`;
  const mark = (e: Expense, deletedAt: number | null) =>
    commit([{ op: 'update', path: pathOf(e), data: { deletedAt, updatedAt: now() } }]);

  return {
    /** Returns the new expense's id. */
    add(input: ExpenseInput): string {
      const id = newId();
      commit([{ op: 'set', path: `${collectionOf(input.visibility)}/${id}`, data: newExpense(input, uid, now()) }]);
      return id;
    },
    edit(expense: Expense, input: ExpenseInput): void {
      const { visibility, ...fields } = input;
      if (visibility !== expense.visibility) {
        commit(moveExpenseWrites({ ...expense, ...fields }, visibility, familyId ?? '', uid, now()));
        return;
      }
      const paidBy = visibility === 'private' ? uid : fields.paidBy;
      commit([{ op: 'update', path: pathOf(expense), data: { ...fields, paidBy, updatedAt: now() } }]);
    },
    remove(expense: Expense): void {
      mark(expense, now());
    },
    restore(expense: Expense): void {
      mark(expense, null);
    },
  };
}
