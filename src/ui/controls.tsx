import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from './theme';

export function Chip({ label, selected, disabled, onPress }: { label: string; selected: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.chip, selected && styles.selected]}
    >
      <Text style={[styles.chipText, selected && styles.selectedText]}>{label}</Text>
    </Pressable>
  );
}

export function Button({ label, onPress, disabled, kind = 'primary' }: { label: string; onPress: () => void; disabled?: boolean; kind?: 'primary' | 'danger' }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, kind === 'danger' && styles.dangerButton, disabled && styles.disabled]}
    >
      <Text style={[styles.buttonText, kind === 'danger' && styles.dangerText]}>{label}</Text>
    </Pressable>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.row}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  selected: { backgroundColor: colors.violet, borderColor: colors.violet },
  chipText: { color: colors.text },
  selectedText: { color: '#fff', fontWeight: '600' },
  button: { backgroundColor: colors.violet, borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  dangerButton: { backgroundColor: 'transparent' },
  disabled: { opacity: 0.4 },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  dangerText: { color: colors.danger },
  section: { gap: 8 },
  title: { color: colors.muted, fontWeight: '600' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
});
