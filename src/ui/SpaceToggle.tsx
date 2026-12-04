import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet } from 'react-native';
import { radius } from './look/metrics';
import { useSpace } from './SpaceProvider';
import { makeStyles, useTheme } from './ThemeProvider';

/**
 * The space switch, top right of every tab's title: the icon shows the current space (people = Family,
 * person = Personal) and one tap switches. The add form names the destination, the guard against saving to the
 * wrong space.
 */
export function SpaceToggle() {
  const styles = useStyles();
  const { colors } = useTheme();
  const { space, setSpace } = useSpace();
  const [current, other] = space === 'family' ? ['Family', 'Personal'] : ['Personal', 'Family'];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Space: ${current}. Switch to ${other}`} hitSlop={8}
      onPress={() => setSpace(space === 'family' ? 'personal' : 'family')}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Ionicons name={space === 'family' ? 'people' : 'person'} size={20} color={colors.primary} />
    </Pressable>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  button: {
    width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center',
    backgroundColor: c.primaryTint, borderWidth: 1, borderColor: c.borderStrong,
  },
  pressed: { transform: [{ scale: 0.94 }] },
}));
