---
name: artprian-2-5d-animation
description: "Video Shorts 9:16 (1080x1920, 24 fps) bergaya 'skala mustahil': tokoh 2D badan tongkat ber-outline tebal di dalam set 3D toon, full Three.js, render deterministik lewat Chromium GPU + NVENC. Pakai saat pengguna minta Shorts/animasi 3D bergaya Gedung Manusia, stickman kartun, kerumunan sprite puluhan ribu, kamera dramatis (crash dive, whip, fly-through), atau menyebut skill ini. Berisi kit Three.js siap pakai, pustaka gerak kamera, tokoh 'Kacang Alis' + kerumunan 6 desain, dan skrip lint/QA/mix/encode."
---

# Artprian-2.5D animation (Shorts 9:16, Three.js)

Kit dari proyek "Seluruh Manusia di Satu Gedung" (Shorts 90,75 dtk). Gaya: tokoh 2D badan tongkat di dalam set 3D cel-shaded. Prinsip utamanya: skala, kamera, dan keterbacaan.

## Isi
- `template/` = kerangka proyek: `index.html`, `render.js`, `package.json`, `src/` (main, world, crowd, cam, kit, atlas, gerak, `acts/` babak contoh), `chars/charlib.js` (tokoh "Kacang Alis" + 6 desain kerumunan) + lembar desain PNG.
- `scripts/` = alat: `lint.py` (gerbang sebelum render), `qa_frames.py`, `sheet.py`, `transcribe.py`, `mix.py`, `mix_final.py`, `encode.py`, `assemble.py`, `char_sheets.py`.
- `references/` = `KONSEP.md` dan `SHOTLIST.md` proyek asli sebagai contoh format (bukan untuk disalin isinya).
- `template/src/API.md` = kontrak modul babak. BACA dulu sebelum menulis babak.

## Memulai proyek
1. Salin `template/` ke folder proyek baru, dan `scripts/` ke `<proyek>/tools/`. Taruh `vo/vo.wav` dan jalankan `python tools/transcribe.py` (butuh faster-whisper, CUDA) -> `vo/words.json`.
2. `npm i` (three r187 + playwright), lalu `npx playwright install chromium`. Opsional: `fonts/Montserrat-ExtraBold.ttf` (OFL). Logo/bumper: tambahkan sendiri di `index.html`.
3. Tulis `plan/KONSEP.md` (gagasan, tokoh, palet per babak, transisi) SEBELUM `plan/SHOTLIST.md`. Konsep lahir dari naskah, bukan salinan proyek lama. Hiperbola ada di skala dan sudut kamera, bukan di wajah. Angka di layar persis naskah.
4. Babak = `src/acts/aN_*.js` mengikuti API.md. `frame(t)` murni deterministik.

## Alur kerja
1. **Stills dulu**: render 1 still kunci per shot (`FRAMES=... node render.js tmp/stills`), jalankan `python tools/lint.py --stills tmp/stills`, nol FAIL, baru lihat lembar kontak besar (3-4 kolom), baru render penuh.
2. Render GPU: `node render.js out/frames`. Cek baris `[gpu]` (SwiftShader = jatuh ke CPU, salah). `MB=0` preview cepat, `Q='&scale=0.5'` setengah resolusi, `ACTS=a3` satu babak.
3. `python tools/qa_frames.py out/frames` (gelap/putih/beku/lubang frame). Ukur kegelapan dengan angka, bukan mata.
4. Audio: `tools/mix.py` (events.json) lalu `mix_final.py`, master -14 LUFS, TP <= -1.5. Encode: `tools/encode.py` (NVENC; `VENC=x264` paksa CPU).

## Pelajaran mahal (wajib)
1. **Crossfade antar-babak tidak terbentuk bila babak dirender sendirian** (`ACTS=aN` hanya memuat 1 babak). Setelah semua babak diterima, render ulang frame perbatasan dengan dua babak (`ACTS=aN,aN+1`) lalu salin. Kalau lupa, sambungan jadi potong keras.
2. **Adegan indah tapi tidak terbaca**: kamera menempel objek besar, kamera tepat di tengah objek simetris (kaleidoskop), kerumunan dari ketinggian jadi konfeti. Tulis di brief: subjek harus terbaca sebagai benda nyata, bukan pola.
3. **Ukur kegelapan** lewat YAVG: babak normal 87-125; grading kontras tinggi memotong bayangan jadi hitam.
4. **Motion blur membuat orang jadi coretan**: penyebabnya jarak tempuh kamera per frame. Pindahkan perpindahan besar ke dalam whip yang memang blur; pendekkan `shutter` bila orang harus terbaca.
5. Lembar kontak kecil menyembunyikan cacat: lihat frame besar sebelum menerima babak.
6. Caption putih polos tanpa stroke/shadow; label jangan di zona caption (y 1150-1550); caption di atas latar terang gagal terbaca (lint menangkapnya).
7. Jangan pakai shake pada shot dekat permukaan bertekstur garis.
8. Pakai `src/gerak.js` (rushMasuk, tarikMundurReveal, terjunKeWajah, roketNaik, crashZoomOut, whipGanti) sebelum menurunkan gerak kamera baru.

## Batasan
- Ekspresi tokoh sedikit di atas stickman kartun biasa, jangan berlebihan (mata keluar rongga, impact frame, smear = ditolak).
- Default Windows + Chromium D3D11 (`--use-angle=d3d11`); di OS lain ganti flag ANGLE di `render.js`.
- Versi bahasa lain: time-warp adegan versi pertama (peta waktu monoton di `main.js`), jangan bangun ulang. Caption bisa jatuh di latar terang, redam gambar per jendela waktu, bukan efek teks.
