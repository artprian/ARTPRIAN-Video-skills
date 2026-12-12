// a4_panas.js — Babak 4: 45,96–72,96 dtk (panas -> reaktor -> pendingin -> padam -> lift -> termometer).
// 17 45,96 masuk dari cahaya bola lampu (flash), tarik mundur: tokoh + bola lampu -> ribuan orang berlampu
//         -> zoom out panjang sampai satu lantai penuh berkilau (gedung terpotong di lantai itu). "× 8,3 MILIAR"
// 18 49,85 lantai-lantai di atasnya menumpuk kembali, 50,24 wipe thermal naik: gedung membara, udara bergelombang. "830 GW"
// 19 53,80 whip pan -> ladang: ratusan menara pendingin reaktor muncul bergelombang + uap, 57,1 menyala bersamaan
// 20 58,20 whip pan -> fasad dekat: kipas AC tiap lantai berputar, 60,2 gelombang biru dingin menyapu, tarik mundur lebar
// 21 63,32 crash turun + senja jadi malam, kedip 63,9 & 64,6, 65,30 PADAM berantai atas->bawah, 65,66 gelap + titik merah
// 22 66,18 smash cut: dalam lift penuh orang, 66,76 tersentak berhenti -> merah darurat, tilt ke kipas AC melambat & mati 68,46
// 23 68,95 whip tilt -> termometer dinding + jam time-lapse, "+10°C / JAM" 71,40, 72,5 dorong masuk cairan merah
import * as THREE from 'three';
import { buildWorld, B } from '../world.js';
import { staticCrowd, rng, pickDesign } from '../crowd.js';
import { camPath, shake, applyCam, ypFrom } from '../cam.js';
import { heroSprite, pop, ease, seg, setUniformAll } from '../kit.js';
import * as LW from './lib_a4_world.js';
import { makeLift, makeThermoWall } from './lib_a4_inside.js';

export const T0 = 45.96, T1 = 72.96;
const FY = 611 * B.floorH;           // lantai 612
const HX = -300, HZ = 3600;          // posisi tokoh di lantai itu
const LO = new THREE.Vector3(0, -20000, 0);    // kabin lift (terisolasi)
const TO = new THREE.Vector3(60, -20000, 0);   // dinding termometer
const sm = THREE.MathUtils.smoothstep;
const lerp = THREE.MathUtils.lerp;
const C = (h) => new THREE.Color(h);

// segmen kamera: A (17–18), B (19), C (20–21), L (22), T (23)
const TB = 53.80, TC = 58.20, TL = 66.18, TT = 68.95;

