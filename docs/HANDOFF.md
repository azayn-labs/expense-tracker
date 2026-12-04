# Handoff (updated 2026-12-04, end of phase 4 — recurring payments, on the MacBook)

## 1. Product
- Family expense tracker "Azayn Expense Tracker" (also the launcher label; "Azayn" alone was not identifiable,
  user 2026-12-04), Android only, package `com.azayn.expense`. Main test phone: Galaxy Z Fold 7 (SM-F966B).
- Stage 1 is **complete and device-verified** (see the progress log). It looks like the user's Azayn Health app:
  7 colour themes × light/dark, copied from `azayn-labs/healthu` @ `26362f7`.
- **Spaces, pockets, transfers, recurring payments and push alerts** are designed and approved:
  `docs/superpowers/specs/2026-12-04-spaces-pockets-design.md`. Phase 1 (release signing) and phase 2 (Spaces: family
  and personal space, toggle icon on every title, month total, moves between spaces) and phase 3 (pockets: spending
  and savings pockets, income, transfers within and across spaces, balance corrections; Pockets tab) are done,
  merged and released as v1.1.0. Phase 3 was device-checked on the Fold and the emulator (plan Task 5).
  Phase 4 (recurring payments: fixed/variable rules, Due list, Repeat in the expense form; plan
  `docs/superpowers/plans/2026-12-04-recurring.md`) is done on branch `recurring`, rules deployed, device-checked on
  the Fold and the emulator; merge and the v1.2.0 tag wait for the user's go-ahead.
  **Next: phase 5 — Blaze + server functions + push alerts** (needs its plan; the user attaches the card). Then
  phase 6 (pocket reports).
- Recurring, how it works: a rule's cursor `bookedThrough` and booked ids `{rule}_{date}`; firestore.rules accept a
  booking only when the cursor moves from before that date to exactly it in the same batch, with the rule's category,
  note, pocket, payer and amount (fixed), and not in the future. Phones book only rules that have synced.
- The code is licensed PolyForm Noncommercial 1.0.0 (`LICENSE.md`, user 2026-12-04); the README is written for users
  and self-builders.
- Pockets privacy: a cross-space transfer shows the family only the person's name and the amount; the note and the
  personal pocket stay personal (enforced in `firestore.rules`). A removed member's family pockets pass to the owner.
- Also since stage 1: Azayn Health's floating tab bar (content flows under it), in-app confirmation sheet, undo that
  expires after 8 s, Settings as grouped lists with sub-pages, Recently deleted on the Expenses tab.
- Parked (user, 2026-12-04): suggesting expenses from banks' payment notifications (Notification access, pending
  list, pocket on approval). Needs pockets first; open question: which payment apps the family uses.
- Deferred (user wanted them, agreed later): receipt scan, bank SMS, statement import, splits ("who owes whom").

## 2. Firebase
| Item | Value |
|---|---|
| Project | `azayn-expense`, owned by admin@azayn.com; the CLI on the Mac is logged in as that account |
| Database | Firestore `(default)`, `eur3` (permanent) |
| Android app ID | `1:196198298635:android:c19f95fd22cf528832c30e` |
| Registered SHA-1 | release `80:94:40:46:86:9B:6E:38:97:E5:AD:58:35:A0:81:07:B5:E0:51:98`; debug `5E:8F:16:…:F6:25` (public template key, test builds only) |
| Rules | deployed = `firestore.rules` on `main` via `npm run deploy:rules` (founders from the git-ignored `.founders.json`) |
| Plan | still free (Spark). Phase 5 moves to Blaze: the user attaches the card and sets a €1 budget alert |

The account also holds unrelated projects `health` and `wardrobe`: do not touch them.

## 3. Release signing (irreplaceable)
- Key: `~/.azayn/azayn-release.jks` (alias `azayn`); passwords only in `~/.gradle/gradle.properties` (mode 600).
  The user was asked to back both up together. If lost, no update installs over the app again.
