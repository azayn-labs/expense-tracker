import { render, screen } from '@testing-library/react-native';
import { View } from 'react-native';

jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'light', colorTheme: 'azayn' }), saveLook: jest.fn() }));
jest.mock('@expo-google-fonts/inter', () => ({ useFonts: () => [true, null] }));
jest.mock('expo-status-bar', () => {
  const { View: MockView } = jest.requireActual('react-native');
  return { StatusBar: ({ style }: { style: string }) => <MockView testID={`status-bar-${style}`} /> };
});
jest.mock('expo-router', () => ({ Stack: () => null }));
// Signed out: SessionProvider shows the sign-in page instead of its children.
jest.mock('../SessionProvider', () => ({ SessionProvider: () => null }));

import RootLayout from '../../../app/_layout';

test('the status bar follows the theme even on the sign-in page', async () => {
  await render(<View><RootLayout /></View>);
  expect(screen.getByTestId('status-bar-dark')).toBeTruthy();
});
