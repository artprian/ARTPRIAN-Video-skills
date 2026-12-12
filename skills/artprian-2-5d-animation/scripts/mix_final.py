"""Mix final: VO + SFX (gabungan events_*.json) + backsound datar rendah (diputus saat listrik padam).
python tools/mix_final.py audio/final.json audio/mix_final.wav
final.json: {"vo_gain_db":3.5, "event_files":[...], "music":{"f":..., "start":4.3, "src_ss":0, "lu_below_vo":12,
             "cut":[65.25, 66.35], "fade_out":[90.3, 90.74]}, "dur":90.74}
Musik diset statis (tanpa ducking/pompa) supaya loudness-nya ±lu_below_vo LU di bawah VO. Master -14 LUFS, TP <= -1.5.
Filter audio = CPU (tidak ada jalur GPU)."""
import json, sys, subprocess, pathlib, re

root = pathlib.Path(__file__).resolve().parents[1]
cfg = json.loads((root / sys.argv[1]).read_text(encoding="utf-8"))
out = root / sys.argv[2]
dur = cfg.get("dur", 90.74)
src = root / "audio" / "sfx_src"

def lufs(path, extra=None):
    cmd = ["ffmpeg", "-hide_banner", *(extra or []), "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"]
    r = subprocess.run(cmd, capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1]), float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1])

vo = root / "vo" / "vo.wav"
vg = cfg.get("vo_gain_db", 3.5)
SFXG = cfg.get("sfx_gain_db", 0.0)   # gain global semua event SFX
BEDG = cfg.get("bed_gain_db", 0.0)   # gain global semua bed/ambience
I_vo, _ = lufs(vo)
I_vo += vg

ins, fl, labels = ["-i", str(vo)], [], []
fl.append(f"[0:a]aresample=48000,pan=stereo|c0=c0|c1=c0,volume={vg}dB,apad,atrim=0:{dur}[vo]"); labels.append("[vo]")
sfx_labels = []   # SFX + bed masuk bus sendiri supaya puncaknya dijinakkan TANPA menyentuh VO
n = 1
for ef in cfg["event_files"]:
    p = root / ef
    if not p.exists():
        print("LEWATI (tidak ada):", ef); continue
    E = json.loads(p.read_text(encoding="utf-8"))
    for e in E.get("events", []):
        f = src / e["f"]
        if not f.exists(): print("SFX hilang:", e["f"]); continue
        st = max(0.0, e["peak"] - e.get("at", 0.0))
        ins += ["-i", str(f)]
        fl.append(f"[{n}:a]aresample=48000,aformat=channel_layouts=stereo,volume={e['db'] + SFXG}dB,adelay={int(st*1000)}:all=1[e{n}]"); sfx_labels.append(f"[e{n}]"); n += 1
    for b in E.get("beds", []):
        f = src / b["f"]
        if not f.exists(): print("bed hilang:", b["f"]); continue
        ln = b["t1"] - b["t0"]
        ins += ["-ss", str(b.get("src_ss", 0)), "-t", str(ln), "-i", str(f)]
        fl.append(f"[{n}:a]aresample=48000,aformat=channel_layouts=stereo,volume={b['db'] + BEDG}dB,afade=t=in:d={b.get('fi',0.3)},afade=t=out:st={max(0,ln-b.get('fo',0.3))}:d={b.get('fo',0.3)},adelay={int(b['t0']*1000)}:all=1[b{n}]")
        sfx_labels.append(f"[b{n}]"); n += 1

M = cfg.get("music")
if M:
    mf = root / "audio" / "music_src" / M["f"]
    mlen = dur - M["start"]
    I_m, _ = lufs(mf, ["-ss", str(M.get("src_ss", 0)), "-t", str(mlen)])
    mg = (I_vo - M.get("lu_below_vo", 12)) - I_m
    a, b = M["cut"]
    fo0, fo1 = M.get("fade_out", [dur - 0.4, dur])
    env = (f"if(lt(t,{a}),1,if(lt(t,{b}),max(0,1-(t-{a})/0.04),min(1,(t-{b})/0.9)))"
           f"*if(gt(t,{fo0}),max(0,1-(t-{fo0})/({fo1}-{fo0})),1)")
    ins += ["-ss", str(M.get("src_ss", 0)), "-t", str(mlen), "-i", str(mf)]
    fl.append(f"[{n}:a]aresample=48000,aformat=channel_layouts=stereo,volume={mg:.2f}dB,afade=t=in:d=0.25,adelay={int(M['start']*1000)}:all=1,volume='{env}':eval=frame[mu]")
    labels.append("[mu]"); n += 1
    print(f"VO {I_vo:.1f} LUFS | musik mentah {I_m:.1f} -> gain {mg:.1f} dB")

# bus SFX: dijumlah lalu dibatasi puncaknya (ceiling longgar) -> terasa lebih keras tapi tidak menabrak VO
if sfx_labels:
    sl = cfg.get("sfx_bus_limit", 0.5)
    fl.append(f"{''.join(sfx_labels)}amix=inputs={len(sfx_labels)}:normalize=0:duration=longest,"
              f"alimiter=limit={sl}:attack=0.5:release=40:level=disabled,atrim=0:{dur}[sfxbus]")
    labels.append("[sfxbus]")
fl.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:duration=first,atrim=0:{dur}[m]")
tmp = out.with_suffix(".pre.wav")
fc = root / "tmp" / "mix_filter.txt"; fc.write_text(";".join(fl), encoding="utf-8")
subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-/filter_complex", str(fc), "-map", "[m]", "-c:a", "pcm_f32le", str(tmp)], check=True)
I, _ = lufs(tmp)
g = -14.0 - I
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af", f"volume={g:.2f}dB,alimiter=limit=0.78:attack=1:release=60:level=disabled", "-c:a", "pcm_s24le", str(out)], check=True)
I2, P2 = lufs(out)
print(f"pre I {I:.1f} gain {g:.1f} | hasil I {I2:.1f} LUFS, TP {P2:.1f} dBFS | input {len(labels)}")

# cek soft-clip: berapa banyak sampel yang MELEWATI plafon limiter setelah gain (aturan pengguna: VO tanpa soft-clip)
import numpy as np
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(tmp), "-af", f"volume={g:.2f}dB", "-ac", "1", "-ar", "48000", "-f", "f32le", "-"], capture_output=True).stdout
x = np.frombuffer(raw, np.float32)
over = np.abs(x) > 0.78
if over.any():
    idx = np.flatnonzero(over)
    # kelompokkan jadi kejadian terpisah (jarak > 0,2 dtk)
    brk = np.flatnonzero(np.diff(idx) > 9600)
    ev = np.split(idx, brk + 1)
    print(f"LIMITER AKTIF: {over.sum()} sampel ({over.mean()*100:.3f}%), puncak {20*np.log10(np.abs(x).max()):.1f} dBFS, {len(ev)} kejadian")
    for grp in ev[:8]:
        print(f"   {grp[0]/48000:6.2f}-{grp[-1]/48000:6.2f} dtk  lebih {20*np.log10(np.abs(x[grp]).max()/0.78):.1f} dB")
else:
    print(f"limiter tidak aktif (puncak {20*np.log10(np.abs(x).max()):.1f} dBFS, plafon -2.2 dBFS) -> tanpa soft-clip")
tmp.unlink()
