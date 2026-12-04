// A screen as Azayn Health draws one (healthu @ 26362f7, shared/ui/screen-header.tsx + screen-background.tsx):
// the aurora ground, then an in-screen title row instead of a native header bar, so the wash runs behind the title.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fontSize, radius, spacing } from './look/metrics';
import { ScreenBackground } from './ScreenBackground';
import { SpaceToggle } from './SpaceToggle';
import { column } from './theme';
import { Text } from './Text';
import { makeStyles, useTheme } from './ThemeProvider';

/** `right`: a header button after the title (such as Edit). */
export function Screen({ title, back, spaces, right, children }: { title: string; back?: boolean; spaces?: boolean; right?: React.ReactNode; children: React.ReactNode }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScreenBackground style={{ paddingTop: insets.top }}>
      <View style={styles.header}>
        {back && (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} hitSlop={12} style={styles.back}>
            <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
          </Pressable>
        )}
        <Text accessibilityRole="header" style={styles.title} numberOfLines={1}>{title}</Text>
        {right}
        {spaces && <SpaceToggle />}
      </View>
      {children}
    </ScreenBackground>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  header: { ...column, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, marginTop: spacing.sm, marginBottom: spacing.sm, minHeight: 44 },
  back: {
    width: 38, height: 38, borderRadius: radius.pill, backgroundColor: c.surface,
    borderWidth: 1, borderColor: c.borderStrong, alignItems: 'center', justifyContent: 'center',
  },
  title: { flex: 1, color: c.textPrimary, fontSize: fontSize.xxl, fontWeight: '700', letterSpacing: -0.5 },
}));
