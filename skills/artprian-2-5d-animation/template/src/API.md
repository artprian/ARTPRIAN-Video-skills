# API KIT — template artprian-2-5d-animation (WAJIB dibaca agent babak)

Video Shorts 9:16, 1080×1920, 24 fps, 90,74 dtk, full Three.js r187, render GPU (Chromium D3D11).
Gaya: karakter 2D badan tongkat ber-outline tebal (gaya stickman kartun) di dalam set 3D toon.
Tonton dulu `out/GEDUNG_hook_v3.mp4` / lembar `tmp/sheet_hook3.jpg` = patokan mutu & gaya (babak a1).

## File yang BOLEH kamu ubah
- HANYA `src/acts/aN_*.js` milikmu + file baru `src/acts/lib_aN_*.js` milikmu + `audio/events_aN.json`
  + folder kerjamu `tmp/aN_*` dan `out/acts/aN/` + `audio/sfx_src/<nama_baru>/` (ekstrak SFX baru).
- DILARANG mengedit: `src/main.js, world.js, crowd.js, cam.js, atlas.js, kit.js, chars/charlib.js, render.js, tools/*`,
  dan file babak lain. Butuh perubahan kit? Tulis versi lokal di lib_aN milikmu, atau laporkan di hasil akhir.
- Jangan pakai `rm -rf` pada path dengan variabel/glob; pakai folder baru bila perlu output bersih.

## Bentuk modul babak
```js
export const T0 = <dtk>, T1 = <dtk>;
export async function create(ctx) {           // ctx = {atlas, atlasPanic, renderer, W, H, FPS, heroTex(kind,opt)}
  const scene = new THREE.Scene();
  ...
  return {
    t0: T0, t1: T1, scene,
    blendIn: 0.3,                 // opsional: crossfade dengan babak sebelumnya selama [T0, T0+blendIn]
    shutter: (t) => 0.5,          // opsional: shutter motion blur (0.5 = 180°). Pendekkan bila orang harus terbaca
    groundY: 0,                   // opsional: tinggi lantai acuan (untuk estimasi blur translasi)
    frame(t, camera) {...},       // WAJIB deterministik (fungsi murni t). Set kamera + animasi. Dipanggil BANYAK kali per frame (sub-frame blur)
    post(t) { return {sat, fade, flash, tint:[r,g,b], tintAmt, vig, contrast}; },  // opsional, default {1.12,0,0,[1,1,1],0,0.2,1.06}
    labels(t, camera, W, H) { return [{text, x, y, size, op, scale}]; },             // opsional, label DOM (px), size = fraksi lebar
  };
}
```
- `frame(t)` harus valid untuk t ∈ [T0, T1 + 0.5] (babak berikutnya bisa crossfade dengan babakmu).
- Jangan simpan state antar-panggilan frame (motion blur memanggil t maju-mundur).
- Kamera: `camera` PerspectiveCamera bersama; set posisi/rotasi/fov tiap frame (pakai `camPath`/`applyCam`).

## Modul kit
- `world.js`: `buildWorld(scene, hide={s,v0,v1}, plazaHideX)` → dunia eksterior lengkap (langit senja, tanah, gedung balok
  10×10 km tinggi 2500 m, fasad depan z=+5000, 15 gerbang, 15 sungai manusia, plaza berkarpet orang, rumah/pohon, awan,
  angka lantai di fasad, tulisan atap). `B={half:5000,h:2500,floors:830,floorH:3.012}`, `SUN`, `GATES`, `FOG`, `fogUniforms()`.
  `W.update(t)` animasi pita & plaza. Material gedung punya uniform `uBlackout` (0..1 jendela gelap) & `uHeat` (0..1 membara).
- `crowd.js` (kerumunan GPU, ratusan ribu ringan): `pathCrowd(atlas, stream, vmin, vmax, lebar, kepadatan)`,
  `plazaCrowd(atlas, x0, x1, zBelakang, zGerbang, kepadatan)`, `staticCrowd(atlas, [{x,y,z,yaw,d?,shirt?,s?}], seed, walk)`
  (berdiri/berdesakan di posisi bebas: koridor, lobi lift, tangga; y boleh ≠0). `.mesh` → `scene.add`.
  `.update(t, heroPos?, clearLine?)` WAJIB dipanggil di frame(). `.mat.uniforms.uWalk` (0 diam .. 1 langkah).
  yaw = arah hadap (0 = +z). Pakai `ctx.atlasPanic` untuk wajah cemas/keringat (babak panas & tangga).
  6 desain: d=0 pria kemeja, 1 pria topi, 2 wanita dress, 3 wanita jaket, 4 anak mangkok, 5 anak kuncir. Warna baju diacak otomatis.
