# Recurring Payments (Phase 4) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Recurring expenses, income and transfers, marked fixed or variable. The phones book fixed ones on the due
date. Variable ones wait in a "Due" list until the user confirms, adjusts or skips them. Any expense can be made
recurring from the add form ("Repeat"), so most rules are set up while entering the first payment.

**Architecture:**
- **Rules:** each space gets a `recurring` collection. A rule carries a schedule and a cursor, `bookedThrough`: the
  last date already booked or skipped.
- **Ids:** a booked item gets the id `${ruleId}_${date}`. A recurring transfer uses transferId `${ruleId}_${date}`.
- **One batch:** the item and the cursor advance are written together.
- **Exactly once:** `firestore.rules` accepts a booking only for a date after the cursor *before* the write, and only
  with the cursor at that date *after* it. A second booking of the same date is refused, even when another phone or
  a stale cache retries it.
- **No new totals:** balances and totals are still computed from records (approach A).

**Tech Stack:** Expo SDK 58, React Native, TypeScript strict, `@react-native-firebase/firestore`, Jest,
`@firebase/rules-unit-testing`.

**Spec:** `docs/superpowers/specs/2026-12-04-spaces-pockets-design.md`. Phase 4 covers "Recurring payments" (Decided
by the user), the recurring lines under "My calls", Data, Phones and Verification.

## Global Constraints
- Money is integer cents, EUR only. Dates are local `YYYY-MM-DD` strings. Phase 4 decides "today" with the phone's
  `todayLocal`.
- UI code never awaits a Firestore write. No transactions on the phone.
- `firestore.rules` is the only access control. Change it test-first. Deploy with `npm run deploy:rules`, and only
  with the user's go-ahead.
- A personal space's data never appears to anyone else.
- Schedules:
  - monthly on a day; days 29–31 clamp to the month's last day
  - weekly on a weekday, ISO 1 = Monday … 7 = Sunday
  - yearly on `MM-DD`; 02-29 falls on 02-28 in non-leap years
- An unconfirmed variable payment is never booked on a guess.
- A new rule never books dates before the day it was created. Every missed due date is booked with its own date, and
  one summary notice says how many were booked.
- A booked item's `createdBy` (and an expense's `paidBy`) is the rule's creator.
- When a member is removed, their family rules stop booking and the owner can see why.
- Checks: `npm run typecheck && npm test && npm run test:rules`.

## Review Focus
1. **App opened after weeks away.** Every missed fixed date is booked once, each with its own date, in its own month.
   One notice says "Booked N recurring payments" (Task 1: `dueDates` over a gap; Task 4: the summary count).
2. **Two family phones open at the same moment.** Both try to book the same date: exactly one succeeds and nothing is
   doubled (Task 3: a rules test replays a booking).
3. **A booked item is deleted, then the app reopens.** It is not booked again; the cursor stays put (Task 3: re-create
   refused; Task 2: the cursor is part of the booking batch).
4. **Monthly on the 31st, through February and April.** It books on 02-28 (02-29 in a leap year) and 04-30
   (Task 1).
5. **A rule's creator leaves the family.** Their fixed family rule stops booking for everyone. The rule list says why,
   and the owner can delete it (Task 3: a rules test; Task 5: the label).

## Decisions made in this plan (spec "Left to the builder", or spec silent)
- **No `due` documents.** Variable items are worked out on the phone: dates after `bookedThrough` up to today. The
  spec's server `due` collection belongs to phase 5, and it is safe to add then, because ids and cursor stay the same.
- **Order:** due dates are confirmed or skipped oldest first, so the cursor only moves forward one date at a time.
- **Who acts on what:**
  - Variable items: only the rule's creator confirms, adjusts or skips them, matching "notify the rule's creator".
  - Fixed family items, within the family space: any active member's phone books them.
  - Rules in a personal space, and cross-space transfer rules: only the creator's phone books them.
- **Where a rule lives:** a recurring transfer rule lives in its source pocket's space.
- **When the phone books:** only when the space's recurring snapshot came from the server (`fromCache === false`), so
  a stale cache does not produce refused batches.
- **Reminders:** until phase 5 brings push, the reminder is the Due list on the Expenses tab, shown every time the app
  opens.
