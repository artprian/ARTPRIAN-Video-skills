// a2_skala.js — Babak 1 bagian akhir: 12,10–21,38 dtk (frame valid s/d 21,9).
// 07 12,10 lanjut mulus dari pose akhir a1 (penggaris 2,5 KM) -> ayun kanan + turun ke sudut rendah di pojok kanan gedung;
//          siluet Burj Khalifa naik dari tanah ("setara"/"3"), #2 & #3 dijatuhkan menumpuk ("kali", "lipat"), label ×3
// 08 14,70 satu lantai (lantai 250, y=753 m) ditarik keluar dari fasad seperti laci raksasa berisi lautan manusia;
//          kamera roket naik melewati bibir laci lalu swoop rendah di atas kerumunan; "10 JUTA / LANTAI"
// 09 17,30 twist + tilt ke top-down; garis batas DKI Jakarta jatuh & terbentang di atas lantai, Monas ikon, "JAKARTA"
//    21,0  whip tilt naik super cepat (a3 crossfade 21,38–21,68)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildWorld, B, FOG, fogUniforms } from '../world.js';
import { pathCrowd, plazaCrowd, staticCrowd } from '../crowd.js';
import { camPath, shake, applyCam } from '../cam.js';
import { inkOutline, pop, ease, seg } from '../kit.js';
import { jakartaOutline, MONAS_LL, monasTex, LL0 } from './lib_a2_peta.js';

export const T0 = 12.10, T1 = 21.38;

const VH = '#include <common>\n#include <logdepthbuf_pars_vertex>\n';
const FH = '#include <logdepthbuf_pars_fragment>\n';
const sstep = THREE.MathUtils.smoothstep;

// ---- konstanta laci ----
const FLOOR = 250, YF = FLOOR * B.floorH;   // lantai 250, permukaan lantai y≈753 m
const D = 700;                               // jauh laci ditarik keluar (m)
const ZF = B.half;                           // fasad depan
const SPR = { x0: 2750, x1: 4150 };          // zona kerumunan sprite (dekat kamera)
// peta Jakarta (ikon): pusat di tengah laci supaya lantai mengisi penuh frame top-down
const MAP = { x: 3490, z: 5360, w: 24 };
// tumpukan Burj Khalifa di samping pojok kanan depan gedung
const BJ = { x: 5360, z: 5050, h: 828 };

// material datar (nilai tampilan langsung) + kabut
function flatMat(r, g, b, fog = true) {
  return new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uC: { value: new THREE.Vector3(r, g, b) }, uF: { value: fog ? 1 : 0 }, uOp: { value: 1 } },
    transparent: false,
    vertexShader: VH + `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: FH + FOG + `uniform vec3 uC; uniform float uF, uOp; varying vec3 vW; void main(){\n#include <logdepthbuf_fragment>\n vec3 c = uC * uLight; if (uF > 0.5) c = applyFog(c, vW); gl_FragColor = vec4(c, uOp); }`,
  });
}

// toon berwarna dengan 3 tingkat terang terhadap matahari senja
function toon3(r, g, b) {
  return new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uC: { value: new THREE.Vector3(r, g, b) } },
    vertexShader: VH + `varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: FH + FOG + `uniform vec3 uC; varying vec3 vW; varying vec3 vN; void main(){\n#include <logdepthbuf_fragment>\n float d = dot(normalize(vN), uSun); float l = d > 0.25 ? 1.0 : d > -0.05 ? 0.78 : 0.6; gl_FragColor = vec4(applyFog(uC * l * uLight, vW), 1.0); }`,
  });
}

