import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { Button } from '../../src/ui/controls';
import { colors, column } from '../../src/ui/theme';

export default function Settings() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Button label="Recently deleted" onPress={() => router.push('/deleted')} />
      <Text style={styles.text}>
        Not built yet: Google sign-in, family invites and members, category editing, sync, CSV export and the Azayn icon.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.background },
  content: { ...column, padding: 16, gap: 16 },
  text: { color: colors.muted },
});
