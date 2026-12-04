import { monthKey, previousMonth } from './dates';
import type { Expense } from './types';

export interface Line {
  id: string;
  totalCents: number;
  previousCents: number;
}

export interface MonthlyReport {
  sharedCents: number;
  previousSharedCents: number;
  byCategory: Line[];
  byPayer: Line[];
  privateCents: number;
  previousPrivateCents: number;
}

export function monthlyReport(expenses: Expense[], month: string, uid: string): MonthlyReport {
  const before = previousMonth(month);
  const categories = new Map<string, Line>();
  const payers = new Map<string, Line>();
  const report = { sharedCents: 0, previousSharedCents: 0, privateCents: 0, previousPrivateCents: 0 };

  const add = (lines: Map<string, Line>, id: string, cents: number, current: boolean) => {
    const line = lines.get(id) ?? { id, totalCents: 0, previousCents: 0 };
    if (current) line.totalCents += cents;
    else line.previousCents += cents;
    lines.set(id, line);
  };

  for (const x of expenses) {
    const m = monthKey(x.date);
    if (x.deletedAt !== null || (m !== month && m !== before)) continue;
    const current = m === month;
    if (x.visibility === 'private') {
      if (x.createdBy !== uid) continue;
      report[current ? 'privateCents' : 'previousPrivateCents'] += x.amountCents;
    } else {
      report[current ? 'sharedCents' : 'previousSharedCents'] += x.amountCents;
      add(categories, x.categoryId, x.amountCents, current);
      add(payers, x.paidBy, x.amountCents, current);
    }
  }

  const sorted = (lines: Map<string, Line>) => [...lines.values()].sort((a, b) => b.totalCents - a.totalCents);
  return { ...report, byCategory: sorted(categories), byPayer: sorted(payers) };
}

export interface SpaceReport {
  totalCents: number;
  previousCents: number;
  byCategory: Line[];
  /** Family only; empty for the personal space, where every expense is the person's own. */
  byPayer: Line[];
}

/** One space's month: the family's shared spending, or the person's own personal spending. Never both. */
export function spaceReport(expenses: Expense[], month: string, space: 'family' | 'personal', uid: string): SpaceReport {
  const inSpace = expenses.filter((x) => (space === 'family' ? x.visibility === 'shared' : x.visibility === 'private' && x.createdBy === uid));
  // monthlyReport already sorts and splits by category and payer for shared expenses; feed it the space as shared.
  const r = monthlyReport(inSpace.map((x) => ({ ...x, visibility: 'shared' as const })), month, uid);
  return {
    totalCents: r.sharedCents,
    previousCents: r.previousSharedCents,
    byCategory: r.byCategory,
    byPayer: space === 'family' ? r.byPayer : [],
  };
}
