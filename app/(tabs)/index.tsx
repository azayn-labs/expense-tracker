import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Expense } from '../../src/domain/types';
import { ExpenseRow } from '../../src/ui/ExpenseRow';
import { useSession } from '../../src/ui/SessionProvider';
import { column } from '../../src/ui/theme';
import { makeStyles, useTheme } from '../../src/ui/ThemeProvider';
import { lastDeleted } from '../../src/ui/undo';

export default function Expenses() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { expenses, error, dismissError, restore } = useSession();
  const [, redraw] = useState(0);
  const visible = expenses.filter((e) => e.deletedAt === null);
  const undoable: Expense | undefined = expenses.find((e) => e.id === lastDeleted.id && e.deletedAt !== null);

  return (
    <View style={styles.screen}>
      {error && (
        <Text style={styles.error} onPress={dismissError}>
          <Ionicons name="warning-outline" size={15} color={colors.warnText} /> Sync problem: {error} (tap to dismiss)
        </Text>
      )}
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
          <Ionicons name="arrow-undo-outline" size={18} color={colors.onNavy} />
          <Text style={styles.undoText}>Expense deleted · Undo</Text>
        </Pressable>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add expense"
        style={styles.add}
        onPress={() => router.push({ pathname: '/expense/[id]', params: { id: 'new' } })}
      >
        <Ionicons name="add" size={34} color={colors.onPrimary} />
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  error: { color: colors.warnText, backgroundColor: colors.warnBackground, padding: 10, textAlign: 'center' },
  list: { ...column, padding: 12, gap: 8, paddingBottom: 140 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 40 },
  add: { position: 'absolute', right: 20, bottom: 20, width: 64, height: 64, borderRadius: 32, backgroundColor: colors.violet, alignItems: 'center', justifyContent: 'center', elevation: 4 },
  undo: { flexDirection: 'row', alignItems: 'center', gap: 8, position: 'absolute', left: 16, bottom: 28, backgroundColor: colors.navy, borderRadius: 10, padding: 14 },
  undoText: { color: colors.onNavy, fontWeight: '600' },
}));
