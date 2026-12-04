# Spaces, pockets, transfers, recurring payments and alerts: design

Agreed with the user on 2026-12-04, after stage 1 was verified on devices. This replaces the earlier "Stage 2: savings
pockets", "budgets" and the per-expense Shared / Only me choice in
`2026-12-04-family-expense-tracker-design.md`. "Who owes whom" (splits) is untouched and stays for later.

## Intent and why
The user wants Azayn to manage personal finances as well as family spending:
1. Everyone's spending visible to the whole family, without giving up privacy for what is personal.
2. Pockets that show what is left and how often money is spent from them.
3. A budget per pocket with alerts before overspending.
4. Reports per pocket and per family.
5. Recurring payments booked without retyping.

Their use cases for pockets: monthly budget, vacation savings, emergency fund, retirement savings, general spending,
and a salary account that feeds the others.

## Decided by the user
- **Two spaces.** A *family space* (created by one person who invites the others; everything in it is visible to all
  its members) and a *personal space* (visible only to its owner). The per-expense Shared / Only me choice goes away.
- A personal space can be created at sign-in, before or after joining a family.
- **One space at a time**, chosen with a switch at the top. Lists, pockets and reports never mix the two spaces.
- **Pockets**: an expense can be paid from a pocket, chosen in the add form or by tapping + inside a pocket.
- **Push alerts** to the people who can see a pocket (option B). This needs Cloud Functions, so the project moves to
  the Blaze plan with a payment card, reversing the stage 1 rule "no Cloud Functions, no billing account".
- **Recurring payments** are marked fixed or variable. Fixed ones are booked automatically on the due date; variable
  ones notify first and are booked only after the user confirms (or adjusts) the amount.
- **Transfers** between pockets, including income: a Salary pocket receives income and feeds the other pockets.
- **Transfers may cross spaces.** A personal pocket may pay into a family pocket. The family sees only the amount, the
  date and who sent it, never the source pocket or anything else in the personal space.
- **Approach A**: every money movement is a plain record; balances and totals are calculated from records.
- Order of work as listed under Phases (accepted as proposed).
- **Family purchases paid with personal money (option A):** family pockets are funded by transfers (typically a
  recurring transfer from a personal Salary pocket). An expense can only be paid from a pocket in its own space; a
  family expense never references anything personal. "Paid by" still records who spent it. Rejected: a family
  expense naming a personal pocket (a private link inside a family record), and transferring before every purchase.

## My calls (the user accepted the summary; each may still be changed)
- Personal spaces are open only to the founders (`founders()` in `firestore.rules`) and to anyone who is, or has been
  invited to be, a family member. Anyone else is told to ask a family member for an invite. This keeps strangers with
  the APK off the project's quota.
- One family per person, as today.
- Each expense belongs to at most one pocket, so no expense counts against two budgets.
- Pocket kinds: **spending** (optional monthly limit) and **savings** (optional goal amount and goal date). Both
  have a balance.
- Balance = income in + transfers in + corrections − transfers out − expenses paid from it (refunds, being negative
  expenses, add back). It may go negative, shown in the theme's error colour.
- Unspent money stays in a spending pocket. The monthly limit and its alerts count only that calendar month's expenses
  paid from the pocket; carried-over money never hides overspending. A "move leftover back" action creates an
  ordinary transfer.
- Retirement is a record of contributions plus a "correct balance" entry (the user types the real balance; the
  difference is recorded). No investments, interest or bank links.
- Category budgets (the old stage 3) are dropped in favour of pocket limits.
- Only an entry's creator can edit or delete it, as with expenses. Deleting a transfer deletes both halves.
- Pockets are archived, never deleted. In the family space any member creates pockets; only the creator renames,
  changes the limit or goal, or archives.
- Existing data maps without migration: shared expenses become the family space, private expenses the personal space.
- Alert thresholds 80 % and 100 % of the monthly limit, each at most once per pocket per month. Savings pockets alert
  when the goal is reached and when the balance goes negative.
