import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { DueItem } from '../domain/booking';
import { formatCents, parseAmount } from '../domain/money';
import { Button, inputStyle, panelStyle } from './controls';
import { fontSize, radius, spacing } from './look/metrics';
import { Text, TextInput } from './Text';
import { makeStyles, useTheme } from './ThemeProvider';
import { useConfirm } from './useConfirm';

const KIND_LABEL = { expense: 'Recurring expense', income: 'Recurring income', transfer: 'Recurring transfer' };
const editable = (cents: number) => `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')}`;
const titleOf = (item: DueItem) => item.rule.note || KIND_LABEL[item.rule.kind];

function DueCard({ item, onConfirm, onSkip }: { item: DueItem; onConfirm: (item: DueItem, cents: number) => void; onSkip: (item: DueItem) => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const { confirm, sheet } = useConfirm();
  const [adjusting, setAdjusting] = useState(false);
  const [amount, setAmount] = useState(editable(item.rule.amountCents));
  const cents = parseAmount(amount);
  const title = titleOf(item);
  const skip = async () => {
    const yes = await confirm({ title: 'Skip this payment?', message: `${title} on ${item.date} will not be booked.`, action: 'Skip', icon: 'play-skip-forward-outline' });
    if (yes) onSkip(item);
  };
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.icon}><Ionicons name="time-outline" size={20} color={colors.warning} /></View>
        <View style={styles.main}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          <Text style={styles.detail}>Due {item.date} · usually {formatCents(item.rule.amountCents)}</Text>
        </View>
      </View>
      {adjusting ? (
        <View style={styles.adjust}>
          <TextInput accessibilityLabel={`Amount for ${title}`} keyboardType="decimal-pad" autoFocus value={amount} onChangeText={setAmount}
            placeholderTextColor={colors.textTertiary} selectionColor={colors.primary} cursorColor={colors.primary} style={styles.input} />
          <Button label="Book" icon="checkmark" disabled={cents === null} onPress={() => cents !== null && onConfirm(item, cents)} />
        </View>
      ) : (
        <View style={styles.actions}>
          <View style={styles.action}><SmallButton label="Confirm" name={title} onPress={() => onConfirm(item, item.rule.amountCents)} primary /></View>
          <View style={styles.action}><SmallButton label="Adjust" name={title} onPress={() => setAdjusting(true)} /></View>
          <View style={styles.action}><SmallButton label="Skip" name={title} onPress={() => { void skip(); }} /></View>
        </View>
      )}
      {sheet}
    </View>
  );
}

/** A compact action whose spoken name says which payment it acts on ("Confirm Electricity"). */
function SmallButton({ label, name, onPress, primary }: { label: string; name: string; onPress: () => void; primary?: boolean }) {
  const styles = useStyles();
  return (
    <Text accessibilityRole="button" accessibilityLabel={`${label} ${name}`} onPress={onPress} style={[styles.small, primary && styles.smallPrimary]}>
      {label}
    </Text>
  );
}

/** Variable recurring payments waiting for the user: confirm the usual amount, adjust it, or skip this date. */
export function DueList({ items, onConfirm, onSkip }: { items: DueItem[]; onConfirm: (item: DueItem, cents: number) => void; onSkip: (item: DueItem) => void }) {
  const styles = useStyles();
  return (
    <View style={styles.list}>
      <Text style={styles.heading}>Due</Text>
      {items.map((item) => <DueCard key={`${item.rule.id}_${item.date}`} item={item} onConfirm={onConfirm} onSkip={onSkip} />)}
    </View>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  list: { gap: spacing.sm, marginBottom: spacing.lg },
  heading: { color: c.textSecondary, fontSize: fontSize.sm, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1.2 },
  card: { ...panelStyle(c), padding: spacing.md + 2, gap: spacing.md, borderColor: c.warning },
  top: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  icon: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: c.warningBg, alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1, gap: 3 },
  title: { color: c.textPrimary, fontSize: fontSize.lg, fontWeight: '600' },
  detail: { color: c.textTertiary, fontSize: fontSize.sm },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
  small: {
    textAlign: 'center', paddingVertical: spacing.sm, borderRadius: radius.pill, borderWidth: 1, borderColor: c.borderStrong,
    color: c.textPrimary, fontWeight: '600', fontSize: fontSize.md, overflow: 'hidden',
  },
  smallPrimary: { backgroundColor: c.primaryTint, borderColor: c.primary, color: c.primary },
  adjust: { gap: spacing.sm },
  input: inputStyle(c),
}));