// ---------- Burj Khalifa prosedural: menara bertingkat (8 setback jelas) + spire tipis di 15% teratas ----------
// Rok di bawah y=0 (-140..0) melebar ke atas: untuk unit yang ditumpuk, rok ini "menelan" spire unit di bawahnya
// sehingga ketiganya menyatu jadi SATU menara, bukan tiga benda melayang. Rok unit terbawah ada di bawah tanah.
function burjGeo() {
  const parts = [];
  const tier = (y0, y1, rBot, rTop, seg = 8) => {
    const g = new THREE.CylinderGeometry(rTop, rBot, y1 - y0, seg, 1); g.translate(0, (y0 + y1) / 2, 0); parts.push(g);
  };
  const disc = (y0, y1, r) => tier(y0, y1, r, r);
  // alas: batang penyembunyi spire (di bawah) + PELAT LEBAR -> sambungan antar unit jadi tangga keras
  tier(-150, -34, 50, 54); disc(-34, 0, 112);
  // badan: 6 tingkat dengan setback besar + bibir pelat tiap pergantian
  const T = [[0, 170, 100, 94], [170, 330, 82, 77], [330, 465, 66, 61], [465, 572, 50, 46], [572, 652, 37, 33], [652, 706, 26, 21]];
  T.forEach(([y0, y1, a2, b2], i) => { tier(y0, y1, a2, b2); if (i > 0) disc(y0 - 9, y0 + 9, a2 + 11); });
  disc(697, 712, 24);
  tier(706, 828, 10, 0.8, 6);  // spire = 122 m (14,7% dari 828)
  return mergeGeometries(parts.map((g) => { g.deleteAttribute('uv'); return g; }));
}
function burjMat() {
  return new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms() },
    vertexShader: VH + `varying vec3 vW; varying vec3 vN; varying float vY; void main(){ vY = position.y; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: FH + FOG + `varying vec3 vW; varying vec3 vN; varying float vY; void main(){\n#include <logdepthbuf_fragment>\n
      vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW);
      float d = dot(n, uSun);
      // siluet biru-abu gelap (kaca), bukan hijau
      vec3 shade = vec3(0.065,0.095,0.160), mid = vec3(0.100,0.145,0.240), lit = vec3(0.150,0.205,0.330);
      vec3 c = d > 0.3 ? lit : d > -0.05 ? mid : shade;
      // rim cahaya senja oranye di sisi yang menghadap matahari
      float fr = pow(1.0 - abs(dot(n, v)), 2.2);
      c += vec3(1.0,0.52,0.28) * fr * smoothstep(-0.05, 0.5, d) * 0.62;
      c += vec3(1.0,0.48,0.24) * smoothstep(0.6, 0.98, d) * 0.14;
      // garis lantai tipis (tekstur jendela halus)
      float fy = fract(vY / 14.0); float fw = fwidth(vY / 14.0);
      c *= 1.0 - 0.2 * (1.0 - smoothstep(0.0, fw * 1.5 + 0.02, min(fy, 1.0 - fy))) * (1.0 - smoothstep(0.3, 0.8, fw));
      // puncak menangkap cahaya senja
      c = mix(c, c * 1.25 + vec3(0.1,0.05,0.01), smoothstep(450.0, 828.0, vY) * 0.7);
      gl_FragColor = vec4(applyFog(c * uLight, vW), 1.0); }`,
  });
}

// ---------- karpet kepala (tampak atas) di lantai laci ----------
function carpetMat() {
  return new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uS: { value: 0 }, uHide: { value: new THREE.Vector4(SPR.x0, SPR.x1, 0, 0) } },
    vertexShader: VH + `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: FH + FOG + `uniform float uS; uniform vec4 uHide; varying vec3 vW;
    vec3 pal(float r){
      if (r < 0.09) return vec3(0.91,0.28,0.23); if (r < 0.18) return vec3(0.95,0.69,0.20); if (r < 0.27) return vec3(0.18,0.64,0.48);
      if (r < 0.36) return vec3(0.24,0.50,0.85); if (r < 0.45) return vec3(0.54,0.36,0.84); if (r < 0.54) return vec3(0.94,0.48,0.66);
      if (r < 0.63) return vec3(1.0,0.54,0.24); if (r < 0.72) return vec3(0.13,0.66,0.72); if (r < 0.81) return vec3(0.79,0.83,0.29);
      if (r < 0.90) return vec3(0.36,0.44,0.51); return vec3(0.96,0.89,0.76); }
    void main(){
      #include <logdepthbuf_fragment>
      vec2 p = vec2(vW.x, vW.z - uS);
      vec3 floorc = vec3(0.21,0.17,0.20);
      vec2 g = p / 1.0; vec2 cell = floor(g); vec2 f = fract(g) - 0.5;
      float r = h21(cell);
      f -= (vec2(h21(cell + 1.3), h21(cell + 2.7)) - 0.5) * 0.42;
      float an = h21(cell + 9.1) * 6.2832; f = mat2(cos(an), -sin(an), sin(an), cos(an)) * f;
      float there = step(0.07, h21(cell + 4.4));
      float el = length(f * vec2(1.0, 1.45)); float sh = (1.0 - smoothstep(0.40, 0.43, el)) * there; float ol = smoothstep(0.37, 0.40, el) * sh;
      vec2 hf = f - vec2(0.0, 0.05);
      float hr = length(hf); float hd = (1.0 - smoothstep(0.125, 0.15, hr)) * there; float hol = smoothstep(0.11, 0.135, hr) * hd;
      vec3 hair = mix(vec3(0.12,0.09,0.08), vec3(0.30,0.19,0.12), step(0.8, h21(cell + 5.1)));
      vec3 c = mix(floorc, pal(r), sh); c = mix(c, vec3(0.1,0.08,0.1), ol * 0.8);
      c = mix(c, hair, hd); c = mix(c, vec3(0.05,0.04,0.05), hol * 0.6);
      float fw = max(fwidth(g.x), fwidth(g.y)); float far = smoothstep(0.3, 0.8, fw);
      vec3 c1 = mix(vec3(0.52,0.42,0.43), pal(h21(floor(g / 3.0))), 0.78);
      vec3 c2 = mix(vec3(0.72,0.58,0.56), pal(h21(floor(g / 8.0) + 7.0)), 0.72);
      vec3 farc = mix(c1, c2, smoothstep(0.3, 0.8, fw / 3.0));
      c = mix(c, farc, far);
      // zona sprite -> lantai polos (orang 2D berdiri di sana)
      float hid = smoothstep(uHide.x, uHide.x + 40.0, p.x) * (1.0 - smoothstep(uHide.y - 2.0, uHide.y + 2.0, p.x));
      c = mix(c, floorc, hid * (1.0 - far));
      gl_FragColor = vec4(applyFog(c * uLight, vW), 1.0); }`,
  });
}

