import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

let mockFonts: [boolean, Error | null] = [false, null];
jest.mock('@expo-google-fonts/inter', () => ({
  useFonts: () => mockFonts,
  Inter_400Regular: 1, Inter_500Medium: 2, Inter_600SemiBold: 3, Inter_700Bold: 4, Inter_800ExtraBold: 5,
}));
jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'dark', colorTheme: 'orange' }), saveLook: jest.fn() }));

import { FontGate } from '../FontGate';
import { ThemeProvider } from '../ThemeProvider';

const tree = () => <ThemeProvider><FontGate><Text>app</Text></FontGate></ThemeProvider>;

test('shows nothing but the background until Inter has loaded', async () => {
  mockFonts = [false, null];
  await render(tree());
  expect(screen.queryByText('app')).toBeNull();
});

test('shows the app once loaded', async () => {
  mockFonts = [true, null];
  await render(tree());
  expect(screen.getByText('app')).toBeTruthy();
});

test('a font that fails to load does not block the app', async () => {
  mockFonts = [false, new Error('no font')];
  await render(tree());
  expect(screen.getByText('app')).toBeTruthy();
});
