// Recurring payments (phase 4). A rule books one item per due date; `bookedThrough` is the last date already booked
// or skipped, so a date is never booked twice (the rules enforce it too).
import { addDays } from './dates';
import type { Space } from './types';

export type Schedule = { every: 'month'; day: number } | { every: 'week'; weekday: number } | { every: 'year'; monthDay: string };
export type RuleKind = 'expense' | 'income' | 'transfer';
export type RuleMode = 'fixed' | 'variable';

export interface Rule {
  id: string;
  kind: RuleKind;
  mode: RuleMode;
  amountCents: number;
  note: string;
  schedule: Schedule;
  startDate: string;
  endDate?: string;
  bookedThrough: string;
  active: boolean;
  createdBy: string;
  createdAt: number;
  categoryId?: string;
  pocketId?: string;
  toPocketId?: string;
  toSpace?: Space;
  /** Family expense rules: who is recorded as paying (default: the creator). */
  paidBy?: string;
  /** Made with Repeat from this expense, so that expense does not offer Repeat again. */
  fromExpense?: string;  /** Local only: the rule's latest change has not reached the server yet. */
  pending?: boolean;
}

const parts = (date: string) => date.split('-').map(Number) as [number, number, number];
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();
/** 1 = Monday … 7 = Sunday. */
const isoWeekday = (date: string) => { const [y, m, d] = parts(date); return ((new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7) + 1; };

function falls(schedule: Schedule, date: string): boolean {
  const [y, m, d] = parts(date);
  if (schedule.every === 'week') return isoWeekday(date) === schedule.weekday;
  if (schedule.every === 'month') return d === Math.min(schedule.day, daysIn(y, m));
  const [sm, sd] = schedule.monthDay.split('-').map(Number);
  return m === sm && d === Math.min(sd, daysIn(y, m));
}

/** Every date in [from, to] on which the schedule falls, ascending. */
export function occurrences(schedule: Schedule, from: string, to: string): string[] {
  const dates: string[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) if (falls(schedule, date)) dates.push(date);
  return dates;
}

/** The dates still to book: after the cursor (and not before the start), up to today and the end date. */
export function dueDates(rule: Rule, today: string): string[] {
  if (!rule.active) return [];
  const after = addDays(rule.bookedThrough, 1);
  const from = after > rule.startDate ? after : rule.startDate;
  const to = rule.endDate && rule.endDate < today ? rule.endDate : today;
  return occurrences(rule.schedule, from, to);
}

const ordinal = (n: number) => {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
  return `${n}${suffix}`;
};
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function scheduleText(schedule: Schedule): string {
  if (schedule.every === 'month') return `Monthly on the ${ordinal(schedule.day)}`;
  if (schedule.every === 'week') return `Weekly on ${WEEKDAYS[schedule.weekday - 1]}`;
  const [m, d] = schedule.monthDay.split('-').map(Number);
  return `Yearly on ${d} ${MONTHS[m - 1]}`;
}

export const weekdayName = (weekday: number) => WEEKDAYS[weekday - 1];
export { isoWeekday };

/** The schedule a Repeat chip means for an expense on `date`: its day of the month, its weekday or its day of the year. */
export function repeatSchedule(every: 'month' | 'week' | 'year', date: string): Schedule {
  if (every === 'month') return { every, day: Number(date.slice(8, 10)) };
  if (every === 'week') return { every, weekday: isoWeekday(date) };
  return { every, monthDay: date.slice(5, 10) };
}
