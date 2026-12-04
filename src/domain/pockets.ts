// Pocket maths (spec approach A): nothing stores a balance; it is always computed from the records.
import { monthKey } from './dates';
import type { Expense } from './types';

export type PocketKind = 'spending' | 'savings';

export interface Pocket {
  id: string;
  name: string;
  kind: PocketKind;
  monthlyLimitCents?: number;
  goalCents?: number;
  goalDate?: string;
  archived: boolean;
  createdBy: string;
  createdAt: number;
}

export type EntryKind = 'income' | 'transferOut' | 'transferIn' | 'correction';

export interface Entry {
  id: string;
  kind: EntryKind;
  pocketId: string;
  amountCents: number;
  date: string;
  note: string;
  createdBy: string;
  createdAt: number;
  transferId?: string;
  /** Cross-space transfers: the other side, as a name only (a person in the family space, a pocket in yours). */
  fromName?: string;
  toName?: string;
  pending: boolean;
}

const SIGN: Record<EntryKind, 1 | -1> = { income: 1, transferIn: 1, correction: 1, transferOut: -1 };
const spentFrom = (pocketId: string, expenses: Expense[]) => expenses.filter((e) => e.pocketId === pocketId && e.deletedAt === null);

/** Income + transfers in + corrections − transfers out − expenses paid from the pocket (refunds add back). */
export function balance(pocketId: string, entries: Entry[], expenses: Expense[]): number {
  const moved = entries.filter((e) => e.pocketId === pocketId).reduce((sum, e) => sum + SIGN[e.kind] * e.amountCents, 0);
  return moved - spentFrom(pocketId, expenses).reduce((sum, e) => sum + e.amountCents, 0);
}

/** This calendar month's spending from the pocket: what its monthly limit is measured against. */
export function monthSpent(pocketId: string, expenses: Expense[], month: string): number {
  return spentFrom(pocketId, expenses).filter((e) => monthKey(e.date) === month).reduce((sum, e) => sum + e.amountCents, 0);
}

const day = (date: string) => Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))) / 86400000;

function everyDays(dates: string[]): number | null {
  if (dates.length < 2) return null;
  const days = dates.map(day).sort((a, b) => a - b);
  return Math.round((days[days.length - 1] - days[0]) / (days.length - 1));
}

/** How often money is spent from the pocket: this month (count, average gap, average amount) and over 90 days. */
export function frequency(pocketId: string, expenses: Expense[], today: string) {
  const mine = spentFrom(pocketId, expenses);
  const month = mine.filter((e) => monthKey(e.date) === monthKey(today));
  const from = day(today) - 89;
  const recent = mine.filter((e) => day(e.date) >= from && day(e.date) <= day(today));
  return {
    count: month.length,
    everyDays: everyDays(month.map((e) => e.date)),
    averageCents: month.length ? Math.round(month.reduce((s, e) => s + e.amountCents, 0) / month.length) : null,
    everyDays90: everyDays(recent.map((e) => e.date)),
  };
}

/** The correction that brings the computed balance to the real one. */
export function correctionFor(current: number, real: number): number {
  return real - current;
}

export type GoalPlan =
  | { state: 'saving'; months: number; perMonthCents: number }
  | { state: 'overdue'; missingCents: number }
  | { state: 'reached' };

/** What a savings goal with a date still needs each month; the current month and the goal's month both count. */
export function goalPlan(goalCents: number, balanceCents: number, goalDate: string | undefined, today: string): GoalPlan | null {
  if (balanceCents >= goalCents) return { state: 'reached' };
  if (!goalDate) return null;
  const missing = goalCents - balanceCents;
  if (goalDate < today) return { state: 'overdue', missingCents: missing };
  const months = (Number(goalDate.slice(0, 4)) - Number(today.slice(0, 4))) * 12 + Number(goalDate.slice(5, 7)) - Number(today.slice(5, 7)) + 1;
  return { state: 'saving', months, perMonthCents: Math.ceil(missing / months) };
}

export type Activity = { type: 'expense'; item: Expense } | { type: 'entry'; item: Entry };

/** Everything that moved money in or out of the pocket, newest first. */
export function activity(pocketId: string, entries: Entry[], expenses: Expense[]): Activity[] {
  const all: Activity[] = [
    ...spentFrom(pocketId, expenses).map((item) => ({ type: 'expense' as const, item })),
    ...entries.filter((e) => e.pocketId === pocketId).map((item) => ({ type: 'entry' as const, item })),
  ];
  return all.sort((a, b) => b.item.date.localeCompare(a.item.date) || b.item.createdAt - a.item.createdAt);
}

/** Its creator manages a pocket; once the creator has left the family, the family owner does (as the rules allow). */
export function canManage(pocket: Pocket, uid: string, ownerUid: string | undefined, members: { uid: string; active: boolean }[]): boolean {
  if (pocket.createdBy === uid) return true;
  return uid === ownerUid && members.some((m) => m.uid === pocket.createdBy && !m.active);
}
