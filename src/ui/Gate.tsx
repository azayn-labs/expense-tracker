import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { inviteDoc } from '../data/paths';
import { readFromServer } from '../data/store';
import { acceptInviteWrites, type User, type Write } from '../domain/documents';
import { Button } from './controls';
import { column } from './theme';
import { makeStyles, useTheme } from './ThemeProvider';

export const PRIVACY =
  '"Only me" expenses are hidden from other family members. Whoever owns the Firebase project can still read all data.';

function Page({ title, error, children }: { title: string; error: string | null; children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{title}</Text>
      {error && <Text style={styles.error}>{error}</Text>}
      {children}
    </ScrollView>
  );
}

export function SignIn({ error, onSignIn }: { error: string | null; onSignIn: () => void }) {
  const styles = useStyles();
  return (
    <Page title="Azayn Expense Tracker" error={error}>
      <Text style={styles.text}>Track your family's spending together.</Text>
      <Button label="Sign in with Google" onPress={onSignIn} />
    </Page>
  );
}

export function Connecting({ error, onSignOut }: { error: string | null; onSignOut?: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Page title="Connecting…" error={error}>
      <ActivityIndicator color={colors.onNavy} size="large" />
      <Text style={styles.text}>The first time, this needs an internet connection.</Text>
      {onSignOut && <Button label="Sign out" icon="log-out-outline" onPress={onSignOut} />}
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
  const styles = useStyles();
  const { colors } = useTheme();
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
        <Button label="Join the family" icon="people-outline" onPress={() => onAccept(acceptInviteWrites(invite, user))} />
      ) : (
        <Button label="Check again" icon="refresh-outline" onPress={look} />
      )}
      <Text style={styles.text}>Or start a new family:</Text>
      <TextInput accessibilityLabel="Family name" placeholder="Family name" placeholderTextColor={colors.navyFieldMuted} value={name} onChangeText={setName} maxLength={100} keyboardAppearance="light" style={styles.input} />
      <Button label="Create family" icon="home-outline" disabled={!name.trim()} onPress={() => onCreate(name.trim())} />
      <Text style={styles.small}>{PRIVACY}</Text>
      <Button label="Sign out" icon="log-out-outline" onPress={onSignOut} />
    </Page>
  );
}

const useStyles = makeStyles((colors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navy },
  content: { ...column, flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 },
  title: { color: colors.onNavy, fontSize: 28, fontWeight: '800', textAlign: 'center' },
  text: { color: colors.onNavy, textAlign: 'center', fontSize: 15 },
  small: { color: colors.onNavyMuted, textAlign: 'center', fontSize: 13 },
  error: { backgroundColor: colors.warnBackground, color: colors.warnText, padding: 12, borderRadius: 8 },
  input: { backgroundColor: colors.navyField, borderRadius: 10, padding: 14, color: colors.navyFieldText },
}));
