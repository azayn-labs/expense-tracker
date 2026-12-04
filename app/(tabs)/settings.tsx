import { router } from 'expo-router';
import { Alert, ScrollView, StyleSheet } from 'react-native';
import { shareCsv } from '../../src/data/export';
import { toCsv } from '../../src/domain/csv';
import { useTabBarSpace } from '../../src/ui/FloatingTabBar';
import { PRIVACY } from '../../src/ui/Gate';
import { COLOR_THEMES } from '../../src/ui/look/colorThemes';
import { fontSize, spacing } from '../../src/ui/look/metrics';
import { Screen } from '../../src/ui/Screen';
import { useSession } from '../../src/ui/SessionProvider';
import { SettingsGroup, type SettingsItem } from '../../src/ui/SettingsGroup';
import { useSpaceReady } from '../../src/ui/SpacePanel';
import { useSpace } from '../../src/ui/SpaceProvider';
import { Text } from '../../src/ui/Text';
import { column } from '../../src/ui/theme';
import { makeStyles, useTheme } from '../../src/ui/ThemeProvider';

const APPEARANCE = { system: 'System', light: 'Light', dark: 'Dark' } as const;

export default function Settings() {
  const styles = useStyles();
  const barSpace = useTabBarSpace();
  const { preference, colorThemeId } = useTheme();
  const { user, family, expenses, categories, members, leave } = useSession();
  const { space } = useSpace();
  const ready = useSpaceReady();
  const shown = categories.filter((c) => !c.archived).length;

  const spaceItems: SettingsItem[] = [];
  if (space === 'family' && family) {
    const names = members.filter((m) => m.active).map((m) => m.name.split(' ')[0]).join(', ');
    spaceItems.push({ key: 'family', icon: 'people-outline', title: family.name || 'Family', value: names, onPress: () => router.push('/settings/members') });
  }
  if (ready) {
    spaceItems.push({
      key: 'categories', icon: 'pricetags-outline', title: space === 'family' ? 'Family categories' : 'Personal categories',
      value: String(shown), onPress: () => router.push('/settings/categories'),
    });
  }
  const themeName = COLOR_THEMES.find((t) => t.id === colorThemeId)?.name ?? '';

  return (
    <Screen title="Settings" spaces>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: barSpace + spacing.xxl }]}>
        {spaceItems.length > 0 && <SettingsGroup title={space === 'family' ? 'Family' : 'Personal'} items={spaceItems} />}
        <SettingsGroup title="App" items={[
          { key: 'appearance', icon: 'color-palette-outline', title: 'Appearance', value: `${themeName} · ${APPEARANCE[preference]}`, onPress: () => router.push('/settings/appearance') },
        ]} />
        {ready && <SettingsGroup title="Data" items={[
          {
            key: 'export', icon: 'download-outline', title: space === 'family' ? 'Export family CSV' : 'Export personal CSV', chevron: false,
            onPress: () => { shareCsv(toCsv(expenses, categories, members)).catch((e) => Alert.alert('Export failed', e.message)); },
          },
        ]} />}
        <SettingsGroup title="Account" items={[
          { key: 'me', icon: 'person-circle-outline', title: user.email },
          { key: 'out', icon: 'log-out-outline', title: 'Sign out', destructive: true, chevron: false, onPress: leave },
        ]} />
        <Text style={styles.note}>{PRIVACY}</Text>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  content: { ...column, padding: spacing.lg, gap: spacing.xl },
  note: { color: c.textSecondary, fontSize: fontSize.sm, textAlign: 'center' },
}));
