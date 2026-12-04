import { render, screen } from '@testing-library/react-native';

jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'light', colorTheme: 'azayn' }), saveLook: jest.fn() }));
jest.mock('../SessionProvider', () => ({
  useSession: () => ({
    categories: [{ id: 'food', name: 'Food', archived: false }],
    members: [{ uid: 'u', name: 'Ann', email: '', active: true }],
    pockets: [{ id: 'p', name: 'Groceries', kind: 'spending', archived: false, createdBy: 'u', createdAt: 1 }],
  }),
}));

import type { Expense } from '../../domain/types';
import { ExpenseRow } from '../ExpenseRow';
import { ThemeProvider } from '../ThemeProvider';

const e = (o: Partial<Expense>): Expense => ({
  id: 'e', visibility: 'shared', pending: false, amountCents: 100, date: '2027-02-10', categoryId: 'food',
  note: 'Bread', paidBy: 'u', createdBy: 'u', createdAt: 1, updatedAt: 1, deletedAt: null, ...o,
});

test('shows the pocket after the category when paid from one', async () => {
  await render(<ExpenseRow expense={e({ pocketId: 'p' })} onPress={jest.fn()} />, { wrapper: ThemeProvider });
  expect(screen.getByText('2027-02-10 · Food · Groceries · Ann')).toBeTruthy();
});

test('without a pocket the details are unchanged', async () => {
  await render(<ExpenseRow expense={e({})} onPress={jest.fn()} />, { wrapper: ThemeProvider });
  expect(screen.getByText('2027-02-10 · Food · Ann')).toBeTruthy();
});

test("on the pocket's own screen the pocket is not repeated", async () => {
  await render(<ExpenseRow expense={e({ pocketId: 'p' })} hidePocket onPress={jest.fn()} />, { wrapper: ThemeProvider });
  expect(screen.getByText('2027-02-10 · Food · Ann')).toBeTruthy();
});
