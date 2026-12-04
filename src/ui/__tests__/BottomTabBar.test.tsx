import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

jest.mock('../themeStore', () => ({ loadLook: () => ({ theme: 'dark', colorTheme: 'orange' }), saveLook: jest.fn() }));

import { BottomTabBar } from '../BottomTabBar';
import { ThemeProvider } from '../ThemeProvider';

const items = [
  { key: 'index', label: 'Expenses', icon: 'wallet' },
  { key: 'report', label: 'Report', icon: 'bar-chart' },
  { key: 'settings', label: 'Settings', icon: 'settings' },
] as const;
const metrics = { frame: { x: 0, y: 0, width: 400, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

function renderBar(onSelect = jest.fn(), active: 'index' | 'report' | 'settings' = 'index') {
  return render(
    <SafeAreaProvider initialMetrics={metrics}><ThemeProvider>
      <BottomTabBar items={items} active={active} onSelect={onSelect} />
    </ThemeProvider></SafeAreaProvider>,
  );
}

test('every tab is a labelled tab, and the active one is selected', async () => {
  await renderBar(jest.fn(), 'report');
  expect(screen.getByRole('tab', { name: 'Expenses' })).not.toBeSelected();
  expect(screen.getByRole('tab', { name: 'Report' })).toBeSelected();
  expect(screen.getByRole('tab', { name: 'Settings' })).not.toBeSelected();
});

test('pressing a tab asks to go there', async () => {
  const onSelect = jest.fn();
  await renderBar(onSelect);
  await fireEvent.press(screen.getByRole('tab', { name: 'Settings' }));
  expect(onSelect).toHaveBeenCalledWith('settings');
});
