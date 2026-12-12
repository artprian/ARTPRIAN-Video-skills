// world.js — dunia eksterior: langit, tanah, gedung balok raksasa, gerbang, sungai manusia (jauh),
// rumah/pohon (penanda skala), awan, angka lantai di fasad, tulisan di atap.
// Satuan meter. Gedung x,z ∈ [-5000,5000], tinggi 2500 m (830 lantai × 3,012 m). Fasad depan di z=+5000.
// Warna = nilai tampilan (output LinearSRGB, tanpa konversi) supaya palet toon bisa diatur langsung.
import * as THREE from 'three';
import { paintTex, cloudTex } from './atlas.js';

export const B = { half: 5000, h: 2500, floors: 830, floorH: 2500 / 830 };
export const SUN = new THREE.Vector3(-0.42, 0.2, 1).normalize(); // matahari rendah di belakang kamera hook

// ---- potongan GLSL bersama: kabut senja bergantung arah pandang ----
export const FOG = /* glsl */`
uniform vec3 uSun; uniform vec3 uFogSun; uniform vec3 uFogAnti; uniform float uFogDen; uniform float uLight;
vec3 applyFog(vec3 c, vec3 wp){
  vec3 d = wp - cameraPosition; float dist = length(d); vec3 v = d / max(dist, 1e-3);
  float s = pow(max(dot(v, uSun), 0.0), 3.0);
  vec3 fc = mix(uFogAnti, uFogSun, s);
  float f = 1.0 - exp(-dist * uFogDen);
  return mix(c, fc, clamp(f, 0.0, 0.92));
}
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
`;
export const fogUniforms = () => ({
  uSun: { value: SUN }, uFogSun: { value: new THREE.Color('#ffc29a') }, uFogAnti: { value: new THREE.Color('#e9a3b4') },
  uFogDen: { value: 1 / 42000 }, uLight: { value: 1 },
});
const VHEAD = /* glsl */`#include <common>\n#include <logdepthbuf_pars_vertex>\n`;
const FHEAD = /* glsl */`#include <logdepthbuf_pars_fragment>\n`;

function mat(vs, fs, uniforms = {}, extra = {}) {
  return new THREE.ShaderMaterial({ uniforms: { ...fogUniforms(), ...uniforms }, vertexShader: VHEAD + vs, fragmentShader: FHEAD + FOG + fs, ...extra });
}

