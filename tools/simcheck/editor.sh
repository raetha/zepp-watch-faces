#!/usr/bin/env bash
# Sextant's editor: KIND is active2, balance2 or docker466
set -uo pipefail
Z() { zepp-devkit emu "$@"; }
P() { Z shot /tmp/n.png >/dev/null && python3 tools/simcheck/pic.py /tmp/n.png "$KIND-$1"; }
case $KIND in
  active2) export ZEPP_EMU_DIR=tools/.emu-active2 ZEPP_EMU_MODEL='Active 2' ZEPP_DEVICE_SOURCE=10092800; S=466;;
  balance2) S=480;;
  docker466) S=466;;
esac
if [ $KIND = docker466 ]; then Z setup --docker --screen 466x466 && Z start --docker --screen 466x466 --time 2026-10-15T10:08:00 || exit 1
else Z setup && Z start --time 2026-10-15T10:08:00 || exit 1; fi
M=$((S/2)); E=$((S*438/480))
run() { # label, install arguments
  Z install "${@:2}"; [ $KIND = docker466 ] || { Z key backspace; Z key backspace; }; Z set temp=18; P "face-$1"
  Z tap $M $M 2.5; P "picker-$1"; Z tap $M $E; sleep 2; P "edit-$1"; Z key ret; sleep 2
}
run fixed sextant
run fixed-twisted twisted-sextant
python3 tools/simcheck/dims.py faces/sextant $([ $S = 466 ] && echo 10092800 || echo 9568512)
[ $KIND = docker466 ] && run asbuilt sextant --no-build --as-built
find tools -name serial.log -exec grep -aiE "image|img|decode|size" {} \; | sort | uniq -c | sort -rn | head -15 | cut -c1-200
Z stop
