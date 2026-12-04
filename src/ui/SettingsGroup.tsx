// Grouped settings rows after Azayn Health (healthu @ 26362f7): shared/ui/list-row.tsx in a card with dividers, as in
// features/user/profile/link-list-card.tsx. Azayn adds a summary value on the right, a red destructive row and
// button roles for screen readers.
import Ionicons from '@expo/vector-icons/Ionicons';
import { Fragment } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { IconName } from './categoryIcons';
import { panelStyle } from './controls';
import { fontSize, spacing } from './look/metrics';
import { Text } from './Text';
import { makeStyles, useTheme } from './ThemeProvider';

export interface SettingsItem {
  key: string;
  icon: IconName;
  title: string;
  /** A short summary on the right, e.g. member names or a count. */
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  /** Shown for rows that open a sub-page (default: when there is an onPress). */
  chevron?: boolean;
}

export function SettingsGroup({ title, items }: { title?: string; items: SettingsItem[] }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.group}>
      {title ? <Text style={styles.heading}>{title}</Text> : null}
      <View style={styles.card}>
        {items.map((item, index) => {
          const tint = item.destructive ? colors.error : colors.primary;
          const body = (
            <View style={styles.row}>
              <Ionicons name={item.icon} size={20} color={tint} />
              <Text style={[styles.title, item.destructive && { color: colors.error }]} numberOfLines={1}>{item.title}</Text>
              {item.value ? <Text style={styles.value} numberOfLines={1}>{item.value}</Text> : null}
              {(item.chevron ?? !!item.onPress) ? <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} /> : null}
            </View>
          );
          return (
            <Fragment key={item.key}>
              {index > 0 ? <View style={styles.divider} /> : null}
              {item.onPress ? (
                <Pressable accessibilityRole="button" accessibilityLabel={item.value ? `${item.title}, ${item.value}` : item.title}
                  onPress={item.onPress} style={({ pressed }) => [pressed && styles.pressed]}>
                  {body}
                </Pressable>
              ) : body}
            </Fragment>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  group: { gap: spacing.sm },
  heading: { color: c.textSecondary, fontSize: fontSize.xs, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1.2 },
  card: { ...panelStyle(c), paddingHorizontal: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  title: { flex: 1, color: c.textPrimary, fontSize: fontSize.md, fontWeight: '600' },
  value: { color: c.textTertiary, fontSize: fontSize.sm, maxWidth: '45%' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: c.border },
  pressed: { opacity: 0.6 },
}));