// ---------- langit ----------
function sky() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uSun: { value: SUN } }, side: THREE.BackSide, depthWrite: false,
    vertexShader: VHEAD + `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p;
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FHEAD + `uniform vec3 uSun; varying vec3 vD; void main(){
      #include <logdepthbuf_fragment>
      float y = vD.y; float s = max(dot(vD, uSun), 0.0);
      vec3 top = vec3(0.24,0.29,0.58), mid = vec3(0.56,0.47,0.78), hor = vec3(0.98,0.66,0.66);
      vec3 sunHor = vec3(1.0,0.72,0.45);
      vec3 h = mix(hor, sunHor, pow(s, 2.0));
      vec3 c = mix(h, mid, smoothstep(0.0, 0.16, y));
      c = mix(c, top, smoothstep(0.14, 0.6, y));
      c += vec3(1.0,0.8,0.5) * pow(s, 90.0) * 0.6 + vec3(1.0,0.6,0.35) * pow(s, 10.0) * 0.1;
      if (s > 0.9993) c = vec3(1.0,0.96,0.86);
      if (y < 0.0) c = mix(h, vec3(0.9,0.6,0.62), smoothstep(0.0,-0.05,y));
      gl_FragColor = vec4(c,1.0); }`,
  });
  const g = new THREE.SphereGeometry(140000, 48, 24);
  const s = new THREE.Mesh(g, m); s.frustumCulled = false; s.renderOrder = -10;
  return s;
}

// ---------- tanah: ladang teal-hijau gelap + jalan + plaza ----------
function ground() {
  const m = mat(
    `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    `varying vec3 vW; void main(){
      #include <logdepthbuf_fragment>
      vec2 p = vW.xz;
      vec2 pw = p + vec2(sin(p.y / 610.0) * 150.0 + sin(p.y / 173.0) * 40.0, sin(p.x / 530.0) * 150.0 + sin(p.x / 191.0) * 40.0);
      vec2 sz = vec2(260.0, 190.0) * (0.7 + 0.6 * h21(floor(pw / 900.0)));
      vec2 cell = floor(pw / sz); float r = h21(cell);
      vec3 f1 = vec3(0.13,0.36,0.33), f2 = vec3(0.20,0.43,0.30), f3 = vec3(0.36,0.47,0.26), f4 = vec3(0.11,0.29,0.31), f5 = vec3(0.47,0.45,0.25);
      vec3 c = r < 0.24 ? f1 : r < 0.48 ? f2 : r < 0.66 ? f3 : r < 0.9 ? f4 : f5;
      vec2 q = abs(fract(pw / sz) - 0.5); float fw = max(fwidth(pw.x / sz.x), fwidth(pw.y / sz.y));
      float rows = sin((r > 0.5 ? pw.x : pw.y) * 0.9 + r * 10.0); float rf = 1.0 - smoothstep(0.1, 0.6, fwidth(pw.x) * 0.9);
      c *= 1.0 - rows * 0.06 * rf;
      c = mix(c * 0.78, c, smoothstep(0.0, fw * 1.5 + 0.004, 0.5 - max(q.x,q.y)));
      // jalan tiap 1600 m
      vec2 rq = abs(fract(p / 1600.0 + 0.5) - 0.5) * 1600.0; float rw = 9.0; float fr = max(fwidth(p.x), fwidth(p.y));
      float road = 1.0 - smoothstep(rw, rw + fr * 1.5, min(rq.x, rq.y));
      c = mix(c, vec3(0.24,0.24,0.29), road * 0.9);
      // plaza beton di sekeliling gedung
      vec2 a = abs(p); float dpl = max(a.x, a.y) - 5000.0;
      float plaza = 1.0 - smoothstep(380.0, 400.0, dpl);
      vec3 pc = vec3(0.55,0.50,0.50); vec2 tq = abs(fract(p / 24.0) - 0.5); float tl = smoothstep(0.47, 0.5, max(tq.x,tq.y)) * (1.0 - smoothstep(0.0, 0.3, fr / 24.0));
      pc *= 1.0 - tl * 0.12;
      c = mix(c, pc, plaza);
      // cahaya senja datar + kabut
      c *= uLight;
      gl_FragColor = vec4(applyFog(c, vW), 1.0); }`,
  );
  const g = new THREE.PlaneGeometry(260000, 260000, 1, 1); g.rotateX(-Math.PI / 2);
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = -5;
  return me;
}