- **Repeat from the expense form (user, 2026-12-04):**
  - The add form, and the screen of an existing expense its creator added by hand (not one booked by a rule), get a
    "Repeat" row: Off / Monthly / Weekly / Yearly.
  - The schedule is derived from the expense's date: its day of the month, its weekday, or its `MM-DD`.
  - When Repeat is on, a second row offers "Same amount, book it automatically" (fixed) or "Ask me to confirm the
    amount" (variable).
  - Saving writes the expense as an ordinary expense, plus a rule with the same amount, category, pocket and note.
    The rule's `bookedThrough` is `max(expense date, today)`, so this month is not booked twice and earlier dates are
    never filled in.
  - Both are ordinary writes, so the rules need no exception for this.
- **Removed creator:** no write is needed. The rules refuse bookings for a rule whose creator is not an active member.
  The UI shows "Stopped: {name} left the family", and the family owner may delete the rule.
- **Editing and deleting:**
  - The creator may edit amount, note, category, pockets, end date and `active` (pause), and may delete the rule.
  - Schedule, start date, kind, mode, space and `bookedThrough` cannot be edited; to change them, make a new rule.
  - Deleting a rule leaves the items already booked.

## File Structure
| File | Responsibility |
|---|---|
| `src/domain/recurring.ts` (new) | Types `Rule`, `Schedule`, `RuleKind`, `RuleMode`; `occurrences`, `dueDates`, `scheduleText` |
| `src/domain/documents.ts` | `newRuleWrites`, `editRuleWrites`, `deleteRuleWrites`, `bookingWrites`, `skipWrites` |
| `src/data/paths.ts` | `recurring(s)`, `ruleDoc(s, id)` |
| `firestore.rules`, `tests/rules/recurring.test.ts` (new) | Rule documents, cursor advance, booked-item exception |
| `src/ui/SessionProvider.tsx` | Recurring listener, auto-booking of fixed items, `due` list, actions |
| `app/recurring/index.tsx`, `app/recurring/edit.tsx` (new) | Rule list, rule form |
| `src/ui/RuleForm.tsx`, `src/ui/DueList.tsx` (new) | Form and Due cards, with tests |
| `app/(tabs)/index.tsx` | Due section at the top, "Recurring" row in the footer, the booking notice |

---

### Task 1: Schedules

**Files:**
- Create: `src/domain/recurring.ts`
- Test: `src/domain/__tests__/recurring.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type Schedule = { every: 'month'; day: number } | { every: 'week'; weekday: number } | { every: 'year'; monthDay: string };
  type RuleKind = 'expense' | 'income' | 'transfer';
  type RuleMode = 'fixed' | 'variable';
  interface Rule {
    id: string; kind: RuleKind; mode: RuleMode; amountCents: number; note: string; schedule: Schedule;
    startDate: string; endDate?: string; bookedThrough: string; active: boolean; createdBy: string; createdAt: number;
    categoryId?: string; pocketId?: string; toPocketId?: string; toSpace?: Space;
  }
  occurrences(schedule: Schedule, from: string, to: string): string[]   // every date in [from, to], ascending
  dueDates(rule: Rule, today: string): string[]   // occurrences in (bookedThrough, min(today, endDate)], [] when !active
  scheduleText(schedule: Schedule): string        // "Monthly on the 31st", "Weekly on Monday", "Yearly on 29 Feb"
  ```

- [ ] **Step 1: Write the failing tests**

