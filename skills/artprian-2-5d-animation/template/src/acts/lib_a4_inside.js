// lib_a4_inside.js — set interior babak a4: kabin lift (shot 22) + dinding termometer & jam (shot 23).
// Semua props toon + garis tinta (inkOutline). Koordinat lokal grup; kaki di y=0.
import * as THREE from 'three';
import { toonMat, inkOutline } from '../kit.js';

const L = [0.25, 0.85, 0.45];
const box = (w, h, d, color, x, y, z, ol = 0.012, opt = {}) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toonMat({ color, light: L, fog: false, ...opt }));
  m.position.set(x, y, z); if (ol) inkOutline(m, ol); return m;
};

// ---------- kabin lift ----------
export function makeLift() {
  const g = new THREE.Group();
  const W = 2.1, H = 2.8, D = 2.1;
  g.add(box(W * 2, 0.08, D * 2, '#4b505c', 0, -0.04, 0, 0));
  // dinding baja: belakang + samping + depan (pintu)
  g.add(box(W * 2, H, 0.06, '#aab5c1', 0, H / 2, -D, 0));
  g.add(box(0.06, H, D * 2, '#9eaab7', -W, H / 2, 0, 0));
  g.add(box(0.06, H, D * 2, '#9eaab7', W, H / 2, 0, 0));
  g.add(box(W * 2, H, 0.06, '#aab5c1', 0, H / 2, D, 0));
  // sambungan panel (garis tinta)
  for (let i = -3; i <= 3; i++) {
    g.add(box(0.025, H, 0.01, '#1b1820', i * 0.6, H / 2, -D + 0.035, 0));
    g.add(box(0.01, H, 0.025, '#1b1820', -W + 0.035, H / 2, i * 0.6, 0));
    g.add(box(0.01, H, 0.025, '#1b1820', W - 0.035, H / 2, i * 0.6, 0));
  }
  // pegangan tangan
  const rail = (len, x, z, ry) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, len, 12), toonMat({ color: '#e6eaef', light: L, fog: false })); m.rotation.z = Math.PI / 2; m.rotation.y = ry; m.position.set(x, 0.95, z); inkOutline(m, 0.01); return m; };
  g.add(rail(W * 2 - 0.3, 0, -D + 0.1, 0), rail(D * 2 - 0.3, -W + 0.1, 0, Math.PI / 2), rail(D * 2 - 0.3, W - 0.1, 0, Math.PI / 2));
  // plafon
  g.add(box(W * 2, 0.06, D * 2, '#d4d9df', 0, H + 0.03, 0, 0));
  // lampu plafon: 2 panel persegi panjang melintang, berbingkai + garis tinta
  const lampM = toonMat({ color: '#ffffff', emissive: '#ffffff', emissiveAmt: 0.6, light: L, fog: false });
  const lampFr = toonMat({ color: '#aab3bd', light: L, fog: false });
  for (const z of [-1.35, -0.25]) {
    const fr2 = new THREE.Mesh(new THREE.BoxGeometry(2.30, 0.07, 0.72), lampFr); fr2.position.set(0, H - 0.04, z); inkOutline(fr2, 0.014); g.add(fr2);
    const pn = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.035, 0.46), lampM); pn.position.set(0, H - 0.082, z); inkOutline(pn, 0.011); g.add(pn);
  }
  // lampu darurat merah
  const emM = toonMat({ color: '#5a1010', emissive: '#ff2a1a', emissiveAmt: 0, light: L, fog: false });
  for (const [x, z] of [[0, -D + 0.12], [-W + 0.12, -1.0], [W - 0.12, -1.0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.1), emM); m.position.set(x, H - 0.16, z); inkOutline(m, 0.01); g.add(m); }
  // ventilasi AC + kipas di plafon
  const vent = new THREE.Group(); vent.position.set(0, H - 0.01, 0.95);
  const fr = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.95), toonMat({ color: '#eef1f4', light: L, fog: false })); inkOutline(fr, 0.012); vent.add(fr);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 40), toonMat({ color: '#151a22', light: L, fog: false })); hole.position.y = -0.006; vent.add(hole);
  const ledM = toonMat({ color: '#2a3a48', emissive: '#59e6ff', emissiveAmt: 0.9, light: L, fog: false });
  const led = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.018, 8, 48), ledM); led.rotation.x = Math.PI / 2; led.position.y = -0.03; vent.add(led);
  const fan = new THREE.Group(); fan.position.y = -0.06;
  for (let k = 0; k < 5; k++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.015, 0.33), toonMat({ color: '#c9d1da', light: [0.2, -1, 0.3], fog: false }));
    b.position.set(0, 0, 0.2); b.rotation.z = 0.35; const piv = new THREE.Group(); piv.rotation.y = k * Math.PI * 2 / 5; piv.add(b); inkOutline(b, 0.008); fan.add(piv);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 20), toonMat({ color: '#7d8794', light: L, fog: false })); inkOutline(hub, 0.008); fan.add(hub);
  vent.add(fan);
  // kisi-kisi tipis di atas kipas (sedikit, supaya bilah tetap terbaca)
  for (const z of [-0.2, 0, 0.2]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.012, 0.02), toonMat({ color: '#eef1f4', light: L, fog: false })); bar.position.set(0, -0.1, z); inkOutline(bar, 0.005); vent.add(bar); }
  g.add(vent);
  g.lamps = lampM; g.emerg = emM; g.fan = fan; g.led = ledM; g.H = H;
  return g;
}