// ---------- gedung balok ----------
function building() {
  const m = mat(
    `varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    `uniform float uFH; uniform float uBlackout; uniform float uHeat; varying vec3 vW; varying vec3 vN;
    void main(){
      #include <logdepthbuf_fragment>
      vec3 n = normalize(vN);
      float ndl = dot(n, uSun);
      float lit = ndl > 0.25 ? 1.0 : ndl > -0.05 ? 0.78 : 0.6;
      if (n.y > 0.5) {
        // atap: beton dengan petak besar
        vec2 p = vW.xz; vec2 q = abs(fract(p / 250.0) - 0.5); float fw = max(fwidth(p.x), fwidth(p.y)) / 250.0;
        vec3 c = vec3(0.74,0.64,0.58) * mix(0.9, 1.0, h21(floor(p / 250.0)));
        c = mix(c * 0.8, c, smoothstep(0.0, fw * 1.5 + 0.004, 0.5 - max(q.x, q.y)));
        gl_FragColor = vec4(applyFog(c * 1.02, vW), 1.0); return;
      }
      float u = abs(n.x) > 0.5 ? vW.z * sign(n.x) : -vW.x * sign(n.z);
      float y = vW.y;
      float fi = floor(y / uFH);
      vec2 cell = vec2(u / 4.0, y / uFH);
      vec2 fc = fract(cell);
      vec2 fw = vec2(fwidth(cell.x), fwidth(cell.y));
      // jendela: kotak di dalam sel, antialias; jauh -> rata-rata
      float wx = smoothstep(0.12 - fw.x, 0.12 + fw.x, fc.x) * (1.0 - smoothstep(0.88 - fw.x, 0.88 + fw.x, fc.x));
      float wy = smoothstep(0.22 - fw.y, 0.22 + fw.y, fc.y) * (1.0 - smoothstep(0.86 - fw.y, 0.86 + fw.y, fc.y));
      float win = wx * wy;
      float far = smoothstep(0.25, 0.6, max(fw.x, fw.y));
      win = mix(win, 0.62, far);
      vec3 wall = mix(vec3(0.86,0.38,0.30), vec3(1.0,0.70,0.48), smoothstep(0.0, 2500.0, y));
      vec3 glass = mix(vec3(0.06,0.16,0.26), vec3(0.22,0.26,0.48), smoothstep(0.0, 2500.0, y));
      float lightOn = step(0.93, h21(floor(cell))) * (1.0 - far);
      // jauh: kerlip blok jendela menyala (skala 8x6 sel) supaya fasad tetap 'hidup'
      vec2 bc = floor(cell / vec2(8.0, 6.0)); float bfw = max(fwidth(cell.x / 8.0), fwidth(cell.y / 6.0));
      float blk = step(0.9, h21(bc + 3.1)) * far * (1.0 - smoothstep(0.6, 1.4, bfw));
      glass = mix(glass, vec3(1.0,0.80,0.46), lightOn * 0.9 + blk * 0.35 + far * 0.03);
      glass = mix(glass, vec3(0.03,0.04,0.07), uBlackout);
      vec3 c = mix(wall * lit, glass, win);
      // pilaster tiap 500 m
      float pu = abs(fract(u / 500.0 + 0.5) - 0.5) * 500.0; float fpu = fwidth(u) * 1.5;
      c = mix(c, wall * lit * 1.06, 1.0 - smoothstep(9.0, 9.0 + fpu, pu));
      // sabuk mesin tiap 100 lantai (2 lantai tebal)
      float band = mod(fi, 100.0); float isB = step(98.0, band);
      c = mix(c, vec3(0.42,0.22,0.27) * lit, isB);
      // garis lantai tipis (dekat saja)
      c *= 1.0 - (1.0 - smoothstep(0.0, fw.y * 1.5 + 0.01, fc.y)) * 0.25 * (1.0 - far);
      c = mix(c, vec3(1.0,0.35,0.12) * (0.6 + 0.4 * win), uHeat);
      gl_FragColor = vec4(applyFog(c, vW), 1.0);
    }`,
    { uFH: { value: B.floorH }, uBlackout: { value: 0 }, uHeat: { value: 0 } },
  );
  const g = new THREE.BoxGeometry(B.half * 2, B.h, B.half * 2); g.translate(0, B.h / 2, 0);
  const me = new THREE.Mesh(g, m); me.frustumCulled = false;
  return me;
}

// ---------- gerbang di kaki fasad depan ----------
export const GATES = Array.from({ length: 15 }, (_, i) => -4200 + i * 600);
function gates() {
  const grp = new THREE.Group();
  const m = mat(
    `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    `varying vec2 vUv; varying vec3 vW; void main(){
      #include <logdepthbuf_fragment>
      vec2 e = min(vUv, 1.0 - vUv);
      // lorong masuk bercahaya: cincin persegi mengecil ke titik hilang (kesan dalam), lantai terang
      vec2 q = (vUv - vec2(0.5, 0.42)) * vec2(1.75, 1.0);
      float r = max(abs(q.x), abs(q.y));
      float depth = 1.0 - r * 2.0;
      vec3 c = mix(vec3(1.0,0.55,0.25), vec3(1.0,0.95,0.78), pow(clamp(depth, 0.0, 1.0), 1.6));
      float ring = fract(-log(max(r, 0.02)) * 2.2);
      c *= 0.86 + 0.14 * smoothstep(0.0, 0.08, ring);
      c += vec3(1.0,0.85,0.6) * smoothstep(0.12, 0.0, r) * 0.4;
      if (min(e.x * 140.0, e.y * 80.0) < 6.0) c = vec3(0.16,0.12,0.18);
      if (vUv.y > 0.86 && e.x * 140.0 > 6.0) c = mix(c, vec3(0.30,0.18,0.24), 0.85);
      gl_FragColor = vec4(applyFog(c, vW), 1.0); }`,
  );
  const g = new THREE.PlaneGeometry(140, 80); g.translate(0, 40, 0);
  for (const x of GATES) { const p = new THREE.Mesh(g, m); p.position.set(x, 0, B.half + 0.8); grp.add(p); }
  return grp;
}

