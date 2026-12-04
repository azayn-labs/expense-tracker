# Azayn Stage 1 (Usable Tracker) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A signed APK in which family members sign in with Google, log shared or private expenses offline, see a monthly report and export CSV.

**Architecture:** Expo app with pure TypeScript domain logic (`src/domain`), a thin Firestore layer (`src/data`) and Expo Router screens (`app`). No server code: `firestore.rules` is the only access control, tested against the emulator. The UI reads from Firestore snapshot listeners, so offline and online behave the same.

**Tech Stack:** Expo SDK 58, TypeScript (strict), Expo Router, `@react-native-firebase/{app,auth,firestore}` 27 (modular API), `@react-native-google-signin/google-signin` 17, Jest (`jest-expo`), `@firebase/rules-unit-testing` 6 with `firebase` 13, `firebase-tools` 15.

**Spec:** `docs/superpowers/specs/2026-12-04-family-expense-tracker-design.md`

## Global Constraints

- Android only. Package ID `com.azayn.expense`. App name and launcher label "Azayn Expense Tracker" (changed from "Azayn" on 2026-12-04 at the user's request).
- EUR only. Money is integer cents everywhere; never floating-point arithmetic on amounts.
- Expense dates are `YYYY-MM-DD` strings in the phone's local calendar.
- Firebase free plan: no Cloud Functions, no Cloud Storage, no billing account. European Firestore region.
- No transactions. UI code never awaits a Firestore write promise (it resolves only on server acknowledgement).
- No budgets, splits or settlements in this stage.
- `google-services.json`, keystores and passwords are never committed.
- The root folder stays `exepense`. Never use that spelling in app, package or file names, and don't hard-code the root path.
- Keep the root tidy: only the folders in File Structure plus standard config files; no scratch files or stray exports.
- Ask the user before: creating the Firebase project, choosing the region, any `sudo` install.
- The user types all Google credentials. Device actions are limited to installing, launching, logging and screenshotting Azayn.

## Review Focus

1. Amounts typed with grouping (`1.234,56`, `1.234`): correct value or clear rejection, never off by 1000. (Task 2)
2. Saving while offline: the screen closes immediately and the expense is listed as waiting to sync. (Tasks 8, 9)
3. Expense entered just after local midnight on the 1st: counted in the new month. (Task 2)
4. Expense whose category is archived or whose payer was removed: still counted and labelled. (Tasks 3, 4)
5. Sign-out with unsynced changes, then another account on the same phone: warned first; nothing of the previous user remains visible. (Task 7)

---

## File Structure

```
app.config.ts   (builds are local with Gradle; no EAS)
src/domain/   types.ts money.ts dates.ts report.ts csv.ts documents.ts
src/data/     paths.ts auth.ts family.ts categories.ts expenses.ts writeErrors.ts export.ts
src/ui/       components shared by screens, SessionProvider.tsx
app/          _layout.tsx sign-in.tsx onboarding.tsx (tabs)/{index,report,settings}.tsx
              expense/[id].tsx deleted.tsx
firestore.rules  firebase.json  tests/rules/*.test.ts
plugins/withReleaseSigning.js   assets/brand/
```

---

### Task 1: Project scaffold and test tooling

**Files:** Create `package.json`, `app.config.ts`, `tsconfig.json`, `jest.config.js`, `.gitignore`, `app/_layout.tsx`, `src/domain/types.ts`

**Interfaces — Produces** (`src/domain/types.ts`):
```ts
export type Visibility = 'shared' | 'private';
export interface ExpenseData { amountCents: number; date: string; categoryId: string; note: string;
  paidBy: string; createdBy: string; createdAt: number; updatedAt: number; deletedAt: number | null; }
export interface Expense extends ExpenseData { id: string; visibility: Visibility; pending: boolean; }
export interface Category { id: string; name: string; archived: boolean; }
export interface Member { uid: string; name: string; email: string; active: boolean; }
export interface Family { id: string; name: string; ownerUid: string; }
```
`visibility` comes from where the record is stored; it is not a stored field.

- [ ] **Step 1:** Scaffold with `create-expo-app` (SDK 58, TypeScript) in a scratch directory and copy into the project root, keeping `docs/`, `assets/brand/` and `.git`. Remove demo screens.
- [ ] **Step 2:** In `app.config.ts` set name "Azayn Expense Tracker", `android.package` `com.azayn.expense`, `orientation: 'default'`. Set the launcher label to "Azayn" with a small config plugin if the name would otherwise be used.
- [ ] **Step 3:** Add `types.ts`; add scripts `test` (jest, excluding `tests/rules`), `typecheck` (`tsc --noEmit`), `test:rules`. Ignore `android/`, `google-services.json`, `*.keystore`, `*.jks`, `.env*`.
- [ ] **Step 4:** Verify: `npm run typecheck` exits 0; `npx expo config --type public` shows the package ID.
- [ ] **Step 5:** Commit `chore: scaffold Azayn app`.

### Task 2: Money and dates

**Files:** Create `src/domain/money.ts`, `src/domain/dates.ts`; Test `src/domain/__tests__/{money,dates}.test.ts`

**Interfaces — Produces:**
`parseAmount(input: string): number | null` (positive cents) · `formatCents(cents: number): string` · `todayLocal(now: Date): string` · `monthKey(date: string): string` (`YYYY-MM`) · `previousMonth(month: string): string` · `isValidDate(date: string): boolean`

- [ ] **Step 1:** Write failing tests:
```ts
test.each([['12,50',1250],['12.50',1250],['12',1200],['0,5',50],[' 7,05 ',705],
  ['1.234,56',123456],['1,234.56',123456],['1000000',100000000]])('parses %s', (s,c) => expect(parseAmount(s)).toBe(c));
test.each(['','0','0,00','-3','abc','1.234','1,234','12,345','1.23,45','1000000,01','1e3'])
  ('rejects %j', s => expect(parseAmount(s)).toBeNull());
test('format', () => { expect(formatCents(123456)).toBe('1.234,56 €'); expect(formatCents(-5)).toBe('-0,05 €'); });
test('today is local, not UTC', () => expect(todayLocal(new Date(2027,0,1,0,5))).toBe('2027-01-01'));
test('months', () => { expect(monthKey('2027-01-31')).toBe('2027-01'); expect(previousMonth('2027-01')).toBe('2026-12'); });
test('dates', () => { expect(isValidDate('2028-02-29')).toBe(true); expect(isValidDate('2027-02-29')).toBe(false); });
```
- [ ] **Step 2:** `npm test` fails (modules missing). Run once with `TZ=Europe/Berlin` as well.
- [ ] **Step 3:** Implement using string parsing and integer arithmetic. With both separators, the last is decimal and the other must group by three. `formatCents` builds the string itself (no `Intl`).
- [ ] **Step 4:** `npm test` and `TZ=Pacific/Auckland npm test` pass.
- [ ] **Step 5:** Commit `feat: money and date rules`.

### Task 3: Monthly report

**Files:** Create `src/domain/report.ts`; Test `src/domain/__tests__/report.test.ts`

**Interfaces — Consumes:** `Expense`, `monthKey`, `previousMonth`. **Produces:**
```ts
interface Line { id: string; totalCents: number; previousCents: number }
interface MonthlyReport { sharedCents: number; previousSharedCents: number; byCategory: Line[]; byPayer: Line[];
  privateCents: number; previousPrivateCents: number }
monthlyReport(expenses: Expense[], month: string, uid: string): MonthlyReport
```

- [ ] **Step 1:** Failing tests, one each: shared totals by category and payer sorted by `totalCents` descending; refunds (negative) reduce totals; `deletedAt !== null` excluded; private expenses appear only in `privateCents`; another user's private expense (`createdBy !== uid`) is ignored entirely; a category present only last month yields a line with `totalCents: 0`; unknown `categoryId` and `paidBy` still get lines.
- [ ] **Step 2:** Run; fails. - [ ] **Step 3:** Implement. - [ ] **Step 4:** Passes.
- [ ] **Step 5:** Commit `feat: monthly report`.

### Task 4: CSV export format

**Files:** Create `src/domain/csv.ts`; Test `src/domain/__tests__/csv.test.ts`

**Interfaces — Produces:** `toCsv(expenses: Expense[], categories: Category[], members: Member[]): string`

Format: UTF-8 BOM, `;` delimiter, `\r\n`, header `date;amount;currency;category;note;paid_by;visibility`, amount as `-12,50`.

- [ ] **Step 1:** Failing tests: header and BOM; `;`, quotes and newlines quoted with doubled quotes; text cells starting `= + - @` prefixed with `'` (amounts are not); deleted excluded; sorted by date ascending; archived category keeps its name; removed member keeps their name; unknown ids print the id.
- [ ] **Step 2:** Fails. - [ ] **Step 3:** Implement. - [ ] **Step 4:** Passes.
- [ ] **Step 5:** Commit `feat: csv export format`.

### Task 5: Document shapes and security rules

**Files:** Create `src/domain/documents.ts`, `src/data/paths.ts`, `firestore.rules`, `firebase.json`; Test `tests/rules/{family,expenses}.test.ts`

**Interfaces — Produces:**
- `paths.ts` (string builders): `userDoc(uid)`, `familyDoc(fid)`, `memberDoc(fid,uid)`, `inviteDoc(email)` (lower-cased, trimmed), `categoryDoc(fid,id)`, `sharedExpenses(fid)`, `privateExpenses(uid)`.
- `documents.ts`: `type Write = {op:'set'|'update'|'delete'; path:string; data?:object}`; `createFamilyWrites(fid,name,user)`, `acceptInviteWrites(fid,user)`, `newExpense(input,uid,now): ExpenseData`, `moveExpenseWrites(expense,to,fid,uid,now)` (set at destination with the same id, hard delete at source), `DEFAULT_CATEGORIES` (ids `food, groceries, travel, shopping, home, bills, health, other`). `user` is `{uid,name,email}`.

The app and the rules tests both use these builders, so the tests exercise the real writes.

- [ ] **Step 1:** Failing rules tests (emulator, project `demo-azayn`), each asserting success or failure:
  - Create-family batch succeeds; creating a family with another `ownerUid` fails.
  - Only the owner creates an invite; an invite owned by another family can't be overwritten.
  - Accept succeeds for the verified matching email (any letter case); fails for another email or unverified email.
  - A user with an active membership can't create or join a second family; a removed user can.
  - Outsiders and removed members can't read family, members, categories or shared expenses.
  - Only the owner sets `active:false`; the owner can't deactivate themselves; a removed member can't reactivate without a new invite.
  - Nobody but `uid` can read, list, write or delete `users/{uid}/privateExpenses`, including the family owner.
  - Shared expense: create requires `createdBy == auth.uid` and `paidBy` a member; only the creator updates or deletes; `createdBy`/`createdAt` immutable.
  - Rejected shapes: non-integer `amountCents`, `0`, `abs > 100000000`, bad `date` pattern, `note` over 500 chars, extra keys.
  - Move shared to private in one batch succeeds, and the other member then gets nothing at the old path.
  - An `update` without `deletedAt` on a soft-deleted expense leaves it deleted; an `update` after a move fails.
- [ ] **Step 2:** `npm run test:rules` (`firebase emulators:exec --only firestore`) fails.
- [ ] **Step 3:** Write the builders and rules. Join and create rules need `getAfter` for the new membership and `exists`/`get` on the invite (pre-batch state). Default deny.
- [ ] **Step 4:** `npm run test:rules` passes.
- [ ] **Step 5:** Commit `feat: firestore model and security rules`.

### Task 6: Firebase project, development build, Google sign-in

**Files:** Modify `app.config.ts`; Create `src/data/auth.ts`, `src/ui/SessionProvider.tsx`, `app/sign-in.tsx`

**Interfaces — Produces:** `signInWithGoogle(): Promise<void>`; `useSession(): {status:'loading'|'signedOut'|'noFamily'|'ready'; user?; family?: Family}`

Needs the user present.

- [ ] **Step 1:** Open a separate Chrome profile on the KDE session (`WAYLAND_DISPLAY=wayland-1`); the user signs in, also completing `npx firebase-tools login`. If Google refuses, the user does console steps in their own browser with guidance.
- [ ] **Step 2:** After confirmation, create the project and Firestore (European region); add the Android app; enable Google sign-in; download `google-services.json`; deploy rules.
- [ ] **Step 3:** Pair the Fold 7 (`adb pair IP:PORT CODE`, then `adb connect IP:PORT`).
- [ ] **Step 4:** Add native plugins, register the debug SHA-1, run `npx expo run:android`. Only JDK 25 is installed; if Gradle rejects it, use a user-local JDK 17.
- [ ] **Step 5:** Implement auth and session. Verify on the Fold 7: sign in, force-stop, reopen in aeroplane mode, still signed in.
- [ ] **Step 6:** Commit `feat: google sign-in`; close the automation browser profile.

### Task 7: Family, members, categories, sign-out

**Files:** Create `src/data/{family,categories,writeErrors}.ts`, `app/onboarding.tsx`, `app/(tabs)/settings.tsx`; Test `src/data/__tests__/signOut.test.ts`

**Interfaces — Produces:**
`createFamily(name)`, `invite(email)`, `findInvite(): Promise<string|null>`, `acceptInvite(fid)`, `removeMember(uid)`, `useMembers()`, `useCategories()`, `addCategory(name)`, `setCategoryArchived(id,archived)`, `commit(writes: Write[]): void` (fire and forget; failures go to `writeErrors`), `useWriteErrors()`, `signOut(deps: {hasPendingWrites():Promise<boolean>; confirm():Promise<boolean>; wipe():Promise<void>}): Promise<boolean>`

- [ ] **Step 1:** Failing tests for `signOut`: pending and declined → returns false, no wipe; pending and confirmed → wipes; none pending → wipes without asking.
- [ ] **Step 2:** Fails. - [ ] **Step 3:** Implement. `wipe` signs out of Google and Firebase, terminates Firestore and clears persistence. Pending detection: race `waitForPendingWrites` against 2 s.
- [ ] **Step 4:** Passes. Build onboarding (create, or accept a found invite) and settings (members, invite, remove, categories, sign out). Invite screen states that the project owner can read all data, including private expenses.
- [ ] **Step 5:** Verify with Fold 7 and the `Medium_Phone_API_37.0` emulator (needs a Google Play image and a second account): create, invite, accept, remove. Sign out offline with a pending change shows the warning.
- [ ] **Step 6:** Commit `feat: family and categories`.

### Task 8: Expense data layer

**Files:** Create `src/data/expenses.ts`; Test `src/data/__tests__/expenses.test.ts`

**Interfaces — Consumes:** `commit`, `documents.ts`. **Produces:**
`useExpenses(): Expense[]` (shared plus own private; `pending` from snapshot metadata) · `addExpense(input): void` · `editExpense(expense, input): void` · `deleteExpense(expense): void` · `restoreExpense(expense): void`, where `input = {amountCents,date,categoryId,note,paidBy,visibility}`

- [ ] **Step 1:** Failing tests with `commit` mocked: every function returns synchronously; add routes by visibility and forces `paidBy = uid` when private; edit sends only editable fields and `updatedAt`, never `deletedAt`; changing visibility uses `moveExpenseWrites`; delete and restore set `deletedAt`.
- [ ] **Step 2:** Fails. - [ ] **Step 3:** Implement with listeners using `includeMetadataChanges`. - [ ] **Step 4:** Passes.
- [ ] **Step 5:** Commit `feat: expense data layer`.

### Task 9: Entry and list screens

**Files:** Create `app/(tabs)/index.tsx`, `app/expense/[id].tsx` (`new` for add), `app/deleted.tsx`, `src/ui/ExpenseForm.tsx`; Test `src/ui/__tests__/ExpenseForm.test.tsx`

- [ ] **Step 1:** Failing tests: amount field focused with decimal keypad on open; Save disabled while `parseAmount` is null; a refund toggle negates; defaults are today, last used category, Shared; choosing private hides "Paid by"; others' expenses are read-only.
- [ ] **Step 2:** Fails. - [ ] **Step 3:** Implement form, list (newest first, "waiting to sync" marker, write-error banner), delete with undo, own "Recently deleted". Switching shared to private says others may already have seen it. Layout uses window width, with a centred max-width column on wide screens.
- [ ] **Step 4:** Passes.
- [ ] **Step 5:** Fold 7: in aeroplane mode, save closes at once and shows the marker; reconnect, it appears once on the emulator. Half-fill the form, fold and unfold: values remain. Check both screens.
- [ ] **Step 6:** Commit `feat: expense entry and list`.

### Task 10: Report and export

**Files:** Create `app/(tabs)/report.tsx`, `src/data/export.ts`; Modify `app/(tabs)/settings.tsx`

**Interfaces — Consumes:** `monthlyReport`, `toCsv`, `useExpenses`. **Produces:** `exportCsv(): Promise<void>` (`azayn-YYYY-MM-DD.csv` via `expo-file-system` and `expo-sharing`).

- [ ] **Step 1:** Build the report: month switcher, shared total with change from last month, by category, by payer, "My private" labelled "only you see this".
- [ ] **Step 2:** Add export, with a note that the file includes your private expenses.
- [ ] **Step 3:** Verify on device with a hand-calculated set of 8 expenses across two months; totals match exactly, and the second account sees no private amounts. Open the CSV in a spreadsheet.
- [ ] **Step 4:** Commit `feat: monthly report and csv export`.

### Task 11: Icon and brand

**Files:** Create `assets/brand/icon-{foreground,monochrome}.svg`, `assets/{adaptive-foreground,adaptive-monochrome,icon,logo}.png`; Modify `app.config.ts`, `app/sign-in.tsx`

- [ ] **Step 1:** Redraw wallet and euro badge as SVG from `assets/brand/azayn-logo-original.webp`; no wordmark or corner Λ. Background is the logo's navy. Export 1024 px PNGs, art inside the central 61%.
- [ ] **Step 2:** Crop the full logo, without the white margin, for sign-in.
- [ ] **Step 3:** Show the user previews (circle, rounded square, themed) and get approval.
- [ ] **Step 4:** Rebuild, check on the Fold 7, commit `feat: Azayn icon`.

### Task 12: Signed release APK and acceptance

**Files:** Create `plugins/withReleaseSigning.js`, `docs/release.md`

- [ ] **Step 1:** Generate a release keystore outside the repository; signing values come from `~/.gradle/gradle.properties`. The user backs up the keystore and password.
- [ ] **Step 2:** Register the release SHA-1 in Firebase; refresh `google-services.json`.
- [ ] **Step 3:** `npx expo prebuild -p android && (cd android && ./gradlew assembleRelease)`; `apksigner verify --print-certs` shows the release certificate.
- [ ] **Step 4:** Install on the Fold 7 (uninstalling the debug build first, after confirming its data is synced); sign in works. Raise `versionCode`, rebuild, `adb install -r`: data survives.
- [ ] **Step 5:** Run `npm run typecheck && npm test && npm run test:rules` and the spec's device checks; report each result.
- [ ] **Step 6:** Write `docs/release.md` (build, version bump, keystore location, developer verification registration, how family members install; newer data must stay readable by older installed versions). Remind the user to turn off wireless debugging. Commit `chore: release signing and guide`.