```ts
test('monthly on the 31st clamps to the month end, leap years included', () => {
  expect(occurrences({ every: 'month', day: 31 }, '2027-01-01', '2027-04-30')).toEqual(['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  expect(occurrences({ every: 'month', day: 31 }, '2028-02-01', '2028-02-29')).toEqual(['2028-02-29']);
});
test('weekly on a weekday (1 = Monday)', () => {
  expect(occurrences({ every: 'week', weekday: 1 }, '2027-02-01', '2027-02-14')).toEqual(['2027-02-01', '2027-02-08']);
});
test('yearly; 29 February falls on the 28th in other years', () => {
  expect(occurrences({ every: 'year', monthDay: '02-29' }, '2027-01-01', '2028-12-31')).toEqual(['2027-02-28', '2028-02-29']);
});
test('due dates: after the cursor, up to today and the end date; none when paused', () => {
  const rule = { schedule: { every: 'month', day: 5 }, startDate: '2027-01-05', bookedThrough: '2027-01-05', active: true } as Rule;
  expect(dueDates(rule, '2027-04-10')).toEqual(['2027-02-05', '2027-03-05', '2027-04-05']);   // weeks away: each missed date
  expect(dueDates({ ...rule, endDate: '2027-03-01' }, '2027-04-10')).toEqual(['2027-02-05']);
  expect(dueDates({ ...rule, active: false }, '2027-04-10')).toEqual([]);
  expect(dueDates(rule, '2027-02-04')).toEqual([]);
});
test('schedule text', () => {
  expect(scheduleText({ every: 'month', day: 31 })).toBe('Monthly on the 31st');
  expect(scheduleText({ every: 'week', weekday: 1 })).toBe('Weekly on Monday');
  expect(scheduleText({ every: 'year', monthDay: '02-29' })).toBe('Yearly on 29 Feb');
});
```

- [ ] **Step 2:** Run `npx jest src/domain/__tests__/recurring.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement in `src/domain/recurring.ts`. Iterate days with `addDays` from `dates.ts`; dates are UTC
  calendar strings, so no time zone is involved. Ordinals: 1st, 2nd, 3rd, 4th … 21st, 22nd, 23rd, 31st.
- [ ] **Step 4:** Run the tests again. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat: recurring schedules"`.

### Task 2: Rule and booking writes

**Files:**
- Modify: `src/domain/documents.ts`, `src/data/paths.ts`
- Test: `src/domain/__tests__/recurringWrites.test.ts`

**Interfaces:**
- Consumes: `Rule` and `Schedule` (Task 1); `transferWrites`, `transferIds`, `newExpense` and `entryDoc`
  (documents.ts); `SpacePath`.
- Produces:
  ```ts
  recurring(s: SpacePath): string;  ruleDoc(s: SpacePath, id: string): string            // paths.ts
  type RuleInput = Omit<Rule, 'id' | 'bookedThrough' | 'active' | 'createdBy' | 'createdAt'>;
  newRuleWrites(s: SpacePath, id: string, r: RuleInput, uid: string, now: number, today: string): Write[]
  editRuleWrites(s: SpacePath, id: string, changes: RuleChanges): Write[]   // null removes endDate/categoryId/pocketId
  deleteRuleWrites(s: SpacePath, id: string): Write[]
  bookingWrites(rule: Rule, s: SpacePath, other: SpacePath, date: string, amountCents: number,
                names: { from: string; to: string; person: string }, now: number): Write[]
  skipWrites(rule: Rule, s: SpacePath, date: string): Write[]
  repeatSchedule(every: 'month' | 'week' | 'year', date: string): Schedule        // recurring.ts
  ruleFromExpense(e: ExpenseInput, every: 'month' | 'week' | 'year', mode: RuleMode, today: string): RuleInput & { bookedThrough: string }
  ```

