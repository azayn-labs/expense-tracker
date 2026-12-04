import { formatCents } from '../domain/money';
import { transferIds } from '../domain/documents';
import type { Entry, Pocket } from '../domain/pockets';

export function frequencyLine(f: { count: number; everyDays: number | null; averageCents: number | null; everyDays90: number | null }): string {
  const parts = [f.count === 0 ? 'No expenses this month' : `${f.count} expense${f.count === 1 ? '' : 's'} this month`];
  if (f.everyDays !== null) parts.push(`about every ${f.everyDays} day${f.everyDays === 1 ? '' : 's'}`);
  if (f.averageCents !== null) parts.push(`average ${formatCents(f.averageCents)}`);
  if (f.everyDays90 !== null) parts.push(`every ${f.everyDays90} day${f.everyDays90 === 1 ? '' : 's'} over 90 days`);
  return parts.join(' · ');
}

/** What an entry in a pocket's list says: for a transfer, the other side. */
export function entryLabel(entry: Entry, entries: Entry[], pockets: Pocket[]): string {
  if (entry.kind === 'income') return 'Money added';
  if (entry.kind === 'correction') return 'Balance corrected';
  const outgoing = entry.kind === 'transferOut';
  const named = outgoing ? entry.toName : entry.fromName;
  if (named) return `${outgoing ? 'To' : 'From'} ${named}`;
  if (entry.transferId) {
    const ids = transferIds(entry.transferId);
    const partner = entries.find((e) => e.id === (outgoing ? ids.in : ids.out));
    const other = partner && pockets.find((p) => p.id === partner.pocketId);
    if (other) return `${outgoing ? 'To' : 'From'} ${other.name}`;
  }
  return outgoing ? 'Transfer out' : 'Transfer in';
}
