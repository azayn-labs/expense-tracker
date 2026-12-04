import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { addDays } from '../domain/dates';
import type { ExpenseInput } from '../domain/documents';
import { parseAmount } from '../domain/money';
import type { Pocket } from '../domain/pockets';
import { repeatSchedule, scheduleText, type RuleMode } from '../domain/recurring';
import { spaceOf, visibilityOf, type Category, type Expense, type Member, type Space } from '../domain/types';
import { Button, Chip, inputStyle, Section } from './controls';
import { categoryIcon } from './categoryIcons';
import { fontSize, radius, spacing } from './look/metrics';
import { Text, TextInput } from './Text';
import { column } from './theme';
import { makeStyles, useTheme } from './ThemeProvider';

export interface Repeat { every: 'month' | 'week' | 'year'; mode: RuleMode }
const EVERY = ['month', 'week', 'year'] as const;

interface Props {
  /** The space on screen: a new expense is saved there; an existing one stays in its own. */
  space: Space;
  initial?: Expense;
  uid: string;
  today: string;
  lastCategoryId?: string;
  members: Member[];
  categories: Category[];
  /** The space's pockets, archived included (an archived one already on the expense still shows). */
  pockets?: Pocket[];
  /** Opened from a pocket: that pocket is chosen. */
  presetPocketId?: string;
  /** A rule already repeats this expense (made with Repeat): it is not offered again. */
  repeating?: boolean;
  /** `repeat` is set when the user turned Repeat on: the expense then also becomes a recurring rule. */
  onSave: (input: ExpenseInput, repeat?: Repeat) => void;
  onDelete?: () => void;
  onMove?: (to: Space) => void;
  /** False without an active family: there is nowhere to move a personal expense to. */
  canMoveToFamily?: boolean;
}

const editableAmount = (cents: number) => `${Math.floor(Math.abs(cents) / 100)},${String(Math.abs(cents) % 100).padStart(2, '0')}`;

