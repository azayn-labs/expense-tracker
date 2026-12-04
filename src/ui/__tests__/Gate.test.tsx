import { render, screen } from '@testing-library/react-native';

jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'dark', colorTheme: 'azayn' }), saveLook: jest.fn() }));
jest.mock('../../data/store', () => ({ readFromServer: jest.fn(async () => null) }));

import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SignIn } from '../Gate';
import { ThemeProvider } from '../ThemeProvider';

test('the sign-in page shows the full Azayn logo', async () => {
  const metrics = { frame: { x: 0, y: 0, width: 400, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
  await render(
    <SafeAreaProvider initialMetrics={metrics}><ThemeProvider><SignIn error={null} onSignIn={jest.fn()} /></ThemeProvider></SafeAreaProvider>,
  );
  const logo = screen.getByLabelText('Azayn Expense Tracker logo');
  expect(logo.props.source).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Sign in with Google' })).toBeTruthy();
});

test('the welcome page offers a personal space and a family, and explains a refusal', async () => {
  const { Onboarding } = jest.requireActual('../Gate');
  const metrics = { frame: { x: 0, y: 0, width: 400, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
  const user = { uid: 'sam', name: 'Sam', email: 'sam@x.test' };
  await render(
    <SafeAreaProvider initialMetrics={metrics}><ThemeProvider>
      <Onboarding user={user} error="[firestore/permission-denied] The caller does not have permission"
        onStartPersonal={jest.fn()} onCreate={jest.fn()} onAccept={jest.fn()} onSignOut={jest.fn()} />
    </ThemeProvider></SafeAreaProvider>,
  );
  expect(screen.getByRole('button', { name: 'Start my personal space' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Create family' })).toBeTruthy();
  expect(screen.getByText('Only invited people can use Azayn. Ask a family member for an invite.')).toBeTruthy();
  expect(screen.queryByText(/permission-denied/)).toBeNull();
});
