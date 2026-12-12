// atlas.js — SVG karakter (chars/charlib.js) -> canvas -> tekstur.
// Atlas kerumunan: 6 baris desain x 6 kolom [depan, belakang, samping0..3 (siklus jalan)].
// Baju digambar MAGENTA murni (#ff00ff) = kunci warna; shader crowd mengganti dengan warna acak per orang.
import * as THREE from 'three';
import { crowd, hero, heroBack, heroSide } from '../chars/charlib.js';

export const DESIGNS = ['M1', 'M2', 'W1', 'W2', 'K1', 'K2'];
export const CELL_W = 384, CELL_H = 768, COLS = 6, ROWS = 6;
const KEY = '#ff00ff';
const STRIDES = [0.55, 0.15, -0.55, -0.15];
const SWINGS = [-0.7, -0.2, 0.7, 0.2];

async function svgImg(svg) {
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  return img;
}

function tex(canvas, mip = true) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = mip;
  t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export async function buildCrowdAtlas(mood = 'normal') {
  const cv = document.createElement('canvas');
  cv.width = CELL_W * COLS; cv.height = CELL_H * ROWS;
  const g = cv.getContext('2d');
  for (let r = 0; r < ROWS; r++) {
    const k = DESIGNS[r];
    const cells = [crowd(k, 'front', KEY, { mood }), crowd(k, 'back', KEY, { mood })];
    for (let i = 0; i < 4; i++) cells.push(crowd(k, 'side', KEY, { stride: STRIDES[i], swing: SWINGS[i], mood }));
    for (let c = 0; c < COLS; c++) {
      const img = await svgImg(cells[c]);
      g.drawImage(img, c * CELL_W, r * CELL_H, CELL_W, CELL_H);
    }
  }
  return tex(cv);
}

// tekstur tokoh utama (Kacang Alis = 'B'), resolusi tinggi untuk close-up
export async function buildHeroTex(kind, opt = {}) {
  const svg = kind === 'back' ? heroBack('B') : kind === 'side' ? heroSide('B', opt) : hero('B', kind, opt);
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 2048;
  cv.getContext('2d').drawImage(await svgImg(svg), 0, 0, 1024, 2048);
  return tex(cv);
}

// tekstur teks dicat (angka lantai di fasad, tulisan di atap). Putih polos tanpa stroke/shadow.
export function paintTex(lines, { w = 2048, h = 512, size = 300, color = '#ffffff', font = 'Cap', weight = '800' } = {}) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d');
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
  const L = Array.isArray(lines) ? lines : [lines];
  L.forEach((s, i) => {
    const sz = Array.isArray(size) ? size[i] : size;
    g.font = `${weight} ${sz}px ${font}`;
    g.fillText(s, w / 2, h * (i + 0.5) / L.length);
  });
  return tex(cv);
}

// awan kartun: gumpalan putih, bawah merah muda (cahaya senja), garis tinta tipis
export function cloudTex(seed = 1) {
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 512;
  const g = cv.getContext('2d');
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const blobs = [];
  for (let i = 0; i < 9; i++) {
    const x = 180 + rnd() * 660, y = 300 - Math.sin(((x - 180) / 660) * Math.PI) * (90 + rnd() * 70);
    blobs.push([x, y, 70 + rnd() * 80]);
  }
  blobs.push([150, 360, 70], [880, 360, 70]);
  const path = () => { g.beginPath(); for (const [x, y, r] of blobs) { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); } g.rect(150, 330, 730, 80); };
  g.save(); g.lineWidth = 16; g.strokeStyle = 'rgba(70,40,80,0.55)'; path(); g.stroke(); g.restore();
  const grd = g.createLinearGradient(0, 120, 0, 420);
  grd.addColorStop(0, '#fffaf4'); grd.addColorStop(0.55, '#ffe1d6'); grd.addColorStop(1, '#f2a6b4');
  g.fillStyle = grd; path(); g.fill();
  return tex(cv);
}
