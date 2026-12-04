import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatCents } from '../domain/money';
import type { Expense } from '../domain/types';
import { categoryIcon, type IconName } from './categoryIcons';
import { useSession } from './SessionProvider';
import { makeStyles, useTheme } from './ThemeProvider';

export function ExpenseRow({ expense, onPress, action }: { expense: Expense; onPress: () => void; action?: { label: string; icon: IconName } }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { categories, members } = useSession();
  const category = categories.find((c) => c.id === expense.categoryId)?.name ?? expense.categoryId;
  const isPrivate = expense.visibility === 'private';
  const who = isPrivate ? 'Only me' : (members.find((m) => m.uid === expense.paidBy)?.name ?? 'Former member');
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      <View style={styles.icon}>
        <Ionicons name={categoryIcon(expense.categoryId)} size={22} color={colors.accent} />
      </View>
      <View style={styles.main}>
        <Text style={styles.title} numberOfLines={1}>{expense.note || category}</Text>
        <View style={styles.details}>
          {isPrivate && <Ionicons name="lock-closed-outline" size={13} color={colors.muted} />}
          <Text style={styles.detail} numberOfLines={1}>{[expense.date, category, who].join(' · ')}</Text>
        </View>
        {expense.pending && (
          <View style={styles.details}>
            <Ionicons name="cloud-upload-outline" size={13} color={colors.muted} />
            <Text style={styles.detail}>waiting to sync</Text>
          </View>
        )}
      </View>
      <View style={styles.end}>
        <Text style={styles.title}>{formatCents(expense.amountCents)}</Text>
        {action && (
          <View style={styles.details}>
            <Ionicons name={action.icon} size={15} color={colors.accent} />
            <Text style={styles.action}>{action.label}</Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, backgroundColor: c.card, borderRadius: 12, padding: 14, alignItems: 'center' },
  icon: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1, gap: 3 },
  details: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  end: { alignItems: 'flex-end', gap: 3 },
  title: { color: c.text, fontSize: 16, fontWeight: '600' },
  detail: { color: c.muted, fontSize: 13, flexShrink: 1 },
  action: { color: c.accent, fontWeight: '700' },
}));
