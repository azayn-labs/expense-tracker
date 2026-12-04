import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import type { Expense } from '../../domain/types';
import { offerUndo, UNDO_MS, useUndoOffer } from '../undo';

const deleted: Expense = {
  id: 'e1', visibility: 'shared', pending: false, amountCents: 100, date: '2027-02-10', categoryId: 'food',
  note: '', paidBy: 'me', createdBy: 'me', createdAt: 1, updatedAt: 1, deletedAt: 5,
};

function Probe({ expenses }: { expenses: Expense[] }) {
  const { expense } = useUndoOffer(expenses);
  return <Text>{expense ? `undo ${expense.id}` : 'no undo'}</Text>;
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('the undo offer disappears by itself after a few seconds', async () => {
  offerUndo('e1');
  await render(<Probe expenses={[deleted]} />);
  expect(screen.getByText('undo e1')).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(UNDO_MS + 10); });
  expect(screen.getByText('no undo')).toBeTruthy();
});

test('undoing ends the offer at once', async () => {
  offerUndo('e1');
  function List() {
    const { expense, dismiss } = useUndoOffer([deleted]);
    return <Text onPress={dismiss}>{expense ? `undo ${expense.id}` : 'no undo'}</Text>;
  }
  await render(<List />);
  await fireEvent.press(screen.getByText('undo e1'));
  expect(screen.getByText('no undo')).toBeTruthy();
});

test('an expense that is no longer deleted is not offered', async () => {
  offerUndo('e1');
  await render(<Probe expenses={[{ ...deleted, deletedAt: null }]} />);
  expect(screen.getByText('no undo')).toBeTruthy();
});

test('the offer lasts 8 seconds', () => {
  expect(UNDO_MS).toBe(8000);
});
