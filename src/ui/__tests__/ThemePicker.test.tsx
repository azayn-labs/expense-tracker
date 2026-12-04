import { fireEvent, render, screen } from '@testing-library/react-native';

const mockSaved: unknown[] = [];
jest.mock('../themeStore', () => ({
  loadLook: () => ({ theme: 'system', colorTheme: 'azayn' }),
  saveLook: (look: unknown) => { mockSaved.push(look); },
}));

import { ThemePicker } from '../ThemePicker';
import { ThemeProvider } from '../ThemeProvider';

const option = (name: string) => screen.getByRole('button', { name });
const NAMES = ['Azayn Blue', 'Mono', 'Green', 'Yellow', 'Violet', 'Orange', 'Rose'];

beforeEach(() => { mockSaved.length = 0; });

test('appearance offers Light, Dark and System, with System selected', async () => {
  await render(<ThemePicker />, { wrapper: ThemeProvider });
  expect(screen.getByText('Appearance')).toBeTruthy();
  expect(option('System')).toBeSelected();
  expect(option('Light')).not.toBeSelected();
  expect(option('Dark')).not.toBeSelected();
});

test('choosing Dark selects it and saves it', async () => {
  await render(<ThemePicker />, { wrapper: ThemeProvider });
  await fireEvent.press(option('Dark'));
  expect(option('Dark')).toBeSelected();
  expect(option('System')).not.toBeSelected();
  expect(mockSaved).toEqual([{ theme: 'dark', colorTheme: 'azayn' }]);
});

test('all seven colour themes are offered, Azayn Blue selected by default', async () => {
  await render(<ThemePicker />, { wrapper: ThemeProvider });
  expect(screen.getByText('Colour theme')).toBeTruthy();
  for (const name of NAMES) expect(option(name)).toBeTruthy();
  expect(option('Azayn Blue')).toBeSelected();
  expect(screen.getAllByRole('button', { selected: true }).map((b) => b.props.accessibilityLabel).filter(Boolean)).toEqual(['Azayn Blue']);
});

test('choosing Orange selects it and saves it', async () => {
  await render(<ThemePicker />, { wrapper: ThemeProvider });
  await fireEvent.press(option('Orange'));
  expect(option('Orange')).toBeSelected();
  expect(option('Azayn Blue')).not.toBeSelected();
  expect(mockSaved).toEqual([{ theme: 'system', colorTheme: 'orange' }]);
});

test('headings and unselected segments are readable on the ground (textSecondary)', async () => {
  const { resolveColorTheme } = jest.requireActual('../look/colorThemes');
  const c = resolveColorTheme('azayn').light.colors;
  const { StyleSheet } = jest.requireActual('react-native');
  await render(<ThemePicker />, { wrapper: ThemeProvider });
  const color = (text: string) => StyleSheet.flatten(screen.getByText(text).props.style).color;
  // The test renderer's phone scheme is light.
  expect(color('Appearance')).toBe(c.textSecondary);
  expect(color('Light')).toBe(c.textSecondary);
});
