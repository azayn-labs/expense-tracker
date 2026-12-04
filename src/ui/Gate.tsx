import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { inviteDoc } from '../data/paths';
import { readFromServer } from '../data/store';
import { acceptInviteWrites, type User, type Write } from '../domain/documents';
import { Button } from './controls';
import { colors, column } from './theme';

export const PRIVACY =
  '"Only me" expenses are hidden from other family members. Whoever owns the Firebase project can still read all data.';

function Page({ title, error, children }: { title: string; error: string | null; children: React.ReactNode }) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{title}</Text>
      {error && <Text style={styles.error}>{error}</Text>}
      {children}
    </ScrollView>
  );
}

export function SignIn({ error, onSignIn }: { error: string | null; onSignIn: () => void }) {
  return (
    <Page title="Azayn Expense Tracker" error={error}>
      <Text style={styles.text}>Track your family's spending together.</Text>
      <Button label="Sign in with Google" onPress={onSignIn} />
    </Page>
  );
}

export function Connecting({ error, onSignOut }: { error: string | null; onSignOut?: () => void }) {
  return (
    <Page title="Connecting…" error={error}>
      <ActivityIndicator color="#fff" size="large" />
      <Text style={styles.text}>The first time, this needs an internet connection.</Text>
      {onSignOut && <Button label="Sign out" onPress={onSignOut} />}
    </Page>
  );
}

interface OnboardingProps {
  user: User;
  error: string | null;
  onCreate: (name: string) => void;
  onAccept: (writes: Write[]) => void;
  onSignOut: () => void;
}

export function Onboarding({ user, error, onCreate, onAccept, onSignOut }: OnboardingProps) {
  const [name, setName] = useState('');
  const [invite, setInvite] = useState<string | null>(null);
  const [message, setMessage] = useState('Looking for an invite…');
  const look = useCallback(() => {
    readFromServer(inviteDoc(user.email)).then(
      (data) => {
        setInvite(data?.familyId ?? null);
        setMessage(data ? 'You have been invited to a family.' : `No invite for ${user.email} yet.`);
      },
      (e) => setMessage(`Could not check for invites: ${e.message}`),
    );
  }, [user.email]);
  useEffect(look, [look]);

  return (
    <Page title={`Hello, ${user.name}`} error={error}>
      <Text style={styles.text}>{message}</Text>
      {invite ? (
        <Button label="Join the family" onPress={() => onAccept(acceptInviteWrites(invite, user))} />
      ) : (
        <Button label="Check again" onPress={look} />
      )}
      <Text style={styles.text}>Or start a new family:</Text>
      <TextInput accessibilityLabel="Family name" placeholder="Family name" placeholderTextColor={colors.muted} value={name} onChangeText={setName} maxLength={100} style={styles.input} />
      <Button label="Create family" disabled={!name.trim()} onPress={() => onCreate(name.trim())} />
      <Text style={styles.small}>{PRIVACY}</Text>
      <Button label="Sign out" onPress={onSignOut} />
    </Page>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navy },
  content: { ...column, flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 },
  title: { color: '#fff', fontSize: 28, fontWeight: '800', textAlign: 'center' },
  text: { color: '#fff', textAlign: 'center', fontSize: 15 },
  small: { color: '#C9C6E8', textAlign: 'center', fontSize: 13 },
  error: { backgroundColor: colors.warnBackground, color: colors.danger, padding: 12, borderRadius: 8 },
  input: { backgroundColor: '#fff', borderRadius: 10, padding: 14, color: colors.text },
});
