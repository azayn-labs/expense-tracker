import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PreviewProvider } from '../src/ui/PreviewProvider';
import { colors } from '../src/ui/theme';

export default function RootLayout() {
  return (
    <PreviewProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerStyle: { backgroundColor: colors.navy }, headerTintColor: '#fff' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="expense/[id]" options={{ title: 'Expense' }} />
        <Stack.Screen name="deleted" options={{ title: 'Recently deleted' }} />
      </Stack>
    </PreviewProvider>
  );
}
