import { ScrollView, StyleSheet, View } from 'react-native';
import { Button } from './controls';
import { FamilySetup } from './Gate';
import { fontSize, radius, spacing } from './look/metrics';
import { REMOVED, useSession } from './SessionProvider';
import { useSpace } from './SpaceProvider';
import { Text } from './Text';
import { column } from './theme';
import { makeStyles } from './ThemeProvider';

/** True when the space on screen can be used: an active family, or a personal space that exists. */
export function useSpaceReady(): boolean {
  const { space } = useSpace();
  const { familyState, personal } = useSession();
  return space === 'family' ? familyState.state === 'ready' : personal;
}

/** What the space on screen shows until it can be used: set up a family, rejoin, or start the personal space. */
export function SpacePanel() {
  const styles = useStyles();
  const { space } = useSpace();
  const { user, familyState, createFamily, acceptInvite, startPersonal } = useSession();
  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {space === 'personal' ? (
        <View style={styles.group}>
          <Text style={styles.text}>Your personal space is only for you: nobody in the family sees it.</Text>
          <Button label="Start my personal space" icon="person-outline" onPress={startPersonal} />
        </View>
      ) : familyState.state === 'connecting' ? (
        <Text style={styles.text}>Connecting to the family…</Text>
      ) : (
        <View style={styles.group}>
          {familyState.state === 'removed' && <Text style={styles.notice}>{REMOVED}</Text>}
          <FamilySetup user={user} onCreate={createFamily} onAccept={acceptInvite} />
        </View>
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  content: { ...column, padding: spacing.lg, gap: spacing.lg },
  group: { gap: spacing.lg },
  text: { color: c.textSecondary, fontSize: fontSize.lg, textAlign: 'center' },
  notice: { backgroundColor: c.warningBg, color: c.warning, padding: spacing.md, borderRadius: radius.md, fontSize: fontSize.md },
}));
