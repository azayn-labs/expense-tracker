import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatCents } from '../domain/money';
import type { Expense } from '../domain/types';
import { useSession } from './SessionProvider';
import { colors } from './theme';

export function ExpenseRow({ expense, onPress, action }: { expense: Expense; onPress: () => void; action?: string }) {
  const { categories, members } = useSession();
  const category = categories.find((c) => c.id === expense.categoryId)?.name ?? expense.categoryId;
  const who = expense.visibility === 'private'
    ? 'Only me'
    : (members.find((m) => m.uid === expense.paidBy)?.name ?? 'Former member');
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      <View style={styles.main}>
        <Text style={styles.title} numberOfLines={1}>{expense.note || category}</Text>
        <Text style={styles.detail} numberOfLines={1}>
          {[expense.date, category, who, expense.pending ? 'waiting to sync' : null].filter(Boolean).join(' · ')}
        </Text>
      </View>
      <View style={styles.end}>
        <Text style={styles.title}>{formatCents(expense.amountCents)}</Text>
        {action && <Text style={styles.action}>{action}</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, backgroundColor: colors.card, borderRadius: 12, padding: 14, alignItems: 'center' },
  main: { flex: 1, gap: 3 },
  end: { alignItems: 'flex-end', gap: 3 },
  title: { color: colors.text, fontSize: 16, fontWeight: '600' },
  detail: { color: colors.muted, fontSize: 13 },
  action: { color: colors.violet, fontWeight: '700' },
});
