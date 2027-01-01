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
opened() { tail -c +$(($1 + 1)) $LOG | tr -d '\000\r' | grep -aoE 'start screen: [A-Za-z_]+|_launchApp appid [0-9]+|startScreen WatchFaceScreen|PROBE (launch|raw)=[A-Za-z_]+|js_rt_SuspendApp' | sort | uniq -c | tr '\n' ';'; }
try() { local n; n=$(size); local what=$1; shift; emu "$@"; sleep 1; echo "TRY $what: $(opened "$n")"; emu key backspace; sleep 1; emu face; }
zepp-devkit emu start
emu install probe-old || echo "probe-old didn't install"; sleep 2
echo "=== probe-old (API 1.0 style)"; tr -d '\000' < $LOG | grep -aoE 'PROBE .*' | cut -c1-230 | head -90 || true
tr -d '\000' < $LOG | grep -aE 'ReferenceError|TypeError|JS_ERR' | head || true; shot probe-old
for f in probe-click probe-router; do
  emu install $f; sleep 2
  for i in 0 7 8 14 20 23; do [ $f = probe-router ] && [ $i -gt 11 ] && continue
    c=$(at $i); x=${c% *}; y=${c#* }
    try "$f $i tap" tap $c; try "$f $i press 0.7s" tap $c 0.7; try "$f $i long press" tap $c 2.5
    try "$f $i drag 12px" swipe $x $y $((x + 12)) $y 250; try "$f $i swipe left" swipe $x $y 20 $y 250; try "$f $i swipe up" swipe $x $y $x 20 250
  done
done
n=$(size); emu install probe-click; emu tap $(at 7); sleep 2; echo "=== HEART in full"; tail -c +$n $LOG | tr -d '\000\r' | grep -avE 'system lock' | tail -60 | cut -c1-200
zepp-devkit emu stop
