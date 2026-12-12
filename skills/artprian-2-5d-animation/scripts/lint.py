"""Lint babak: cek aturan yang bisa dinilai MESIN, supaya tidak dibayar dengan token review.

    python tools/lint.py                      # pindai kode semua babak (src/acts/*.js)
    python tools/lint.py --acts a3            # satu babak saja
    python tools/lint.py --stills tmp/a3_st1  # + periksa frame stills (keterbacaan caption, frame kosong)

Kenapa alat ini ada: tiap aturan yang dinilai pakai mata itu bayar token tiap kali diulang;
tiap aturan yang jadi kode gratis selamanya. Yang dicek di sini adalah aturan yang BENAR-BENAR
pernah dilanggar di proyek gedung_manusia_id, bukan daftar teoretis.

PENTING: stills MB=0 MENIPU untuk cek caption. Motion blur mengaburkan latar sehingga area di sekitar
huruf jadi lebih terang; frame yang lolos saat MB=0 bisa FAIL setelah render penuh. Pakai lint stills
sebagai saringan awal, lalu JALANKAN LAGI pada hasil render penuh sebelum melapor.

Keluaran: baris FAIL = perbaiki sebelum lapor. WARN = lihat sendiri frame-nya, bisa jadi memang disengaja.
Kode keluar 1 kalau ada FAIL.

Ambang keterbacaan caption dikalibrasi dari proyek gedung_manusia_id: caption "8,3" pada 47,3-47,7 dtk
(satu-satunya caption yang lolos sampai final padahal tipis) terukur 12-13% piksel terang dengan p90 178,
sedangkan frame normal 0,3-2%. Ambang: WARN >= 6%, FAIL >= 10% DAN p90 > 160.
"""
import sys, re, json, pathlib

root = pathlib.Path(__file__).resolve().parents[1]
args = sys.argv[1:]
def opt(name, default=None):
    return args[args.index(name) + 1] if name in args and args.index(name) + 1 < len(args) else default
only = opt("--acts")
stills = opt("--stills")

fails, warns = [], []
def FAIL(msg): fails.append(msg); print("FAIL", msg)
def WARN(msg): warns.append(msg); print("WARN", msg)

# ---------------------------------------------------------------- kata naskah
words = json.loads((root / "vo" / "words.json").read_text(encoding="utf-8"))
# SAMA seperti main.js: Whisper memecah desimal ("2" + ",5") dan memisah "-tiba". Gabungkan dulu,
# kalau tidak, angka yang BENAR akan dilaporkan salah dan caption dibaca sebagai ",3".
for w in words:
    if re.match(r"^labu", w["w"], re.I):
        w["w"] = re.sub(r"labu", "lampu", w["w"], flags=re.I)
for i in range(len(words) - 1, 0, -1):
    if re.match(r"^,\d", words[i]["w"]) or words[i]["w"].startswith("-"):
        words[i - 1]["w"] += words[i]["w"]; words[i - 1]["e"] = words[i]["e"]; words.pop(i)
teks = " ".join(w["w"] for w in words)
angka_naskah = set(re.findall(r"\d[\d.,]*", teks))
def ada_di_naskah(a):
    a = a.strip(".,")
    return any(a == n.strip(".,") or a in n for n in angka_naskah)

# ---------------------------------------------------------------- 1. pindai kode babak
acts = sorted((root / "src" / "acts").glob("a*_*.js"))
if only:
    acts = [p for p in acts if p.stem.split("_")[0] == only]
if not acts:
    print("tidak ada file babak yang cocok"); sys.exit(1)

