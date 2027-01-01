# Developing watch faces in this repo

This is the canonical guide for the repository. Read it before changing anything. What holds for every Zepp OS project (the platform, testing, Zepp's store rules) is kept in the owner's `zepp-os` skill, which Claude sessions load; this guide has the parts this repository depends on.

## Layout

| Path | What it is |
| --- | --- |
| `faces/<face>/app.json`, `app.js` | Zepp OS manifest and app entry for one face (watch face, API level 4.2). |
| `faces/<face>/watchface/index.js` | The face's entry: passes its layout to the face code. Sextant's code (edit groups, widgets per theme, updates) is `faces/sextant/watchface/sextant.js`, shared with Twisted Sextant. |
| `faces/<face>/watchface/layout.generated.js` | **Generated.** Every coordinate, colour and size the face uses. |
| `faces/<face>/assets/common.r/` | **Generated.** PNGs plus the subset font for text widgets. `icon.png` and `cover.png` come from `npm run screenshots` (the emulator's `day.png`). |
| `faces/<face>/design/` | The face's generator: `config.py` (design constants), `geometry.py`, `assets.py`, `generate.py`. |
| `faces/<face>/scenarios/` | Harness scenarios (sensor values, editor picks, expected theme). |
| `faces/<face>/CHANGELOG.md` | The face's version history; its sections become the GitHub release notes. |
| `faces/<face>/screenshots/` | README screenshots, taken on the real firmware by `npm run screenshots` from `emu-shots.json`. |
| `faces/<face>/previews/` | Quick offline renders from `npm run previews` (not committed; for prototyping). |
| `faces/<face>/docs/` | The install QR code and design notes. |
| `lib/js/` | Shared runtime helpers: `format.js`, `sun.js` (sunrise, sunset, night detection), `metrics.js` (complication definitions). |
| `lib/py/zfkit/` | Shared generator helpers: `fonts.py` (instancing, subsetting, text-box maths), `icons.py` (original icon artwork). |
| `tools/emu/` | Face-specific emulator scripts: README screenshots (`screenshots.mjs`) and `audit.py`; the emulator itself is `zepp-devkit emu` (see "Testing on the emulator"). |
| `zepp-devkit.json` | The releasable faces, for `zepp-devkit release-plan`. |
| `tools/test/` | Tests of the shared helpers, the faces' behaviour over time and the workflow rules, run by `npm test` after the scenarios. |
| `tools/` | `generate.py` (all faces), `check_assets.py` (are the generated files current), `harness/` (offline runner), `preview.py`, `make_covers.py`, `make_qr.py`, `build_site.py`, `stores.py` (each face's store links, used by the install page and release notes), `new_face.py`, `release_notes.py`, and the test-build helpers `make_dev_variant.py` (the DEV app IDs) and `dev_site.py`. The shared parts (DEV variants, previews, release plans, packages, QR codes, the emulator) come from zepp-devkit (below). |
| `fonts/` | The OFL variable font Roboto Condensed, the Chinese characters the faces use from Noto Sans SC and TC, and their licences. |

**Shared Zepp tooling** (DEV variants, Zepp previews, releases from changelogs, packages, QR codes, the emulator) comes from [raetha/zepp-devkit](https://github.com/raetha/zepp-devkit), shared with Kestrel and pinned once, in `tools/requirements.txt`, so CI and sessions run the same commit (`pip install -r tools/requirements.txt` gives the `zepp-devkit` command). Change shared behaviour there, not here; to try a devkit change, point the pin at its `dev` commit on a branch here, and once a devkit release is tagged, pin the tag. This repo keeps its own settings and texts: `zepp-devkit.json`, `tools/make_dev_variant.py` (the DEV app IDs), `tools/release_notes.py` and `tools/stores.py`, the pages.

Faces import shared JS with relative paths, for example `import { isNight } from '../../../lib/js/sun';`. Zeus bundles these when building the face.

**Variant faces.** Twisted Sextant (`faces/twisted-sextant/`) has no design or face code of its own. Its `design/generate.py` runs Sextant's generator with `SEXTANT_FACE_DIR` pointing at it and the overrides in its `design/variant.json`, and its `watchface/index.js` calls `sextantFace(LAYOUT)` from `faces/sextant/watchface/sextant.js`. Layout options the shared code reads: `edit_metrics` (the metrics editable slots offer) and `fixed_slots` (slots that aren't editable). Regenerate both faces after changing Sextant's design (`npm run assets`).

## One-time setup

```bash
pip install -r tools/requirements.txt     # pillow, cairosvg, fonttools, numpy, qrcode
npm install                               # esbuild for the harness, ws for the emulator
npm install -g @zeppos/zeus-cli@1.10.3     # only needed to build/preview on a watch (the version CI uses)
```

## Everyday loop

1. Change a face's design constants in `faces/<face>/design/config.py`, or its drawing code.
2. `npm run assets` (or `python3 faces/<face>/design/generate.py`) regenerates its assets and `layout.generated.js`. CI fails when they aren't what the generators make (`python3 tools/check_assets.py`, which compares pictures by their pixels: other library versions can save the same picture as different bytes).
3. `npm test` runs every scenario of every face through the real watch-face code against stubbed Zepp OS modules (`@zos/ui`, `@zos/sensor`, `@zos/settings`, `@zos/utils`, `@zos/app`, `@zos/router`). It fails on:
   - runtime errors,
   - missing assets,
   - the wrong theme for a scenario (a scenario's `expect_theme`, default `color`).
   - a normal-screen widget in the always-on copy of the face (scenarios with `"aod": true`, like `aod.json`).

   Then the tests in `tools/test/`: the shared helpers, what a face listens to, redraws and opens over time, and the workflow rules. The stubbed sensors have only the methods and events the real classes have (`@zeppos/device-types`), so code that listens for an event a sensor doesn't have shows up.
4. `npm run previews` renders quick approximations of every scenario (normal, always-on and edit mode) to `faces/<face>/previews/`. They're for trying ideas fast, without the emulator.
5. **Validate on the real firmware** (see "Testing on the emulator"): `npm run emu -- start`, then `npm run emu -- install <face>`, then `npm run emu -- shot out.png`.
6. `npm run screenshots -- <face>` retakes the README screenshots on the emulator and refreshes `icon.png` and `cover.png`. Do this before a release.
7. On your own watch: push to `dev` and scan the test build's QR code (see "Test builds").

Never hand-edit `layout.generated.js` or anything under `assets/common.r/`. They are overwritten on the next generate.

## Adding a new face

```bash
npm run new-face -- harbor --title "Harbor"
```

This copies Sextant's code, generator and scenarios (not its README, docs or screenshots) to `faces/harbor/`, with a fresh `appId`, version 0.1.0, a starter `CHANGELOG.md`, and a `DRAFT` marker so it isn't released yet. Then:

1. Rework `faces/harbor/design/` and `faces/harbor/watchface/index.js`.
2. Run `npm run assets && npm test && npm run previews`, then check it on the emulator. Copy and adapt `emu-shots.json` and run `npm run screenshots -- harbor`.
3. Run `npm run qr -- harbor` to create `faces/harbor/docs/install-qr.png`.
4. Add a `README.md` for the face (Sextant's is a good start), check the `LICENSE` it got, and add a row to the root README's table.
5. When it's ready, delete `DRAFT` and include the face in a release pull request (see "Branches and releases"), with its first changelog section dated.

If more than one face needs a piece of code, move it to `lib/js/` or `lib/py/zfkit/` instead of copying it.

## How Sextant is built (reference for new faces)

- **API level 4.2** (`app.json` → `runtime.apiVersion`). The face imports `@zos/ui`, `@zos/sensor`, `@zos/settings` and `@zos/utils`, and lists a permission for each health sensor it reads (`data:user.hd.step` and so on). 4.2 is the level of the Balance 2 emulator image; Zepp's device list has the Balance 3 on 5.0. The faces stay on 4.2, weighed on January 1, 2027: the only data levels 4.3 to 5.0 add for a face is the lactate threshold (4.4), which the faces offer where the watch has it (next point), Zeus builds the same code for a higher target, and `minVersion` 5.0 would drop the round Active 2 (4.2) and any watch whose firmware isn't updated yet. Raise it with the first feature that needs it. Zepp publishes no Balance 3 image, but its second emulator runs API level 5.0 on a generic 480×480 watch (zepp-devkit's `docs/backlog.md`): both faces run and look the same there, built for 4.2 or for 5.0, and so does Sextant's editor. What they show of steps and heart rate couldn't be checked there.
- **Metrics above the minimum level:** a bound metric whose data type the watch doesn't have (`hmUI.data_type.LTHR` is undefined below 4.4) is left out of the editor (`onThisWatch()` in `lib/js/metrics.js`), so the faces install from 4.2 with a shorter list. Lactate threshold heart rate and pace are the first two. A slot that isn't turned can offer any bound metric; turned corners never do. In the harness, a scenario's `"api": 4.2` removes the newer types.

- **Edit groups** are created once in `build()`: six complication slots (Twisted Sextant: five, with weather fixed at the top), a theme picker (Color / Mono) over the date, and a night-mode switch (Auto / Off) over the time. They use custom edit types (`100001+`), so any metric can go in any slot.
- **`render(theme)`** creates every visible widget for `color`, `mono` or `night`. Night runs from sunset to sunrise (forecast sun data, or 19:00–07:00 until that exists). On a theme change, the rendered widgets are deleted and recreated. Sensors, listeners and the `WIDGET_DELEGATE` are created once and never deleted.
- **Weather**: as a complication (default top-middle), the icon is an `IMG_LEVEL` bound to `WEATHER_CURRENT` and the temperature is a bound `TEXT_FONT`. The condition text under the time is another `IMG_LEVEL`, with one image per condition. The condition names are pre-rendered text images, in Zepp's words for each condition index (`WEATHER` in `faces/sextant/design/config.py`). Face code can't read the current condition, so this is the only way to show it.
- **Arc angles are whole degrees.** The firmware truncates `start_angle`, `end_angle` and the level-filled end to whole degrees, and arcs under 1° don't draw. `geometry.tick_arc()` gives each tick integer angles, extending away from the nearer centre-line point, so the bezel is symmetric both ways. The preview truncates the same way.
- **Gauges**: every tick is its own short `ARC_PROGRESS` (one per 2°, coloured dim or lit), so nothing depends on how the firmware layers arcs over images. An earlier overlay-mask approach failed on the Balance 3: arcs drew on top of the mask.
  - Sensor metrics with a goal (steps, calories, PAI, stand, fat burning) light the first round(progress × N) ticks in fill order.
  - System-bound metrics (floors, current weather, UV, humidity, air quality, lactate threshold) have no sensor. They show their value through `TEXT_FONT`, and the face can't read the number, so floors' ticks stay dim.
- **Metrics** are defined once in `lib/js/metrics.js`: `METRIC_IDS` is the editor order, and `METRIC_TYPE` gives each metric a fixed editor type number (100001 + n), so reordering or adding metrics never changes what a saved slot shows. Add new metrics at the end of `METRIC_TYPE`. Each metric also needs a colour and title in `design/config.py` (`METRICS`), an icon in `lib/py/zfkit/icons.py`, a sample in the edit previews, and a permission in `app.json` if its sensor needs one. Units drawn small after the value are listed in `UNIT_CHARS`. Moon phase is computed from the date (`lib/js/moon.js`). The compass only runs while a slot shows it and the face is on screen: it starts in `build()` and `resume_call` and stops in `pause_call` and `onDestroy()`. The always-on screen builds the face too; its copy (`getScene()` from `@zos/app` is `SCENE_AOD`) leaves the compass alone.
- **Tap to open an app:** each complication gets a transparent `IMG` over its edit box with `CLICK_DOWN` / `CLICK_UP` listeners that call `launchApp({ appId: SYSTEM_APP_..., native: true })` (`@zos/router`; the map is `METRIC_APP` in `lib/js/metrics.js`). Only a quick, still tap counts (`TAP_MAX_MS`, `TAP_MAX_MOVE`), so long presses and swipes behave as before. The tap areas must be created last in `render()`: any widget created after them, even an always-on one that isn't showing, takes the taps. The emulator delivers the taps and calls the launcher, but its image has no system apps installed (`amFindHashData ... failed`), so the apps themselves only open on a watch.
- **Why not `IMG_CLICK`,** Zepp's documented way for faces (a tap area with a data type, no `@zos/router`): checked on the Balance 2 image on January 1, 2027. It opens the same app for 26 of the 27 metrics, body temperature included through the undocumented `data_type.BODY_TEMP`, and ignores long presses and swipes by itself, but no type opens the compass. Moving would also gain nothing while the faces import the other `@zos` modules. The older globals (`hmUI`, `hmSensor`) exist only in a face declared for API level 1.0, whose sensors have no compass, barometer or training data.
- **Editor:** the firmware draws it. Tapping a selected box steps to the next option, and swiping up or down on it (or turning the crown) scrolls through them. A face can't replace it with a full-screen list.
- **Chinese words.** A watch set to Simplified or Traditional Chinese (`getLanguage()` is 0 or 1) gets the weekday, month, weather words and editor labels in that language; every other one gets English. The words are in `design/config.py` (`DATE_WORDS`, `WEATHER_ZH`, `EDIT_LABELS`), the weather ones from the Chinese edition of Zepp's own table. The layout is the same in every language, and only the size of the characters may differ (the owner's rule): 28px for the date (`DATE_ZH_PX`), 22px for the condition (`DESC_ZH_PX`, Zepp's minimum). The date's characters are added to the bundled Roboto Condensed at that size (`add_zh_glyphs()` in `lib/py/zfkit/fonts.py`), so the same text widgets draw them. The condition names are images like the English ones. `fonts/NotoSansSC-subset.ttf` and `NotoSansTC-subset.ttf` (weight 400, from the npm packages `@fontsource/noto-sans-sc` and `-tc` 6.0.2) hold only the characters used now: a new word may need them cut again with `fontTools.subset`, and the generator says which characters are missing.
- **Text** is `TEXT` / `TEXT_FONT` with the bundled Roboto Condensed. The time is `IMG_TIME` with pre-rendered fixed-width digits (Roboto Condensed, size solved from `TIME_SIDE_GAP`, currently 121px, brass gradient).
- **Always-on** widgets use `show_level: ONLY_AOD`: outline digits (2px, `AOD_STROKE`), date and battery. The time is centred in the band on both screens, so nothing jumps. The always-on screen builds its own copy of the face; that copy creates only the always-on widgets and follows only the clock (`isAod()` in `sextant.js`).
- **Refreshes** come from the minute tick and, at most once a second, from the sensors the slots show. A refresh sets only the widgets whose value changed (`show()`, and each slot's `shown`), since every change makes the watch redraw.

## Testing on the emulator

`zepp-devkit emu` (from [zepp-devkit](https://github.com/raetha/zepp-devkit), shared with Kestrel) runs a face on the real Zepp OS firmware, headless, using the QEMU emulator that ships with Zepp's simulator. The image is the Amazfit Balance 2 (480×480 round, Zepp OS 5, API level 4.2), the closest one Zepp publishes to the Balance 3. It's the same firmware a watch runs, so it shows what the offline harness can only approximate:
- real text placement and arc drawing,
- edit mode,
- data binding (weather, floors and so on),
- night mode from the forecast's sun times.

One-time setup (Linux x86_64, about 5 minutes). It downloads about 240 MB from Zepp's CDN into `tools/.emu/`, which isn't committed.

```bash
sudo apt-get install -y libvte-2.91-0 libaio1t64 libsdl2-2.0-0 xvfb xdotool   # QEMU's libraries, virtual display, touch input
npm install                                                     # ws (talks to the emulated watch)
npm install -g @zeppos/zeus-cli@1.10.3                            # builds the face
zepp-devkit emu setup                                     # emulator + Balance 2 firmware
zepp-devkit emu start                                     # boot a factory-fresh watch (about 40 s)
zepp-devkit emu enable-aod                                # turn the always-on screen on (scheduled 08:00-22:00)
zepp-devkit emu save-base                                 # keep this watch state as tools/.emu/base-flash.bin
```

Network access needed: `upload-cdn.zepp.com` and `upload-cdn.huami.com` (emulator, firmware, device list), plus whatever Zeus uses on `*.zepp.com` / `*.huami.com` while building. In a Claude session these must be allowed in the session's network settings.

Everyday commands (`npm run emu -- <command>` works too):

```bash
zepp-devkit emu reset                          # restore base-flash.bin (do this for a known state)
zepp-devkit emu start --time 2026-10-15T10:08:00   # boot with the clock at this time (UTC); 21:14 for night mode
zepp-devkit emu install sextant                # zeus build + install + make it the active face
zepp-devkit emu set walkstep=12486 goal_walkstep=15000 btcon=false weather=3 temp=18
zepp-devkit emu shot out.png                   # 480x480 screenshot
zepp-devkit emu tap 240 240 2.5                # long-press: face picker; then tap 240 438 for Edit
zepp-devkit emu tap 240 105                    # in Edit: tap a box to select it, tap again to cycle options
zepp-devkit emu key ret                        # leave Edit
zepp-devkit emu rest                           # screen off: the always-on view
zepp-devkit emu face                           # back to the watch face
zepp-devkit emu stop
```

**Spacing check:** `python3 tools/emu/audit.py faces/sextant shot.png` measures each complication's icon and value centring and gaps, plus the battery, the date, the status-icon row and the condition text, on an emulator screenshot.

**Mock-ups:** `SEXTANT_OVERRIDES='{"KEY": value}' python3 faces/sextant/design/generate.py` builds a variant from any `config.py` constants without editing the file. Install it on the emulator and screenshot it for side-by-side comparisons.

**Screenshots:** `npm run screenshots -- <face>` runs `tools/emu/screenshots.mjs`, which follows `faces/<face>/emu-shots.json`:
- each run resets the watch, boots at a set time, installs the face and applies the values;
- steps take shots, take always-on shots, open the editor and cycle options;
- the results land in `faces/<face>/screenshots/`.

Only shots the READMEs or the install site use are kept. A full Sextant set takes about 6 minutes. `--run N` redoes one run.

**How the emulated watch behaves** (Balance 2 v1.1.0 image), which the scripts rely on:
- **Buttons:**
  - `key ret` selects. It also leaves the watch-face editor.
  - `key home` (upper button) and `key backspace` (lower button) both toggle between the face and the app list.
  - In Settings, back is a swipe from the left edge: `swipe 5 240 300 240`.
  - `face` checks the screen before pressing anything.
  - The watch opens the app list a moment after an install; `install` waits for it and goes back to the face.
- **Waking from the always-on screen:** the weather shows "--" until its values next change.
- **Touch** goes through QEMU's GTK window on the virtual display `:99`. That's why it needs Xvfb and xdotool, and why `-display none` can't be used. Monitor-injected mouse events don't reach the firmware.
- **Scrolling:** a fast swipe flings a list. `swipe x1 y1 x2 y2 1200` drags slowly and scrolls exactly the distance moved.
- **Arcs are whole degrees.** Angles are truncated, and arcs under 1° don't draw. Measure positions around the true screen centre (pixel 239.5) when checking symmetry.
- **Unchanged values:** `set` with the same weather values as before doesn't refresh the weather, and the DND state can stick. Change a value to force an update.
- **Screen timeout:** after an always-on shot, a tap wakes the screen only briefly, so always-on shots go last in a run. `zepp-devkit emu key ret` (the button) wakes it reliably.
- **Editor:** tapping a box selects it, and tapping the selected box again moves to its next option. The first box is selected when the editor opens.
- **Settings take effect at the next minute tick.** The 12/24-hour switch is one, so wait about 62 s before shooting.
- **The clock** starts at `--time` (UTC) and keeps running.

**Emulator limits:**
- `zeus build` converts images to the watch's own compressed format, which the emulator can't decode. `zepp-devkit emu install` swaps the original PNGs back in, for the emulator only.
- Test values (`set`) reach steps, calories, heart rate and battery through `@zos/sensor`, and every bound widget. Distance, PAI, stand, fat burning and stress read 0 through `@zos/sensor` even when set (their bound widgets do show the values), and so do training, barometer and body temperature. Sleep and blood oxygen read the emulator's own data (`getLastFewHour()`; `getCurrent()` is 0), and the compass a made-up heading that changes. Check all of these on a real watch. For mock-ups, `DEMO_VALUES` in `design/config.py` (an override) shows given values instead of readings.
- The weather location is fixed (Beijing data: sunset 17:55). Weather values only update when they change.
- The always-on screen gets no weather data: bound weather widgets there show nothing (or "--"), even while the normal screen shows the weather. Other bindings (battery) and `IMG_LEVEL` work there.

**Sensors that differ from what you'd expect** (the harness's stubs behave the same way):
- `HeartRate` has `onLastChange`, not `onChange`. Pai, Sleep, Workout, BodyTemperature and Weather have no change event, so they refresh with the minute tick.
- `BodyTemperature.getCurrent()` returns `{value, time}`, not the documented `{current, timeinterval}`, and on a watch the value is in hundredths of a °C (3350 is 33.5 °C).
- `BloodOxygen.getCurrent()` holds only the last measurement taken by hand; the automatic ones are in `getLastFewHour()`.
- Log what a sensor returns on the emulator before relying on a field name.

The firmware log, including the face's `console.log` output, is in `tools/.emu/serial.log`. Watch state persists in `tools/.emu/flash.bin`.

**Other screen sizes:** a second watch model lives in its own folder. For the 466×466 round group, the Active 2 image (API 4.2):

```bash
export ZEPP_EMU_DIR=tools/.emu-active2 ZEPP_EMU_MODEL='Active 2' ZEPP_DEVICE_SOURCE=10092800
zepp-devkit emu setup && zepp-devkit emu start --time 2026-10-18T10:09:00
zepp-devkit emu install sextant && zepp-devkit emu shot a2.png
```

`ZEPP_DEVICE_SOURCE` picks the `.zab`'s package for that model (any device ID in its group works). On a fresh Active 2 watch the face shows straight after `install` with a `key backspace` or two, but `enable-aod`'s taps are laid out for the Balance 2, so the always-on screen there needs setting by hand. 466-wide screens pad each framebuffer row to 1400 bytes; `shot` corrects for that.

### The second emulator (API level 5.0)

Zepp's simulator also has an emulator that runs in Docker: one generic watch per screen size, with what API levels 4.4 and 5.0 add, ready in about 10 seconds. Use it for a quick look at a layout, the editor or a tap, and for anything above 4.2. It came with zepp-devkit 0.4.0; until `tools/requirements.txt` pins that, `pip install "zepp-devkit @ git+https://github.com/raetha/zepp-devkit@dev"`. It needs Docker, `xdotool` and `upload-cdn.zepp.com`, none of QEMU's libraries.

```bash
zepp-devkit emu setup --docker                        # once, about a minute
zepp-devkit emu start --docker --time 2026-10-15T10:08:00
zepp-devkit emu install sextant                       # then shot, tap, set ... as above
zepp-devkit emu stop                                  # back to the QEMU emulator
```

**It doesn't replace the QEMU emulator** (looked at on January 1, 2027, simulator 2.1.4). zepp-devkit's README compares the two; for the faces it comes down to this:
- **Steps, calories and heart rate read 0 and the battery 50, whatever `set` says,** because the faces read them through `@zos/sensor`. So the README screenshots, and anything about those values, stay with QEMU. Bound widgets do get their values, except the heart rate ("--"). That includes the weather.
- **It isn't a watch on 4.2.** Code that needs a newer level works there even when it wouldn't on an older watch, so check "does it still work on 4.2" on the QEMU Balance 2 and Active 2.
- **Pictures on a 466×466 watch:** `emu install` swaps in the PNGs, which are drawn for 480. Up to zepp-devkit 0.3.0 it didn't scale them, and the editor's boxes came out empty on both emulators, because the watch leaves out a picture too big for its box. From 0.4.0 it scales them to the size the build gives them, and both faces' editors are filled on the Active 2 image and here (seen January 1, 2027). The package people install was never affected. `--as-built` shows the build's own images instead, but the dark blue band then looks green.

### What the emulator confirmed (October 2026)

- **Packages:** a `.zab` holds one `.zpk` per screen and chip. The wrong one still installs, but looks slightly small and anchored top-left (the 454×454 build on a 480×480 watch is about 5% small). `zepp-devkit extract-zpk` picks the package by device ID, defaulting to the Balance 3 (11141376).
- **Arc angles:** truncated to whole degrees (see above).
- **Text:** the firmware matches the line-box model in `text_box_for_ink_centre()` to within half a pixel, as long as boxes sit on whole pixels; a fractional `y` lands about 1–2px low. `FIRMWARE_TEXT_DY` in `lib/py/zfkit/fonts.py` is the calibration term, and it's 0.
- **Arcs:** `radius` is the centre of the stroke (the ticks use `r_center`). The ticks match the offline renders exactly.
- **Weather:** face code can only read the forecast (per-day high, low and condition index, plus sun and moon times), at API level 1 and at 4.2. The 4.2 firmware names the call `getForecast()`, while the typings still say `getForecastWeather()`; `lib/js/sun.js` uses whichever exists. The current condition and temperature are only available to bound widgets, so the icon and the condition text are both `IMG_LEVEL` widgets bound to `WEATHER_CURRENT`.
- **API level 4.2:** the `@zos/*` modules are on the firmware with the same widget set and data types as API level 1 (`IMG_TIME`, `IMG_STATUS`, `IMG_LEVEL`, `TEXT_FONT`, `WATCHFACE_EDIT_GROUP`, `WIDGET_DELEGATE`). A sensor read without its permission in `app.json` throws "permission denied". `IMG` takes `angle` with `center_x` / `center_y` and the firmware rotates the image.
- **Edit mode** hides every normal widget and draws only `ONLY_EDIT` widgets and the edit groups, in creation order. So an edit-mode backdrop has to be created before the edit groups.
- **Custom edit types**, 12-hour mode, status icons, battery bands and automatic night mode all work as designed.
- **Always-on screen**, with the setting on and following the watch face, shows the outline time, date and battery.
- **466×466** (Active 2 image): both faces' scaled package lays out the same as at 480, with every text, icon and gauge in place (normal screen, colour and night themes).

Still to check on a real watch: **distance units** (`getDistanceUnit()`), °F for the forecast (assumed to come in °C), and the readings of distance, PAI, stand, fat burning, stress, sleep, training, barometer and compass, which the emulator can't feed (see the emulator limits). If those read 0 on a watch, those metrics can go back to bound widgets in `lib/js/metrics.js`.

## Phone-side settings (not built)

A watch face can't receive anything from the phone. The Zepp app's Settings App reaches the watch only through a Side Service, and watch faces don't support one. The workaround, if a suite of faces ever justifies it:
- **Companion mini app:** a separate app with the Settings App and Side Service. It writes the choices to a file in its own storage on the watch.
- **The face:** reads that file with `@zos/fs` (`openSync` with the companion's `appId`). Example: [zeppos-autogui wf-app-comms](https://github.com/silver-zepp/zeppos-autogui/tree/master/other-autogui-examples/zeppos-3.0-wf-app-comms).
- **Drawbacks:** it's two installs, and the face can't update its own editor's selections, so the two would need a rule like "the most recent change wins".

## Sextant's design is locked

Sextant and Twisted Sextant were locked on 2026-10-18: the generator has no switches for alternative designs any more. `faces/sextant/docs/design.md` → "Tried and dropped" lists what was tried; their code isn't kept. `SEXTANT_OVERRIDES` still layers config overrides for mock-ups (and is how Twisted Sextant is built), and `DEMO_VALUES` fakes sensor readings for emulator renders.

## Store submission

See `docs/store.md`: what's in place for the Zepp store, what needs the developer account, and each face's listing text (`faces/<face>/docs/store/`).

## Branches and releases

`main` holds releases only: each commit on it is one release, squash-merged from a pull request, so its history reads release by release. Day-to-day work, including experiments that never make it, happens on other branches.

| Branch | What goes there | What a push does |
| --- | --- | --- |
| `main` | One squash-merged commit per release. Never pushed to directly. | Releases every face whose version has no tag yet, and rebuilds the install site. |
| `dev` | Work that's been adopted, ready for the next release. The changelogs' `## [Unreleased]` sections are kept up to date here. | Publishes DEV test builds on the [test-build page](https://raetha.github.io/zepp-watch-faces/dev/), when something people install changed. |
| `try/<topic>` | Experiments and mock-ups that may be dropped (for example `try/centred-time`). Branched from `dev`. | Nothing: open a pull request into `dev` to run CI's checks. |

Day to day:

1. Claude runs `dev`: small, settled changes go straight onto it, and `dev` must stay releasable.
2. Anything exploratory or larger starts on `try/<topic>` with a pull request into `dev`, so CI runs first. If it's adopted, Claude squash-merges it into `dev` once CI is green; a change that needs the owner's decision waits on its branch until they've seen it. If it's dropped, delete the branch and note the idea in the face's `docs/design.md` → "Tried and dropped".
3. Each adopted change adds a line under `## [Unreleased]` in each affected face's `CHANGELOG.md`, written for someone installing the face. Mock-ups and reverted tries get no changelog line.
4. **`dev` holds each face's expected next version.** With a face's first change after its release, set `version.name` in its `app.json` to what that change calls for (see the version rules below) and increase `version.code` by one; raise it if a later change calls for more. Changes nobody installing the face would notice (docs, CI, tooling) don't move it.
5. After every push to `dev`, check that its CI run went green (`gh api "repos/raetha/zepp-watch-faces/actions/runs?branch=dev&per_page=3"`): a red `dev` isn't releasable, and its test build may not be on the page. If only `deploy-pages` failed on GitHub's side, re-run it.
6. Test on the watch from the test-build page.

Releasing (only when the owner asks):

1. A full review of the project since the last release is recorded in `docs/audits.md`; if there isn't one, do it first.
2. On `dev`, for each face being released: rename `## [Unreleased]` to `## [X.Y.Z] - YYYY-MM-DD` (with a fresh empty `## [Unreleased]` above it) and check `version.name` in `app.json` is already `X.Y.Z`. Faces without changes keep their version and aren't released.
3. Open a pull request from `dev` into `main`, titled with what it releases ("Sextant 1.1.0, Twisted Sextant 1.0.1"). The description is the new changelog sections. CI runs on it.
4. The owner squash-merges it, keeping the title as the commit message and the changelog sections as its body.
5. CI on `main` creates each release, then resets `dev` to `main` (the `sync-dev` job). A squash merge doesn't carry `dev`'s commits over, so this keeps `dev` from showing them as unmerged. It only does this when everything on `dev` was released (the same files as `main`, or part of the pull request just merged); if work landed on `dev` after the pull request was opened, reset it by hand once that work is in a release (`git checkout dev && git reset --hard origin/main && git push --force-with-lease`).

Versions follow [Semantic Versioning](https://semver.org/): a new complication, option or look is a minor version (1.1.0), a fix with nothing new is a patch (1.0.1), and a change that drops or renames something people have set up (a removed complication, a slot that moves) is a major version (2.0.0).

Repository settings (owner, one time):

- **Settings → Rules → Rulesets**: one for `main` (no deletion, no force pushes, a pull request before merging, squash only). **Require status checks:** `CI passed` (the gate job in `build.yml`). **Require code scanning results:** CodeQL.
- **Settings → General → Pull Requests**: allow only squash merging, and **Automatically delete head branches** (merged `try/…` and Dependabot branches go).
- **Settings → Branches → classic branch protection rule for `dev`**: nothing required, deletions not allowed (so auto-delete never removes it after a release pull request), and **force pushes allowed** (the `sync-dev` job resets `dev` to `main` with one). A classic rule, not a ruleset: a ruleset's "Restrict deletions" has been reported not to stop auto-delete when an admin can bypass it.
- **Settings → Pages → Source: GitHub Actions**.

### What CI does

Each face is versioned and released on its own. The version is `version.name` in `faces/<face>/app.json`, and the release notes come from `faces/<face>/CHANGELOG.md` ([Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format). `.github/workflows/build.yml`:

- **On every push and pull request:** runs `zepp-devkit release-plan` (the faces are listed in `zepp-devkit.json`), which fails if a changelog section is missing: on `dev` an `[Unreleased]` section is enough for the expected next version, while `main` and pull requests into it need a dated `## [X.Y.Z] - YYYY-MM-DD`. Then it checks that the generated files are current, runs the harness and tests, lists `npm audit`'s advisories (report only: nothing from npm ships) and builds every face with Zeus.
- **On `main`, for each face whose `<face>-X.Y.Z` tag doesn't exist yet** (nor the older `<face>-vX.Y.Z` form, which releases up to 1.1.0 have): creates the tag and a GitHub release titled e.g. "Sextant 1.1.0". The release notes are that version's changelog section plus install instructions, and `<face>-X.Y.Z.zpk` and `.zab` are attached. Anyone watching the repo for releases gets notified.
- **On every push to `main`, and pushes to `dev` that change what people install** (a face's code or assets, `lib/js/`, the pages' scripts): builds a DEV test build of every face from the tip of `dev` and redeploys the Pages site. A push of only docs, tests or CI publishes nothing, since people would install the same thing again. A scheduled run every 3 days publishes one even when nothing changed, to keep the test builds' preview codes from expiring (see "Preview uploads from CI"). The public part of the site always comes from the latest release of every face, so the main QR codes install released versions, never unreleased work.

A manual run (**Actions → Build and publish → Run workflow**) on `main` or `dev` always publishes a test build and rebuilds the site.

### Test builds (before releasing)

Pushes to `dev` that change what people install, and every push to `main`, publish a test build of each face, from the tip of `dev`, on an unlisted page: **https://raetha.github.io/zepp-watch-faces/dev/**. It isn't linked from the main site, is marked `noindex`, and is blocked in `robots.txt`. Each run's summary also links to it. The READMEs don't mention test builds or link the page, by the owner's decision (January 1, 2027): they send people to the stores and the release QR codes, and a test build's code expires after 7 days. `repo-workflow` asks for a "Test builds" section in the README, so a review shouldn't raise that here.

- `tools/make_dev_variant.py` copies the face to `faces/<face>-dev/` (ignored by git). It gets the name "<Name> DEV", the version `<X.Y.Z>-dev.<n>`, and its own `appId`: the face's "<Name> DEV" app registered in the Zepp Console (the `DEV_APPIDS` table). A face with no entry there falls back to its release ID + 1,000,000 (see "App IDs").
- X.Y.Z is the expected next version (the next patch while `dev` still holds a released one), and n counts that version's test builds (`zepp-devkit dev-version`). The page's `dev/builds.json` holds the last build's commit and versions; the next run reads them to number its own and to tell whether anything changed. The version code is the workflow's run number, so it always rises.
- Because the app ID differs, a test build installs **next to** the released face instead of replacing it. Pick it in the watch's face list to try it, then switch back.
- **Install:** with the preview secrets set (see "Preview uploads from CI"), each face's card on the page shows a Zepp preview QR code. In the Zepp app: **Profile → your watch → Developer Mode → + → Scan**. The face then shows up in the Developer Mode list. Each test build makes a new code, and a code expires after 7 days, so reopen the page rather than bookmarking a code. GitHub Pages can cache files for up to 10 minutes.
- Without the secrets, or when a face's upload failed (a warning on the run, not a failed build), its card falls back to a QR code for our own package (`zpkd1://raetha.github.io/zepp-watch-faces/dev/<face>/<face>.zpk`). That installs the face, but the Zepp app never lists it under Developer Mode: only a real `zeus preview` upload does (tried in Kestrel: our own `.zpk` codes, a `.zab` and a copy of Zeus's upload request never showed up).
- The plan is to test on the watch, fix, push to `dev` and repeat. Only when it all looks right does a release pull request date the changelog.

Each face's QR code (`faces/<face>/docs/install-qr.png`) encodes `zpkd1://raetha.github.io/zepp-watch-faces/<face>/<face>.zpk`, so it never needs regenerating. If the repo moves, run `npm run qr -- <face> <new zpkd1 url>`.

### Preview uploads from CI

For each face, CI's DEV step runs `zepp-devkit preview faces/<face>-dev ... --watches "$TEST_WATCHES" --github`: the real `zeus preview -s -t "<TEST_WATCHES>"`, from [zepp-devkit](https://github.com/raetha/zepp-devkit), whose README explains what it does and why. `TEST_WATCHES` in `build.yml` is "Amazfit Balance 3,Amazfit Balance 3 Ti" (the 3 Ti is a separate model in Zeus). The upload needs an app ID that belongs to the account, hence the registered DEV apps. Without the three repository secrets (**Settings → Secrets and variables → Actions**: `ZEPP_APPTOKEN`, `ZEPP_USERID`, `ZEPP_CNAME`), or when an upload fails, it's a warning on a push's run and the page falls back to our own codes; a scheduled run fails (`zepp-devkit preview-check`), so an expired login gets noticed. It runs only for pushes to `dev` and `main` and on the schedule, never for pull requests. Kestrel (`raetha/zepp-kestrel`) uses the same account, so the same values work in both repositories; update both when the login expires.

How to get the three secrets, from any browser: zepp-devkit's README, ["The Zepp login"](https://github.com/raetha/zepp-devkit#the-zepp-login). When the token expires, the run says so ("Zepp refused the login"): get them again the same way.

**Keeping previews valid:** there must always be a test build that installs, however quiet the repo is. Without one, someone on a test build has nothing to install again until the faces are in the Zepp store and a released version is there to go back to (the owner's rule, 2026-12-31). So the workflow also runs on a schedule, every 3 days (`17 9 */3 * *`, UTC), and rebuilds and re-uploads the test builds from the tip of `dev`, whether or not anything changed. Codes last 7 days, so one refresh can fail without the page running out. Skipping a build because nothing changed is only for pushes to `dev` (`tools/test/repo.test.mjs` checks this). A scheduled run fails (`preview-check` job, after the site is redeployed with whatever it has) when a preview didn't upload or the secrets are missing, so GitHub emails the owner. That's the early warning that the login has expired. Pushes still treat a failed upload as a warning. GitHub runs scheduled workflows from `main`'s copy of `build.yml` and `tools/requirements.txt`, on `dev`'s faces, so a change to the workflow takes effect with the next release (and `tools/make_dev_variant.py` on `dev` has to work with `main`'s workflow). It also pauses them after 60 days without activity in the repo, so each scheduled run enables the workflow again (`keep-schedule`), which starts the 60 days over; if it's ever paused, re-enable it under **Actions**.

Security: treat the token like a password, and never paste it into a chat or a sandbox. Never print the Zepp app's log anywhere public (it holds every app's stored settings), and never run `zeus bridge` in CI: once connected, it streams that log. How CI handles the login is in the same README section.

**Draft faces:** a face containing a `DRAFT` file is built and tested but never released. `npm run new-face` creates one; delete the file when the face is ready for its first release.

### App IDs

Each face has its own `appId`. Sextant (1131924) and Twisted Sextant (1131925) use the IDs the Zepp Console assigned for their store listings, and QR installs use the same IDs. Test builds use a separate "<Name> DEV" app per face, registered in the Console and listed in `DEV_APPIDS` in `tools/make_dev_variant.py`: Sextant DEV (1134218) and Twisted Sextant DEV (1134219), since Nov 1, 2026. A new face gets one too; until then it uses its release ID + 1,000,000, which can't be uploaded as a preview. Older test builds used those offset IDs (2131924, 2131925): they're separate apps that no longer update, so delete them from the watch. `new_face.py` picks an unused random one outside the developer-preview range, so QR installs work without a Zepp developer account; replace it with the Console's ID before submitting a face to the store.

## Licensing (when adding code)

- **Reusable code** goes in `lib/` or `tools/`, which are MIT.
- **Face-specific artwork, layout and code** goes in `faces/<face>/`, which is CC BY-NC-SA 4.0.
- **Each face keeps its own `LICENSE`.** See the root `LICENSE`.

## Upstream

Reviewed at each full review (`docs/audits.md`); what was last looked at:

| Project | Last reviewed | Where to check |
| --- | --- | --- |
| Zeus CLI | 1.10.3 (pinned in `build.yml`) | `npm view @zeppos/zeus-cli time`; compare the `.zab` before and after, since Zeus installs the newest builder its version allows |
| Zepp OS typings | `@zeppos/device-types` 4.0.0 | `npm view @zeppos/device-types version` |
| Zepp's device list | December 31, 2026: the Balance 3 is on API level 5.0, the round Active 2 on 4.2 | [device list](https://docs.zepp.com/docs/reference/related-resources/device-list/) |
| Zepp's own skills | commit 4c9b522 (December 31, 2026): none installed, the useful parts are in the owner's `zepp-os` skill, which says how to compare again | [zepp-health/zeppos-skills](https://github.com/zepp-health/zeppos-skills) |
| Emulator images | the Balance 2 is the closest to the Balance 3 | `upload-cdn.huami.com/zeppos/simulator/download/emulatorList.json` (`zepp-devkit emu setup` reads it) |
| The Docker emulator | simulator 2.1.4 (January 1, 2027): doesn't feed the faces' sensors, so both stay in use | what would let it take over: zepp-devkit's `docs/backlog.md` |
