// Buttons, chips, sections and field/panel styles after Azayn Health's shared/ui (healthu @ 26362f7):
// action-button.tsx, chip.tsx, text-field.tsx and panel.tsx.
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import type { IconName } from './categoryIcons';
import { fontSize, radius, spacing } from './look/metrics';
import { Text } from './Text';
import { makeStyles, useTheme, type Palette } from './ThemeProvider';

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
  const tint = selected ? colors.primary : colors.textSecondary; // icon; the label is textPrimary when selected
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      // Only icon-only chips (arrows) dim when disabled; disabled member chips must not look inactive.
      style={[styles.chip, selected && styles.chipSelected, disabled && !label && styles.disabled]}
    >
      {icon && <Ionicons name={icon} size={17} color={tint} />}
      {label ? <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]}>{label}</Text> : null}
    </Pressable>
  );
}

// Two stops because LinearGradient needs at least two; both transparent, so it draws nothing. Health keeps one
// gradient mounted for every variant: swapping it in and out blanked buttons on Android's new architecture.
const TRANSPARENT = ['transparent', 'transparent'] as const;

interface ButtonProps {
  label: string;
  icon?: IconName;
  onPress: () => void;
  disabled?: boolean;
  kind?: 'primary' | 'secondary' | 'danger';
}

export function Button({ label, icon, onPress, disabled, kind = 'primary' }: ButtonProps) {
  const styles = useStyles();
  const { colors, action } = useTheme();
  const tint = kind === 'primary' ? colors.onAction : kind === 'danger' ? colors.error : colors.textPrimary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        kind === 'secondary' && styles.secondary,
        kind === 'danger' && styles.danger,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <LinearGradient
        colors={kind === 'primary' ? action : TRANSPARENT}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.fill, kind === 'primary' ? styles.primaryEdge : styles.plainEdge]}
      >
        {icon && <Ionicons name={icon} size={17} color={tint} />}
        <Text style={[styles.buttonLabel, { color: tint }]}>{label}</Text>
      </LinearGradient>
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

/** Azayn Health's text field box. */
export const inputStyle = (c: Palette) => ({
  borderWidth: 1,
  borderColor: c.borderStrong,
  borderRadius: radius.md,
  paddingHorizontal: spacing.lg,
  paddingVertical: spacing.md,
  color: c.textPrimary,
  backgroundColor: c.inputGlass,
  fontSize: fontSize.lg,
  fontWeight: '500' as const,
});

/** The refund switch: each knob at least 3:1 against its track in every theme (azaynPairs.test.ts). Health's own
 * colours put Mono's "on" knob on a track of nearly the same colour. */
export const switchColors = (c: Palette) => ({
  trackOn: c.primary,
  thumbOn: c.background,
  trackOff: c.surface3,
  thumbOff: c.textSecondary,
});

/** Azayn Health's solid panel: surface, hairline border, rounded. */
export const panelStyle = (c: Palette) => ({
  backgroundColor: c.surface,
  borderWidth: 1,
  borderColor: c.border,
  borderRadius: radius.lg,
});

const useStyles = makeStyles((c) => StyleSheet.create({
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingVertical: spacing.sm, paddingHorizontal: spacing.md + 2,
    borderRadius: radius.pill, borderWidth: 1, borderColor: c.borderStrong, backgroundColor: c.controlGlass,
  },
  chipSelected: { borderColor: c.primary, backgroundColor: c.primaryTint },
  chipLabel: { color: c.textSecondary, fontSize: fontSize.md, fontWeight: '500' },
  // Health uses `primary` here; on the tint that is only 3.7:1 in Azayn Blue light (azaynPairs.test.ts).
  chipLabelSelected: { color: c.textPrimary, fontWeight: '600' },
  button: { overflow: 'hidden', borderRadius: radius.lg },
  secondary: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.borderStrong },
  danger: { backgroundColor: c.errorBg, borderWidth: 1, borderColor: c.error },
  fill: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    minHeight: 48, paddingHorizontal: 20, borderRadius: radius.lg, borderWidth: 1,
  },
  primaryEdge: { borderColor: 'rgba(255, 255, 255, 0.22)' },
  plainEdge: { borderColor: 'transparent' },
  buttonLabel: { fontSize: 15, fontWeight: '600', textAlign: 'center', letterSpacing: 0.3 },
  disabled: { opacity: 0.5 },
  pressed: { transform: [{ scale: 0.97 }] },
  section: { gap: spacing.sm },
  // On the ground (and the aurora), textTertiary drops to 4.3:1 in Azayn Blue light; textSecondary holds 4.5:1.
  title: { color: c.textSecondary, fontSize: fontSize.xs, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1.2 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
}));
