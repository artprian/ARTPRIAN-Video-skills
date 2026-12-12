"""Render lembar karakter Tahap 1 (Chromium GPU / D3D11).
Keluaran: chars/sheet_hero.png, chars/sheet_crowd.png
CPU=1 -> paksa tanpa GPU.
"""
import os, pathlib, re
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parents[1]
lib = (root / "chars" / "charlib.js").read_text(encoding="utf-8")
lib = re.sub(r"^export\s+", "", lib, flags=re.M)

GPU = ["--enable-gpu", "--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--use-angle=d3d11"]
args = [] if os.environ.get("CPU") == "1" or os.environ.get("GPU") == "0" else GPU

CSS = """
body{margin:0;background:#efe6d4;font-family:'Segoe UI',Arial,sans-serif;color:#1b1820}
h1{margin:0;padding:28px 40px 6px;font-size:40px} .sub{padding:0 40px 18px;font-size:22px;opacity:.7}
.row{display:flex;align-items:flex-end;padding:6px 30px 14px;border-top:3px solid #d8ccb4}
.lab{width:200px;font-size:26px;font-weight:700;padding:0 10px 40px}
.cell{display:flex;flex-direction:column;align-items:center;margin:0 4px}
.cell span{font-size:20px;margin-top:-6px} .cell svg{display:block}
"""

HERO = """
const order=['santai','kaget','panik','gerah','bingung','lega'];
let h='<h1>Tokoh utama "kamu" — pilih 1 dari 3 konsep</h1><div class="sub">Ekspresi level sedang: sedikit di atas gaya stickman kartun biasa, tetap wajar</div>';
for (const k of ['A','B','C']) {
  h+='<div class="row"><div class="lab">'+HEROES[k].name+'</div>';
  for (const e of order) h+='<div class="cell">'+hero(k,e).replace('width="400" height="800"','width="270" height="540"')+'<span>'+e+'</span></div>';
  h+='</div>';
}
document.body.innerHTML=h;
"""

CROWDJS = """
let h='<h1>Kerumunan — 6 desain (depan / samping / belakang)</h1><div class="sub">Warna baju diacak per orang saat render; desain tetap 6</div>';
const keys=['M1','M2','W1','W2','K1','K2'];
for (let r=0;r<2;r++){
  h+='<div class="row">';
  for (const k of keys.slice(r*3,r*3+3)){
    h+='<div class="cell" style="margin-right:26px"><div style="display:flex">';
    for (const v of ['front','side','back']) h+=crowd(k,v,'#3d7fd9').replace('width="400" height="800"','width="190" height="380"');
    h+='</div><span>'+CROWD[k].name+'</span></div>';
  }
  h+='</div>';
}
// baris warna acak
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
h+='<div class="row"><div class="lab">Contoh acak</div><div style="display:flex;align-items:flex-end">';
for (let i=0;i<16;i++){const k=keys[Math.floor(rnd()*6)];const c=SHIRTS[Math.floor(rnd()*SHIRTS.length)];
  h+=crowd(k,'front',c).replace('width="400" height="800"','width="110" height="220"');}
h+='</div></div>';
document.body.innerHTML=h;
"""

def render(js, out, w, h):
    with sync_playwright() as p:
        b = p.chromium.launch(args=args)
        pg = b.new_page(viewport={"width": w, "height": h})
        pg.set_content(f"<html><head><style>{CSS}</style></head><body></body></html>")
        pg.add_script_tag(content=lib + "\n" + js)
        pg.screenshot(path=str(out), full_page=True)
        b.close()
    print("ok", out)

render(HERO, root / "chars" / "sheet_hero.png", 1950, 1800)
render(CROWDJS, root / "chars" / "sheet_crowd.png", 1950, 1400)
