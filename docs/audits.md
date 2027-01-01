# Audits

Reviews of the watch faces: their code, artwork, tooling, docs and CI. Repeat when the owner asks for a full review, and before every release; record each one below, newest first. raetha/zepp-devkit does the building, previews, releases and emulator, so a full review covers it too, in its own `docs/audits.md`.

## Checklist for a full review

The general steps are the owner's `repo-review` skill; this says what each means here.

1. **Open pull requests and outdated parts.** Dependabot's, together in one pull request into `dev`. Beyond what it manages: Zeus in `build.yml`, the zepp-devkit pin, Node and Python in the workflow. For whatever makes the artwork (`tools/requirements.txt`), run `npm run assets` and `python3 tools/check_assets.py`: the pictures should stay the same. For Zeus, compare the `.zab` before and after, then check the faces on the firmware.
2. **Security.** `npm audit` and `pip-audit` (nothing from either ships), CodeQL (JavaScript, Python, Actions), Dependabot's alerts, the Zepp login's path through `build.yml`, the permissions in each `app.json` (one per health sensor a complication reads, no more).
3. **Correctness.** `npm test`, and both faces on the firmware: `npm run screenshots -- <face>`, compared with the committed ones, and the firmware log read for the face's errors. Read every CI run on `dev` since the last review, the scheduled ones too.
4. **Tests and tooling match the code.** The harness's sensors have what `@zeppos/device-types` declares, no more, with the field names the firmware really returns (log them on the emulator); scenarios hold values a watch can produce; `make_dev_variant.py` still works with `main`'s workflow.
5. **Performance: the battery comes first.** Measure and record:
   - **Always-on screen:** the share that's lit (`tools/emu/audit.py` on each `day_aod.png`; the limit is 10%), and what its copy listens to (`tools/test/face.test.mjs`: only the clock).
   - **Redraws:** a refresh with nothing new changes no widget (the same tests).
   - **Sizes:** `layout.generated.js`, the asset count, the `.zpk` and `.zab` CI builds.
6. **Quality bar.** Zepp's store rules, listed in `docs/store.md`, re-read at the source.
7. **Upstream.** The table in `docs/development.md`: Zeus, the typings, the device list, the emulator images (a Balance 3 image means moving past API level 4.2).
8. **Translations.** Every editor title and the store listing in English, Simplified and Traditional Chinese, worded as Zepp words them. The same for the face's own words (weekdays, months, weather, `DATE_WORDS` and `WEATHER_ZH` in `faces/sextant/design/config.py`).
9. **Documentation.** READMEs, `docs/`, listings, `CLAUDE.md`, comments; `[Unreleased]` read as release notes, for each face.
10. **Leftovers.** Layout fields no code reads (the generator drops them), dead overrides, old DEV app IDs.
11. **Refactoring.** Whether `sextant.js` and `assets.py` still fit two faces, and what a third would share.
12. **As people see it.** The comments on both faces' amazfitwatchfaces.com pages since the last review. Every theme and complication at its longest value, 480 and 466 wide, the editor, 12-hour time. **Accessibility:** contrast of every text colour in every theme, nothing told by color alone (the mono theme, icon shapes), and axe-core plus the keyboard on the install and test pages, narrow and wide.
13. **The current `repo-workflow`,** and the settings the API shows.
14. **Ready for a release?** Versions, changelogs, the owner's word on the test build.
15. **Record it.**

**When the session can't reach Zepp's servers** (`*.zepp.com`, `*.huami.com`), run the firmware checks on GitHub Actions: a workflow on a `try/` branch that installs what `docs/development.md` lists, runs `zepp-devkit emu setup` and the screenshots, and prints the pictures in the log as base64. The two faces take about 10 minutes side by side.

## 2027-01-01: full review, before 1.2.0

Every step, for both faces. raetha/zepp-devkit had its own full review the same day, before the 0.4.0 pinned here (its `docs/audits.md`).

