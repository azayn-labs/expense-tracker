import { fireEvent, render, screen } from '@testing-library/react-native';

const mockSaved: unknown[] = [];
jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'light', colorTheme: 'azayn' }), saveLook: (p: unknown) => { mockSaved.push(p); } }));

import { SpaceProvider } from '../SpaceProvider';
import { SpaceToggle } from '../SpaceToggle';
import { ThemeProvider } from '../ThemeProvider';

test('shows the current space as an icon, and one tap switches to the other', async () => {
  await render(<ThemeProvider><SpaceProvider hasFamily><SpaceToggle /></SpaceProvider></ThemeProvider>);
  const toggle = screen.getByRole('button', { name: 'Space: Family. Switch to Personal' });
  expect(screen.getByTestId('icon-people')).toBeTruthy();
  await fireEvent.press(toggle);
  expect(screen.getByRole('button', { name: 'Space: Personal. Switch to Family' })).toBeTruthy();
  expect(screen.getByTestId('icon-person')).toBeTruthy();
  expect(mockSaved).toEqual([{ space: 'personal' }]);
});
