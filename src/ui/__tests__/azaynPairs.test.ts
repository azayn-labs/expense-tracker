// Colour pairs Azayn draws that Azayn Health's own checks (colorThemes.test.ts) do not cover, over all 7 themes
// in both appearances, including the hand-written Azayn Blue. Text on the ground is checked under the aurora too.
import { switchColors } from '../controls';
import { COLOR_THEMES } from '../look/colorThemes';
import { contrast, hexToRgb, rgbToHex } from '../look/themeGenerator';

type Rgb = [number, number, number];
/** Paints a colour ('#rrggbb' or 'rgba(r, g, b, a)') over an opaque '#rrggbb'. */
function over(colour: string, base: string): string {
  const m = colour.match(/rgba?\(([^)]+)\)/);
  if (!m) return colour;
  const [r, g, b, a = 1] = m[1].split(',').map(Number);
  const under = hexToRgb(base);
  return rgbToHex([r, g, b].map((v, i) => v * a + under[i] * (1 - a)) as Rgb);
}

const variants = COLOR_THEMES.flatMap((t) => (['dark', 'light'] as const).map((s) => [`${t.id}/${s}`, t[s]] as const));

test.each(variants)('%s: Azayn text pairs are readable (4.5:1)', (_, v) => {
  const c = v.colors;
  // The aurora is strongest at its first stop, at the very top, where only the status bar and the screen title
  // (textPrimary) sit; body text starts lower, from about the aurora's middle stop.
  const top = over(v.aurora[0], c.background);
  const middle = over(v.aurora[1], c.background);
  const pairs: [string, string, string][] = [
    ['title on the aurora top', c.textPrimary, top],
    ['textSecondary on ground', c.textSecondary, c.background],
    ['textSecondary on the aurora middle', c.textSecondary, middle],
    ['textSecondary on controlGlass', c.textSecondary, c.controlGlass],
    ['textSecondary on surface', c.textSecondary, c.surface],
    ['textPrimary on selected chip', c.textPrimary, over(c.primaryTint, c.background)],
    ['textPrimary on selected chip under the aurora', c.textPrimary, over(c.primaryTint, middle)],
    ['textPrimary on raised segment', c.textPrimary, c.surface3],
    ['warning on surface', c.warning, c.surface],
    ['warning on warningBg', c.warning, c.warningBg],
    ['error on errorBg', c.error, c.errorBg],
  ];
  for (const [what, fg, bg] of pairs) expect([what, Number(contrast(fg, bg).toFixed(2)) >= 4.5]).toEqual([what, true]);
});

test.each(variants)('%s: the refund switch shows its state (3:1)', (_, v) => {
  const s = switchColors(v.colors);
  expect(['on: knob vs track', contrast(s.thumbOn, s.trackOn) >= 3]).toEqual(['on: knob vs track', true]);
  expect(['off: knob vs track', contrast(s.thumbOff, s.trackOff) >= 3]).toEqual(['off: knob vs track', true]);
  expect(['on vs off knob', contrast(s.thumbOn, s.thumbOff) >= 1.5]).toEqual(['on vs off knob', true]);
});
