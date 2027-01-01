import base64, io, sys
from PIL import Image
im = Image.open(sys.argv[1]).convert("RGB"); im.thumbnail((466, 466)); b = io.BytesIO(); im.save(b, "JPEG", quality=70)
print(f"SHOT {sys.argv[2]} {base64.b64encode(b.getvalue()).decode()}", flush=True)
