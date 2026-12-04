import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { shareCsv } from '../../src/data/export';
import { toCsv } from '../../src/domain/csv';
import { isInviteEmail } from '../../src/domain/email';
import { categoryIcon } from '../../src/ui/categoryIcons';
import { Button, Chip, inputStyle, panelStyle, Section } from '../../src/ui/controls';
import { PRIVACY } from '../../src/ui/Gate';
import { fontSize, spacing } from '../../src/ui/look/metrics';
import { useTabBarSpace } from '../../src/ui/FloatingTabBar';
import { Screen } from '../../src/ui/Screen';
import { useConfirm } from '../../src/ui/useConfirm';
import { useSpaceReady } from '../../src/ui/SpacePanel';
import { useSpace } from '../../src/ui/SpaceProvider';
import { useSession } from '../../src/ui/SessionProvider';
import { Text, TextInput } from '../../src/ui/Text';
import { ThemePicker } from '../../src/ui/ThemePicker';
import { column } from '../../src/ui/theme';
import { makeStyles, useTheme } from '../../src/ui/ThemeProvider';

export default function Settings() {
  const styles = useStyles();
  const barSpace = useTabBarSpace();
  const { colors } = useTheme();
  const { uid, family, expenses, categories, members, invite, removeMember, addCategory, setCategoryArchived, leave } = useSession();
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('');
  const [invited, setInvited] = useState<string | null>(null);
  const owner = family?.ownerUid === uid;
  const { space } = useSpace();
  const ready = useSpaceReady();
  const inFamily = space === 'family' && family !== null;

  const { confirm, sheet } = useConfirm();
  const confirmRemove = async (id: string, name: string) => {
    const yes = await confirm({
      title: `Remove ${name}?`, message: 'They lose access to the family. Their family expenses stay.',
      action: 'Remove', icon: 'person-remove-outline', destructive: true,
    });
    if (yes) removeMember(id);
  };

  return (
    <Screen title="Settings" spaces>
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: barSpace + spacing.xxl }]} keyboardShouldPersistTaps="handled">
      {inFamily && (<>
      <View style={styles.family}>
        <Text style={styles.label}>Family</Text>
        <Text style={styles.title}>{family?.name}</Text>
      </View>
      <Section title={owner ? 'Members (tap to remove)' : 'Members'}>
        {members.filter((m) => m.active).map((m) => (
          <Chip key={m.uid} label={m.uid === family?.ownerUid ? `${m.name} (owner)` : m.name} selected={false}
            disabled={!owner || m.uid === uid} onPress={() => confirmRemove(m.uid, m.name)} />
        ))}
      </Section>
      {owner && (
        <View style={styles.group}>
          <TextInput accessibilityLabel="Email to invite" placeholder="Their Google email address" placeholderTextColor={colors.textTertiary} selectionColor={colors.primary} cursorColor={colors.primary}
            value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" style={styles.input} />
          <Button label="Invite" icon="person-add-outline" disabled={!isInviteEmail(email)}
            onPress={() => { invite(email); setInvited(email.trim()); setEmail(''); }} />
          {invited && <Text style={styles.text}>Invite saved for {invited}. Send them the app yourself; they sign in with that address.</Text>}
        </View>
      )}
      </>)}
      {ready && (<>
      <Section title={`${space === 'family' ? 'Family' : 'Personal'} categories (tap to hide or show)`}>
        {categories.map((c) => (
          <Chip key={c.id} label={c.archived ? `${c.name} (hidden)` : c.name} icon={categoryIcon(c.id)} selected={!c.archived}
            onPress={() => setCategoryArchived(c.id, !c.archived)} />
        ))}
      </Section>
      <View style={styles.group}>
        <TextInput accessibilityLabel="New category" placeholder="New category" placeholderTextColor={colors.textTertiary} selectionColor={colors.primary} cursorColor={colors.primary}
          value={category} onChangeText={setCategory} maxLength={40} style={styles.input} />
        <Button label="Add category" icon="add-circle-outline" disabled={!category.trim()} onPress={() => { addCategory(category.trim()); setCategory(''); }} />
      </View>
      </>)}
      <ThemePicker />
      {ready && <Button label="Recently deleted" icon="time-outline" kind="secondary" onPress={() => router.push('/deleted')} />}
      {ready && <Button label={space === 'family' ? 'Export family CSV' : 'Export personal CSV'} icon="download-outline" kind="secondary"
        onPress={() => { shareCsv(toCsv(expenses, categories, members)).catch((e) => Alert.alert('Export failed', e.message)); }} />}
      <Text style={styles.text}>{PRIVACY}</Text>
      <Button label="Sign out" icon="log-out-outline" kind="danger" onPress={leave} />
    </ScrollView>
    {sheet}
    </Screen>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  content: { ...column, padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxl },
  family: { ...panelStyle(c), padding: spacing.lg, gap: spacing.xs },
  label: { color: c.textTertiary, fontSize: fontSize.xs, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1.2 },
  title: { color: c.textPrimary, fontSize: fontSize.xl, fontWeight: '700' },
  group: { gap: spacing.sm },
  input: inputStyle(c),
  text: { color: c.textSecondary, fontSize: fontSize.sm },
}));
