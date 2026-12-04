const MAX_CENTS = 100_000_000; // 1.000.000 €

/** Positive cents, or null when the input is not an unambiguous amount. */
export function parseAmount(input: string): number | null {
  const text = input.trim();
  // Plain digits with an optional decimal part, or both separators with grouping by three.
  const match =
    /^(\d+)(?:[.,](\d{1,2}))?$/.exec(text) ??
    /^(\d{1,3}(?:\.\d{3})+),(\d{1,2})$/.exec(text) ??
    /^(\d{1,3}(?:,\d{3})+)\.(\d{1,2})$/.exec(text);
  if (!match) return null;
  const euros = Number(match[1].replace(/[.,]/g, ''));
  const cents = euros * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return cents > 0 && cents <= MAX_CENTS ? cents : null;
}

export function formatCents(cents: number): string {
  const abs = Math.abs(cents);
  const euros = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+$)/g, '.');
  const rest = String(abs % 100).padStart(2, '0');
  return `${cents < 0 ? '-' : ''}${euros},${rest} €`;
}
