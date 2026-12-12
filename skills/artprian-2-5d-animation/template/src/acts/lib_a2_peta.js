// lib_a2_peta.js — garis batas DKI Jakarta (daratan, tanpa Kep. Seribu) bergaya IKON + ikon Monas.
// Koordinat (bujur, lintang) disederhanakan dari peta administrasi: pantai utara hampir lurus,
// badan melebar timur-barat, sisi selatan membulat dengan takik dangkal (bukan runcing).
// Sumbu x diregang SX supaya proporsi di layar jelas lebih lebar daripada tinggi.
import * as THREE from 'three';

const LL = [
  // pantai utara, barat -> timur (garis pantai lurus, bagian terlebar)
  [106.690, -6.108], [106.722, -6.104], [106.752, -6.108], [106.782, -6.103], [106.812, -6.107],
  [106.842, -6.102], [106.872, -6.106], [106.902, -6.101], [106.934, -6.105], [106.960, -6.100], [106.978, -6.104],
  // batas timur (Bekasi): bahu tegak dulu, baru miring ke dalam di bawah
  [106.980, -6.150], [106.976, -6.200], [106.966, -6.245], [106.954, -6.290], [106.940, -6.328],
  // batas selatan (Depok): bergelombang, lebar ±70% pantai utara
  [106.914, -6.346], [106.888, -6.334], [106.864, -6.352], [106.840, -6.342],
  [106.814, -6.356], [106.788, -6.344], [106.764, -6.352], [106.740, -6.332],
  // batas barat (Tangerang): miring keluar, lalu tegak ke pantai
  [106.726, -6.292], [106.714, -6.244], [106.702, -6.196], [106.694, -6.148],
];



export const LL0 = [106.8305, -6.2225];
export const MONAS_LL = [106.8272, -6.1754];
const KX = 110670, KZ = 110570, SPAN = 0.285 * KX, SX = 1.14;

const proj = (ll, w) => { const s = w / SPAN; return { x: (ll[0] - LL0[0]) * KX * s * SX, z: -(ll[1] - LL0[1]) * KZ * s }; };
// titik garis batas (meter lokal, utara = -z); lebar hasil ≈ 1,14 × w, tinggi ≈ 0,87 × w
export function jakartaOutline(w) { return LL.map((ll) => proj(ll, w)); }
jakartaOutline.project = proj;

// ikon Monas: pelataran bertingkat lebar bertangga, tugu ramping tinggi & meruncing, kobaran emas bersudut
export function monasTex() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 1600;
  const g = cv.getContext('2d');
  g.lineJoin = 'miter'; g.miterLimit = 3; g.lineCap = 'butt'; g.lineWidth = 18; g.strokeStyle = '#1b1820';
  const poly = (pts, fill) => {
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath(); g.fillStyle = fill; g.fill(); g.stroke();
  };
  // pelataran bertingkat: lebar, rendah, tepi bertangga jelas sebagai siluet
  poly([[24, 1560], [488, 1560], [466, 1478], [46, 1478]], '#ffffff');
  poly([[70, 1478], [442, 1478], [424, 1404], [88, 1404]], '#efe8dc');
  poly([[124, 1404], [388, 1404], [372, 1336], [140, 1336]], '#ffffff');
  // tugu: ramping (kelangsingan ±8:1) dan meruncing ke atas
  poly([[204, 1336], [308, 1336], [282, 470], [230, 470]], '#ffffff');
  // cawan puncak
  poly([[176, 472], [336, 472], [306, 404], [206, 404]], '#efe8dc');
  // kobaran emas bersudut, besar, menempel penuh di lebar cawan (tanpa leher)
  poly([[206, 406], [150, 318], [206, 252], [172, 160], [248, 70], [268, 170], [330, 128], [362, 258], [306, 322], [306, 406]], '#e8a21a');
  poly([[246, 402], [220, 312], [262, 242], [244, 164], [288, 216], [312, 178], [318, 282], [288, 338], [288, 402]], '#ffc93c');
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.NoColorSpace; tx.anisotropy = 8; tx.needsUpdate = true;
  return tx;
}
