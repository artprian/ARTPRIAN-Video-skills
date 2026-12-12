// gerak.js — PUSTAKA GERAK TERBUKTI (bukan adegan, hanya gerak kamera yang sudah lolos ACC).
//
// Semua fungsi mengembalikan ARRAY KEY untuk camPath(), ditempel di waktu `t0` yang kamu mau:
//     const cam = camPath([ ...rushMasuk({ t0: 0, target: [0,0,Z+260] }), ...crashZoomOut({ t0: 9.5, ... }) ]);
// Angka di sini adalah PROPORSI yang terbukti (durasi, kurva fov, roll, pitch), BUKAN koordinat ajaib.
// Ganti posisi sesuai duniamu; jangan ganti ritmenya kecuali ada alasan.
//
// Kenapa pustaka ini ada: menurunkan gerak kamera dari nol itu mahal (banyak percobaan + review),
// padahal gerak yang bikin video terasa "mahal" cuma segelintir dan sudah terbukti. Salin, isi ulang.
//
// Catatan motion blur: perpindahan kamera yang jauh per frame membuat orang jadi coretan.
// Taruh perpindahan besar di dalam whip (yang memang blur), dan pendekkan shutter saat orang harus terbaca.

import * as THREE from 'three';

// ---------------------------------------------------------------- 1. RUSH MASUK (pembuka)
// Melesat rendah di atas kerumunan menuju subjek. Pembuka paling kuat: penonton langsung "di dalam" adegan.
// Kuncinya fov menyempit 74->52 sambil roll kembali ke 0: terasa mengunci target, bukan sekadar maju.
export function rushMasuk({ t0 = 0, dur = 1.0, from, to, mid, yaw = 0 }) {
  return [
    { t: t0, p: from, yaw, pitch: -8, fov: 74, roll: -6 },
    { t: t0 + dur * 0.5, p: mid, yaw, pitch: -4, fov: 64, roll: -3 },
    { t: t0 + dur, p: to, yaw, pitch: 8, fov: 52, roll: 0 },
  ];
}

// ---------------------------------------------------------------- 2. TARIK MUNDUR REVEAL (skala)
// Mundur + naik keras sambil tetap melihat titik yang sama. Dipakai untuk "ternyata sebesar ini".
// Jarak naik tiap langkah dilipatgandakan (280 -> 1180 -> 1650) supaya terasa makin cepat, bukan rata.
export function tarikMundurReveal({ t0, dur = 1.05, look, x = 0, z0, naik = [280, 1180, 1650], mundur = [720, 3400, 4800] }) {
  const f = [66, 62, 60];
  return naik.map((y, i) => ({
    t: t0 + dur * [0.0, 0.54, 1.0][i],
    p: [x - [60, 480, 700][i], y, z0 + mundur[i]],
    look: [look[0], look[1] + [0, 150, 300][i], look[2] + [0, 0, 400][i]],
    fov: f[i], roll: [5, 2, 0][i],
  }));
}

// ---------------------------------------------------------------- 3. TERJUN KE WAJAH (whip + rem)
// Turun dari ketinggian ke permukaan tanah, whip 180 derajat, lalu REM di wajah tokoh.
// Rem-nya penting: 0,17 dtk terakhir hampir tidak bergerak (1.46 -> 1.44 m) supaya ekspresi sempat terbaca.
// Pasangkan dengan shakeSpike(t, tRem) dan shutter pendek setelah rem.
export function terjunKeWajah({ t0, hx, hz, tinggi = 240, dur = 1.2 }) {
  const k = (f) => t0 + dur * f;
  return [
    { t: k(0.00), p: [hx - 30, tinggi, hz + 650], look: [hx, 0, hz + 60], fov: 62, roll: -4 },
    { t: k(0.20), p: [hx - 3, 5, hz - 5], yaw: 0, pitch: -8, fov: 62 },
    { t: k(0.33), p: [hx + 0.5, 1.6, hz - 3.4], yaw: 120, pitch: -2, fov: 50 },   // whip
    { t: k(0.47), p: [hx, 1.46, hz - 1.95], yaw: 180, pitch: -10, fov: 46 },      // mendarat di wajah
    { t: k(1.00), p: [hx, 1.44, hz - 1.70], yaw: 180, pitch: -10, fov: 43 },      // rem: nyaris diam
  ];
}

