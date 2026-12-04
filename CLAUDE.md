# Azayn Expense Tracker

Family expense tracker: Android, Expo + TypeScript, Firebase.

**Read `docs/HANDOFF.md` first.** It has the current state, what is unverified and what to do next.

- Design: `docs/superpowers/specs/2026-12-04-family-expense-tracker-design.md`
- Stage 1 plan: `docs/superpowers/plans/2026-12-04-stage-1-usable-tracker.md`
- Progress log and decisions: `docs/superpowers/plans/2026-12-04-stage-1-progress.md`
- Next: spaces, pockets, transfers, recurring, alerts: `docs/superpowers/specs/2026-12-04-spaces-pockets-design.md`
- Look: copied from Azayn Health (`docs/superpowers/specs/2026-12-04-azayn-health-look-design.md`)

## Working with the user
- They asked for brutal, honest feedback: challenge assumptions, name pitfalls, ask questions.
- They may be shown the app on their phone at any time: installing and running Azayn on it needs no further permission. Never screenshot their home screen or other apps without asking.
- The emulator is signed in as the member's Gmail, a real account: never send, share or save anything from it.
- Heavy builds made their Linux PC struggle. Check free memory first, and say before starting a long build.
- The root folder stays `exepense`. Never use that spelling in app, package or file names. Keep the root tidy.

## Rules
- Money is integer cents; EUR only. Dates are local `YYYY-MM-DD` strings.
- UI code never awaits a Firestore write. No transactions on the phone.
- `firestore.rules` is the only access control for phones. Change it test-first. Deploy with `npm run deploy:rules`
  (fills in the founder list from the git-ignored `.founders.json`; never commit addresses). Server functions (Admin SDK) must apply the same visibility rules themselves.
- A personal space's data never appears to anyone else: not in family records, reports or notifications.
- Never commit `google-services.json`, keystores or passwords.
- Firebase Blaze plan (user decision 2026-12-04) only for Cloud Functions in `europe-west1`; keep a €1 budget alert; no Cloud Storage. The user attaches the card; never enter payment details.

## Checks
`npm run typecheck && npm test && npm run test:rules` (rules tests need Java 21+).
