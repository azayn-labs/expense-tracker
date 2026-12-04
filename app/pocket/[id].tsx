import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { monthKey, todayLocal } from '../../src/domain/dates';
import { formatCents } from '../../src/domain/money';
import { activity, balance, canManage, frequency, goalPlan, monthSpent, type Entry, type GoalPlan } from '../../src/domain/pockets';
import type { IconName } from '../../src/ui/categoryIcons';
import { panelStyle } from '../../src/ui/controls';
import { ExpenseRow } from '../../src/ui/ExpenseRow';
import { fontSize, radius, spacing } from '../../src/ui/look/metrics';
import { pocketLine, ProgressBar } from '../../src/ui/PocketCard';
import { entryLabel, frequencyLine } from '../../src/ui/pocketText';
import { Screen } from '../../src/ui/Screen';
import { useSession } from '../../src/ui/SessionProvider';
import { Text } from '../../src/ui/Text';
import { column } from '../../src/ui/theme';
import { makeStyles, useTheme } from '../../src/ui/ThemeProvider';
import { useConfirm } from '../../src/ui/useConfirm';

const SIGNED: Record<Entry['kind'], 1 | -1> = { income: 1, transferIn: 1, correction: 1, transferOut: -1 };

function planText(plan: GoalPlan): string {
  if (plan.state === 'reached') return 'Goal reached';
  if (plan.state === 'overdue') return `The goal date has passed; ${formatCents(plan.missingCents)} still missing`;
  return `${formatCents(plan.perMonthCents)} a month needed (${plan.months} month${plan.months === 1 ? '' : 's'} left)`;
}

function Action({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
      <View style={styles.actionIcon}><Ionicons name={icon} size={20} color={colors.primary} /></View>
      <Text style={styles.actionLabel} numberOfLines={2}>{label}</Text>
    </Pressable>
  );
}

