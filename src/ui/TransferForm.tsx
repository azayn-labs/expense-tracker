import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { formatCents, parseAmount } from '../domain/money';
import { correctionFor, type Pocket } from '../domain/pockets';
import type { Space } from '../domain/types';
import { Button, Chip, inputStyle, Section } from './controls';
import { fontSize, spacing } from './look/metrics';
import { Text, TextInput } from './Text';
import { column } from './theme';
import { makeStyles, useTheme } from './ThemeProvider';

export type MoneyMode = 'income' | 'transfer' | 'correct';
const MODES: { mode: MoneyMode; label: string }[] = [
  { mode: 'income', label: 'Add money' }, { mode: 'transfer', label: 'Transfer' }, { mode: 'correct', label: 'Correct balance' },
];
export const spaceName = (s: Space) => (s === 'family' ? 'Family' : 'Personal');

/** A real balance may be zero or negative, unlike an amount. */
function parseBalance(text: string): number | null {
  const t = text.trim();
  const negative = t.startsWith('-') || t.startsWith('−');
  const rest = negative ? t.slice(1).trim() : t;
  if (/^0+(?:[.,]0{1,2})?$/.test(rest)) return 0;
  const cents = parseAmount(rest);
  return cents === null ? null : negative ? -cents : cents;
}

interface Props {
  pocket: Pocket;
  balanceCents: number;
  /** The space the pocket is in. */
  space: Space;
  today: string;
  initialMode?: MoneyMode;
  /** Where money can go: this space's other pockets and the other space's pockets. */
  targets: { space: Space; pocket: Pocket }[];
  onIncome: (amountCents: number, date: string, note: string) => void;
  onTransfer: (to: { space: Space; pocketId: string }, amountCents: number, date: string, note: string) => void;
  onCorrect: (realCents: number) => void;
}

export function TransferForm({ pocket, balanceCents, space, today, initialMode = 'income', targets, onIncome, onTransfer, onCorrect }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [mode, setMode] = useState<MoneyMode>(initialMode);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [real, setReal] = useState('');
  const [target, setTarget] = useState<{ space: Space; pocketId: string } | null>(null);
  const field = { placeholderTextColor: colors.textTertiary, selectionColor: colors.primary, cursorColor: colors.primary };

  const cents = parseAmount(amount);
  const realCents = parseBalance(real);
  const difference = realCents === null ? null : correctionFor(balanceCents, realCents);
  const choices = targets.filter((t) => !(t.space === space && t.pocket.id === pocket.id));
  const canSave = mode === 'correct' ? difference !== null && difference !== 0
    : mode === 'transfer' ? cents !== null && target !== null
    : cents !== null;

  const save = () => {
    if (mode === 'correct') { if (realCents !== null) onCorrect(realCents); return; }
    if (cents === null) return;
    if (mode === 'transfer') { if (target) onTransfer(target, cents, today, note.trim()); return; }
    onIncome(cents, today, note.trim());
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.modes}>
          {MODES.map((m) => <Chip key={m.mode} label={m.label} selected={mode === m.mode} onPress={() => setMode(m.mode)} />)}
        </View>

        {mode === 'correct' ? (
          <>
            <Text style={styles.text}>The app thinks this pocket holds {formatCents(balanceCents)}.</Text>
            <TextInput accessibilityLabel="Real balance" keyboardType="numbers-and-punctuation" value={real} onChangeText={setReal}
              placeholder="What it really holds, such as 412,50" style={styles.input} {...field} />
            {real !== '' && (difference === null
              ? <Text style={styles.error}>Enter an amount such as 412,50</Text>
              : <Text style={styles.text}>Difference: {difference > 0 ? '+' : ''}{formatCents(difference)}</Text>)}
          </>
        ) : (
          <>
            <TextInput accessibilityLabel="Amount" autoFocus keyboardType="decimal-pad" value={amount} onChangeText={setAmount}
              placeholder="0,00" style={styles.amount} {...field} />
            {amount !== '' && cents === null && <Text style={styles.error}>Enter an amount such as 12,50</Text>}
            {mode === 'transfer' && (
              <Section title={`From ${pocket.name} to`}>
                {choices.length === 0 && <Text style={styles.text}>There is no other pocket yet.</Text>}
                {choices.map((t) => (
                  <Chip key={`${t.space}/${t.pocket.id}`} label={`${spaceName(t.space)} · ${t.pocket.name}`}
                    selected={target?.space === t.space && target.pocketId === t.pocket.id}
                    onPress={() => setTarget({ space: t.space, pocketId: t.pocket.id })} />
                ))}
              </Section>
            )}
            <TextInput accessibilityLabel="Note" value={note} onChangeText={setNote} maxLength={500} placeholder="Note (optional)" style={styles.input} {...field} />
          </>
        )}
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
  modes: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center' },
  amount: { fontSize: 48, fontWeight: '700', color: c.textPrimary, textAlign: 'center', letterSpacing: -0.5 },
  input: inputStyle(c),
  text: { color: c.textSecondary, fontSize: fontSize.md, textAlign: 'center' },
  error: { color: c.error, textAlign: 'center', fontSize: fontSize.md },
  footer: { ...column, padding: spacing.lg },
}));