- `ctx.heroTex(kind, opt)` → tekstur tokoh utama "Kacang Alis" (kepala kacang, alis nyambung, kacamata bulat, hoodie teal):
  kind = `'santai'|'kaget'|'panik'|'gerah'|'bingung'|'lega'` (depan), opt `{pose:'down'|'hips'|'up'|'cheeks'|'fan'|'scratch', eye:{py,px,...}}`;
  `'back'` (belakang); `'side'` opt `{stride:-1..1, swing:-1..1, expr:'santai'|'panik'|'gerah', run:true}` (menghadap kanan; cermin = scale.x -1).
  Animasi jalan/lari = ganti tekstur per fase (siapkan 4 fase stride ±0.6/±0.2 di awal create, simpan di array).
- `kit.js`: `toonMat({color, light, emissive, emissiveAmt, fog})`, `inkOutline(mesh, width)` (garis tinta kartun untuk props 3D —
  WAJIB untuk props interior supaya gaya kartun), `heroSprite(tex, h)` (+ `.setTex`, `.faceCam(camera)`), `setUniformAll(root, name, v)`,
  `toScreen(vec3, camera, W, H)`, `pop(t, t0, t1)` (animasi label muncul), `ease`, `seg`.
- `cam.js`: `camPath(keys)` keys `{t, p:[x,y,z], look:[x,y,z] | yaw,pitch, fov, roll}` (yaw 0 = menghadap −z, 180 = +z; pitch + = mendongak),
  `shake(t, amp)`, `applyCam(camera, c, shakeArr)`.
- `atlas.js`: `paintTex(lines, {w,h,size})` (teks dicat putih), `cloudTex(seed)`.
- `gerak.js` (PUSTAKA GERAK TERBUKTI — pakai ini sebelum menurunkan gerak kamera sendiri):
  `rushMasuk` (melesat rendah di atas kerumunan, fov 74→52), `tarikMundurReveal` (mundur+naik, reveal skala),
  `terjunKeWajah` (terjun → whip 180° → rem di wajah), `roketNaik` (menyusur fasad, pitch 46→4),
  `crashZoomOut` (mundur jauh, FOV DIKUNCI), `whipGanti` (transisi tanpa potong keras),
  plus `shakeSpike`, `shakeDecay`, `shutterPendek`. Semua mengembalikan array key untuk `camPath()` —
  tempel di `t0` yang kamu mau, ganti koordinat sesuai duniamu, JANGAN ubah ritme/kurva fov-nya.
- Shader kustom: sertakan `#include <common>`+`<logdepthbuf_pars_vertex>`/`<logdepthbuf_vertex>` dan `<logdepthbuf_pars_fragment>`/`<logdepthbuf_fragment>`
  (renderer pakai logarithmic depth). Warna = nilai tampilan langsung (output LinearSRGB, tekstur NoColorSpace).

## Aturan gaya (keputusan pengguna — jangan dilanggar)
1. Hook & visual harus "keren dan hook": kamera selalu bergerak, transisi cepat dan didramatisir tapi MULUS (gerak kamera ber-easing,
   whip/crash zoom/tembus objek/match cut + motion blur). Tidak ada potong keras tanpa gerak (kecuali smash cut padam di a4).
   Tempo: ganti shot/aksi tiap ±2–2,5 dtk. Hiperbola ada di SKALA & SUDUT KAMERA, bukan di wajah.
2. Ekspresi tokoh: sedikit di atas gaya stickman kartun biasa, wajar. DILARANG: mata keluar rongga, rahang jatuh, impact frame, smear frame, asap telinga, keringat air terjun.
3. Teks layar: PUTIH polos, TANPA stroke/outline huruf, TANPA shadow/glow (label, angka, papan). Font sudah 'Cap' (Montserrat ExtraBold).
4. Caption kata per kata otomatis di ±70 % tinggi frame (y ≈ 1344 px). Jaga area y 1200–1500 px cukup GELAP/sedang supaya caption putih terbaca
   (atur framing, jangan efek teks). Label angka jangan di y 1150–1550 px.
5. Angka layar PERSIS naskah, tanpa counter angka antara (angka langsung final; meteran/termometer naik boleh, tulisan angkanya final).
6. Tokoh utama satu-satunya karakter unik; kerumunan hanya 6 desain atlas.
7. Frame pertama tiap shot harus sudah bermakna (tidak kosong). Subjek jelas & terang, jangan grading gelap kecuali momen padam/tangga.
   **Subjek harus terbaca sebagai BENDA NYATA, bukan pola abstrak.** Tiga kesalahan yang berulang dan langsung ditolak:
   kamera menempel objek besar sampai yang terlihat hanya tekstur berulang (fasad jadi seperti statik TV);
   kamera tepat di poros objek simetris (lorong/tangga jadi kaleidoskop); kerumunan dari ketinggian jadi titik seperti konfeti.
   Uji sendiri: tutup caption, lihat satu still 2 detik — kalau kamu tidak bisa menyebut "ini apa", frame itu gagal walau cantik.
8. Palet per babak: a2 golden hour (oranye-pink, teal); a3 neon kuning-mustard + dinding teal + karpet merah bata; a4 oranye→merah,
   thermal, lalu biru dingin, lalu gelap + merah darurat; a5 merah darurat kontras + senter putih.
