import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { inviteDoc } from '../data/paths';
import { readFromServer } from '../data/store';
import { acceptInviteWrites, type User, type Write } from '../domain/documents';
import { Button, inputStyle } from './controls';
import { fontSize, radius, spacing } from './look/metrics';
import { friendlyError } from './errors';
import { ScreenBackground } from './ScreenBackground';
import { Text, TextInput } from './Text';
import { column } from './theme';
import { makeStyles, useTheme } from './ThemeProvider';

// The full logo, cropped to its tile with transparent corners (assets/brand/logo.png).
const LOGO = require('../../assets/brand/logo.png');

export const PRIVACY =
  'Your personal space is hidden from everyone in the family. Whoever owns the Firebase project can still read all data.';

function Page({ title, error, children }: { title?: string; error: string | null; children: React.ReactNode }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <ScreenBackground style={{ paddingTop: insets.top }}>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {error && <Text style={styles.error}>{friendlyError(error)}</Text>}
      {children}
    </ScrollView>
    </ScreenBackground>
  );
}

export function SignIn({ error, onSignIn }: { error: string | null; onSignIn: () => void }) {
  const styles = useStyles();
  return (
    // The logo carries the name "Azayn Expense Tracker", so the page needs no text title.
    <Page error={error}>
      <Image source={LOGO} accessibilityLabel="Azayn Expense Tracker logo" style={styles.logo} resizeMode="contain" />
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
      <ActivityIndicator color={colors.primary} size="large" />
      <Text style={styles.text}>The first time, this needs an internet connection.</Text>
      {onSignOut && <Button label="Sign out" icon="log-out-outline" kind="secondary" onPress={onSignOut} />}
    </Page>
  );
}

interface OnboardingProps {
  user: User;
  error: string | null;
  onStartPersonal: () => void;
  onCreate: (name: string) => void;
  onAccept: (writes: Write[]) => void;
  onSignOut: () => void;
}

export function Onboarding({ user, error, onStartPersonal, onCreate, onAccept, onSignOut }: OnboardingProps) {
  const styles = useStyles();
  return (
    <Page title={`Hello, ${user.name}`} error={error}>
      <FamilySetup user={user} onCreate={onCreate} onAccept={(fid) => onAccept(acceptInviteWrites(fid, user))} />
      <Button label="Start my personal space" icon="person-outline" kind="secondary" onPress={onStartPersonal} />
      <Text style={styles.small}>{PRIVACY}</Text>
      <Button label="Sign out" icon="log-out-outline" kind="secondary" onPress={onSignOut} />
    </Page>
  );
}

/** Join a family you were invited to, or start one. Used on the welcome page and inside the Family space. */
export function FamilySetup({ user, onCreate, onAccept }: { user: User; onCreate: (name: string) => void; onAccept: (familyId: string) => void }) {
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
      (e) => setMessage(`Could not check for invites: ${friendlyError(e.message)}`),
    );
  }, [user.email]);
  useEffect(look, [look]);

  return (
    <View style={styles.group}>
      <Text style={styles.text}>{message}</Text>
      {invite ? (
        <Button label="Join the family" icon="people-outline" onPress={() => onAccept(invite)} />
      ) : (
        <Button label="Check again" icon="refresh-outline" kind="secondary" onPress={look} />
      )}
      <Text style={styles.text}>Or start a new family:</Text>
      <TextInput accessibilityLabel="Family name" placeholder="Family name" placeholderTextColor={colors.textTertiary} selectionColor={colors.primary} cursorColor={colors.primary} value={name} onChangeText={setName} maxLength={100} style={styles.input} />
      <Button label="Create family" icon="home-outline" disabled={!name.trim()} onPress={() => onCreate(name.trim())} />
    </View>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  content: { ...column, flexGrow: 1, justifyContent: 'center', padding: spacing.xxl, gap: spacing.lg },
  title: { color: c.textPrimary, fontSize: fontSize.display, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5 },
  text: { color: c.textSecondary, textAlign: 'center', fontSize: fontSize.lg },
  small: { color: c.textSecondary, textAlign: 'center', fontSize: fontSize.sm },
  error: { backgroundColor: c.errorBg, color: c.error, padding: spacing.md, borderRadius: radius.md, fontSize: fontSize.md },
  input: inputStyle(c),
  group: { gap: spacing.lg },
  logo: { width: 220, height: 220, alignSelf: 'center', borderRadius: 28 },
}));
