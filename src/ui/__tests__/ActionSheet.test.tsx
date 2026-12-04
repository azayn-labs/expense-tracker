import { fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'dark', colorTheme: 'orange' }), saveLook: jest.fn() }));

import { ActionSheet } from '../ActionSheet';
import { ThemeProvider } from '../ThemeProvider';

const renderSheet = (onPress: () => void = jest.fn(), onClose: () => void = jest.fn()) =>
  render(
    <ThemeProvider>
      <ActionSheet visible title="Remove Member?" message="They lose access." onClose={onClose}
        actions={[{ label: 'Remove', destructive: true, icon: 'person-remove-outline', onPress }]} />
    </ThemeProvider>,
  );

test('shows the question, the action and Cancel, in the app', async () => {
  await renderSheet();
  expect(screen.getByText('Remove Member?')).toBeTruthy();
  expect(screen.getByText('They lose access.')).toBeTruthy();
  expect(screen.getByRole('button', { name: /Remove/ })).toBeTruthy();
  expect(screen.getByText('Cancel')).toBeTruthy();
});

test('choosing the action closes the sheet first, then runs it', async () => {
  const order: string[] = [];
  await renderSheet(() => { order.push('action'); }, () => { order.push('close'); });
  await fireEvent.press(screen.getByRole('button', { name: /Remove/ }));
  expect(order).toEqual(['close', 'action']);
});

test('Cancel only closes', async () => {
  const onPress = jest.fn();
  const onClose = jest.fn();
  await renderSheet(onPress, onClose);
  await fireEvent.press(screen.getByText('Cancel'));
  expect(onClose).toHaveBeenCalled();
  expect(onPress).not.toHaveBeenCalled();
});
