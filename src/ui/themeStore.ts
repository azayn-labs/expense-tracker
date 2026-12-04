import { File, Paths } from 'expo-file-system';
import { DEFAULT_COLOR_THEME_ID, isColorThemeId, type ColorThemeId } from './look/colorThemes';
import type { Space } from '../domain/types';
import type { ThemePreference } from './theme';

// A small file on the phone, not Firestore: the look is a per-device choice and must be readable synchronously at
// startup so the app never flashes the wrong theme.
/** Per-phone choices: appearance, colour theme and the last space used. */
export interface StoredLook { theme: ThemePreference; colorTheme: ColorThemeId; space?: Space }

const settingsFile = () => new File(Paths.document, 'settings.json');
const PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];
const SPACES: readonly Space[] = ['family', 'personal'];

/** Unknown or missing values read as the defaults; they are never written back from here. */
export function loadLook(): StoredLook {
  let stored: { theme?: unknown; colorTheme?: unknown; space?: unknown } | null = null;
  try {
    stored = JSON.parse(settingsFile().textSync());
  } catch {
    // Missing or unreadable: defaults.
  }
  const theme = stored?.theme;
  const colorTheme = stored?.colorTheme;
  const space = SPACES.includes(stored?.space as Space) ? (stored?.space as Space) : undefined;
  return {
    theme: PREFERENCES.includes(theme as ThemePreference) ? (theme as ThemePreference) : 'system',
    colorTheme: isColorThemeId(colorTheme) ? colorTheme : DEFAULT_COLOR_THEME_ID,
    ...(space ? { space } : {}),
  };
}

/**
 * Saves the given choices and keeps the others already in the file, so the theme and the space never overwrite
 * each other. Never throws: a failed save only means the choice is forgotten at the next start.
 */
export function saveLook(patch: Partial<StoredLook>): void {
  try {
    const next = { ...loadLook(), ...patch };
    const file = settingsFile();
    file.create({ overwrite: true });
    file.write(JSON.stringify(next));
  } catch (e) {
    console.warn('Could not save the theme choice', e);
  }
}
