import { toCsv } from '../csv';
import type { Category, Expense, Member } from '../types';

const categories: Category[] = [{ id: 'food', name: 'Food', archived: true }];
const members: Member[] = [{ uid: 'me', name: 'Sam', email: 's@x.test', active: false }];
const e = (over: Partial<Expense>): Expense => ({
  id: '1', visibility: 'shared', pending: false, amountCents: -1250, date: '2027-02-10',
  categoryId: 'food', note: 'lunch', paidBy: 'me', createdBy: 'me', createdAt: 1, updatedAt: 1, deletedAt: null, ...over,
});
const rows = (list: Expense[]) => toCsv(list, categories, members).split('\r\n');
const HEADER = '﻿date;amount;currency;category;note;paid_by;visibility';

test('starts with BOM and header', () => {
  expect(toCsv([], categories, members)).toBe(`${HEADER}\r\n`);
});

test('writes comma decimals and keeps archived category and removed member names', () => {
  expect(rows([e({})])[1]).toBe('2027-02-10;-12,50;EUR;Food;lunch;Sam;shared');
});

test('quotes delimiters, quotes and newlines', () => {
  expect(toCsv([e({ note: 'a;b "c"' })], categories, members)).toContain(';"a;b ""c""";');
  expect(toCsv([e({ note: 'x\ny' })], categories, members)).toContain(';"x\ny";');
});

test.each(['=1+1', '+1', '-1', '@a'])('neutralises formula text %s', (note) => {
  expect(rows([e({ note })])[1].split(';')[4]).toBe(`'${note}`);
});

test('excludes deleted and sorts by date ascending', () => {
  const out = rows([e({ date: '2027-03-01' }), e({ date: '2027-01-01' }), e({ date: '2027-02-01', deletedAt: 9 })]);
  expect(out.slice(1, -1).map((r) => r.slice(0, 10))).toEqual(['2027-01-01', '2027-03-01']);
});

test('prints unknown ids as they are', () => {
  expect(rows([e({ categoryId: 'zz', paidBy: 'u9' })])[1]).toContain(';zz;lunch;u9;');
});
