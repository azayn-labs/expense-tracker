import { fireEvent, render, screen } from '@testing-library/react-native';

const mockSaved: unknown[] = [];
jest.mock('../themeStore', () => ({
  loadLook: () => ({ theme: 'system', colorTheme: 'azayn' }),
  saveLook: (look: unknown) => { mockSaved.push(look); },
}));

import { ThemePicker } from '../ThemePicker';
import { ThemeProvider } from '../ThemeProvider';

const option = (name: string) => screen.getByRole('button', { name });

test('shows the three choices with Follow phone selected', async () => {
  await render(<ThemePicker />, { wrapper: ThemeProvider });
  expect(screen.getByText('Theme')).toBeTruthy();
  expect(option('Follow phone')).toBeSelected();
  expect(option('Light')).not.toBeSelected();
  expect(option('Dark')).not.toBeSelected();
});

test('choosing Dark selects it and saves it', async () => {
  await render(<ThemePicker />, { wrapper: ThemeProvider });
  await fireEvent.press(option('Dark'));
  expect(option('Dark')).toBeSelected();
  expect(option('Follow phone')).not.toBeSelected();
  expect(mockSaved).toEqual([{ theme: 'dark', colorTheme: 'azayn' }]);
});