// ---------- sungai manusia jauh (pita titik warna-warni) ----------
// Tiap aliran: polyline dari gerbang keluar. Parameter v = jarak (m) dari gerbang.
export function makeStreams() {
  const S = [];
  GATES.forEach((gx, i) => {
    const k = (i - 7) / 7; // -1..1
    const pts = [];
    for (let v = 0; v <= 42000; v += 150) {
      const bend = k * Math.pow(v / 9000, 1.35) * 2600; // menyebar seperti kipas
      const wig = Math.sin(v / 2300 + i * 1.7) * 160 * Math.min(1, v / 3000);
      pts.push(new THREE.Vector3(gx + bend + wig, 0, B.half + 30 + v));
    }
    S.push({ i, gx, pts, len: pts.length });
  });
  // kurva: titik pada v
  for (const s of S) {
    s.at = (v, out = new THREE.Vector3()) => {
      const f = Math.max(0, Math.min(s.len - 1.001, v / 150)); const j = Math.floor(f), u = f - j;
      return out.copy(s.pts[j]).lerp(s.pts[j + 1], u);
    };
    s.dir = (v, out = new THREE.Vector3()) => { const a = s.at(v - 5), b = s.at(v + 5); return out.subVectors(b, a).normalize(); };
  }
  return S;
}