- Recurring schedules: monthly on a day (29–31 clamp to the month's last day), weekly on a weekday, yearly on a date.
  An unconfirmed variable payment is never booked on a guess; it stays "due" and is reminded once a day.
- Notifications: lock-screen text names the pocket and amounts. A personal pocket's alerts go only to its owner.
- The personal space has its own categories (`users/{uid}/categories`), created with the 8 default ids; custom family
  categories already used by the person's private expenses are copied with the same ids, so old expenses keep their
  names and personal reports stay readable after leaving a family.
- Recurring before the server (phase 4): any active family member's phone may book a due family item (deterministic
  id; `createdBy` is the rule's creator, so rules allow this one exception for documents whose id matches an active
  rule and due date). Every missed due date is booked with its own date; one summary notice says how many were
  booked. A new rule never books dates before the day it was created. Backdated bookings count in their own months.
- When a member is removed: family pockets they created pass to the family owner to manage; their family recurring
  rules are deactivated and the owner is told; their personal space stays theirs (removal does not revoke it).
- Cross-space transfers work in both directions. A family-to-personal transfer's family half shows "to {member
  name}" and nothing about the personal pocket it lands in.

## Goals
- Switching spaces is one tap and shows nothing of the other space.
- A pocket shows: balance, this month's spending against its limit, how often money is spent from it (average days
  between expenses this month and over 90 days) and the average expense; recent entries.
