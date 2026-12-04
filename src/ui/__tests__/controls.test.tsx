import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

const mockLook = { theme: 'dark', colorTheme: 'orange' };
jest.mock('../themeStore', () => ({ loadLook: () => mockLook, saveLook: jest.fn() }));

import { resolveColorTheme } from '../look/colorThemes';
import { Button, Chip, Section } from '../controls';
import { Text } from '../Text';
import { ThemeProvider } from '../ThemeProvider';

const orange = resolveColorTheme('orange').dark;
const c = orange.colors;
const style = (el: { props: { style?: unknown } }) => StyleSheet.flatten(el.props.style as never) ?? {};
const renderThemed = (ui: React.ReactElement) => render(ui, { wrapper: ThemeProvider });

test('a button shows its icon beside the label', async () => {
  await renderThemed(<Button label="Delete" icon="trash-outline" onPress={jest.fn()} />);
  expect(screen.getByRole('button', { name: /Delete/ })).toBeTruthy();
  expect(screen.getByTestId('icon-trash-outline')).toBeTruthy();
});

test('the primary button is filled with the theme action, labelled in onAction (lime takes charcoal)', async () => {
  await renderThemed(<Button label="Save" onPress={jest.fn()} />);
  expect(screen.getByTestId('gradient').props.colors).toEqual(orange.action);
  expect(style(screen.getByText('Save')).color).toBe(c.onAction);
  expect(c.onAction.toLowerCase()).not.toBe('#ffffff');
});

test('secondary and danger buttons are panels, as in Azayn Health', async () => {
  await renderThemed(<><Button label="Export" kind="secondary" onPress={jest.fn()} /><Button label="Sign out" kind="danger" onPress={jest.fn()} /></>);
  const [secondary, danger] = screen.getAllByRole('button');
  expect(style(secondary)).toMatchObject({ backgroundColor: c.surface, borderColor: c.borderStrong });
  expect(style(danger)).toMatchObject({ backgroundColor: c.errorBg });
  expect(style(screen.getByText('Sign out')).color).toBe(c.error);
  expect(screen.getAllByTestId('gradient').map((g) => g.props.colors)).toEqual([['transparent', 'transparent'], ['transparent', 'transparent']]);
});

test('chips follow Azayn Health: tinted when selected', async () => {
  await renderThemed(<><Chip label="Food" selected onPress={jest.fn()} /><Chip label="Travel" selected={false} onPress={jest.fn()} /></>);
  const [on, off] = screen.getAllByRole('button');
  expect(style(on)).toMatchObject({ backgroundColor: c.primaryTint, borderColor: c.primary });
  // Health colours this label `primary`; on the tint that is 3.7:1 in Azayn Blue light, so Azayn uses textPrimary.
  expect(style(screen.getByText('Food')).color).toBe(c.textPrimary);
  expect(style(off)).toMatchObject({ backgroundColor: c.controlGlass, borderColor: c.borderStrong });
  expect(style(screen.getByText('Travel')).color).toBe(c.textSecondary);
});

test('section titles and unselected chips are readable on the ground (textSecondary)', async () => {
  await renderThemed(<Section title="Category"><Chip label="Travel" selected={false} onPress={jest.fn()} /></Section>);
  expect(style(screen.getByText('Category')).color).toBe(c.textSecondary);
  expect(style(screen.getByText('Travel')).color).toBe(c.textSecondary);
});

test('an icon-only chip is found by its accessibility label', async () => {
  const onPress = jest.fn();
  await renderThemed(<Chip icon="chevron-back" accessibilityLabel="Previous month" selected={false} onPress={onPress} />);
  await fireEvent.press(screen.getByLabelText('Previous month'));
  expect(onPress).toHaveBeenCalled();
});

test('text is set in Inter, by weight', async () => {
  await render(<><Text style={{ fontWeight: '600', fontSize: 15 }}>Bold</Text><Text>Plain</Text></>);
  expect(style(screen.getByText('Bold'))).toEqual({ fontSize: 15, fontFamily: 'Inter_600SemiBold' });
  expect(style(screen.getByText('Plain'))).toEqual({ fontFamily: 'Inter_400Regular' });
});
