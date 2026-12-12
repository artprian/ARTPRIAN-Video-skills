// charlib.js — generator karakter 2D (SVG) untuk gedung_manusia_id.
// Satu sumber untuk lembar ACC (Tahap 1) DAN tekstur sprite Three.js (Tahap 2):
// SVG -> canvas -> texture atlas. Jangan pakai filter SVG berat (atlas dirender ribuan sel).
// Koordinat per karakter: viewBox 0 0 400 800, kaki di y≈770.

export const INK = '#1b1820';
export const SKIN = '#f8f4ec';
const SW = 7; // tebal outline

let _id = 0;
const uid = (p) => `${p}${++_id}`;

// ---------- bentuk kepala ----------
function headPath(type, cx, cy) {
  switch (type) {
    case 'egg':
      return `M${cx},${cy - 132} C${cx + 86},${cy - 132} ${cx + 113},${cy - 30} ${cx + 111},${cy + 22}
        C${cx + 109},${cy + 96} ${cx + 62},${cy + 122} ${cx},${cy + 122}
        C${cx - 62},${cy + 122} ${cx - 109},${cy + 96} ${cx - 111},${cy + 22}
        C${cx - 113},${cy - 30} ${cx - 86},${cy - 132} ${cx},${cy - 132} Z`;
    case 'bean':
      return `M${cx - 98},${cy - 62} C${cx - 70},${cy - 138} ${cx + 82},${cy - 140} ${cx + 112},${cy - 58}
        C${cx + 138},${cy + 12} ${cx + 104},${cy + 116} ${cx + 8},${cy + 118}
        C${cx - 46},${cy + 120} ${cx - 92},${cy + 96} ${cx - 100},${cy + 52}
        C${cx - 104},${cy + 24} ${cx - 86},${cy + 10} ${cx - 92},${cy - 8}
        C${cx - 98},${cy - 26} ${cx - 112},${cy - 36} ${cx - 98},${cy - 62} Z`;
    case 'square':
      return `M${cx - 112 + 76},${cy - 110} H${cx + 112 - 76} Q${cx + 112},${cy - 110} ${cx + 112},${cy - 110 + 76}
        V${cy + 106 - 76} Q${cx + 112},${cy + 106} ${cx + 112 - 76},${cy + 106} H${cx - 112 + 76}
        Q${cx - 112},${cy + 106} ${cx - 112},${cy + 106 - 76} V${cy - 110 + 76} Q${cx - 112},${cy - 110} ${cx - 112 + 76},${cy - 110} Z`;
    default: // round
      return `M${cx - 108},${cy} a108,108 0 1,0 216,0 a108,108 0 1,0 -216,0 Z`;
  }
}

