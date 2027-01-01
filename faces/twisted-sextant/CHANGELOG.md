# Changelog: Twisted Sextant

All notable changes to the Twisted Sextant watch face. Format: Keep a Changelog; versions: SemVer. The version here must match `version.name` in `app.json`; bumping it publishes a release.

## [Unreleased]

## [1.2.0] - 2027-01-01

### Added

- Lactate threshold heart rate and lactate threshold pace, for the bottom-middle slot (the watch fills these in itself, so they can't turn for the corners). They're in the editor as Threshold HR and Threshold pace on watches with Zepp OS API level 4.4 or later. On older ones, such as the round Active 2, the face works as before, without these two.
- Chinese: on a watch set to Simplified or Traditional Chinese, the weekday, the month, the weather words and the editor's theme and night mode labels are in that language. The layout is the same. Other languages still show English.

### Fixed

- The weather words under the time are now the ones Zepp uses, so they name the right condition. Some pointed to a different one: a sandstorm showed as "DUST STORM" and a heavy sandstorm as "SANDSTORM". Also changed: "CLOUDY" (was "PARTLY CLOUDY"), "SNOW SHOWERS" (was "SNOW FLURRIES"), "FLOATING DUST" (was "DUST"), "DUST" (was "SAND"), "RAIN & HAIL" (was "HAIL"), "HEAVY RAINSTORM" (was "HEAVY STORM") and "VERY HEAVY RAINSTORM" (was "SEVERE STORM").

## [1.1.1] - 2026-12-31

### Changed

- Less work for the watch: a refresh redraws only what changed, and the always-on screen no longer listens to the health sensors.
- The Color and Mono labels in the editor are a little larger.

### Fixed

- Body temperature shows. It always read "--".
- Blood oxygen shows the newest reading, whether the watch took it by itself or you did. It stayed on the last one taken by hand.
- Tapping blood oxygen opens its app.
- Training load and recovery time show "--" when the watch has no figure for them, not 0.
- Night mode where the sun sets after midnight (the far north in summer): the face stayed red all day, and the sunrise/sunset complication showed the wrong one.
- Heart rate shows each new measurement straight away wherever it is. With resting heart rate in a slot before it, it could be up to a minute behind.
- A distance just under 10 km or miles shows as "10.0", not "10.00".

### Internal

- Release tags no longer have a "v" before the version (`twisted-sextant-1.1.1`, not `twisted-sextant-v1.1.1`); earlier releases keep their tags.
- The license names the copyright holder as Elias Hunt (raetha).
- Built with Zeus 1.10.3.

## [1.1.0] - 2026-10-19

### Changed
- The battery icon fills with the charge and empties a pixel at a time (about every 5%), on the always-on screen too. At 0% only the outline is left.

## [1.0.0] - 2026-10-18

### Added
- First release: Sextant with the corner complications turned to run along their gauges (values at the rim, icons inward, text kept the right way up), designed for the Amazfit Balance 3 and packaged for every round watch on Zepp OS API level 4.2 or later.
- The 22 metrics the face can read, in every editable slot: steps, distance, calories, stand, fat burning, PAI, heart rate, resting heart rate, blood oxygen, stress, body temperature, sleep, sleep score, VO2 max, training load, recovery time, today's forecast, altitude, air pressure, compass, sunrise and sunset, and moon phase.
- Weather fixed at the top. Defaults: calories, heart rate, distance, steps and stand.
- The diagonal compass markers sit at the middle of the corner gauges (43.5° rather than 45.5°), so each points at its turned value.
- Everything else matches Sextant: the time bar, status icons, tap-to-open complications, automatic night mode, the mono theme, the always-on screen and the editor languages.
