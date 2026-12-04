import type { IconName } from './categoryIcons';
import { Chip, Section } from './controls';
import type { ThemePreference } from './theme';
import { useTheme } from './ThemeProvider';

const OPTIONS: { value: ThemePreference; label: string; icon: IconName }[] = [
  { value: 'system', label: 'Follow phone', icon: 'phone-portrait-outline' },
  { value: 'light', label: 'Light', icon: 'sunny-outline' },
  { value: 'dark', label: 'Dark', icon: 'moon-outline' },
];

export function ThemePicker() {
  const { preference, setPreference } = useTheme();
  return (
    <Section title="Theme">
      {OPTIONS.map((o) => (
        <Chip key={o.value} label={o.label} icon={o.icon} selected={preference === o.value} onPress={() => setPreference(o.value)} />
      ))}
    </Section>
  );
}