1. **Pull requests, outdated parts: fine.** No Dependabot pull requests open. Zeus (1.10.3), the actions and every pinned package are the newest there are. The artwork regenerates to the committed files. Still held: Node 22 → 24 (supported until April 2027).
2. **Security: fine.** `npm audit`: nothing. `pip-audit` and Dependabot's one alert: Pillow's CVE-2026-137940, a crash in `ImageMath`, still with no fixed version. Nothing here uses `ImageMath`, and Pillow only draws the artwork, so it isn't in what people install. CodeQL 2.27.7 (security and quality suites): nothing. Code scanning and secret scanning alerts can't be read from a session.
3. **Correctness: fine.** All tests pass. On the firmware: every README picture of both faces, retaken on the Balance 2 image on GitHub Actions, is the same as the committed one but for one clock digit. Both faces also ran on the round Active 2 (466×466, API level 4.2) and on Zepp's Docker emulator (480×480, API level 5.0), with their editors. No firmware log has an error from a face. `dev`'s CI since 1.1.1 was all green.
4. **Tests and tooling: fine.** The harness knows the two lactate data types and the API level they came with, and the watch's language.
5. **Performance: fine.** Nothing new runs while the face is on: the Chinese words are pictures and font characters, and the watch fills in the lactate values itself. The packages grew with the Chinese pictures; the store's limit is 10 MB.

   | | Sextant | Twisted Sextant |
   | --- | --- | --- |
   | Always-on screen lit (limit 10%) | 4.9% | 5.2% |
   | `layout.generated.js` (1.1.1) | 35.7 KB (32.4) | 37.1 KB (33.7) |
   | Assets (1.1.1) | 778 files, 1.92 MB (606, 1.43) | 872 files, 1.99 MB (700, 1.50) |
   | `.zpk` for the Balance 3 (1.1.1) | 1.22 MB (0.93) | 1.31 MB (1.02) |
   | `.zab` (1.1.1) | 5.32 MB (4.12) | 5.60 MB (4.35) |

6. **Quality bar: fine.** Zepp's page on submitting a face, re-read at its source, asks for nothing new.
7. **Upstream: fine.** There's still no Balance 3 emulator image, and Zepp's own skills have no commit since 4c9b522. The device list has the T-Rex 3 on API level 5.0.
8. **Translations: fine.** The weather words match Zepp's English and Simplified Chinese tables for all 29 conditions, but for the shortened ones listed in `design/config.py`. Zepp has no Traditional table: no native reader has checked those words.
9. **Documentation: fixed.** `docs/store.md` left the T-Rex 3 out of the watches that can install the faces.
10. **Leftovers:** none found.
11. **Refactoring:** nothing worth doing now; the same answer as before 1.1.1.
12. **As people see it: fine.** No new comments on amazfitwatchfaces.com; the three reports there are answered. The longest weather words (VERY HEAVY RAINSTORM) fit on the Active 2, and every theme, the longest values and 12-hour time look right in the offline renders. The two new icons' colours are at least 9:1 on black. The install and test pages: axe-core finds nothing at 320 and 1280 pixels, and the keyboard reaches every link. Not checked: a screen reader, and real lactate threshold values, which no emulator has.
13. **`repo-workflow`: fixed.** `sync-dev` resets `dev` with a lease, so work pushed at that moment can't be lost; a test holds it to that. The `main` ruleset still allows merge and rebase too (the repository itself allows only squash).
14. **Release: ready as 1.2.0** for both faces, a minor version for the new metrics and languages. The test build with everything in it is 1.2.0-dev.2; the owner's word on it is still to come.
15. **Recorded** here and in the changelogs.

## 2026-12-31, later: comments on amazfitwatchfaces.com, before 1.1.1

Two people reported three problems on Sextant's page in October; Twisted Sextant's page has no comments. All three were real, in both faces since 1.0.0, and the review below had missed them.

- **Body temperature never showed (fixed).** The firmware returns `{value, time}`; Zepp's reference says `{current, timeinterval}` and the typings `{current, time}`. The harness had copied the typings, so its tests passed. Where nothing was measured lately, the face now shows the day's newest five-minute average.
- **Blood oxygen always 96% (fixed).** `getCurrent()` holds the last measurement taken by hand. The automatic ones are in `getLastFewHour()`, so the face shows whichever is newer.
- **The blood oxygen shortcut did nothing (fixed).** It had no app; Zepp has had `SYSTEM_APP_SPO2` since API level 3.0. A test now asks for an app for every complication.
- **Every other sensor checked the same way.** What each returns was logged on the firmware, and the field names match. Two couldn't be compared, because the emulator returns nothing for them: `Workout.getStatus()` gives `{}` there, and the barometer no value. Training load and recovery showed 0 for that; they show "--" now.
- **Body temperature a hundred times too high in the first test build (fixed the same evening).** A watch reports hundredths of a °C (3350 for 33.5 °C), which neither the reference nor the emulator showed; trying the test build on a real watch did.
- **Confirmed on the owner's watch, with 1.1.1-dev.3:** body temperature and blood oxygen match their apps, on both faces, and a tap opens each app.

The lesson is in step 4 of the checklist: hold the stand-ins to what the firmware returns, not only to the typings. The store pages' comments are worth reading at each review (step 12).

## 2026-12-31: full review, before 1.1.1

The first recorded review. Every step, for both faces, with raetha/zepp-devkit alongside (its own `docs/audits.md`).

