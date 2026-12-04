// What this phone books now, and what waits for the user (phase 4: phones book; the server takes over in phase 5).
import { dueDates, type Rule } from './recurring';
import type { Space } from './types';

export interface DueItem { rule: Rule; date: string }

export function planBookings(rules: Rule[], today: string, uid: string, space: Space, activeMembers: string[]) {
  const book: DueItem[] = [];
  const due: DueItem[] = [];
  const stopped: Rule[] = [];
  for (const rule of rules) {
    if (space === 'family' && !activeMembers.includes(rule.createdBy)) { stopped.push(rule); continue; }
    const dates = dueDates(rule, today);
    if (dates.length === 0) continue;
    if (rule.mode === 'variable') {
      // Confirmed or skipped one at a time, oldest first, by the rule's creator only.
      if (rule.createdBy === uid) due.push({ rule, date: dates[0] });
      continue;
    }
    // Not while the rule itself is still waiting to sync: the server checks the booking against its copy of the rule,
    // which does not exist yet (seen on the emulator, 2026-12-04: a rule made today, booked at once, was refused).
    if (rule.pending) continue;
    // A rule reaching into a personal space can only be booked from its creator's phone.
    const othersMay = space === 'family' && (rule.toSpace ?? 'family') === 'family';
    if (rule.createdBy === uid || othersMay) for (const date of dates) book.push({ rule, date });
  }
  const byDate = (a: DueItem, b: DueItem) => a.date.localeCompare(b.date);
  return { book: book.sort(byDate), due: due.sort(byDate), stopped };
}
