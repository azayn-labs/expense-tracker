// Jest stand-in for expo-linear-gradient: a View that keeps `colors` so tests can read the fill.
import { View, type ViewProps } from 'react-native';

export function LinearGradient({ colors, ...props }: ViewProps & { colors: readonly string[] }) {
  return <View testID="gradient" {...props} {...{ colors }} />;
}
