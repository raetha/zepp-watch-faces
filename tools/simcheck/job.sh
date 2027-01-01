#!/usr/bin/env bash
set -euo pipefail
source tools/simcheck/variants.sh
bld() { (cd "$1" && rm -rf dist && timeout 120 zeus build >/tmp/b.log 2>&1) || { echo "BUILD FAILED $1"; tail -5 /tmp/b.log; }; }
if [ "$1" = old ]; then
  zepp-devkit emu setup >/dev/null; zepp-devkit emu start
  for f in lt-a lt-b; do
    zepp-devkit emu install $f || echo "install $f failed"; zepp-devkit emu set walkstep=12486 goal_walkstep=15000 weather=0 temp=18 heartrate=72; sleep 3
    zepp-devkit emu key backspace; zepp-devkit emu face || true
    zepp-devkit emu shot /tmp/a.png; python3 tools/simcheck/pic.py /tmp/a.png "$f"
  done
  tr -d '\000\r' < tools/.emu/serial.log | grep -aoE "PROBE .*" | cut -c1-200 | sort | uniq -c || true
  tr -d '\000\r' < tools/.emu/serial.log | grep -aE "TypeError|ReferenceError|JS_ERR|PERMISSION DENIED" | sort | uniq -c | head || true
  zepp-devkit emu tap 240 240 2.5; zepp-devkit emu tap 240 438; sleep 1; zepp-devkit emu shot /tmp/a.png; python3 tools/simcheck/pic.py /tmp/a.png edit
  zepp-devkit emu stop
else
  source tools/simcheck/lib.sh
  bash tools/simcheck/new-start.sh >/tmp/start.log 2>&1 & for f in a b c; do bld faces/lt-$f; done; wait
  (curl -fsSL -o /tmp/s.deb "$ZEPP_SIM_DEB" && mkdir -p /tmp/deb && dpkg -x /tmp/s.deb /tmp/deb && echo "KEYS $(find /tmp/deb -name '*.asar' | xargs strings | grep -oE 'vcfg_[a-zA-Z_0-9]+' | sort -u | tr '\n' ' ')") || echo nokeys
  echo "ELF $(find /tmp/sim/dev -name '*.elf' | xargs strings | grep -iE 'vcfg_|lthr|ltpace|lactate' | cut -c1-90 | sort -u | head -150 | tr '\n' ' ')"
  boot 5.0
  for f in a:1131924 b:1131925 c:1131925; do
    n=$(size); pkg faces/lt-${f%:*} 11141376 /tmp/p.zip; n5 install /tmp/p.zip ${f#*:} >/dev/null; n5 set >/dev/null; sleep 3; shot "new-${f%:*}"
    since "$n" | grep -aoE "PROBE .*" | cut -c1-200 | sort -u || true; errs "$n"
    [ ${f%:*} = b ] || { tap 240 240 2.5; tap 240 438; sleep 1; shot "new-edit-${f%:*}"; [ ${f%:*} = a ] && { tap 365 105; sleep 1; shot new-edit-pace; }; xdotool key Return; sleep 2; }
  done
fi
