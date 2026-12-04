import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { categoryIcon } from '../../src/ui/categoryIcons';
import { Button, Chip, inputStyle, Section } from '../../src/ui/controls';
import { spacing } from '../../src/ui/look/metrics';
import { Screen } from '../../src/ui/Screen';
import { useSession } from '../../src/ui/SessionProvider';
import { useSpace } from '../../src/ui/SpaceProvider';
import { TextInput } from '../../src/ui/Text';
import { column } from '../../src/ui/theme';
import { makeStyles, useTheme } from '../../src/ui/ThemeProvider';

export default function Categories() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { space } = useSpace();
  const { categories, addCategory, setCategoryArchived } = useSession();
  const [name, setName] = useState('');
  return (
    <Screen title={space === 'family' ? 'Family categories' : 'Personal categories'} back>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Section title="Tap to hide or show">
          {categories.map((c) => (
            <Chip key={c.id} label={c.archived ? `${c.name} (hidden)` : c.name} icon={categoryIcon(c.id)} selected={!c.archived}
              onPress={() => setCategoryArchived(c.id, !c.archived)} />
          ))}
        </Section>
        <View style={styles.group}>
          <TextInput accessibilityLabel="New category" placeholder="New category" placeholderTextColor={colors.textTertiary}
            selectionColor={colors.primary} cursorColor={colors.primary} value={name} onChangeText={setName} maxLength={40} style={styles.input} />
          <Button label="Add category" icon="add-circle-outline" disabled={!name.trim()} onPress={() => { addCategory(name.trim()); setName(''); }} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  content: { ...column, padding: spacing.lg, gap: spacing.xl, paddingBottom: spacing.xxl },
  group: { gap: spacing.sm },
  input: inputStyle(c),
}));