export async function create(ctx) {
  const scene = new THREE.Scene();
  const W = buildWorld(scene, { s: -99, v0: 0, v1: 0 }, 0);
  W.sky.visible = false; W.building.visible = false; W.paint.visible = false;
  const bld = LW.makeBuilding(); scene.add(bld);
  const sky = LW.makeSky(); scene.add(sky);
  const bu = bld.material.uniforms, su = sky.material.uniforms;
  const envObjs = [W.ground, W.ribbons, W.props, W.plaza, W.gates];

  // ---------- shot 17: lantai 612 ----------
  const R = rng(77);
  const people = [], bulbPos = [];
  for (let gx = -62; gx <= 62; gx += 1.32) for (let gz = -62; gz <= 62; gz += 1.32) {
    if (Math.hypot(gx, gz) > 62) continue;
    const x = HX + gx + (R() - 0.5) * 0.6, z = HZ + gz + (R() - 0.5) * 0.6;
    if (Math.hypot(x - HX, z - HZ) < 0.95) continue;
    if (Math.abs(x - HX - 0.02 * (z - HZ)) < 1.1 + 0.08 * (z - HZ) && z > HZ + 0.4 && z < HZ + 12) continue; // lorong kamera
    const d = pickDesign(R), s = d >= 4 ? 1 : 0.94 + R() * 0.12;
    people.push({ x, y: FY, z, yaw: (R() - 0.5) * 1.3, d, s });
    bulbPos.push({ x, y: FY + (d >= 4 ? 0.93 : 1.62 * s) + 0.24, z });
  }
  const crowd = staticCrowd(ctx.atlasPanic, people, 31, 0);
  const bulbs = LW.makeBulbs(bulbPos, 0.34);
  const hero = heroSprite(await ctx.heroTex('gerah'), 1.78); hero.position.set(HX, FY, HZ);
  const hBulb = LW.heroBulb(); hBulb.position.set(HX, FY + 1.72, HZ);
  const ceil = LW.makeCeiling(); ceil.position.y = FY + 3.0;
  const floor = LW.makeGlitterFloor(); floor.position.y = FY + 0.01;
  floor.material.uniforms.uHero.value.set(HX, HZ);
  ceil.material.uniforms.uC.value.set(HX + 0.6, HZ + 4.0);
  const interior = new THREE.Group(); interior.add(crowd.mesh, bulbs, hero, hBulb, ceil);
  scene.add(interior, floor);

  // ---------- shot 18: kabut panas ----------
  const hazes = [];
  for (const [z, x] of [[B.half + 60, 0], [B.half + 700, -800], [B.half + 1800, 600]]) { const h = LW.makeHaze(12000, 4200); h.position.set(x, 2100, z); scene.add(h); hazes.push(h); }

  // ---------- shot 19: menara pendingin ----------
  const tspots = [];
  {
    const r2 = rng(5);
    const nearStream = (x, z) => { if (z < B.half + 50) return false; for (const st of W.streams) { const p = st.at(z - B.half - 30); if (Math.abs(p.x - x) < 160) return true; } return false; };
    for (let gx = -13000; gx <= 13000; gx += 700) for (let gz = -13000; gz <= 16000; gz += 700) {
      const x = gx + (r2() - 0.5) * 420, z = gz + (r2() - 0.5) * 420;
      const cheb = Math.max(Math.abs(x), Math.abs(z));
      if (cheb < 5800 || cheb > 13200) continue;
      if (nearStream(x, z)) continue;
      const h = 520 + r2() * 200;
      tspots.push({ x, z, h, w: h * 0.6, r: r2() * 6.28 });
    }
  }
  const CAMB = new THREE.Vector3(3500, 0, 14000);
  for (const s of tspots) { const d = Math.hypot(s.x - CAMB.x, s.z - CAMB.z); s.t0 = 54.30 + Math.min(2.0, Math.pow(d / 16000, 0.8) * 2.1); }
  const towers = LW.makeTowers(tspots);
  const steam = LW.makeSteam(tspots.map((s) => ({ x: s.x, y: s.h * 0.98, z: s.z, s: s.w * 0.42, rise: s.h * 1.25, t0: s.t0 + 0.3, drift: 0.25, ph: (s.r % 1) })), 5, 0.32);
  const towerGrp = new THREE.Group(); towerGrp.add(towers, steam); scene.add(towerGrp);
  const towerScale = (t) => (i) => { const k = (t - tspots[i].t0) / 0.42; if (k <= 0) return 0; if (k >= 1) return 1; return 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2); };

  // ---------- shot 20: kipas AC dekat (lantai 580–616, x -700..500, tiap 8 m) ----------
  const fspots = [];
  for (let f = 580; f <= 616; f++) for (let x = -700; x <= 500; x += 8) fspots.push({ x: x + 4, y: f * B.floorH + 0.47 * B.floorH, z: B.half });
  const fans = LW.makeFans(fspots); scene.add(fans);

  // ---------- shot 22: lift ----------
  const lift = makeLift(); lift.position.copy(LO); scene.add(lift);
  const lp = [];
  { const r3 = rng(9);
    for (const [z, xs] of [[-1.55, [-1.6, -0.95, -0.3, 0.35, 1.0, 1.6]], [-0.85, [-1.75, -1.15, -0.55, 0.6, 1.2, 1.75]], [-0.15, [-1.55, -0.9, 0.95, 1.6]], [0.55, [-1.45, 1.45]]])
      for (const x of xs) { const d = pickDesign(r3); lp.push({ x: LO.x + x + (r3() - 0.5) * 0.15, y: LO.y, z: LO.z + z + (r3() - 0.5) * 0.15, yaw: (r3() - 0.5) * 0.5, d, s: d >= 4 ? 1 : 0.95 + r3() * 0.1 }); } }
  const liftCrowd = staticCrowd(ctx.atlasPanic, lp, 44, 0);
  const hTexK = await ctx.heroTex('kaget', { pose: 'down' }), hTexP = await ctx.heroTex('panik');
  const lHero = heroSprite(hTexK, 1.78); lHero.position.set(LO.x, LO.y, LO.z + 0.35);
  const liftGrp = new THREE.Group(); liftGrp.add(lift, liftCrowd.mesh, lHero); scene.add(liftGrp);

  // ---------- shot 23: termometer ----------
  const thermo = makeThermoWall(); thermo.position.copy(TO);
  const tSteam = LW.makeSteam([[-1.05, 0.6], [1.05, 0.7], [-1.25, 1.9], [1.3, 2.7], [-1.2, 4.0], [1.25, 5.2]].map(([x, z], i) => ({ x: TO.x + x, y: TO.y + 0.05, z: TO.z + z, s: 0.34, rise: 2.9, t0: 68.7, drift: 0.4, ph: i * 0.17 })), 4, 0.3);
  // siluet orang gelisah di lorong (makin jauh makin kecil di frame)
  const tPeople = [[-0.95, 0.42, 0.3, 0], [1.0, 0.52, -0.35, 2], [-1.14, 1.55, 0.2, 1], [1.16, 1.85, -0.25, 3], [-1.2, 2.9, 0.3, 5], [1.22, 3.5, -0.2, 4]]
    .map(([x, z, yaw, d]) => ({ x: TO.x + x, y: TO.y, z: TO.z + z, yaw, d }));
  const tCrowd = staticCrowd(ctx.atlasPanic, tPeople, 61, 0);
  const thermoGrp = new THREE.Group(); thermoGrp.add(thermo, tSteam, tCrowd.mesh); scene.add(thermoGrp);
  const revs = (t) => 5 * ease.io(seg(t, 69.05, 72.80)) + 0.15 * seg(t, 68.95, 69.05);
  const level = (t) => { const r = revs(t); const k = Math.min(5, Math.floor(r) + sm(r % 1, 0.55, 0.95)); return 0.30 + 0.12 * k; };
  const liqTop = (t) => thermo.tubeY0 - 0.05 + 0.08 + level(t) * thermo.tubeH;
  const yLend = TO.y + liqTop(73.5);

  // ---------- jalur kamera ----------
  const withYP = (k) => { if (k.look) { const [y, p] = ypFrom(k.p, k.look); k.yaw = y; k.pitch = p; delete k.look; } return k; };
  const kA = [
    { t: 45.96, p: [HX + 0.03, FY + 1.91, HZ + 0.52], look: [HX, FY + 1.89, HZ], fov: 50 },
    { t: 46.40, p: [HX + 0.18, FY + 1.95, HZ + 2.0], look: [HX, FY + 1.42, HZ], fov: 50 },
    { t: 46.85, p: [HX + 0.45, FY + 2.15, HZ + 3.4], look: [HX, FY + 1.20, HZ], fov: 52 },
    { t: 47.25, p: [HX + 1.6, FY + 5.0, HZ + 8.5], look: [HX, FY + 2.2, HZ - 3], fov: 55 },
    { t: 47.85, p: [HX + 6, FY + 24, HZ + 34], look: [HX, FY + 10, HZ - 16], fov: 56 },
    { t: 48.55, p: [HX + 40, FY + 175, HZ + 250], look: [HX, FY + 60, HZ - 120], fov: 57 },
    { t: 49.25, p: [HX + 300, FY + 1800, HZ + 2400], look: [HX, FY, HZ - 600], fov: 58 },
    { t: 49.95, p: [-1000, FY + 9000, 12500], look: [-300, FY, 600], fov: 58 },
    { t: 50.90, p: [-8700, 640, 11000], look: [-5000, 930, 5000], fov: 60 },
    { t: 52.20, p: [-9150, 540, 10250], look: [-5000, 820, 5000], fov: 60 },
    { t: 53.55, p: [-9500, 470, 9400], look: [-5000, 760, 5000], fov: 60 },
  ].map(withYP);
  { const e = kA[kA.length - 1]; kA.push({ t: TB, p: [e.p[0] + 120, e.p[1], e.p[2] - 100], yaw: e.yaw + 55, pitch: e.pitch - 3, fov: 60 }); }
  const camA = camPath(kA);

  const kB = [
    { t: 54.15, p: [3500, 420, 14800], look: [-900, 1050, 5000], fov: 62 },
    { t: 55.40, p: [3350, 440, 14450], look: [-900, 1080, 5000], fov: 62 },
    { t: 56.60, p: [4200, 900, 15600], look: [-600, 900, 5000], fov: 61 },
    { t: 57.95, p: [6000, 2500, 19500], look: [0, 650, 3000], fov: 60 },
  ].map(withYP);
  kB.unshift({ t: TB, p: [3530, 430, 14860], yaw: kB[0].yaw - 45, pitch: kB[0].pitch + 2, fov: 64 });
  { const e = kB[kB.length - 1]; kB.push({ t: TC, p: [e.p[0] + 100, e.p[1] + 20, e.p[2] + 60], yaw: e.yaw + 50, pitch: e.pitch - 4, fov: 62 }); }
  const camB = camPath(kB);

  const kC = [
    { t: 58.45, p: [250, 1812, B.half + 30], yaw: -86, pitch: 2, fov: 62, roll: -4 },
    { t: 60.20, p: [70, 1806, B.half + 34], yaw: -83, pitch: 3, fov: 62, roll: -2 },
    { t: 61.00, p: [-60, 1828, B.half + 60], yaw: -70, pitch: 4, fov: 62 },
    withYP({ t: 62.20, p: [700, 2050, B.half + 900], look: [-1400, 1750, B.half], fov: 60 }),
    withYP({ t: 63.25, p: [3300, 1950, B.half + 2500], look: [-500, 1500, B.half], fov: 58 }),
    // 63,8+ : lebar, gedung utuh kaki-atap (siluet balok raksasa), truck pelan ke kanan
    withYP({ t: 63.95, p: [7150, 940, B.half + 4260], look: [4450, 710, B.half + 120], fov: 56 }),
    withYP({ t: 65.30, p: [7760, 880, B.half + 4210], look: [4550, 660, B.half + 100], fov: 55 }),
    withYP({ t: 66.30, p: [8260, 840, B.half + 4140], look: [4650, 630, B.half + 80], fov: 54 }),
  ];
  kC.unshift({ t: TC, p: [262, 1814, B.half + 29], yaw: -86 - 45, pitch: 1, fov: 64, roll: -6 });
  const camC = camPath(kC);

  const kL = [
    withYP({ t: TL, p: [LO.x + 0.05, LO.y + 1.58, LO.z + 2.0], look: [LO.x, LO.y + 1.32, LO.z - 1.0], fov: 70 }),
    withYP({ t: 66.70, p: [LO.x + 0.03, LO.y + 1.57, LO.z + 1.86], look: [LO.x, LO.y + 1.32, LO.z - 1.0], fov: 69 }),
    withYP({ t: 67.28, p: [LO.x + 0.0, LO.y + 1.57, LO.z + 1.80], look: [LO.x, LO.y + 1.52, LO.z - 1.0], fov: 68 }),
    withYP({ t: 67.62, p: [LO.x + 0.0, LO.y + 1.60, LO.z + 1.75], look: [LO.x, LO.y + 2.79, LO.z + 0.95], fov: 64 }),
    withYP({ t: 68.80, p: [LO.x + 0.0, LO.y + 1.72, LO.z + 1.60], look: [LO.x, LO.y + 2.79, LO.z + 0.95], fov: 58 }),
  ];
  { const e = kL[kL.length - 1]; kL.push({ t: TT, p: [e.p[0], e.p[1] - 0.05, e.p[2] + 0.05], yaw: e.yaw, pitch: e.pitch - 75, fov: 60 }); }
  const camL = camPath(kL);

  const kT = [
    { t: TT, p: [TO.x - 0.05, TO.y + 2.42, TO.z + 4.55], yaw: 0, pitch: 40, fov: 62 },
    { t: 69.25, p: [TO.x - 0.08, TO.y + 1.74, TO.z + 4.40], yaw: 0, pitch: -1.5, fov: 60 },
    { t: 71.40, p: [TO.x + 0.02, TO.y + 1.78, TO.z + 3.30], yaw: 1.5, pitch: -2.0, fov: 56 },
    withYP({ t: 72.40, p: [TO.x + 0.12, TO.y + 1.90, TO.z + 2.20], look: [TO.x + thermo.TX, TO.y + 1.92, TO.z], fov: 52 }),
    withYP({ t: 73.05, p: [TO.x + thermo.TX, yLend - 0.1, TO.z + 0.14 + 0.45], look: [TO.x + thermo.TX, yLend - 0.12, TO.z + 0.14], fov: 36 }),
    withYP({ t: 73.50, p: [TO.x + thermo.TX, yLend - 0.12, TO.z + 0.14 + 0.118], look: [TO.x + thermo.TX, yLend - 0.12, TO.z + 0.14], fov: 26 }),
  ];
  const camT = camPath(kT);

  const segOf = (t) => (t < TB ? 'A' : t < TC ? 'B' : t < TL ? 'C' : t < TT ? 'L' : 'T');
  const shakeAmp = (t) => {
    let a = 0;
    a += 0.9 * Math.exp(-Math.max(0, t - 57.10) * 5) * (t > 57.06 ? 1 : 0);          // reaktor menyala bersamaan
    a += 2.2 * Math.exp(-Math.max(0, t - 65.30) * 2.6) * (t > 65.28 ? 1 : 0) * (t < TL ? 1 : 0); // padam
    a += 0.6 * Math.exp(-Math.max(0, t - 63.84) * 8) * (t > 63.82 && t < 65 ? 1 : 0);
    return a;
  };
  const liftShake = (t) => 0.004 + 0.07 * Math.exp(-Math.max(0, t - 66.76) * 4.5) * (t > 66.74 ? 1 : 0);
  const bump = (t) => (t < 66.76 ? 0 : Math.exp(-(t - 66.76) * 6) * Math.sin((t - 66.76) * 22));

  // ---------- suasana ----------
  const FOGS = {
    dusk: [C('#ffc29a'), C('#e9a3b4')], therm: [C('#6a1c24'), C('#2c0a2a')], cool: [C('#7fa3c8'), C('#5f7fb0')], night: [C('#1a2036'), C('#0d1124')],
  };
  const fs = new THREE.Color(), fa = new THREE.Color();
  const mood = (t) => {
    const th = sm(t, 50.24, 50.9), cool = sm(t, 60.3, 61.3), night = sm(t, 63.38, 63.80), dark = sm(t, 65.98, 66.18);
    return { th, cool, night, dark };
  };
  const cloudC = new THREE.Color();

  const flick = (t) => {
    let f = 1;
    if (t > 63.92 && t < 63.99) f = 0.35;
    if (t > 64.62 && t < 64.69) f = 0.15; else if (t > 64.74 && t < 64.79) f = 0.5; else if (t > 64.86 && t < 64.90) f = 0.25;
    if (t > 65.27 && t < 65.30) f = 0.4;
    return f;
  };

  let gY = 0;
  return {
    t0: T0, t1: T1, scene, blendIn: 0.3,
    get groundY() { return gY; },
    shutter: (t) => {
      if (t < 46.9) return 0.3;
      if (Math.abs(t - TB) < 0.2 || Math.abs(t - TC) < 0.2 || Math.abs(t - TT) < 0.15) return 0.85;
      if (t > TL && t < 67.7) return 0.4;
      if (t > 69.2 && t < 72.4) return 0.35;
      return 0.5;
    },
    frame(t, camera) {
      const sg = segOf(t);
      const M = mood(t);
      // ---- kamera
      let c, sh = [0, 0, 0, 0];
      if (sg === 'A') c = camA(t); else if (sg === 'B') c = camB(t); else if (sg === 'C') c = camC(t); else if (sg === 'L') c = camL(t); else c = camT(t);
      if (sg === 'L') { sh = shake(t, liftShake(t)); sh[1] -= 0.10 * bump(t); }
      else if (sg !== 'T') sh = shake(t, shakeAmp(t));
      else sh = shake(t, 0.003);
      applyCam(camera, c, sh);
      gY = sg === 'A' && t < 49.6 ? FY : sg === 'L' || sg === 'T' ? LO.y : 0;

      // ---- visibilitas
      const ext = sg === 'A' || sg === 'B' || sg === 'C';
      for (const o of envObjs) o.visible = ext;
      W.clouds.visible = false;
      bld.visible = sky.visible = ext;
      for (const h of hazes) h.visible = ext && M.th > 0.01 && t < 61.5;
      interior.visible = sg === 'A' && camera.position.y - FY < 45;
      towerGrp.visible = sg === 'B';
      fans.visible = sg === 'C' && t < 61.9;
      liftGrp.visible = sg === 'L';
      thermoGrp.visible = sg === 'T';
      if (sg === 'C' && t > 66.0) W.gates.visible = false;

      // ---- dunia luar
      if (ext) {
        W.update(t);
        const th = M.th * (1 - M.cool);
        // langit & kabut sudah marun gelap sejak di dalam lantai (panas) -> label putih terbaca,
        // dan lanskap jauh tidak lagi merah muda senja saat gedung berkilau
        const thE = Math.max(th, 0.92 * sm(t, 46.70, 47.50) * (1 - sm(t, 50.90, 51.30)) * (1 - M.cool));
        const light = lerp(lerp(lerp(lerp(1, 0.32, thE), 0.85, M.cool), 0.15, M.night), 0.08, M.dark);
        fs.copy(FOGS.dusk[0]).lerp(FOGS.therm[0], thE).lerp(FOGS.cool[0], M.cool).lerp(FOGS.night[0], M.night);
        fa.copy(FOGS.dusk[1]).lerp(FOGS.therm[1], thE).lerp(FOGS.cool[1], M.cool).lerp(FOGS.night[1], M.night);
        for (const o of envObjs) LW.setMood(o, light, fs, fa);
        LW.setMood(bld, null, fs, fa);
        if (sg === 'B') LW.setMood(towerGrp, lerp(1, 0.85, th), fs, fa);
        if (sg === 'C') LW.setMood(fans, lerp(lerp(1, 0.9, M.cool), 0.3, M.night) * lerp(1, 0.35, M.dark), fs, fa);
        cloudC.setRGB(1, 1, 1).lerp(new THREE.Color(0.55, 0.20, 0.28), thE).lerp(new THREE.Color(0.2, 0.22, 0.32), M.night);
        for (const cl of W.clouds.children) cl.material.color.copy(cloudC);
        // langit sudah marun gelap sejak dalam lantai (panas) -> label putih terbaca di atas
        su.uTh.value = thE;
        su.uCoolS.value = M.cool; su.uNight.value = M.night;

        // gedung
        bu.uT.value = t;
        const cut = t < 49.85 ? FY + 3 : t < 50.42 ? lerp(FY + 3, B.h + 2, ease.io(seg(t, 49.85, 50.42))) : 1e9;
        bu.uCut.value = cut;
        bu.uHeat.value = t < 61.6 ? (t >= 50.2 ? 1 : 0) : 0;
        bu.uHeatY.value = lerp(-120, 2800, ease.out(seg(t, 50.24, 50.95)));
        bu.uWob.value = 0.6 * sm(t, 50.5, 51.2) * (1 - sm(t, 60.3, 61.0));
        bu.uFans.value = t > TC - 0.3 && t < 63.4 ? 1 : 0;
        bu.uLed.value = lerp(1, 0.35, M.night);
        const cx = t < 60.2 ? -1e9 : t < 60.75 ? lerp(-1300, 300, ease.io(seg(t, 60.2, 60.75))) : lerp(300, 7000, ease.in(seg(t, 60.75, 61.6)));
        bu.uCool.value = t > 60.2 ? 1 : 0; bu.uCoolX.value = t > 61.6 ? 1e6 : cx;
        bu.uEdge.value = sm(t, 60.2, 60.3) * (1 - sm(t, 61.0, 61.6)) * 0.9;
        bu.uNight.value = M.night;
        bu.uOffY.value = t < 65.30 ? 1e9 : lerp(2570, -30, Math.pow(seg(t, 65.30, 66.02), 1.15));
        bu.uFlick.value = flick(t);
        bu.uEmerg.value = sm(t, 65.62, 66.10);
        if (t > 61.6 && t < 63.4) bu.uHeat.value = 0;
        // lantai berkilau (tutup potongan)
        floor.visible = sg === 'A' && cut < B.h;
        floor.position.y = Math.min(cut, B.h) - (t < 49.85 ? 2.99 : 0.0);
        const fu = floor.material.uniforms; fu.uT.value = t;
        // kabut gelap di kejauhan saat kamera masih rendah -> pita atas frame gelap (label terbaca);
        // hilang saat kamera sudah tinggi supaya seluruh lantai berkilau tetap terlihat
        fu.uFogSun.value.setRGB(0.30, 0.08, 0.05); fu.uFogAnti.value.setRGB(0.22, 0.05, 0.07);
        fu.uFogDen.value = (1 / 2400) * (1 - sm(camera.position.y - FY, 240, 900));
        fu.uR.value = camera.position.y - FY < 45 ? 58 : 0;
        for (const h of hazes) { h.material.uniforms.uT.value = t; h.material.uniforms.uA.value = 0.32 * M.th * (1 - M.cool); }
      }
      // ---- interior lantai 612
      if (interior.visible) {
        crowd.update(t);
        bulbs.update(t, 1);
        hero.faceCam(camera);
        hBulb.rotation.y = hero.rotation.y;
        hBulb.halo.uniforms.uA.value = 0.9 + 0.1 * Math.sin(t * 9);
        ceil.material.uniforms.uHole.value = lerp(0, 14, sm(t, 46.55, 47.05)) + lerp(0, 9000, Math.pow(seg(t, 47.05, 48.4), 2));
      }
      // ---- menara + uap
      if (sg === 'B') {
        towers.set(towerScale(t));
        steam.update(t);
        steam.material.uniforms.uBoost.value = 1 + 0.35 * sm(t, 57.0, 57.4);
        towers.glow.opacity = 0.15 + 0.85 * sm(t, 57.0, 57.35);
        const tint = 1 - 0.25 * M.th; steam.material.uniforms.uTint.value.setRGB(1, 0.86 * tint + 0.14, 0.82 * tint + 0.1);
      }
      // ---- kipas AC
      if (sg === 'C') {
        const on = flick(t) * (t < 65.30 ? 1 : 1 - sm(t, 65.3, 65.5));
        fans.setSpin(t * 8.5);
        fans.setLed(t > 60.2 ? 1.0 * on : 0, t > 61.6 ? 1e6 : bu.uCoolX.value);
      }
      // ---- lift
      if (sg === 'L') {
        liftCrowd.update(t);
        const pre = t < 66.76;
        const fl = pre ? (0.75 + 0.25 * Math.sin(t * 61) * Math.sin(t * 23)) * (t > 66.40 && t < 66.46 ? 0.3 : 1) : 0;
        lift.lamps.uniforms.uEmA.value = 0.6 * fl;
        lift.emerg.uniforms.uEmA.value = pre ? 0 : 1.0;
        const lg = pre ? 0.55 + 0.4 * fl : 0.62;
        setUniformAll(liftGrp, 'uLight', lg);
        const sink = -0.05 * bump(t + 0.04);
        liftCrowd.mesh.position.y = sink; lHero.position.y = LO.y + sink;
        lHero.setTex(t < 66.80 ? hTexK : hTexP);
        lHero.faceCam(camera);
        // kipas plafon: 14 rad/s, melambat 67,80 -> berhenti 68,46
        const w0 = 14, tau = 0.66; let ph;
        if (t < 67.80) ph = w0 * (t - 66);
        else { const s = Math.min(1, (t - 67.80) / tau); ph = w0 * 1.80 + w0 * tau * (1 - Math.pow(1 - s, 3)) / 3; }
        lift.fan.rotation.y = ph;
        lift.led.uniforms.uEmA.value = t < 68.40 ? 0.9 : t < 68.46 ? 0.3 : 0;
      }
      // ---- termometer
      if (sg === 'T') {
        tSteam.update(t);
        tCrowd.update(t);
        setUniformAll(thermoGrp, 'uLight', 0.95);
        const r = revs(t);
        thermo.minH.rotation.z = -r * Math.PI * 2;
        thermo.hourH.rotation.z = -r * Math.PI * 2 / 12 - 0.9;
        thermo.liq.scale.y = liqTop(t) - (thermo.tubeY0 - 0.05);
      }
    },
    post(t) {
      const M = mood(t);
      const sg = segOf(t);
      const p = { sat: 1.12, fade: 0, flash: 0, tint: [1, 0.86, 0.72], tintAmt: 0.10, vig: 0.22, contrast: 1.06 };
      if (sg === 'A' || sg === 'B' || sg === 'C') {
        p.flash = 0.85 * (1 - ease.out(seg(t, 45.96, 46.42)));
        const th = M.th * (1 - M.cool);
        p.tint = [1, lerp(0.86, 0.78, th), lerp(0.72, 0.62, th)]; p.tintAmt = lerp(0.10, 0.22, th); p.contrast = lerp(1.06, 1.12, th); p.sat = lerp(1.12, 1.22, th);
        p.vig = lerp(0.22, 0.32, th);
        // 47,0-49,0: lautan manusia + lantai membara membuat SELURUH bawah frame nyaris putih,
        // dan caption putih ikut tenggelam. Caption adalah DOM di atas kanvas, jadi menggelapkan
        // gambar di sini TIDAK menyentuh hurufnya -> kontras balik tanpa efek teks apa pun.
        // 48,6-49,4 lantai membara nyaris putih seluruh frame -> butuh lebih gelap lagi di sana
        p.fade = Math.max(p.fade, (0.22 + 0.16 * sm(t, 48.55, 48.95)) * sm(t, 46.95, 47.25) * (1 - sm(t, 49.35, 49.70)));
        if (M.cool > 0) { p.tint = [lerp(p.tint[0], 0.80, M.cool), lerp(p.tint[1], 0.92, M.cool), lerp(p.tint[2], 1.12, M.cool)]; p.tintAmt = lerp(p.tintAmt, 0.30, M.cool); }
        if (M.night > 0) { p.vig = lerp(p.vig, 0.42, M.night); p.tint = [lerp(p.tint[0], 0.85, M.night), lerp(p.tint[1], 0.88, M.night), lerp(p.tint[2], 1.1, M.night)]; }
        if (sg === 'B') p.flash = 0.12 * Math.exp(-Math.max(0, t - 57.08) * 7) * (t > 57.06 ? 1 : 0);
        if (sg === 'C') { p.flash = 0.10 * sm(t, 60.18, 60.3) * (1 - sm(t, 60.3, 60.7)); p.fade = (1 - flick(t)) * 0.25 + 0.2 * M.dark; }
      } else if (sg === 'L') {
        const red = sm(t, 66.74, 66.84);
        p.tint = [lerp(1, 1, red), lerp(0.95, 0.30, red), lerp(1.0, 0.26, red)]; p.tintAmt = lerp(0.05, 0.62, red);
        p.vig = 0.45; p.contrast = 1.1;
        p.flash = 0.25 * Math.exp(-Math.max(0, t - 66.76) * 20) * (t > 66.75 ? 1 : 0);
      } else {
        const end = sm(t, 72.95, 73.45);
        p.tint = [lerp(1, 0.45, end), lerp(0.42, 0.05, end), lerp(0.36, 0.05, end)]; p.tintAmt = lerp(0.46, 1, end);
        p.vig = lerp(0.38, 0.2, end); p.contrast = 1.08;
      }
      return p;
    },
    labels(t, camera, W2, H2) {
      const out = [];
      const a = pop(t, 47.10, 48.95); if (a.op > 0) out.push({ text: '× 8,3 MILIAR', x: W2 / 2, y: H2 * 0.15, size: 0.11, op: a.op, scale: a.scale });
      const b = pop(t, 51.84, 53.62); if (b.op > 0) out.push({ text: '830 GW', x: W2 / 2, y: H2 * 0.15, size: 0.15, op: b.op, scale: b.scale });
      const c = pop(t, 71.40, 72.75); if (c.op > 0) out.push({ text: '+10°C / JAM', x: W2 / 2, y: H2 * 0.13, size: 0.105, op: c.op, scale: c.scale });
      return out;
    },
  };
}
