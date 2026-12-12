"""Frame JPEG + audio -> MP4 24 fps. Encoder NVENC (GPU) h264_nvenc constqp 18; VENC=x264 paksa CPU.
python tools/encode.py <frames_dir> <audio.wav> <out.mp4> [f0] [f1]"""
import os, sys, subprocess, pathlib

d, a, out = sys.argv[1], sys.argv[2], sys.argv[3]
fs = sorted(pathlib.Path(d).glob("f*.jpg"))
f0 = int(sys.argv[4]) if len(sys.argv) > 4 else int(fs[0].stem[1:])
f1 = int(sys.argv[5]) if len(sys.argv) > 5 else int(fs[-1].stem[1:])
n = f1 - f0 + 1
ss, du = f0 / 24, n / 24
v = ["-c:v", "libx264", "-preset", "slow", "-crf", "17"] if os.environ.get("VENC") == "x264" else \
    ["-c:v", "h264_nvenc", "-preset", "p5", "-tune", "hq", "-rc", "constqp", "-qp", "18", "-profile:v", "high"]
pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)
cmd = ["ffmpeg", "-v", "error", "-y", "-framerate", "24", "-start_number", str(f0), "-i", f"{d}/f%05d.jpg",
       "-ss", f"{ss:.4f}", "-t", f"{du:.4f}", "-i", a, "-frames:v", str(n), *v, "-pix_fmt", "yuv420p",
       "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-t", f"{du:.4f}", "-movflags", "+faststart", out]
r = subprocess.run(cmd)
if r.returncode and os.environ.get("VENC") != "x264":
    print("NVENC gagal -> fallback libx264"); os.environ["VENC"] = "x264"; sys.exit(subprocess.run([sys.executable, *sys.argv]).returncode)
subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration,size:stream=codec_name,width,height,r_frame_rate", "-of", "compact", out])
