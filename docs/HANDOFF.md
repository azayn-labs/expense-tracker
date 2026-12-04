# Handoff (2026-12-04): Linux PC to MacBook

## 1. Product, as agreed with the user
- Family expense tracker "Azayn Expense Tracker" (also the launcher label; "Azayn" alone was not identifiable, user 2026-12-04), Android only, package `com.azayn.expense`.
- Main test phone: Galaxy Z Fold 7 (SM-F966B). No iPhones in the family.
- Synced with Firebase. EUR only. Family is in the US/UK/Europe group; currency chosen: EUR.
- Expenses are shared or private. Others' private spending is excluded from all totals. The Firebase owner can still read everything; the user has been told.
- Stage 1: sign-in, invites, add/edit/delete, categories, offline sync, monthly report, CSV export.
- Stage 2: savings pockets (approved). Stage 3: budgets (family and personal). Stage 4: who owes whom (any custom amounts). In the design doc, pockets are the first "Stage 2" heading; the older "Stage 2: budgets" and "Stage 3: who owes whom" headings mean 3 and 4.
- Later or dropped: receipt scan, bank SMS reading, statement import (the user wanted them; agreed to defer).
- Logo: `assets/brand/azayn-logo-original.webp` (AI generated). Launcher icon: wallet and euro badge only, redrawn; full logo on sign-in.
- Delivery: direct APK. Android developer verification still to be checked and registered.
- The user never said what frustration prompted the app.

## 2. Firebase (already set up)
| Item | Value |
|---|---|
| Project | `azayn-expense`, owned by admin@azayn.com |
| Database | Firestore `(default)`, `eur3` (permanent) |
| Android app ID | `1:196198298635:android:c19f95fd22cf528832c30e` |
| Registered SHA-1 (debug key) | `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25` |
| Sign-in | Google, enabled via `firebase deploy --only auth` |
| Rules | deployed, matching `firestore.rules` at this handoff |
| Who may create a family | the addresses in `founders()` in `firestore.rules`; invited people need no listing |

The account also holds unrelated projects `health` and `wardrobe`: do not touch them.

## 3. State
Branch `stage-1` (not merged into `main`, no remote).

| Plan task | State |
|---|---|
| 1-5 scaffold, money/dates, report, CSV, rules | Done |
| 6 Firebase, sign-in | Cloud done; code written; **never built successfully** |
| 7 family, members, categories, sign-out | Code written; not tried on a device |
| 8 expense data layer | Code written; Firestore listeners and pending markers untested |
| 9 entry and list screens | Done as preview; "last used category" test missing; offline and fold checks outstanding |
| 10 report and export | Report seen on phone with sample data; export never run |
| 11 icon | Not started (template icons) |
| 12 release signing, acceptance | Not started |
| Final whole-branch review | Not done |

Last test results: typecheck clean and 58 unit tests passing at handoff; 35 rules tests passing after the founders rule (not rerun since; rules unchanged).

**The phone currently has the old preview build** (sample data, nothing saved or synced). It was seen working on the cover screen: list, add form, report. Saving, delete/undo, inner screen and fold/unfold were never tried.

## 4. Where it stopped
1. First connected build failed: `react-native-firebase_auth:compileReleaseKotlin`, Firebase libraries compiled with Kotlin 2.4 metadata, project on 2.2.
2. Fix applied: `expo-build-properties` with `kotlinVersion: '2.3.21'` in `app.config.ts`.
3. The rebuild was stopped by the user because the PC was struggling. **Whether the fix works is unknown.**

## 5. MacBook setup
Copy the folder, skipping Linux build output (this keeps `.git` and `google-services.json`):

```bash
rsync -a --exclude node_modules --exclude android --exclude .expo --exclude .superpowers \
  USER@LINUX_HOST:/home/ghost/work/home/exepense/ ./exepense/
```

Needed: Node 24, JDK 21, Android Studio with SDK platform 37 and build-tools 36, `adb`.

```bash
cd exepense
git switch stage-1
npm ci
npx firebase login          # as admin@azayn.com
# only if google-services.json is missing:
npx firebase apps:sdkconfig ANDROID 1:196198298635:android:c19f95fd22cf528832c30e \
  --project azayn-expense --out google-services.json
npm run typecheck && npm test && npm run test:rules
export JAVA_HOME=$(/usr/libexec/java_home -v 21) ANDROID_HOME=$HOME/Library/Android/sdk
npx expo prebuild -p android
(cd android && NODE_ENV=production ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a)
```

Check the debug key fingerprint matches the registered one, or Google sign-in fails:

```bash
keytool -list -v -keystore android/app/debug.keystore -storepass android -alias androiddebugkey | grep SHA1
```

If it differs, register it: `npx firebase apps:android:sha:create <app id> <sha1> --project azayn-expense`, then download `google-services.json` again.

Phone: the Mac must be paired afresh (Developer options, Wireless debugging, "Pair device with pairing code"; `adb pair IP:PORT CODE`, then `adb mdns services` and `adb connect`). Install with `adb install --user 0 -r android/app/build/outputs/apk/release/app-release.apk`.

## 6. Next steps
1. Get the connected build to succeed and install it.
2. On the phone: sign in, create a family, add/edit/delete, offline then reconnect, invite a second account (emulator or another phone), remove it, sign out with unsynced changes, export CSV, fold/unfold mid-entry.
3. Collect the user's feedback on the screens.
4. Finish tasks 9-12, then the final review.
5. Write the stage 2 (pockets) plan.

## 7. Risks to check in the untested code
- `wipe()` in `src/data/auth.ts`: signs out, terminates Firestore, clears persistence. Confirm the next sign-in works without restarting the app and shows nothing of the previous user.
- Listeners in `SessionProvider` report errors but never restart; check behaviour when a member is removed while the app is open.
- Creating or joining a family waits for the server ("Connecting…"); check the offline and rejected cases.
- `app.config.ts` reads the web client ID from `client[0]` of `google-services.json`.
- The release APK is signed with the public template debug key. Replace it with a real release key (task 12) before the family installs; that requires uninstalling the debug-signed app.

## 8. UX weaknesses already raised, awaiting the user's view
- "Compared with last month" compares a partial month with a full one.
- Picking an older date takes one tap per day; needs a calendar.
- Comparison text under every report line is noisy.
- Note and refund are hidden while the keypad is open.
- Samsung's taskbar sometimes covered the bottom tabs briefly.