9. Semua kerja GPU. Render pakai `node render.js` (sudah flag GPU). Jangan pasang paket apa pun.

## Alur kerja wajib
0. **Hook ditentukan lebih dulu, lewat 3 opsi BERGAMBAR.** Sebelum membangun babak apa pun, sesi utama
   mengajukan 3 opsi hook: tiap opsi 1 kalimat + 1 still yang benar-benar dirender (`Q='&scale=0.5' MB=0`).
   Pengguna memilih dari GAMBAR, bukan dari tulisan — konsep yang dijelaskan dengan kata-kata adalah
   sumber kesalahan termahal di proyek ini. Turunkan hook dari naskah: benda/angka terbesar di naskah ->
   satu gambar yang mustahil dilihat di dunia nyata -> kamera DI DALAM-nya -> detik pertama sudah bergerak.
1. Baca: `plan/KONSEP.md`, `plan/SHOTLIST.md`, `vo/words.json` (waktu kata), `src/acts/a1_hook.js` (contoh babak lengkap), file kit di atas.
2. **GERBANG STILLS — WAJIB, tidak boleh dilewati.** Render penuh DILARANG sebelum langkah ini lulus.
   Alasannya: render penuh yang ditolak membuang GPU DAN token review dua kali. Tangkap kesalahan saat masih stills.
   a. `ACTS=aN Q='&scale=0.5' MB=0 FRAMES=f1,f2,... node render.js tmp/aN_st1` — satu still KUNCI per shot
      (frame paling mewakili shot itu), plus rapat di sekitar transisi.
   b. `python tools/lint.py --acts aN --stills tmp/aN_st1` — **nol FAIL wajib**. Alat ini menilai aturan
      yang bisa diukur mesin (teks ber-stroke/shadow, angka tidak sesuai naskah, label di zona caption,
      caption putih di atas latar terang, frame rata/kosong). WARN boleh lanjut, tapi lihat frame-nya dulu.
   c. `python tools/sheet.py tmp/aN_st1 tmp/aN_sheet1.jpg 8 270` lalu LIHAT lembarnya (Read) — nilai yang
      TIDAK bisa diukur mesin: komposisi, keterbacaan subjek, gaya konsisten dengan a1, tempo.
   d. Perbaiki, ulangi a–c. Baru setelah lint bersih dan lembar stills kamu sendiri anggap layak, lanjut ke 3.
3. Render penuh babakmu: `ACTS=aN node render.js out/acts/aN <f0> <f1>` (f = round(t*24)); FORCE=1 untuk render ulang.
   Lalu `python tools/qa_frames.py out/acts/aN` (YAVG + frame beku; YAVG rata < 45 = babak kegelapan, perbaiki grading)
   dan lembar QA tiap 6 frame — periksa sekali lagi motion blur dan transisi.
   **Jalankan `lint.py --stills` LAGI di hasil render penuh**: stills MB=0 menipu untuk cek caption
   (motion blur membuat latar di sekitar huruf lebih terang, frame yang lolos tanpa blur bisa FAIL dengan blur).
   Perbaikan kecil: render ulang RENTANG frame-nya saja, jangan seluruh babak.
4. SFX: tulis `audio/events_aN.json` = `{"events":[{"f":"<folder>/<file>.wav","peak":<dtk video>,"at":<dtk puncak di file>,"db":<gain>}],"beds":[{"f":..,"src_ss":..,"t0":..,"t1":..,"db":..,"fi":..,"fo":..}]}`.
   File relatif ke `audio/sfx_src/`. Yang sudah ada: swoosh/Swoosh 1–8.wav (puncak ±0,18–0,36), soft-whoosh/soft whoosh.wav (0,53),
   cinematic-boom/Cinematic Boom 1.wav (0,22) & 2.wav (0,57) (keras: −15..−19 dB), pop-ui-select/Pop UI Select.wav (0,01),
   countryside-ambience (angin), hong-kong (lalu lintas + klakson; hindari). SFX lain di folder SFX milikmu
   dan folder musik milikmu (yang bukan musik: steam-hiss, riser, dry-ice-release, mechanical-button-click,
   fast-diesel-pump-motor, robot-servo, fire-crackling, footsteps-walking-on-mud, quiet-room-tone, dll) → unzip ke `audio/sfx_src/<nama>/`
   (JANGAN ubah file di E:). Ukur puncak 'at' dengan decode ffmpeg (numpy envelope). Musik latar diurus sesi utama (jangan tambah musik).
   Level: whoosh −8..−12 dB, hit −15..−19, ambience/bed −18..−24. Jangan ada SFX yang menenggelamkan VO.
5. Laporan akhir (singkat): rentang frame yang dirender, daftar shot + transisi yang dibuat, path lembar QA terakhir, event SFX,
   hal yang belum sempurna / butuh perubahan kit.
