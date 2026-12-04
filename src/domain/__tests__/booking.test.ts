import { planBookings } from '../booking';
import type { Rule } from '../recurring';

const r = (o: Partial<Rule>): Rule => ({
  id: 'r', kind: 'expense', mode: 'fixed', amountCents: 100, note: '', schedule: { every: 'month', day: 5 },
  startDate: '2027-01-05', bookedThrough: '2027-01-05', active: true, createdBy: 'ana', createdAt: 1, categoryId: 'home', ...o,
});
const today = '2027-03-10';

test('fixed dates are booked by any member, oldest first; variable ones wait for their creator, oldest only', () => {
  const plan = planBookings([r({ id: 'a' }), r({ id: 'b', mode: 'variable' })], today, 'olu', 'family', ['ana', 'olu']);
  expect(plan.book.map((b) => `${b.rule.id}:${b.date}`)).toEqual(['a:2027-02-05', 'a:2027-03-05']);
  expect(plan.due).toEqual([]);                                   // olu is not b's creator
  const mine = planBookings([r({ id: 'b', mode: 'variable' })], today, 'ana', 'family', ['ana', 'olu']);
  expect(mine.due.map((d) => d.date)).toEqual(['2027-02-05']);
  expect(mine.book).toEqual([]);
});

test('bookings from several rules are interleaved by date', () => {
  const plan = planBookings([r({ id: 'a', schedule: { every: 'month', day: 20 }, bookedThrough: '2027-01-20' }), r({ id: 'b' })], today, 'ana', 'family', ['ana']);
  expect(plan.book.map((b) => `${b.rule.id}:${b.date}`)).toEqual(['b:2027-02-05', 'a:2027-02-20', 'b:2027-03-05']);
});

test("a family rule whose creator left is stopped and books nothing", () => {
  const plan = planBookings([r({ id: 'a' })], today, 'olu', 'family', ['olu']);
  expect(plan.stopped.map((x) => x.id)).toEqual(['a']);
  expect(plan.book).toEqual([]);
});

test('a cross-space transfer rule is booked only by its creator; personal rules by their owner', () => {
  const cross = r({ id: 't', kind: 'transfer', pocketId: 'p', toPocketId: 'q', toSpace: 'personal', categoryId: undefined });
  expect(planBookings([cross], today, 'olu', 'family', ['ana', 'olu']).book).toEqual([]);
  expect(planBookings([cross], today, 'ana', 'family', ['ana', 'olu']).book).toHaveLength(2);
  expect(planBookings([r({ id: 'p', createdBy: 'me' })], today, 'me', 'personal', []).book).toHaveLength(2);
});

test('a paused rule produces nothing', () => {
  const plan = planBookings([r({ active: false }), r({ active: false, mode: 'variable' })], today, 'ana', 'family', ['ana']);
  expect(plan).toEqual({ book: [], due: [], stopped: [] });
});

test('a rule still waiting to sync books nothing yet (the server would refuse it)', () => {
  expect(planBookings([r({ pending: true })], today, 'ana', 'family', ['ana']).book).toEqual([]);
  expect(planBookings([r({ pending: true, mode: 'variable' })], today, 'ana', 'family', ['ana']).due).toHaveLength(1);
});
