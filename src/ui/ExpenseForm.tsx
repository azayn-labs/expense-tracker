import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { addDays } from '../domain/dates';
import type { ExpenseInput } from '../domain/documents';
import { parseAmount } from '../domain/money';
import type { Category, Expense, Member, Visibility } from '../domain/types';
import { Button, Chip, Section } from './controls';
import { categoryIcon } from './categoryIcons';
import { column } from './theme';
import { makeStyles, useTheme } from './ThemeProvider';

interface Props {
  initial?: Expense;
  uid: string;
  today: string;
  lastCategoryId?: string;
  members: Member[];
  categories: Category[];
  onSave: (input: ExpenseInput) => void;
  onDelete?: () => void;
}

const editableAmount = (cents: number) => `${Math.floor(Math.abs(cents) / 100)},${String(Math.abs(cents) % 100).padStart(2, '0')}`;

export function ExpenseForm({ initial, uid, today, lastCategoryId, members, categories, onSave, onDelete }: Props) {
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const readOnly = initial !== undefined && initial.createdBy !== uid;
  const [amount, setAmount] = useState(initial ? editableAmount(initial.amountCents) : '');
  const [refund, setRefund] = useState(initial ? initial.amountCents < 0 : false);
  const [date, setDate] = useState(initial?.date ?? today);
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? lastCategoryId ?? categories[0]?.id ?? 'other');
  const [note, setNote] = useState(initial?.note ?? '');
  const [paidBy, setPaidBy] = useState(initial?.paidBy ?? uid);
  const [visibility, setVisibility] = useState<Visibility>(initial?.visibility ?? 'shared');

  const cents = parseAmount(amount);
  const save = () => {
    if (cents === null) return;
    onSave({
      amountCents: refund ? -cents : cents,
      date, categoryId, note: note.trim(),
      paidBy: visibility === 'private' ? uid : paidBy,
      visibility,
    });
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {readOnly && <Text style={styles.notice}>Only the person who added this expense can change it.</Text>}
        <View style={styles.amountRow}>
          <TextInput
            accessibilityLabel="Amount"
            autoFocus={!initial}
            keyboardType="decimal-pad"
            keyboardAppearance={scheme}
            editable={!readOnly}
            value={amount}
            onChangeText={setAmount}
            placeholder="0,00"
            placeholderTextColor={colors.muted}
            style={styles.amount}
          />
          <Text style={styles.currency}>€</Text>
        </View>
        {amount !== '' && cents === null && <Text style={styles.error}>Enter an amount such as 12,50</Text>}

        <Section title="Category">
          {categories.filter((c) => !c.archived || c.id === categoryId).map((c) => (
            <Chip key={c.id} label={c.name} icon={categoryIcon(c.id)} selected={c.id === categoryId} disabled={readOnly} onPress={() => setCategoryId(c.id)} />
          ))}
        </Section>

        <Section title="Who can see it">
          <Chip label="Shared" icon="people-outline" selected={visibility === 'shared'} disabled={readOnly} onPress={() => setVisibility('shared')} />
          <Chip label="Only me" icon="lock-closed-outline" selected={visibility === 'private'} disabled={readOnly} onPress={() => setVisibility('private')} />
        </Section>
        {initial?.visibility === 'shared' && visibility === 'private' && (
          <Text style={styles.notice}>Others may already have seen this expense.</Text>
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

        <TextInput
          accessibilityLabel="Note"
          editable={!readOnly}
          value={note}
          onChangeText={setNote}
          maxLength={500}
          keyboardAppearance={scheme}
          placeholder="Note (optional)"
          placeholderTextColor={colors.muted}
          style={styles.note}
        />

        <View style={styles.refund}>
          <Text style={styles.date}>This is a refund</Text>
          <Switch accessibilityLabel="Refund" disabled={readOnly} value={refund} onValueChange={setRefund} />
        </View>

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

const useStyles = makeStyles((colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { ...column, padding: 16, gap: 18 },
  amountRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  amount: { fontSize: 48, fontWeight: '700', color: colors.text, minWidth: 140, textAlign: 'right' },
  currency: { fontSize: 32, color: colors.muted },
  error: { color: colors.danger, textAlign: 'center' },
  notice: { backgroundColor: colors.warnBackground, color: colors.warnText, padding: 10, borderRadius: 8 },
  date: { color: colors.text, fontSize: 15 },
  note: { backgroundColor: colors.card, borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 12, color: colors.text },
  refund: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footer: { ...column, padding: 16 },
}));
