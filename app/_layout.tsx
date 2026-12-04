import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { FontGate } from '../src/ui/FontGate';
import { SessionProvider } from '../src/ui/SessionProvider';
import { ThemeProvider, useTheme } from '../src/ui/ThemeProvider';

// Above the session and the font gate, so the sign-in and onboarding pages (which replace the session's
// children) get the right icons too.
function ThemedStatusBar() {
  const { scheme } = useTheme();
  return <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />;
}

function Screens() {
  const { colors } = useTheme();
  return (
    <SessionProvider>
      {/* Every screen draws its own title over the aurora (src/ui/Screen.tsx), as Azayn Health does. */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
    </SessionProvider>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <ThemedStatusBar />
      <FontGate>
        <Screens />
      </FontGate>
    </ThemeProvider>
  );
}