- [ ] **Step 1: Write the failing tests**
  1. **New rule:** `newRuleWrites` sets `bookedThrough` to `addDays(max(startDate, today), -1)` and
     `active: true`, `createdBy: uid`, `createdAt: now`. Example: start `2027-01-01` with today `2027-02-10` gives
     `'2027-02-09'`.
  2. **Fixed expense booking** with `bookingWrites`, in this order:
     - a `set` of `families/f1/expenses/r1_2027-03-05` with `createdBy` and `paidBy` = the rule's creator, plus
       `categoryId`, `pocketId` and `note` from the rule;
     - then an `update` of `families/f1/recurring/r1` with `{ bookedThrough: '2027-03-05' }`.
  3. **Personal expense:** the same, written to `users/u/privateExpenses/r1_…`.
  4. **Income:** an `entries/r1_2027-03-05` entry of kind `income`, plus the cursor update.
  5. **Transfer, same space:** two entries `r1_2027-03-05_out` / `_in` with `transferId: 'r1_2027-03-05'`, plus the
     cursor update.
  6. **Transfer, personal to family:** the family half carries only `fromName: person` and `note: ''`, same as
     `transferWrites`.
  7. **Variable confirmed:** `amountCents` passed in (an adjusted amount) is used instead of the rule's.
  8. **Skip:** `skipWrites` is only the cursor update.
  9. **Repeat from an expense:**
     - `repeatSchedule('month', '2027-03-31')` gives `{ every: 'month', day: 31 }`.
     - `repeatSchedule('week', '2027-03-01')` gives `{ every: 'week', weekday: 1 }`.
     - `repeatSchedule('year', '2027-03-01')` gives `{ every: 'year', monthDay: '03-01' }`.
     - `ruleFromExpense` copies amount, category, pocket and note, with `startDate` = the expense date.
     - Its `bookedThrough` is `max(date, today)`: an expense dated `2027-01-05` with today `2027-02-10` gives
       `'2027-02-10'`.
     - A refund (negative amount) cannot repeat: it throws.
     - `newRuleWrites` accepts that `bookedThrough` when given.
  10. **Edit:** `editRuleWrites(s, 'r1', { endDate: null, amountCents: 900 })` gives
     `{ op: 'update', data: { amountCents: 900 }, remove: ['endDate'] }`.
- [ ] **Step 2:** Run `npx jest src/domain/__tests__/recurringWrites.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement.
  - Booking reuses `newExpense` / `transferWrites` and replaces their ids and `createdBy`.
  - An expense booked into the family has visibility shared; one in the personal space has private.
- [ ] **Step 4:** Run the tests again. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat: recurring rule and booking writes"`.

### Task 3: Firestore rules

**Files:**
- Modify: `firestore.rules`
- Test: `tests/rules/recurring.test.ts`

**Interfaces:**
- Consumes: the Task 2 writes, applied through `tests/rules/helpers.ts` `apply`.

The rules to add:
- **`validRule(d)`:**
  - allowed keys: the `Rule` fields minus `id`
  - kind and mode from their sets
  - `amountCents` an int, > 0 and ≤ 100000000
  - `schedule.every` in month/week/year; `day` 1–31, `weekday` 1–7, `monthDay` matching `MM-DD`
  - dates match `YYYY-MM-DD`
  - an expense rule has `categoryId`; income and transfer rules have `pocketId`; a transfer rule has `toPocketId`
    and `toSpace`
- **Create:**
  - creator = `auth.uid`, `active == true`
  - family: an active member; personal: the owner with `hasSpace`
- **Update by the creator:** the changed keys are limited to amount, note, category, pocketId, toPocketId, endDate
  and active.
- **Cursor update by a booker:** the only changed key is `bookedThrough`, and the new value is greater than the old.
  - Personal space: the owner.
  - Family space: any active member, while the rule is fixed, has no `toSpace`/is not cross-space, and its creator is
    an active member.
  - Variable rules: the creator only.
- **Delete:** the creator, or the family owner when the creator is no longer active.
- **Booked items** (`expenses`, `privateExpenses`, `entries`):
  - allow create when the id is `ruleId + '_' + date` (for entries, with an `_out`/`_in` suffix)
  - and `get(rule).bookedThrough < date`
  - and `getAfter(rule).bookedThrough == date`
  - and the item's `createdBy` equals the rule's `createdBy`, and the booker is allowed to advance that rule (as
    above)
  - Existing validation (`validExpense`, `validEntry`, `pocketIn`, transfer halves) still applies, except
    `createdBy == auth.uid`.
- **Syntax:** no `a ? b : c` inside `&&`/`||`; paths are built segment by segment (pockets ledger rulings).

- [ ] **Step 1: Write the failing rules tests**

