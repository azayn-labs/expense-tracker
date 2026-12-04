import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { FontGate } from '../src/ui/FontGate';
import { SessionProvider } from '../src/ui/SessionProvider';
import { ThemeProvider, useTheme } from '../src/ui/ThemeProvider';

function Screens() {
  const { colors, scheme } = useTheme();
  return (
    <SessionProvider>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{
        headerStyle: { backgroundColor: colors.navy },
        headerTintColor: colors.onNavy,
        contentStyle: { backgroundColor: colors.background },
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="expense/[id]" options={{ title: 'Expense' }} />
        <Stack.Screen name="deleted" options={{ title: 'Recently deleted' }} />
      </Stack>
    </SessionProvider>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <FontGate>
        <Screens />
      </FontGate>
    </ThemeProvider>
  );
}
