import { dueDates, occurrences, scheduleText, type Rule } from '../recurring';

test('monthly on the 31st clamps to the month end, leap years included', () => {
  expect(occurrences({ every: 'month', day: 31 }, '2027-01-01', '2027-04-30')).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  expect(occurrences({ every: 'month', day: 31 }, '2028-02-01', '2028-02-29')).toEqual(['2028-02-29']);
});

test('weekly on a weekday (1 = Monday)', () => {
  expect(occurrences({ every: 'week', weekday: 1 }, '2027-02-01', '2027-02-14')).toEqual(['2027-02-01', '2027-02-08']);
  expect(occurrences({ every: 'week', weekday: 7 }, '2027-02-01', '2027-02-14')).toEqual(['2027-02-07', '2027-02-14']);
});

test('yearly; 29 February falls on the 28th in other years', () => {
  expect(occurrences({ every: 'year', monthDay: '02-29' }, '2027-01-01', '2028-12-31')).toEqual(['2027-02-28', '2028-02-29']);
  expect(occurrences({ every: 'year', monthDay: '12-24' }, '2027-01-01', '2027-12-23')).toEqual([]);
});

test('an empty or reversed range has no dates', () => {
  expect(occurrences({ every: 'month', day: 5 }, '2027-02-06', '2027-02-05')).toEqual([]);
});

test('due dates: after the cursor, up to today and the end date; none when paused', () => {
  const rule = { schedule: { every: 'month', day: 5 }, startDate: '2027-01-05', bookedThrough: '2027-01-05', active: true } as Rule;
  expect(dueDates(rule, '2027-04-10')).toEqual(['2027-02-05', '2027-03-05', '2027-04-05']);
  expect(dueDates({ ...rule, endDate: '2027-03-01' }, '2027-04-10')).toEqual(['2027-02-05']);
  expect(dueDates({ ...rule, active: false }, '2027-04-10')).toEqual([]);
  expect(dueDates(rule, '2027-02-04')).toEqual([]);
  // Never before the start date, even with an older cursor.
  expect(dueDates({ ...rule, startDate: '2027-03-01', bookedThrough: '2027-01-01' }, '2027-04-10')).toEqual(['2027-03-05', '2027-04-05']);
});

test('schedule text', () => {
  expect(scheduleText({ every: 'month', day: 31 })).toBe('Monthly on the 31st');
  expect(scheduleText({ every: 'month', day: 2 })).toBe('Monthly on the 2nd');
  expect(scheduleText({ every: 'month', day: 13 })).toBe('Monthly on the 13th');
  expect(scheduleText({ every: 'month', day: 23 })).toBe('Monthly on the 23rd');
  expect(scheduleText({ every: 'week', weekday: 1 })).toBe('Weekly on Monday');
  expect(scheduleText({ every: 'year', monthDay: '02-29' })).toBe('Yearly on 29 Feb');
});
