import { render, screen } from '@testing-library/react-native';

jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'light', colorTheme: 'azayn' }), saveLook: jest.fn() }));

import type { Expense } from '../../domain/types';
import { MonthTotal } from '../MonthTotal';
import { ThemeProvider } from '../ThemeProvider';

const e = (o: Partial<Expense>): Expense => ({
  id: Math.random().toString(), visibility: 'shared', pending: false, amountCents: 100, date: '2027-02-10', categoryId: 'food',
  note: '', paidBy: 'me', createdBy: 'me', createdAt: 1, updatedAt: 1, deletedAt: null, ...o,
});

test('shows the month, its total for the space and the change from last month', async () => {
  const expenses = [
    e({ amountCents: 1250 }), e({ amountCents: 530 }),
    e({ amountCents: 1000, date: '2027-01-20' }),
    e({ amountCents: 9999, visibility: 'private' }),          // another space: never counted here
    e({ amountCents: 777, deletedAt: 5 }),                    // deleted
  ];
  await render(<MonthTotal expenses={expenses} space="family" uid="me" today="2027-02-15" />, { wrapper: ThemeProvider });
  expect(screen.getByText('February')).toBeTruthy();
  expect(screen.getByText('17,80 €')).toBeTruthy();
  expect(screen.getByText('7,80 € more than last month')).toBeTruthy();
});
