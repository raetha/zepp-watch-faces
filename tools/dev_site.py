#!/usr/bin/env python3
"""Add the unlisted test-build page to the Pages site.

Expects site/dev/<face>/<face>.zpk (fresh test builds) and site/dev/builds.json: {"sha": the
commit they're from, "builds": {face: version}}. It's published with the page, so the next run
can tell what changed since and which number comes next. For a face with a Zepp preview
upload (zepp-devkit preview: preview-qr.png and preview-expires.txt), the page shows that
QR code only: it's the only install the Zepp app lists under Developer Mode. Previews
expire after 7 days and each push makes a new one. Without one (no ZEPP_* secrets, or a
failed upload), it falls back to a QR code for our own .zpk. Writes site/dev/index.html,
which is not linked from the main site and is marked noindex.

  python3 tools/dev_site.py site
"""
import html
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

from zepp_devkit.qr import make as make_qr

REPO = Path(__file__).resolve().parents[1]
PAGES = "raetha.github.io/zepp-watch-faces"
site = Path(sys.argv[1])
dev = site / "dev"
state = json.loads((dev / "builds.json").read_text())
sha = state["sha"][:7]
cards = []
for face, version in sorted(state["builds"].items()):
    face_dir = dev / face
    meta = json.loads((REPO / "faces" / face / "app.json").read_text())["app"]
    name = html.escape(meta["appName"])
    if (face_dir / "preview-qr.png").exists():
        expires = html.escape((face_dir / "preview-expires.txt").read_text().strip())
        body = f'''<p class="note">Balance 3 and 3 Ti. In the Zepp app: Profile → your watch → Developer Mode → + → Scan.
Installs {name} DEV and lists it under Developer Mode. Expires {expires}; each push to dev makes a new code.</p>
<img class="qr" src="{face}/preview-qr.png" alt="QR code for the {html.escape(face)} test build">'''
    else:
        # no preview upload (no ZEPP_* secrets, or a failed upload): our own package
        url = f"zpkd1://{PAGES}/dev/{face}/{face}.zpk"
        make_qr(face_dir / "install-qr.png", url)
        body = f'''<p class="note">No Zepp preview this build: this code installs the face, but the Zepp app
doesn't list it under Developer Mode. In the Zepp app: Profile → your watch → Developer Mode → + → Scan.</p>
<img class="qr" src="{face}/install-qr.png" alt="QR code for the {html.escape(face)} test build">
<p><a href="{face}/{face}.zpk">{face}.zpk</a></p>'''
    cards.append(f'''<section><h2>{name} DEV</h2>
<p>{html.escape(version)}</p>
{body}</section>''')
stamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
(dev / "index.html").write_text(f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Test builds</title>
<style>:root{{color-scheme:dark}}body{{margin:0;font-family:system-ui,sans-serif;background:#0b1220;color:#e8ecf2;text-align:center}}
main{{max-width:640px;margin:0 auto;padding:24px 16px}}h2{{color:#d6ac60;margin-bottom:4px}}p{{color:#9aa6b6}}
img.qr{{width:220px;max-width:70vw;background:#fff;padding:8px;border-radius:8px}}.note{{max-width:420px;margin:8px auto}}a{{color:#7fd1ff}}
section{{border-top:1px solid #1d2a40;margin-top:20px;padding-top:12px}}</style></head>
<body><main><h1>Test builds</h1>
<p>Tip of dev ({html.escape(sha)}, {stamp}). These install next to the released faces as separate "DEV" apps.
The QR codes change with each push and expire after 7 days, so don't bookmark a code: reopen this page.
GitHub Pages can cache files for up to 10 minutes after a push.</p>
{"".join(cards)}
</main></body></html>
''')
(site / "robots.txt").write_text("User-agent: *\nDisallow: /dev/\n")
print(f"dev page with {len(cards)} build(s)")
