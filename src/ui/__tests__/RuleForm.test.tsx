import { fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'light', colorTheme: 'azayn' }), saveLook: jest.fn() }));

import type { Pocket } from '../../domain/pockets';
import type { Rule } from '../../domain/recurring';
import { RuleForm } from '../RuleForm';
import { ThemeProvider } from '../ThemeProvider';

const pocket = (id: string, name: string): Pocket => ({ id, name, kind: 'spending', archived: false, createdBy: 'me', createdAt: 1 });
const base = {
  space: 'family' as const, today: '2027-02-10',
  categories: [{ id: 'food', name: 'Food', archived: false }, { id: 'home', name: 'Home', archived: false }],
  pockets: [pocket('groceries', 'Groceries'), pocket('trip', 'Trip')],
  otherPockets: [pocket('salary', 'Salary')],
};
const show = async (props: Partial<React.ComponentProps<typeof RuleForm>> = {}) => {
  const onSave = jest.fn();
  await render(<RuleForm {...base} onSave={onSave} {...props} />, { wrapper: ThemeProvider });
  return onSave;
};
const save = () => screen.getByRole('button', { name: 'Save' });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

test('a fixed monthly expense from today, with its category', async () => {
  const onSave = await show();
  expect(save()).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText('Amount'), '12');
  await fireEvent.changeText(screen.getByLabelText('Note'), ' Netflix ');
  await press('Home');
  await press('Save');
  expect(onSave).toHaveBeenCalledWith({
    kind: 'expense', mode: 'fixed', amountCents: 1200, note: 'Netflix', schedule: { every: 'month', day: 10 },
    startDate: '2027-02-10', categoryId: 'home',
  });
});

test('the schedule follows the start date, and says so', async () => {
  const onSave = await show();
  expect(screen.getByRole('button', { name: 'Monthly on the 10th' })).toBeSelected();
  await press('Weekly on Wednesday');
  await press('Later start date');
  expect(screen.getByRole('button', { name: 'Weekly on Thursday' })).toBeSelected();
  expect(screen.getByRole('button', { name: 'Yearly on 11 Feb' })).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Amount'), '5');
  await press('Save');
  expect(onSave.mock.calls[0][0]).toMatchObject({ schedule: { every: 'week', weekday: 4 }, startDate: '2027-02-11' });
});

test('it cannot start before today', async () => {
  await show();
  expect(screen.getByRole('button', { name: 'Earlier start date' })).toBeDisabled();
});

test('variable says what it means; income needs a pocket', async () => {
  const onSave = await show();
  await press('Variable');
  expect(screen.getByText('Fixed: booked on the day. Variable: you confirm the amount first.')).toBeTruthy();
  expect(screen.getByLabelText('Usual amount')).toBeTruthy();
  await press('Income');
  await fireEvent.changeText(screen.getByLabelText('Usual amount'), '3000');
  expect(save()).toBeDisabled();
  await press('Groceries');
  await press('Save');
  expect(onSave.mock.calls[0][0]).toMatchObject({ kind: 'income', mode: 'variable', amountCents: 300000, pocketId: 'groceries' });
  expect(onSave.mock.calls[0][0]).not.toHaveProperty('categoryId');
});

test('a transfer goes from a pocket here to another pocket in either space', async () => {
  const onSave = await show();
  await press('Transfer');
  await fireEvent.changeText(screen.getByLabelText('Amount'), '600');
  await press('From Groceries');
  expect(screen.queryByRole('button', { name: 'Family · Groceries' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Family · Trip' })).toBeTruthy();
  expect(save()).toBeDisabled();
  await press('Personal · Salary');
  await press('Save');
  expect(onSave.mock.calls[0][0]).toMatchObject({ kind: 'transfer', pocketId: 'groceries', toPocketId: 'salary', toSpace: 'personal' });
});

test('an end date must be a real date on or after the start', async () => {
  const onSave = await show();
  await fireEvent.changeText(screen.getByLabelText('Amount'), '5');
  await fireEvent.changeText(screen.getByLabelText('End date'), '2027-02-01');
  expect(save()).toBeDisabled();
  await fireEvent.changeText(screen.getByLabelText('End date'), '2027-12-31');
  await press('Save');
  expect(onSave.mock.calls[0][0]).toMatchObject({ endDate: '2027-12-31' });
});

test('editing changes only what can change, and sends only what changed', async () => {
  const initial: Rule = {
    id: 'r1', kind: 'expense', mode: 'fixed', amountCents: 1200, note: 'Netflix', schedule: { every: 'month', day: 5 },
    startDate: '2027-01-05', bookedThrough: '2027-02-05', active: true, createdBy: 'me', createdAt: 1, categoryId: 'home', endDate: '2027-12-31',
  };
  const onSave = await show({ initial });
  expect(screen.queryByRole('button', { name: 'Income' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Variable' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Earlier start date' })).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Amount'), '15');
  await fireEvent.changeText(screen.getByLabelText('End date'), '');
  await press('Save');
  expect(onSave).toHaveBeenCalledWith({ amountCents: 1500, endDate: null });
});

test("editing a transfer offers only targets in the rule's own destination space", async () => {
  const initial: Rule = {
    id: 't1', kind: 'transfer', mode: 'fixed', amountCents: 600, note: '', schedule: { every: 'month', day: 5 },
    startDate: '2027-01-05', bookedThrough: '2027-02-05', active: true, createdBy: 'me', createdAt: 1,
    pocketId: 'groceries', toPocketId: 'trip', toSpace: 'family',
  };
  await show({ initial });
  expect(screen.getByRole('button', { name: 'Family · Trip' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Personal · Salary' })).toBeNull();
});
