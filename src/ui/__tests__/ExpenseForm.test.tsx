import { fireEvent, render, screen } from '@testing-library/react-native';
import { ExpenseForm } from '../ExpenseForm';
import type { Expense } from '../../domain/types';
import { resolveColorTheme } from '../look/colorThemes';
import { ThemeProvider } from '../ThemeProvider';

jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: mockPref.value, colorTheme: 'azayn' }), saveLook: jest.fn() }));
const mockPref = { value: 'light' as 'light' | 'dark' };
beforeEach(() => { mockPref.value = 'light'; });
const renderThemed = (ui: React.ReactElement) => render(ui, { wrapper: ThemeProvider });

const base = {
  uid: 'me', today: '2027-02-10', lastCategoryId: 'travel',
  members: [{ uid: 'me', name: 'You', email: '', active: true }, { uid: 'ana', name: 'Ana', email: '', active: true }],
  categories: [{ id: 'food', name: 'Food', archived: false }, { id: 'travel', name: 'Travel', archived: false }],
};
const amount = () => screen.getByLabelText('Amount');
const save = () => screen.getByRole('button', { name: 'Save' });

test('focuses the amount with a decimal keypad', async () => {
  await renderThemed(<ExpenseForm {...base} onSave={jest.fn()} />);
  expect(amount().props.autoFocus).toBe(true);
  expect(amount().props.keyboardType).toBe('decimal-pad');
});

test('cannot save without a valid amount', async () => {
  const onSave = jest.fn();
  await renderThemed(<ExpenseForm {...base} onSave={onSave} />);
  expect(save()).toBeDisabled();
  await fireEvent.changeText(amount(), '1.234');
  await fireEvent.press(save());
  expect(onSave).not.toHaveBeenCalled();
});

test('saves with today, the last used category and shared as defaults', async () => {
  const onSave = jest.fn();
  await renderThemed(<ExpenseForm {...base} onSave={onSave} />);
  await fireEvent.changeText(amount(), '12,50');
  await fireEvent.press(save());
  expect(onSave).toHaveBeenCalledWith({
    amountCents: 1250, date: '2027-02-10', categoryId: 'travel', note: '', paidBy: 'me', visibility: 'shared',
  });
});

test('the refund switch negates the amount', async () => {
  const onSave = jest.fn();
  await renderThemed(<ExpenseForm {...base} onSave={onSave} />);
  await fireEvent.changeText(amount(), '3');
  await fireEvent(screen.getByLabelText('Refund'), 'valueChange', true);
  await fireEvent.press(save());
  expect(onSave.mock.calls[0][0].amountCents).toBe(-300);
});

test('private expenses hide "Paid by"', async () => {
  await renderThemed(<ExpenseForm {...base} onSave={jest.fn()} />);
  expect(screen.queryByText('Paid by')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Only me' }));
  expect(screen.queryByText('Paid by')).toBeNull();
});

test("someone else's expense is read-only", async () => {
  const initial: Expense = {
    id: 'e', visibility: 'shared', pending: false, amountCents: 500, date: '2027-02-01', categoryId: 'food',
    note: 'x', paidBy: 'ana', createdBy: 'ana', createdAt: 1, updatedAt: 1, deletedAt: null,
  };
  await renderThemed(<ExpenseForm {...base} initial={initial} onSave={jest.fn()} onDelete={jest.fn()} />);
  expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
  expect(amount().props.editable).toBe(false);
});

test('date buttons are icons with spoken labels', async () => {
  await renderThemed(<ExpenseForm {...base} onSave={jest.fn()} />);
  expect(screen.getByRole('button', { name: 'Earlier date' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Later date' })).toBeDisabled();
  expect(screen.getAllByTestId('icon-chevron-back').length).toBeGreaterThan(0);
});

test('category chips show their icon', async () => {
  await renderThemed(<ExpenseForm {...base} onSave={jest.fn()} />);
  expect(screen.getByTestId('icon-restaurant-outline')).toBeTruthy();
  expect(screen.getByTestId('icon-airplane-outline')).toBeTruthy();
});

test('in dark, inputs use dark colours and a dark keyboard', async () => {
  mockPref.value = 'dark';
  await renderThemed(<ExpenseForm {...base} onSave={jest.fn()} />);
  expect(amount()).toHaveStyle({ color: resolveColorTheme('azayn').dark.colors.textPrimary });
  expect(amount().props.keyboardAppearance).toBe('dark');
  expect(screen.getByLabelText('Note').props.keyboardAppearance).toBe('dark');
});
