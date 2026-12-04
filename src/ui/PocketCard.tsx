import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';
import { monthKey } from '../domain/dates';
import { formatCents } from '../domain/money';
import { balance, monthSpent, type Entry, type Pocket } from '../domain/pockets';
import type { Expense } from '../domain/types';
import { panelStyle } from './controls';
import { fontSize, radius, spacing } from './look/metrics';
import { Text } from './Text';
import { makeStyles, useTheme, type Palette } from './ThemeProvider';

/** Share of a limit or goal used, 0–100, and its colour: amber from 80 %, red from 100 % (spending only). */
function progress(used: number, of: number, warn: boolean, c: Palette) {
  const share = of > 0 ? used / of : 0;
  const color = !warn ? c.primary : share >= 1 ? c.error : share >= 0.8 ? c.warning : c.primary;
  return { width: `${Math.round(Math.min(Math.max(share, 0), 1) * 100)}%` as const, color };
}

export function ProgressBar({ used, of, warn }: { used: number; of: number; warn: boolean }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { width, color } = progress(used, of, warn, colors);
  return (
    <View style={styles.track}>
      <View testID="pocket-bar-fill" style={[styles.fill, { width, backgroundColor: color }]} />
    </View>
  );
}

/** What the pocket's line says about its limit or goal. */
export function pocketLine(pocket: Pocket, balanceCents: number, spentCents: number): string | null {
  if (pocket.kind === 'savings') return pocket.goalCents ? `of ${formatCents(pocket.goalCents)} goal` : null;
  if (!pocket.monthlyLimitCents) return `${formatCents(spentCents)} spent this month`;
  const left = pocket.monthlyLimitCents - spentCents;
  return left >= 0
    ? `${formatCents(left)} left of ${formatCents(pocket.monthlyLimitCents)} this month`
    : `${formatCents(-left)} over ${formatCents(pocket.monthlyLimitCents)} this month`;
}

interface Props { pocket: Pocket; entries: Entry[]; expenses: Expense[]; today: string; onPress: () => void }

export function PocketCard({ pocket, entries, expenses, today, onPress }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const held = balance(pocket.id, entries, expenses);
  const spent = monthSpent(pocket.id, expenses, monthKey(today));
  const line = pocketLine(pocket, held, spent);
  const bar = pocket.kind === 'savings'
    ? (pocket.goalCents ? { used: held, of: pocket.goalCents, warn: false } : null)
    : (pocket.monthlyLimitCents ? { used: spent, of: pocket.monthlyLimitCents, warn: true } : null);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={pocket.name} onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.top}>
        <View style={styles.icon}>
          <Ionicons name={pocket.kind === 'savings' ? 'trophy-outline' : 'albums-outline'} size={20} color={colors.primary} />
        </View>
        <Text style={styles.name} numberOfLines={1}>{pocket.name}</Text>
        <Text style={[styles.balance, held < 0 && styles.negative]}>{formatCents(held)}</Text>
      </View>
      {line && <Text style={styles.line}>{line}</Text>}
      {bar && <ProgressBar {...bar} />}
    </Pressable>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  card: { ...panelStyle(c), padding: spacing.md + 2, gap: spacing.sm },
  pressed: { backgroundColor: c.surface2 },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: c.primaryTint, alignItems: 'center', justifyContent: 'center' },
  name: { flex: 1, color: c.textPrimary, fontSize: fontSize.lg, fontWeight: '600' },
  balance: { color: c.textPrimary, fontSize: fontSize.lg, fontWeight: '700' },
  negative: { color: c.error },
  line: { color: c.textSecondary, fontSize: fontSize.sm },
  track: { height: 6, borderRadius: radius.pill, backgroundColor: c.surface2, overflow: 'hidden' },
  fill: { height: 6, borderRadius: radius.pill },
}));