- `plugins/withReleaseSigning.js` signs releases with it and stops a release build if it is missing.
- Releases come from version tags: GitHub Actions builds, verifies and publishes the APK (`docs/release.md`).
  **v1.1.0** (pockets, versionCode 10100) is the latest release; v1.0.0 was the first. The signing key and Firebase config
  are repository secrets; rulesets protect `main` and `v*` tags (admins bypass).
  Every phone must be on version 3 / v1.0.0 or later: older builds cannot join or found a family once a personal space exists.

## 4. Mac setup that works
```bash
source ~/.nvm/nvm.sh && nvm use 24          # Node 26 is the default; use 24
export JAVA_HOME=$(/usr/libexec/java_home -v 21) ANDROID_HOME=$HOME/Library/Android/sdk   # Temurin 21, user-local
npm ci && npm run typecheck && npm test && npm run test:rules
npx expo prebuild -p android --clean        # only when native config, icons or packages change
(cd android && NODE_ENV=production ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a)   # ~1.5 min warm
```
- Image-only changes: clear `android/app/build/generated/{res,assets}/react` first, or the old image ships.
- Phone: wireless debugging; the port changes when the connection drops: `adb mdns services`, then `adb connect`.
  The Fold has two displays; screenshot the cover screen with `screencap -p -d 4630946872173396372`.
- Emulator `Medium_Phone_API_37.0`, signed in as the member's Gmail (a real account: never send, share or save
  anything from it). Its Gboard has shown letters for the amount field since 2026-12-04; the Fold shows the number pad.
- SVG → PNG: headless Chrome (`/Applications/Google Chrome.app`). Sources in `assets/brand/*.svg`.

## 5. Test data (Firestore)
Family "Family" (owner the owner's account, member the member's account). Shared: Electricity edited 5,30 €, Food 12,50 €.
Personal: the member "private test" 7,00 € and "Groceries" 2,22 €; the owner "owner's private" 3,33 €.
Pockets (device check 2026-12-04): family "Groceries" (owner's, limit 600 €) with the member's 25 € expense; the
owner's personal "Salary" (spending, limit 1.000 €) with 1.000 € income and a +950 € correction.
Recurring (device check 2026-12-04, made on the emulator by the member): family rules Streaming test 9,99 € and
Electricity test 40 € (fixed), Gym repeat 7 € (fixed, from Repeat), Power variable and Gas skip (variable); the
member's personal Salary test pocket with a fixed 15 € monthly transfer into family Groceries and a personal
variable Keyboard test. The fixed ones book again every month on the 4th until deleted.

## 6. Known minor issues (from the final review, deferred)
Invite squatting / no Decline button; stale-screen move can restore a deleted expense; non-founder "Create family"
shows a raw error; an error message can carry over to the next sign-in; "last used category" uses the newest date;
exported CSV stays in the cache after sign-out; silent rejection after a restart; rules accept month 13; Report tab
keeps the old month across midnight; founders' addresses in `firestore.rules`; weak signing test; deep link before
data loads can duplicate; sync-error banner loses side margins on phones; unknown future theme id overwritten on a
Light/Dark change; landscape side insets; Rose tile full width; offline sign-in attempt shows a raw network error.
Also unchecked: Android developer verification for sideloaded apps.
Pockets (phase 3 review, deferred): archived pocket chip vanishes once "None" is tapped in the expense form; an
expense whose pocket is not loaded shows no selected chip; a removed member cannot delete the personal half of a
cross-space transfer (silent); rules do not tie limit/goal fields to the kind; personal pockets need no
`personalSpace`; transfer halves are not checked to match in amount; pocket edit opened before pockets load becomes
"New pocket". A listener refused before a rules deploy stays dead until the app restarts.
Recurring (phase 4 review, deferred): the phone that loses a booking race shows a permission error and counts it in
"Booked N"; a double tap on Confirm sends a refused second batch; an app left open past midnight books nothing until
it re-renders; a stopped rule backfills if its creator rejoins.

## 7. Working with the user
See `CLAUDE.md`. They give feedback from the phone as work goes; ask before uninstalling anything on it, and never
screenshot their home screen or other apps.
