#!/usr/bin/env bash
set -euo pipefail
# the editor on the Active 2: dev's code against this branch's, soon and later
git archive origin/dev lib faces/sextant faces/twisted-sextant | (mkdir -p /tmp/devtree && tar x -C /tmp/devtree)
mkdir -p /tmp/new && cp -r lib faces /tmp/new/
zepp-devkit emu setup >/dev/null; zepp-devkit emu start
for v in devtree new; do
  rm -rf lib faces; cp -r /tmp/$v/lib /tmp/$v/faces .
  for f in twisted-sextant; do
    zepp-devkit emu install $f; sleep 2; zepp-devkit emu key backspace; zepp-devkit emu face || true
    zepp-devkit emu tap 233 233 2.5; zepp-devkit emu tap 233 425
    for w in 1 5; do sleep $w; zepp-devkit emu shot /tmp/a.png; python3 tools/simcheck/pic.py /tmp/a.png "$v-$w"; done
    zepp-devkit emu key ret; sleep 2; zepp-devkit emu shot /tmp/a.png; python3 tools/simcheck/pic.py /tmp/a.png "$v-after"
  done
done
tr -d '\000\r' < tools/.emu/serial.log | grep -aiE "TypeError|ReferenceError|preview|no mem|decode" | cut -c1-160 | sort | uniq -c | sort -rn | head -12 || true
zepp-devkit emu stop
