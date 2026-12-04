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
      {/* Every screen draws its own title over the aurora (src/ui/Screen.tsx), as Azayn Health does. */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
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
