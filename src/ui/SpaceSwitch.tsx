// Family | Personal, in Azayn Health's segmented look (the same control as Settings → Appearance).
import { Pressable, StyleSheet, View } from 'react-native';
import type { Space } from '../domain/types';
import { fontSize, radius, spacing } from './look/metrics';
import { useSpace } from './SpaceProvider';
import { Text } from './Text';
import { column } from './theme';
import { makeStyles } from './ThemeProvider';

const OPTIONS: { value: Space; label: string }[] = [
  { value: 'family', label: 'Family' },
  { value: 'personal', label: 'Personal' },
];

export function SpaceSwitch() {
  const styles = useStyles();
  const { space, setSpace } = useSpace();
  return (
    <View style={styles.segments}>
      {OPTIONS.map((o) => {
        const selected = space === o.value;
        return (
          <Pressable key={o.value} accessibilityRole="button" accessibilityLabel={o.label} accessibilityState={{ selected }}
            onPress={() => setSpace(o.value)} style={[styles.segment, selected && styles.segmentSelected]}>
            <Text style={[styles.label, selected && styles.labelSelected]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  segments: {
    ...column, flexDirection: 'row', padding: 4, gap: 4, marginHorizontal: spacing.lg, marginBottom: spacing.sm,
    borderRadius: radius.pill, backgroundColor: c.controlGlass, borderWidth: 1, borderColor: c.border,
  },
  segment: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.pill },
  segmentSelected: { backgroundColor: c.surface3, borderWidth: 1, borderColor: c.borderStrong },
  label: { color: c.textSecondary, fontSize: fontSize.md, fontWeight: '500' },
  labelSelected: { color: c.textPrimary, fontWeight: '600' },
}));
