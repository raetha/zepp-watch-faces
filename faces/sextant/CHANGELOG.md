# Changelog: Sextant

All notable changes to the Sextant watch face. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/). The version here must match `version.name` in `app.json`; bumping it is what publishes a release.

## [Unreleased]

## [1.2.0] - 2027-01-01

### Added

- Lactate threshold heart rate and lactate threshold pace, for any section. They're in the editor as Threshold HR and Threshold pace on watches with Zepp OS API level 4.4 or later. On older ones, such as the round Active 2, the face works as before, without these two.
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

- Release tags no longer have a "v" before the version (`sextant-1.1.1`, not `sextant-v1.1.1`); earlier releases keep their tags.
- The license names the copyright holder as Elias Hunt (raetha).
- Built with Zeus 1.10.3.

## [1.1.0] - 2026-10-19

### Changed
- The battery icon fills with the charge and empties a pixel at a time (about every 5%), on the always-on screen too. At 0% only the outline is left.

## [1.0.0] - 2026-10-18

### Added
- First release, designed for the Amazfit Balance 3 (480×480 round) and packaged for every round watch on Zepp OS API level 4.2 or later (480×480 and 466×466).
- A large, fixed-width brass time (Roboto Condensed) centred on a navy bar that's a third of the screen tall, with the date on the left and the battery on the right. The battery icon turns orange at 40% and red at 20%. When a complication shows weather, the current condition's name sits under the time.
- Six editable complications, each with a compass-tick gauge on the bezel. Defaults: calories, heart rate, distance, steps, stand and the weather (top centre).
- 27 choices, grouped in the editor: activity (steps, distance in km or mi, calories, floors, stand, fat burning, PAI), body (heart rate, resting heart rate, blood oxygen, stress, body temperature, sleep, sleep score), training (VO2 max, training load, recovery time), outdoors (weather, today's forecast, UV, humidity, air quality, altitude, air pressure, compass heading with its cardinal point) and sky (next sunrise or sunset, moon phase).
- Goal-based metrics (steps, calories, stand, fat burning, sleep and more) light their gauge's ticks. Compass markers at north, south and the four diagonals stay brass until a gauge's progress passes them, then take its colour.
- Status icons for alarm and Do Not Disturb above the bar, and Bluetooth and screen lock below it. Each always shows something: a dim outline when off, lit when on, and Bluetooth red-slashed when disconnected.
- Tap a complication to open its app: heart rate, weather, sleep, PAI, stress, the activity summary, training status, altimeter, compass, thermometer or sun and moon.
- Automatic night mode: deep red on pure black between sunset and sunrise, each red as dim as it can be while staying readable. It can be switched off in edit mode.
- Mono theme for colour-blind users, selectable in edit mode.
- A low-power always-on screen: 2px outline digits where the time sits on the normal screen, plus the date and battery.
- Editor titles in English, Simplified Chinese and Traditional Chinese.
- Install by QR code from the Zepp app's developer mode.
