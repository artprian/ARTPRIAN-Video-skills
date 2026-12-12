"""QA mekanis frame: cari frame terlalu gelap/putih, frame beku (duplikat), dan lubang nomor frame.
python tools/qa_frames.py <dir_frame> [f0] [f1]
Metode: luma rata-rata (YAVG) via ffmpeg signalstats + dHash 8x8 untuk deteksi beku.
Catatan: ambang gelap dipakai sebagai PETUNJUK, bukan vonis — momen 'listrik padam' memang gelap."""
import sys, subprocess, pathlib, re

d = pathlib.Path(sys.argv[1])
fs = sorted(d.glob("f*.jpg"))
if not fs:
    print("tidak ada frame di", d); sys.exit(1)
nums = [int(f.stem[1:]) for f in fs]
f0 = int(sys.argv[2]) if len(sys.argv) > 2 else nums[0]
f1 = int(sys.argv[3]) if len(sys.argv) > 3 else nums[-1]

miss = [n for n in range(f0, f1 + 1) if n not in set(nums)]
print(f"frame {f0}..{f1}: ada {len(nums)}, hilang {len(miss)}" + (f" -> {miss[:20]}" if miss else ""))

# YAVG seluruh urutan sekaligus (sekali decode)
r = subprocess.run(["ffmpeg", "-v", "error", "-f", "image2", "-start_number", str(f0),
                    "-i", str(d / "f%05d.jpg"), "-vf", "signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-",
                    "-f", "null", "-"], capture_output=True, text=True)
y = [float(m) for m in re.findall(r"YAVG=([\d.]+)", r.stdout + r.stderr)]
dark = [(f0 + i, v) for i, v in enumerate(y) if v < 18]
white = [(f0 + i, v) for i, v in enumerate(y) if v > 242]
print(f"YAVG min {min(y):.1f} maks {max(y):.1f} rata {sum(y)/len(y):.1f}")
print(f"gelap (<18): {len(dark)}" + (f" -> {[f'{a}@{a/24:.2f}s' for a, _ in dark[:14]]}" if dark else ""))
print(f"putih (>242): {len(white)}" + (f" -> {[f'{a}@{a/24:.2f}s' for a, _ in white[:14]]}" if white else ""))

# dHash beku
try:
    from PIL import Image
    def dh(p):
        # dHash 64 bit: bandingkan tiap piksel dengan tetangga kanannya pada petak 9x8
        im = Image.open(p).convert("L").resize((9, 8))
        px = list(im.getdata())
        h = 0
        for r2 in range(8):
            for c in range(8):
                h = (h << 1) | (1 if px[r2 * 9 + c] > px[r2 * 9 + c + 1] else 0)
        return h
    prev, pn, frozen = None, None, []
    for f in fs:
        h = dh(f)
        n = int(f.stem[1:])
        # beku = hash identik (jarak Hamming 0) pada dua frame berurutan
        if prev is not None and h == prev and n == pn + 1:
            frozen.append(n)
        prev, pn = h, n
    print(f"frame beku (dHash sama persis dengan sebelumnya): {len(frozen)}" + (f" -> {[f'{a}@{a/24:.2f}s' for a in frozen[:14]]}" if frozen else ""))
except ImportError:
    print("PIL tidak ada, lewati cek beku")
