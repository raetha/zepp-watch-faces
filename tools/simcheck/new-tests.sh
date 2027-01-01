#!/usr/bin/env bash
# the faces on the new emulator: as built, then with a higher target; taps; the level gate
set -euo pipefail
source tools/simcheck/lib.sh
python3 tools/simcheck/gen.py 5.0
build() { (cd "$1" && rm -rf dist && zeus build >/dev/null 2>&1) || echo "BUILD FAILED $1"; }
level() { python3 - "$1" "$2" "$3" <<'PY'
import json, sys
p = f"{sys.argv[1]}/app.json"; j = json.load(open(p)); j["runtime"]["apiVersion"] = {"compatible": sys.argv[3], "target": sys.argv[2], "minVersion": sys.argv[3]}; json.dump(j, open(p, "w"), indent=2)
PY
}
for v in asis t50 m50; do for f in sextant twisted-sextant; do cp -r faces/$f faces/$f-$v; done; done
# the variant borrows Sextant's code by relative path, so copies sit side by side in faces/
level faces/sextant-t50 5.0 4.2; level faces/twisted-sextant-t50 5.0 4.2; level faces/sextant-m50 5.0 5.0; level faces/twisted-sextant-m50 5.0 5.0
bash tools/simcheck/new-start.sh 2af575c0d60f140d92a0118adeddb9be &
[ "$PART" = looks ] && D=$(echo faces/{sextant,twisted-sextant}-{asis,t50,m50}) || D='faces/probe-click faces/probe-router'
for d in $D; do build $d & done; wait
boot 5.0; S=11141376
run() { local n; n=$(size); pkg "$1" $S /tmp/p.zip ${4:-}; echo "== $2 $(n5 install /tmp/p.zip "$3" | tr '\n' ' ')"; n5 set >/dev/null; sleep 3; shot "$2"; errs "$n"; }
if [ "$PART" = looks ]; then
for v in asis t50 m50; do run faces/sextant-$v sextant-$v 1131924; run faces/twisted-sextant-$v twisted-$v 1131925; done
run faces/sextant-asis sextant-raw-images 1131924 --raw
n5 set >/dev/null; n=$(size); tap 240 240 2.5; shot sextant-longpress; tap 240 438; sleep 1; shot sextant-edit; xdotool key Return; sleep 2; shot sextant-after-edit; errs "$n"
n5 face 1131924 >/dev/null; n5 rest >/dev/null; sleep 2; shot sextant-rest; tap 240 240
else
at() { echo $((72 + ($1 % 6) * 56 + 27)) $((90 + ($1 / 6) * 60 + 29)); }
back() { if since "$1" | grep -aqE 'gotoScreen|startScreen'; then n5 face ${f#*:} >/dev/null; sleep 2.5; fi; }
W='start screen|startScreen|_launchApp|launchApp|start_app|gotoScreen|PROBE launch'
for f in probe-click:1129901 probe-router:1129902; do
  pkg faces/${f%:*} $S /tmp/p.zip; n5 install /tmp/p.zip ${f#*:} >/dev/null; sleep 1; i=0
  for name in $(python3 -c "import json;print(*json.load(open('tools/simcheck/names.json'))['${f%:*}'])"); do
    n=$(size); tap $(at $i); echo "TAP ${f%:*} $name: $(since "$n" | grep -aoE "(gotoScreen:|_launchApp appid|screen is invalid:)[A-Za-z0-9_ ]{0,40}" | sort -u | head -4 | tr '\n' ';')"
    case $name in HEART|WEATHER_CURRENT|STEP|COMPASS|SUN_CURRENT|HR|STATUS|BODY_TEMP) shot "${f%:*}-$name" ;; esac
    back "$n"; i=$((i + 1))
  done
  for i in 0 8; do for a in press long right left up; do
    c=$(at $i); x=${c% *}; y=${c#* }; n=$(size)
    case $a in press) tap $x $y 0.7 ;; long) tap $x $y 2.5 ;; right) swipe $x $y $((x + 14)) $y ;; left) swipe $x $y 20 $y ;; up) swipe $x $y $x 20 ;; esac
    echo "TRY ${f%:*} $i $a: $(since "$n" | grep -aoE "($W).{0,60}" | sort -u | head -5 | tr '\n' ';')"; n5 face ${f#*:} >/dev/null; sleep 3
  done; done
done
fi
