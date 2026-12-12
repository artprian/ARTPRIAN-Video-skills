"""Mix audio: VO + SFX event + bed ambience -> 48 kHz stereo, master -14 LUFS, TP <= -1.5.
python tools/mix.py audio/events_hook.json audio/mix_hook.wav [durasi]
events.json: {"vo_gain_db":3.5, "events":[{"f":"swoosh/Swoosh 5.wav","peak":2.15,"at":0.26,"db":-8}],
              "beds":[{"f":"...","src_ss":10,"t0":0,"t1":2.6,"db":-20,"fi":0.3,"fo":0.3}]}
peak = waktu di video, at = posisi puncak di dalam file SFX (diukur), jadi mulai = peak - at.
Filter audio = CPU (tidak ada jalur GPU untuk mix/loudnorm)."""
import json, sys, subprocess, pathlib, re

root = pathlib.Path(__file__).resolve().parents[1]
cfg = json.loads((root / sys.argv[1]).read_text(encoding="utf-8"))
out = root / sys.argv[2]
dur = float(sys.argv[3]) if len(sys.argv) > 3 else 90.74
src = root / "audio" / "sfx_src"
ins, fl, labels = ["-i", str(root / "vo" / "vo.wav")], [], []
fl.append(f"[0:a]aresample=48000,pan=stereo|c0=c0|c1=c0,volume={cfg.get('vo_gain_db',3.5)}dB,apad,atrim=0:{dur}[vo]")
labels.append("[vo]")
n = 1
for e in cfg.get("events", []):
    st = max(0.0, e["peak"] - e.get("at", 0.0))
    ins += ["-i", str(src / e["f"])]
    fl.append(f"[{n}:a]aresample=48000,aformat=channel_layouts=stereo,volume={e['db']}dB,adelay={int(st*1000)}:all=1[e{n}]")
    labels.append(f"[e{n}]"); n += 1
for b in cfg.get("beds", []):
    ln = b["t1"] - b["t0"]
    ins += ["-ss", str(b.get("src_ss", 0)), "-t", str(ln), "-i", str(src / b["f"])]
    fl.append(f"[{n}:a]aresample=48000,aformat=channel_layouts=stereo,volume={b['db']}dB,afade=t=in:d={b.get('fi',0.3)},afade=t=out:st={ln-b.get('fo',0.3)}:d={b.get('fo',0.3)},adelay={int(b['t0']*1000)}:all=1[b{n}]")
    labels.append(f"[b{n}]"); n += 1
fl.append(f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:duration=first,atrim=0:{dur}[m]")
tmp = out.with_suffix(".pre.wav")
subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(fl), "-map", "[m]", "-c:a", "pcm_f32le", str(tmp)], check=True)
# ukur loudness lalu gain statis ke -14 LUFS + limiter puncak (tanpa kompresi dinamis)
r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(tmp), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
I = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1])
g = -14.0 - I
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af", f"volume={g:.2f}dB,alimiter=limit=0.84:attack=2:release=60:level=disabled", "-c:a", "pcm_s24le", str(out)], check=True)
r2 = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(out), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
print("pre I:", I, "gain:", round(g, 2), "| hasil I:", re.findall(r"I:\s+(-?[\d.]+) LUFS", r2)[-1], "TP:", re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r2)[-1])
tmp.unlink()
