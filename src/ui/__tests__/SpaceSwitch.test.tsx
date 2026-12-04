import { fireEvent, render, screen } from '@testing-library/react-native';

const mockSaved: unknown[] = [];
jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'light', colorTheme: 'azayn' }), saveLook: (p: unknown) => { mockSaved.push(p); } }));

import { SpaceProvider } from '../SpaceProvider';
import { SpaceSwitch } from '../SpaceSwitch';
import { ThemeProvider } from '../ThemeProvider';

test('shows both spaces with the current one selected, and switches', async () => {
  await render(<ThemeProvider><SpaceProvider hasFamily><SpaceSwitch /></SpaceProvider></ThemeProvider>);
  expect(screen.getByRole('button', { name: 'Family' })).toBeSelected();
  expect(screen.getByRole('button', { name: 'Personal' })).not.toBeSelected();
  await fireEvent.press(screen.getByRole('button', { name: 'Personal' }));
  expect(screen.getByRole('button', { name: 'Personal' })).toBeSelected();
  expect(mockSaved).toEqual([{ space: 'personal' }]);
});
