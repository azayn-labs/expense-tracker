import { fireEvent, render, screen } from '@testing-library/react-native';
import { ExpenseForm } from '../ExpenseForm';
import type { Expense } from '../../domain/types';
import { resolveColorTheme } from '../look/colorThemes';
import { ThemeProvider } from '../ThemeProvider';

jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: mockPref.value, colorTheme: mockPref.colorTheme }), saveLook: jest.fn() }));
const mockPref = { value: 'light' as 'light' | 'dark', colorTheme: 'azayn' };
beforeEach(() => { mockPref.value = 'light'; mockPref.colorTheme = 'azayn'; });
const renderThemed = (ui: React.ReactElement) => render(ui, { wrapper: ThemeProvider });

const base = {
  space: 'family' as const,
  uid: 'me', today: '2027-02-10', lastCategoryId: 'travel',
  members: [{ uid: 'me', name: 'You', email: '', active: true }, { uid: 'ana', name: 'Ana', email: '', active: true }],
  categories: [{ id: 'food', name: 'Food', archived: false }, { id: 'travel', name: 'Travel', archived: false }],
  pockets: [
    { id: 'groceries', name: 'Groceries', kind: 'spending' as const, archived: false, createdBy: 'me', createdAt: 1 },
    { id: 'old', name: 'Old', kind: 'spending' as const, archived: true, createdBy: 'me', createdAt: 1 },
  ],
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
    amountCents: 1250, date: '2027-02-10', categoryId: 'travel', note: '', paidBy: 'me', visibility: 'shared', pocketId: null,
  }, undefined);
});