```ts
test('the creator makes, edits and deletes a rule; others in the family read it but cannot edit it', …);
test('a member books a fixed family rule; the cursor moves to that date', …);
test('the same date cannot be booked twice: a replay and a stale cursor are refused', async () => {
  await assertSucceeds(apply(as(ANA), booking('2027-03-05')));
  await assertFails(apply(as(OWNER), booking('2027-03-05')));          // two phones at once
  await apply(as(OWNER), [{ op: 'delete', path: 'families/f1/expenses/r1_2027-03-05' }]); // as its creator if needed
  await assertFails(apply(as(ANA), booking('2027-03-05')));            // deleted, not re-booked
});
test('a booking without the cursor update, or with the wrong date, is refused', …);
test('variable rules are confirmed or skipped by their creator only', …);
test("a rule whose creator left the family no longer books; the owner may delete it", …);
test('personal rules and their bookings are the owner\'s only; nobody else reads them', …);
test('a recurring cross-space transfer from personal to family books with only the person\'s name on the family half', …);
```

- [ ] **Step 2:** Run `npm run test:rules`. Expected: the new tests FAIL; the old 60 still PASS.
- [ ] **Step 3:** Implement the rules above.
- [ ] **Step 4:** Run `npm run test:rules`. Expected: all PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat: rules for recurring rules and bookings"`.

### Task 4: Session

**Files:**
- Modify: `src/ui/SessionProvider.tsx`
- Create: `src/domain/booking.ts`
- Test: `src/domain/__tests__/booking.test.ts`

**Interfaces:**
- Consumes: Tasks 1–2; `familyState`, `members` and `memberName` from the session.
- Produces:
  ```ts
  // booking.ts (pure): what this phone books now, and what waits for confirmation
  planBookings(rules: Rule[], today: string, uid: string, space: Space, activeMembers: string[]):
    { book: { rule: Rule; date: string }[]; due: { rule: Rule; date: string }[]; stopped: Rule[] }
  // Session additions
  rules: Rule[]; due: { rule: Rule; date: string }[]; stoppedRules: Rule[];
  bookedNotice: number | null; dismissBookedNotice: () => void;
  createRule(r: RuleInput): void; editRule(id: string, c: RuleChanges): void; deleteRule(id: string): void;
  confirmDue(item: { rule: Rule; date: string }, amountCents: number): void; skipDue(item: { rule: Rule; date: string }): void;
  addRepeating(input: ExpenseInput, every: 'month' | 'week' | 'year', mode: RuleMode): void   // expense + rule, one batch
  repeatExpense(e: Expense, every: 'month' | 'week' | 'year', mode: RuleMode): void            // rule only
  ```

- [ ] **Step 1: Write the failing `planBookings` tests**
  1. Fixed dates go to `book`, oldest first; variable dates go to `due`, only for the creator and only the oldest
     date per rule.
  2. A family rule whose creator is not in `activeMembers` goes to `stopped`, with no bookings.
  3. A cross-space transfer rule or a personal rule is booked only when `uid` is the creator.
  4. A paused rule produces nothing.
- [ ] **Step 2:** Run `npx jest src/domain/__tests__/booking.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `planBookings`, then add the session wiring:
  - **Listener:** `useDocsLoad(recurring(currentPath))`.
  - **Auto-booking effect:** when the load is `fromCache === false` and `book` is not empty:
    - write one `bookingWrites` batch per date, oldest first, per rule;
    - set `bookedNotice` to the count;
    - remember booked keys in a ref so a re-render does not repeat a write before the snapshot catches up.
  - **Actions:** `confirmDue` / `skipDue` / `createRule` / `editRule` / `deleteRule` write through `write(...)`, as
    the pocket actions do. `newRuleWrites` gets `todayLocal(new Date())`.
- [ ] **Step 4:** Run `npm run typecheck && npx jest`. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat: recurring rules in the session, phones book fixed items"`.

### Task 5: Screens

**Files:**
- Create: `app/recurring/index.tsx`, `app/recurring/edit.tsx`, `src/ui/RuleForm.tsx`, `src/ui/DueList.tsx`
- Modify: `app/(tabs)/index.tsx`, `src/ui/ExpenseForm.tsx`, `app/expense/[id].tsx`
- Test: `src/ui/__tests__/RuleForm.test.tsx`, `src/ui/__tests__/DueList.test.tsx`, `src/ui/__tests__/ExpenseForm.test.tsx`