- Reports: per pocket (month vs limit, frequency, 6-month trend, by category, savings in vs out and progress to goal);
  per space (today's monthly report by category and payer, plus a pocket overview with amber/red pockets first).
- Transfers and income never count as spending in any total or report.
- Recurring items are booked exactly once per due date, even when retried or when phones are offline.

## Non-goals
- Bank connections, statement import, receipt scanning, investments or interest, net worth, projections.
- Multiple families per person, multiple currencies, splits ("who owes whom").
- iPhone and web.

## Anti-goals (a failure even if it works)
- A personal entry, pocket name or balance becoming visible to a family member, through a transfer, a report, a
  notification or a rules gap.
- A recurring payment booked twice, or a variable one booked without confirmation.
- Repeated alerts for the same threshold, or alerts to people who cannot see the pocket.
- Transfers inflating spending totals.
- A surprise bill.

## Constraints
- Firestore `(default)` in `eur3`; functions in `europe-west1`. Blaze plan with a Google Cloud budget alert at €1
  that the user sets up; the user attaches the card in the console.
- `firestore.rules` stays the only access control for phones; changes test-first. Server functions use the Admin SDK
  and must apply the same visibility rules themselves when choosing notification recipients.
- UI never awaits a Firestore write; no transactions on the phone (they fail offline). Cross-space transfers are one
  batched write of both halves.
- Money in integer cents, EUR only. Dates are local `YYYY-MM-DD`; each space stores the IANA time zone of its creator's
  phone, and the server decides "due today" in that zone.
- Never commit secrets. Function configuration holds no secrets (FCM uses the default service account).
- The stage 1 rule in CLAUDE.md about the free plan is updated when this design is approved.

## Approaches considered
| Option | Trade-off | Result |
|---|---|---|
| **A. Totals calculated from plain records** | Nothing to keep in step; offline-safe; a few hundred reads per pocket | **Chosen by the user** |
| B. Running totals maintained by server functions | Fast reads; a second source of truth that drifts on retries, deletes and offline edits | Rejected |
| C. A + monthly closing snapshots | Faster with years of history; an extra part that must stay right forever | Later, only if pockets become slow |

Alerts: in-app plus local notifications only (A) was rejected by the user in favour of real push (B).

## Data (proposal; the builder may refine names)
Family space (existing paths kept):
```
families/{fid}                         name, ownerUid, timeZone
families/{fid}/expenses/{id}           + pocketId?           (existing shared expenses)
families/{fid}/pockets/{pid}           name, kind, monthlyLimitCents?, goalCents?, goalDate?, archived, createdBy
families/{fid}/entries/{id}            kind, pocketId, amountCents, date, note, createdBy, transferId?, fromName?
families/{fid}/recurring/{rid}         see below
families/{fid}/due/{rid_date}          variable items awaiting confirmation
families/{fid}/alerts/{pid_month}      thresholds already notified (server-written only)
```
Personal space:
```
users/{uid}                            familyId?, personalSpace: true, timeZone
users/{uid}/privateExpenses/{id}       + pocketId?           (existing private expenses)
users/{uid}/pockets, entries, recurring, due, alerts          same shapes, owner only
users/{uid}/devices/{token}            FCM token, platform, updatedAt (owner writes; server reads)
```
- Entry kinds: `income`, `transferOut`, `transferIn`, `correction`. Amounts positive except corrections (±).
- A transfer is two entries with the same `transferId`, written in one batch. A cross-space transfer's family half
  carries `fromName` (the sender's member name) and nothing else from the personal side; its personal half may name
  the family pocket.
- Recurring rule: `kind` (`expense` | `income` | `transfer`), `mode` (`fixed` | `variable`), `amountCents`, `pocketId`,
  `toPocketId?` / `toSpace?`, `categoryId?`, `note`, `schedule` (`monthly` day | `weekly` weekday | `yearly` MM-DD),
  `startDate`, `endDate?`, `createdBy`, `active`.
- A booked recurring item's id is `${ruleId}_${dueDate}` in its destination collection, so a second booking is an
  overwrite of the same document, never a duplicate. A confirmed variable item uses the same id.

## Server functions (europe-west1)
- **Book due items** (scheduled hourly): for each active rule whose next due date has arrived in its space's time zone,
  fixed → write the entry/expense with the deterministic id; variable → write a `due` document and notify the
  rule's creator (family rules: the creator only).
- **Remind** (daily): one reminder per open `due` item per day.
- **Check limits** (on create/update/delete of an expense with a `pocketId`, and of entries for savings goals):
  recompute the pocket's month spending from records; if a threshold is newly crossed and not in `alerts`, write
  the alert record and notify the people who can see the pocket (family: all active members; personal: the owner).
- Notification payloads never include anything from a space the recipient cannot see.

## Phones
- Space switch at the top of every tab; the last used space is remembered per phone.
- Add form: the Shared / Only me chips are replaced by the current space; a Pocket chip row (optional) after Note.
- Pocket screens and pocket list per space; "Add money", "Transfer", "Correct balance" actions; recurring rules list
  with fixed / variable; a "Due" section for variable items with Confirm / Adjust / Skip.
- Push: `@react-native-firebase/messaging`, Android 13 notification permission asked when the first pocket with a
  limit or the first recurring rule is created, tokens stored under `users/{uid}/devices`. One rebuild.
- Sign-out also deletes this phone's token document.

## Phases (each usable on its own)
1. Finish stage 1: release signing (Task 12) and the final stage 1 review.
2. Spaces: personal space creation and access rule, the switch, expenses moved between spaces with the existing
   warning, reports per space.
3. Pockets, income, transfers (including cross-space), balance and frequency, pocket screens.
4. Recurring rules, booked by the phone at first (deterministic ids make a later server takeover safe).
5. Blaze, server functions (booking, reminders, limit checks), push notifications.
6. Pocket and space reports.

## Verification
- Domain unit tests: balance and month-spending maths (refunds, corrections, negative balances, month boundaries in
  local time), frequency, schedule next-due-date (month ends, leap years, weekly, yearly), transfer pairing.
- Rules tests (emulator): nobody but the owner reads or writes anything under a personal space; family members read
  family pockets/entries; a family `transferIn` exposes no personal data; only creators edit; `alerts` and server-only
  documents are not writable by phones; personal space creation limited as above.
- Function tests (emulator): exactly-once booking under retry; variable items never booked without confirmation;
  one alert per threshold per month; recipients limited to those who can see the pocket.
- Device checks (Fold + emulator): switch, offline pocket expense, cross-space transfer seen correctly on the other
  phone, push alert received with the app closed, variable confirmation flow.

## Left to the builder
- Screen layouts within the Azayn Health look; notification wording; function code structure; index definitions.
