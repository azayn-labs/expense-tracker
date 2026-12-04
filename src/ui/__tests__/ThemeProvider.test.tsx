import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

let mockPhone: 'light' | 'dark' = 'dark';
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: () => mockPhone }));

const mockStore = { pref: 'system' as 'system' | 'light' | 'dark', saved: [] as string[] };
jest.mock('../themeStore', () => ({
  loadThemePreference: () => mockStore.pref,
  saveThemePreference: (p: string) => { mockStore.saved.push(p); },
}));

import { dark, light } from '../theme';
import { ThemeProvider, useTheme } from '../ThemeProvider';

let latest: ReturnType<typeof useTheme>;
function Probe() {
  latest = useTheme();
  return <Text>{latest.scheme}</Text>;
}

beforeEach(() => { mockPhone = 'dark'; mockStore.pref = 'system'; mockStore.saved = []; });

test('follows the mockPhone when the preference is system', async () => {
  await render(<ThemeProvider><Probe /></ThemeProvider>);
  expect(latest.colors).toBe(dark);
  mockPhone = 'light';
  await screen.rerender(<ThemeProvider><Probe /></ThemeProvider>);
  expect(latest.colors).toBe(light);
});

test('starts from the stored preference', async () => {
  mockStore.pref = 'light';
  await render(<ThemeProvider><Probe /></ThemeProvider>);
  expect(latest.preference).toBe('light');
  expect(latest.colors).toBe(light);
});

test('setPreference switches colours and saves', async () => {
  mockPhone = 'light';
  await render(<ThemeProvider><Probe /></ThemeProvider>);
  await act(async () => latest.setPreference('dark'));
  expect(latest.colors).toBe(dark);
  expect(screen.getByText('dark')).toBeTruthy();
  expect(mockStore.saved).toEqual(['dark']);
});