- [ ] **Step 1: Write the failing tests**
  - **RuleForm:**
    - Kind chips: Expense / Income / Transfer.
    - Mode chips: Fixed / Variable, with help text "Fixed: booked on the day. Variable: you confirm the amount
      first."
    - Amount (for a variable rule: "Usual amount").
    - Schedule chips: Monthly / Weekly / Yearly, then a day stepper 1–31, weekday chips Mon–Sun, or day and month
      for yearly.
    - Start date (defaults to today; dates before today cannot be chosen); optional end date.
    - Expense: Category chips and an optional Pocket. Income: a Pocket (required). Transfer: From pocket (this
      space) and To (labelled "Family · X" / "Personal · Y", as in TransferForm).
    - Save is disabled until the fields that kind needs are valid.
    - Editing hides kind, mode, schedule and start.
    - `onSave` receives a `RuleInput` (or `RuleChanges` when editing).
  - **ExpenseForm Repeat:**
    - A "Repeat" chip row after Pocket: Off (selected by default) / Monthly / Weekly / Yearly.
    - With the date on 2027-02-05, the Monthly chip reads "Monthly on the 5th", and changing the date updates it.
    - Choosing one shows the mode row "Same amount, book it automatically" / "Ask me to confirm the amount"; fixed
      is selected by default.
    - Saving calls `onSave(input, { every, mode })`; with Repeat off the second argument is `undefined`.
    - Repeat is hidden for a refund, for someone else's expense, and for an expense whose id contains `_`, i.e. one
      booked by a rule.
  - **DueList:**
    - Each card shows the rule's note or kind, the date, and the usual amount.
    - **Confirm** calls `onConfirm(item, rule.amountCents)`.
    - **Adjust** opens an amount field prefilled with the usual amount, then `onConfirm(item, newCents)`.
    - **Skip** asks with the in-app sheet, then calls `onSkip(item)`.
- [ ] **Step 2:** Run `npx jest src/ui`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement:
  - **Expenses tab:**
    - The DueList sits above the month total when `due` is not empty (title "Due").
    - A "Recurring" row (icon `repeat-outline`) goes in the footer above Recently deleted.
    - When `bookedNotice` is set, a bar reads "Booked {N} recurring payment(s)" and dismisses on tap or after 8 s,
      like the undo bar.
  - **Expense screen:** a new expense with Repeat calls `addRepeating`. An existing one with Repeat calls `edit`
    (when changed) and then `repeatExpense`. Without Repeat it behaves as today.
  - **Recurring list:** one SettingsGroup row per rule, showing the note (or the kind with the pocket/category
    name), `scheduleText`, and the amount with "variable" when so. "Paused" and "Stopped: {name} left the family"
    show as values. A "New recurring payment" button. The space toggle is in the title.
  - **Edit screen:** the RuleForm, plus Pause/Resume and Delete (via `useConfirm`) for the creator. Delete for the
    owner on a stopped rule.
- [ ] **Step 4:** Run `npm run typecheck && npx jest`. Expected: PASS.
- [ ] **Step 5:** Commit: `git commit -m "feat: recurring screens and the Due list"`.

### Task 6: Deploy, release, device checks
- [ ] **Step 1:** `npm run typecheck && npm test && npm run test:rules` pass.
- [ ] **Step 2:** Final whole-branch review (fresh reviewer); fix Critical/Important findings test-first.
- [ ] **Step 3:** With the user's go-ahead: `npm run deploy:rules`.
- [ ] **Step 4:** Build locally with versionCode 10101 and install on the Fold and the emulator. Restart the app after
  the deploy.
- [ ] **Step 5: Device checks**
  1. On the Fold, family space: a fixed monthly expense starting today. It books at once and shows on the emulator.
  2. Reopen both apps: there is still exactly one.
  3. A variable monthly income in Salary starting today: it shows under Due on the Fold only. Adjust the amount and
     confirm; it is booked once.
  4. Skip a due item: it is gone and not booked.
  5. A recurring transfer Salary → family Groceries: the emulator sees only "From {name}".
  6. Add an expense with Repeat → Monthly. It shows once today, and its rule is under Recurring with next month as
     the next date.
- [ ] **Step 6:** With the user's go-ahead: merge to `main`, tag `v1.2.0`, install the release APK on both phones.
- [ ] **Step 7:** Update `docs/HANDOFF.md`; commit.
