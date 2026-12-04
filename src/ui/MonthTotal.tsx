import { StyleSheet, View } from 'react-native';
import { monthKey } from '../domain/dates';
import { formatCents } from '../domain/money';
import { spaceReport } from '../domain/report';
import type { Expense, Space } from '../domain/types';
import { fontSize, spacing } from './look/metrics';
import { change, monthOnly } from './monthText';
import { Text } from './Text';
import { makeStyles } from './ThemeProvider';

/** This month's spending in the space on screen, big, with the change from last month (same maths as Report). */
export function MonthTotal({ expenses, space, uid, today }: { expenses: Expense[]; space: Space; uid: string; today: string }) {
  const styles = useStyles();
  const month = monthKey(today);
  const r = spaceReport(expenses, month, space, uid);
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{monthOnly(month)}</Text>
      <Text style={styles.total}>{formatCents(r.totalCents)}</Text>
      <Text style={styles.detail}>{change(r.totalCents, r.previousCents)}</Text>
    </View>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  wrap: { gap: 2, paddingVertical: spacing.sm, marginBottom: spacing.sm },
  label: { color: c.textSecondary, fontSize: fontSize.xs, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1.2 },
  total: { color: c.textPrimary, fontSize: 40, fontWeight: '800', letterSpacing: -0.5 },
  detail: { color: c.textSecondary, fontSize: fontSize.sm },
}));
