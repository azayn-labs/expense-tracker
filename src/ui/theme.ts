export type ThemePreference = 'system' | 'light' | 'dark';
export type Scheme = 'light' | 'dark';

export interface Palette {
  /** Header and sign-in background; the logo navy in both themes. */
  navy: string;
  onNavy: string;
  onNavyMuted: string;
  /** Text fields on the navy pages (sign-in, onboarding), the same in both themes. */
  navyField: string;
  navyFieldText: string;
  navyFieldMuted: string;
  /** Primary buttons and selected chips. */
  violet: string;
  onPrimary: string;
  /** Violet-coloured text on cards (links, row actions). */
  accent: string;
  background: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  danger: string;
  warnBackground: string;
  warnText: string;
}

export const light: Palette = {
  navy: '#07033A',
  onNavy: '#FFFFFF',
  onNavyMuted: '#C9C6E8',
  navyField: '#FFFFFF',
  navyFieldText: '#14122B',
  navyFieldMuted: '#6B6885',
  violet: '#4B22E8',
  onPrimary: '#FFFFFF',
  accent: '#4B22E8',
  background: '#F4F4FB',
  card: '#FFFFFF',
  text: '#14122B',
  muted: '#6B6885',
  border: '#DEDCEC',
  danger: '#B3261E',
  warnBackground: '#FFF1CC',
  warnText: '#14122B',
};

export const dark: Palette = {
  navy: '#07033A',
  onNavy: '#FFFFFF',
  onNavyMuted: '#C9C6E8',
  navyField: '#FFFFFF',
  navyFieldText: '#14122B',
  navyFieldMuted: '#6B6885',
  violet: '#4B22E8',
  onPrimary: '#FFFFFF',
  accent: '#A99BFF',
  background: '#0C0A1F',
  card: '#18152F',
  text: '#ECEAF7',
  muted: '#A9A5C4',
  border: '#2E2A4D',
  danger: '#FF8A80',
  warnBackground: '#3A2E0A',
  warnText: '#FFE7A3',
};

export function resolveScheme(pref: ThemePreference, phone: 'light' | 'dark' | null | undefined): Scheme {
  if (pref !== 'system') return pref;
  return phone === 'dark' ? 'dark' : 'light';
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/** WCAG 2 contrast ratio between two #RRGGBB colours, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Keeps content readable on the unfolded inner screen. */
export const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;