1. **Pull requests, outdated parts: fixed.** Dependabot's six (#23, #25, #27, #29, #30, #31) taken together in #32, at the newest versions: fonttools 4.69.1, numpy 2.6.0, qrcode 8.3.1, ws 8.23.4, setup-node 7.2.0, upload-pages-artifact 5.0.1; the artwork is pixel for pixel the same. Zeus 1.9.3 → 1.10.3: since 2026-11-05, 1.9.3 pulls in a newer builder that leaves the intermediate product out of the `.zab` (1.90 MB instead of 4.07 MB), and 1.10.3 has it again. Held: Node 22 → 24, a major version that gives the same packages; Node 22 is supported until April 2027.
2. **Security: fine.** The advisories were in `ws` (tooling), gone with the update. `pip-audit`: only Pillow 13.0.0 (CVE-2026-137940, in `ImageMath`, which nothing here uses; no fixed version yet), also Dependabot's one alert. CodeQL 2.27.7 (security and quality suites): no security findings; its notes on unused and repeated names are fixed. Code scanning and secret scanning alerts can't be read from a session.
3. **Correctness: fixed.**
   - Night mode where the sun sets after midnight: red all day, and the wrong next sunrise or sunset.
   - Heart rate followed new measurements only when its slot came before resting heart rate's.
   - A distance just under 10 showed as "10.00".
   - The scheduled run's check for a failed preview read an output nothing writes, so an expired login went unnoticed. **It starts working with the next release,** since schedules run `main`'s workflow.
   - Each has a test that fails on the old code. Both faces ran on the firmware with Zeus 1.10.3 (on GitHub Actions): every README picture is the same as before but for the clock's last digit and the larger editor label, and the firmware log has no error from a face. The emulator showed the new heart rate with the old code too, so that fix rests on the sensor's own definition and its test.
   - `dev`'s CI since 1.1.0: one red run, 2026-11-22 (#74), GitHub Pages failing on GitHub's side; the next scheduled run was green. `CLAUDE.md` says to check CI after every push.
4. **Tests and tooling: fixed.** The harness's sensors had methods the real ones don't, which hid the heart rate problem; they follow `@zeppos/device-types` now. New tests of what a face listens to and redraws, the helpers and the workflow; CI checks that the generated files are current. The emulator needs one more library (`libsdl2-2.0-0`). The edit-mode pictures are retaken.
5. **Performance: fixed.** A refresh with nothing new changed 9 widgets, now none. The always-on copy listened to the health sensors and could stop the compass; now it follows only the clock. Measured:

   | | Sextant | Twisted Sextant |
   | --- | --- | --- |
   | Always-on screen lit (limit 10%) | 5.2% | 5.2% |
   | `layout.generated.js` (before) | 32.4 KB (35.9) | 33.7 KB (37.3) |
   | Assets | 606 files, 1.43 MB | 700 files, 1.50 MB |
   | `.zpk` for the Balance 3 (1.1.0) | 0.92 MB (0.92) | 1.01 MB (1.01) |
   | `.zab` (1.1.0) | 4.07 MB (4.07) | 4.34 MB (4.34) |

6. **Quality bar: fixed.** The store's 22px minimum: two editor labels were 20px. The rest of `docs/store.md` holds.
7. **Upstream: fine.** The Balance 3 is on API level 4.4; there's still no emulator image for it, so the faces stay on 4.2. The weather sensor's deprecation doesn't reach watch faces.
8. **Translations: fine.** All 27 editor titles, the theme and night options and the listings have the three languages. The weekday, month and weather words are English in every language: a choice for the owner.
9. **Documentation: fixed.** Contributing page added, the listings and changelog introductions unwrapped, diary comments removed, the guide brought up to date with CI.
10. **Leftovers: fixed.** Layout fields and code nothing read. The old test builds' app IDs (2131924, 2131925) only matter on a watch that still has them.
11. **Refactoring:** the harness became a module the tests share. `sextant.js` (about 650 lines) and `assets.py` (about 800) still do one job each; splitting them can wait for a third face.
12. **As people see it: fine.** Every theme, the editor and the always-on screen looked at on the firmware at 480; the 466 package was last checked in October, and nothing that places anything has changed since but the two editor labels. Contrast: every text colour at least 4.5:1, or 3:1 at the larger sizes, in all three themes. The install and test pages: axe-core finds nothing at 320 and 1280 pixels, no sideways scrolling, every link reachable and visibly focused with the keyboard. Not checked: a screen reader, and a real watch.
13. **`repo-workflow`: fixed.** The contributing page, this file, `sync-dev`'s ancestor check, test builds only when what people install changed and counted instead of numbered by workflow run (until the release, each scheduled run by `main`'s workflow starts the count again), the guide's missing rules. For the owner: the `main` ruleset allows merge and rebase too (the repository itself allows only squash), and the README has no "Test builds" section because the page is unlisted.
14. **Release: ready as 1.1.1** for both faces, a patch version since they're fixes. zepp-devkit 0.3.0 goes first, so the pin can be its tag. The test build, 1.1.1-dev.1, is on the test page with both Zepp previews uploaded; the owner hasn't tried it yet.
15. **Recorded** here and in the changelogs.
