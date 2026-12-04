import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { shareCsv } from '../../src/data/export';
import { toCsv } from '../../src/domain/csv';
import { categoryIcon } from '../../src/ui/categoryIcons';
import { Button, Chip, Section } from '../../src/ui/controls';
import { PRIVACY } from '../../src/ui/Gate';
import { useSession } from '../../src/ui/SessionProvider';
import { ThemePicker } from '../../src/ui/ThemePicker';
import { column } from '../../src/ui/theme';
import { makeStyles, useTheme } from '../../src/ui/ThemeProvider';

export default function Settings() {
  const styles = useStyles();
  const { colors, scheme } = useTheme();
  const { uid, family, expenses, categories, members, invite, removeMember, addCategory, setCategoryArchived, leave } = useSession();
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('');
  const [invited, setInvited] = useState<string | null>(null);
  const owner = family.ownerUid === uid;

  const confirmRemove = (id: string, name: string) =>
    Alert.alert(`Remove ${name}?`, 'They lose access. Their shared expenses stay.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeMember(id) },
    ]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{family.name}</Text>
      <Section title={owner ? 'Members (tap to remove)' : 'Members'}>
        {members.filter((m) => m.active).map((m) => (
          <Chip key={m.uid} label={m.uid === family.ownerUid ? `${m.name} (owner)` : m.name} selected={false}
            disabled={!owner || m.uid === uid} onPress={() => confirmRemove(m.uid, m.name)} />
        ))}
      </Section>
      {owner && (
        <View style={styles.group}>
          <TextInput accessibilityLabel="Email to invite" placeholder="Their Google email address" placeholderTextColor={colors.muted}
            value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" keyboardAppearance={scheme} style={styles.input} />
          <Button label="Invite" icon="person-add-outline" disabled={!/^\S+@\S+\.\S+$/.test(email.trim())}
            onPress={() => { invite(email); setInvited(email.trim()); setEmail(''); }} />
          {invited && <Text style={styles.text}>Invite saved for {invited}. Send them the app yourself; they sign in with that address.</Text>}
        </View>
      )}
      <Section title="Categories (tap to hide or show)">
        {categories.map((c) => (
          <Chip key={c.id} label={c.archived ? `${c.name} (hidden)` : c.name} icon={categoryIcon(c.id)} selected={!c.archived}
            onPress={() => setCategoryArchived(c.id, !c.archived)} />
        ))}
      </Section>
      <View style={styles.group}>
        <TextInput accessibilityLabel="New category" placeholder="New category" placeholderTextColor={colors.muted}
          value={category} onChangeText={setCategory} maxLength={40} keyboardAppearance={scheme} style={styles.input} />
        <Button label="Add category" icon="add-circle-outline" disabled={!category.trim()} onPress={() => { addCategory(category.trim()); setCategory(''); }} />
      </View>
      <ThemePicker />
      <Button label="Recently deleted" icon="time-outline" onPress={() => router.push('/deleted')} />
      <Button label="Export CSV (includes your private expenses)" icon="download-outline"
        onPress={() => { shareCsv(toCsv(expenses, categories, members)).catch((e) => Alert.alert('Export failed', e.message)); }} />
      <Text style={styles.text}>{PRIVACY}</Text>
      <Button label="Sign out" icon="log-out-outline" kind="danger" onPress={leave} />
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) => StyleSheet.create({
  screen: { backgroundColor: colors.background },
  content: { ...column, padding: 16, gap: 18 },
  title: { color: colors.text, fontSize: 22, fontWeight: '800' },
  group: { gap: 8 },
  input: { backgroundColor: colors.card, borderRadius: 10, borderWidth: 1, borderColor: colors.border, padding: 12, color: colors.text },
  text: { color: colors.muted },
}));
