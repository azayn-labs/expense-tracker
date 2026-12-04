import { fireEvent, render, screen } from '@testing-library/react-native';
import { Button, Chip } from '../controls';
import { ThemeProvider } from '../ThemeProvider';

test('a button shows its icon beside the label', async () => {
  await render(<Button label="Delete" icon="trash-outline" onPress={jest.fn()} />, { wrapper: ThemeProvider });
  expect(screen.getByRole('button', { name: /Delete/ })).toBeTruthy();
  expect(screen.getByTestId('icon-trash-outline')).toBeTruthy();
});

test('an icon-only chip is found by its accessibility label', async () => {
  const onPress = jest.fn();
  await render(<Chip icon="chevron-back" accessibilityLabel="Previous month" selected={false} onPress={onPress} />, { wrapper: ThemeProvider });
  await fireEvent.press(screen.getByLabelText('Previous month'));
  expect(onPress).toHaveBeenCalled();
});
