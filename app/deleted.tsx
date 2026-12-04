import { FlatList, StyleSheet, Text } from 'react-native';
import { ExpenseRow } from '../src/ui/ExpenseRow';
import { useSession } from '../src/ui/SessionProvider';
import { column } from '../src/ui/theme';
import { makeStyles } from '../src/ui/ThemeProvider';

export default function Deleted() {
  const styles = useStyles();
  const { uid, expenses, restore } = useSession();
  const mine = expenses.filter((e) => e.deletedAt !== null && e.createdBy === uid);
  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.list}
      data={mine}
      keyExtractor={(e) => e.id}
      ListEmptyComponent={<Text style={styles.empty}>Nothing deleted.</Text>}
      renderItem={({ item }) => <ExpenseRow expense={item} action={{ label: 'Restore', icon: 'arrow-undo-outline' }} onPress={() => restore(item)} />}
    />
  );
}

const useStyles = makeStyles((colors) => StyleSheet.create({
  screen: { backgroundColor: colors.background },
  list: { ...column, padding: 12, gap: 8 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 40 },
}));