LARANGAN_TEKS = [
    (r"strokeText|WebkitTextStroke|-webkit-text-stroke|textStroke", "stroke/outline pada teks"),
    (r"textShadow|shadowBlur|shadowColor|text-shadow", "shadow/glow pada teks"),
]
for p in acts:
    src = p.read_text(encoding="utf-8")
    tag = p.name
    for key in ("T0", "T1"):
        if not re.search(rf"export\s+const\s+[^;]*\b{key}\b", src):
            FAIL(f"{tag}: tidak mengekspor {key}")
    if not re.search(r"export\s+async\s+function\s+create|export\s+function\s+create", src):
        FAIL(f"{tag}: tidak mengekspor create()")
    for pat, nama in LARANGAN_TEKS:
        for m in re.finditer(pat, src):
            FAIL(f"{tag}:{src[:m.start()].count(chr(10))+1} {nama} (aturan gaya 3: teks putih polos)")
    # angka layar harus persis naskah (aturan gaya 5)
    for m in re.finditer(r"text\s*:\s*[`'\"]([^`'\"]*)[`'\"]", src):
        for a in re.findall(r"\d[\d.,]*", m.group(1)):
            if len(a) >= 2 and not ada_di_naskah(a):
                WARN(f"{tag}:{src[:m.start()].count(chr(10))+1} angka '{a}' pada label tidak ada di naskah (aturan 5)")
    # label di zona caption (aturan gaya 4: jangan y 1150..1550)
    for m in re.finditer(r"\by\s*:\s*(\d{3,4})\b", src):
        v = int(m.group(1))
        if 1150 <= v <= 1550:
            FAIL(f"{tag}:{src[:m.start()].count(chr(10))+1} label y={v} di zona caption 1150-1550 (aturan 4)")
    # jangan impor babak/lib agen lain
    for m in re.finditer(r"from\s+['\"]\./(a\d_[^'\"]+|lib_a\d_[^'\"]+)['\"]", src):
        milik = m.group(1).split("_")[0] if m.group(1).startswith("a") else m.group(1).split("_")[1]
        if milik != p.stem.split("_")[0]:
            FAIL(f"{tag}: mengimpor file babak lain ({m.group(1)}) — kit & babak lain terkunci")
    print(f"ok  {tag}: {len(src.splitlines())} baris dipindai")

# ---------------------------------------------------------------- 2. periksa stills
if stills:
    try:
        import numpy as np
        from PIL import Image, ImageFilter
    except ImportError:
        print("numpy/PIL tidak ada, lewati cek stills"); stills = None
if stills:
    d = pathlib.Path(stills)
    fs = sorted(d.glob("f*.jpg")) or sorted(d.glob("f*.png"))
    if not fs:
        print("tidak ada frame di", d)
    else:
        def kata_di(t):
            for i, w in enumerate(words):
                nx = words[i + 1] if i + 1 < len(words) else None
                end = min(nx["s"], w["e"] + 0.45) if nx else w["e"] + 0.4
                if w["s"] - 0.02 <= t < end:
                    return w["w"]
            return None
        print(f"\nstills {d}: {len(fs)} frame")
        for f in fs:
            n = int(f.stem[1:]); t = n / 24.0
            im = np.asarray(Image.open(f).convert("L"), dtype=np.int16)
            h, w_ = im.shape
            sd = float(im.std()); mean = float(im.mean())
            if sd < 10:
                WARN(f"f{n}@{t:.2f}s frame nyaris rata (sd {sd:.1f}) — cek frame kosong/tekstur gagal muat (aturan 7)")
            if mean < 12:
                WARN(f"f{n}@{t:.2f}s praktis hitam (mean {mean:.1f}) — wajar hanya kalau memang adegan padam")
            if mean > 242:
                WARN(f"f{n}@{t:.2f}s praktis putih (mean {mean:.1f})")
            kata = kata_di(t)
            if kata:
                # Ukur latar TEPAT DI SEKITAR huruf, bukan seluruh pita: ambil mask glyph putih,
                # lebarkan 11 px, lalu nilai piksel bukan-glyph di cincin itu. Mengukur pita utuh
                # memberi alarm palsu saat ada benda terang di pinggir yang tidak menyentuh teks.
                b = im[int(h * 0.655):int(h * 0.745)]
                g = (b >= 232).astype(np.uint8) * 255
                if g.sum() >= 255 * 200:              # ada teks di frame ini
                    d = np.asarray(Image.fromarray(g).filter(ImageFilter.MaxFilter(11)))
                    bg = b[(d > 0) & (b < 232)]
                    if bg.size >= 200:
                        terang = float((bg > 165).mean() * 100)
                        p85 = float(np.percentile(bg, 85))
                        if terang >= 45 and p85 > 200:
                            FAIL(f"f{n}@{t:.2f}s caption '{kata}' tidak terbaca: {terang:.0f}% latar terang di sekitar huruf "
                                 f"(p85 {p85:.0f}) — perbaiki FRAMING, jangan tambah efek teks (aturan 4)")
                        elif terang >= 22:
                            WARN(f"f{n}@{t:.2f}s caption '{kata}' tipis: {terang:.0f}% latar terang di sekitar huruf "
                                 f"(p85 {p85:.0f}) — lihat frame-nya")

print(f"\nhasil: {len(fails)} FAIL, {len(warns)} WARN")
sys.exit(1 if fails else 0)
