export type ThemePreference = 'system' | 'light' | 'dark';
export type Scheme = 'light' | 'dark';

export function resolveScheme(pref: ThemePreference, phone: 'light' | 'dark' | null | undefined): Scheme {
  if (pref !== 'system') return pref;
  return phone === 'dark' ? 'dark' : 'light';
}

/** Keeps content readable on the unfolded inner screen. */
export const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;