export function ExpenseForm({ space, initial, uid, today, lastCategoryId, members, categories, pockets = [], presetPocketId, repeating = false, onSave, onDelete, onMove, canMoveToFamily = true }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const readOnly = initial !== undefined && initial.createdBy !== uid;
  const [amount, setAmount] = useState(initial ? editableAmount(initial.amountCents) : '');
  const [refund, setRefund] = useState(initial ? initial.amountCents < 0 : false);
  const [date, setDate] = useState(initial?.date ?? today);
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? lastCategoryId ?? categories[0]?.id ?? 'other');
  const [note, setNote] = useState(initial?.note ?? '');
  const [pocketId, setPocketId] = useState<string | null>(initial?.pocketId ?? presetPocketId ?? null);
  const [every, setEvery] = useState<Repeat['every'] | null>(null);
  const [repeatMode, setRepeatMode] = useState<RuleMode>('fixed');
  const [paidBy, setPaidBy] = useState(initial?.paidBy ?? uid);
  const visibility = initial?.visibility ?? visibilityOf(space);
  const [confirmMove, setConfirmMove] = useState(false);

  const cents = parseAmount(amount);
  // A refund, someone else's expense, or one a rule booked ({rule}_{date}) cannot repeat.
  const canRepeat = !readOnly && !refund && !repeating && !(initial?.id.includes('_') ?? false);
  const save = () => {
    if (cents === null) return;
    onSave({
      amountCents: refund ? -cents : cents,
      date, categoryId, note: note.trim(),
      paidBy: visibility === 'private' ? uid : paidBy,
      visibility,
      pocketId,
    }, canRepeat && every ? { every, mode: repeatMode } : undefined);
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {readOnly && <Text style={styles.notice}>Only the person who added this expense can change it.</Text>}
        {!initial && <Text style={styles.destination}>Saving to {space === 'family' ? 'Family' : 'Personal'}</Text>}
        <View style={styles.amountRow}>
          {refund && <Text style={[styles.minus, styles.negative]}>−</Text>}
          <TextInput
            accessibilityLabel="Amount"
            autoFocus={!initial}
            keyboardType="decimal-pad"
            editable={!readOnly}
            value={amount}
            onChangeText={setAmount}
            placeholder="0,00"
            placeholderTextColor={colors.textTertiary}
            selectionColor={colors.primary}
            cursorColor={colors.primary}
            style={[styles.amount, refund && styles.negative]}
          />
          <Text style={[styles.currency, refund && styles.negative]}>€</Text>
        </View>
        {amount !== '' && cents === null && <Text style={styles.error}>Enter an amount such as 12,50</Text>}
        {/* Refund and Note sit with the amount: with the keypad open, everything below Category needs a scroll. */}
        <View style={styles.refundRow}>
          <Chip label="Refund" icon="remove-circle-outline" selected={refund} disabled={readOnly} onPress={() => setRefund(!refund)} />
        </View>

        <TextInput
          accessibilityLabel="Note"
          editable={!readOnly}
          value={note}
          onChangeText={setNote}
          maxLength={500}
          placeholder="Note (optional)"
          placeholderTextColor={colors.textTertiary}
          selectionColor={colors.primary}
          cursorColor={colors.primary}
          style={styles.note}
        />

        <Section title="Category">
          {categories.filter((c) => !c.archived || c.id === categoryId).map((c) => (
            <Chip key={c.id} label={c.name} icon={categoryIcon(c.id)} selected={c.id === categoryId} disabled={readOnly} onPress={() => setCategoryId(c.id)} />
          ))}
        </Section>

        {pockets.some((p) => !p.archived || p.id === pocketId) && (
          <Section title="Pocket">
            <Chip label="None" selected={pocketId === null} disabled={readOnly} onPress={() => setPocketId(null)} />
            {pockets.filter((p) => !p.archived || p.id === pocketId).map((p) => (
              <Chip key={p.id} label={p.name} icon={p.kind === 'savings' ? 'trophy-outline' : 'albums-outline'} selected={p.id === pocketId} disabled={readOnly} onPress={() => setPocketId(p.id)} />
            ))}
          </Section>
        )}

        {canRepeat && (
          <Section title="Repeat">
            <Chip label="Off" selected={every === null} onPress={() => setEvery(null)} />
            {EVERY.map((e) => (
              <Chip key={e} label={scheduleText(repeatSchedule(e, date))} icon="repeat-outline" selected={every === e} onPress={() => setEvery(e)} />
            ))}
          </Section>
        )}
        {canRepeat && every && (
          <View style={styles.repeatModes}>
            <Chip label="Same amount, book it automatically" selected={repeatMode === 'fixed'} onPress={() => setRepeatMode('fixed')} />
            <Chip label="Ask me to confirm the amount" selected={repeatMode === 'variable'} onPress={() => setRepeatMode('variable')} />
          </View>
        )}

        {visibility === 'shared' && (
          <Section title="Paid by">
            {members.filter((m) => m.active || m.uid === paidBy).map((m) => (
              <Chip key={m.uid} label={m.name} selected={m.uid === paidBy} disabled={readOnly} onPress={() => setPaidBy(m.uid)} />
            ))}
          </Section>
        )}

        <Section title="Date">
          <Chip icon="chevron-back" accessibilityLabel="Earlier date" selected={false} disabled={readOnly} onPress={() => setDate(addDays(date, -1))} />
          <Text style={styles.date}>{date === today ? 'Today' : date}</Text>
          <Chip icon="chevron-forward" accessibilityLabel="Later date" selected={false} disabled={readOnly || date >= today} onPress={() => setDate(addDays(date, 1))} />
        </Section>

        {!readOnly && initial && onMove && (spaceOf(visibility) === 'family' ? (
          confirmMove ? (
            <View style={styles.move}>
              <Text style={styles.notice}>Others in the family may already have seen this expense.</Text>
              <Button label="Move" icon="lock-closed-outline" kind="secondary" onPress={() => onMove('personal')} />
              <Button label="Keep in Family" kind="secondary" onPress={() => setConfirmMove(false)} />
            </View>
          ) : (
            <Button label="Move to Personal" icon="lock-closed-outline" kind="secondary" onPress={() => setConfirmMove(true)} />
          )
        ) : canMoveToFamily ? (
          <Button label="Move to Family" icon="people-outline" kind="secondary" onPress={() => onMove('family')} />
        ) : null)}

        {!readOnly && onDelete && <Button label="Delete" icon="trash-outline" kind="danger" onPress={onDelete} />}
      </ScrollView>
      {!readOnly && (
        <View style={styles.footer}>
          <Button label="Save" icon="checkmark" disabled={cents === null} onPress={save} />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  screen: { flex: 1 },
  content: { ...column, padding: spacing.lg, gap: spacing.xl },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  amount: { fontSize: 48, fontWeight: '700', color: c.textPrimary, minWidth: 140, textAlign: 'right', letterSpacing: -0.5 },
  currency: { fontSize: 32, color: c.textTertiary },
  error: { color: c.error, textAlign: 'center', fontSize: fontSize.md },
  notice: { backgroundColor: c.warningBg, color: c.warning, padding: spacing.md, borderRadius: radius.md, fontSize: fontSize.md },
  date: { color: c.textPrimary, fontSize: fontSize.lg, fontWeight: '500' },
  note: inputStyle(c),
  refundRow: { flexDirection: 'row', justifyContent: 'center', marginTop: -spacing.sm },
  minus: { fontSize: 48, fontWeight: '700' },
  negative: { color: c.error },
  footer: { ...column, padding: spacing.lg },
  move: { gap: spacing.sm },
  repeatModes: { gap: spacing.sm, alignItems: 'flex-start', marginTop: -spacing.md },
  destination: { color: c.textSecondary, fontSize: fontSize.sm, fontWeight: '600', textAlign: 'center', textTransform: 'uppercase', letterSpacing: 1.2 },
}));
