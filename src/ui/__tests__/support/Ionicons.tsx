// Jest stand-in for @expo/vector-icons/Ionicons: the real one loads fonts through
// expo-asset, which only resolves inside the app bundle. Keeps the real glyph map, and
// renders no text so accessible names of buttons stay as their labels.
import { View } from 'react-native';
import glyphMap from '@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json';

function Ionicons({ name, color }: { name: string; color?: string }) {
  if (!(name in glyphMap)) throw new Error(`Unknown Ionicons name: ${name}`);
  return <View testID={`icon-${name}`} style={{ borderColor: color }} />;
}
Ionicons.glyphMap = glyphMap;

export default Ionicons;
