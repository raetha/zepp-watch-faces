#!/usr/bin/env python3
"""Check that the committed generated files are what the generators make now: every face's
images and font (assets/common.r) and layout.generated.js.

  python3 tools/check_assets.py          regenerate every face and compare with the last commit

Images are compared pixel by pixel, since the same picture can be saved as different bytes by
another version of Pillow or zlib; those files are put back as committed. Anything that really
differs is listed and left in place, to look at and commit, and the check fails.
"""
import io
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageChops

REPO = Path(__file__).resolve().parents[1]


def git(*args):
    return subprocess.run(["git", *args], cwd=REPO, check=True, capture_output=True).stdout


def same_picture(rel):
    old = Image.open(io.BytesIO(git("show", f"HEAD:{rel}"))).convert("RGBA")
    new = Image.open(REPO / rel).convert("RGBA")
    return old.size == new.size and ImageChops.difference(old, new).getextrema() == ((0, 0),) * 4


subprocess.run([sys.executable, str(REPO / "tools" / "generate.py")], check=True)
different = []
for line in git("status", "--porcelain", "-z", "--untracked-files=all", "--", "faces/*/assets/*", "faces/*/watchface/layout.generated.js").decode().split("\0"):
    state, rel = line[:2], line[3:]
    if not rel:
        continue
    if state.strip() == "M" and rel.endswith(".png") and same_picture(rel):
        git("checkout", "--", rel)
    else:
        different.append(f"{state.strip()} {rel}")
if different:
    print("generated files differ from the last commit (run npm run assets, look at them and commit):", *different, sep="\n  ")
    sys.exit(1)
print("generated files are up to date")
