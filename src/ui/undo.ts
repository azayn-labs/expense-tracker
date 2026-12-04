import { useEffect, useState } from 'react';
import type { Expense } from '../domain/types';

/** How long the list offers to undo a delete, like Android's own snackbars. */
export const UNDO_MS = 8000;

// The expense most recently deleted in this run and when; the edit screen sets it, the list offers the undo.
const last: { id: string | null; at: number } = { id: null, at: 0 };

export function offerUndo(id: string): void {
  last.id = id;
  last.at = Date.now();
}

/** The deleted expense still on offer for undo, if any; the offer ends after UNDO_MS or when dismissed. */
export function useUndoOffer(expenses: Expense[]): { expense: Expense | undefined; dismiss: () => void } {
  const [, redraw] = useState(0);
  const remaining = last.id ? UNDO_MS - (Date.now() - last.at) : 0;
  useEffect(() => {
    if (remaining <= 0) return;
    const timer = setTimeout(() => { last.id = null; redraw((n) => n + 1); }, remaining);
    return () => clearTimeout(timer);
  }, [remaining > 0, last.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const expense = remaining > 0 ? expenses.find((e) => e.id === last.id && e.deletedAt !== null) : undefined;
  return { expense, dismiss: () => { last.id = null; redraw((n) => n + 1); } };
}
