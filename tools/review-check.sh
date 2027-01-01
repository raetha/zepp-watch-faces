#!/bin/bash
# One-off (never merge): pictures and firmware errors for the release review.
set -e
out="$PWD/review-out"; mkdir -p "$out"
emu() { zepp-devkit emu "$@"; }
log=tools/.emu/serial.log
case "$KIND" in
  readme)
    emu setup; emu start; emu enable-aod; emu save-base
    node tools/emu/screenshots.mjs "$FACE"
    cp faces/"$FACE"/screenshots/*.png "$out"/ ;;
  active2)
    export ZEPP_EMU_DIR=tools/.emu-active2 ZEPP_EMU_MODEL='Active 2' ZEPP_DEVICE_SOURCE=10092800
    log=tools/.emu-active2/serial.log
    emu setup; emu start --time 2026-10-15T10:08:00; emu install "$FACE"
    emu key backspace || true; emu face || true
    emu set walkstep=12486 goal_walkstep=15000 heartrate=72 battery=83 weather=18 temp=14
    sleep 3; emu shot "$out/face.png"
    emu tap 233 233 2.5; emu tap 233 425; sleep 2; emu shot "$out/edit.png" ;;
  docker)
    log=tools/.emu/docker/logs/simulator.log
    emu setup --docker; emu start --docker --time 2026-10-15T10:08:00; emu install "$FACE"
    emu set weather=18 temp=14
    sleep 3; emu shot "$out/face.png"
    emu tap 240 240 2.5; emu tap 240 438; sleep 2; emu shot "$out/edit.png" ;;
esac
ls -l faces/"$FACE"/dist/; zepp-devkit extract-zpk faces/"$FACE"/dist z.zpk; ls -l z.zpk; curl -fsS https://upload-cdn.huami.com/zeppos/simulator/download/emulatorList.json | grep -oE "\"(deviceName|name|version|apiLevel)\": *\"[^\"]*\"" | paste -sd" " | cut -c1-3000
echo "--- errors"; tr -d '\000' < "$log" | grep -aE "TypeError|ReferenceError|SyntaxError|JS_ERR|PERMISSION DENIED" | sort | uniq -c | head -20 || true
echo "--- end errors"
tar cf - -C "$out" . | base64 -w 4000 | sed "s/^/TAR /"
