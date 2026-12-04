import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { ExpenseRow } from '../../src/ui/ExpenseRow';
import { SettingsGroup } from '../../src/ui/SettingsGroup';
import { fontSize, radius, spacing } from '../../src/ui/look/metrics';
import { shadow } from '../../src/ui/look/tokens';
import { useTabBarSpace } from '../../src/ui/FloatingTabBar';
import { MonthTotal } from '../../src/ui/MonthTotal';
import { Screen } from '../../src/ui/Screen';
import { useSpace } from '../../src/ui/SpaceProvider';
import { todayLocal } from '../../src/domain/dates';
import { SpacePanel, useSpaceReady } from '../../src/ui/SpacePanel';
import { useSession } from '../../src/ui/SessionProvider';
import { Text } from '../../src/ui/Text';
import { column } from '../../src/ui/theme';
import { makeStyles, useTheme } from '../../src/ui/ThemeProvider';
import { useUndoOffer } from '../../src/ui/undo';
import { DueList } from '../../src/ui/DueList';
import { useEffect } from 'react';

export default function Expenses() {
  const styles = useStyles();
  const { colors, action } = useTheme();
  const barSpace = useTabBarSpace();
  const { uid, expenses, error, dismissError, restore, due, confirmDue, skipDue, bookedNotice, dismissBookedNotice, dueElsewhere } = useSession();
  const { space } = useSpace();
  const ready = useSpaceReady();
  const visible = expenses.filter((e) => e.deletedAt === null);
  const { expense: undoable, dismiss: dismissUndo } = useUndoOffer(expenses);
  // The "booked N recurring payments" notice goes away by itself, like the undo bar.
  useEffect(() => {
    if (!bookedNotice) return;
    const timer = setTimeout(dismissBookedNotice, 8000);
    return () => clearTimeout(timer);
  }, [bookedNotice, dismissBookedNotice]);

  return (
    <Screen title="Expenses" spaces>
      {error && (
        <Pressable accessibilityRole="button" onPress={dismissError} style={styles.error}>
          <Ionicons name="warning-outline" size={16} color={colors.warning} />
          <Text style={styles.errorText}>Sync problem: {error} (tap to dismiss)</Text>
        </Pressable>
      )}
      {!ready ? <SpacePanel /> : (
      <FlatList
        data={visible}
        keyExtractor={(e) => `${e.visibility}/${e.id}`}
        // The Due card's Adjust field opens the keyboard; its Book button must work on the first tap.
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.list, { paddingBottom: barSpace + 100 }]}
        ListHeaderComponent={<>
          {due.length > 0 && <DueList items={due} onConfirm={confirmDue} onSkip={skipDue} />}
          {dueElsewhere > 0 && (
            <Text style={styles.elsewhere}>
              {dueElsewhere} payment{dueElsewhere === 1 ? '' : 's'} to confirm in {space === 'family' ? 'Personal' : 'Family'}: switch spaces to see {dueElsewhere === 1 ? 'it' : 'them'}.
            </Text>
          )}
          <MonthTotal expenses={expenses} space={space} uid={uid} today={todayLocal(new Date())} />
        </>}
        ListFooterComponent={
          <View style={styles.footer}>
            <SettingsGroup items={[
              { key: 'recurring', icon: 'repeat-outline', title: 'Recurring', onPress: () => router.push('/recurring') },
              { key: 'deleted', icon: 'time-outline', title: 'Recently deleted', onPress: () => router.push('/deleted') },
            ]} />
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>No expenses yet. Tap + to add one.</Text>}
        renderItem={({ item }) => (
          <ExpenseRow expense={item} onPress={() => router.push({ pathname: '/expense/[id]', params: { id: item.id } })} />
        )}
      />
      )}
      {bookedNotice && !undoable && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Booked ${bookedNotice} recurring payments. Dismiss`}
          style={[styles.undo, { bottom: barSpace + 28 }]} onPress={dismissBookedNotice}>
          <Ionicons name="repeat-outline" size={18} color={colors.primary} />
          <Text style={styles.undoText}>Booked {bookedNotice} recurring payment{bookedNotice === 1 ? '' : 's'}</Text>
        </Pressable>
      )}
      {undoable && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Expense deleted. Undo"
          style={[styles.undo, { bottom: barSpace + 28 }]}
          onPress={() => { restore(undoable); dismissUndo(); }}
        >
          <Ionicons name="arrow-undo-outline" size={18} color={colors.primary} />
          <Text style={styles.undoText}>Expense deleted · Undo</Text>
        </Pressable>
      )}
      {ready && <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add expense"
        style={({ pressed }) => [styles.add, { bottom: barSpace + 20 }, pressed && styles.pressed]}
        onPress={() => router.push({ pathname: '/expense/[id]', params: { id: 'new' } })}
      >
        <LinearGradient colors={action} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.addFill}>
          <Ionicons name="add" size={32} color={colors.onAction} />
        </LinearGradient>
      </Pressable>}
    </Screen>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  error: {
    ...column, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginHorizontal: spacing.lg,
    backgroundColor: c.warningBg, borderRadius: radius.md, padding: spacing.md,
  },
  errorText: { flex: 1, color: c.warning, fontSize: fontSize.md },
  list: { ...column, padding: spacing.lg, gap: spacing.sm, paddingBottom: 140 },
  empty: { color: c.textSecondary, textAlign: 'center', marginTop: 40, fontSize: fontSize.md },
  add: { position: 'absolute', right: 20, bottom: 20, borderRadius: radius.pill, ...shadow.card },
  addFill: {
    width: 62, height: 62, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  pressed: { transform: [{ scale: 0.95 }] },
  footer: { marginTop: spacing.lg },
  elsewhere: { color: c.warning, fontSize: fontSize.sm, marginBottom: spacing.md },
  undo: {
    position: 'absolute', left: spacing.lg, bottom: 28, flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    backgroundColor: c.surface2, borderWidth: 1, borderColor: c.borderStrong, borderRadius: radius.md, padding: spacing.md, ...shadow.card,
  },
  undoText: { color: c.textPrimary, fontWeight: '600', fontSize: fontSize.md },
}));
