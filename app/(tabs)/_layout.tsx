import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { colors } from '../../src/ui/theme';

const icon = (name: React.ComponentProps<typeof Ionicons>['name']) =>
  function TabIcon({ color, size }: { color: unknown; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  };

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerStyle: { backgroundColor: colors.navy }, headerTintColor: '#fff', tabBarActiveTintColor: colors.violet }}>
      <Tabs.Screen name="index" options={{ title: 'Expenses', tabBarIcon: icon('wallet-outline') }} />
      <Tabs.Screen name="report" options={{ title: 'Report', tabBarIcon: icon('bar-chart-outline') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: icon('settings-outline') }} />
    </Tabs>
  );
}