// jalur fasad satu lantai (dinding laci): dinding oranye + jendela menyala hangat
function stripMat(side) {
  return new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uYf: { value: YF } },
    vertexShader: VH + `varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: FH + FOG + `uniform float uYf; varying vec3 vW; varying vec3 vN; void main(){\n#include <logdepthbuf_fragment>\n
      vec3 n = normalize(vN); float d = dot(n, uSun); float lit = d > 0.25 ? 1.0 : d > -0.05 ? 0.78 : 0.6;
      vec3 wall = vec3(0.90,0.47,0.35) * lit;
      if (n.y > 0.5) { gl_FragColor = vec4(applyFog(vec3(0.62,0.42,0.38), vW), 1.0); return; }
      if (n.y < -0.5) { gl_FragColor = vec4(applyFog(vec3(0.36,0.22,0.26), vW), 1.0); return; }
      float u = abs(n.x) > 0.5 ? vW.z : vW.x;
      vec2 cell = vec2(u / 4.0, (vW.y - uYf) / 3.012); vec2 fc = fract(cell); vec2 fw = fwidth(cell);
      float wx = smoothstep(0.12 - fw.x, 0.12 + fw.x, fc.x) * (1.0 - smoothstep(0.88 - fw.x, 0.88 + fw.x, fc.x));
      float wy = smoothstep(0.22 - fw.y, 0.22 + fw.y, fc.y) * (1.0 - smoothstep(0.86 - fw.y, 0.86 + fw.y, fc.y)) * step(0.0, cell.y) * step(cell.y, 1.0);
      float far = smoothstep(0.25, 0.6, max(fw.x, fw.y));
      float win = mix(wx * wy, 0.45, far);
      vec3 c = mix(wall, vec3(1.0,0.84,0.52), win);
      gl_FragColor = vec4(applyFog(c * uLight, vW), 1.0); }`,
  });
}

export async function create(ctx) {
  const scene = new THREE.Scene();
  const PX = 450;
  const W = buildWorld(scene, { s: 7, v0: 0, v1: 1650 }, PX);
  const st = W.streams[7];
  const P = st.at(1200), hx = P.x, hz = P.z;

  // kerumunan sama seperti a1 (zona plaza & aliran #7) supaya pose awal identik
  const plaza = plazaCrowd(ctx.atlas, -PX, PX, B.half + 432, B.half + 4, 0.55, 11);
  const path = pathCrowd(ctx.atlas, st, 400, 1650, 46, 0.85, 3);
  scene.add(plaza.mesh, path.mesh);

  // ---- penggaris 2,5 KM (identik a1) ----
  const ruler = new THREE.Group();
  const rm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(40, B.h, 40), rm); bar.position.set(0, B.h / 2, 0); ruler.add(bar);
  for (const y of [0, B.h]) { const tk = new THREE.Mesh(new THREE.BoxGeometry(320, 40, 40), rm); tk.position.set(0, y, 0); ruler.add(tk); }
  ruler.position.set(2200, 0, B.half + 300); scene.add(ruler);

  // ---- tumpukan Burj Khalifa ----
  const bg = burjGeo(), bmat = burjMat();
  const burjs = [0, 1, 2].map(() => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(bg, bmat); m.frustumCulled = false; g.add(m);
    inkOutline(m, 2.6, '#121725');
    g.position.set(BJ.x, 0, BJ.z); g.rotation.y = 0.35; g.userData.sx = 1.3; scene.add(g);
    return g;
  });
  const LAND = [12.60, 12.84, 13.12];
  const burjAnim = (t) => {
    // #1 naik dari tanah, mendarat di "3"
    {
      const k = seg(t, 12.18, LAND[0]);
      const e = k < 1 ? 1 - Math.pow(1 - k, 3) : 1;
      const over = k >= 1 ? 22 * Math.exp(-(t - LAND[0]) * 14) * Math.cos((t - LAND[0]) * 30) : 0;
      burjs[0].position.y = -BJ.h * 1.02 + (BJ.h * 1.02) * e + over * (k >= 1 ? 1 : 0);
      burjs[0].visible = t > 12.17;
      burjs[0].scale.set(1, 1, 1);
    }
    // #2, #3 dijatuhkan dari atas, mendarat di "kali" & "lipat" + squash kecil
    for (let i = 1; i < 3; i++) {
      const tl = LAND[i], t0 = tl - 0.24, base = BJ.h * i;
      const g = burjs[i];
      g.visible = t > t0;
      if (t < tl) { const k = seg(t, t0, tl); g.position.y = base + 1900 * (1 - k * k); g.scale.set(1, 1.06, 1); }
      else { const u = t - tl; g.position.y = base; const sq = 0.9 + 0.1 * (1 - Math.exp(-u * 16) * Math.cos(u * 34)); g.scale.set(1 + (1 - sq) * 0.6, sq, 1 + (1 - sq) * 0.6); }
    }
  };

  // ---- laci raksasa (lantai 250) ----
  const DR = new THREE.Group(); scene.add(DR);
  const zBack = ZF - (D + 60), zFront = ZF + 0.6, len = zFront - zBack, zc = (zBack + zFront) / 2;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(9998.6, 1.6, len), toon3(0.52, 0.36, 0.36)); slab.position.set(0, YF - 0.8, zc); DR.add(slab);
  const cmat = carpetMat();
  const cg = new THREE.PlaneGeometry(9998, len - 1.6); cg.rotateX(-Math.PI / 2);
  const carpet = new THREE.Mesh(cg, cmat); carpet.position.set(0, YF + 0.02, zc - 0.4); carpet.frustumCulled = false; DR.add(carpet);
  const front = new THREE.Mesh(new THREE.BoxGeometry(9998.6, 4.6, 0.8), stripMat()); front.position.set(0, YF - 1.6 + 2.3, zFront - 0.4); DR.add(front);
  inkOutline(front, 0.12);
  for (const sx of [-1, 1]) { const sw = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.6, len), stripMat()); sw.position.set(sx * 4999.5, YF - 1.6 + 2.3, zc); DR.add(sw); inkOutline(sw, 0.12); }
  for (const m of [slab, front, carpet]) m.frustumCulled = false;
  // rongga di fasad tempat laci tercabut: gelap pekat, hanya garis tipis lampu plafon di bibir atas
  const slotMat = new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms() },
    vertexShader: VH + `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
