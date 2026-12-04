import { act, fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'dark', colorTheme: 'orange' }), saveLook: jest.fn() }));

import { ThemeProvider } from '../ThemeProvider';
import { useConfirm, type ConfirmRequest } from '../useConfirm';

let ask: (r: ConfirmRequest) => Promise<boolean>;
function Host() {
  const { confirm, sheet } = useConfirm();
  ask = confirm;
  return sheet;
}
const request: ConfirmRequest = { title: 'Remove Member?', message: 'They lose access.', action: 'Remove', icon: 'person-remove-outline', destructive: true };

test('asks in an in-app sheet and answers yes when the action is chosen', async () => {
  await render(<ThemeProvider><Host /></ThemeProvider>);
  expect(screen.queryByText('Remove Member?')).toBeNull();
  let answer: Promise<boolean> | undefined;
  await act(async () => { answer = ask(request); });
  expect(screen.getByText('Remove Member?')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
  await expect(answer).resolves.toBe(true);
  expect(screen.queryByText('Remove Member?')).toBeNull();
});

test('answers no on Cancel', async () => {
  await render(<ThemeProvider><Host /></ThemeProvider>);
  let answer: Promise<boolean> | undefined;
  await act(async () => { answer = ask({ ...request, cancel: 'Keep' }); });
  await fireEvent.press(screen.getByText('Keep'));
  await expect(answer).resolves.toBe(false);
});
