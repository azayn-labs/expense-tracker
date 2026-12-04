import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Expense } from '../../src/domain/types';
import { ExpenseRow } from '../../src/ui/ExpenseRow';
import { useSession } from '../../src/ui/PreviewProvider';
import { colors, column } from '../../src/ui/theme';
import { lastDeleted } from '../../src/ui/undo';

export default function Expenses() {
  const { expenses, error, restore } = useSession();
  const [, redraw] = useState(0);
  const visible = expenses.filter((e) => e.deletedAt === null);
  const undoable: Expense | undefined = expenses.find((e) => e.id === lastDeleted.id && e.deletedAt !== null);

  return (
    <View style={styles.screen}>
      <Text style={styles.preview}>Preview: sample data, nothing is saved or synced yet.</Text>
      {error && <Text style={styles.error}>Could not save: {error}</Text>}
      <FlatList
        data={visible}
        keyExtractor={(e) => `${e.visibility}/${e.id}`}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No expenses yet. Tap + to add one.</Text>}
        renderItem={({ item }) => (
          <ExpenseRow expense={item} onPress={() => router.push({ pathname: '/expense/[id]', params: { id: item.id } })} />
        )}
      />
      {undoable && (
        <Pressable
          accessibilityRole="button"
          style={styles.undo}
          onPress={() => { restore(undoable); lastDeleted.id = null; redraw((n) => n + 1); }}
        >
          <Text style={styles.undoText}>Expense deleted · Undo</Text>
        </Pressable>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add expense"
        style={styles.add}
        onPress={() => router.push({ pathname: '/expense/[id]', params: { id: 'new' } })}
      >
        <Text style={styles.plus}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  preview: { backgroundColor: colors.warnBackground, color: colors.text, padding: 8, textAlign: 'center' },
  error: { color: colors.danger, padding: 8, textAlign: 'center' },
  list: { ...column, padding: 12, gap: 8, paddingBottom: 140 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 40 },
  add: { position: 'absolute', right: 20, bottom: 20, width: 64, height: 64, borderRadius: 32, backgroundColor: colors.violet, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  plus: { color: '#fff', fontSize: 34, lineHeight: 38 },
  undo: { position: 'absolute', left: 16, bottom: 28, backgroundColor: colors.navy, borderRadius: 10, padding: 14 },
  undoText: { color: '#fff', fontWeight: '600' },
});
