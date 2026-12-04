import { router } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { formatCents } from '../../src/domain/money';
import { scheduleText, type Rule } from '../../src/domain/recurring';
import { Button } from '../../src/ui/controls';
import { fontSize, spacing } from '../../src/ui/look/metrics';
import { Screen } from '../../src/ui/Screen';
import { useSession } from '../../src/ui/SessionProvider';
import { SettingsGroup } from '../../src/ui/SettingsGroup';
import { SpacePanel, useSpaceReady } from '../../src/ui/SpacePanel';
import { Text } from '../../src/ui/Text';
import { column } from '../../src/ui/theme';
import { makeStyles } from '../../src/ui/ThemeProvider';

const ICON = { expense: 'receipt-outline', income: 'add-circle-outline', transfer: 'swap-horizontal-outline' } as const;

export default function Recurring() {
  const styles = useStyles();
  const { rules, stoppedRules, members, pockets, categories } = useSession();
  const ready = useSpaceReady();
  const nameOf = (r: Rule) => r.note
    || (r.kind === 'expense' ? categories.find((c) => c.id === r.categoryId)?.name : pockets.find((p) => p.id === r.pocketId)?.name)
    || 'Recurring payment';
  const status = (r: Rule) => {
    if (stoppedRules.some((s) => s.id === r.id)) return `Stopped: ${members.find((m) => m.uid === r.createdBy)?.name ?? 'its creator'} left the family`;
    if (!r.active) return 'Paused';
    return `${formatCents(r.amountCents)}${r.mode === 'variable' ? ' · variable' : ''}`;
  };

  return (
    <Screen title="Recurring" back spaces>
      {!ready ? <SpacePanel /> : (
        <ScrollView contentContainerStyle={styles.content}>
          {rules.length === 0 && (
            <Text style={styles.empty}>
              Rent, subscriptions, salary: add them once and they are booked on their day. Variable ones (electricity, say) wait for you
              to confirm the amount. You can also turn on Repeat when you add an expense.
            </Text>
          )}
          {rules.length > 0 && (
            <SettingsGroup items={[...rules].sort((a, b) => nameOf(a).localeCompare(nameOf(b))).map((r) => ({
              key: r.id, icon: ICON[r.kind], title: `${nameOf(r)} · ${scheduleText(r.schedule)}`, value: status(r),
              onPress: () => router.push({ pathname: '/recurring/edit', params: { id: r.id } }),
            }))} />
          )}
          <Button label="New recurring payment" icon="add" kind="secondary" onPress={() => router.push('/recurring/edit')} />
        </ScrollView>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  content: { ...column, padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  empty: { color: c.textSecondary, textAlign: 'center', marginVertical: spacing.xl, fontSize: fontSize.md, lineHeight: 21 },
}));
