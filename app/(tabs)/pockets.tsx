import { router } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';
import { todayLocal } from '../../src/domain/dates';
import { Button } from '../../src/ui/controls';
import { useTabBarSpace } from '../../src/ui/FloatingTabBar';
import { fontSize, spacing } from '../../src/ui/look/metrics';
import { PocketCard } from '../../src/ui/PocketCard';
import { Screen } from '../../src/ui/Screen';
import { SettingsGroup } from '../../src/ui/SettingsGroup';
import { SpacePanel, useSpaceReady } from '../../src/ui/SpacePanel';
import { useSession } from '../../src/ui/SessionProvider';
import { Text } from '../../src/ui/Text';
import { column } from '../../src/ui/theme';
import { makeStyles } from '../../src/ui/ThemeProvider';

export default function Pockets() {
  const styles = useStyles();
  const barSpace = useTabBarSpace();
  const { pockets, entries, expenses } = useSession();
  const ready = useSpaceReady();
  const today = todayLocal(new Date());
  const open = pockets.filter((p) => !p.archived).sort((a, b) => a.name.localeCompare(b.name));
  const archived = pockets.filter((p) => p.archived);
  const openPocket = (id: string) => router.push({ pathname: '/pocket/[id]', params: { id } });

  return (
    <Screen title="Pockets" spaces>
      {!ready ? <SpacePanel /> : (
        <ScrollView contentContainerStyle={[styles.list, { paddingBottom: barSpace + 40 }]}>
          {open.length === 0 && (
            <Text style={styles.empty}>
              A pocket holds money for one purpose: the month's groceries, a trip, savings. Add money to it, pick it when you add an
              expense, and see what is left.
            </Text>
          )}
          {open.map((p) => <PocketCard key={p.id} pocket={p} entries={entries} expenses={expenses} today={today} onPress={() => openPocket(p.id)} />)}
          <Button label="New pocket" icon="add" kind="secondary" onPress={() => router.push('/pocket/edit')} />
          {archived.length > 0 && (
            <SettingsGroup title="Archived" items={archived.map((p) => ({ key: p.id, icon: 'archive-outline', title: p.name, onPress: () => openPocket(p.id) }))} />
          )}
        </ScrollView>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  list: { ...column, padding: spacing.lg, gap: spacing.sm },
  empty: { color: c.textSecondary, textAlign: 'center', marginVertical: spacing.xl, fontSize: fontSize.md, lineHeight: 21 },
}));
