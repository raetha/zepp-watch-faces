#!/usr/bin/env bash
set -euo pipefail
case "$1" in
faces)
  zepp-devkit emu setup; zepp-devkit emu start
  if [ "$MODEL" = Balance2 ]; then
    zepp-devkit emu enable-aod; zepp-devkit emu save-base
    cp -r "faces/$FACE/screenshots" /tmp/before
    node tools/emu/screenshots.mjs "$FACE"
    python3 - "$FACE" <<'PY'
import sys, glob, os
from PIL import Image, ImageChops
for p in sorted(glob.glob(f"faces/{sys.argv[1]}/screenshots/*.png")):
    a, b = Image.open(p).convert("RGB"), Image.open("/tmp/before/" + os.path.basename(p)).convert("RGB")
    d = ImageChops.difference(a, b).convert("L").point(lambda v: 255 if v > 40 else 0)
    print("DIFF", os.path.basename(p), sum(1 for v in d.getdata() if v), d.getbbox())
PY
    for p in faces/$FACE/screenshots/*.png; do python3 tools/simcheck/pic.py "$p" "$FACE-$(basename "$p" .png)"; done
  else
    ZEPP_DEVICE_SOURCE=8913152 zepp-devkit emu install "$FACE"
    zepp-devkit emu set walkstep=12486 goal_walkstep=15000 weather=0 temp=18 heartrate=72; sleep 3
    zepp-devkit emu shot /tmp/a.png; python3 tools/simcheck/pic.py /tmp/a.png "$FACE-active2"
  fi
  echo "--- errors"; tr -d '\000' < tools/.emu/serial.log | grep -aE "TypeError|ReferenceError|JS_ERR|PERMISSION DENIED" | sort | uniq -c | head || true ;;
old)
  python3 tools/simcheck/gen.py 4.2; zepp-devkit emu setup; bash tools/simcheck/old.sh ;;
new)
  bash tools/simcheck/new-start.sh ${IMAGE_ID:-}; export DISPLAY=:99
  for i in $(seq 1 25); do sleep 2; docker ps -q | grep -q . || break; node tools/simcheck/new.mjs level 5.0 && break; done
  docker ps -a; docker logs --tail 40 sim 2>&1 | cut -c1-250; ls -la /tmp/sim/logs /tmp/.X11-unix; for f in $(find /tmp/sim/logs -type f); do echo "## $f"; tail -c 2500 "$f" | tr -d '\000'; done
  grabs() { import -window root /tmp/n.png && identify /tmp/n.png && python3 tools/simcheck/pic.py /tmp/n.png "$1"; }
  xdotool search --name '.*' getwindowgeometry 2>/dev/null | head -20 || true
  sleep 10; grabs new-boot || docker exec sim sh -c 'which import xwd scrot ffmpeg xdotool x11vnc'
  python3 tools/simcheck/gen.py 5.0
  for f in sextant probe-click probe-router; do (cd faces/$f && zeus build >/dev/null); python3 "$(python3 -c 'import zepp_devkit,os;print(os.path.dirname(zepp_devkit.__file__))')/emu/prepare.py" faces/$f /tmp/$f.zip --device-source 11141376; done
  docker logs sim > /tmp/before.log 2>&1 || true
  for f in sextant:1131924 probe-click:1129901 probe-router:1129902; do node tools/simcheck/new.mjs install /tmp/${f%:*}.zip ${f#*:}; sleep 6; grabs new-${f%:*}; done
  cat $(find /tmp/sim/logs -type f) | tr -d '\000' | grep -aE 'PROBE|API_LEVEL|TypeError|ReferenceError' | cut -c1-260 | head -150
  docker logs sim 2>&1 | tr -d '\000' | grep -aE 'PROBE|API_LEVEL|TypeError|ReferenceError' | cut -c1-260 | head -150 ;;
newtests)
  timeout 400 bash tools/simcheck/new-tests.sh || { echo "ENDED $?"; tail -c 1500 /tmp/sim/logs/simulator.log | tr -d '\000'; docker ps -a; } ;;
esac
