import type { Entry, Pocket } from '../../domain/pockets';
import { entryLabel, frequencyLine } from '../pocketText';

test('frequency line: this month, then over 90 days', () => {
  expect(frequencyLine({ count: 11, everyDays: 3, averageCents: 1700, everyDays90: 4 }))
    .toBe('11 expenses this month · about every 3 days · average 17,00 € · every 4 days over 90 days');
  expect(frequencyLine({ count: 1, everyDays: null, averageCents: 500, everyDays90: null })).toBe('1 expense this month · average 5,00 €');
  expect(frequencyLine({ count: 0, everyDays: null, averageCents: null, everyDays90: 6 })).toBe('No expenses this month · every 6 days over 90 days');
});

const e = (o: Partial<Entry>): Entry => ({ id: 'x', kind: 'income', pocketId: 'food', amountCents: 1, date: '2027-02-01', note: '', createdBy: 'u', createdAt: 1, pending: false, ...o });
const pockets: Pocket[] = [{ id: 'trip', name: 'Trip', kind: 'savings', archived: false, createdBy: 'u', createdAt: 1 }];

test('entry labels name where the money came from or went', () => {
  expect(entryLabel(e({}), [], pockets)).toBe('Money added');
  expect(entryLabel(e({ kind: 'correction' }), [], pockets)).toBe('Balance corrected');
  // Same space: the partner half says which pocket.
  const out = e({ id: 't_out', kind: 'transferOut', transferId: 't' });
  const inn = e({ id: 't_in', kind: 'transferIn', transferId: 't', pocketId: 'trip' });
  expect(entryLabel(out, [out, inn], pockets)).toBe('To Trip');
  // Cross space: the half carries the name.
  expect(entryLabel(e({ kind: 'transferIn', transferId: 'z', fromName: 'Ann' }), [], pockets)).toBe('From Ann');
  // Partner not loaded or pocket gone.
  expect(entryLabel(e({ id: 'q_out', kind: 'transferOut', transferId: 'q' }), [], pockets)).toBe('Transfer out');
});
