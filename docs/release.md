# Releasing Azayn Expense Tracker

Android only, delivered as a signed APK (no Play Store).

## The signing key (irreplaceable)
- Keystore: `~/.azayn/azayn-release.jks`, alias `azayn`, RSA 4096, valid 100 years. Never in this repository.
- Its path and passwords live in `~/.gradle/gradle.properties` (mode 600) on the build machine:
  ```
  AZAYN_RELEASE_STORE_FILE=/Users/<you>/.azayn/azayn-release.jks
  AZAYN_RELEASE_STORE_PASSWORD=…
  AZAYN_RELEASE_KEY_ALIAS=azayn
  AZAYN_RELEASE_KEY_PASSWORD=…
  ```
- **Back up the keystore and the password together** (for example in a password manager). If either is lost, no
  update can ever be installed over the installed app: every family member would have to uninstall (losing anything
  not yet synced) and install a newly signed app, and the new key's SHA-1 would have to be registered in Firebase.
- `plugins/withReleaseSigning.js` makes release builds use this key and stops a release build when the properties
  are missing, so a release is never signed with the public debug key by accident.
- The key's SHA-1 must be registered on the Firebase Android app, or Google sign-in fails:
  ```bash
  keytool -list -v -keystore ~/.azayn/azayn-release.jks -alias azayn | grep SHA1
  npx firebase apps:android:sha:create 1:196198298635:android:c19f95fd22cf528832c30e <SHA1> --project azayn-expense
  npx firebase apps:sdkconfig ANDROID 1:196198298635:android:c19f95fd22cf528832c30e --project azayn-expense --out google-services.json
  ```

## Building
```bash
nvm use 24
export JAVA_HOME=$(/usr/libexec/java_home -v 21) ANDROID_HOME=$HOME/Library/Android/sdk
npm run typecheck && npm test && npm run test:rules
npx expo prebuild -p android --clean
(cd android && NODE_ENV=production ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a)
$ANDROID_HOME/build-tools/36.0.0/apksigner verify --print-certs android/app/build/outputs/apk/release/app-release.apk
```
The printed SHA-1 must be the release key's, never `5e:8f:16:…` (the public debug key).

**Changed an image only?** The incremental build can keep the old copy of images the app bundles (it did with the
sign-in logo on 2026-12-04). Clear `android/app/build/generated/res/react` and `android/app/build/generated/assets/react`
first, or build after `expo prebuild --clean`.

## Releasing (the normal way)
Push a tag: `git tag v1.2.0 && git push origin v1.2.0`. GitHub Actions (`.github/workflows/release.yml`) runs the
checks, builds the APK for 64- and 32-bit ARM phones, refuses anything not signed with the release key, and publishes
a GitHub Release with `AzaynExpenseTracker-v1.2.0.apk` and its SHA-256. A tag with a suffix (`v1.2.0-beta.1`) makes a
pre-release. The version comes from the tag (`scripts/version.js`): 1.2.0 → versionCode 10200, so codes always rise;
minor and patch stay below 100.

The workflow needs these **repository secrets** (Settings → Secrets and variables → Actions):
`GOOGLE_SERVICES_JSON_BASE64`, `AZAYN_KEYSTORE_BASE64`, `AZAYN_KEYSTORE_PASSWORD`, `AZAYN_KEY_ALIAS`,
`AZAYN_KEY_PASSWORD`. Anyone with write access to the repository can run a workflow that uses them; moving them into
a protected environment with a required reviewer would make every release wait for your approval.

## Building on this Mac (by hand)
1. Tagged releases set the version themselves. A hand build uses versionCode 3 unless `AZAYN_VERSION_CODE` is set;
   Android refuses to install a lower or equal versionCode over an installed one.
2. Build, verify the certificate, then install over the old app: `adb install -r app-release.apk`, or send the APK.
3. Data stays: it lives in Firestore and in the app's local cache, which an update keeps.
4. **Older installed versions must keep reading newer data.** Family members update at different times, so a new
   field must be optional for old apps, and a field must never change meaning. Firestore rules apply to everyone at
   once: deploy rules that old versions can still satisfy.

## How a family member installs
1. Send them the APK (a messenger or Drive link).
2. On their phone, allow "Install unknown apps" for the app that opens it, then install.
3. They sign in with the Google address you invited (Settings → Invite).
4. Android developer verification: Google is rolling out mandatory verification of sideloaded apps' developers
   (announced 2025; expanding by region from 2026/27). Check the current status and register the developer account
   before installs start being blocked; this is not done yet.

## Switching from the debug-signed build (one time)
The first release-signed APK cannot install over a debug-signed one. On each phone: make sure nothing is waiting to
sync (no "waiting to sync" rows), uninstall Azayn, install the release APK, sign in again.
