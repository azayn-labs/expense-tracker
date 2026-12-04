import { FlatList, StyleSheet } from 'react-native';
import { ExpenseRow } from '../src/ui/ExpenseRow';
import { fontSize, spacing } from '../src/ui/look/metrics';
import { Screen } from '../src/ui/Screen';
import { useSession } from '../src/ui/SessionProvider';
import { Text } from '../src/ui/Text';
import { column } from '../src/ui/theme';
import { makeStyles } from '../src/ui/ThemeProvider';

export default function Deleted() {
  const styles = useStyles();
  const { uid, expenses, restore } = useSession();
  const mine = expenses.filter((e) => e.deletedAt !== null && e.createdBy === uid);
  return (
    <Screen title="Recently deleted" back>
      <FlatList
        contentContainerStyle={styles.list}
        data={mine}
        keyExtractor={(e) => e.id}
        ListEmptyComponent={<Text style={styles.empty}>Nothing deleted.</Text>}
        renderItem={({ item }) => <ExpenseRow expense={item} action={{ label: 'Restore', icon: 'arrow-undo-outline' }} onPress={() => restore(item)} />}
      />
    </Screen>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  list: { ...column, padding: spacing.lg, gap: spacing.sm },
  empty: { color: c.textSecondary, textAlign: 'center', marginTop: 40, fontSize: fontSize.md },
}));
