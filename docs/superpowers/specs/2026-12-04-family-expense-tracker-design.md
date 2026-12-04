# Family expense tracker: design and build plan

## Context

You want an Android expense tracker for your family, synced through Google's cloud, covering add/edit/delete, categories, reports and multi-device sync. The project folder is empty. You haven't said what frustration prompted this, so this design assumes the aim is: **everyone logs spending quickly, the family sees where shared money went, and private spending stays private from other members.**

## Read before approving

1. **"Private" does not mean private from you.** Database rules block other members, but whoever owns the Firebase project can read everything in the Firebase console. Tell your family. Encrypting private expenses on the phone would prevent this, at the cost of key recovery and more work. It is not included.
2. **CSV export is a copy, not a restore.** There is no import back into the app, and automatic database backups need the paid plan.
3. **Distribution needs setup.** Register for Android developer verification (expanding globally, reported January 2027) and check current terms. Keep a safe copy of the app signing key: without it, updates can't install over the old app.
4. **Custom splits are the most error-prone part.** They come last, after you've used the app.

## Goals / non-goals

- Goals: add an expense in a few seconds, offline; shared or private per expense; monthly reports; CSV export; budgets; who owes whom.
- Not in this plan: receipt scanning, SMS reading, bank statement import, income, recurring expenses, multiple currencies, iPhone, web, Play Store release.
- Failure even if it "works": wrong totals, lost expenses, another member seeing a private expense, family members giving up on logging.

## Approaches

| Option | Trade-off | Result |
|---|---|---|
| Kotlin + Jetpack Compose | Most native, direct SMS route; Android only | I recommended it |
| **React Native with Expo** | Keeps other platforms possible; needs native Firebase modules and a custom build | **Your choice** |
| Flutter | Cross-platform; SMS needs plugins | Not chosen |

## Design

Items marked (my call) are decisions you haven't made. Change any of them.

### Stack
- Expo + TypeScript + Expo Router, using a development build (not Expo Go) (my call).
- `@react-native-firebase` (app, auth, firestore) for offline persistence; `@react-native-google-signin/google-signin` for sign-in (my call).
- Firebase free plan, no server code, database in a European region, which can't be changed later (my call).

### Family and access
- Google sign-in. One family per person (my call).
- Only addresses listed in `founders()` in `firestore.rules` can create a family; invited people need no listing. (Approved 2026-12-04.)
- The creator is owner and invites by email; only that verified email can accept. The owner removes members. Removed members lose access; their shared history stays.
- Any member manages categories and family budgets (my call).
- Only the person who created a shared expense can edit or delete it (my call).

### Data
```
users/{uid}                      familyId
users/{uid}/privateExpenses/{id}
users/{uid}/budgets/{id}
invites/{email}                  familyId
families/{fid}                   name, ownerUid
families/{fid}/members/{uid}     name, active
families/{fid}/categories/{id}
families/{fid}/expenses/{id}     shared only
families/{fid}/budgets/{id}
families/{fid}/settlements/{id}
```
- Expense: `amountCents` (integer), `date` (`YYYY-MM-DD`, as entered), `categoryId`, `note`, `paidBy`, `createdBy`, timestamps, `deletedAt`, and in stage 3 `split` (`uid -> cents`).
- Private expenses live in a separate location, so one rule protects them. Changing visibility moves the record in one batched write.
- Delete is soft, with a "Recently deleted" list. A delete wins over a concurrent edit; otherwise the latest write wins.
- Amount input accepts both `12,50` and `12.50`. Refunds are negative expenses (my call).
- Categories start with a default set and are archived, never deleted.
- Show when changes are still waiting to sync, and surface rejected writes. No transactions, because they fail offline.

### Stage 1: usable tracker
Sign-in, invites, add/edit/delete, shared or private, categories, offline sync, CSV export (shared plus your own private).
Monthly report: shared total by category and by payer, compared with last month; your private total shown only to you. Others' private spending is excluded from everything.

### Stage 2: savings pockets (added and approved 2026-12-04)
Built right after stage 1, before budgets. The later headings "Stage 2: budgets" and "Stage 3: who owes whom" become stages 3 and 4.

Decided by you:
- Anyone can create any number of pockets and rename them. Each is shared or private.
- A pocket may have a goal amount and a date, both optional.
- An expense can be paid from a pocket: it counts once in reports and the pocket goes down.

Approaches for keeping balances right:
| Option | Trade-off | Result |
|---|---|---|
| Store a balance on the pocket | Easy to show; offline edits from two phones overwrite each other | Rejected |
| Write a withdrawal record next to each pocket-paid expense | Two records to keep in step on every edit, delete and move | Rejected |
| **Calculate from entries plus the expenses that name the pocket** | Nothing to keep in step; more reading, fine at family size | Proposed |