// ---------------------------------------------------------------- 4. ROKET NAIK (menyusur permukaan tinggi)
// Naik menyusur fasad/tebing/dinding. Rahasianya pitch TURUN pelan (46 -> 4) sambil terus naik:
// kamera mendongak di bawah lalu meluruskan diri di puncak, jadi puncaknya terasa "sampai", bukan terpotong.
// Roll goyang kecil (-6 -> -10 -> +3) bikin gerak terasa organik, bukan rel lift.
export function roketNaik({ t0, dur = 3.3, x, z, y0 = 6, y1 = 2300, yaw = 358 }) {
  const ys = [y0, 200, 900, 1660, 1990, y1];
  const pit = [46, 52, 62, 48, 22, 4], fv = [62, 66, 72, 68, 64, 60], rl = [-6, -10, -4, 3, 0, 0];
  const fr = [0.00, 0.17, 0.40, 0.60, 0.70, 1.00];
  return ys.map((y, i) => ({ t: t0 + dur * fr[i], p: [x, y, z], yaw, pitch: pit[i], fov: fv[i], roll: rl[i] }));
}

// ---------------------------------------------------------------- 5. CRASH ZOOM OUT (penutup skala)
// Melesat mundur jauh ke tampak lebar. FOV DIKUNCI (jangan diubah) — yang bergerak posisi, bukan lensa;
// kalau fov ikut melebar, hasilnya terasa seperti zoom murahan, bukan kamera yang benar-benar mundur.
export function crashZoomOut({ t0, dur = 2.6, from, to, look, fov = 58 }) {
  const lerp = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
  // waktu 0 / 0,58 / 1 tapi jarak 0 / 0,62 / 1: sedikit di depan waktunya = terasa menghentak di awal
  const kunci = [[0.00, 0.00], [0.58, 0.62], [1.00, 1.00]];
  return kunci.map(([ft, fp]) => ({ t: t0 + dur * ft, p: lerp(from, to, fp), look, fov }));
}

// ---------------------------------------------------------------- 6. WHIP GANTI ADEGAN
// Transisi antar-shot tanpa potong keras: putar cepat 100-140 derajat, blur menutupi pergantian isi.
// Pakai saat butuh pindah tempat jauh. Motion blur kit otomatis menaikkan sub-frame di sini.
export function whipGanti({ t0, dur = 0.26, p, yawDari, yawKe, pitch = 0, fov = 52 }) {
  return [
    { t: t0, p, yaw: yawDari, pitch, fov },
    { t: t0 + dur * 0.5, p, yaw: (yawDari + yawKe) / 2, pitch, fov: fov * 0.92 },
    { t: t0 + dur, p, yaw: yawKe, pitch, fov },
  ];
}

// ---------------------------------------------------------------- helper
// Guncangan berpuncak: pakai di titik tabrakan/pendaratan/tembus awan. amp 0,03 halus .. 0,6 keras.
export function shakeSpike(t, puncak, amp = 0.5, lebar = 0.45) {
  return amp * Math.max(0, 1 - Math.abs(t - puncak) / lebar);
}
// Guncangan meredam: untuk sesaat SETELAH rem/benturan.
export function shakeDecay(t, mulai, amp = 0.05, laju = 9) {
  return t > mulai ? amp * Math.exp(-(t - mulai) * laju) : 0;
}
// Shutter pendek di rentang tertentu supaya orang/teks tetap terbaca saat kamera cepat.
// Pasang sebagai `shutter` babak: shutter: (t) => shutterPendek(t, 0.75, 1.05)
export function shutterPendek(t, t0, t1, normal = 0.5, pendek = 0.12) {
  return normal - (normal - pendek) * (1 - THREE.MathUtils.smoothstep(t, t0, t1));
}
