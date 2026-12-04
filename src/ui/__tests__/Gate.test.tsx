import { render, screen } from '@testing-library/react-native';

jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'dark', colorTheme: 'azayn' }), saveLook: jest.fn() }));
jest.mock('../../data/store', () => ({ readFromServer: jest.fn() }));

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
