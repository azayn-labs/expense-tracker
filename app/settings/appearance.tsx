import { ScrollView, StyleSheet } from 'react-native';
import { spacing } from '../../src/ui/look/metrics';
import { Screen } from '../../src/ui/Screen';
import { column } from '../../src/ui/theme';
import { ThemePicker } from '../../src/ui/ThemePicker';
import { makeStyles } from '../../src/ui/ThemeProvider';

export default function Appearance() {
  const styles = useStyles();
  return (
    <Screen title="Appearance" back>
      <ScrollView contentContainerStyle={styles.content}><ThemePicker /></ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles(() => StyleSheet.create({ content: { ...column, padding: spacing.lg, paddingBottom: spacing.xxl } }));