function streamRibbons(S, hide) {
  const m = mat(
    `attribute float aV; attribute float aU; varying float vV; varying float vU; varying vec3 vW; void main(){ vV = aV; vU = aU;
      vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    `uniform float uT; uniform float uHideS; uniform vec2 uHide; uniform float uSid; varying float vV; varying float vU; varying vec3 vW;
    vec3 pal(float r){
      if (r < 0.11) return vec3(0.91,0.28,0.23); if (r < 0.22) return vec3(0.95,0.69,0.20); if (r < 0.33) return vec3(0.18,0.64,0.48);
      if (r < 0.44) return vec3(0.24,0.50,0.85); if (r < 0.55) return vec3(0.54,0.36,0.84); if (r < 0.66) return vec3(0.94,0.48,0.66);
      if (r < 0.77) return vec3(1.0,0.54,0.24); if (r < 0.88) return vec3(0.13,0.66,0.72); return vec3(0.96,0.89,0.76); }
    float uWid(float v){ return 46.0 + 124.0 * clamp((v - 2200.0) / 4000.0, 0.0, 1.0); }
    void main(){
      #include <logdepthbuf_fragment>
      vec3 path = vec3(0.55,0.50,0.50) * uLight;
      float vv = vV + uT * 1.2;        // bergerak ke arah gerbang
      vec2 g = vec2(vU * uWid(vV) / 1.05, vv / 1.1);
      vec2 cell = floor(g), f = fract(g) - 0.5;
      float r = h21(cell + uSid * 17.0);
      float dot1 = 1.0 - smoothstep(0.30, 0.42, length(f * vec2(1.0, 0.8)));
      float fw = max(fwidth(g.x), fwidth(g.y));
      float far = smoothstep(0.35, 0.9, fw);
      vec3 pc = pal(r);
      // jauh: rata-rata warna per blok 6 m supaya tetap berbintik warna
      vec3 farc = mix(vec3(0.70,0.55,0.55), pal(h21(floor(g / 4.0) + uSid)), 0.8);
      vec3 c = mix(mix(path, pc, dot1 * 0.95), farc, far);
      float edge = smoothstep(0.0, 0.06, min(vU, 1.0 - vU));
      c = mix(path, c, edge);
      if (abs(uSid - uHideS) < 0.5 && vV > uHide.x && vV < uHide.y) {
        float k = smoothstep(uHide.x, uHide.x + 60.0, vV) * (1.0 - smoothstep(uHide.y - 60.0, uHide.y, vV));
        c = mix(c, path, k);
      }
      gl_FragColor = vec4(applyFog(c * uLight, vW), 1.0); }`,
    { uT: { value: 0 }, uHideS: { value: hide.s }, uHide: { value: new THREE.Vector2(hide.v0, hide.v1) }, uSid: { value: 0 } },
    { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 },
  );
  const grp = new THREE.Group(); const mats = [];
  for (const s of S) {
    const pos = [], aV = [], aU = [], idx = [];
    const n = new THREE.Vector3(), d = new THREE.Vector3(), p = new THREE.Vector3();
    for (let j = 0; j < s.len; j++) {
      const v = j * 150; s.at(v, p); s.dir(v, d); n.set(-d.z, 0, d.x);
      const W = 46 + 124 * Math.min(1, Math.max(0, (v - 2200) / 4000)); for (const u of [0, 1]) { pos.push(p.x + n.x * (u - 0.5) * W, 0.15, p.z + n.z * (u - 0.5) * W); aV.push(v); aU.push(u); }
      if (j > 0) { const a = (j - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aV', new THREE.Float32BufferAttribute(aV, 1));
    g.setAttribute('aU', new THREE.Float32BufferAttribute(aU, 1));
    g.setIndex(idx);
    const mm = m.clone(); mm.uniforms.uSid.value = s.i; mats.push(mm);
    const me = new THREE.Mesh(g, mm); me.frustumCulled = false; me.renderOrder = -4; grp.add(me);
  }
  grp.userData.mats = mats;
  return grp;
}

// ---------- karpet kerumunan plaza (titik orang bergerak ke gedung), di luar zona sprite |x|<hideX ----------
function plazaCarpet(hideX) {
  const m = mat(
    `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    `uniform float uT; uniform float uHX; varying vec3 vW;
    vec3 pal(float r){
      if (r < 0.11) return vec3(0.91,0.28,0.23); if (r < 0.22) return vec3(0.95,0.69,0.20); if (r < 0.33) return vec3(0.18,0.64,0.48);
      if (r < 0.44) return vec3(0.24,0.50,0.85); if (r < 0.55) return vec3(0.54,0.36,0.84); if (r < 0.66) return vec3(0.94,0.48,0.66);
      if (r < 0.77) return vec3(1.0,0.54,0.24); if (r < 0.88) return vec3(0.13,0.66,0.72); return vec3(0.96,0.89,0.76); }
    void main(){
      #include <logdepthbuf_fragment>
      vec3 base = vec3(0.55,0.50,0.50);
      vec2 g = vec2(vW.x / 0.95, (vW.z + uT * 0.7) / 1.0);
      vec2 cell = floor(g), f = fract(g) - 0.5; float r = h21(cell);
      float dot1 = (1.0 - smoothstep(0.30, 0.42, length(f * vec2(1.0, 0.8)))) * step(0.12, h21(cell + 7.7));
      float fw = max(fwidth(g.x), fwidth(g.y)); float far = smoothstep(0.35, 0.9, fw);
      vec3 farc = mix(vec3(0.70,0.55,0.55), pal(h21(floor(g / 4.0))), 0.8);
      vec3 c = mix(mix(base, pal(r), dot1 * 0.95), farc, far);
      float a = smoothstep(5430.0, 5380.0, vW.z) * smoothstep(uHX, uHX + 40.0, abs(vW.x));
      if (a < 0.01) discard;
      gl_FragColor = vec4(applyFog(mix(base, c, a) * uLight, vW), 1.0); }`,
    { uT: { value: 0 }, uHX: { value: hideX } },
    { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 },
  );
  const g = new THREE.PlaneGeometry(10000, 430); g.rotateX(-Math.PI / 2); g.translate(0, 0.2, B.half + 215);
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = -3;
  return me;
}

