import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { isInviteEmail } from '../../src/domain/email';
import { Button, inputStyle } from '../../src/ui/controls';
import { fontSize, spacing } from '../../src/ui/look/metrics';
import { Screen } from '../../src/ui/Screen';
import { useSession } from '../../src/ui/SessionProvider';
import { SettingsGroup } from '../../src/ui/SettingsGroup';
import { Text, TextInput } from '../../src/ui/Text';
import { column } from '../../src/ui/theme';
import { makeStyles, useTheme } from '../../src/ui/ThemeProvider';
import { useConfirm } from '../../src/ui/useConfirm';

export default function Members() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { uid, family, members, invite, removeMember } = useSession();
  const { confirm, sheet } = useConfirm();
  const [email, setEmail] = useState('');
  const [invited, setInvited] = useState<string | null>(null);
  const owner = family?.ownerUid === uid;

  const confirmRemove = async (id: string, name: string) => {
    const yes = await confirm({
      title: `Remove ${name}?`, message: 'They lose access to the family. Their family expenses stay.',
      action: 'Remove', icon: 'person-remove-outline', destructive: true,
    });
    if (yes) removeMember(id);
  };

  return (
    <Screen title={family?.name || 'Family'} back>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <SettingsGroup title={owner ? 'Members (tap to remove)' : 'Members'} items={members.filter((m) => m.active).map((m) => ({
          key: m.uid,
          icon: m.uid === family?.ownerUid ? 'star-outline' : 'person-outline',
          title: m.name,
          value: m.uid === family?.ownerUid ? 'owner' : undefined,
          chevron: false,
          onPress: owner && m.uid !== uid ? () => confirmRemove(m.uid, m.name) : undefined,
        }))} />
        {owner && (
          <View style={styles.group}>
            <Text style={styles.heading}>Invite</Text>
            <TextInput accessibilityLabel="Email to invite" placeholder="Their Google email address" placeholderTextColor={colors.textTertiary}
              selectionColor={colors.primary} cursorColor={colors.primary}
              value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" style={styles.input} />
            <Button label="Invite" icon="person-add-outline" disabled={!isInviteEmail(email)}
              onPress={() => { invite(email); setInvited(email.trim()); setEmail(''); }} />
            {invited && <Text style={styles.text}>Invite saved for {invited}. Send them the app yourself; they sign in with that address.</Text>}
          </View>
        )}
      </ScrollView>
      {sheet}
    </Screen>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  content: { ...column, padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxl },
  group: { gap: spacing.sm },
  heading: { color: c.textSecondary, fontSize: fontSize.xs, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1.2 },
  input: inputStyle(c),
  text: { color: c.textSecondary, fontSize: fontSize.sm },
}));
