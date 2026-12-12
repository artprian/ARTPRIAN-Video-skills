// a5_tangga.js — Babak 5 (penutup): 72,96–90,74 dtk. Merah darurat kontras + senter putih.
// 24  72,96 koridor lantai 612 gelap berkabut uap, senter menyapu wajah-wajah cemas lalu mengunci wajah panik tokoh
// 25  76,80 whip ke samping: tokoh LARI menyusuri koridor, lampu merah lewat di atas, pintu "TANGGA DARURAT" dibanting
// 26  78,62 tembus pintu -> bordes tangga, naik melewati bahu tokoh, menatap ke bawah poros; dolly zoom (vertigo), "1,8 KM"
// 27  83,25 terjun bebas berputar di poros tangga (tiap bordes penuh orang), melambat di "6 MILIAR", terjun lagi
// 28  88,10 tembus dinding keluar: eksterior malam, gerbang kaki gedung dibanjiri orang yang berebut KELUAR,
//     whip tilt naik fasad -> snap ke wajah panik tokoh (lantai 612), kit fade ke hitam 90,49–90,69
// Satu dunia koordinat: tangga darurat menempel di balik fasad depan (x=-120, z=4993), koridor 612 di belakangnya.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildWorld, B, GATES } from '../world.js';
import { staticCrowd, GpuCrowd, rng, pickDesign } from '../crowd.js';
import { camPath, shake, applyCam } from '../cam.js';
import { heroSprite, inkOutline, pop, ease, seg } from '../kit.js';
import { paintTex } from '../atlas.js';
import { SHIRTS } from '../../chars/charlib.js';
import { lightU, corridorLamps, stairLamps, extLamps, surfMat, patchCrowd, patchHero, glowField, steamField, beamMesh, nightSky, nightGates, phoneOn, phoneOff } from './lib_a5_fx.js';

export const T0 = 72.96, T1 = 90.74;

const FH = B.floorH;
const Y0 = 612 * FH;              // lantai 612 (≈1843 m) -> 1,8 km di atas pintu keluar
const SX = -120, SZ = 4993;       // pusat poros tangga
const CZ = 4984;                  // sumbu koridor (z 4981,5–4986,5)
const DOORX = -124.5;             // pintu tangga di dinding koridor z=4986,5
const HERO0 = [-114, 4984];       // tokoh berdiri di koridor
const RAIL = [SX - 3.1, SZ - 3.1]; // tokoh di pagar bordes sudut C0 lantai 612
const FL1 = 626;                  // lantai teratas yang dibangun
const S = THREE.MathUtils.smoothstep;
const lerp = THREE.MathUtils.lerp;

function dirFrom(yaw, pitch) {
  const y = THREE.MathUtils.degToRad(yaw), p = THREE.MathUtils.degToRad(pitch);
  return new THREE.Vector3(Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
}
function ypOf(dir) { return [THREE.MathUtils.radToDeg(Math.atan2(dir.x, -dir.z)), THREE.MathUtils.radToDeg(Math.asin(Math.max(-1, Math.min(1, dir.y))))]; }

// tabel integral (fungsi murni t -> nilai), dibuat sekali saat create
function table(t0, t1, dt, rate, y0) {
  const n = Math.ceil((t1 - t0) / dt) + 1, v = new Float64Array(n); v[0] = y0;
  for (let i = 1; i < n; i++) { const ta = t0 + (i - 1) * dt; v[i] = v[i - 1] + 0.5 * (rate(ta) + rate(ta + dt)) * dt; }
  return (t) => { const f = Math.max(0, Math.min(n - 1.0001, (t - t0) / dt)); const i = Math.floor(f), u = f - i; return v[i] + (v[i + 1] - v[i]) * u; };
}

function boxAt(x0, x1, y0, y1, z0, z1, col) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  if (col) { const c = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < c.length; i += 3) c.set(col, i); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  return g;
}

