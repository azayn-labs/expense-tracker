# Azayn Expense Tracker

A family expense tracker for Android. Log spending in seconds, offline; share it with your family or keep it in your
own personal space; see where the money went each month. It shares its look with Azayn Health.

- **Family and personal spaces.** Everything in the family space is visible to every member; your personal space is
  only for you. (Whoever owns the Firebase project can still read all data.)
- **Works offline.** Expenses save at once and sync when the phone is back online.
- **Monthly report** by category and by who paid, and a CSV export.
- **Seven colour themes**, light and dark.

## Install

Download the APK from the latest [release](../../releases), allow your phone to install apps from that source, and
sign in with the Google address you were invited with. See [`docs/release.md`](docs/release.md) for updates.

## Develop

See [`CLAUDE.md`](CLAUDE.md) and [`docs/HANDOFF.md`](docs/HANDOFF.md). Checks:
`npm run typecheck && npm test && npm run test:rules` (rules tests need Java 21+).

## Support

Azayn Expense Tracker is free. If it helps your family keep track of money and you'd like to say thanks, you can
[buy me a coffee on Ko-fi](https://ko-fi.com/azayn). A star on GitHub helps too.

## License
[PolyForm Noncommercial 1.0.0](LICENSE.md). You may use, study and change this code for noncommercial purposes, such
as personal or family use. Selling it, or using it or anything made from it commercially, is not allowed without
written permission. Anyone you share a copy with must get the license and its `Required Notice:` line.
