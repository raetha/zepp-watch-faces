"""Which pictures in the package for one watch differ in size from the source PNGs."""
import io, json, struct, sys, zipfile
from pathlib import Path
from PIL import Image
face, dev = Path(sys.argv[1]), int(sys.argv[2]); src = face / "assets/common.r"; n = diff = 0
with zipfile.ZipFile(next((face / "dist").glob("*.zab"))) as z:
    for name in z.namelist():
        if not name.endswith(".zpk"): continue
        d = zipfile.ZipFile(io.BytesIO(zipfile.ZipFile(io.BytesIO(z.read(name))).read("device.zip")))
        if dev not in [p.get("deviceSource") for p in json.loads(d.read("app.json"))["platforms"]]: continue
        for i in d.namelist():
            if not (i.endswith(".png") and (src / i[7:]).exists()): continue
            b, want = d.read(i), Image.open(src / i[7:]).size; n += 1; got = struct.unpack("<HH", b[12:16])
            diff += got != want
            if i.startswith("assets/edit/") and ("select_" in i or n % 20 == 0) or n < 4: print("DIM", i, "source", want, "built", got, b[:64].hex())
        print("DIM total", name, n, "differ", diff)
