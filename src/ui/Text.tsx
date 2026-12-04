// The app's Text and TextInput, after Azayn Health's shared/ui/text.tsx (healthu @ 26362f7): import these, never the
// ones from 'react-native'. They put the whole app in Inter by turning `fontWeight` into the matching Inter family,
// because Android ignores fontWeight once a custom font is named. A style that already names a fontFamily is left alone.
import { StyleSheet, Text as RNText, TextInput as RNTextInput, type TextInputProps, type TextProps, type TextStyle } from 'react-native';
import { fonts } from './look/metrics';

export function fontFamilyFor(weight: TextStyle['fontWeight']): string {
  switch (weight) {
    case '500': return fonts.medium;
    case '600': return fonts.semibold;
    case '700': case 'bold': return fonts.bold;
    case '800': case '900': return fonts.extrabold;
    default: return fonts.regular;
  }
}

function withInter(style: TextProps['style']): TextProps['style'] {
  const flat: TextStyle = StyleSheet.flatten(style) ?? {};
  if (flat.fontFamily) return style;
  const { fontWeight, ...rest } = flat;
  return { ...rest, fontFamily: fontFamilyFor(fontWeight) };
}

export function Text({ style, ...props }: TextProps) {
  return <RNText style={withInter(style)} {...props} />;
}

export function TextInput({ style, ...props }: TextInputProps) {
  return <RNTextInput style={withInter(style)} {...props} />;
}
