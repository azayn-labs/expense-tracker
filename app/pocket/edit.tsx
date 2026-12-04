import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { isValidDate, todayLocal } from '../../src/domain/dates';
import { parseAmount } from '../../src/domain/money';
import { canManage, type PocketKind } from '../../src/domain/pockets';
import { Button, Chip, inputStyle, Section } from '../../src/ui/controls';
import { fontSize, radius, spacing } from '../../src/ui/look/metrics';
import { Screen } from '../../src/ui/Screen';
import { useSession } from '../../src/ui/SessionProvider';
import { useSpace } from '../../src/ui/SpaceProvider';
import { Text, TextInput } from '../../src/ui/Text';
import { column } from '../../src/ui/theme';
import { makeStyles, useTheme } from '../../src/ui/ThemeProvider';

const editable = (cents?: number) => (cents ? `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, '0')}` : '');

export default function EditPocket() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { uid, family, members, pockets, createPocket, editPocket } = useSession();
  const { space } = useSpace();
  const [initial] = useState(() => pockets.find((p) => p.id === id));
  const readOnly = initial !== undefined && !canManage(initial, uid, family?.ownerUid, members);
  const [name, setName] = useState(initial?.name ?? '');
  const [kind, setKind] = useState<PocketKind>(initial?.kind ?? 'spending');
  const [amount, setAmount] = useState(editable(initial?.kind === 'savings' ? initial.goalCents : initial?.monthlyLimitCents));
  const [goalDate, setGoalDate] = useState(initial?.goalDate ?? '');
  const field = { placeholderTextColor: colors.textTertiary, selectionColor: colors.primary, cursorColor: colors.primary, editable: !readOnly };

  const cents = amount.trim() === '' ? null : parseAmount(amount);
  const amountOk = amount.trim() === '' || cents !== null;
  const dateOk = kind === 'spending' || goalDate.trim() === '' || isValidDate(goalDate.trim());
  const canSave = !readOnly && name.trim().length > 0 && amountOk && dateOk;

  const save = () => {
    const date = goalDate.trim() || null;
    if (!initial) {
      createPocket(kind === 'spending'
        ? { name: name.trim(), kind, monthlyLimitCents: cents ?? undefined }
        : { name: name.trim(), kind, goalCents: cents ?? undefined, goalDate: date ?? undefined });
    } else {
      editPocket(initial.id, kind === 'spending'
        ? { name: name.trim(), monthlyLimitCents: cents }
        : { name: name.trim(), goalCents: cents, goalDate: date });
    }
    router.back();
  };

  return (
    <Screen title={initial ? 'Edit pocket' : 'New pocket'} back>
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {readOnly && <Text style={styles.notice}>Only the person who made this pocket (or the family owner, once they have left) can change it.</Text>}
          {!initial && <Text style={styles.destination}>In {space === 'family' ? 'Family' : 'Personal'}</Text>}
          <TextInput accessibilityLabel="Pocket name" autoFocus={!initial} value={name} onChangeText={setName} maxLength={40}
            placeholder="Name, such as Groceries" style={styles.input} {...field} />
          {!initial && (
            <Section title="Kind">
              <Chip label="Spending" icon="albums-outline" selected={kind === 'spending'} onPress={() => setKind('spending')} />
              <Chip label="Savings" icon="trophy-outline" selected={kind === 'savings'} onPress={() => setKind('savings')} />
            </Section>
          )}
          <View style={styles.group}>
            <Text style={styles.heading}>{kind === 'spending' ? 'Monthly limit (optional)' : 'Goal (optional)'}</Text>
            <TextInput accessibilityLabel={kind === 'spending' ? 'Monthly limit' : 'Goal'} keyboardType="decimal-pad" value={amount}
              onChangeText={setAmount} placeholder="0,00 €" style={styles.input} {...field} />
            {!amountOk && <Text style={styles.error}>Enter an amount such as 600 or 12,50</Text>}
          </View>
          {kind === 'savings' && (
            <View style={styles.group}>
              <Text style={styles.heading}>Goal date (optional)</Text>
              <TextInput accessibilityLabel="Goal date" value={goalDate} onChangeText={setGoalDate} maxLength={10}
                keyboardType="numbers-and-punctuation" placeholder={`YYYY-MM-DD, such as ${todayLocal(new Date()).slice(0, 4)}-12-31`} style={styles.input} {...field} />
              {!dateOk && <Text style={styles.error}>Enter a date such as 2027-12-31</Text>}
            </View>
          )}
          {initial && !readOnly && (
            <Button label={initial.archived ? 'Bring back' : 'Archive'} icon={initial.archived ? 'refresh-outline' : 'archive-outline'} kind="secondary"
              onPress={() => { editPocket(initial.id, { archived: !initial.archived }); router.back(); }} />
          )}
          {initial && !readOnly && !initial.archived && (
            <Text style={styles.small}>An archived pocket keeps its history and balance; it no longer shows when you add an expense.</Text>
          )}
        </ScrollView>
        {!readOnly && (
          <View style={styles.footer}>
            <Button label="Save" icon="checkmark" disabled={!canSave} onPress={save} />
          </View>
        )}
      </KeyboardAvoidingView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  screen: { flex: 1 },
  content: { ...column, padding: spacing.lg, gap: spacing.xl },
  input: inputStyle(c),
  group: { gap: spacing.sm },
  heading: { color: c.textSecondary, fontSize: fontSize.sm, fontWeight: '600' },
  error: { color: c.error, fontSize: fontSize.md },
  small: { color: c.textTertiary, fontSize: fontSize.sm, textAlign: 'center' },
  notice: { backgroundColor: c.warningBg, color: c.warning, padding: spacing.md, borderRadius: radius.md, fontSize: fontSize.md },
  destination: { color: c.textSecondary, fontSize: fontSize.sm, fontWeight: '600', textAlign: 'center', textTransform: 'uppercase', letterSpacing: 1.2 },
  footer: { ...column, padding: spacing.lg },
}));
