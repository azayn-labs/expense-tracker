import { File, Paths } from 'expo-file-system';
import type { ThemePreference } from './theme';

// A small file on the phone, not Firestore: the theme is a per-device choice and
// must be readable synchronously at startup so the app never flashes the wrong theme.
const settingsFile = () => new File(Paths.document, 'settings.json');
const PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];

export function loadThemePreference(): ThemePreference {
  try {
    const theme = JSON.parse(settingsFile().textSync())?.theme;
    return PREFERENCES.includes(theme) ? theme : 'system';
  } catch {
    return 'system';
  }
}

/** Never throws: a failed save only means the choice is forgotten at the next start. */
export function saveThemePreference(theme: ThemePreference): void {
  try {
    const file = settingsFile();
    file.create({ overwrite: true });
    file.write(JSON.stringify({ theme }));
  } catch (e) {
    console.warn('Could not save the theme preference', e);
  }
}