#include <logdepthbuf_vertex>
}`,
    fragmentShader: FH + FOG + `varying vec2 vUv; varying vec3 vW; void main(){
#include <logdepthbuf_fragment>

      vec3 c = mix(vec3(0.020,0.018,0.035), vec3(0.055,0.045,0.07), vUv.y);
      c = mix(c, vec3(1.0,0.74,0.40), smoothstep(0.88, 0.99, vUv.y) * 0.85);
      gl_FragColor = vec4(applyFog(c * uLight, vW), 1.0); }`,
  });
  const slot = new THREE.Mesh(new THREE.PlaneGeometry(10000, 7.4), slotMat); slot.position.set(0, YF + 1.1, ZF + 0.25); slot.frustumCulled = false; scene.add(slot);
  // bayangan laci di fasad bawahnya (matahari rendah dari depan: turun ±0,2 m per m keluar)
  const shMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.022, 0.065, 0.085, THREE.LinearSRGBColorSpace), transparent: true, opacity: 0.74, depthWrite: false });
  const shG = new THREE.PlaneGeometry(10000, 1); shG.translate(0, -0.5, 0);
  const shadow = new THREE.Mesh(shG, shMat); shadow.position.set(0, YF - 1.6, ZF + 2.5); shadow.frustumCulled = false; scene.add(shadow);
  const drawerS = (t) => {
    const k = seg(t, 14.68, 15.55);
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const bump = k >= 1 ? 9 * Math.exp(-(t - 15.55) * 9) * Math.sin((t - 15.55) * 22) : 0;
    return D * e + bump;
  };

  // kerumunan sprite rapat di zona dekat (posisi keadaan "laci keluar"), digeser uOff mengikuti laci
  const list = [];
  { let s = 77; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const sp = 1.25;
    for (let x = SPR.x0; x < SPR.x1; x += sp) for (let z = ZF + 1.5; z < ZF + D - 1.2; z += sp) {
      if (rnd() > (x - SPR.x0) / 40) continue;
      list.push({ x: x + (rnd() - 0.5) * sp * 0.7, y: YF, z: z + (rnd() - 0.5) * sp * 0.7, yaw: rnd() * Math.PI * 2 });
    }
  }
  const crowd = staticCrowd(ctx.atlas, list, 31, 0);
  crowd.mat.vertexShader = crowd.mat.vertexShader
    .replace('uniform float uT;', 'uniform vec3 uOff; uniform float uScale; uniform float uKeep; uniform float uT;')
    .replace('P = aA.xyz +', 'P = aA.xyz + uOff +')
    .replace('float Hh = 1.78 * aB.z', 'float Hh = 1.78 * aB.z * uScale')
    .replace('if (kill) { gl_Position', 'if (aB.y > uKeep) kill = true; if (kill) { gl_Position');
  crowd.mat.uniforms.uOff = { value: new THREE.Vector3() };
  crowd.mat.uniforms.uScale = { value: 1 };
  crowd.mat.uniforms.uKeep = { value: 10 };
  scene.add(crowd.mesh);

  // ---- peta Jakarta (garis putih) + isi + Monas ----
  const outline = jakartaOutline(MAP.w);            // [{x,z}] lokal (utara = -z), tertutup
  const mapG = new THREE.Group(); scene.add(mapG);
  const lineMat = new THREE.ShaderMaterial({
    uniforms: { uProg: { value: 0 }, uOp: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: VH + `attribute float aS; varying float vS; void main(){ vS = aS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: FH + `uniform float uProg, uOp; varying float vS; void main(){\n#include <logdepthbuf_fragment>\n if (vS > uProg) discard; gl_FragColor = vec4(1.0, 1.0, 1.0, uOp); }`,
  });
  {
    const n = outline.length, pos = [], aS = [], idx = []; const wid = 0.68;
    let L = 0; const cum = [0];
    for (let i = 1; i <= n; i++) { const a = outline[i - 1], b = outline[i % n]; L += Math.hypot(b.x - a.x, b.z - a.z); cum.push(L); }
    for (let i = 0; i <= n; i++) {
      const p = outline[i % n], pr = outline[(i - 1 + n) % n], nx = outline[(i + 1) % n];
      let d1x = p.x - pr.x, d1z = p.z - pr.z, d2x = nx.x - p.x, d2z = nx.z - p.z;
      const l1 = Math.hypot(d1x, d1z), l2 = Math.hypot(d2x, d2z); d1x /= l1; d1z /= l1; d2x /= l2; d2z /= l2;
      let mx = -(d1z + d2z), mz = d1x + d2x; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml;
      const cosh = Math.max(0.45, mx * -d1z + mz * d1x);
      for (const sgn of [-1, 1]) { pos.push(p.x + mx * sgn * wid / 2 / cosh, 0, p.z + mz * sgn * wid / 2 / cosh); aS.push(cum[i] / L); }
      if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1)); g.setIndex(idx);
    const me = new THREE.Mesh(g, lineMat); me.position.y = 0.3; me.frustumCulled = false; me.renderOrder = 6; mapG.add(me);
  }
  const fillMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  {
    const sh = new THREE.Shape(outline.map((p) => new THREE.Vector2(p.x, -p.z)));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);
    const me = new THREE.Mesh(g, fillMat); me.frustumCulled = false; me.renderOrder = 5; mapG.add(me);
  }
  // Monas: ikon billboard (menghadap kamera), berdiri di titik Monas
  const mon = monasTex();
  const monMat = new THREE.MeshBasicMaterial({ map: mon, transparent: true, depthWrite: false, alphaTest: 0.3 });
  const MON_H = 13;
  const monG = new THREE.PlaneGeometry(MON_H * 0.32, MON_H); monG.translate(0, MON_H / 2, 0);
  const monas = new THREE.Mesh(monG, monMat); monas.frustumCulled = false; monas.renderOrder = 7; scene.add(monas);
  const monLocal = jakartaOutline.project(MONAS_LL, MAP.w);
  const MAP_LAND = 18.55;
  const mapAnim = (t, camera) => {
    const fall = seg(t, 17.98, MAP_LAND);
    mapG.position.set(MAP.x, YF + 0.6 + 13 * (1 - fall * fall), MAP.z);
    mapG.visible = t > 17.95 && t < 21.95;
    lineMat.uniforms.uProg.value = ease.out(seg(t, 17.92, 18.5)) * 1.001;
    const flash = t > MAP_LAND ? Math.exp(-(t - MAP_LAND) * 5) : 0;
    const jk = t > 19.54 ? Math.exp(-(t - 19.54) * 4) : 0;
    fillMat.opacity = sstep(t, 18.5, 18.7) * 0.07 + flash * 0.22 + jk * 0.16;
    // Monas
    const pm = pop(t, 19.50);
    monas.visible = t > 19.5;
    monas.position.set(MAP.x + monLocal.x, YF + 0.7, MAP.z + monLocal.z);
    monas.quaternion.copy(camera.quaternion);
    monas.scale.setScalar(Math.max(0.001, pm.scale * Math.min(1, (t - 19.5) / 0.08)));
  };

  // ---------- kamera ----------
  // salinan persis jalur a1 (untuk kecepatan di ujungnya) -> sambungan C1 tanpa loncat
  const Z = B.half;
  const camA1 = camPath([
    { t: 0.00, p: [25, 18, Z + 385], yaw: 0, pitch: -8, fov: 74, roll: -6 },
    { t: 0.50, p: [20, 17, Z + 370], yaw: 0, pitch: -4, fov: 64, roll: -3 },
    { t: 0.98, p: [10, 18, Z + 336], yaw: 0, pitch: 8, fov: 52, roll: 0 },
    { t: 1.38, p: [-60, 280, Z + 720], look: [0, 0, Z + 260], fov: 66, roll: 5 },
    { t: 1.95, p: [-480, 1180, Z + 3400], look: [0, 150, Z + 200], fov: 62, roll: 2 },
    { t: 2.42, p: [-700, 1650, Z + 4800], look: [0, 300, Z + 600], fov: 60, roll: 0 },
    { t: 2.88, p: [hx - 30, 240, hz + 650], look: [hx, 0, hz + 60], fov: 62, roll: -4 },
    { t: 3.12, p: [hx - 3, 5, hz - 5], yaw: 0, pitch: -8, fov: 62 },
    { t: 3.27, p: [hx + 0.5, 1.6, hz - 3.4], yaw: 120, pitch: -2, fov: 50 },
    { t: 3.44, p: [hx, 1.46, hz - 1.95], yaw: 180, pitch: -10, fov: 46 },
    { t: 4.08, p: [hx, 1.44, hz - 1.70], yaw: 180, pitch: -10, fov: 43 },
    { t: 4.30, p: [hx - 0.3, 1.5, hz - 1.7], yaw: 250, pitch: 12, fov: 52 },
    { t: 4.58, p: [hx - 2, 6, hz - 12], yaw: 360, pitch: 46, fov: 62, roll: -6 },
    { t: 5.15, p: [hx - 60, 200, Z + 420], yaw: 358, pitch: 52, fov: 66, roll: -10 },
    { t: 5.90, p: [-250, 900, Z + 110], yaw: 357, pitch: 62, fov: 72, roll: -4 },
    { t: 6.55, p: [-285, 1660, Z + 90], yaw: 358, pitch: 48, fov: 68, roll: 3 },
    { t: 6.90, p: [-300, 1990, Z + 150], yaw: 358, pitch: 22, fov: 64 },
    { t: 7.60, p: [-300, 2300, Z + 200], yaw: 358, pitch: 4, fov: 60 },
    { t: 8.30, p: [-300, 3250, Z + 330], look: [-300, 2500, 4720], fov: 58 },
    { t: 9.46, p: [-300, 3750, Z + 250], look: [-300, 2500, 4720], fov: 58 },
    { t: 10.20, p: [-2400, 3300, 9000], look: [-300, 1400, 4000], fov: 58 },
    { t: 11.00, p: [-3200, 1100, 15500], look: [0, 1100, 5000], fov: 58 },
    { t: 12.10, p: [-3400, 700, 17500], look: [200, 1200, 5000], fov: 58 },
  ]);
  const EPS = 0.004;
  const A1e = camA1(T0), A1p = camA1(T0 - EPS);
  const V = A1e.pos.clone().sub(A1p.pos).divideScalar(EPS);
  const VD = A1e.dir.clone().sub(A1p.dir).divideScalar(EPS);
  const VF = (A1e.fov - A1p.fov) / EPS;

  const YT = YF; // tinggi lantai laci
  const camB = camPath([
    { t: 12.10, p: [-3400, 700, 17500], look: [200, 1200, 5000], fov: 58 },
    // 07: ayun kanan + maju turun ke sudut rendah di pojok kanan
    { t: 12.62, p: [2300, 430, 12300], look: [4900, 1000, 5050], fov: 56, roll: -2 },
    { t: 13.25, p: [3800, 200, 9300], look: [5250, 700, 5050], fov: 62, roll: -1 },
    { t: 14.05, p: [4380, 125, 8650], look: [5280, 640, 5050], fov: 64 },
    { t: 14.62, p: [4620, 105, 8380], look: [5280, 650, 5050], fov: 64, roll: 1 },
    // 08a: crane cepat mundur-naik ke tampak 3/4 jauh -> seluruh laci terbaca sebagai balok keluar dinding
    { t: 15.08, p: [6150, 1560, 8150], look: [3250, 800, 5500], fov: 58, roll: 3 },
    { t: 15.64, p: [5420, 1280, 7260], look: [3120, 792, 5480], fov: 58, roll: 1.5 },
    // 08b: swoop turun ke lautan orang di atas laci
    { t: 15.96, p: [4700, 880, 6700], look: [3000, 788, 5500], fov: 60 },
    { t: 16.20, p: [4120, YT + 58, 5930], look: [2850, YT + 2, 5480], fov: 61 },
    { t: 16.58, p: [3890, YT + 21, 5672], look: [2700, YT + 2, 5420], fov: 62 },
    { t: 17.25, p: [3848, YT + 17, 5598], look: [2660, YT + 2, 5400], fov: 61, roll: -2 },
    // 09: twist + tilt ke top-down DI TENGAH laci (tidak ada ladang/horizon di bawah frame)
    { t: 17.85, p: [3566, YT + 52, 5404], yaw: -14, pitch: -84, fov: 58 },
    { t: 18.55, p: [3524, YT + 58, 5382], yaw: -5, pitch: -87.5, fov: 58 },
    { t: 19.55, p: [3494, YT + 63, 5364], yaw: 0, pitch: -88, fov: 58 },
    { t: 20.98, p: [3488, YT + 68, 5360], yaw: 3, pitch: -88, fov: 58 },
    // whip tilt naik
    { t: 21.40, p: [3484, YT + 150, 5392], yaw: 5, pitch: -12, fov: 64 },
    { t: 21.90, p: [3480, YT + 330, 5432], yaw: 6, pitch: 46, fov: 66 },
  ]);
  const cam = (t) => {
    const c = camB(t);
    const w = 1 - sstep(t, T0, T0 + 0.5);
    if (w > 0) {
      const dt = t - T0;
      c.pos.lerp(A1e.pos.clone().addScaledVector(V, dt), w);
      c.dir.lerp(A1e.dir.clone().addScaledVector(VD, dt).normalize(), w).normalize();
      c.fov += (A1e.fov + VF * dt - c.fov) * w;
      c.roll *= 1 - w;
    }
    return c;
  };
  const shakeAmp = (t) => {
    let a = 0;
    for (const tl of LAND) if (t > tl) a += 0.3 * Math.exp(-(t - tl) * 9);
    if (t > MAP_LAND) a += 0.35 * Math.exp(-(t - MAP_LAND) * 8);
    a += 0.12 * Math.max(0, 1 - Math.abs(t - 15.2) / 0.5);
    return a;
  };

  let gY = 0;
  return {
    t0: T0, t1: T1, scene,
    blendIn: 0,
    get groundY() { return gY; },
    // shutter sedikit dipendekkan saat kerumunan dekat supaya orang tetap terbaca
    shutter: (t) => 0.5 - 0.2 * sstep(t, 15.9, 16.1) * (1 - sstep(t, 17.2, 17.4)) - 0.38 * sstep(t, 17.9, 18.1) * (1 - sstep(t, 20.9, 21.05)),
    frame(t, camera) {
      const c = cam(t);
      applyCam(camera, c, shake(t, shakeAmp(t)));
      gY = camera.position.y > YF + 5 && camera.position.z < ZF + D + 400 && t > 15 ? YF : 0;
      W.update(t);
      for (let i = 0; i < 90; i++) W.clouds.children[i].visible = t < 13.6; // lapisan awan fasad (sudah keluar frame)
      plaza.update(t); path.update(t); crowd.update(t);
      // penggaris: keluar frame lalu dipudarkan (sebelum laci keluar)
      rm.opacity = 1 - sstep(t, 12.7, 13.1); ruler.visible = rm.opacity > 0.001;
      burjAnim(t);
      const s = drawerS(t);
      DR.position.z = s;
      shadow.scale.y = Math.max(0.01, s * 0.33); shadow.visible = s > 1;
      cmat.uniforms.uS.value = s - D;
      crowd.mat.uniforms.uOff.value.set(0, 0.12, s - D);
      crowd.mesh.visible = t > 15.85;
      // orang diperbesar & dijarangkan saat blur putar ke top-down, supaya di shot peta terbaca sosoknya
      const gw = sstep(t, 17.52, 17.80);
      crowd.mat.uniforms.uScale.value = 1 + 0.68 * gw;
      crowd.mat.uniforms.uKeep.value = 10 - 3.6 * gw;
      mapAnim(t, camera);
    },
    labels(t, camera, W2, H2) {
      const out = [];
      // penggaris 2,5 KM (sama dengan a1), ikut pudar
      const r = 1 - sstep(t, 12.36, 12.54);
      if (r > 0) {
        const p = new THREE.Vector3(2200, B.h, B.half + 300).project(camera);
        out.push({ text: '2,5 KM', x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2 - H2 * 0.045, size: 0.075, op: r });
      }
      // ×3 di samping tumpukan
      if (t > 13.1 && t < 14.75) {
        const q = pop(t, 13.14, 14.72);
        const p = new THREE.Vector3(BJ.x + 120, BJ.h * 2.1, BJ.z).project(camera);
        const x = Math.min(W2 * 0.8, Math.max(W2 * 0.2, (p.x * 0.5 + 0.5) * W2 + W2 * 0.17));
        const y = Math.min(H2 * 0.40, (-p.y * 0.5 + 0.5) * H2);
        out.push({ text: '×3', x, y, size: 0.16, op: q.op, scale: q.scale });
      }
      // BURJ KHALIFA tepat di bawah ×3 (langit gelap, jauh dari zona caption y 1200-1500 px)
      if (t > 13.88 && t < 14.75) {
        const q = pop(t, 13.92, 14.72);
        const p = new THREE.Vector3(BJ.x + 120, BJ.h * 2.1, BJ.z).project(camera);
        const x = Math.min(W2 * 0.78, Math.max(W2 * 0.22, (p.x * 0.5 + 0.5) * W2 + W2 * 0.17));
        const y = Math.min(H2 * 0.40, (-p.y * 0.5 + 0.5) * H2) + H2 * 0.082;
        out.push({ text: 'BURJ KHALIFA', x, y, size: 0.058, op: q.op, scale: q.scale });
      }
      // 10 JUTA / LANTAI
      if (t > 16.0 && t < 17.6) {
        const q = pop(t, 16.08, 17.45);
        out.push({ text: '10 JUTA<br><span style="font-size:0.5em">/ LANTAI</span>', x: W2 * 0.37, y: H2 * 0.155, size: 0.145, op: q.op, scale: q.scale });
      }
      // JAKARTA
      if (t > 19.4 && t < 21.3) {
        const q = pop(t, 19.54, 21.2);
        out.push({ text: 'JAKARTA', x: W2 * 0.5, y: H2 * 0.075, size: 0.115, op: q.op, scale: q.scale });
      }
      return out;
    },
  };
}
