# SDD ledger — plan: docs/superpowers/plans/2026-12-04-stage-1-usable-tracker.md
Pre-flight: T5->T7 commit(writes) consumes Write: ok. T7 needs invite/removeMember/category writes not listed in T5 -> Ruling: add inviteWrites, removeMemberWrites, category writes to documents.ts — rules tests then exercise real writes — cost if wrong: small refactor.
Pre-flight: T5->T8 input type -> Ruling: ExpenseInput {amountCents,date,categoryId,note,paidBy,visibility} defined in documents.ts — one shared type — cost: none.
Pre-flight: T2->T9 parseAmount positive, form negates for refund: ok. T2/T3 -> T10, T4 -> T10: ok. T6 -> T7 useSession: ok.
Ruling: work on branch stage-1 in place, no separate worktree — user wants one tidy folder — cost: none.
Task 1: Ruling: added react-dom 19.3.0 pin — npm ERESOLVE from expo-router web deps — cost: unused dependency.
Task 1: Ruling: template placeholder icons kept until Task 11; scaffold's AGENTS.md/.claude/LICENSE not copied — keep root tidy — cost: none.
Task 1: complete (commits 1888bf6..a0a6855, tests: sh -c 'npm run typecheck && npx jest --passWithNoTests' → No tests found, exiting with code 0)
Task 2: Ruling: tsconfig lists jest and node types — TypeScript 6 loads none by default — cost: none.
Task 2: complete (commits a0a6855..a3cc66a, tests: sh -c 'npm run typecheck && npx jest' → Ran all test suites.)
Task 3: complete (commits a3cc66a..42f2a0f, tests: npx jest report → Ran all test suites matching report.)
Task 4: complete (commits 42f2a0f..51a8b2d, tests: sh -c 'npm run typecheck && npx jest' → Ran all test suites.)
Task 5: Ruling: babel-preset-expo and firebase-tools added as dev dependencies — rules tests need them locally — cost: larger node_modules.
Task 5: Ruling: accepting an invite must delete it in the same batch; member docs readable by their own user even when removed — stops reuse of invites, lets app detect removal — cost: none.
Task 5: Ruling: any Google account can still create its own family in this project (spec silent on closed sign-up); it cannot see other families — cost: strangers with the APK/config could consume free quota. Raise with user.
Task 5: complete (commits 51a8b2d..1a34eaf, tests: npm run test:rules → i  logging: Stopping Logging Emulator)
User: standing permission to install and run the app on their phone (Fold 7, SM-F966B) for feedback between steps.
Ruling: build Task 8, 9 and the Task 10 report screen before Task 6, on an in-memory preview store behind a Store interface — user wants early feedback; Firebase needs them at the desktop — cost if wrong: Firestore store may need interface changes.
Ruling: preview APK is a release variant signed with the debug key (runs without Metro); use existing JDK 21 — cost: reinstall (preview data lost) when the real signing key arrives.
Preview APK installed on Fold 7 (cover screen): list, add form, report verified by screenshot; report totals hand-checked. NOT verified on device: saving, delete/undo, inner screen, fold/unfold.
Task 8: partial — expenseActions done and tested; Firestore listeners/pending markers outstanding.
Task 9: partial — screens done; "last used category" test, on-device offline and fold checks outstanding.
Task 10: partial — report screen done; CSV export and device acceptance outstanding.
Build: JAVA_HOME=/home/ghost/.local/share/jdk/jdk-21.0.13+9; cd android && NODE_ENV=production ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a --max-workers=3
Phone: find with `adb mdns services`, then adb connect; install with `adb install --user 0 -r`.
User approved: Firebase project azayn-expense under admin@azayn.com, Firestore eur3; founders allowlist (3 addresses in firestore.rules); savings pockets design (stage 2).
Firebase: project azayn-expense (admin@azayn.com), Firestore (default) eur3, rules deployed, Android app 1:196198298635:android:c19f95fd22cf528832c30e, debug SHA-1 registered, Google sign-in enabled via `firebase deploy --only auth`. google-services.json downloaded (ignored by git). Done entirely by CLI; no console clicks, no automation browser.
Task 6/7: Ruling: sign-in, connecting and onboarding are gate components in SessionProvider, not routes — cannot be deep-linked past — cost: none.
Task 7/8/10: code written (session, signOut tested; firestore store, auth, export, settings). Preview store removed. Device verification outstanding.
Build: first connected build failed (Kotlin metadata 2.4 vs 2.2). Added expo-build-properties kotlinVersion 2.3.21; rebuild stopped by the user (PC struggling). UNVERIFIED.
Handoff to MacBook 2026-12-04: see docs/HANDOFF.md. To resume with the executing-plans skill, copy this file to .superpowers/sdd/2026-12-04-stage-1-usable-tracker/progress.md.
MacBook 2026-12-04: Temurin 21 (user-local), Node 24. Connected release build succeeds: Kotlin 2.3.21 override WORKS (first build 9m13s). APK signer SHA-1 5e8f16… matches Firebase.
Device-verified (Fold 7 as owner, emulator as member): sign-in, create family, invite, join, member list live, category hide/show syncs, add shared/private, Fold does NOT see Member's private expense, offline save closes at once with "waiting to sync", syncs once after reconnect, sign-out warning with unsynced change (cancelled).
Theme setting and icons added (plan docs/superpowers/plans/2026-12-04-theme-and-icons.md): reviewed; 2 fixes; deferred minors: Android keyboard follows phone not app; icon glyphs may enter TalkBack names; archived category not marked on rows; faint dark input borders.
Found, not fixed: floating Save bar covers Note/Refund with keypad open; "Invite saved" message stays after join and shows before server ack; no pending-invite list.
NOT yet verified: edit, delete/undo, shared→private move, member removal, CSV export, fold/unfold mid-entry, inner screen, theme on inner screen.
Azayn Health look (plan docs/superpowers/plans/2026-12-04-azayn-health-look.md): Health's colours and 7 colour themes copied from healthu develop @26362f7 and pinned by a golden test; aurora, gradient/lime button, Inter, in-screen titles; Settings → Appearance + Colour theme. Reviewed; fixed: text contrast on the ground (Azayn Blue light), Mono refund switch, status bar on sign-in. Deferred: sync banner side margins on phones; unknown future theme id overwritten on Light/Dark change; landscape side insets; Rose tile full width. Emulator Gboard shows letters for the amount field since ~15:45 (Fold shows the number pad; cause unexplained).
Entry form: Refund chip and Note moved next to the amount (spec docs/superpowers/specs/2026-12-04-entry-form-order-design.md); verified on the emulator with the keypad open.
Device-verified 2026-12-04 (emulator as Member, Fold as Owner): edit syncs; delete shows Undo and syncs; Undo restores on both; Recently deleted → Restore works on both; Shared → Only me shows the warning, disappears from the Fold list and the Fold report; Only me → Shared reappears; CSV export opens the share sheet with azayn-YYYY-MM-DD.csv (file contents not opened on a device; covered by csv unit tests).
Still needs the user: member removal (owner only, Fold), fold/unfold mid-entry, inner screen, the new form layout on the Fold.
Member removal device-verified 2026-12-04: owner removes Member on the Fold; the emulator (app open) drops to onboarding within a second; her shared expenses stay on the Fold labelled with her name. Found and fixed: the removed member saw a raw permission-denied error; now a "You were removed" message (commit 1a81de7). Re-invite and join: her private expense and the shared ones return to her. Not re-checked on the Fold after rejoin: that her private expense stays hidden there.
User confirmed on the Fold 2026-12-04: Member's private expense hidden after rejoin; fold/unfold mid-entry keeps the half-filled form and the inner screen works; CSV export opens in a spreadsheet.
Task 11 (icon) 2026-12-04: user chose navy (option A) over white; wallet + euro badge redrawn as SVG (assets/brand/icon-{foreground,background,monochrome}.svg), rendered to 1024 px PNGs with headless Chrome; full logo cropped with transparent corners (assets/brand/logo.png) on the sign-in page, replacing the text title. Verified: emulator app drawer shows the icon (circle) with the label truncated to 'Azayn Expen…'; installed on the Fold. Not verified: the Fold launcher, themed-icon mode on a device, the sign-in page on a device (needs a sign-out).
Sign-in logo: white corner wedges on the dark page (my crop radius was smaller than the tile's); re-cut at 19 % and checked on near-black. The first rebuild kept the old image (stale bundled asset); cleared generated/res/react and rebuilt; Fold now clean. Release-signed build (versionCode 2) installed on the Fold after uninstalling the debug build.
