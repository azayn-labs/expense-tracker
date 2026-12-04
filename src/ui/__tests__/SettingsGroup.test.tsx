import { fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'dark', colorTheme: 'orange' }), saveLook: jest.fn() }));

import { SettingsGroup } from '../SettingsGroup';
import { ThemeProvider } from '../ThemeProvider';

test('a titled group of rows: icon, title, summary, chevron for sub-pages', async () => {
  const open = jest.fn();
  const signOut = jest.fn();
  await render(
    <ThemeProvider>
      <SettingsGroup title="Family" items={[
        { key: 'members', icon: 'people-outline', title: 'Family', value: 'Member, Owner', onPress: open },
        { key: 'out', icon: 'log-out-outline', title: 'Sign out', destructive: true, chevron: false, onPress: signOut },
      ]} />
    </ThemeProvider>,
  );
  expect(screen.getAllByText('Family')).toHaveLength(2); // the group heading (shown in capitals by its style) and the row
  expect(screen.getByText('Member, Owner')).toBeTruthy();
  expect(screen.getAllByTestId('icon-chevron-forward')).toHaveLength(1);
  await fireEvent.press(screen.getByRole('button', { name: /Family/ }));
  expect(open).toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: /Sign out/ }));
  expect(signOut).toHaveBeenCalled();
});

test('a row without an action is plain text, not a button', async () => {
  await render(
    <ThemeProvider>
      <SettingsGroup title="Account" items={[{ key: 'me', icon: 'person-outline', title: 'ben@example.com' }]} />
    </ThemeProvider>,
  );
  expect(screen.getByText('ben@example.com')).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});
