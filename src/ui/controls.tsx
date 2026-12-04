import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { IconName } from './categoryIcons';
import { makeStyles, useTheme } from './ThemeProvider';

interface ChipProps {
  label?: string;
  icon?: IconName;
  accessibilityLabel?: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export function Chip({ label, icon, accessibilityLabel, selected, disabled, onPress }: ChipProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const tint = selected ? colors.onPrimary : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      // Only icon-only chips (arrows) dim when disabled; disabled member chips must not look inactive.
      style={[styles.chip, selected && styles.selected, disabled && !label && styles.disabled]}
    >
      {icon && <Ionicons name={icon} size={18} color={tint} />}
      {label ? <Text style={[styles.chipText, selected && styles.selectedText]}>{label}</Text> : null}
    </Pressable>
  );
}

interface ButtonProps {
  label: string;
  icon?: IconName;
  onPress: () => void;
  disabled?: boolean;
  kind?: 'primary' | 'danger';
}

export function Button({ label, icon, onPress, disabled, kind = 'primary' }: ButtonProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const tint = kind === 'danger' ? colors.danger : colors.onPrimary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, kind === 'danger' && styles.dangerButton, disabled && styles.disabled]}
    >
      {icon && <Ionicons name={icon} size={20} color={tint} />}
      <Text style={[styles.buttonText, { color: tint }]}>{label}</Text>
    </Pressable>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.row}>{children}</View>
    </View>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 20, borderWidth: 1, borderColor: c.border, backgroundColor: c.card,
  },
  selected: { backgroundColor: c.violet, borderColor: c.violet },
  chipText: { color: c.text },
  selectedText: { color: c.onPrimary, fontWeight: '600' },
  button: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, backgroundColor: c.violet, borderRadius: 12, paddingVertical: 15 },
  dangerButton: { backgroundColor: 'transparent' },
  disabled: { opacity: 0.4 },
  buttonText: { fontWeight: '700', fontSize: 16 },
  section: { gap: 8 },
  title: { color: c.muted, fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
}));
