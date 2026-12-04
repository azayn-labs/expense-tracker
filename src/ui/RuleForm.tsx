import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { addDays, isValidDate } from '../domain/dates';
import type { RuleChanges, RuleInput } from '../domain/documents';
import { parseAmount } from '../domain/money';
import type { Pocket } from '../domain/pockets';
import { repeatSchedule, scheduleText, type Rule, type RuleKind, type RuleMode } from '../domain/recurring';
import type { Category, Space } from '../domain/types';
import { categoryIcon } from './categoryIcons';
import { Button, Chip, inputStyle, Section } from './controls';
import { fontSize, spacing } from './look/metrics';
import { Text, TextInput } from './Text';
import { column } from './theme';
import { makeStyles, useTheme } from './ThemeProvider';
import { spaceName } from './TransferForm';

const KINDS: { kind: RuleKind; label: string }[] = [{ kind: 'expense', label: 'Expense' }, { kind: 'income', label: 'Income' }, { kind: 'transfer', label: 'Transfer' }];
const EVERY = ['month', 'week', 'year'] as const;
const editable = (cents: number) => `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')}`;

type Props = {
  space: Space;
  today: string;
  categories: Category[];
  /** This space's pockets (archived ones are offered only when already chosen). */
  pockets: Pocket[];
  /** The other space's open pockets, as transfer targets. */
  otherPockets: Pocket[];
} & ({ initial?: undefined; onSave: (rule: RuleInput) => void } | { initial: Rule; onSave: (changes: RuleChanges) => void });

/**
 * A recurring payment. The schedule follows the start date (its day of the month, weekday or day of the year), as
 * Repeat in the expense form does. Editing changes only amount, note, category, pockets and end date.
 */
