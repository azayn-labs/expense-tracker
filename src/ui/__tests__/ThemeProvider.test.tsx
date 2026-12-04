import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

let mockPhone: 'light' | 'dark' = 'dark';
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: () => mockPhone }));

const mockStore = { look: { theme: 'system', colorTheme: 'azayn' } as { theme: string; colorTheme: string }, saved: [] as unknown[] };
jest.mock('../themeStore', () => ({
  loadLook: () => mockStore.look,
  saveLook: (look: unknown) => { mockStore.saved.push(look); },
}));

import { resolveColorTheme } from '../look/colorThemes';
import { ThemeProvider, useTheme } from '../ThemeProvider';

const azayn = resolveColorTheme('azayn');
const orange = resolveColorTheme('orange');

let latest: ReturnType<typeof useTheme>;
function Probe() {
  latest = useTheme();
  return <Text>{latest.scheme}</Text>;
}
const renderProbe = () => render(<ThemeProvider><Probe /></ThemeProvider>);

beforeEach(() => { mockPhone = 'dark'; mockStore.look = { theme: 'system', colorTheme: 'azayn' }; mockStore.saved = []; });

test('follows the phone when the preference is system', async () => {
  await renderProbe();
  expect(latest.colors).toMatchObject(azayn.dark.colors);
  mockPhone = 'light';
  await screen.rerender(<ThemeProvider><Probe /></ThemeProvider>);
  expect(latest.colors).toMatchObject(azayn.light.colors);
});

test('paints the stored colour theme and appearance', async () => {
  mockPhone = 'light';
  mockStore.look = { theme: 'dark', colorTheme: 'orange' };
  await renderProbe();
  expect(latest.colors).toMatchObject(orange.dark.colors);
  expect(latest.action).toBe(orange.dark.action);
  expect(latest.progress).toBe(orange.dark.progress);
  expect(latest.aurora).toBe(orange.dark.aurora);
  expect(latest.colorThemeId).toBe('orange');
});

test('setPreference switches appearance and saves only that', async () => {
  mockPhone = 'light';
  mockStore.look = { theme: 'system', colorTheme: 'rose' };
  await renderProbe();
  await act(async () => latest.setPreference('dark'));
  expect(latest.colors).toMatchObject(resolveColorTheme('rose').dark.colors);
  expect(screen.getByText('dark')).toBeTruthy();
  expect(mockStore.saved).toEqual([{ theme: 'dark' }]); // only what changed: the space in the file must survive
});

test('setColorTheme repaints and saves only that', async () => {
  mockStore.look = { theme: 'light', colorTheme: 'azayn' };
  await renderProbe();
  await act(async () => latest.setColorTheme('mono'));
  expect(latest.colors).toMatchObject(resolveColorTheme('mono').light.colors);
  expect(mockStore.saved).toEqual([{ colorTheme: 'mono' }]);
});

describe('Android UI the app does not draw (dialogs, switches, window)', () => {
  const { Appearance } = jest.requireActual('react-native');
  let spy: jest.SpyInstance;
  beforeEach(() => { spy = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {}); });
  afterEach(() => spy.mockRestore());

  test('a stored Dark choice is applied at start', async () => {
    mockStore.look = { theme: 'dark', colorTheme: 'azayn' };
    await renderProbe();
    expect(spy).toHaveBeenLastCalledWith('dark');
  });

  test('Follow phone hands control back to the phone', async () => {
    mockStore.look = { theme: 'light', colorTheme: 'azayn' };
    await renderProbe();
    expect(spy).toHaveBeenLastCalledWith('light');
    await act(async () => latest.setPreference('system'));
    expect(spy).toHaveBeenLastCalledWith('unspecified');
  });
});
