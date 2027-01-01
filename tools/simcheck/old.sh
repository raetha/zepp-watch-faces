#!/usr/bin/env bash
# the Balance 2 image: what each tap does, from the firmware's log
set -euo pipefail
LOG=tools/.emu/serial.log
emu() { zepp-devkit emu "$@" >/dev/null; }
shot() { emu shot /tmp/s.png; python3 tools/simcheck/pic.py /tmp/s.png "$1"; }
size() { stat -c %s $LOG; }
since() { tail -c +$(($1 + 1)) $LOG | tr -d '\000\r' | sed 's/\x1b\[[0-9;]*m//g' | grep -avE "$NOISE" | cut -c1-230 | head -"${2:-14}" || true; }
NOISE='^\s*$|heart|hrm|lcd|LCD|backlight|weather_data|minute'
at() { echo $((72 + ($1 % 6) * 56 + 27)) $((90 + ($1 / 6) * 60 + 29)); }
zepp-devkit emu start
for f in probe-click probe-router; do
  n=$(size); emu install $f; sleep 2
  echo "=== $f: probe"; tail -c +$n $LOG | tr -d '\000' | grep -aoE 'PROBE .*' | cut -c1-220 || true
  shot "$f"
  i=0
  for name in $(python3 -c "import json;print(*json.load(open('tools/simcheck/names.json'))['$f'])"); do
    n=$(size); emu tap $(at $i); sleep 1
    echo "--- tap $f $name"; since "$n"
    emu face; i=$((i + 1))
  done
  echo "=== $f: long press on the first area"; n=$(size); emu tap $(at 8) 2.5; since "$n" 30; shot "$f-long"; emu key ret; sleep 2; emu key backspace; sleep 2; emu face
  echo "=== $f: swipe up from it"; n=$(size); emu swipe $(at 20) 220 60 300; since "$n" 30; shot "$f-swipe"; emu swipe 240 60 240 420 300; emu face; shot "$f-after"
done
zepp-devkit emu stop
