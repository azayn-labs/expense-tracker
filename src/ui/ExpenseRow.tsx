import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatCents } from '../domain/money';
import type { Expense } from '../domain/types';
import { categoryIcon, type IconName } from './categoryIcons';
import { panelStyle } from './controls';
import { fontSize, radius, spacing } from './look/metrics';
import { useSession } from './SessionProvider';
import { Text } from './Text';
import { makeStyles, useTheme } from './ThemeProvider';

/** `hidePocket`: on the pocket's own screen its name would only repeat. */
export function ExpenseRow({ expense, onPress, action, hidePocket }: { expense: Expense; onPress: () => void; action?: { label: string; icon: IconName }; hidePocket?: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { categories, members, pockets } = useSession();
  const category = categories.find((c) => c.id === expense.categoryId)?.name ?? expense.categoryId;
  const pocket = expense.pocketId && !hidePocket ? pockets.find((p) => p.id === expense.pocketId)?.name : undefined;
  const isPrivate = expense.visibility === 'private';
  const who = isPrivate ? 'Only me' : (members.find((m) => m.uid === expense.paidBy)?.name ?? 'Former member');
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {/* Health's icon well: the accent at low alpha behind the glyph. */}
      <View style={styles.icon}>
        <Ionicons name={categoryIcon(expense.categoryId)} size={20} color={colors.primary} />
      </View>
      <View style={styles.main}>
        <Text style={styles.title} numberOfLines={1}>{expense.note || category}</Text>
        <View style={styles.details}>
          {isPrivate && <Ionicons name="lock-closed-outline" size={13} color={colors.textTertiary} />}
          <Text style={styles.detail} numberOfLines={1}>{[expense.date, category, pocket, who].filter(Boolean).join(' · ')}</Text>
        </View>
        {expense.pending && (
          <View style={styles.details}>
            <Ionicons name="cloud-upload-outline" size={13} color={colors.warning} />
            <Text style={styles.pending}>waiting to sync</Text>
          </View>
        )}
      </View>
      <View style={styles.end}>
        <Text style={styles.amount}>{formatCents(expense.amountCents)}</Text>
        {action && (
          <View style={styles.details}>
            <Ionicons name={action.icon} size={15} color={colors.primary} />
            <Text style={styles.action}>{action.label}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  row: { ...panelStyle(c), flexDirection: 'row', gap: spacing.md, padding: spacing.md + 2, alignItems: 'center' },
  pressed: { backgroundColor: c.surface2 },
  icon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: c.primaryTint, alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1, gap: 3 },
  details: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  end: { alignItems: 'flex-end', gap: 3 },
  title: { color: c.textPrimary, fontSize: fontSize.lg, fontWeight: '600' },
  amount: { color: c.textPrimary, fontSize: fontSize.lg, fontWeight: '700' },
  detail: { color: c.textTertiary, fontSize: fontSize.sm, flexShrink: 1 },
  pending: { color: c.warning, fontSize: fontSize.sm },
  action: { color: c.primary, fontWeight: '600', fontSize: fontSize.md },
}));
