import { FlatList, StyleSheet, Text } from 'react-native';
import { ExpenseRow } from '../src/ui/ExpenseRow';
import { useSession } from '../src/ui/SessionProvider';
import { colors, column } from '../src/ui/theme';

export default function Deleted() {
  const { uid, expenses, restore } = useSession();
  const mine = expenses.filter((e) => e.deletedAt !== null && e.createdBy === uid);
  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.list}
      data={mine}
      keyExtractor={(e) => e.id}
      ListEmptyComponent={<Text style={styles.empty}>Nothing deleted.</Text>}
      renderItem={({ item }) => <ExpenseRow expense={item} action="Restore" onPress={() => restore(item)} />}
    />
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background },
  list: { ...column, padding: 12, gap: 8 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 40 },
});
