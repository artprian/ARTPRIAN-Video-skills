# ARTPRIAN Video Skills

Skill Claude Code untuk produksi video dengan kode.

| Isi | Fungsi |
|---|---|
| `skills/artprian-2-5d-animation` | Artprian-2.5D animation: Shorts 9:16 Three.js, tokoh 2D badan tongkat di set 3D toon, kerumunan sprite, kit kamera, lint dan QA |
| `examples/` | Kode proyek asli (Netanyahu Reels, Kim Jong Un) sebagai contoh struktur, tanpa footage. Bukan skill |

## Pasang skill

Windows (PowerShell):

```powershell
git clone https://github.com/artprian/ARTPRIAN-Video-skills.git
Copy-Item -Recurse ARTPRIAN-Video-skills\skills\* "$HOME\.claude\skills\"
```

Mac:

```bash
git clone https://github.com/artprian/ARTPRIAN-Video-skills.git ~/ARTPRIAN-Video-skills
mkdir -p ~/.claude/skills
ln -s ~/ARTPRIAN-Video-skills/skills/artprian-2-5d-animation ~/.claude/skills/artprian-2-5d-animation
```

## Kebutuhan mesin

Node.js 18+, Python 3.10+, ffmpeg 6+, Chromium lewat Playwright (`npx playwright install chromium`). Detail ada di `skills/artprian-2-5d-animation/SKILL.md`.

## Lisensi

MIT, lihat `LICENSE`.
