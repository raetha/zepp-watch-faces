# Notes for Claude sessions

Zepp OS watch faces for the Amazfit Balance 3 (480×480 round). Sextant is the first face; Twisted Sextant is Sextant's code and generator with overrides (`faces/twisted-sextant/design/variant.json`), so changes to Sextant apply to both. The canonical guide is `docs/development.md`, so read it before changing anything. This file is the short version of what a new session needs.

## How we work

- Sessions push to this repo; if a session can't, ask the owner for push access (no zip packages).
- **Branches** (`docs/development.md` → "Branches and releases"): never push to `main`; it gets one squash-merged pull request per release, which the owner merges. Claude runs `dev`: small, settled changes go straight to it; experiments, mock-ups and larger changes go through a `try/<topic>` branch and pull request that Claude squash-merges once CI is green. `dev` must stay releasable; a change that needs the owner's decision waits on its `try/` branch. After every push to `dev`, check that its CI run went green (`gh api "repos/raetha/zepp-watch-faces/actions/runs?branch=dev&per_page=3"`) before moving on. A push that changes what people install publishes DEV test builds at https://raetha.github.io/zepp-watch-faces/dev/, and the owner tests them on the watch.
- Record each adopted change under `## [Unreleased]` in `faces/<face>/CHANGELOG.md`, written for people installing the face. `dev` holds each face's expected next version: with a face's first change after its release, set `version.name` (and `version.code` + 1) in its `app.json` to what that change calls for under semver, and raise it when a later change calls for more; say what and why in a line. Changes installers wouldn't notice (docs, CI, tooling) don't move it. Never date a changelog or open the release pull request (`dev` → `main`, which the owner squash-merges) unless asked. CI then resets `dev` to `main` (when nothing new landed on `dev` meanwhile). Before a release, a full review of the project is recorded in `docs/audits.md`.
- Markdown prose is one line per paragraph or list item.
- Licences: `lib/` and `tools/` are MIT. `faces/<face>/` is CC BY-NC-SA 4.0. Fonts are OFL. Face artwork is original, so never copy other faces.

## Validate on the real firmware, not just the harness

- `npm test` and `npm run previews` are the fast offline loop: a stubbed runtime plus approximate renders. Use them for prototyping.
- Use the emulator for validation and screenshots. It runs the real Zepp OS firmware (Balance 2 image) in QEMU, headless.
- First-time setup in a fresh container (about 5 minutes, about 240 MB download):

  ```bash
  apt-get install -y libvte-2.91-0 libaio1t64 libsdl2-2.0-0 xvfb xdotool
  pip install --break-system-packages -r tools/requirements.txt   # includes zepp-devkit
  npm install && npm install -g @zeppos/zeus-cli@1.10.3
  zepp-devkit emu setup
  zepp-devkit emu start && zepp-devkit emu enable-aod && zepp-devkit emu save-base
  ```

- Network allowlist needed: `*.zepp.com` and `*.huami.com`. That covers Zeus builds, `upload-cdn.zepp.com` (emulator and firmware) and `upload-cdn.huami.com` (device list). Node's `fetch` ignores the proxy, so the tools download with `curl`.
- Loop: `zepp-devkit emu start`, then `install <face>`, then `set k=v …`, then `shot out.png`. Look at the PNG.
- `npm run screenshots -- <face>` retakes the README screenshots (about 7 minutes) from `faces/<face>/emu-shots.json`.
- The emulated watch has quirks (buttons, scrolling, screen timeout, settings applying at the minute tick). They're documented in `docs/development.md` → "Testing on the emulator", so read that before scripting new interactions.

## Hard-won facts (details in docs/development.md)

- A `.zab` holds one `.zpk` per screen and chip. `zepp-devkit extract-zpk` picks by device ID (Balance 3 = 11141376), not the first one.
- The emulator can't decode `zeus build`'s compressed images. `zepp-devkit emu install` swaps the PNGs back in.
- Faces are on API level 4.2 (`@zos/*` modules) and stay there (January 1, 2027): nothing newer levels add would show on a face, and asking for 5.0 would drop the round Active 2. Both faces run unchanged on 5.0 (Zepp's second emulator; zepp-devkit's `docs/backlog.md`). Raise it with the first feature that needs it.
- Face code can't read floors, the current weather, UV, humidity or air quality at any API level. They're bound widgets (`TEXT_FONT` / `IMG_LEVEL` with a data type).
- The emulator only feeds test values to steps, calories, heart rate and battery reads; the other sensors read 0 there. `DEMO_VALUES` (a generator override) fakes readings for mock-ups.
- Both designs are locked: there are no switches for alternative designs. Try ideas with `SEXTANT_OVERRIDES` mock-ups; the dropped alternatives are listed in `faces/sextant/docs/design.md` (their code isn't kept).
- Packages cover every round watch on API 4.2+: 480×480 and 466×466. The Active 2 image checks the 466 build (`docs/development.md` → "Other screen sizes"). The emulator's always-on screen gets no weather data.
- Editor type numbers come from `METRIC_TYPE` in `lib/js/metrics.js` and must never change; append new metrics.
- Text boxes must sit on whole pixels. Arc `radius` is the centre of the stroke.
- Arc angles are truncated to whole degrees, and arcs under 1° don't draw. Ticks use `geometry.tick_arc()`.
- Edit mode shows only `ONLY_EDIT` widgets and the edit groups, in creation order.
- Test builds only appear under the Zepp app's Developer Mode when installed from a real `zeus preview` upload (`zepp-devkit preview`, run by CI with the `ZEPP_*` secrets) under a Console-registered DEV app ID (`DEV_APPIDS` in `tools/make_dev_variant.py`). Our own `.zpk` QR codes install but never get listed; they're only the test page's fallback. Previews expire after 7 days; a scheduled run every 3 days re-uploads them even when nothing changed, because there must always be one that installs (the owner's rule) and fails when the upload does (expired login). Never print the Zepp app's log publicly or run `zeus bridge` in CI, and never handle the Zepp token in a chat or sandbox.
- Scheduled runs use `main`'s workflow and requirements on `dev`'s faces and `tools/make_dev_variant.py`: a change to that script has to work with both until it's released.
- A `HeartRate` sensor has `onLastChange`, not `onChange`; Pai, Sleep, Workout, BodyTemperature and Weather have no change event at all, so they refresh with the minute tick. The harness's stubs follow `@zeppos/device-types` and, where the two differ, the firmware: `BodyTemperature.getCurrent()` returns `{value, time}`, not the documented `{current, timeinterval}`, and on a watch the value is in hundredths of a °C (3350 is 33.5 °C). Log what a sensor returns on the emulator before relying on a field name.
- `BloodOxygen.getCurrent()` holds only the last measurement taken by hand; the automatic ones are in `getLastFewHour()`.
- The sun can set after midnight (far north, summer), so never compare "after sunset or before sunrise" without checking which comes first (`isDay()` in `lib/js/sun.js`).
- Shared Zepp tooling (DEV variants, previews, releases, packages, QR codes, the emulator) lives in raetha/zepp-devkit, pinned once in `tools/requirements.txt`: change it there, not here. This repo keeps its own settings and texts (`zepp-devkit.json`, `tools/make_dev_variant.py`, `tools/release_notes.py`, `tools/stores.py`, the pages).
