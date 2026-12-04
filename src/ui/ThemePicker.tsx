// Settings → Theme, after Azayn Health's appearance control and colour-theme picker (healthu @ 26362f7,
// shared/ui/segmented-tabs.tsx and features/user/profile/color-theme-picker.tsx), without plan tiers or previews.
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import { COLOR_THEMES, type ColorTheme } from './look/colorThemes';
import { fontSize, radius, spacing } from './look/metrics';
import { Text } from './Text';
import type { ThemePreference } from './theme';
import { makeStyles, useTheme } from './ThemeProvider';

const APPEARANCES: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];

export function ThemePicker() {
  const styles = useStyles();
  const { preference, setPreference, colorThemeId, setColorTheme } = useTheme();
  return (
    <View style={styles.root}>
      <Text style={styles.heading}>Appearance</Text>
      <View style={styles.segments}>
        {APPEARANCES.map((a) => {
          const selected = preference === a.value;
          return (
            <Pressable key={a.value} accessibilityRole="button" accessibilityState={{ selected }}
              onPress={() => setPreference(a.value)} style={[styles.segment, selected && styles.segmentSelected]}>
              <Text style={[styles.segmentLabel, selected && styles.segmentLabelSelected]}>{a.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.heading}>Colour theme</Text>
      <View style={styles.tiles}>
        {COLOR_THEMES.map((theme) => (
          <Tile key={theme.id} theme={theme} selected={theme.id === colorThemeId} onPress={() => setColorTheme(theme.id)} />
        ))}
      </View>
    </View>
  );
}

function Tile({ theme, selected, onPress }: { theme: ColorTheme; selected: boolean; onPress: () => void }) {
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  // Each tile previews its own theme in the current appearance: a progress bar and a button, as in Health.
  const own = theme[scheme];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={theme.name} accessibilityState={{ selected }}
      onPress={onPress} style={[styles.tile, selected && styles.tileSelected]}>
      <View style={[styles.preview, { backgroundColor: own.colors.background, borderColor: own.colors.border }]}>
        <View style={[styles.track, { backgroundColor: own.colors.surface3 }]}>
          <LinearGradient colors={own.progress} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.progress} />
        </View>
        <LinearGradient colors={own.action} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.button} />
      </View>
      <View style={styles.tileFooter}>
        <Text style={styles.tileName}>{theme.name}</Text>
        {selected && <Ionicons name="checkmark-circle" size={18} color={colors.primary} />}
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  root: { gap: spacing.sm },
  heading: { color: c.textSecondary, fontSize: fontSize.xs, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1.2, marginTop: spacing.sm },
  segments: { flexDirection: 'row', padding: 4, gap: 4, borderRadius: radius.pill, backgroundColor: c.controlGlass, borderWidth: 1, borderColor: c.border },
  segment: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.pill },
  segmentSelected: { backgroundColor: c.surface3, borderWidth: 1, borderColor: c.borderStrong },
  segmentLabel: { color: c.textSecondary, fontSize: fontSize.md, fontWeight: '500' },
  segmentLabelSelected: { color: c.textPrimary, fontWeight: '600' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: { width: '48%', flexGrow: 1, padding: spacing.sm, gap: spacing.sm, borderRadius: radius.lg, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  tileSelected: { borderColor: c.primary, borderWidth: 1.5 },
  preview: { borderRadius: radius.md, borderWidth: 1, padding: spacing.sm, gap: spacing.sm },
  track: { height: 5, borderRadius: radius.pill, overflow: 'hidden' },
  progress: { width: '65%', height: 5, borderRadius: radius.pill },
  button: { height: 12, borderRadius: radius.pill },
  tileFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 },
  tileName: { color: c.textPrimary, fontSize: fontSize.md, fontWeight: '600' },
}));
