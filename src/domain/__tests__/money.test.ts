import { formatCents, parseAmount } from '../money';

test.each([
  ['12,50', 1250], ['12.50', 1250], ['12', 1200], ['0,5', 50], [' 7,05 ', 705],
  ['1.234,56', 123456], ['1,234.56', 123456], ['1000000', 100000000],
])('parses %s', (s, c) => expect(parseAmount(s)).toBe(c));

test.each(['', '0', '0,00', '-3', 'abc', '1.234', '1,234', '12,345', '1.23,45', '1000000,01', '1e3'])(
  'rejects %j', (s) => expect(parseAmount(s)).toBeNull(),
);

test('format', () => {
  expect(formatCents(123456)).toBe('1.234,56 €');
  expect(formatCents(-5)).toBe('-0,05 €');
});
