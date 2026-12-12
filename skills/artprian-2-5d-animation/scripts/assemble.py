"""Gabung frame semua babak -> out/final/ lalu encode video final.
python tools/assemble.py [--no-copy]
Sumber per rentang frame (babak yang menang di rentangnya; crossfade sudah dipanggang saat render penuh
karena main.js merender babak sebelumnya ikut tercampur):
  out/hook      0..251    (a1 0.00-10.50)
  out/acts/a1   252..289  (a1 10.50-12.08) -> kalau tidak ada, pakai out/hook
  out/acts/a2   290..512
  out/acts/a3   513..1102
  out/acts/a4   1103..1750
  out/acts/a5   1751..2177
"""
import sys, shutil, pathlib, subprocess

root = pathlib.Path(__file__).resolve().parents[1]
RANGES = [
    ("out/hook", 0, 251),
    ("out/acts/a1", 252, 289),
    ("out/acts/a2", 290, 512),
    ("out/acts/a3", 513, 1102),
    ("out/acts/a4", 1103, 1750),
    ("out/acts/a5", 1751, 2177),
]
dst = root / "out" / "final"
dst.mkdir(parents=True, exist_ok=True)
miss_all = []
if "--no-copy" not in sys.argv:
    for sub, a, b in RANGES:
        sd = root / sub
        for n in range(a, b + 1):
            f = sd / f"f{n:05d}.jpg"
            if not f.exists():
                miss_all.append(n); continue
            shutil.copy2(f, dst / f"f{n:05d}.jpg")
    print(f"disalin; frame hilang: {len(miss_all)}" + (f" -> {miss_all[:30]}" if miss_all else ""))
have = sorted(int(p.stem[1:]) for p in dst.glob("f*.jpg"))
print(f"out/final: {len(have)} frame, {have[0]}..{have[-1]}")
gap = [n for n in range(0, 2178) if n not in set(have)]
if gap:
    print(f"LUBANG {len(gap)} frame: {gap[:40]}")
else:
    subprocess.run([sys.executable, str(root / "tools" / "encode.py"), str(dst),
                    str(root / "audio" / "mix_final.wav"), str(root / "out" / "FINAL_916.mp4"), "0", "2177"], check=True)
