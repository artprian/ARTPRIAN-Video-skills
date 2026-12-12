"""Transkrip VO per kata (faster-whisper large-v3, CUDA float16).
Keluaran: vo/words.json  [{w, s, e}]  dan vo/segments.txt
"""
import json, sys, pathlib
from faster_whisper import WhisperModel

root = pathlib.Path(__file__).resolve().parents[1]
wav = root / "vo" / "vo.wav"
model = WhisperModel("large-v3", device="cuda", compute_type="float16")
segs, info = model.transcribe(str(wav), language="id", word_timestamps=True,
                              vad_filter=False, beam_size=5)
words, lines = [], []
for s in segs:
    lines.append(f"[{s.start:6.2f}-{s.end:6.2f}] {s.text.strip()}")
    for w in s.words:
        words.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)})
(root / "vo" / "words.json").write_text(json.dumps(words, ensure_ascii=False, indent=0), encoding="utf-8")
(root / "vo" / "segments.txt").write_text("\n".join(lines), encoding="utf-8")
print("\n".join(lines))
print("words:", len(words), "dur:", info.duration)
