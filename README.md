<p align="center">
  <img src="assets/brand/logo.png" alt="Azayn Expense Tracker" width="140">
</p>

<h1 align="center">Azayn Expense Tracker</h1>

<p align="center">
  A family expense tracker for Android: log spending in seconds, share it with your family or keep it to yourself,
  and see where the money went.
</p>

<p align="center">
  <a href="../../releases/latest"><img src="https://img.shields.io/github/v/release/azayn-labs/expense-tracker?label=download" alt="Latest release"></a>
  <a href="LICENSE.md"><img src="https://img.shields.io/badge/license-PolyForm%20Noncommercial-blue" alt="License: PolyForm Noncommercial 1.0.0"></a>
</p>

---

## Features

- **Family and personal spaces.** The family space is shared with everyone you invite. Your personal space is
  yours alone. Switch between them with one tap.
- **Fast, offline-first entry.** An expense saves the moment you tap Save and syncs when you are back online.
- **Pockets.** Set money aside for groceries, a trip or savings. Give a pocket a monthly limit or a goal, add income,
  move money between pockets, and see what is left at a glance.
- **Recurring payments.** Rent, subscriptions and salary book themselves on their day. Payments that vary, such as
  electricity, wait for you to confirm the amount. Turn on Repeat when you add an expense, and it is set up.
- **Monthly report** by category and by who paid, and a CSV export of each space.
- **Undo and Recently deleted**, so a slip of the thumb costs nothing.
- **Seven colour themes**, each in light and dark.

## Install

1. Download the APK from the [latest release](../../releases/latest).
2. Open it on your phone and allow installing apps from that source when Android asks.
3. Sign in with Google, using the address you were invited with.

Updates install over the existing app and keep your data.

## Privacy

- Your personal space is never shown to anyone else in the family, including in reports and transfers.
- The data lives in a Firebase project. Whoever owns that project can technically read everything in it, so only
  use an installation run by someone you trust.
- No ads and no analytics.

## Building it yourself

You need Node.js 24, Java 21, the Android SDK, and a Firebase project of your own with Google sign-in and
Firestore enabled.

```bash
npm ci
npm run typecheck && npm test && npm run test:rules   # rules tests run on the Firestore emulator
npx expo prebuild -p android
cd android && ./gradlew assembleRelease
```

Before the first build:
- Put your Firebase Android app's `google-services.json` in the project root. It is git-ignored.
- To decide who may start a family, list their email addresses in `.founders.json` (a JSON array, also
  git-ignored). Then deploy the security rules with `npm run deploy:rules`, after changing the project id in
  `scripts/deploy-rules.js` to your own.
- Release builds are signed with your own key. [`docs/release.md`](docs/release.md) describes the signing setup and
  the GitHub Actions workflow that publishes an APK for every version tag.

### Built with

[Expo](https://expo.dev) and React Native, TypeScript, [React Native Firebase](https://rnfirebase.io) (Auth and
Firestore). All access control lives in [`firestore.rules`](firestore.rules), which has its own tests.

## Support

Azayn Expense Tracker is free. If it helps your family and you would like to say thanks, you can
[buy me a coffee on Ko-fi](https://ko-fi.com/azayn). A star on GitHub helps too.

Found a bug or have an idea? [Open an issue](../../issues).

## License

[PolyForm Noncommercial 1.0.0](LICENSE.md). You may use, study and change this code for noncommercial purposes, such
as personal or family use. Selling it, or using it or anything made from it commercially, is not allowed without
written permission. Anyone you share a copy with must also get the license and its `Required Notice:` line.