export async function create(ctx) {
  const scene = new THREE.Scene();
  const rnd = rng(512);

  // ============ tekstur tokoh ============
  const STR = [0.6, 0.2, -0.6, -0.2], SWG = [-0.7, -0.2, 0.7, 0.2];
  const TX = {
    panikL: await ctx.heroTex('panik', { eye: { px: -9, py: 1 } }),
    panik: await ctx.heroTex('panik'),
    back: await ctx.heroTex('back'),
    run: [],
  };
  for (let i = 0; i < 4; i++) TX.run.push(await ctx.heroTex('side', { stride: STR[i], swing: SWG[i], expr: 'panik', run: true }));

  // ============ SET A: koridor lantai 612 ============
  const cor = new THREE.Group(); scene.add(cor);
  const Uc = lightU({ amb: [0.19, 0.145, 0.165], red: [1.0, 0.14, 0.1], fog: [0.035, 0.006, 0.012], fogD: 1 / 26 });
  const LC = corridorLamps({ x0: -103.5, y: Y0 + 3.0, z: CZ, door: [DOORX, Y0 + 2.5, 4986.0] });
  {
    const X0 = -200, X1 = -95;
    const add = (g, mat, ink = 0) => { const m = new THREE.Mesh(g, mat); cor.add(m); if (ink) inkOutline(m, ink); return m; };
    add(boxAt(X0, X1, Y0 - 0.3, Y0, 4981.5, 4986.5), surfMat(Uc, LC, { color: '#8e3b2f', pattern: 1 }));
    add(boxAt(X0, X1, Y0 + 3.2, Y0 + 3.5, 4981.5, 4986.5), surfMat(Uc, LC, { color: '#4a4650', band: 0.1 }));
    const wallM = surfMat(Uc, LC, { color: '#2f8c86', pattern: 2, y0: Y0 });
    add(boxAt(X0, X1, Y0, Y0 + 3.2, 4981.5, 4981.8), wallM);
    add(boxAt(X0, DOORX - 0.62, Y0, Y0 + 3.2, 4986.2, 4986.5), wallM);
    add(boxAt(DOORX + 0.62, X1, Y0, Y0 + 3.2, 4986.2, 4986.5), wallM);
    add(boxAt(DOORX - 0.62, DOORX + 0.62, Y0 + 2.25, Y0 + 3.2, 4986.2, 4986.5), wallM);
    add(boxAt(X1, X1 + 0.3, Y0, Y0 + 3.2, 4981.5, 4986.5), wallM);
    add(boxAt(X0 - 0.3, X0, Y0, Y0 + 3.2, 4981.5, 4986.5), wallM);
    // pintu kamar di kedua dinding (gelap) + lis
    const doorM = surfMat(Uc, LC, { color: '#7a4a28' });
    const dg = [];
    for (let x = -197; x < -97; x += 4.6) {
      if (Math.abs(x - DOORX) < 2.2) continue;
      dg.push(boxAt(x - 0.5, x + 0.5, Y0, Y0 + 2.15, 4981.8, 4981.86));
      if (Math.abs(x + 2.3 - DOORX) > 2.2) dg.push(boxAt(x + 2.3 - 0.5, x + 2.3 + 0.5, Y0, Y0 + 2.15, 4986.14, 4986.2));
    }
    add(mergeGeometries(dg), doorM, 0.018);
    // tabung neon mati (mustard gelap) + lampu darurat merah di plafon
    const tg = [], lg = [], lampPts = [];
    for (let x = -198; x < -96; x += 3.5) tg.push(boxAt(x - 0.7, x + 0.7, Y0 + 3.12, Y0 + 3.2, CZ - 0.08, CZ + 0.08));
    add(mergeGeometries(tg), surfMat(Uc, LC, { color: '#b49a52' }), 0.012);
    for (let k = 0; k < 15; k++) { const x = -103.5 - 7 * k; lg.push(boxAt(x - 0.18, x + 0.18, Y0 + 3.02, Y0 + 3.2, CZ - 0.6, CZ - 0.36)); lampPts.push([x, Y0 + 3.0, CZ - 0.48]); }
    add(mergeGeometries(lg), surfMat(Uc, LC, { color: '#401010', em: '#ff2a1a', emAmt: 1.6 }), 0.012);
    cor.add(glowField(lampPts, { size: 1.5, inten: 0.9, U: Uc, fogK: 0.5 }));
    // ventilasi AC di dinding (sumber uap)
    const vg = [];
    for (let x = -199; x < -97; x += 9.2) vg.push(boxAt(x - 0.45, x + 0.45, Y0 + 2.6, Y0 + 3.0, 4986.12, 4986.2), boxAt(x + 4.1, x + 5.0, Y0 + 2.6, Y0 + 3.0, 4981.8, 4981.88));
    add(mergeGeometries(vg), surfMat(Uc, LC, { color: '#3b3f46' }), 0.012);
  }
  // pintu tangga (daun pintu berengsel, berayun ke dalam tangga) + papan hijau "TANGGA DARURAT"
  const doorPivot = new THREE.Group(); doorPivot.position.set(DOORX + 0.6, Y0, 4986.35); scene.add(doorPivot);
  {
    const leaf = new THREE.Mesh(boxAt(-1.2, 0, 0, 2.22, -0.03, 0.03), surfMat(Uc, LC, { color: '#7f8a86' }));
    inkOutline(leaf, 0.02); doorPivot.add(leaf);
    const bar = new THREE.Mesh(boxAt(-1.05, -0.2, 1.0, 1.08, -0.08, -0.03), surfMat(Uc, LC, { color: '#c9c3b0' })); inkOutline(bar, 0.012); doorPivot.add(bar);
    const frame = new THREE.Mesh(mergeGeometries([boxAt(DOORX - 0.7, DOORX - 0.6, Y0, Y0 + 2.3, 4986.1, 4986.25), boxAt(DOORX + 0.6, DOORX + 0.7, Y0, Y0 + 2.3, 4986.1, 4986.25), boxAt(DOORX - 0.7, DOORX + 0.7, Y0 + 2.22, Y0 + 2.32, 4986.1, 4986.25)]), surfMat(Uc, LC, { color: '#5e6462' }));
    inkOutline(frame, 0.015); cor.add(frame);
    const panel = new THREE.Mesh(boxAt(DOORX - 0.82, DOORX + 0.82, Y0 + 2.38, Y0 + 2.78, 4986.08, 4986.18), surfMat(Uc, LC, { color: '#0c3', em: '#17c45a', emAmt: 0.95, band: 0 }));
    inkOutline(panel, 0.015); cor.add(panel);
    const txt = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5 / 6.2), new THREE.MeshBasicMaterial({ map: paintTex(['TANGGA DARURAT'], { w: 2480, h: 400, size: 230 }), transparent: true, depthWrite: false }));
    txt.position.set(DOORX, Y0 + 2.58, 4986.07); txt.rotation.y = Math.PI; cor.add(txt);
    cor.add(glowField([[DOORX, Y0 + 2.58, 4986.0]], { color: [0.1, 0.9, 0.35], size: 2.2, inten: 0.35, U: Uc }));
  }
  // kerumunan cemas koridor (di bayangan sepanjang dinding, padat di ujung)
  const corList = [];
  for (let x = -199.5; x < -96; x += 0.42) {
    for (const band of [[4981.85, 4982.7], [4985.3, 4986.15]]) {
      if (rnd() < 0.18) continue;
      const z = band[0] + rnd() * (band[1] - band[0]);
      const xx = x + (rnd() - 0.5) * 0.3;
      if (z > 4985 && Math.abs(xx - DOORX) < 1.7) continue;
      if (Math.abs(xx - HERO0[0]) < 1.2 && Math.abs(z - HERO0[1]) < 1.2) continue;
      const r = rnd(); const yaw = r < 0.5 ? Math.PI / 2 + (rnd() - 0.5) * 1.1 : r < 0.8 ? (z < CZ ? 0 : Math.PI) + (rnd() - 0.5) * 0.8 : -Math.PI / 2 + (rnd() - 0.5) * 0.8;
      corList.push({ x: xx, y: Y0, z, yaw });
    }
    if (x < -127.8) for (let i = 0; i < 4; i++) { const z = 4982.7 + rnd() * 2.6; corList.push({ x: x + (rnd() - 0.5) * 0.3, y: Y0, z, yaw: Math.PI / 2 + (rnd() - 0.5) * 1.4 }); }
  }
  const corCrowd = staticCrowd(ctx.atlasPanic, corList, 61, 0.35);
  patchCrowd(corCrowd, Uc, LC, [0.13, 0.11, 0.125]);
  cor.add(corCrowd.mesh);
  // uap koridor (latar + semburan di "mematikan")
  const puffs = [];
  for (let i = 0; i < 300; i++) puffs.push({ p: [-150 + rnd() * 52, Y0 + 0.5 + rnd() * 1.5, 4982 + rnd() * 4], s: 0.8 + rnd() * 0.9, vel: [0.12 + rnd() * 0.1, 0.03, 0] });
  for (let i = 0; i < 40; i++) puffs.push({ p: [-104.5 + rnd() * 3.5 - 1, Y0 + 1.3 + rnd() * 0.9, 4983.5 + rnd() * 2.2], s: 0.6 + rnd() * 0.6, vel: [-0.25, 0.02, 0] });
  for (let i = 0; i < 46; i++) { const a = rnd(); puffs.push({ p: [-115.6 + rnd() * 0.3, Y0 + 2.8, 4986.0], s: 0.7 + rnd() * 0.7, birth: 75.82 + a * 0.55, vel: [0.4 + (rnd() - 0.5) * 1.6, -1.2 - rnd() * 0.8, -1.4 - rnd() * 1.2] }); }
  const steamC = steamField(puffs, Uc, LC, { op: 0.2, tint: [0.95, 0.92, 0.92], near: 0.9 });
  cor.add(steamC);
  const beam = beamMesh(); cor.add(beam);

  // ============ SET B: poros tangga darurat (612+ lantai) ============
  const stw = new THREE.Group(); scene.add(stw);
  const Us = lightU({ amb: [0.115, 0.05, 0.056], red: [1.0, 0.13, 0.09], fog: [0.012, 0.0, 0.004], fogD: 1 / 420 });
  const LS = stairLamps({ cx: SX, cz: SZ, FH });
  const R4 = FH / 4, rs = R4 / 5;
  {
    // geometri satu sisi (S0: dari sudut C0 (-,-) ke C1 (+,-), naik R4) dalam koordinat lokal poros
    const steps = [];
    for (let i = 0; i < 5; i++) {
      steps.push(boxAt(-2.5 + i, -1.5 + i, i * rs - 0.32, (i + 1) * rs, -6.5, -2.5, [0.44, 0.45, 0.49]));
      steps.push(boxAt(-2.5 + i, -2.42 + i, (i + 1) * rs - 0.025, (i + 1) * rs + 0.006, -6.5, -2.5, [0.95, 0.76, 0.18]));
    }
    const flightG = mergeGeometries(steps);
    const landG = mergeGeometries([boxAt(-6.5, -2.5, -0.32, 0, -6.5, -2.5, [0.42, 0.43, 0.47]), boxAt(-2.62, -2.5, -0.025, 0.006, -6.5, -2.5, [0.95, 0.76, 0.18])]);
    const railP = [];
    const A = new THREE.Vector3(-2.5, 1.0 + rs * 0.5, -2.55), Bp = new THREE.Vector3(2.5, 1.0 + rs * 5, -2.55);
    for (const hgt of [0, -0.48]) {
      const len = A.distanceTo(Bp); const g = new THREE.BoxGeometry(len, 0.07, 0.07);
      g.rotateZ(Math.atan2(Bp.y - A.y, Bp.x - A.x)); g.translate(0, (A.y + Bp.y) / 2 + hgt, -2.55); railP.push(g);
    }
    for (const x of [-2.45, -0.8, 0.85, 2.45]) { const i = Math.min(4, Math.max(0, Math.floor(x + 2.5))); railP.push(boxAt(x - 0.035, x + 0.035, (i + 1) * rs, (i + 1) * rs + 1.0 + (x + 2.5) / 5 * rs, -2.59, -2.51)); }
    const railG = mergeGeometries(railP);
    const fixG = mergeGeometries([boxAt(-6.05, -5.75, 2.16, 2.42, -4.62, -4.18), boxAt(-6.32, -6.14, 2.3, 2.62, -4.5, -4.3)]);
    const N = (FL1 + 1) * 4;
    const mFl = new THREE.InstancedMesh(flightG, surfMat(Us, LS, { vcol: true, color: '#ffffff' }), N);
    const mLd = new THREE.InstancedMesh(landG, surfMat(Us, LS, { vcol: true, color: '#ffffff', pattern: 4 }), N);
    const mRl = new THREE.InstancedMesh(railG, surfMat(Us, LS, { color: '#d9cfb6', em: '#ffe6c8', emAmt: 0.2 }), N);
    const mFx = new THREE.InstancedMesh(fixG, surfMat(Us, LS, { color: '#3a0a08', em: '#ff2a1a', emAmt: 1.7, band: 0 }), N);
    const o = new THREE.Object3D(); const glowPts = [], phonePts = [];
    let i = 0;
    for (let f = 0; f <= FL1; f++) for (let k = 0; k < 4; k++) {
      o.position.set(SX, f * FH + k * R4, SZ); o.rotation.set(0, -k * Math.PI / 2, 0); o.updateMatrix();
      mFl.setMatrixAt(i, o.matrix); mLd.setMatrixAt(i, o.matrix); mRl.setMatrixAt(i, o.matrix); mFx.setMatrixAt(i, o.matrix);
      const th = -k * Math.PI / 2, c = Math.cos(th), s = Math.sin(th);
      const wrld = (lx, lz) => [SX + lx * c + lz * s, 0, SZ - lx * s + lz * c];
      const lw = wrld(-5.9, -4.4);
      glowPts.push([lw[0], f * FH + k * R4 + 2.3, lw[2]]);
      if (phoneOn(f, k)) { const o2 = phoneOff(f, k); const pw = wrld(-5.9 + 2.4 * o2 - 1.2, -4.4 + 1.9 - 2.6 * o2); phonePts.push([pw[0], f * FH + k * R4 + 1.05, pw[2], (f * 4 + k) % 17]); }
      i++;
    }
    for (const m of [mFl, mLd, mRl, mFx]) { m.frustumCulled = false; m.instanceMatrix.needsUpdate = true; stw.add(m); }
    inkOutline(mFl, 0.022); inkOutline(mRl, 0.018); inkOutline(mLd, 0.022);
    stw.add(glowField(glowPts, { size: 1.3, inten: 1.6, U: Us, fogK: 0.1 }));
    const ph = glowField(phonePts, { color: [0.8, 0.86, 1.0], size: 0.64, inten: 2.2, U: Us, fogK: 0.07 });
    ph.material.uniforms.uTw.value = 1; stw.add(ph);
    // dinding poros (sisi dalam kotak) — lubang pintu di lantai 612
    const H = (FL1 + 1) * FH + 3;
    const wg = new THREE.BoxGeometry(13, H + 1, 13); wg.translate(SX, H / 2 - 0.5, SZ);
    stw.add(new THREE.Mesh(wg, surfMat(Us, LS, { color: '#5d6a66', pattern: 3, side: THREE.BackSide,
      discard: `if (abs(vW.x - (${DOORX.toFixed(2)})) < 0.6 && vW.z < ${(SZ - 6.2).toFixed(2)} && vW.y > ${Y0.toFixed(3)} && vW.y < ${(Y0 + 2.22).toFixed(3)}) discard;` })));
    stw.add(new THREE.Mesh(boxAt(SX - 6.5, SX + 6.5, -0.4, 0.12, SZ - 6.5, SZ + 6.5), surfMat(Us, LS, { color: '#55595e', pattern: 4 })));
  }
  // kerumunan tangga: PADAT di tiap anak tangga & bordes, semua lantai (berebut turun)
  const stList = [];
  {
    const r2 = rng(77);
    for (let f = 0; f <= FL1; f++) {
      for (let k = 0; k < 4; k++) {
        const th = -k * Math.PI / 2, c = Math.cos(th), s = Math.sin(th);
        const put = (lx, lz, ly, along) => {
          // pengecualian di lantai 612: jalur kamera dari pintu + tempat tokoh di pagar
          if (f === 612 && k === 0 && lx < -2.5 && lz < -2.5) return;   // bordes tokoh: dikosongkan
          const x = lx * c + lz * s, z = -lx * s + lz * c;
          const y = f * FH + k * R4 + ly;
          const dx = along[0] * c + along[1] * s, dz = -along[0] * s + along[1] * c;
          const yaw = r2() < 0.55 ? Math.atan2(-x, -z) + (r2() - 0.5) * 1.3 : Math.atan2(dx, dz) + (r2() - 0.5) * 0.6;
          stList.push({ x: SX + x, y, z: SZ + z, yaw });
        };
        // di anak tangga: 3 baris memanjang, berdesakan turun
        for (let j = 0; j < 21; j++) { const lx = -2.3 + r2() * 4.6, st = Math.min(4, Math.max(0, Math.floor(lx + 2.5))); put(lx, -6.1 + r2() * 3.3, (st + 1) * rs, [-1, 0]); }
        // di bordes: berdesakan menunggu giliran
        for (let j = 0; j < 13; j++) put(-6.2 + r2() * 3.6, -6.2 + r2() * 3.6, 0, [0, 1]);
      }
    }
  }
  const stCrowd = staticCrowd(ctx.atlasPanic, stList, 91, 0.25);
  patchCrowd(stCrowd, Us, LS, [0.15, 0.082, 0.09]);
  stw.add(stCrowd.mesh);
  {
    const p2 = [], r3 = rng(5);
    for (let i = 0; i < 1500; i++) { const a = r3() * Math.PI * 2, rr = 1.6 + r3() * 3.2; p2.push({ p: [SX + Math.cos(a) * rr, r3() * FL1 * FH, SZ + Math.sin(a) * rr], s: 2.2 + r3() * 2.5, vel: [0, 0.15, 0] }); }
    stw.add(steamField(p2, Us, LS, { op: 0.13, tint: [0.9, 0.85, 0.85], near: 1.5 }));
  }

  // ============ SET C: eksterior malam ============
  const ext = new THREE.Group(); scene.add(ext);
  const W = buildWorld(ext, { s: -1, v0: 0, v1: 0 }, 300);
  W.sky.visible = false; W.clouds.visible = false; W.paint.visible = false; W.gates.visible = false;
  ext.add(nightSky());
  const gatesN = nightGates(GATES); ext.add(gatesN);
  {
    const bm = W.building.material;
    bm.uniforms.uRedBand = { value: 1 };
    bm.fragmentShader = bm.fragmentShader
      .replace('uniform float uBlackout;', 'uniform float uBlackout; uniform float uRedBand;')
      .replace('gl_FragColor = vec4(applyFog(c * 1.02, vW), 1.0); return;', 'gl_FragColor = vec4(applyFog(c * 1.02 * uLight, vW), 1.0); return;')
      .replace('c = mix(c, vec3(1.0,0.35,0.12) * (0.6 + 0.4 * win), uHeat);',
        `c = mix(c, vec3(1.0,0.35,0.12) * (0.6 + 0.4 * win), uHeat); c *= uLight;
         float rdot = isB * (1.0 - smoothstep(0.18, 0.3, abs(fract(u / 16.0) - 0.5))) * (1.0 - far) + isB * far * 0.35;
         c = mix(c, vec3(1.0, 0.07, 0.05), clamp(rdot, 0.0, 1.0) * uRedBand);`);
    bm.needsUpdate = true;
    for (const [k, v] of [['uFogSun', new THREE.Color(0.06, 0.045, 0.08)], ['uFogAnti', new THREE.Color(0.06, 0.045, 0.08)], ['uFogDen', 1 / 15000], ['uLight', 0.2]]) {
      ext.traverse((ob) => { const m = ob.material; if (m && m.uniforms && m.uniforms[k]) m.uniforms[k].value = v; });
    }
    bm.uniforms.uLight.value = 0.42; bm.uniforms.uBlackout.value = 1;
  }
  const Ue = lightU({ amb: [0.3, 0.28, 0.42], red: [1.0, 0.13, 0.09], fog: [0.06, 0.045, 0.08], fogD: 1 / 9000 });
  const LE = extLamps();
  const jamList = [], r4 = rng(303);
  for (let i = 0; i < 6200; i++) { const x = (r4() - 0.5) * 150, z = 5001.5 + r4() * 26; jamList.push({ x, y: 0, z, yaw: (r4() - 0.5) * (r4() < 0.85 ? 1.2 : 6.28) }); }
  for (let i = 0; i < 9000; i++) { const z = 5027 + Math.pow(r4(), 1.4) * 95, w = 75 + (z - 5027) * 1.1; const x = (r4() - 0.5) * 2 * w; jamList.push({ x, y: 0, z, yaw: Math.atan2(x * 0.004, 1) + (r4() - 0.5) * 1.0 }); }
  for (let i = 0; i < 4500; i++) { const x = -175 + r4() * 100, z = 5001.5 + Math.pow(r4(), 1.3) * 60; jamList.push({ x, y: 0, z, yaw: (r4() < 0.6 ? Math.PI / 2 : 0) + (r4() - 0.5) * 1.2 }); }
  const jam = staticCrowd(ctx.atlasPanic, jamList, 404, 1.0);
  patchCrowd(jam, Ue, LE, [0.03, 0.03, 0.04]); ext.add(jam.mesh);
  const r5 = rng(808);
  const flow = new GpuCrowd(ctx.atlasPanic, 'PLAZA', 26000, () => {
    const sx = (r5() - 0.5) * 120, sz = 5002 + r5() * 4;
    const gx = sx * 2.4 + (r5() - 0.5) * 300, gz = 5140 + r5() * 330;
    const len = Math.hypot(gx - sx, gz - sz), spd = 2.4 + r5() * 1.8, ds = pickDesign(r5);
    return { a: [sx, sz, gx, gz], b: [ds, r5() * 10, ds >= 4 ? 1 : 0.94 + r5() * 0.12, 0], c: [r5(), spd / len], shirt: SHIRTS[Math.floor(r5() * SHIRTS.length)] };
  });
  flow.mat.uniforms.uWalk.value = 1.7;
  patchCrowd(flow, Ue, LE, [0.03, 0.03, 0.04]); ext.add(flow.mesh);
  const phones = glowField(jamList.filter((_, i) => i % 7 === 0).map((q, i) => [q.x + 0.15, 1.45, q.z + 0.1, i % 13]), { color: [0.85, 0.92, 1.0], size: 0.9, inten: 0.75, fogK: 0.15 });
  phones.material.uniforms.uTw.value = 1; ext.add(phones);
  ext.add(glowField([[0, 84, 5003], [-600, 84, 5003], [600, 84, 5003], [-1200, 84, 5003], [1200, 84, 5003]], { color: [1, 0.1, 0.06], size: 90, inten: 0.55, fogK: 0.0 }));
  ext.add(glowField([[0, 82, 5002]], { color: [1, 0.25, 0.15], size: 14, inten: 1.2, fogK: 0.0 }));
  ext.add(glowField([[-105, 38, 5001.5]], { color: [1, 0.2, 0.12], size: 9, inten: 1.1, fogK: 0.0 }));

  // ============ tokoh utama (dua salinan: diterangi lampu koridor / lampu tangga) ============
  const heroC = heroSprite(TX.panikL, 1.78); patchHero(heroC, Uc, LC, [0.1, 0.075, 0.08]); scene.add(heroC);
  const heroS = heroSprite(TX.back, 1.78); patchHero(heroS, Us, LS, [0.09, 0.07, 0.075]); scene.add(heroS);

  // ============ gerak tokoh ============
  const runV = (t) => 7.4 * S(t, 76.9, 77.18) * (1 - S(t, 78.12, 78.34));
  const hxT = table(76.0, 79.0, 0.002, (t) => -runV(t), HERO0[0]);
  const DOORP = [DOORX, 4986.4];
  function heroAt(t) {
    if (t < 76.9) return { p: [HERO0[0] + Math.sin(t * 7.3) * 0.01, Y0, HERO0[1]], tex: t < 74.3 ? TX.panikL : TX.panik, mode: 'front' };
    const ph = Math.floor((t - 76.9) * 11.5);
    const bob = Math.abs(Math.sin((t - 76.9) * 11.5 * Math.PI / 2)) * 0.06;
    if (t < 78.28) return { p: [hxT(t), Y0 + bob * S(t, 76.9, 77.1), HERO0[1]], tex: TX.run[((ph % 4) + 4) % 4], mode: 'move', d: [-1, 0] };
    if (t < 78.86) {
      const xa = hxT(78.28);
      let x, z, d;
      if (t < 78.5) { const u = seg(t, 78.28, 78.5); x = lerp(xa, DOORP[0], u); z = lerp(HERO0[1], DOORP[1], ease.io(u) * 0.7 + u * 0.3); d = [DOORP[0] - xa, DOORP[1] - HERO0[1]]; }
      else { const u = ease.out(seg(t, 78.5, 78.86)); x = lerp(DOORP[0], RAIL[0], u); z = lerp(DOORP[1], RAIL[1], u); d = [RAIL[0] - DOORP[0], RAIL[1] - DOORP[1]]; }
      return { p: [x, Y0 + bob * (1 - S(t, 78.7, 78.86)), z], tex: TX.run[((ph % 4) + 4) % 4], mode: 'move', d };
    }
    return { p: [RAIL[0], Y0, RAIL[1]], tex: t > 89.5 ? TX.panik : TX.back, mode: 'fixed' };
  }

  // ============ kamera ============
  const P = (x, y, z) => [x, Y0 + y, z];
  const camA = camPath([
    { t: 72.96, p: P(-103.4, 2.55, 4985.1), look: P(-114, 1.45, 4984.3), fov: 56, roll: -6 },
    { t: 73.75, p: P(-106.6, 2.0, 4984.85), look: P(-114, 1.3, 4984.1), fov: 51, roll: -3 },
    { t: 74.45, p: P(-109.0, 1.6, 4984.55), look: P(-114, 1.3, 4984.0), fov: 46, roll: 1 },
    { t: 75.45, p: P(-110.7, 1.48, 4984.32), look: P(-114, 1.28, 4984.0), fov: 42, roll: 0 },
    { t: 76.50, p: P(-111.7, 1.43, 4984.2), look: P(-114, 1.27, 4984.0), fov: 39, roll: -1.5 },
    { t: 76.82, p: P(-112.0, 1.42, 4984.1), yaw: -89, pitch: -5, fov: 41, roll: -1 },
    { t: 76.96, p: P(-113.1, 1.36, 4981.95), yaw: -152, pitch: -4, fov: 56, roll: 2 },
    { t: 77.10, p: P(hxT(77.1) - 0.25, 1.2, 4982.1), yaw: -180, pitch: -4, fov: 64, roll: 3 },
    { t: 77.45, p: P(hxT(77.45) - 0.08, 1.15, 4982.05), yaw: -180, pitch: -3, fov: 64, roll: 1 },
    { t: 77.80, p: P(hxT(77.8) - 0.08, 1.15, 4982.05), yaw: -180, pitch: -3, fov: 64, roll: -1 },
    { t: 78.12, p: P(hxT(78.12) - 0.2, 1.15, 4982.1), yaw: -180, pitch: -3, fov: 64, roll: 0 },
    { t: 78.38, p: P(-124.2, 1.3, 4983.0), yaw: -182, pitch: -2, fov: 62, roll: 2 },
    { t: 78.62, p: P(-124.45, 1.5, 4986.25), yaw: -178, pitch: -4, fov: 64, roll: 0 },
    { t: 78.86, p: P(-124.3, 1.65, 4987.7), look: P(RAIL[0] + 0.5, 1.0, RAIL[1] + 1.2), fov: 62, roll: -2 },
  ]);
  // --- shot 26a: BORDES (78,86–80,05). Kamera setinggi mata di bordes lantai 612: anak tangga turun,
  //     pagar, kerumunan, kolam lampu merah -> penonton tahu ini tangga SEBELUM menatap ke bawah.
  // --- shot 26b: dolly zoom. Kamera di sisi poros (bukan di tengah) + yaw miring -> perspektif ruang,
  //     bukan pola simetris. Kamera TURUN sambil fov melebar (jarak ke bordes acuan = K / tan(fov/2)).
  const VX = SX - 1.35, VZ = SZ - 1.35, VK = 1.75;
  const vfov = (t) => lerp(32, 96, ease.io(seg(t, 80.05, 83.25)));
  const vdist = (t) => VK / Math.tan(THREE.MathUtils.degToRad(vfov(t)) / 2);
  const vyaw = (t) => 26 + 24 * ease.io(seg(t, 80.05, 83.25));
  const vpit = (t) => lerp(-73, -86, ease.io(seg(t, 80.05, 83.25)));
  const vroll = (t) => lerp(4, -3, seg(t, 80.05, 83.25));
  const camB = camPath([
    { t: 78.86, p: P(SX - 4.4, 1.65, SZ - 6.2), look: P(SX - 3.8, 0.3, SZ + 0.4), fov: 76, roll: -3 },
    { t: 79.25, p: P(SX - 4.6, 1.72, SZ - 4.6), look: P(SX - 3.0, -1.3, SZ - 0.2), fov: 62, roll: -1 },
    { t: 79.60, p: P(SX - 3.9, 2.15, SZ - 3.2), look: P(SX + 0.2, -3.6, SZ + 0.2), fov: 50, roll: 2 },
    { t: 79.72, p: P(SX - 2.75, 2.15, SZ - 2.95), yaw: 44, pitch: -60, fov: 44, roll: 3 },
    { t: 79.85, p: P(SX - 1.95, 3.10, SZ - 1.95), yaw: 45, pitch: -66, fov: 38, roll: 4 },
    { t: 80.05, p: [VX, Y0 + vdist(80.05), VZ], yaw: vyaw(80.05), pitch: vpit(80.05), fov: 32, roll: 4 },
  ]);
  // --- shot 27: terjun bebas. Ketinggian murni VISUAL (poros periodik 4 lantai) + SATU lompatan
  //     sebesar kelipatan 4 lantai saat blur paling keras (84,45) -> seolah turun 1,8 km tapi
  //     kecepatan di layar tetap terbaca. Melambat di "6 MILIAR" supaya orang di bordes jelas.
  const rateF = (t) => {
    let v = lerp(3, 106, ease.io(seg(t, 83.3, 84.05)));
    v = lerp(v, 8.5, ease.io(seg(t, 84.95, 85.62)));
    v = lerp(v, 158, ease.in(seg(t, 86.78, 87.55)));
    return v * (1 - 0.86 * S(t, 87.82, 88.06));
  };
  const fyT = table(83.25, 89.0, 0.002, (t) => -rateF(t), Y0 + vdist(83.25));
  const TJ = 84.45, PB = 4 * FH;
  const JUMP = Math.round((fyT(87.95) - 38) / PB) * PB;
  const spinT = table(83.25, 89.0, 0.002, (t) => 18 + 1.0 * rateF(t), vyaw(83.25));
  const yawEnd = 180 + 360 * Math.round((spinT(88.0) - 180) / 360);
  console.log(`[a5] mulai ${(Y0 + vdist(83.25)).toFixed(0)} m, lompat ${JUMP.toFixed(0)} m di ${TJ}, 85,8=${(fyT(85.84) - JUMP).toFixed(0)} m, 87,95=${(fyT(87.95) - JUMP).toFixed(0)} m, 88,16=${(fyT(88.16) - JUMP).toFixed(0)} m`);
  function fall(t) {
    const y = fyT(t) - (t >= TJ ? JUMP : 0);
    const spin = spinT(t);
    let yaw = lerp(spin, yawEnd, S(t, 87.5, 88.02));
    const a = THREE.MathUtils.degToRad(225 + (spin - vyaw(83.25)) * 0.3);
    let pitch = lerp(-86, -69, ease.out(seg(t, 83.25, 84.3)));
    pitch = lerp(pitch, -37, S(t, 85.0, 85.6) * (1 - S(t, 86.52, 86.98)));
    pitch = lerp(pitch, -6, S(t, 87.45, 88.04));
    let fov = lerp(96, 86, S(t, 83.25, 84.1));
    fov = lerp(fov, 72, S(t, 85.2, 85.8) * (1 - S(t, 86.5, 86.95)));
    fov = lerp(fov, 84, S(t, 87.5, 88.05));
    const roll = 7 * Math.sin((t - 83.25) * 1.55) + 3 * Math.sin((t - 83.25) * 0.72);
    const dz = 46 * Math.pow(Math.max(0, t - 87.9), 2);
    const pos = new THREE.Vector3(SX + Math.sin(a) * 1.91, y, SZ + Math.cos(a) * 1.91 + dz);
    return { pos, dir: dirFrom(yaw, pitch), fov, roll, yaw, pitch };
  }
  const fA = fall(88.16), fB = fall(88.26);
  const camE = camPath([
    { t: 88.16, p: fA.pos.toArray(), yaw: fA.yaw, pitch: fA.pitch, fov: fA.fov },
    { t: 88.26, p: fB.pos.toArray(), yaw: fB.yaw, pitch: fB.pitch, fov: fB.fov },
    { t: 88.44, p: [SX + 2, 16, 5020], yaw: fB.yaw - 50, pitch: -16, fov: 70, roll: -6 },
    { t: 88.72, p: [-70, 6, 5060], yaw: fB.yaw - 140, pitch: 2, fov: 64, roll: -3 },
    { t: 89.12, p: [-38, 2.8, 5067], look: [0, 5, 5000], fov: 66, roll: 0 },
    { t: 89.55, p: [-35.5, 2.7, 5068.6], look: [2, 5.5, 5000], fov: 64 },
    { t: 89.80, p: [-34.6, 2.7, 5069.2], look: [2, 6, 5000], fov: 63 },
    { t: 89.97, p: [-34.4, 3.1, 5069.4], yaw: null, pitch: 76, fov: 64 },
  ].map((k, i, a) => { if (k.yaw === null) { const pr = a[i - 1]; const [y] = ypOf(new THREE.Vector3(pr.look[0] - pr.p[0], pr.look[1] - pr.p[1], pr.look[2] - pr.p[2])); k.yaw = y; } return k; }));
  const L = (lx, y, lz) => [SX + lx, Y0 + y, SZ + lz];
  const camF = camPath([
    { t: 89.95, p: L(-1.55, 1.55, -1.55), yaw: -45, pitch: -66, fov: 52, roll: 4 },
    { t: 90.20, p: L(-1.86, 1.66, -1.86), yaw: -45, pitch: -12, fov: 46, roll: -1 },
    { t: 91.30, p: L(-2.02, 1.64, -2.02), yaw: -45, pitch: -11, fov: 42, roll: 0 },
  ]);
  const CUT_V = 80.05, CUT_F = 83.25, CUT_E = 88.16, CUT_Z = 89.955;
  function cam(t) {
    if (t < 78.86) return camA(t);
    if (t < CUT_V) return camB(t);
    if (t < CUT_F) return { pos: new THREE.Vector3(VX, Y0 + vdist(t), VZ), dir: dirFrom(vyaw(t), vpit(t)), fov: vfov(t), roll: vroll(t) };
    if (t < CUT_E) return fall(t);
    if (t < CUT_Z) return camE(t);
    return camF(t);
  }
  const shakeAmp = (t) => 0.006 * (t < 78.9 ? 1 : 0)
    + 0.016 * Math.exp(-Math.max(0, t - 75.95) * 4) * (t > 75.93 ? 1 : 0)
    + 0.05 * Math.exp(-Math.max(0, t - 78.4) * 7) * (t > 78.38 ? 1 : 0)
    + 0.022 * S(t, 83.4, 84.1) * (1 - S(t, 87.9, 88.1))
    + 0.09 * Math.exp(-Math.max(0, t - 88.2) * 6) * (t > 88.18 ? 1 : 0)
    + 0.012 * Math.exp(-Math.max(0, t - 90.0) * 5) * (t > 89.97 ? 1 : 0);

  const flick = (t) => {
    const w = Math.max(S(t, 75.9, 76.0) * (1 - S(t, 76.45, 76.6)), S(t, 78.38, 78.42) * (1 - S(t, 78.55, 78.62)), S(t, 89.0, 89.05) * (1 - S(t, 89.25, 89.3)));
    const r = Math.sin(Math.floor(t * 26) * 12.9898) * 43758.5453; const hsh = r - Math.floor(r);
    return 1 - w * (hsh > 0.45 ? 0.62 : 0.0) + 0.04 * Math.sin(t * 9.0);
  };
  // senter menyapu wajah-wajah lalu mengunci tokoh
  const spotTgt = camPath([
    { t: 72.96, p: [-119.5, Y0 + 1.25, 4982.4], yaw: 0, pitch: 0 },
    { t: 73.55, p: [-117.0, Y0 + 1.35, 4985.6], yaw: 0, pitch: 0 },
    { t: 74.05, p: [-115.2, Y0 + 1.25, 4983.2], yaw: 0, pitch: 0 },
    { t: 74.35, p: [HERO0[0], Y0 + 1.3, HERO0[1]], yaw: 0, pitch: 0 },
    { t: 77.0, p: [HERO0[0], Y0 + 1.25, HERO0[1]], yaw: 0, pitch: 0 },
  ]);

  const tmpV = new THREE.Vector3(), right = new THREE.Vector3();
  let gY = Y0;
  const act = {
    t0: T0, t1: T1, scene, blendIn: 0.35,
    get groundY() { return gY; },
    shutter: (t) => (t > 76.95 && t < 78.3 ? 0.3 : t > 89.98 ? 0.32 : t < 76.8 ? 0.4 : t > 83.3 && t < 88.0 ? 0.28 : 0.5),
    frame(t, camera) {
      const c = cam(t);
      applyCam(camera, c, shake(t, shakeAmp(t)));
      const cp = camera.position;
      gY = t < CUT_F ? Y0 : t < CUT_E ? cp.y - 3.5 : t < CUT_Z ? 0 : Y0;
      // set yang tampak
      const inCor = t < 79.2 || t >= CUT_Z, inSt = (t > 78.0 && t < CUT_E) || t >= CUT_Z, inExt = t >= CUT_E && t < CUT_Z;
      cor.visible = inCor; doorPivot.visible = inCor || inSt; stw.visible = inSt; ext.visible = inExt;
      // pintu
      doorPivot.rotation.y = 1.85 * (1 - Math.pow(1 - seg(t, 78.34, 78.5), 3)) - 0.12 * Math.sin(seg(t, 78.5, 78.9) * Math.PI) * (t > 78.5 ? 1 : 0);
      // cahaya
      const fl = flick(t);
      Uc.uFlick.value = fl; Us.uFlick.value = fl; Ue.uFlick.value = 0.85 + 0.15 * fl; gatesN.userData.mat.uniforms.uFlick.value = fl;
      // senter: koridor (dari HP di dekat kamera), tangga (wajah tokoh di akhir)
      camera.getWorldDirection(tmpV); right.crossVectors(tmpV, camera.up).normalize();
      if (t < 78.7) {
        const o = cp.clone().addScaledVector(right, -0.28).add(new THREE.Vector3(0, -0.32, 0));
        const hh = heroAt(t).p;
        const tg = spotTgt(t).pos.lerp(new THREE.Vector3(hh[0], hh[1] + 0.9, hh[2]), S(t, 76.85, 77.1));
        Uc.uSpotP.value.copy(o); Uc.uSpotD.value.copy(tg).sub(o).normalize();
        Uc.uSpotI.value = 1.32 - 0.62 * S(t, 76.6, 76.9) + 0.28 * S(t, 77.05, 77.3); Uc.uSpotCos.value = 0.968 - 0.045 * S(t, 76.85, 77.15);
        beam.setBeam(o, tg, 9, 9.5, 0.09 * (1 - S(t, 76.5, 76.78)));
      } else { Uc.uSpotI.value = 0; beam.setBeam(cp, cp.clone().add(tmpV), 1, 1, 0); }
      if (t >= CUT_Z) {
        const o = cp.clone().addScaledVector(right, 0.35).add(new THREE.Vector3(0, -0.55, 0));
        const tg = new THREE.Vector3(RAIL[0], Y0 + 1.42, RAIL[1]);
        Us.uSpotP.value.copy(o); Us.uSpotD.value.copy(tg).sub(o).normalize(); Us.uSpotI.value = 0.95; Us.uSpotCos.value = 0.982;
      } else Us.uSpotI.value = 0;
      // tokoh
      const h = heroAt(t);
      const useC = t < 78.62;
      heroC.visible = useC && inCor; heroS.visible = !useC && (t < 80.3 || t >= CUT_Z);
      const hm = useC ? heroC : heroS;
      hm.position.set(...h.p); hm.faceCam(camera);
      let tex = h.tex, sx = 1;
      if (h.mode === 'move') {
        const dl = Math.hypot(h.d[0], h.d[1]) || 1, dx = h.d[0] / dl, dz = h.d[1] / dl;
        const cx = h.p[0] - cp.x, cz = h.p[2] - cp.z, cl = Math.hypot(cx, cz) || 1;
        const al = (dx * cx + dz * cz) / cl;
        const dist = Math.hypot(cx, cz);
        if (al > 0.88 && dist > 2.6) tex = TX.back; else if (al < -0.62) tex = TX.panik; else sx = dx * right.x + dz * right.z >= 0 ? 1 : -1;
      }
      hm.setTex(tex); hm.scale.x = sx;
      // kerumunan
      corCrowd.update(t, new THREE.Vector3(h.p[0], 0, h.p[2]), true);
      stCrowd.update(t, t > 78.6 && t < 80.4 ? cp : undefined);
      jam.update(t); flow.update(t);
      steamC.material.uniforms.uT.value = t;
      stw.children.forEach((o) => { if (o.material && o.material.uniforms && o.material.uniforms.uT) o.material.uniforms.uT.value = t; });
      phones.material.uniforms.uT.value = t;
      W.update(-t);
    },
    post(t) {
      const dip = 0.42 * Math.exp(-Math.pow((t - 88.16) / 0.028, 2));
      const fl = 0.12 * Math.exp(-Math.pow((t - 78.42) / 0.05, 2)) + 0.16 * Math.exp(-Math.pow((t - 89.965) / 0.035, 2));
      const ex = S(t, 88.16, 88.42) * (1 - S(t, 89.88, 89.95));   // eksterior malam: lebih biru
      const st = S(t, 78.86, 79.15) * (1 - S(t, 88.05, CUT_E));    // di dalam poros tangga
      // babak paling gelap: kontras tinggi di sekitar 0,5 membuat bayangan jadi hitam pekat di layar HP.
      // Kontras diturunkan, terang diangkat lewat gain multiplikatif (hitam tetap hitam, midtone naik).
      const en = t >= CUT_Z ? 1 : 0;
      const g = lerp(lerp(lerp(1.25, 1.07, st), 1.0, ex), 1.02, en);
      return { sat: lerp(1.16, 1.34, st), fade: dip, flash: fl,
        tint: [g, g * (1 + 0.06 * ex), g * (1 + 0.3 * ex)], tintAmt: 1,
        vig: lerp(lerp(0.28, 0.24, st), 0.26, ex), contrast: lerp(lerp(1.08, 1.03, st), 1.08, ex) };
    },
    labels(t, camera, W2, H2) {
      const out = [];
      const a = pop(t, 81.36, 83.5);
      if (a.op > 0) out.push({ text: '1,8 KM', x: W2 / 2, y: H2 * 0.47, size: 0.15, op: a.op, scale: a.scale });
      const b = pop(t, 85.84, 87.75);
      if (b.op > 0) out.push({ text: '6 MILIAR', x: W2 / 2, y: H2 * 0.29, size: 0.135, op: b.op, scale: b.scale });
      return out;
    },
  };
  return act;
}
