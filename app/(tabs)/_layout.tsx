import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { IconName } from '../../src/ui/categoryIcons';
import { fonts } from '../../src/ui/look/metrics';
import { useTheme } from '../../src/ui/ThemeProvider';

const icon = (name: IconName) =>
  function TabIcon({ color, size }: { color: unknown; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  };

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs screenOptions={{
      headerShown: false,
      sceneStyle: { backgroundColor: colors.background },
      tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.textTertiary,
      tabBarLabelStyle: { fontFamily: fonts.medium },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Expenses', tabBarIcon: icon('wallet-outline') }} />
      <Tabs.Screen name="report" options={{ title: 'Report', tabBarIcon: icon('bar-chart-outline') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: icon('settings-outline') }} />
    </Tabs>
  );
}