Design (all my call):
- Entries are money added, taken out, or a correction. For a correction you type the real balance and the difference is recorded.
- Balance = entries minus the pocket portion of expenses that aren't deleted. Deleting such an expense returns the money.
- An expense stores `pocketId` and `pocketCents`; the portion may be less than the total.
- Shared pockets pay only shared expenses and private pockets only private ones, so nothing private leaks and everyone sees the same balance. Changing an expense's visibility removes its pocket.
- Shared pocket: only its creator renames, sets the goal or archives. Any member adds entries and pays from it, and changes only their own entries.
- A balance may go negative (offline phones can't prevent it) and is flagged.
- Money added to a pocket is not spending and never appears in expense totals.
- With a goal date, show the amount needed per month, counting the current month; after the date, show it as overdue.
- Pockets are archived, not deleted. Export adds a pocket column and a second file of pocket entries.
- Not included: bank balances, interest, investments, automatic monthly transfers.

Data: `families/{fid}/pockets/{id}` and `.../pockets/{id}/entries/{id}`; private ones under `users/{uid}/pockets`.

### Stage 2: budgets
- Monthly limit per category. Family budgets count shared expenses.
- Personal budgets count your private expenses plus shared ones you paid. In stage 3 this changes to your private expenses plus your share of splits (my call).

### Stage 3: who owes whom
- Only shared expenses can be split, with exact amounts per person that must add up to the total. An "equal" button pre-fills them (my call).
- Expenses from before stage 3 have no split and create no debt.
- Settlements are separate records, entered by either party. Balances are always calculated, never stored.
- Editing an expense dated before the last settlement is allowed and flagged (my call).
- Database rules can't add up a variable list of shares, so the app validates splits and excludes and flags any that don't match.

### Name and logo
- App: **Azayn Expense Tracker**, also the label under the launcher icon (user, 2026-12-04: "Azayn" alone was not identifiable among the other Azayn apps; the grid may truncate it).
- Source: the supplied logo image (wallet, bar chart, euro badge, Λ mark, wordmark). It is currently only a temporary upload at `/tmp/claude-1000/-home-ghost-work-home-exepense/3c99d7d3-7978-5fe9-9801-0ef8b01352be/images/1.webp`; copy it to `assets/brand/` first, or ask for it again if it is gone.
- Android package ID: `com.azayn.expense`.
- Launcher icon: wallet and euro badge only, without wordmark or corner Λ. Full logo on the sign-in screen.
- The logo is AI generated, so assume no layered original: redraw the icon as simplified vector art. Check the generator's usage terms.
- Needed assets: 1024 px PNGs for adaptive foreground (transparent, inside the safe zone), background, and a one-colour themed icon. The flat image must be redrawn or separated into layers; a layered or vector original is preferred.
- Check on a device under circle and rounded-square icon shapes.

## Build order

Each stage gets its own detailed implementation plan; stage 1 first. After approval: save this design to `docs/superpowers/specs/2026-12-04-family-expense-tracker-design.md`, initialise git, then write the stage 1 plan.

Intended layout:
- `src/domain/`: money, reports, budgets, balances, CSV (plain TypeScript, test first)
- `src/data/`: Firestore access
- `app/`: screens
- `firestore.rules` and `tests/rules/`

## What you need to provide
- No folder rename: the root stays `exepense`. App, package and file names inside it use `azayn` or correctly spelled `expense`.
- A check that the logo generator's terms allow your use.
- Your Google sign-in for Firebase setup.
- The Fold 7 with wireless debugging, and for sync testing a second phone or emulator with a different Google account.

## Firebase setup (on this Fedora machine, `mini-dino`)
- `adb`, Java, Node and Chrome are present; the Firebase CLI is not, so run it with `npx firebase-tools`.
- You sign in yourself, in a browser window on the KDE desktop. I never ask for or type your password or verification codes.
- Use a separate browser profile for console steps, so your normal browsing session isn't exposed to automation; close it afterwards. If Google refuses sign-in in a controllable browser, you click through in your normal browser while I guide you.
- I configure: project, Android app `com.azayn.expense`, signing fingerprints, Google sign-in, Firestore, rules, `google-services.json`.
- I confirm with you before creating the project and before choosing the database region (permanent). No billing account is added.

## Test phone: Galaxy Z Fold 7 over wireless debugging
- On the phone: Developer options, Wireless debugging, "Pair device with pairing code". Give me the IP, pairing port and code when we start; the connect port is different. The phone must be on the same network as this machine.
- This grants broad control of your personal phone. I only install, launch, read logs for and screenshot Azayn; screenshots can catch notifications, so turn on Do Not Disturb. Turn wireless debugging off after testing.
- Foldable layouts are a stage 1 requirement: usable on the narrow cover screen and the near-square inner screen, without losing a half-entered expense when folding or unfolding.
- Other family phones need a check on an ordinary screen size (an emulator will do).

## Verification
- Unit tests: money parsing, month totals, budgets, balances (always sum to zero), CSV escaping.
- Security rules tests on the Firebase emulator: another member can't read or write private data; outsiders and removed members get nothing; uninvited emails can't join; only the creator edits a shared expense.
- On devices: add offline, reconnect, confirm it appears on the second device once; edit and delete the same expense across devices; switch shared to private and confirm it disappears for the other member; install an updated APK over the old one without data loss.
- After each stage, use it for about two weeks before starting the next. If people aren't logging, fix entry speed first.
