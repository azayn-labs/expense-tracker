import type { Category, Expense, Member } from './types';

/** Stops spreadsheets from running user text as a formula, then quotes if needed. */
function cell(text: string): string {
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[;"\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function amount(cents: number): string {
  const abs = Math.abs(cents);
  return `${cents < 0 ? '-' : ''}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, '0')}`;
}

export function toCsv(expenses: Expense[], categories: Category[], members: Member[]): string {
  const category = new Map(categories.map((c) => [c.id, c.name]));
  const member = new Map(members.map((m) => [m.uid, m.name]));
  const lines = expenses
    .filter((x) => x.deletedAt === null)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
    .map((x) =>
      [
        x.date,
        amount(x.amountCents),
        'EUR',
        cell(category.get(x.categoryId) ?? x.categoryId),
        cell(x.note),
        cell(member.get(x.paidBy) ?? x.paidBy),
        x.visibility,
      ].join(';'),
    );
  return `﻿${['date;amount;currency;category;note;paid_by;visibility', ...lines].join('\r\n')}\r\n`;
}
