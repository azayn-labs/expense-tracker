import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold, useFonts } from '@expo-google-fonts/inter';
import { View } from 'react-native';
import { useTheme } from './ThemeProvider';

/** Shows only the theme's background until Inter has loaded, so text never flashes in another font. */
export function FontGate({ children }: { children: React.ReactNode }) {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold });
  const { colors } = useTheme();
  // A font that fails to load must not lock the family out of the app: fall back to the system font.
  if (!loaded && !error) return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  return <>{children}</>;
}