export default function PocketScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { uid, family, members, pockets, entries, expenses, deleteEntry } = useSession();
  const { confirm, sheet } = useConfirm();
  const pocket = pockets.find((p) => p.id === id);
  if (!pocket) {
    return (
      <Screen title="Pocket" back>
        <Text style={styles.missing}>This pocket is not in the space on screen. Switch spaces to see it.</Text>
      </Screen>
    );
  }

  const today = todayLocal(new Date());
  const held = balance(pocket.id, entries, expenses);
  const spent = monthSpent(pocket.id, expenses, monthKey(today));
  const line = pocketLine(pocket, held, spent);
  const plan = pocket.kind === 'savings' && pocket.goalCents ? goalPlan(pocket.goalCents, held, pocket.goalDate, today) : null;
  const items = activity(pocket.id, entries, expenses);
  const money = (mode: string) => router.push({ pathname: '/pocket/transfer', params: { pocketId: pocket.id, mode } });

  const askDelete = async (entry: Entry) => {
    const transfer = entry.transferId !== undefined;
    const yes = await confirm({
      title: transfer ? 'Delete this transfer?' : 'Delete this entry?',
      message: transfer ? 'Both sides of the transfer are deleted.' : undefined,
      action: 'Delete', icon: 'trash-outline', destructive: true,
    });
    if (yes) deleteEntry(entry);
  };

  const header = (
    <View style={styles.header}>
      <View style={styles.summary}>
        <Text style={styles.label}>{pocket.kind === 'savings' ? 'Saved' : 'In this pocket'}</Text>
        <Text style={[styles.balance, held < 0 && styles.negative]}>{formatCents(held)}</Text>
        {line && <Text style={styles.line}>{line}</Text>}
        {pocket.kind === 'spending' && pocket.monthlyLimitCents ? <ProgressBar used={spent} of={pocket.monthlyLimitCents} warn /> : null}
        {pocket.kind === 'savings' && pocket.goalCents ? <ProgressBar used={held} of={pocket.goalCents} warn={false} /> : null}
        {plan && <Text style={[styles.line, plan.state === 'overdue' && styles.negative]}>{planText(plan)}</Text>}
        {pocket.kind === 'spending' && <Text style={styles.small}>{frequencyLine(frequency(pocket.id, expenses, today))}</Text>}
        {pocket.archived && <Text style={styles.small}>Archived</Text>}
      </View>
      {!pocket.archived && (
        <View style={styles.actions}>
          <Action icon="add-circle-outline" label="Add money" onPress={() => money('income')} />
          <Action icon="swap-horizontal-outline" label="Transfer" onPress={() => money('transfer')} />
          <Action icon="create-outline" label="Correct balance" onPress={() => money('correct')} />
          <Action icon="receipt-outline" label="Add expense" onPress={() => router.push({ pathname: '/expense/[id]', params: { id: 'new', pocketId: pocket.id } })} />
        </View>
      )}
      {items.length === 0 && <Text style={styles.small}>Nothing has gone in or out yet.</Text>}
    </View>
  );

  return (
    <Screen title={pocket.name} back right={canManage(pocket, uid, family?.ownerUid, members) ? (
      <Pressable accessibilityRole="button" accessibilityLabel="Edit pocket" hitSlop={12} style={styles.edit}
        onPress={() => router.push({ pathname: '/pocket/edit', params: { id: pocket.id } })}>
        <Ionicons name="settings-outline" size={20} color={colors.textPrimary} />
      </Pressable>
    ) : undefined}>
      <FlatList
        data={items}
        keyExtractor={(a) => `${a.type}/${a.item.id}`}
        contentContainerStyle={styles.list}
        ListHeaderComponent={header}
        renderItem={({ item: a }) => a.type === 'expense' ? (
          <ExpenseRow expense={a.item} hidePocket onPress={() => router.push({ pathname: '/expense/[id]', params: { id: a.item.id } })} />
        ) : (
          <View style={styles.entry}>
            <View style={styles.entryIcon}>
              <Ionicons name={a.item.transferId ? 'swap-horizontal-outline' : a.item.kind === 'correction' ? 'create-outline' : 'add-circle-outline'} size={20} color={colors.primary} />
            </View>
            <View style={styles.entryMain}>
              <Text style={styles.entryTitle} numberOfLines={1}>{a.item.note || entryLabel(a.item, entries, pockets)}</Text>
              <Text style={styles.small} numberOfLines={1}>{[a.item.date, a.item.note && a.item.note !== entryLabel(a.item, entries, pockets) ? entryLabel(a.item, entries, pockets) : null].filter(Boolean).join(' · ')}</Text>
              {a.item.pending && <Text style={styles.pending}>waiting to sync</Text>}
            </View>
            <Text style={styles.entryAmount}>
              {SIGNED[a.item.kind] * a.item.amountCents > 0 ? '+' : ''}{formatCents(SIGNED[a.item.kind] * a.item.amountCents)}
            </Text>
            {a.item.createdBy === uid && (
              <Pressable accessibilityRole="button" accessibilityLabel="Delete entry" hitSlop={10} onPress={() => askDelete(a.item)}>
                <Ionicons name="trash-outline" size={18} color={colors.textTertiary} />
              </Pressable>
            )}
          </View>
        )}
      />
      {sheet}
    </Screen>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  list: { ...column, padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xxl },
  header: { gap: spacing.lg, marginBottom: spacing.sm },
  summary: { ...panelStyle(c), padding: spacing.lg, gap: spacing.sm },
  label: { color: c.textSecondary, fontSize: fontSize.sm, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1.2 },
  balance: { color: c.textPrimary, fontSize: 40, fontWeight: '800', letterSpacing: -0.5 },
  negative: { color: c.error },
  line: { color: c.textSecondary, fontSize: fontSize.md },
  small: { color: c.textTertiary, fontSize: fontSize.sm },
  missing: { ...column, color: c.textSecondary, padding: spacing.lg, fontSize: fontSize.md },
  edit: {
    width: 38, height: 38, borderRadius: radius.pill, backgroundColor: c.surface,
    borderWidth: 1, borderColor: c.borderStrong, alignItems: 'center', justifyContent: 'center',
  },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1, alignItems: 'center', gap: spacing.xs },
  actionIcon: { width: 48, height: 48, borderRadius: radius.pill, backgroundColor: c.primaryTint, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { color: c.textPrimary, fontSize: fontSize.sm, fontWeight: '600', textAlign: 'center' },
  pressed: { opacity: 0.6 },
  entry: { ...panelStyle(c), flexDirection: 'row', gap: spacing.md, padding: spacing.md + 2, alignItems: 'center' },
  entryIcon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: c.primaryTint, alignItems: 'center', justifyContent: 'center' },
  entryMain: { flex: 1, gap: 3 },
  entryTitle: { color: c.textPrimary, fontSize: fontSize.lg, fontWeight: '600' },
  entryAmount: { color: c.textPrimary, fontSize: fontSize.lg, fontWeight: '700' },
  pending: { color: c.warning, fontSize: fontSize.sm },
}));