export function RuleForm(props: Props) {
  const { space, today, categories, pockets, otherPockets, initial } = props;
  const styles = useStyles();
  const { colors } = useTheme();
  const [kind, setKind] = useState<RuleKind>(initial?.kind ?? 'expense');
  const [mode, setMode] = useState<RuleMode>(initial?.mode ?? 'fixed');
  const [every, setEvery] = useState<'month' | 'week' | 'year'>(initial?.schedule.every ?? 'month');
  const [start, setStart] = useState(initial?.startDate ?? today);
  const [amount, setAmount] = useState(initial ? editable(initial.amountCents) : '');
  const [note, setNote] = useState(initial?.note ?? '');
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? categories.find((c) => !c.archived)?.id ?? 'other');
  const [pocketId, setPocketId] = useState<string | null>(initial?.pocketId ?? null);
  const [to, setTo] = useState<{ space: Space; pocketId: string } | null>(
    initial?.toPocketId ? { space: initial.toSpace ?? space, pocketId: initial.toPocketId } : null);
  const [endDate, setEndDate] = useState(initial?.endDate ?? '');
  const field = { placeholderTextColor: colors.textTertiary, selectionColor: colors.primary, cursorColor: colors.primary };

  const cents = parseAmount(amount);
  const end = endDate.trim();
  const endOk = end === '' || (isValidDate(end) && end >= start);
  const open = (p: Pocket) => !p.archived || p.id === pocketId;
  const allTargets = [
    ...pockets.filter((p) => !p.archived && p.id !== pocketId).map((p) => ({ space, pocket: p })),
    ...otherPockets.map((p) => ({ space: (space === 'family' ? 'personal' : 'family') as Space, pocket: p })),
  ];
  // A rule's destination space cannot change after it is made (the rules keep toSpace), so editing offers only that one.
  const targets = initial ? allTargets.filter((t) => t.space === (initial.toSpace ?? space)) : allTargets;
  const needs = kind === 'expense' ? true : kind === 'income' ? pocketId !== null : pocketId !== null && to !== null;
  const canSave = cents !== null && endOk && needs;

  const save = () => {
    if (cents === null) return;
    if (props.initial) {
      const i = props.initial;
      const changes: RuleChanges = {};
      if (cents !== i.amountCents) changes.amountCents = cents;
      if (note.trim() !== i.note) changes.note = note.trim();
      if (kind === 'expense' && categoryId !== i.categoryId) changes.categoryId = categoryId;
      if ((pocketId ?? undefined) !== i.pocketId) changes.pocketId = pocketId;
      if (kind === 'transfer' && to?.pocketId !== i.toPocketId) changes.toPocketId = to?.pocketId ?? null;
      if ((end || undefined) !== i.endDate) changes.endDate = end || null;
      props.onSave(changes);
      return;
    }
    const rule: RuleInput = { kind, mode, amountCents: cents, note: note.trim(), schedule: repeatSchedule(every, start), startDate: start };
    if (end) rule.endDate = end;
    if (kind === 'expense') rule.categoryId = categoryId;
    if (pocketId) rule.pocketId = pocketId;
    if (kind === 'transfer' && to) { rule.toPocketId = to.pocketId; rule.toSpace = to.space; }
    props.onSave(rule);
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {!initial && (
          <>
            <View style={styles.row}>{KINDS.map((k) => <Chip key={k.kind} label={k.label} selected={kind === k.kind} onPress={() => { setKind(k.kind); setTo(null); }} />)}</View>
            <View style={styles.group}>
              <View style={styles.row}>
                <Chip label="Fixed" selected={mode === 'fixed'} onPress={() => setMode('fixed')} />
                <Chip label="Variable" selected={mode === 'variable'} onPress={() => setMode('variable')} />
              </View>
              <Text style={styles.help}>Fixed: booked on the day. Variable: you confirm the amount first.</Text>
            </View>
          </>
        )}
        <TextInput accessibilityLabel={mode === 'variable' ? 'Usual amount' : 'Amount'} keyboardType="decimal-pad" value={amount}
          onChangeText={setAmount} placeholder="0,00 €" style={styles.amount} {...field} />
        {amount !== '' && cents === null && <Text style={styles.error}>Enter an amount such as 12,50</Text>}
        <TextInput accessibilityLabel="Note" value={note} onChangeText={setNote} maxLength={500} placeholder="Note, such as Rent" style={styles.input} {...field} />

        {!initial && (
          <>
            <Section title="Starts">
              <Chip icon="chevron-back" accessibilityLabel="Earlier start date" selected={false} disabled={start <= today} onPress={() => setStart(addDays(start, -1))} />
              <Text style={styles.date}>{start === today ? 'Today' : start}</Text>
              <Chip icon="chevron-forward" accessibilityLabel="Later start date" selected={false} onPress={() => setStart(addDays(start, 1))} />
            </Section>
            <Section title="Repeats">
              {EVERY.map((e) => <Chip key={e} label={scheduleText(repeatSchedule(e, start))} selected={every === e} onPress={() => setEvery(e)} />)}
            </Section>
          </>
        )}

        {kind === 'expense' && (
          <Section title="Category">
            {categories.filter((c) => !c.archived || c.id === categoryId).map((c) => (
              <Chip key={c.id} label={c.name} icon={categoryIcon(c.id)} selected={c.id === categoryId} onPress={() => setCategoryId(c.id)} />
            ))}
          </Section>
        )}
        {kind !== 'transfer' && (pockets.some(open) || kind === 'income') && (
          <Section title={kind === 'income' ? 'Into pocket' : 'Pocket'}>
            {kind === 'expense' && <Chip label="None" selected={pocketId === null} onPress={() => setPocketId(null)} />}
            {pockets.filter(open).map((p) => <Chip key={p.id} label={p.name} selected={p.id === pocketId} onPress={() => setPocketId(p.id)} />)}
            {kind === 'income' && pockets.length === 0 && <Text style={styles.help}>Make a pocket first.</Text>}
          </Section>
        )}
        {kind === 'transfer' && (
          <>
            <Section title="From">
              {pockets.filter(open).map((p) => (
                <Chip key={p.id} label={`From ${p.name}`} selected={p.id === pocketId} onPress={() => { setPocketId(p.id); if (to?.pocketId === p.id && to.space === space) setTo(null); }} />
              ))}
            </Section>
            <Section title="To">
              {targets.map((t) => (
                <Chip key={`${t.space}/${t.pocket.id}`} label={`${spaceName(t.space)} · ${t.pocket.name}`}
                  selected={to?.space === t.space && to.pocketId === t.pocket.id} onPress={() => setTo({ space: t.space, pocketId: t.pocket.id })} />
              ))}
            </Section>
          </>
        )}

        <View style={styles.group}>
          <Text style={styles.heading}>End date (optional)</Text>
          <TextInput accessibilityLabel="End date" value={endDate} onChangeText={setEndDate} maxLength={10} keyboardType="numbers-and-punctuation"
            placeholder="YYYY-MM-DD" style={styles.input} {...field} />
          {!endOk && <Text style={styles.error}>Enter a date on or after the start, such as 2027-12-31</Text>}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button label="Save" icon="checkmark" disabled={!canSave} onPress={save} />
      </View>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  screen: { flex: 1 },
  content: { ...column, padding: spacing.lg, gap: spacing.xl },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  group: { gap: spacing.sm },
  help: { color: c.textSecondary, fontSize: fontSize.sm, textAlign: 'center' },
  amount: { fontSize: 40, fontWeight: '700', color: c.textPrimary, textAlign: 'center', letterSpacing: -0.5 },
  input: inputStyle(c),
  error: { color: c.error, fontSize: fontSize.md, textAlign: 'center' },
  date: { color: c.textPrimary, fontSize: fontSize.lg, fontWeight: '500' },
  heading: { color: c.textSecondary, fontSize: fontSize.sm, fontWeight: '600' },
  footer: { ...column, padding: spacing.lg },
}));