// ---------- bagian wajah ----------
function eye(x, y, o) {
  // o: {rx, ry, p (pupil r), px, py (offset pupil), lid (0..1 kelopak atas), closed, smileClosed}
  if (o.closed) {
    // mata terpejam lengkung (lega): ∩
    return `<path d="M${x - o.rx},${y + 4} Q${x},${y - o.ry * 1.1} ${x + o.rx},${y + 4}" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
  }
  const id = uid('ec');
  let s = `<clipPath id="${id}"><ellipse cx="${x}" cy="${y}" rx="${o.rx}" ry="${o.ry}"/></clipPath>`;
  s += `<ellipse cx="${x}" cy="${y}" rx="${o.rx}" ry="${o.ry}" fill="#fff"/>`;
  s += `<g clip-path="url(#${id})">`;
  s += `<circle cx="${x + (o.px || 0)}" cy="${y + (o.py || 0)}" r="${o.p}" fill="${INK}"/>`;
  s += `<circle cx="${x + (o.px || 0) + o.p * 0.35}" cy="${y + (o.py || 0) - o.p * 0.4}" r="${Math.max(2, o.p * 0.28)}" fill="#fff"/>`;
  if (o.lid) {
    const ly = y - o.ry + 2 * o.ry * o.lid;
    s += `<rect x="${x - o.rx - 2}" y="${y - o.ry - 2}" width="${o.rx * 2 + 4}" height="${ly - (y - o.ry) + 2}" fill="${SKIN}"/>`;
    s += `<line x1="${x - o.rx}" y1="${ly}" x2="${x + o.rx}" y2="${ly}" stroke="${INK}" stroke-width="${SW - 1}"/>`;
  }
  s += `</g><ellipse cx="${x}" cy="${y}" rx="${o.rx}" ry="${o.ry}" fill="none" stroke="${INK}" stroke-width="${SW - 1}"/>`;
  return s;
}

function brow(x, y, ang, len, th = 9) {
  const a = (ang * Math.PI) / 180, dx = Math.cos(a) * len / 2, dy = Math.sin(a) * len / 2;
  return `<line x1="${x - dx}" y1="${y - dy}" x2="${x + dx}" y2="${y + dy}" stroke="${INK}" stroke-width="${th}" stroke-linecap="round"/>`;
}

function mouth(x, y, type, o = {}) {
  const dark = '#3b1622';
  switch (type) {
    case 'smile': return `<path d="M${x - 26},${y} Q${x},${y + 16} ${x + 26},${y - 2}" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
    case 'smirk': return `<path d="M${x - 24},${y + 4} Q${x + 2},${y + 10} ${x + 26},${y - 6}" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
    case 'O': return `<ellipse cx="${x}" cy="${y + 6}" rx="17" ry="23" fill="${dark}" stroke="${INK}" stroke-width="${SW - 1}"/>`;
    case 'small': return `<ellipse cx="${x}" cy="${y + 4}" rx="13" ry="9" fill="${dark}" stroke="${INK}" stroke-width="${SW - 2}"/>`;
    case 'wavy': return `<path d="M${x - 28},${y + 6} Q${x - 12},${y - 4} ${x + 2},${y + 3} T${x + 30},${y - 6}" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
    case 'grimace': {
      const w = 84, h = 32; let s = `<rect x="${x - w / 2}" y="${y - h / 2 + 4}" width="${w}" height="${h}" rx="14" fill="#fff" stroke="${INK}" stroke-width="${SW - 1}"/>`;
      s += `<line x1="${x - w / 2 + 4}" y1="${y + 4}" x2="${x + w / 2 - 4}" y2="${y + 4}" stroke="${INK}" stroke-width="4"/>`;
      for (const k of [-0.25, 0, 0.25]) s += `<line x1="${x + k * w}" y1="${y - h / 2 + 6}" x2="${x + k * w}" y2="${y + h / 2 + 2}" stroke="${INK}" stroke-width="4"/>`;
      return s;
    }
    case 'D': {
      let s = `<path d="M${x - 38},${y - 4} Q${x},${y} ${x + 38},${y - 4} Q${x + 30},${y + 42} ${x},${y + 42} Q${x - 30},${y + 42} ${x - 38},${y - 4} Z" fill="${dark}" stroke="${INK}" stroke-width="${SW - 1}" stroke-linejoin="round"/>`;
      s += `<path d="M${x - 18},${y + 34} Q${x},${y + 22} ${x + 18},${y + 34} Q${x},${y + 44} ${x - 18},${y + 34} Z" fill="#f07c8c"/>`;
      if (o.gap) s += `<rect x="${x - 17}" y="${y - 2}" width="14" height="13" rx="2" fill="#fff"/><rect x="${x + 3}" y="${y - 2}" width="14" height="13" rx="2" fill="#fff"/>`;
      return s;
    }
    default: return `<line x1="${x - 22}" y1="${y}" x2="${x + 22}" y2="${y}" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
  }
}

function sweat(x, y, s = 1) {
  return `<path transform="translate(${x},${y}) scale(${s})" d="M0,-18 C8,-6 13,2 13,9 A13,13 0 0,1 -13,9 C-13,2 -8,-6 0,-18 Z" fill="#9fdcff" stroke="${INK}" stroke-width="4"/>`;
}

// ---------- ekspresi tokoh utama ----------
// Level: sedikit di atas gaya stickman kartun biasa, tetap wajar (keputusan pengguna 2026-11-13).
export const EXPR = {
  santai: { eye: { rx: 21, ry: 25, p: 9, lid: 0.42 }, brow: [2, -2], browY: -44, mouth: 'smirk', pose: 'hips' },
  kaget: { eye: { rx: 28, ry: 33, p: 7 }, brow: [-14, 14], browY: -64, mouth: 'O', pose: 'up' },
  panik: { eye: { rx: 27, ry: 31, p: 7, px: 0, py: 2 }, brow: [-18, 18], browY: -54, mouth: 'grimace', pose: 'cheeks', sweat: 3 },
  gerah: { eye: { rx: 22, ry: 25, p: 9, lid: 0.55, py: 4 }, brow: [-10, 10], browY: -44, mouth: 'small', pose: 'fan', sweat: 2, flush: true },
  bingung: { eye: { rx: 22, ry: 26, p: 9, px: 7 }, brow: [-16, 6], browY: -50, browDY: [-12, 2], mouth: 'wavy', pose: 'scratch' },
  lega: { eye: { rx: 22, ry: 18, closed: true }, brow: [-6, 6], browY: -50, mouth: 'D', pose: 'down', blush: true },
};

// ---------- tubuh ----------
const LAYOUT = {
  adult: { cy: 205, tTop: 300, tBot: 525, feet: 768, tw: 124, scale: 1 },
  kid: { cy: 205, tTop: 300, tBot: 430, feet: 560, tw: 112, scale: 0.8 },
};

function torso(L, shirt, kind = 'tee', extra = {}) {
  const x0 = 200 - L.tw / 2, x1 = 200 + L.tw / 2, t = L.tTop, b = L.tBot;
  let bottom = b, flare = 8;
  if (kind === 'dress') { bottom = b + 95; flare = 34; }
  const d = `M${x0 + 18},${t} H${x1 - 18} Q${x1 + 2},${t} ${x1 + 2},${t + 26} L${x1 + flare},${bottom - 14}
    Q${x1 + flare},${bottom} ${x1 + flare - 16},${bottom} H${x0 - flare + 16} Q${x0 - flare},${bottom} ${x0 - flare},${bottom - 14}
    L${x0 - 2},${t + 26} Q${x0 - 2},${t} ${x0 + 18},${t} Z`;
  let s = '';
  const id = uid('tc');
  s += `<clipPath id="${id}"><path d="${d}"/></clipPath>`;
  s += `<path d="${d}" fill="${shirt}"/>`;
  s += `<g clip-path="url(#${id})">`;
  if (kind === 'stripe') for (let y = t + 30; y < bottom; y += 34) s += `<rect x="${x0 - 40}" y="${y}" width="${L.tw + 80}" height="14" fill="#fff" opacity="0.9"/>`;
  if (kind === 'jacket') {
    s += `<line x1="200" y1="${t}" x2="200" y2="${bottom}" stroke="${INK}" stroke-width="4"/>`;
    s += `<rect x="${x0 - 10}" y="${t}" width="${L.tw + 20}" height="22" fill="${extra.trim || '#fff'}" opacity="0.85"/>`;
  }
  if (kind === 'overall') {
    s += `<rect x="${x0 + 14}" y="${t + 50}" width="${L.tw - 28}" height="${bottom - t}" rx="10" fill="${extra.denim || '#3d6fb6'}" stroke="${INK}" stroke-width="4"/>`;
    s += `<line x1="${x0 + 22}" y1="${t}" x2="${x0 + 22}" y2="${t + 52}" stroke="${extra.denim || '#3d6fb6'}" stroke-width="12"/>`;
    s += `<line x1="${x1 - 22}" y1="${t}" x2="${x1 - 22}" y2="${t + 52}" stroke="${extra.denim || '#3d6fb6'}" stroke-width="12"/>`;
  }
  if (kind === 'shirt') { // kemeja: kerah + kancing
    s += `<path d="M${200 - 26},${t} L200,${t + 30} L${200 + 26},${t}" fill="#fff" stroke="${INK}" stroke-width="4"/>`;
    for (let y = t + 50; y < bottom - 10; y += 34) s += `<circle cx="200" cy="${y}" r="4" fill="${INK}"/>`;
  }
  if (kind === 'hoodie') s += `<path d="M${200 - 22},${t + 10} L${200 - 18},${t + 70} M${200 + 22},${t + 10} L${200 + 18},${t + 70}" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
  s += `</g><path d="${d}" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  return { svg: s, bottom };
}

const ARMS = {
  down: [[[-62, 40], [-80, 140], [-84, 220]], [[62, 40], [80, 140], [84, 220]]],
  hips: [[[-62, 40], [-112, 120], [-66, 172]], [[62, 40], [112, 120], [66, 172]]],
  up: [[[-62, 40], [-112, 0], [-128, -70]], [[62, 40], [112, 0], [128, -70]]],
  cheeks: [[[-62, 40], [-122, 60], [-104, -2]], [[62, 40], [122, 60], [104, -2]]],
  fan: [[[-62, 40], [-80, 140], [-84, 220]], [[62, 40], [138, 20], [150, -58]]],
  scratch: [[[-62, 40], [-80, 140], [-84, 220]], [[62, 40], [150, -10], [118, -128]]],
};

function arms(L, pose) {
  const a = ARMS[pose] || ARMS.down; let s = '';
  for (const arm of a) {
    const ky = Math.min(1, (L.tBot - L.tTop) / 200);
    const pts = arm.map(([dx, dy]) => [200 + dx * (L.tw / 124), L.tTop + dy * (dy > 0 ? ky : 1)]);
    s += `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const h = pts[2];
    s += `<circle cx="${h[0]}" cy="${h[1]}" r="12" fill="${SKIN}" stroke="${INK}" stroke-width="5"/>`;
  }
  if (pose === 'fan') { // garis kipas
    const hx = 200 + 150 * (L.tw / 124), hy = L.tTop - 58;
    s += `<path d="M${hx + 22},${hy - 18} q10,12 0,24 M${hx + 36},${hy - 26} q14,18 0,38" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  }
  return s;
}

function legs(L, top, stride = 0) {
  const sh = (L.feet - top);
  const lx = 200 - 26, rx = 200 + 26;
  const lf = [lx - 6 - stride * 40, L.feet], rf = [rx + 6 + stride * 40, L.feet];
  let s = `<line x1="${lx}" y1="${top - 4}" x2="${lf[0]}" y2="${lf[1]}" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
  s += `<line x1="${rx}" y1="${top - 4}" x2="${rf[0]}" y2="${rf[1]}" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
  s += `<ellipse cx="${lf[0] - 12}" cy="${lf[1] + 2}" rx="20" ry="9" fill="${INK}"/>`;
  s += `<ellipse cx="${rf[0] + 12}" cy="${rf[1] + 2}" rx="20" ry="9" fill="${INK}"/>`;
  void sh;
  return s;
}

function wrap(L, inner) {
  if (L.scale === 1) return inner;
  const s = L.scale, tx = 200 * (1 - s), ty = 770 - L.feet * s;
  return `<g transform="translate(${tx},${ty}) scale(${s})">${inner}</g>`;
}

export function svgDoc(inner, w = 400, h = 800) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 800" width="${w}" height="${h}">${inner}</svg>`;
}

// ---------- TOKOH UTAMA: 3 konsep ----------
export const HEROES = {
  A: { name: 'A — Telur Jambul', head: 'egg', shirt: '#f2b134', kind: 'tee', eyeY: 12, eyeDX: 44, uneven: [1.18, 0.86], gap: true },
  B: { name: 'B — Kacang Alis', head: 'bean', shirt: '#22a99a', kind: 'hoodie', eyeY: -4, eyeDX: 44, eyeCX: 10, glasses: true, unibrow: true },
  C: { name: 'C — Kotak Keriting', head: 'square', shirt: '#ef5b3a', kind: 'stripe', eyeY: 0, eyeDX: 46, curls: true, freckles: true, ears: true },
};

export function hero(key, exprKey, opt = {}) {
  const H = HEROES[key], L = LAYOUT.adult;
  const E = { ...EXPR[exprKey], ...(opt.pose ? { pose: opt.pose } : {}), eye: { ...EXPR[exprKey].eye, ...(opt.eye || {}) } };
  const cx = 200 + (H.eyeCX || 0), cy = L.cy;
  let s = '';
  const tor = torso(L, H.shirt, H.kind);
  s += legs(L, tor.bottom);
  if (H.kind === 'hoodie') s += `<path d="M${200 - 92},${L.tTop + 8} Q200,${L.tTop - 70} ${200 + 92},${L.tTop + 8} Z" fill="${H.shirt}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += tor.svg;
  s += arms(L, E.pose);
  if (H.ears) for (const sx of [-1, 1]) s += `<circle cx="${200 + sx * 114}" cy="${cy + 6}" r="26" fill="${SKIN}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += `<path d="${headPath(H.head, 200, cy)}" fill="${SKIN}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  if (E.flush) s += `<ellipse cx="200" cy="${cy + 30}" rx="92" ry="40" fill="#ff6a4a" opacity="0.22"/>`;
  // rambut / ciri
  if (key === 'A') s += `<path d="M198,${cy - 130} C186,${cy - 168} 236,${cy - 182} 232,${cy - 152} C229,${cy - 132} 204,${cy - 138} 212,${cy - 162} C218,${cy - 182} 250,${cy - 186} 256,${cy - 170}" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>`;
  if (H.curls) {
    const pts = [[-96, -92], [-62, -116], [-24, -126], [14, -128], [52, -120], [88, -100], [108, -70], [-110, -62]];
    for (const [dx, dy] of pts) s += `<circle cx="${200 + dx}" cy="${cy + dy}" r="34" fill="#6b4128" stroke="${INK}" stroke-width="${SW}"/>`;
    s += `<rect x="${200 - 104}" y="${cy - 120}" width="208" height="58" rx="26" fill="#6b4128"/>`;
  }
  const ex = cx, ey = cy + H.eyeY;
  const eyes = [-1, 1].map((sx, i) => {
    let o = { ...E.eye };
    if (H.uneven && !o.closed) { const k = H.uneven[i]; o.rx *= k; o.ry *= k; o.p *= k; }
    return eye(ex + sx * H.eyeDX, ey, o);
  });
  s += eyes.join('');
  if (H.glasses) {
    for (const sx of [-1, 1]) s += `<circle cx="${ex + sx * H.eyeDX}" cy="${ey}" r="42" fill="none" stroke="${INK}" stroke-width="${SW}"/>`;
    s += `<path d="M${ex - 4},${ey - 4} Q${ex},${ey - 12} ${ex + 4},${ey - 4}" fill="none" stroke="${INK}" stroke-width="${SW}"/>`;
  }
  // alis
  const by = ey + E.browY - (H.glasses ? 12 : 0);
  if (H.unibrow) {
    const [la, ra] = E.brow, d = E.browDY || [0, 0];
    const L1 = [ex - 74, by + d[0] - Math.sin(la * Math.PI / 180) * 28], L2 = [ex - 14, by + d[0] + Math.sin(la * Math.PI / 180) * 6];
    const R1 = [ex + 14, by + d[1] + Math.sin(-ra * Math.PI / 180) * 6], R2 = [ex + 74, by + d[1] + Math.sin(ra * Math.PI / 180) * 28];
    s += `<path d="M${L1} Q${L2[0]},${L2[1] - 4} ${ex},${(L2[1] + R1[1]) / 2 + 4} Q${R1[0]},${R1[1] - 4} ${R2}" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/>`;
  } else {
    const d = E.browDY || [0, 0];
    s += brow(ex - H.eyeDX, by + d[0], E.brow[0], 40, 9) + brow(ex + H.eyeDX, by + d[1], E.brow[1], 40, 9);
  }
  if (H.freckles) for (const [dx, dy] of [[-62, 40], [-50, 50], [-70, 54], [62, 40], [50, 50], [70, 54]]) s += `<circle cx="${ex + dx}" cy="${ey + dy}" r="4" fill="#c9824f"/>`;
  if (E.blush) for (const sx of [-1, 1]) s += `<ellipse cx="${ex + sx * 66}" cy="${ey + 46}" rx="20" ry="11" fill="#ff8fa3" opacity="0.6"/>`;
  s += mouth(ex, ey + 70, E.mouth, { gap: H.gap });
  if (E.sweat) {
    const spots = [[92, -40, 1.2], [-96, -20, 0.9], [104, 30, 0.8]];
    for (let i = 0; i < E.sweat; i++) s += sweat(ex + spots[i][0], ey + spots[i][1], spots[i][2]);
  }
  return svgDoc(wrap(L, s));
}

// ---------- KERUMUNAN: 6 desain ----------
export const CROWD = {
  M1: { name: 'Pria 1 — kemeja', layout: 'adult', kind: 'shirt', hair: 'part', hairC: '#3a2a22' },
  M2: { name: 'Pria 2 — kaos + topi', layout: 'adult', kind: 'tee', hair: 'cap', hairC: '#2a2226' },
  W1: { name: 'Wanita 1 — rambut panjang + dress', layout: 'adult', kind: 'dress', hair: 'long', hairC: '#4a2c20' },
  W2: { name: 'Wanita 2 — kuncir + jaket', layout: 'adult', kind: 'jacket', hair: 'pony', hairC: '#1f1a1c' },
  K1: { name: 'Anak 1 — rambut mangkok', layout: 'kid', kind: 'tee', hair: 'bowl', hairC: '#2a2020' },
  K2: { name: 'Anak 2 — kuncir dua + overall', layout: 'kid', kind: 'overall', hair: 'pigtails', hairC: '#7a3e1e' },
};

export const SHIRTS = ['#e9483b', '#f2b134', '#2fa37a', '#3d7fd9', '#8a5bd6', '#f07aa8', '#ff8a3d', '#22a9b8', '#c9d34a', '#5c6f82', '#b8443f', '#f4e4c1'];

function hairFront(type, cx, cy, c, view) {
  const st = `stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"`;
  if (view === 'back') {
    if (type === 'cap') return `<path d="M${cx - 110},${cy - 6} C${cx - 108},${cy - 132} ${cx + 108},${cy - 132} ${cx + 110},${cy - 6} Z" fill="${c}" ${st}/>`;
    return `<path d="M${cx - 110},${cy + 20} C${cx - 118},${cy - 128} ${cx + 118},${cy - 128} ${cx + 110},${cy + 20} C${cx + 104},${cy + 70} ${cx + 60},${cy + 86} ${cx},${cy + 80} C${cx - 60},${cy + 86} ${cx - 104},${cy + 70} ${cx - 110},${cy + 20} Z" fill="${c}" ${st}/>`;
  }
  if (view === 'side') {
    if (type === 'cap') return `<path d="M${cx - 108},${cy - 4} C${cx - 108},${cy - 128} ${cx + 100},${cy - 130} ${cx + 106},${cy - 20} Z" fill="${c}" ${st}/><path d="M${cx + 60},${cy - 24} Q${cx + 150},${cy - 30} ${cx + 160},${cy - 12} Q${cx + 110},${cy - 4} ${cx + 60},${cy - 10} Z" fill="${c}" ${st}/>`;
    return `<path d="M${cx + 96},${cy - 52} C${cx + 70},${cy - 128} ${cx - 92},${cy - 132} ${cx - 110},${cy - 20} C${cx - 114},${cy + 26} ${cx - 102},${cy + 58} ${cx - 86},${cy + 70} C${cx - 80},${cy + 20} ${cx - 46},${cy - 44} ${cx + 96},${cy - 52} Z" fill="${c}" ${st}/>`;
  }
  switch (type) {
    case 'part': return `<path d="M${cx - 110},${cy - 4} C${cx - 116},${cy - 124} ${cx + 116},${cy - 128} ${cx + 110},${cy - 4} C${cx + 92},${cy - 48} ${cx + 36},${cy - 62} ${cx - 16},${cy - 54} C${cx - 58},${cy - 48} ${cx - 94},${cy - 30} ${cx - 110},${cy - 4} Z" fill="${c}" ${st}/>`;
    case 'cap': return `<path d="M${cx - 106},${cy - 34} C${cx - 104},${cy - 134} ${cx + 104},${cy - 134} ${cx + 106},${cy - 34} Z" fill="${c}" ${st}/><path d="M${cx - 70},${cy - 38} Q${cx + 40},${cy - 52} ${cx + 150},${cy - 30} Q${cx + 40},${cy - 20} ${cx - 70},${cy - 30} Z" fill="${c}" ${st}/>`;
    case 'long': return `<path d="M${cx - 112},${cy - 4} C${cx - 116},${cy - 124} ${cx + 116},${cy - 124} ${cx + 112},${cy - 4} C${cx + 80},${cy - 50} ${cx - 80},${cy - 50} ${cx - 112},${cy - 4} Z" fill="${c}" ${st}/>`;
    case 'pony': return `<path d="M${cx - 110},${cy - 6} C${cx - 114},${cy - 124} ${cx + 114},${cy - 126} ${cx + 110},${cy - 6} C${cx + 70},${cy - 56} ${cx - 60},${cy - 60} ${cx - 110},${cy - 6} Z" fill="${c}" ${st}/>`;
    case 'bowl': return `<path d="M${cx - 112},${cy - 10} C${cx - 116},${cy - 130} ${cx + 116},${cy - 130} ${cx + 112},${cy - 10} L${cx + 112},${cy - 26} L${cx - 112},${cy - 26} Z" fill="${c}" ${st}/>`;
    case 'pigtails': return `<path d="M${cx - 110},${cy - 6} C${cx - 114},${cy - 124} ${cx + 114},${cy - 124} ${cx + 110},${cy - 6} C${cx + 60},${cy - 50} ${cx + 10},${cy - 60} ${cx},${cy - 90} C${cx - 10},${cy - 60} ${cx - 60},${cy - 50} ${cx - 110},${cy - 6} Z" fill="${c}" ${st}/>`;
  }
  return '';
}

function hairBack(type, cx, cy, c, view) {
  const st = `stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"`;
  if (type === 'long') {
    if (view === 'side') return `<path d="M${cx - 40},${cy - 60} C${cx - 140},${cy - 40} ${cx - 140},${cy + 140} ${cx - 90},${cy + 170} L${cx + 10},${cy + 150} Z" fill="${c}" ${st}/>`;
    return `<path d="M${cx - 122},${cy - 40} C${cx - 136},${cy + 60} ${cx - 132},${cy + 150} ${cx - 104},${cy + 172} L${cx + 104},${cy + 172} C${cx + 132},${cy + 150} ${cx + 136},${cy + 60} ${cx + 122},${cy - 40} Z" fill="${c}" ${st}/>`;
  }
  if (type === 'pony') {
    if (view === 'back') return `<path d="M${cx - 8},${cy - 30} C${cx - 40},${cy + 40} ${cx - 20},${cy + 120} ${cx + 4},${cy + 150} C${cx + 30},${cy + 110} ${cx + 30},${cy + 30} ${cx + 8},${cy - 30} Z" fill="${c}" ${st}/>`;
    const sx = view === 'side' ? -1 : 1;
    return `<path d="M${cx + sx * 90},${cy - 70} C${cx + sx * 170},${cy - 60} ${cx + sx * 170},${cy + 60} ${cx + sx * 140},${cy + 110} C${cx + sx * 130},${cy + 40} ${cx + sx * 110},${cy - 10} ${cx + sx * 80},${cy - 30} Z" fill="${c}" ${st}/>`;
  }
  if (type === 'pigtails') {
    let s = '';
    const sides = view === 'side' ? [-1] : [-1, 1];
    for (const sx of sides) s += `<ellipse cx="${cx + sx * 128}" cy="${cy + 10}" rx="34" ry="52" transform="rotate(${sx * -18} ${cx + sx * 128} ${cy + 10})" fill="${c}" ${st}/><circle cx="${cx + sx * 108}" cy="${cy - 30}" r="10" fill="#e9483b" stroke="${INK}" stroke-width="4"/>`;
    return s;
  }
  return '';
}

// view: 'front' | 'side' (menghadap kanan) | 'back'
export function crowd(key, view = 'front', shirt = '#3d7fd9', opts = {}) {
  const C = CROWD[key], L = LAYOUT[C.layout];
  const cx = 200, cy = L.cy;
  let s = '';
  const stride = view === 'side' ? (opts.stride ?? 0.6) : 0;
  const kind = view === 'back' && C.kind === 'shirt' ? 'tee' : C.kind;
  const tor = torso(view === 'side' ? { ...L, tw: L.tw * 0.8 } : L, shirt, kind, { trim: '#fff' });
  s += hairBack(C.hair, cx, cy, C.hairC, view);
  s += legs(L, tor.bottom, stride);
  s += tor.svg;
  if (view === 'side') {
    const ang = opts.swing ?? 0.6;
    const pts = [[200, L.tTop + 40], [200 + 40 * ang, L.tTop + 140], [200 + 60 * ang, L.tTop + 220]];
    s += `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${pts[2][0]}" cy="${pts[2][1]}" r="12" fill="${SKIN}" stroke="${INK}" stroke-width="5"/>`;
  } else s += arms(L, 'down');
  s += `<path d="${headPath('round', cx, cy)}" fill="${SKIN}" stroke="${INK}" stroke-width="${SW}"/>`;
  s += hairFront(C.hair, cx, cy, C.hairC, view);
  if (view === 'front') {
    const pn = opts.mood === 'panic';
    s += `<circle cx="${cx - 40}" cy="${cy + 8}" r="${pn ? 11 : 10}" fill="${INK}"/><circle cx="${cx + 40}" cy="${cy + 8}" r="${pn ? 11 : 10}" fill="${INK}"/>`;
    s += pn ? brow(cx - 40, cy - 26, -18, 32, 7) + brow(cx + 40, cy - 26, 18, 32, 7) : brow(cx - 40, cy - 24, -4, 30, 7) + brow(cx + 40, cy - 24, 4, 30, 7);
    s += mouth(cx, cy + 58, opts.mouth || (pn ? 'wavy' : 'smile'));
    if (pn) { s += sweat(cx + 84, cy - 30, 0.9) + sweat(cx - 88, cy - 6, 0.7); s += `<ellipse cx="${cx}" cy="${cy + 34}" rx="84" ry="34" fill="#ff6a4a" opacity="0.16"/>`; }
    if (C.layout === 'kid') for (const sx of [-1, 1]) s += `<ellipse cx="${cx + sx * 64}" cy="${cy + 44}" rx="16" ry="9" fill="#ff8fa3" opacity="0.55"/>`;
  } else if (view === 'side') {
    s += `<circle cx="${cx + 66}" cy="${cy + 8}" r="10" fill="${INK}"/>` + (opts.mood === 'panic' ? brow(cx + 66, cy - 24, -16, 26, 7) + sweat(cx - 30, cy - 40, 0.8) : brow(cx + 66, cy - 22, 4, 26, 7));
    s += `<path d="M${cx + 70},${cy + 58} Q${cx + 88},${cy + 64} ${cx + 98},${cy + 50}" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
  }
  return svgDoc(wrap(L, s));
}

// tampak belakang tokoh utama (kepala kacang + tudung hoodie), untuk shot over-shoulder
export function heroBack(key) {
  const H = HEROES[key], L = LAYOUT.adult, cy = L.cy;
  let s = '';
  const tor = torso(L, H.shirt, H.kind === 'hoodie' ? 'tee' : H.kind);
  s += legs(L, tor.bottom);
  s += tor.svg + arms(L, 'down');
  if (H.kind === 'hoodie') s += `<path d="M${200 - 96},${L.tTop + 14} Q200,${L.tTop - 64} ${200 + 96},${L.tTop + 14} Q200,${L.tTop + 46} ${200 - 96},${L.tTop + 14} Z" fill="${H.shirt}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  s += `<path d="${headPath(H.head, 200, cy)}" transform="translate(400,0) scale(-1,1)" fill="${SKIN}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  if (H.glasses) s += `<path d="M${200 - 112},${cy - 6} L${200 - 96},${cy - 4} M${200 + 112},${cy - 6} L${200 + 96},${cy - 4}" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
  return svgDoc(s);
}

// tampak samping tokoh utama (menghadap kanan): jalan/lari. opt: {stride -1..1, swing -1..1, expr: 'santai'|'panik'|'gerah', run}
export function heroSide(key, opt = {}) {
  const H = HEROES[key], L = LAYOUT.adult, cy = L.cy, cx = 200;
  const st = opt.stride ?? 0.5, sw = opt.swing ?? -0.5, run = opt.run ? 1 : 0;
  let s = '';
  // tudung di belakang
  if (H.kind === 'hoodie') s += `<path d="M${cx - 74},${L.tTop + 10} Q${cx - 70},${L.tTop - 60} ${cx + 10},${L.tTop + 6} Z" fill="${H.shirt}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  // kaki: langkah (lari = lebih lebar + lutut ditekuk)
  const hip = L.tBot - 6;
  const legP = (sgn) => { const fx = cx + sgn * st * (70 + run * 50); const kx = cx + sgn * st * (40 + run * 40) + run * 18, ky = hip + (L.feet - hip) * 0.5 - run * Math.max(0, sgn * st) * 40;
    const fy = L.feet - run * Math.max(0, -sgn * st) * 60;
    return `<polyline points="${cx},${hip} ${kx},${ky} ${fx},${fy}" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="${fx + 12}" cy="${fy + 2}" rx="22" ry="9" fill="${INK}"/>`; };
  s += legP(-1);
  // badan (lebih sempit, sedikit condong saat lari)
  const lean = run * 10;
  const tor = torso({ ...L, tw: L.tw * 0.8 }, H.shirt, H.kind === 'hoodie' ? 'tee' : H.kind);
  s += `<g transform="rotate(${lean} ${cx} ${L.tBot})">` + tor.svg;
  const arm = (sgn) => { const a = sgn * sw; const ex = cx + a * (50 + run * 30), ey = L.tTop + 110 - run * 30; const hx = cx + a * (80 + run * 40), hy = L.tTop + 200 - run * Math.abs(a) * 90;
    return `<polyline points="${cx},${L.tTop + 40} ${ex},${ey} ${hx},${hy}" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${hx}" cy="${hy}" r="12" fill="${SKIN}" stroke="${INK}" stroke-width="5"/>`; };
  s += arm(1) + '</g>';
  s += legP(1);
  // kepala kacang profil
  s += `<g transform="rotate(${lean * 0.6} ${cx} ${L.tTop})"><path d="${headPath(H.head, cx, cy)}" fill="${SKIN}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>`;
  const ex = cx + 62, ey = cy - 2, ex2 = opt.expr || 'santai';
  const big = ex2 === 'panik' ? 1.25 : 1;
  s += eye(ex, ey, { rx: 20 * big, ry: 24 * big, p: ex2 === 'panik' ? 6 : 8, px: 6, lid: ex2 === 'gerah' ? 0.5 : 0 });
  if (H.glasses) s += `<circle cx="${ex}" cy="${ey}" r="38" fill="none" stroke="${INK}" stroke-width="${SW}"/><line x1="${ex - 38}" y1="${ey - 4}" x2="${cx - 70}" y2="${ey - 10}" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
  const ba = ex2 === 'panik' ? -14 : ex2 === 'gerah' ? -8 : 0;
  s += `<path d="M${ex - 46},${ey - 52 - ba * 0.6} L${ex + 40},${ey - 52 + ba * 0.6}" stroke="${INK}" stroke-width="17" stroke-linecap="round"/>`;
  s += ex2 === 'panik' ? mouth(cx + 74, cy + 66, 'grimace').replace(/width="84"/, 'width="56"') : ex2 === 'gerah' ? mouth(cx + 76, cy + 66, 'small') : mouth(cx + 74, cy + 64, 'smirk');
  if (ex2 !== 'santai') s += sweat(cx - 10, cy - 70, 1) + (ex2 === 'panik' ? sweat(cx + 104, cy - 60, 0.8) : '');
  if (ex2 === 'gerah') s += `<ellipse cx="${cx + 40}" cy="${cy + 30}" rx="70" ry="34" fill="#ff6a4a" opacity="0.22"/>`;
  s += '</g>';
  return svgDoc(s);
}
