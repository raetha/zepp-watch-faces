# Twisted Sextant

[Sextant](../sextant/) with a twist, for the **Amazfit Balance 3** (480×480 round, Zepp OS; it also runs, scaled, on 466×466 round watches). The four corner complications turn to run along their bezel gauges: the value sits at the rim and the icon points in towards the centre, like the top and bottom sections. Text always stays the right way up to read.

<p align="center"><img src="screenshots/day.png" width="360" alt="Twisted Sextant, default look"></p>

## Install

- **Zepp store:** in the Zepp app, open your watch's watch face store and search for "Twisted Sextant".
- **amazfitwatchfaces.com:** [Twisted Sextant](https://amazfitwatchfaces.com/balance/view/9037)

<details>
<summary>Sideload instead (Developer Mode)</summary>

<img src="docs/install-qr.png" width="160" align="right" alt="Install QR code">

For testing, or a watch the stores don't offer. A sideloaded face doesn't get store updates.

1. In the **Zepp app**, turn on Developer Mode: **Profile → Settings → About**, then tap the Zepp logo 7 times.
2. Go to **Profile → your watch → Developer Mode** and tap the **scan** icon (top right).
3. Scan this QR code and confirm.

The QR code always installs the latest release (see the [changelog](CHANGELOG.md)). You can also download `twisted-sextant.zpk` from the [install page](https://raetha.github.io/zepp-watch-faces/) or from the [releases](https://github.com/raetha/zepp-watch-faces/releases).

<br clear="right">
</details>

## How it differs from Sextant

- **Turned corners.** The face draws each corner value from one image per character and the watch turns them, so only metrics the face can read itself can turn. The diagonal compass markers sit at the middle of each corner gauge, pointing at the value.
- **22 metrics to choose from** in every editable slot: steps, distance, calories, stand, fat-burning minutes, PAI, heart rate, resting heart rate, blood oxygen, stress, body temperature, sleep, sleep score, VO2 max, training load, recovery time, today's forecast, altitude, air pressure, compass heading, next sunrise or sunset, and moon phase. Floors, current weather, UV index, humidity and air quality aren't offered in the slots, because the watch fills those in itself and they can't turn. Lactate threshold heart rate and pace are filled in by the watch too, so they're offered only in the bottom-middle slot, which doesn't turn, on watches with API level 4.4 or later (not the round Active 2).
- **Weather is fixed at the top** (current condition icon and temperature, with the condition's name under the time). It isn't editable.
- **Defaults:** calories top left, heart rate top right, distance bottom left, steps bottom centre, stand bottom right.

Everything else is Sextant: the time bar, date and battery, status icons, compass-tick gauges, automatic night mode, the mono theme and the always-on display.

## Modes and styles

| Day (default) | Night (automatic, sunset → sunrise) | Mono theme |
| :---: | :---: | :---: |
| <img src="screenshots/day.png" width="250"> | <img src="screenshots/night.png" width="250"> | <img src="screenshots/mono.png" width="250"> |
| **Always-on** | **Other complications** | **Edit mode** |
| <img src="screenshots/day_aod.png" width="250"> | <img src="screenshots/alt.png" width="250"> | <img src="screenshots/day_edit.png" width="250"> |

All screenshots are taken on the real Zepp OS firmware (Amazfit Balance 2 emulator image). The emulator can't feed test values to some sensors (distance, PAI, stand, fat burning, stress, training, barometer, body temperature), so those show 0 or -- in the screenshots.

## Development

Twisted Sextant has no design or face code of its own. `design/generate.py` runs Sextant's generator with the overrides in `design/variant.json` and writes this face's assets and layout, and `watchface/index.js` runs Sextant's face code (`faces/sextant/watchface/sextant.js`) with that layout. A change to Sextant's design or code applies to both faces.

```bash
python3 faces/twisted-sextant/design/generate.py
node tools/harness/run_scenarios.mjs twisted-sextant
```

## License

This face (everything in `faces/twisted-sextant/`) is licensed under [CC BY-NC-SA 4.0](LICENSE), like Sextant. The shared tooling it builds on is MIT, and the fonts are under the SIL Open Font License. See the repository [LICENSE](../../LICENSE).
