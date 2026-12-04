// After Azayn Health's shared/ui/screen-background.tsx (healthu @ 26362f7): the theme's ground with a soft aurora
// pooling at the top edge and fading to nothing. Panels are solid; the wash shows in the gaps and above them.
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { makeStyles, useTheme } from './ThemeProvider';

export function ScreenBackground({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const { aurora } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.background, style]}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <LinearGradient colors={aurora} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={styles.aurora} />
      </View>
      {children}
    </View>
  );
}

const useStyles = makeStyles((c) => StyleSheet.create({
  background: { flex: 1, backgroundColor: c.background },
  aurora: { position: 'absolute', top: 0, left: 0, right: 0, height: 380 },
}));