// ---------- lorong + dinding termometer & jam (shot 23) ----------
// Kamera ada DI DALAM lorong: dinding ujung (z=0) memegang termometer & jam; dinding samping, plafon
// dan lampu darurat merah memanjang ke +z -> kedalaman ruangan gedung yang panik.
export function makeThermoWall() {
  const g = new THREE.Group();
  const CH = 3.35, CW = 1.6, CL = 8.5;
  // dinding ujung + lis bawah + garis panel
  g.add(box(6, 4.6, 0.2, '#2e8a89', 0, 2.3, -0.1, 0));
  g.add(box(6, 0.9, 0.06, '#1e6463', 0, 0.45, 0.03, 0));
  g.add(box(6, 0.05, 0.08, '#0e2a2e', 0, 0.92, 0.04, 0));
  for (let i = -4; i <= 4; i++) g.add(box(0.02, 4.6, 0.01, '#19504f', i * 0.6, 2.3, 0.005, 0));
  // dinding samping, plafon, lantai
  for (const sx of [-1, 1]) {
    g.add(box(0.2, CH, CL, '#24706f', sx * (CW + 0.1), CH / 2, CL / 2, 0));
    g.add(box(0.06, 0.9, CL, '#1a5756', sx * CW, 0.45, CL / 2, 0));
    g.add(box(0.06, 0.05, CL, '#0e2a2e', sx * CW, 0.92, CL / 2, 0));
    for (let z = 0.55; z < CL; z += 0.85) g.add(box(0.02, CH, 0.02, '#17494a', sx * (CW - 0.01), CH / 2, z, 0));
  }
  g.add(box(CW * 2 + 0.4, 0.2, CL, '#1d3c45', 0, CH + 0.1, CL / 2, 0));
  g.add(box(CW * 2 + 0.4, 0.2, CL, '#2b2420', 0, -0.1, CL / 2, 0));
  for (let z = 0.4; z < CL; z += 1.2) g.add(box(CW * 2, 0.02, 0.03, '#1a1512', 0, 0.005, z, 0));
  // lampu darurat merah menjauh (dinding samping + ujung)
  const emM = toonMat({ color: '#5a1010', emissive: '#ff2a1a', emissiveAmt: 1, light: L, fog: false });
  const glowM = toonMat({ color: '#3a1414', emissive: '#ff2a1a', emissiveAmt: 0.22, light: L, fog: false });
  for (const sx of [-1, 1]) for (const z of [1.15, 2.65, 4.25, 5.95, 7.6]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.17, 0.42), emM); m.position.set(sx * (CW - 0.06), 2.80, z); inkOutline(m, 0.012); g.add(m);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.78), glowM); gl.position.set(sx * (CW - 0.015), 2.36, z); g.add(gl);
    const gc = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.7), glowM); gc.position.set(sx * (CW - 0.3), CH - 0.07, z); g.add(gc);
  }
  for (const x of [-1.25, 1.25]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.12), emM); m.position.set(x, 2.86, 0.08); inkOutline(m, 0.012); g.add(m); }
  // lampu plafon MATI + ventilasi AC mati di plafon
  const deadM = toonMat({ color: '#20323a', light: L, fog: false });
  for (const z of [1.5, 3.4, 5.3, 7.1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.34), deadM); m.position.set(0, CH - 0.03, z); inkOutline(m, 0.012); g.add(m); }
  for (const z of [2.3, 6.0]) {
    const fr2 = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.86), toonMat({ color: '#9aa3ad', light: L, fog: false })); fr2.position.set(0, CH - 0.03, z); inkOutline(fr2, 0.012); g.add(fr2);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 28), toonMat({ color: '#101820', light: L, fog: false })); hole.position.set(0, CH - 0.07, z); g.add(hole);
    for (let k = 0; k < 4; k++) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.012, 0.3), toonMat({ color: '#5d6872', light: L, fog: false }));
      bl.position.set(0, CH - 0.1, 0.17); bl.rotation.z = 0.3;
      const piv = new THREE.Group(); piv.position.set(0, 0, z); piv.rotation.y = k * Math.PI / 2; piv.add(bl); g.add(piv);
    }
  }
  // papan termometer
  const TX = 0.36;
  g.add(box(0.56, 2.5, 0.06, '#2a2a33', TX, 1.92, 0.03, 0.014));
  // tabung kaca + cairan merah + bola bawah
  const tubeH = 1.85, tubeY0 = 0.95;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, tubeH, 32, 1, true), toonMat({ color: '#e9f2f8', light: L, fog: false, opacity: 0.28, side: THREE.DoubleSide }));
  glass.position.set(TX, tubeY0 + tubeH / 2, 0.14); glass.renderOrder = 3; inkOutline(glass, 0.012); g.add(glass);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), toonMat({ color: '#e9f2f8', light: L, fog: false, opacity: 0.3 }));
  cap.position.set(TX, tubeY0 + tubeH, 0.14); inkOutline(cap, 0.012); g.add(cap);
  const liqM = toonMat({ color: '#e3262b', emissive: '#ff3b2a', emissiveAmt: 0.3, light: L, fog: false, side: THREE.DoubleSide });
  const lg = new THREE.CylinderGeometry(0.052, 0.052, 1, 28); lg.translate(0, 0.5, 0);
  const liq = new THREE.Mesh(lg, liqM); liq.position.set(TX, tubeY0 - 0.05, 0.14); g.add(liq);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 32, 20), liqM); bulb.position.set(TX, tubeY0 - 0.08, 0.14); inkOutline(bulb, 0.014); g.add(bulb);
  // skala (garis putih, tanpa angka)
  for (let i = 0; i <= 18; i++) {
    const big = i % 3 === 0;
    for (const sx of [-1, 1]) g.add(box(big ? 0.11 : 0.06, 0.012, 0.01, '#f2f2f2', TX + sx * (0.13 + (big ? 0.055 : 0.03)), tubeY0 + 0.05 + i * 0.095, 0.065, 0));
  }
  // jam dinding
  const clock = new THREE.Group(); clock.position.set(-0.46, 2.26, 0.05);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 48), toonMat({ color: '#f4efe4', light: L, fog: false })); face.rotation.x = Math.PI / 2; inkOutline(face, 0.014); clock.add(face);
  const rimM = toonMat({ color: '#2a2a33', light: L, fog: false });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.035, 10, 48), rimM); rim.position.z = 0.03; clock.add(rim);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; const tk = new THREE.Mesh(new THREE.BoxGeometry(0.022, i % 3 === 0 ? 0.07 : 0.04, 0.01), rimM); tk.position.set(Math.sin(a) * 0.28, Math.cos(a) * 0.28, 0.035); tk.rotation.z = -a; clock.add(tk); }
  const handM = toonMat({ color: '#1b1820', light: L, fog: false });
  const hand = (len, w) => { const p = new THREE.Group(); const h = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.012), handM); h.position.y = len / 2 - 0.03; p.add(h); p.position.z = 0.045; clock.add(p); return p; };
  const hourH = hand(0.17, 0.034), minH = hand(0.27, 0.022);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 16), toonMat({ color: '#d8262b', light: L, fog: false })); pin.rotation.x = Math.PI / 2; pin.position.z = 0.06; clock.add(pin);
  g.add(clock);
  // unit AC dinding mati + pipa
  const ac = box(0.95, 0.34, 0.26, '#c3ccd4', 1.05, 2.98, 0.13, 0.014); g.add(ac);
  g.add(box(0.78, 0.03, 0.02, '#1b1820', 1.05, 2.86, 0.27, 0));
  g.TX = TX; g.tubeY0 = tubeY0; g.tubeH = tubeH; g.liq = liq; g.hourH = hourH; g.minH = minH; g.liqM = liqM; g.CH = CH; g.CW = CW;
  return g;
}
