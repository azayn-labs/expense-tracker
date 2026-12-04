import { fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'light', colorTheme: 'azayn' }), saveLook: jest.fn() }));

import type { Pocket } from '../../domain/pockets';
import { ThemeProvider } from '../ThemeProvider';
import { TransferForm } from '../TransferForm';

const pocket = (id: string, name: string): Pocket => ({ id, name, kind: 'spending', archived: false, createdBy: 'u', createdAt: 1 });
const handlers = () => ({ onIncome: jest.fn(), onTransfer: jest.fn(), onCorrect: jest.fn() });
const show = (h: ReturnType<typeof handlers>, mode?: 'income' | 'transfer' | 'correct') => render(
  <TransferForm
    pocket={pocket('food', 'Groceries')} balanceCents={40000} space="family" today="2027-02-10" initialMode={mode}
    targets={[{ space: 'family', pocket: pocket('trip', 'Trip') }, { space: 'personal', pocket: pocket('salary', 'Salary') }]}
    {...h}
  />, { wrapper: ThemeProvider });
const amount = () => screen.getByLabelText('Amount');
const save = () => screen.getByRole('button', { name: 'Save' });

test('Add money records income in this pocket', async () => {
  const h = handlers();
  await show(h);
  expect(screen.getByRole('button', { name: 'Add money' })).toBeSelected();
  expect(save()).toBeDisabled();
  await fireEvent.changeText(amount(), '0');
  expect(save()).toBeDisabled();
  await fireEvent.changeText(amount(), '1.2.3');
  expect(save()).toBeDisabled();
  await fireEvent.changeText(amount(), '250');
  await fireEvent.changeText(screen.getByLabelText('Note'), ' March salary ');
  await fireEvent.press(save());
  expect(h.onIncome).toHaveBeenCalledWith(25000, '2027-02-10', 'March salary');
});

test('Transfer lists the other pockets of both spaces by space, and needs a target', async () => {
  const h = handlers();
  await show(h, 'transfer');
  expect(screen.getByRole('button', { name: 'Family · Trip' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Personal · Salary' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Family · Groceries' })).toBeNull();
  await fireEvent.changeText(amount(), '20');
  expect(save()).toBeDisabled();
  await fireEvent.press(screen.getByRole('button', { name: 'Personal · Salary' }));
  await fireEvent.press(save());
  expect(h.onTransfer).toHaveBeenCalledWith({ space: 'personal', pocketId: 'salary' }, 2000, '2027-02-10', '');
});

test('Correct balance shows the difference before saving, and allows a real balance of zero', async () => {
  const h = handlers();
  await show(h, 'correct');
  expect(screen.getByText('The app thinks this pocket holds 400,00 €.')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Real balance'), '450');
  expect(screen.getByText('Difference: +50,00 €')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Real balance'), '0');
  expect(screen.getByText('Difference: -400,00 €')).toBeTruthy();
  await fireEvent.press(save());
  expect(h.onCorrect).toHaveBeenCalledWith(0);
});

test('Correct balance with nothing to correct cannot be saved', async () => {
  await show(handlers(), 'correct');
  await fireEvent.changeText(screen.getByLabelText('Real balance'), '400');
  expect(save()).toBeDisabled();
});