test('the Refund chip negates the amount and shows it as negative', async () => {
  const onSave = jest.fn();
  await renderThemed(<ExpenseForm {...base} onSave={onSave} />);
  await fireEvent.changeText(amount(), '3');
  expect(screen.queryByText('−')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Refund' }));
  expect(screen.getByRole('button', { name: 'Refund' })).toBeSelected();
  const c = resolveColorTheme('azayn').light.colors;
  expect(screen.getByText('−')).toHaveStyle({ color: c.error });
  expect(amount()).toHaveStyle({ color: c.error });
  await fireEvent.press(save());
  expect(onSave.mock.calls[0][0].amountCents).toBe(-300);
});

test('amount, Refund and Note come before Category, so the keypad does not hide them', async () => {
  await renderThemed(<ExpenseForm {...base} onSave={jest.fn()} />);
  const tree = JSON.stringify(screen.toJSON());
  const at = (s: string) => tree.indexOf(s);
  expect(at('"Amount"')).toBeGreaterThan(-1);
  expect(at('"Refund"')).toBeGreaterThan(at('"Amount"'));
  expect(at('"Note (optional)"')).toBeGreaterThan(at('"Refund"'));
  expect(at('"Category"')).toBeGreaterThan(at('"Note (optional)"'));
});

test('there is no Shared / Only me choice: the space on screen decides', async () => {
  const onSave = jest.fn();
  await renderThemed(<ExpenseForm {...base} space="personal" onSave={onSave} />);
  expect(screen.queryByRole('button', { name: 'Shared' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Only me' })).toBeNull();
  expect(screen.queryByText('Paid by')).toBeNull();
  await fireEvent.changeText(amount(), '2');
  await fireEvent.press(save());
  expect(onSave.mock.calls[0][0]).toMatchObject({ visibility: 'private', paidBy: 'me' });
});

test('in the family space, it is saved to the family with a payer', async () => {
  const onSave = jest.fn();
  await renderThemed(<ExpenseForm {...base} onSave={onSave} />);
  expect(screen.queryByText('Paid by')).toBeTruthy();
  await fireEvent.changeText(amount(), '2');
  await fireEvent.press(save());
  expect(onSave.mock.calls[0][0]).toMatchObject({ visibility: 'shared' });
});

const mine = (visibility: 'shared' | 'private'): Expense => ({
  id: 'e', visibility, pending: false, amountCents: 500, date: '2027-02-01', categoryId: 'food',
  note: 'x', paidBy: 'me', createdBy: 'me', createdAt: 1, updatedAt: 1, deletedAt: null,
});

test('moving out of the family warns first and moves only once confirmed', async () => {
  const onMove = jest.fn();
  await renderThemed(<ExpenseForm {...base} initial={mine('shared')} onSave={jest.fn()} onMove={onMove} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Move to Personal' }));
  expect(onMove).not.toHaveBeenCalled();
  expect(screen.getByText('Others in the family may already have seen this expense.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Move' }));
  expect(onMove).toHaveBeenCalledWith('personal');
});

test('moving into the family needs no warning', async () => {
  const onMove = jest.fn();
  await renderThemed(<ExpenseForm {...base} space="personal" initial={mine('private')} onSave={jest.fn()} onMove={onMove} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Move to Family' }));
  expect(onMove).toHaveBeenCalledWith('family');
});

test('a new expense cannot be moved', async () => {
  await renderThemed(<ExpenseForm {...base} onSave={jest.fn()} onMove={jest.fn()} />);
  expect(screen.queryByRole('button', { name: /Move to/ })).toBeNull();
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

test('in Orange dark, the form wears the theme', async () => {
  mockPref.value = 'dark';
  mockPref.colorTheme = 'orange';
  const orange = resolveColorTheme('orange').dark;
  await renderThemed(<ExpenseForm {...base} onSave={jest.fn()} />);
  expect(amount()).toHaveStyle({ color: orange.colors.textPrimary, fontFamily: 'Inter_700Bold' });
  expect(amount().props.placeholderTextColor).toBe(orange.colors.textTertiary);
  expect(amount().props.selectionColor).toBe(orange.colors.primary);
  expect(screen.getByLabelText('Note').props.selectionColor).toBe(orange.colors.primary);
  const fills = screen.getAllByTestId('gradient').map((g) => JSON.stringify(g.props.colors));
  expect(fills).toContain(JSON.stringify(orange.action));
});

test("someone else's refund chip cannot be changed", async () => {
  const initial: Expense = {
    id: 'e', visibility: 'shared', pending: false, amountCents: -500, date: '2027-02-01', categoryId: 'food',
    note: 'x', paidBy: 'ana', createdBy: 'ana', createdAt: 1, updatedAt: 1, deletedAt: null,
  };
  await renderThemed(<ExpenseForm {...base} initial={initial} onSave={jest.fn()} />);
  expect(screen.getByRole('button', { name: 'Refund' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Refund' })).toBeSelected();
});

test('a new expense says which space it goes to', async () => {
  await renderThemed(<ExpenseForm {...base} space="personal" onSave={jest.fn()} />);
  expect(screen.getByText('Saving to Personal')).toBeTruthy();
});

test('editing does not claim a destination', async () => {
  await renderThemed(<ExpenseForm {...base} initial={mine('shared')} onSave={jest.fn()} />);
  expect(screen.queryByText(/Saving to/)).toBeNull();
});

test('without a family there is nowhere to move to', async () => {
  await renderThemed(<ExpenseForm {...base} space="personal" initial={mine('private')} canMoveToFamily={false} onSave={jest.fn()} onMove={jest.fn()} />);
  expect(screen.queryByRole('button', { name: 'Move to Family' })).toBeNull();
});

test('a Pocket row lists open pockets with None chosen; the chosen pocket is saved', async () => {
  const onSave = jest.fn();
  await renderThemed(<ExpenseForm {...base} onSave={onSave} />);
  expect(screen.getByRole('button', { name: 'None' })).toBeSelected();
  expect(screen.queryByRole('button', { name: 'Old' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Groceries' }));
  await fireEvent.changeText(amount(), '4');
  await fireEvent.press(save());
  expect(onSave.mock.calls[0][0]).toMatchObject({ pocketId: 'groceries' });
});

test('opened from a pocket, that pocket is already chosen', async () => {
  await renderThemed(<ExpenseForm {...base} presetPocketId="groceries" onSave={jest.fn()} />);
  expect(screen.getByRole('button', { name: 'Groceries' })).toBeSelected();
});

test('an archived pocket already on the expense still shows', async () => {
  await renderThemed(<ExpenseForm {...base} initial={{ ...mine('shared'), pocketId: 'old' }} onSave={jest.fn()} />);
  expect(screen.getByRole('button', { name: 'Old' })).toBeSelected();
});

test('without pockets there is no Pocket row', async () => {
  await renderThemed(<ExpenseForm {...base} pockets={[]} onSave={jest.fn()} />);
  expect(screen.queryByText('Pocket')).toBeNull();
});

test('Repeat is off by default; Monthly follows the date and asks fixed or variable', async () => {
  const onSave = jest.fn();
  await renderThemed(<ExpenseForm {...base} onSave={onSave} />);
  expect(screen.getByRole('button', { name: 'Off' })).toBeSelected();
  expect(screen.queryByRole('button', { name: 'Same amount, book it automatically' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Monthly on the 10th' }));
  expect(screen.getByRole('button', { name: 'Same amount, book it automatically' })).toBeSelected();
  await fireEvent.press(screen.getByRole('button', { name: 'Earlier date' }));
  expect(screen.getByRole('button', { name: 'Monthly on the 9th' })).toBeSelected();
  await fireEvent.press(screen.getByRole('button', { name: 'Ask me to confirm the amount' }));
  await fireEvent.changeText(amount(), '20');
  await fireEvent.press(save());
  expect(onSave.mock.calls[0][1]).toEqual({ every: 'month', mode: 'variable' });
});

test('without Repeat the second argument is undefined', async () => {
  const onSave = jest.fn();
  await renderThemed(<ExpenseForm {...base} onSave={onSave} />);
  await fireEvent.changeText(amount(), '20');
  await fireEvent.press(save());
  expect(onSave.mock.calls[0][1]).toBeUndefined();
});

test('Repeat shows for your own expense and is hidden once it is a refund', async () => {
  await renderThemed(<ExpenseForm {...base} initial={mine('shared')} onSave={jest.fn()} />);
  expect(screen.getByText('Repeat')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Refund' }));
  expect(screen.queryByText('Repeat')).toBeNull();
});

test("Repeat is hidden for someone else's expense", async () => {
  await renderThemed(<ExpenseForm {...base} initial={{ ...mine('shared'), createdBy: 'ana' }} onSave={jest.fn()} />);
  expect(screen.queryByText('Repeat')).toBeNull();
});

test('Repeat is hidden for an expense a rule booked', async () => {
  await renderThemed(<ExpenseForm {...base} initial={{ ...mine('shared'), id: 'r1_2027-02-01' }} onSave={jest.fn()} />);
  expect(screen.queryByText('Repeat')).toBeNull();
});

test('an expense that already repeats does not offer Repeat again', async () => {
  await renderThemed(<ExpenseForm {...base} initial={mine('shared')} repeating onSave={jest.fn()} />);
  expect(screen.queryByText('Repeat')).toBeNull();
});