// ---------- rumah & pohon (penanda skala), instanced toon ----------
function toonInst(geo, count, place) {
  const m = mat(
    `attribute vec3 iCol; varying vec3 vC; varying vec3 vW; varying vec3 vN; void main(){ vC = iCol;
      vec4 w = modelMatrix * instanceMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    `varying vec3 vC; varying vec3 vW; varying vec3 vN; void main(){
      #include <logdepthbuf_fragment>
      float ndl = dot(normalize(vN), uSun); float l = ndl > 0.3 ? 1.0 : ndl > 0.0 ? 0.8 : 0.62;
      gl_FragColor = vec4(applyFog(vC * l * uLight, vW), 1.0); }`,
  );
  const im = new THREE.InstancedMesh(geo, m, count);
  const col = new Float32Array(count * 3);
  const o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < count; i++) { place(i, o, c); o.updateMatrix(); im.setMatrixAt(i, o.matrix); col.set([c.r, c.g, c.b], i * 3); }
  im.geometry = geo.clone(); im.geometry.setAttribute('iCol', new THREE.InstancedBufferAttribute(col, 3));
  im.frustumCulled = false;
  return im;
}

function scaleProps(S) {
  let s = 42; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const nearStream = (x, z) => { for (const st of S) { const v = z - B.half; if (v < 0) continue; const p = st.at(v); if (Math.abs(p.x - x) < 70) return true; } return false; };
  const okSpot = (x, z) => !(Math.abs(x) < 5420 && Math.abs(z) < 5420) && !nearStream(x, z);
  const grp = new THREE.Group();
  // rumah: kotak dinding + atap
  const hw = new THREE.BoxGeometry(1, 1, 1); hw.translate(0, 0.5, 0);
  const spots = [];
  while (spots.length < 5200) {
    const cx = (rnd() - 0.5) * 30000, cz = B.half + 300 + rnd() * 22000;
    // kampung berkelompok
    for (let k = 0; k < 12 && spots.length < 5200; k++) {
      const x = cx + (rnd() - 0.5) * 420, z = cz + (rnd() - 0.5) * 420;
      if (okSpot(x, z)) spots.push([x, z, rnd()]);
    }
  }
  const walls = ['#f4e2c8', '#efd2b0', '#e8c6c0', '#d9e0cf', '#f6efe1'];
  const roofs = ['#d0523f', '#e0743b', '#8a4b6b', '#3f6f8f', '#b8443f'];
  grp.add(toonInst(hw, spots.length, (i, o, c) => { const [x, z, r] = spots[i]; o.position.set(x, 0, z); o.rotation.y = Math.floor(r * 4) * Math.PI / 2; const w = 9 + r * 7; o.scale.set(w, 6 + r * 4, w * 0.8); c.set(walls[Math.floor(r * 97) % 5]); }));
  const rf = new THREE.ConeGeometry(0.75, 1, 4, 1); rf.rotateY(Math.PI / 4); rf.translate(0, 0.5, 0);
  grp.add(toonInst(rf, spots.length, (i, o, c) => { const [x, z, r] = spots[i]; const w = 9 + r * 7; o.position.set(x, 6 + r * 4, z); o.rotation.y = Math.floor(r * 4) * Math.PI / 2; o.scale.set(w * 1.05, 4 + r * 2, w * 0.85); c.set(roofs[Math.floor(r * 53) % 5]); }));
  // pohon
  const tg = new THREE.IcosahedronGeometry(1, 1); tg.translate(0, 1.2, 0);
  const trees = [];
  while (trees.length < 9000) { const x = (rnd() - 0.5) * 32000, z = B.half + 420 + rnd() * 24000; if (okSpot(x, z)) trees.push([x, z, rnd()]); }
  const tc = ['#2f7a4f', '#3c8a50', '#25664a', '#4f9a4c'];
  grp.add(toonInst(tg, trees.length, (i, o, c) => { const [x, z, r] = trees[i]; o.position.set(x, 0, z); const k = 6 + r * 7; o.scale.set(k, k * 1.1, k); c.set(tc[Math.floor(r * 31) % 4]); }));
  return grp;
}

// ---------- awan (billboard) ----------
function clouds() {
  const grp = new THREE.Group();
  const texs = [1, 2, 3, 4].map(cloudTex);
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const add = (x, y, z, w, ti) => {
    const m = new THREE.SpriteMaterial({ map: texs[ti % 4], transparent: true, depthWrite: false, fog: false });
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= smoothstep(0.02, 0.5, diffuseColor.a);'); };
    const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.scale.set(w, w * 0.5, 1); sp.center.set(0.5, 0.3); grp.add(sp);
    return sp;
  };
  // lapisan awan menempel fasad (ditembus kamera di shot 05)
  for (let i = 0; i < 90; i++) add(-1400 + rnd() * 2400, 1950 + rnd() * 130, B.half + 20 + rnd() * 700, 240 + rnd() * 380, i);
  // awan tinggi jauh di belakang gedung (tampak di atas atap)
  for (let i = 0; i < 40; i++) add((rnd() - 0.5) * 40000, 3200 + rnd() * 2600, -8000 - rnd() * 30000, 2600 + rnd() * 3600, i);
  // awan rendah di depan (kedalaman shot 01)
  for (let i = 0; i < 26; i++) add((rnd() - 0.5) * 22000, 900 + rnd() * 700, B.half + 9000 + rnd() * 18000, 900 + rnd() * 1300, i);
  grp.renderOrder = 5;
  return grp;
}

// ---------- angka lantai dicat di fasad + tulisan atap ----------
function paintings() {
  const grp = new THREE.Group();
  const mk = (tex, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  for (let n = 100; n <= 800; n += 100) {
    const t = paintTex([`${n}`], { w: 1024, h: 512, size: 400 });
    const p = mk(t, 200, 100); p.position.set(-290, (n - 1) * B.floorH - 40, B.half + 1.2); grp.add(p);
  }
  // atap: "830 LANTAI" raksasa menghadap kamera yang datang dari depan
  const t = paintTex(['830', 'LANTAI'], { w: 2048, h: 1400, size: [760, 330] });
  const r = mk(t, 900, 615); r.rotation.x = -Math.PI / 2; r.position.set(-300, B.h + 1, B.half - 600); grp.add(r);
  return grp;
}

export function buildWorld(scene, hide, plazaHideX = 450) {
  const W = {};
  W.sky = sky(); scene.add(W.sky);
  W.ground = ground(); scene.add(W.ground);
  W.building = building(); scene.add(W.building);
  W.gates = gates(); scene.add(W.gates);
  W.streams = makeStreams();
  W.ribbons = streamRibbons(W.streams, hide); scene.add(W.ribbons);
  W.props = scaleProps(W.streams); scene.add(W.props);
  W.plaza = plazaCarpet(plazaHideX); scene.add(W.plaza);
  W.clouds = clouds(); scene.add(W.clouds);
  W.paint = paintings(); scene.add(W.paint);
  W.update = (t) => { for (const m of W.ribbons.userData.mats) m.uniforms.uT.value = t; W.plaza.material.uniforms.uT.value = t; };
  return W;
}
