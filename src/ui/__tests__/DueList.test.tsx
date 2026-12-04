import { fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'light', colorTheme: 'azayn' }), saveLook: jest.fn() }));

import type { DueItem } from '../../domain/booking';
import { DueList } from '../DueList';
import { ThemeProvider } from '../ThemeProvider';

const item: DueItem = {
  date: '2027-03-05',
  rule: { id: 'r1', kind: 'expense', mode: 'variable', amountCents: 1200, note: 'Electricity', schedule: { every: 'month', day: 5 },
    startDate: '2027-01-05', bookedThrough: '2027-02-05', active: true, createdBy: 'me', createdAt: 1, categoryId: 'home' },
};
const show = async () => {
  const onConfirm = jest.fn();
  const onSkip = jest.fn();
  await render(<DueList items={[item]} onConfirm={onConfirm} onSkip={onSkip} />, { wrapper: ThemeProvider });
  return { onConfirm, onSkip };
};

test('a due card shows what, when and the usual amount; Confirm books it at that amount', async () => {
  const { onConfirm } = await show();
  expect(screen.getByText('Electricity')).toBeTruthy();
  expect(screen.getByText('Due 2027-03-05 · usually 12,00 €')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Confirm Electricity' }));
  expect(onConfirm).toHaveBeenCalledWith(item, 1200);
});

test('Adjust books another amount', async () => {
  const { onConfirm } = await show();
  await fireEvent.press(screen.getByRole('button', { name: 'Adjust Electricity' }));
  const field = screen.getByLabelText('Amount for Electricity');
  expect(field.props.value).toBe('12,00');
  await fireEvent.changeText(field, '13,40');
  await fireEvent.press(screen.getByRole('button', { name: 'Book' }));
  expect(onConfirm).toHaveBeenCalledWith(item, 1340);
});

test('Skip asks first', async () => {
  const { onSkip } = await show();
  await fireEvent.press(screen.getByRole('button', { name: 'Skip Electricity' }));
  expect(onSkip).not.toHaveBeenCalled();
  expect(screen.getByText('Skip this payment?')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));
  expect(onSkip).toHaveBeenCalledWith(item);
});
