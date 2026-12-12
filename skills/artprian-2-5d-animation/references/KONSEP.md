# KONSEP — "Seluruh Manusia di Satu Gedung" (contoh)

**Format:** 9:16, 1080×1920, 24 fps, VO 90,74 dtk (`vo/vo.wav`), Three.js penuh.
**Gaya:** karakter 2D badan tongkat ber-outline tebal (gaya stickman kartun) di dalam set 3D toon/cel-shaded.
Gaya ini dibuat sendiri: stickman kartun di set 3D toon.
**Brand:** logo opsional (tambahkan sendiri). **Tanpa musik**: ambience + SFX saja.

## Gagasan inti
Gedung balok raksasa yang **lebih lebar daripada tingginya**. Tinggi 2,5 km (830 lantai × 3 m), tapak ±10 × 10 km
(10 juta orang per lantai ≈ 10 m²/orang), sampai menutup cakrawala. Hiperbola ada di **skala dan sudut kamera**,
bukan di wajah. Angka di layar selalu persis naskah.

## Tokoh
- **"Kamu"**: satu-satunya tokoh unik (pilih 1 dari 3 konsep di `chars/sheet_hero.png`). Ekspresinya jelas dan
  sedikit di atas stickman kartun biasa, tapi tetap wajar: santai, kaget, panik, gerah, bingung, lega.
- **Kerumunan**: 6 desain persis (2 pria, 2 wanita, 2 anak). Warna baju diacak per orang, fase langkah diacak,
  skala ±6 %. Dirender sebagai sprite instanced (puluhan ribu sekaligus).

## Palet per babak
| Babak | Waktu | Palet |
|---|---|---|
| 1. Hook & skala | 0–21 | golden hour oranye-pink, bayangan gedung teal, lautan baju warna-warni |
| 2. Lantai 612 & koridor | 21–40 | neon kuning-mustard, dinding teal, karpet merah bata |
| 3. Panas | 40–58 | bergeser ke oranye-merah, mode thermal |
| 4. Pendingin → padam | 58–68 | biru dingin, lalu gelap pekat + merah darurat |
| 5. Tangga darurat | 68–90,7 | merah darurat kontras keras, senter putih |

## Transisi (cepat, didramatisir, tetap mulus)
6–12 frame, selalu ber-easing + motion blur + SFX whoosh/hit. Tidak ada potong keras tanpa gerak, kecuali
smash cut ke hitam saat listrik padam. Jenisnya: crash dive, whip tilt/pan, terbang tembus jendela/pintu,
match cut objek (tetes keringat → bola lampu), crash zoom out, dolly zoom (vertigo), camera shake.
Tempo: hook 1–2 dtk/shot, sisanya 2–3 dtk.

## Tiga puncak
1. **Hook** 0–4,3: dari ketinggian orbit rendah, sungai puluhan ribu manusia mengalir ke balok raksasa.
2. **Listrik padam** 63,3–66: lampu gedung padam berantai lantai demi lantai.
3. **Tangga darurat** 76,9–90,7: vertigo ke tangga spiral tanpa dasar yang penuh manusia.

## Caption
Satu kata per kemunculan, putih polos, **tanpa stroke/shadow**, posisi ±70 % tinggi frame. Teks dari naskah
(ASR salah dengar "labu pijar" → tetap "lampu pijar"). Area caption dijaga cukup gelap lewat komposisi shot.

## Audio (tanpa musik)
VO +3,5 dB tanpa soft-clip. Ambience: angin ketinggian, dengung kerumunan, hum AC, gema tangga.
SFX: whoosh tiap transisi, bass hit di puncak, power-down, lift tersentak, langkah lari, napas.
Master ±−14 LUFS (Shorts), TP ≤ −1,5.

## Pertanyaan terbuka
- Bumper channel: dipasang atau tidak untuk Shorts? (default: tanpa)
