"""Lembar kontak dari folder frame: python tools/sheet.py <dir> <out.jpg> [kolom] [lebar_sel]
Label tiap sel = nomor frame + detik (24 fps)."""
import sys, pathlib
from PIL import Image, ImageDraw, ImageFont

d = pathlib.Path(sys.argv[1]); out = sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 8
cw = int(sys.argv[4]) if len(sys.argv) > 4 else 270
files = sorted(d.glob("f*.jpg"))
ims = [Image.open(f) for f in files]
ch = round(cw * ims[0].height / ims[0].width)
rows = (len(ims) + cols - 1) // cols
S = Image.new("RGB", (cols * (cw + 4), rows * (ch + 4)), (20, 20, 20))
dr = ImageDraw.Draw(S)
try: font = ImageFont.truetype("arialbd.ttf", 18)
except Exception: font = ImageFont.load_default()
for i, (f, im) in enumerate(zip(files, ims)):
    x, y = (i % cols) * (cw + 4), (i // cols) * (ch + 4)
    S.paste(im.resize((cw, ch)), (x, y))
    n = int(f.stem[1:])
    dr.rectangle([x, y, x + 120, y + 24], fill=(0, 0, 0))
    dr.text((x + 4, y + 2), f"{n} | {n/24:.2f}s", fill=(255, 255, 0), font=font)
S.save(out, quality=88)
print(out, len(ims))
