import { Tabs } from 'expo-router';
import { BottomTabBar, type BottomTabItem } from '../../src/ui/BottomTabBar';
import { FloatingTabBar, TabBarSpaceProvider } from '../../src/ui/FloatingTabBar';
import { useTheme } from '../../src/ui/ThemeProvider';

type TabKey = 'index' | 'pockets' | 'report' | 'settings';

// Filled icon names: Azayn Health's bar shows the outline variant for inactive tabs and the filled one in the ball.
const ITEMS: readonly BottomTabItem<TabKey>[] = [
  { key: 'index', label: 'Expenses', icon: 'wallet' },
  { key: 'pockets', label: 'Pockets', icon: 'albums' },
  { key: 'report', label: 'Report', icon: 'bar-chart' },
  { key: 'settings', label: 'Settings', icon: 'settings' },
];

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <TabBarSpaceProvider>
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}
      tabBar={({ state, navigateToTab }) => (
        <FloatingTabBar>
        <BottomTabBar
          items={ITEMS}
          active={state.routes[state.index].name as TabKey}
          onSelect={(name) => {
            const route = state.routes.find((r) => r.name === name);
            if (route) navigateToTab(route.key);
          }}
        />
        </FloatingTabBar>
      )}
    >
      <Tabs.Screen name="index" options={{ title: 'Expenses' }} />
      <Tabs.Screen name="pockets" options={{ title: 'Pockets' }} />
      <Tabs.Screen name="report" options={{ title: 'Report' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
    </TabBarSpaceProvider>
  );
}
