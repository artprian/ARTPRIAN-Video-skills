# ARTPRIAN Video Skills

Skill Claude Code untuk produksi video dengan kode.

| Isi | Fungsi |
|---|---|
| `skills/artprian-2-5d-animation` | Artprian-2.5D animation: Shorts 9:16 Three.js, tokoh 2D badan tongkat di set 3D toon, kerumunan sprite, kit kamera, lint dan QA |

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

## Contoh prompt

Setelah skill terpasang, buka Claude Code di folder kerja baru lalu tempel prompt ini. Isi bagian `[...]`.

````text
Pakai skill /artprian-2-5d-animation untuk membuat Shorts 9:16 (1080x1920, 24 fps).

Bahan:
- VO: [path/ke/vo.wav]
- Naskah: [path/ke/naskah.txt atau tempel di sini]
- Bahasa: [ID / EN]

Langkah (berhenti dan tunjukkan hasil singkat tiap langkah):
1. Baca SKILL.md dan template/src/API.md, lalu salin template ke proyek baru di [proyek/nama_proyek] dan scripts ke tools/. Jalankan npm i.
2. Transkrip VO per kata (tools/transcribe.py) -> vo/words.json.
3. Tulis plan/KONSEP.md dari naskah dulu: gagasan inti skala/hiperbola, tokoh, palet per babak, transisi. Jangan menyalin konsep dari references/. Tunggu ACC saya.
4. Setelah ACC, tulis plan/SHOTLIST.md (waktu dari words.json, angka layar persis naskah). Tunggu ACC.
5. Bangun babak di src/acts/. Render still kunci per shot lalu tools/lint.py --stills sampai nol FAIL, tunjukkan lembar kontak besar. Baru render penuh.
6. Render GPU, tools/qa_frames.py, mix audio -14 LUFS, encode.

Aturan:
- Tokoh utama: [pakai Kacang Alis dari template / desain baru: ...]. Kerumunan: 6 desain dari charlib.js.
- Musik: [ada / tanpa]. Logo: [tidak ada / path/logo.png].
- Caption putih polos tanpa stroke/shadow, label di luar zona caption.
- Setelah semua babak ACC, render ulang frame perbatasan dengan ACTS=aN,aN+1 supaya crossfade terbentuk.
- Subjek harus terbaca sebagai benda nyata (bukan pola/konfeti), kamera tidak menempel objek besar.

Mulai dari langkah 1.
````

Versi pendek, kalau konsep sudah jelas:

````text
/artprian-2-5d-animation Bikin Shorts 9:16 dari VO [path] dan naskah [path]. Tokoh: Kacang Alis. Konsep: [1-2 kalimat]. Mulai dari KONSEP.md dan tunggu ACC saya sebelum shotlist.
````

## Kebutuhan mesin

Node.js 18+, Python 3.10+, ffmpeg 6+, Chromium lewat Playwright (`npx playwright install chromium`). Detail ada di `skills/artprian-2-5d-animation/SKILL.md`.

## Lisensi

MIT, lihat `LICENSE`.
