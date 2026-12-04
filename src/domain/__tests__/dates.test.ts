import { addDays, isValidDate, monthKey, previousMonth, todayLocal } from '../dates';

test('today is local, not UTC', () => {
  expect(todayLocal(new Date(2027, 0, 1, 0, 5))).toBe('2027-01-01');
  expect(todayLocal(new Date(2026, 11, 31, 23, 55))).toBe('2026-12-31');
});

test('months', () => {
  expect(monthKey('2027-01-31')).toBe('2027-01');
  expect(previousMonth('2027-01')).toBe('2026-12');
  expect(previousMonth('2027-11')).toBe('2027-10');
});

test('dates', () => {
  expect(isValidDate('2028-02-29')).toBe(true);
  expect(isValidDate('2027-02-29')).toBe(false);
  expect(isValidDate('2027-13-01')).toBe(false);
  expect(isValidDate('2027-1-1')).toBe(false);
});

test('stepping days crosses months, years and clock changes', () => {
  expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  expect(addDays('2027-03-27', 2)).toBe('2027-03-29');
  expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
});
