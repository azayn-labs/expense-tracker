import { render, screen } from '@testing-library/react-native';

jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'light', colorTheme: 'azayn' }), saveLook: jest.fn() }));

import type { Entry, Pocket } from '../../domain/pockets';
import type { Expense } from '../../domain/types';
import { resolveColorTheme } from '../look/colorThemes';
import { PocketCard } from '../PocketCard';
import { ThemeProvider } from '../ThemeProvider';

const c = resolveColorTheme('azayn').light.colors;
const pocket = (o: Partial<Pocket>): Pocket => ({ id: 'p', name: 'Groceries', kind: 'spending', archived: false, createdBy: 'u', createdAt: 1, ...o });
const spent = (cents: number): Expense => ({
  id: Math.random().toString(), visibility: 'shared', pending: false, amountCents: cents, date: '2027-02-05', categoryId: 'food',
  note: '', paidBy: 'u', createdBy: 'u', createdAt: 1, updatedAt: 1, deletedAt: null, pocketId: 'p',
});
const income = (cents: number): Entry => ({ id: 'i', kind: 'income', pocketId: 'p', amountCents: cents, date: '2027-02-01', note: '', createdBy: 'u', createdAt: 1, pending: false });
const show = (p: Pocket, expenses: Expense[], entries: Entry[] = []) =>
  render(<PocketCard pocket={p} expenses={expenses} entries={entries} today="2027-02-10" onPress={jest.fn()} />, { wrapper: ThemeProvider });
const fill = () => screen.getByTestId('pocket-bar-fill');

test('a spending pocket shows what is left of its monthly limit, with a bar', async () => {
  await show(pocket({ monthlyLimitCents: 60000 }), [spent(18800)], [income(100000)]);
  expect(screen.getByText('412,00 € left of 600,00 € this month')).toBeTruthy();
  expect(fill()).toHaveStyle({ width: '31%', backgroundColor: c.primary });
});

test('the bar turns amber at 80 %', async () => {
  await show(pocket({ monthlyLimitCents: 10000 }), [spent(8000)]);
  expect(fill()).toHaveStyle({ backgroundColor: c.warning });
});

test('the bar turns red at the limit, and the line says how far over', async () => {
  await show(pocket({ monthlyLimitCents: 10000 }), [spent(12000)]);
  expect(fill()).toHaveStyle({ width: '100%', backgroundColor: c.error });
  expect(screen.getByText('20,00 € over 100,00 € this month')).toBeTruthy();
});

test('a savings pocket shows its balance against the goal', async () => {
  await show(pocket({ kind: 'savings', name: 'Trip', goalCents: 300000 }), [], [income(120000)]);
  expect(screen.getByText('1.200,00 €')).toBeTruthy();
  expect(screen.getByText('of 3.000,00 € goal')).toBeTruthy();
  expect(fill()).toHaveStyle({ width: '40%' });
});

test('a negative balance is shown as a problem', async () => {
  await show(pocket({}), [spent(500)]);
  expect(screen.getByText('-5,00 €')).toHaveStyle({ color: c.error });
});
