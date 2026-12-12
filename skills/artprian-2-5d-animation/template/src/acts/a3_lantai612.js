// a3_lantai612.js — Babak 2 "Lantai 612" (21,38–45,96): shot 10–16, palet neon mustard + dinding teal + karpet merah bata.
// 21,38 whip turun mengendap di fasad (golden hour) -> melesat ke cat "612" raksasa -> panah -> jendela bertanda -> tembus kaca
// 25,1  kamar sempit: tokoh tidur, bangun menggeliat, jalan ke pintu, buka pintu
// 28,1  pintu terbuka: tembok manusia; tokoh menoleh kaget, snap zoom wajah
// 30,23 whip pan -> lobi lift: pintu lift, lalu kamera ngebut mundur menyusuri antrean, mengendap di belakang tokoh (ekor antrean)
// 34,76 crane naik tembus plafon -> tampak atas denah lantai raksasa, puluhan lobi lift dikerumuni ("10 JUTA")
// 37,8  terjun balik ke wajah tokoh 'gerah' (push pelan) -> tetes keringat jatuh -> match cut (40,40) ke bola lampu pijar menyala
// 42,62 "100 W"; 45,4 dorong masuk ke bola lampu sampai cahaya hangat memenuhi layar (flash 0,85 di 45,96, tahan s/d 46,5)
import * as THREE from 'three';
import { buildWorld, B, FOG, fogUniforms } from '../world.js';
import { staticCrowd, rng, pickDesign } from '../crowd.js';
import { camPath, shake, applyCam } from '../cam.js';
import { toonMat, inkOutline, heroSprite, pop, ease, seg } from '../kit.js';
import { paintTex } from '../atlas.js';

export const T0 = 21.38, T1 = 45.96;

const FH = B.floorH, YF = 611 * FH;                 // lantai 612 (indeks 611)
const WX = 1698;                                      // pusat jendela kamar 612 (sel u=-1700..-1696)
const GL = { x0: 1696.48, x1: 1699.52, y0: YF + 0.22 * FH, y1: YF + 0.86 * FH }; // kaca jendela (sama persis shader fasad)
const RZ0 = 4995.4, RX0 = 1695.6, RX1 = 1701.4;      // kamar: z ∈ [RZ0, 5000], x ∈ [RX0, RX1]
const DOOR = { x0: 1699.2, x1: 1700.9, h: 2.1 };     // lubang pintu lebar: tembok manusia terlihat penuh
const DW = DOOR.x1 - DOOR.x0;
const HDX = (DOOR.x0 + DOOR.x1) / 2;                  // tokoh berdiri PERSIS di tengah lubang pintu
// aula lift
const XA = 1200, ZH = 2000, MOD = 190, XH = XA + 120, HALL_END = XA + 150, CEIL = 2.95;
const LANES = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5];
const BULB_Y = 2.26;
const HZ = ZH + 1.5;                                  // jalur antrean tokoh
const TC_WHIP = (725 + 0.5) / 24;                     // potong di batas frame (tidak tercampur sub-frame blur)
const TC_MATCH = (969 + 0.5) / 24;

const COL = { teal: '#2b8f8c', tealD: '#1b5f63', tealL: '#3fb1a8', mustard: '#f2b52e', neon: '#ffd45e', brick: '#a2412f', brickD: '#7a2c22',
  wood: '#b8743a', woodD: '#8a5426', cream: '#f3e9d6', metal: '#b9c4cb', ink: '#1b1820' };

const VH = '#include <common>\n#include <logdepthbuf_pars_vertex>\n';
const FHD = '#include <logdepthbuf_pars_fragment>\n';

function box(grp, w, h, d, x, y, z, color, { ol = 0.012, em = null, emA = 0, light } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toonMat({ color, emissive: em || '#000000', emissiveAmt: emA, light }));
  m.position.set(x, y, z); grp.add(m);
  if (ol > 0) inkOutline(m, ol);
  return m;
}

// ---------- fasad depan (versi lokal dari world.js) ----------
// Rumus dasar PERSIS seperti world.js supaya tampak jauh identik dengan gedung utama; tambahan hanya aktif
// saat DEKAT (near): dinding diredupkan/berdebu, lebih banyak jendela menyala hangat, dan tiap jendela dapat
// kusen + mullion supaya tidak terbaca sebagai kotak biru raksasa.
function facadeMat() {
  return new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uFH: { value: B.floorH } },
    vertexShader: VH + `varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FHD + FOG + `uniform float uFH; varying vec3 vW; varying vec3 vN;
    void main(){
      #include <logdepthbuf_fragment>
      vec3 n = normalize(vN);
      float ndl = dot(n, uSun);
      float lit = ndl > 0.25 ? 1.0 : ndl > -0.05 ? 0.78 : 0.6;
      float u = -vW.x; float y = vW.y;
      float fi = floor(y / uFH);
      vec2 cell = vec2(u / 4.0, y / uFH);
      vec2 fc = fract(cell);
      vec2 fw = vec2(fwidth(cell.x), fwidth(cell.y));
      float wx = smoothstep(0.12 - fw.x, 0.12 + fw.x, fc.x) * (1.0 - smoothstep(0.88 - fw.x, 0.88 + fw.x, fc.x));
      float wy = smoothstep(0.22 - fw.y, 0.22 + fw.y, fc.y) * (1.0 - smoothstep(0.86 - fw.y, 0.86 + fw.y, fc.y));
      float win = wx * wy;
      float far = smoothstep(0.25, 0.6, max(fw.x, fw.y));
      float near = 1.0 - far;
      win = mix(win, 0.62, far);
      vec3 wall = mix(vec3(0.86,0.38,0.30), vec3(1.0,0.70,0.48), smoothstep(0.0, 2500.0, y));
      wall *= 1.0 - near * 0.32;
      wall *= 1.0 - near * 0.12 * h21(floor(vec2(u * 1.1, y / 6.0)));
      vec3 glass = mix(vec3(0.06,0.16,0.26), vec3(0.22,0.26,0.48), smoothstep(0.0, 2500.0, y));
      float r = h21(floor(cell));
      float lightOn = step(mix(0.44, 0.93, far), r) * near;
      vec2 bc = floor(cell / vec2(8.0, 6.0)); float bfw = max(fwidth(cell.x / 8.0), fwidth(cell.y / 6.0));
      float blk = step(0.9, h21(bc + 3.1)) * far * (1.0 - smoothstep(0.6, 1.4, bfw));
      vec3 warm = mix(vec3(1.0,0.74,0.38), vec3(1.0,0.90,0.62), smoothstep(0.3, 0.85, fc.y));
      glass = mix(glass, warm, lightOn * 0.92 + blk * 0.35 + far * 0.03);
      // siluet perabot gelap di jendela menyala + pantulan langit di jendela gelap (dekat saja)
      float sil = step(fc.y, 0.40 + 0.13 * h21(floor(cell) + 5.5)) * step(abs(fc.x - 0.46), 0.3);
      glass = mix(glass, glass * 0.45, sil * lightOn * 0.75);
      glass += vec3(0.10,0.07,0.04) * (1.0 - lightOn) * near * (1.0 - smoothstep(0.4, 0.9, fc.y));
      vec3 c = mix(wall * lit, glass, win);
      // kusen + mullion (dekat)
      float mulx = 1.0 - smoothstep(0.013, 0.013 + fw.x, abs(fc.x - 0.5));
      float muly = 1.0 - smoothstep(0.017, 0.017 + fw.y, abs(fc.y - 0.62));
      float fr = max(1.0 - smoothstep(0.0, fw.x * 1.6, min(abs(fc.x - 0.12), abs(fc.x - 0.88))),
                     1.0 - smoothstep(0.0, fw.y * 1.6, min(abs(fc.y - 0.22), abs(fc.y - 0.86))));
      float bars = clamp(max(max(mulx, muly), fr) * win, 0.0, 1.0) * near;
      c = mix(c, wall * lit * 0.66, bars);
      float pu = abs(fract(u / 500.0 + 0.5) - 0.5) * 500.0; float fpu = fwidth(u) * 1.5;
      c = mix(c, wall * lit * 1.06, 1.0 - smoothstep(9.0, 9.0 + fpu, pu));
      float band = mod(fi, 100.0); float isB = step(98.0, band);
      c = mix(c, vec3(0.42,0.22,0.27) * lit, isB);
      c *= 1.0 - (1.0 - smoothstep(0.0, fw.y * 1.5 + 0.01, fc.y)) * 0.25 * near;
      gl_FragColor = vec4(applyFog(c, vW), 1.0);
    }`,
  });
}

// ---------- denah lantai (shader): ruang publik karpet, kamar ber-dinding, lobi lift + kerumunan titik ----------
function planMat() {
  return new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uT: { value: 0 }, uO: { value: new THREE.Vector2(XA, ZH) }, uM: { value: MOD },
      uReal: { value: new THREE.Vector4(XA - 20, XA + HALL_END - XA, ZH - 20, ZH + 20) } },
    vertexShader: VH + `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FHD + FOG + `uniform float uT; uniform vec2 uO; uniform float uM; uniform vec4 uReal; varying vec3 vW;
    vec3 pal(float r){
      if (r < 0.11) return vec3(0.95,0.31,0.25); if (r < 0.22) return vec3(0.99,0.74,0.22); if (r < 0.33) return vec3(0.20,0.72,0.54);
      if (r < 0.44) return vec3(0.28,0.57,0.93); if (r < 0.55) return vec3(0.60,0.41,0.92); if (r < 0.66) return vec3(0.98,0.53,0.72);
      if (r < 0.77) return vec3(1.0,0.59,0.27); if (r < 0.88) return vec3(0.16,0.74,0.80); return vec3(0.98,0.93,0.80); }
    float lineK(float d, float hw, float aa){ return (1.0 - smoothstep(hw - aa, hw + aa, d)) * clamp(2.0 * hw / max(2.0 * aa, 2.0 * hw), 0.0, 1.0); }
    // orang dilihat dari atas: bahu berwarna + kepala gelap
    vec4 person(vec2 f, float id){
      vec3 sh = pal(h21(vec2(id, 7.1)));
      float a = 1.0 - smoothstep(0.25, 0.30, length(f * vec2(1.0, 1.22)));
      vec3 c = mix(sh, vec3(0.13,0.09,0.08), 1.0 - smoothstep(0.115, 0.15, length(f)));
      return vec4(c, a); }
    void main(){
      #include <logdepthbuf_fragment>
      vec2 p = vW.xz;
      float fw = max(fwidth(p.x), fwidth(p.y)); float aa = fw * 0.8;
      float far = smoothstep(0.09, 0.38, fw);
      vec2 q = p - uO;
      vec2 cid = floor(q / uM + 0.5);
      vec2 m = q - cid * uM;
      float cent = smoothstep(0.2, 1.0, length(cid));
      vec2 jit = (vec2(h21(cid + 1.3), h21(cid + 5.7)) - 0.5) * 20.0 * cent;
      vec2 ml = m - jit;
      float LH = mix(20.0, 27.0 + 11.0 * h21(cid + 2.2), cent);
      float rr0 = max(abs(ml.x), abs(ml.y));
      float lob = rr0 - LH;
      // sebagian avenue dihilangkan supaya kisi tidak terbaca seperti papan sirkuit
      float okX = step(0.5, max(1.0 - cent, step(0.25, h21(cid + 11.0))));
      float okZ = step(0.5, max(1.0 - cent, step(0.34, h21(cid + 17.0))));
      float AW = mix(10.0, 13.5, cent);
      float avX = abs(m.y) - AW * okX;
      float avZ = abs(m.x) - AW * okZ;
      float pub = min(lob, min(avX, avZ));
      float core = max(abs(ml.x) - 5.0, abs(ml.y) - 9.0);
      bool real = p.x > uReal.x && p.x < uReal.y && p.y > uReal.z && p.y < uReal.w;
      vec2 cq = abs(fract(p / 1.8) - 0.5); float dia = 1.0 - smoothstep(0.30 - aa, 0.30 + aa, cq.x + cq.y);
      vec3 carpet = mix(vec3(0.57,0.23,0.17), vec3(0.48,0.18,0.14), dia * (1.0 - far) * 0.8);
      vec3 c;
      if (pub < 0.0) {
        vec3 base = lob < 0.0 ? mix(carpet, vec3(0.96,0.68,0.26), 0.2) : carpet;
        vec4 pp = vec4(0.0); float dens = 0.0;
        if (lob < 0.0) {
          vec2 g = p / 0.58; vec2 ci = floor(g);
          vec2 f = (fract(g) - 0.5) * 0.58 + (vec2(h21(ci), h21(ci + 2.7)) - 0.5) * 0.1;
          dens = (0.95 - smoothstep(LH - 10.0, LH, rr0) * 0.35) * step(0.7, core);
          pp = person(f, h21(ci + 4.4) * 97.0); pp.a *= step(h21(ci + 9.1), dens);
        } else {
          bool ax = avX < 0.0;
          float perp = ax ? m.y : m.x;
          float along = ax ? m.x : m.y;
          float dir = h21(cid + (ax ? 23.0 : 31.0)) < 0.5 ? -1.0 : 1.0;
          float nl = floor(AW * 2.0 / 3.0 - 0.5);
          float li = clamp(floor((perp + AW - 1.0) / 3.0), 0.0, nl); float lc = -AW + 1.5 + 3.0 * li;
          float sp = along * dir + uT * 0.4 * (0.6 + 0.4 * h21(vec2(li, cid.x + cid.y * 3.0)));
          float ci = floor(sp / 0.58); vec2 f = vec2((fract(sp / 0.58) - 0.5) * 0.58, perp - lc);
          float pulse = 0.5 + 0.5 * sin(along * 0.045 + li * 0.7 + h21(cid) * 6.0);
          dens = 0.70 + 0.28 * pulse;
          pp = person(f, h21(vec2(ci, li + cid.x * 7.0)) * 91.0); pp.a *= step(h21(vec2(ci, li) + cid * 13.0), dens);
        }
        if (real) { pp.a = 0.0; dens *= 0.8; }
        vec3 avg = mix(base, pal(h21(floor(p / 1.7) + cid * 3.0)), dens);
        c = mix(mix(base, pp.rgb, pp.a), avg, far);
        if (core < 0.0) c = mix(vec3(0.22,0.66,0.63), vec3(0.05,0.08,0.10), 1.0 - smoothstep(-0.6 - aa, -0.6 + aa, core));
        c = mix(c, vec3(0.10,0.06,0.06), lineK(abs(pub), 0.25, aa) * step(0.5, -core));
      } else {
        // blok kamar: arah baris & offset berbeda per sel supaya tidak simetris
        vec2 rm = h21(cid + 29.0) < 0.5 ? m : vec2(m.y, m.x);
        float pitch = 12.0;
        float off = 40.0 * h21(cid + 7.3);
        float by = rm.y + off;
        float bz = mod(by, pitch); float cor = abs(bz - 6.0) - 1.5;
        vec2 rid = vec2(floor(rm.x / 4.0), floor(by / pitch) * 2.0 + step(6.0, bz)) + cid * 53.0;
        float rr = h21(rid);
        if (cor < 0.0) {
          c = carpet * 0.82;
          float sp = rm.x + uT * 0.6 * (h21(vec2(floor(by / pitch), 3.0) + cid) - 0.5);
          float ci = floor(sp / 0.85); vec2 f = vec2((fract(sp / 0.85) - 0.5) * 0.85, bz - 6.0 + (h21(vec2(ci, 1.0)) - 0.5) * 1.5);
          vec4 pp = person(f, h21(vec2(ci, bz)) * 77.0); pp.a *= step(h21(vec2(ci, floor(by / pitch)) + cid), 0.42);
          c = mix(c, pp.rgb, pp.a * (1.0 - far));
          c = mix(c, mix(c, pal(h21(floor(vec2(sp, by) / 2.0))), 0.3), far);
        } else {
          c = vec3(0.30,0.19,0.15) * (0.85 + 0.3 * rr);
          vec2 rl = vec2(mod(rm.x, 4.0), bz < 6.0 ? bz : 12.0 - bz);
          float bed = max(abs(rl.x - 1.05) - 0.55, abs(rl.y - 1.2) - 1.0);
          c = mix(c, pal(h21(rid + 3.3)) * 0.42, (1.0 - smoothstep(-aa, aa, bed)) * (1.0 - far) * 0.85);
        }
        float wx = abs(fract(rm.x / 4.0 + 0.5) - 0.5) * 4.0;
        float wr = min(bz, pitch - bz);
        float door = step(abs(mod(rm.x, 4.0) - 3.0), 0.5);
        float L = max(lineK(wx, 0.11, aa) * step(0.0, cor), max(lineK(wr, 0.13, aa), lineK(abs(cor), 0.11, aa) * (1.0 - door)));
        c = mix(c, vec3(0.12,0.08,0.07), L * 0.55);
      }
      gl_FragColor = vec4(applyFog(c * uLight, vW), 1.0);
    }`,
  });
}

// plafon aula: panel teal gelap + tabung neon mustard di atas celah antar-jalur
function ceilMat() {
  return new THREE.ShaderMaterial({
    uniforms: { uO: { value: new THREE.Vector2(XA, ZH) }, uNeon: { value: 1 } },
    vertexShader: VH + `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FHD + `uniform vec2 uO; uniform float uNeon; varying vec3 vW; void main(){
      #include <logdepthbuf_fragment>
      vec2 p = vW.xz - uO; float fw = max(fwidth(p.x), fwidth(p.y));
      vec3 c = vec3(0.16,0.26,0.28);
      vec2 g = abs(fract(p / 1.5) - 0.5) * 1.5; c *= 1.0 - 0.22 * (1.0 - smoothstep(0.02, 0.02 + fw * 1.5, min(g.x, g.y)));
      float sz = abs(fract(p.y / 3.0 + 0.5) - 0.5) * 3.0;
      float tube = step(0.12, fract(p.x / 5.0)) * step(abs(p.y), 10.0);
      if (p.x < 21.0) { float r = abs(max(abs(p.x), abs(p.y)) - 14.0); tube = 1.0; sz = r; }
      float s = 1.0 - smoothstep(0.11, 0.11 + fw * 1.5, sz);
      float glow = (1.0 - smoothstep(0.1, 0.9, sz)) * 0.22;
      vec3 neon = vec3(1.0, 0.83, 0.38);
      c += neon * glow * tube * uNeon;
      c = mix(c, neon * (0.35 + 0.75 * uNeon), s * tube);
      gl_FragColor = vec4(c, 1.0); }`,
  });
}

// berkas cahaya pagi dari jendela (prisma aditif)
function lightShaft() {
  const d = new THREE.Vector3(-0.18, -0.62, -1).normalize().multiplyScalar(4.2);
  const w = [[GL.x0, GL.y0], [GL.x1, GL.y0], [GL.x1, GL.y1], [GL.x0, GL.y1]].map(([x, y]) => new THREE.Vector3(x, y, 4999.85));
  const f = w.map((v) => v.clone().add(d));
  const pos = [], al = [];
  for (let i = 0; i < 4; i++) {
    const a = w[i], b = w[(i + 1) % 4], c = f[(i + 1) % 4], e = f[i];
    for (const [v, k] of [[a, 1], [b, 1], [c, 0], [a, 1], [c, 0], [e, 0]]) { pos.push(v.x, v.y, v.z); al.push(k); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aA', new THREE.Float32BufferAttribute(al, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uOp: { value: 0.16 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: VH + `attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FHD + `uniform float uOp; varying float vA; void main(){
      #include <logdepthbuf_fragment>
      gl_FragColor = vec4(vec3(1.0,0.82,0.52) * uOp * pow(vA, 1.4), 1.0); }`,
  });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 8;
  return me;
}

function haloTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const g = cv.getContext('2d'); const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255,236,170,1)'); grd.addColorStop(0.25, 'rgba(255,205,110,0.55)'); grd.addColorStop(0.6, 'rgba(255,170,70,0.14)'); grd.addColorStop(1, 'rgba(255,150,60,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; return t;
}

export async function create(ctx) {
  const scene = new THREE.Scene();
  const W = buildWorld(scene, { s: -1, v0: 0, v1: 0 }, 0);
  W.building.visible = false;
  scene.background = new THREE.Color('#16262a');
  // tambalan fasad depan dengan LUBANG di jendela 612 (material fasad yang sama -> identik)
  {
    const sh = new THREE.Shape(); sh.moveTo(WX - 2400, 0); sh.lineTo(WX + 2400, 0); sh.lineTo(WX + 2400, B.h); sh.lineTo(WX - 2400, B.h); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(GL.x0, GL.y0); hole.lineTo(GL.x0, GL.y1); hole.lineTo(GL.x1, GL.y1); hole.lineTo(GL.x1, GL.y0); hole.closePath();
    sh.holes.push(hole);
    const patch = new THREE.Mesh(new THREE.ShapeGeometry(sh), facadeMat()); patch.position.z = B.half; patch.frustumCulled = false;
    scene.add(patch);
  }
  // cat putih di fasad: "612" raksasa, panah, bingkai jendela, nomor kecil
  const paint = new THREE.Group(); scene.add(paint);
  {
    const pm = (tex, w, h, x, y, z = B.half + 0.6) => { const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); me.position.set(x, y, z); paint.add(me); return me; };
    pm(paintTex(['612'], { w: 1024, h: 512, size: 430 }), 160, 80, WX, YF + 58);
    const wm = new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -4 });
    const bar = (w, h, x, y, z = B.half + 0.04) => { const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wm); me.position.set(x, y, z); paint.add(me); };
    const b = 0.16;
    bar(GL.x1 - GL.x0 + 2 * b + 0.2, b, WX, GL.y0 - 0.1 - b / 2); bar(GL.x1 - GL.x0 + 2 * b + 0.2, b, WX, GL.y1 + 0.1 + b / 2);
    bar(b, GL.y1 - GL.y0 + 0.2, GL.x0 - 0.1 - b / 2, (GL.y0 + GL.y1) / 2); bar(b, GL.y1 - GL.y0 + 0.2, GL.x1 + 0.1 + b / 2, (GL.y0 + GL.y1) / 2);
    // panah dari angka raksasa ke jendela
    bar(1.9, 20, WX, YF + 22.5, B.half + 0.5);
    const tri = new THREE.Shape(); tri.moveTo(-3.6, 0); tri.lineTo(3.6, 0); tri.lineTo(0, -6.2); tri.closePath();
    const th = new THREE.Mesh(new THREE.ShapeGeometry(tri), wm); th.position.set(WX, YF + 12.6, B.half + 0.5); paint.add(th);
    // kaca: semburat biru + kilap diagonal (ditembus kamera)
    const gm = new THREE.MeshBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.16, depthWrite: false });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(GL.x1 - GL.x0, GL.y1 - GL.y0), gm); glass.position.set(WX, (GL.y0 + GL.y1) / 2, B.half + 0.02); paint.add(glass);
    const sm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32, depthWrite: false });
    for (const [x, w] of [[-0.7, 0.32], [-0.2, 0.12]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.6), sm); s.position.set(WX + x, (GL.y0 + GL.y1) / 2, B.half + 0.025); s.rotation.z = -0.6; paint.add(s); }
    glass.userData.clip = true;
  }

  // ================= KAMAR 612 + KORIDOR =================
  const room = new THREE.Group(); scene.add(room);
  const RZ1 = 5000, RW = RX1 - RX0, RC = 3.0;
  const rcx = (RX0 + RX1) / 2;
  box(room, RW + 0.3, 0.1, RZ1 - RZ0 + 0.3, rcx, YF - 0.05, (RZ0 + RZ1) / 2, COL.brick, { ol: 0 });         // lantai
  box(room, RW + 0.3, 0.1, RZ1 - RZ0 + 0.3, rcx, YF + RC + 0.05, (RZ0 + RZ1) / 2, '#e7dcc4', { ol: 0 });     // plafon
  box(room, 0.15, RC, RZ1 - RZ0, RX0 - 0.075, YF + RC / 2, (RZ0 + RZ1) / 2, COL.teal, { ol: 0 });           // dinding kiri
  box(room, 0.15, RC, RZ1 - RZ0, RX1 + 0.075, YF + RC / 2, (RZ0 + RZ1) / 2, COL.teal, { ol: 0 });           // dinding kanan
  // dinding belakang + lubang pintu
  const bz = RZ0 - 0.075;
  box(room, DOOR.x0 - RX0, RC, 0.15, (RX0 + DOOR.x0) / 2, YF + RC / 2, bz, COL.teal, { ol: 0.01 });
  box(room, RX1 - DOOR.x1, RC, 0.15, (DOOR.x1 + RX1) / 2, YF + RC / 2, bz, COL.teal, { ol: 0.01 });
  box(room, DOOR.x1 - DOOR.x0, RC - DOOR.h, 0.15, (DOOR.x0 + DOOR.x1) / 2, YF + DOOR.h + (RC - DOOR.h) / 2, bz, COL.teal, { ol: 0.01 });
  // dinding jendela (dalam) dengan lubang kaca
  const fz = RZ1 - 0.08;
  box(room, GL.x0 - RX0, RC, 0.12, (RX0 + GL.x0) / 2, YF + RC / 2, fz, COL.teal, { ol: 0.01 });
  box(room, RX1 - GL.x1, RC, 0.12, (GL.x1 + RX1) / 2, YF + RC / 2, fz, COL.teal, { ol: 0.01 });
  box(room, GL.x1 - GL.x0, GL.y0 - YF, 0.12, WX, (YF + GL.y0) / 2, fz, COL.teal, { ol: 0.01 });
  box(room, GL.x1 - GL.x0, YF + RC - GL.y1, 0.12, WX, (GL.y1 + YF + RC) / 2, fz, COL.teal, { ol: 0.01 });
  // kusen + ambang jendela
  box(room, GL.x1 - GL.x0 + 0.2, 0.07, 0.3, WX, GL.y0 - 0.02, fz - 0.1, COL.cream, { ol: 0.01 });
  box(room, 0.06, GL.y1 - GL.y0, 0.06, WX, (GL.y0 + GL.y1) / 2, RZ1 - 0.04, COL.cream, { ol: 0.008 });
  // list bawah dinding (wainscot) teal gelap + garis neon mustard
  box(room, RW, 0.9, 0.02, rcx, YF + 0.45, RZ0 + 0.012, COL.tealD, { ol: 0 });
  box(room, 0.02, 0.9, RZ1 - RZ0, RX0 + 0.012, YF + 0.45, (RZ0 + RZ1) / 2, COL.tealD, { ol: 0 });
  box(room, 0.02, 0.9, RZ1 - RZ0, RX1 - 0.012, YF + 0.45, (RZ0 + RZ1) / 2, COL.tealD, { ol: 0 });
  // kasur
  const bx0 = RX0 + 0.05, bL = 2.05, bW = 1.3, bzc = RZ0 + 0.05 + bW / 2;
  box(room, bL, 0.32, bW, bx0 + bL / 2, YF + 0.16, bzc, COL.wood);
  box(room, 0.1, 0.95, bW, bx0 + 0.05, YF + 0.475, bzc, COL.woodD);
  box(room, bL - 0.12, 0.2, bW - 0.08, bx0 + bL / 2 + 0.04, YF + 0.42, bzc, COL.cream, { ol: 0.01 });
  box(room, 0.45, 0.13, bW - 0.3, bx0 + 0.36, YF + 0.585, bzc, '#ffffff', { ol: 0.01 });
  box(room, 1.1, 0.06, bW - 0.02, bx0 + 1.42, YF + 0.55, bzc, COL.mustard, { ol: 0.01 });
  // meja kecil + jam weker
  box(room, 0.5, 0.55, 0.45, RX0 + 2.45, YF + 0.275, RZ0 + 0.3, COL.woodD);
  box(room, 0.18, 0.16, 0.08, RX0 + 2.45, YF + 0.63, RZ0 + 0.3, '#e9483b');
  // poster di dinding belakang + permadani
  box(room, 0.7, 0.9, 0.02, RX0 + 2.3, YF + 1.75, RZ0 + 0.01, COL.mustard, { ol: 0.008 });
  box(room, 0.5, 0.35, 0.02, RX0 + 2.3, YF + 1.85, RZ0 + 0.02, COL.tealL, { ol: 0 });
  // lampu plafon neon
  box(room, 1.3, 0.05, 0.25, rcx, YF + RC - 0.03, (RZ0 + RZ1) / 2, '#fff3c8', { ol: 0.01, em: COL.neon, emA: 0.6 });
  // pintu (engsel di tepi KIRI, membuka ke dalam kamar menjauh dari kamera)
  const doorPiv = new THREE.Group(); doorPiv.position.set(DOOR.x0, YF, RZ0 - 0.03); room.add(doorPiv);
  box(doorPiv, DW - 0.02, DOOR.h - 0.02, 0.06, DW / 2, DOOR.h / 2, 0, COL.wood, { ol: 0.012 });
  box(doorPiv, 0.85, 0.7, 0.02, DW / 2, 1.45, 0.035, COL.woodD, { ol: 0 });
  box(doorPiv, 0.06, 0.06, 0.08, DW - 0.12, 1.0, 0.06, COL.mustard, { ol: 0.006 });
  // kusen pintu
  box(room, 0.08, DOOR.h + 0.08, 0.2, DOOR.x0 - 0.04, YF + DOOR.h / 2 + 0.04, RZ0 - 0.02, COL.cream, { ol: 0.008 });
  box(room, 0.08, DOOR.h + 0.08, 0.2, DOOR.x1 + 0.04, YF + DOOR.h / 2 + 0.04, RZ0 - 0.02, COL.cream, { ol: 0.008 });
  box(room, DOOR.x1 - DOOR.x0 + 0.16, 0.08, 0.2, (DOOR.x0 + DOOR.x1) / 2, YF + DOOR.h + 0.04, RZ0 - 0.02, COL.cream, { ol: 0.008 });
  // koridor di luar pintu: dinding seberang + plafon neon + lantai
  const KZ0 = RZ0 - 8.0;
  box(room, 22, RC, 0.15, rcx + 2, YF + RC / 2, KZ0 - 0.075, COL.teal, { ol: 0 });
  box(room, 22, 0.1, 8.2, rcx + 2, YF + RC + 0.05, RZ0 - 4.0, '#2a4448', { ol: 0 });
  for (const dz of [1.2, 3.6, 6.0]) box(room, 9, 0.05, 0.2, rcx + 2, YF + RC - 0.02, RZ0 - dz, '#fff3c8', { ol: 0, em: COL.neon, emA: 0.7 });
  box(room, 22, 0.1, 8.2, rcx + 2, YF - 0.05, RZ0 - 4.0, COL.brickD, { ol: 0 });
  box(room, 22, 0.08, 0.04, rcx + 2, YF + 2.2, KZ0 + 0.01, COL.neon, { ol: 0, em: COL.neon, emA: 0.5 });
  room.add(lightShaft());

  // ================= AULA LIFT + DENAH =================
  const hall = new THREE.Group(); scene.add(hall);
  {
    const g = new THREE.PlaneGeometry(5000, 5000); g.rotateX(-Math.PI / 2);
    const plan = new THREE.Mesh(g, planMat()); plan.position.set(XA + 100, YF, ZH); plan.frustumCulled = false; hall.add(plan);
    hall.userData.plan = plan;
    const cg = new THREE.PlaneGeometry(HALL_END - XA + 20, 40); cg.rotateX(Math.PI / 2);
    const ceil = new THREE.Mesh(cg, ceilMat()); ceil.position.set((XA - 20 + HALL_END) / 2, YF + CEIL, ZH); ceil.frustumCulled = false; hall.add(ceil);
    hall.userData.ceil = ceil;
  }
  // inti lift + 6 pintu lift + indikator panah
  box(hall, 10, CEIL, 18, XA, YF + CEIL / 2, ZH, COL.teal, { ol: 0.04 });
  box(hall, 0.04, 0.22, 18, XA + 5.02, YF + 2.82, ZH, COL.mustard, { ol: 0, em: COL.neon, emA: 0.5 });
  const arrowMat = toonMat({ color: '#ffe08a', emissive: COL.neon, emissiveAmt: 0.8 });
  const arrows = [];
  for (const lz of LANES) {
    box(hall, 0.06, 2.25, 1.9, XA + 5.03, YF + 1.125, ZH + lz, '#7f8c93', { ol: 0.015 });
    box(hall, 0.05, 2.15, 0.88, XA + 5.07, YF + 1.075, ZH + lz - 0.46, COL.metal, { ol: 0.01 });
    box(hall, 0.05, 2.15, 0.88, XA + 5.07, YF + 1.075, ZH + lz + 0.46, COL.metal, { ol: 0.01 });
    box(hall, 0.04, 0.32, 0.6, XA + 5.06, YF + 2.5, ZH + lz, '#1d2a30', { ol: 0.01 });
    const tri = new THREE.Shape(); tri.moveTo(-0.13, 0.08); tri.lineTo(0.13, 0.08); tri.lineTo(0, -0.1); tri.closePath();
    const a = new THREE.Mesh(new THREE.ShapeGeometry(tri), arrowMat); a.rotation.y = Math.PI / 2; a.position.set(XA + 5.09, YF + 2.5, ZH + lz); hall.add(a); arrows.push(a);
  }
  // panel tombol panggil lift (ikon panah naik/turun) di antara pintu
  box(hall, 0.04, 0.5, 0.3, XA + 5.04, YF + 1.3, ZH, '#1d2a30', { ol: 0.01 });
  for (const [dy, up] of [[0.1, true], [-0.1, false]]) {
    const sh = new THREE.Shape(); if (up) { sh.moveTo(-0.08, -0.06); sh.lineTo(0.08, -0.06); sh.lineTo(0, 0.07); } else { sh.moveTo(-0.08, 0.06); sh.lineTo(0.08, 0.06); sh.lineTo(0, -0.07); } sh.closePath();
    const a = new THREE.Mesh(new THREE.ShapeGeometry(sh), arrowMat); a.rotation.y = Math.PI / 2; a.position.set(XA + 5.07, YF + 1.3 + dy, ZH); hall.add(a);
  }
  // dinding lobi (tertutup kecuali sisi aula) + dinding aula + ujung aula
  const wallH = CEIL;
  const W2 = (x0, x1, z0, z1, c = COL.teal) => box(hall, Math.max(0.2, x1 - x0), wallH, Math.max(0.2, z1 - z0), (x0 + x1) / 2, YF + wallH / 2, (z0 + z1) / 2, c, { ol: 0.03 });
  W2(XA - 20.2, XA - 20, ZH - 20, ZH + 20);
  W2(XA - 20, XA + 20, ZH - 20.2, ZH - 20); W2(XA - 20, XA + 20, ZH + 20, ZH + 20.2);
  W2(XA + 20, XA + 20.2, ZH - 20, ZH - 10); W2(XA + 20, XA + 20.2, ZH + 10, ZH + 20);
  W2(XA + 20, HALL_END, ZH - 10.2, ZH - 10); W2(XA + 20, HALL_END, ZH + 10, ZH + 10.2);
  W2(HALL_END, HALL_END + 0.2, ZH - 10, ZH + 10);
  // list bawah gelap + strip neon mustard di dinding aula
  for (const s of [-1, 1]) {
    box(hall, HALL_END - XA - 20, 0.9, 0.03, (XA + 20 + HALL_END) / 2, YF + 0.45, ZH + s * 9.985, COL.tealD, { ol: 0 });
    box(hall, HALL_END - XA - 20, 0.07, 0.04, (XA + 20 + HALL_END) / 2, YF + 2.35, ZH + s * 9.98, COL.neon, { ol: 0, em: COL.neon, emA: 0.6 });
  }
  // pintu kamar di dinding aula (instanced)
  {
    const n = Math.floor((HALL_END - XA - 24) / 4) * 2 + 2;
    const dm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 2.1, 0.05), toonMat({ color: COL.wood }), n);
    const o = new THREE.Object3D(); let k = 0;
    for (let x = XA + 23; x < HALL_END - 1 && k < n - 1; x += 4) for (const s of [-1, 1]) { o.position.set(x, YF + 1.05, ZH + s * 9.97); o.updateMatrix(); dm.setMatrixAt(k++, o.matrix); }
    dm.count = k; dm.frustumCulled = false; hall.add(dm); inkOutline(dm, 0.015);
  }

  // ---- kerumunan ----
  const rnd = rng(612);
  const laneN = [], lanePanic = [], ahead = [], lobby = [], behind = [], corr = [];
  for (const lz of LANES) {
    for (let x = XA + 5.9; x < HALL_END - 1.5; x += 0.6 + rnd() * 0.12) {
      const q = { x, y: YF, z: ZH + lz + (rnd() - 0.5) * 0.12, yaw: -Math.PI / 2 + (rnd() - 0.5) * 0.5 };
      if (lz === 1.5) { if (x > XH - 0.55) break; (x > XH - 6 ? ahead : laneN).push(q); }
      else (x > XH - 0.5 ? lanePanic : laneN).push(q);
    }
  }
  for (let x = XA - 19.3; x < XA + 19.5; x += 0.62) for (let z = ZH - 19.3; z < ZH + 19.5; z += 0.62) {
    const jx = x + (rnd() - 0.5) * 0.25, jz = z + (rnd() - 0.5) * 0.25, dx = jx - XA, dz = jz - ZH;
    if (Math.abs(dx) < 5.6 && Math.abs(dz) < 9.6) continue;
    if (dx > 4.5 && Math.abs(dz) < 9.6) continue;
    if (rnd() > 0.82) continue;
    lobby.push({ x: jx, y: YF, z: jz, yaw: Math.atan2(-dx, -dz) + (rnd() - 0.5) * 0.6 });
  }
  for (let x = XH + 1.6; x < HALL_END - 1.5; x += 0.58) for (let z = ZH - 0.3; z < ZH + 3.4; z += 0.55) {
    if (rnd() > 0.88) continue;
    behind.push({ x: x + (rnd() - 0.5) * 0.18, y: YF, z: z + (rnd() - 0.5) * 0.15, yaw: -Math.PI / 2 + (rnd() - 0.5) * 0.7 });
  }
  // tembok manusia di koridor: rapat, beberapa baris, tinggi kepala bervariasi
  for (let x = 1690.2; x < 1710.8; x += 0.44) for (let z = KZ0 + 0.15; z < RZ0 - 0.04; z += 0.46) {
    if (rnd() > 0.95) continue;
    corr.push({ x: x + (rnd() - 0.5) * 0.16, y: YF, z: z + (rnd() - 0.5) * 0.13,
      yaw: (rnd() - 0.5) * 0.7 + (x - HDX) * -0.05, s: (z > RZ0 - 1.4 ? 1.0 : 0.9) + rnd() * 0.2 });
  }
  void pickDesign;
  const cLane = staticCrowd(ctx.atlas, laneN, 31), cLaneP = staticCrowd(ctx.atlasPanic, lanePanic, 32), cAhead = staticCrowd(ctx.atlas, ahead, 33);
  const cLobby = staticCrowd(ctx.atlas, lobby, 34), cBehind = staticCrowd(ctx.atlasPanic, behind, 35), cCorr = staticCrowd(ctx.atlas, corr, 36);
  const crowds = [cLane, cLaneP, cAhead, cLobby, cBehind, cCorr];
  for (const c of crowds) scene.add(c.mesh);

  // ---- tokoh ----
  const T = {
    sleep: await ctx.heroTex('santai', { pose: 'down', eye: { lid: 0.92 } }),
    stretch: await ctx.heroTex('lega', { pose: 'up' }),
    back: await ctx.heroTex('back'),
    kaget: await ctx.heroTex('kaget', {}),
    gerah: await ctx.heroTex('gerah', {}),
    side: [],
  };
  for (const [st, sw] of [[0.6, -0.6], [0.2, -0.2], [-0.6, 0.6], [-0.2, 0.2]]) T.side.push(await ctx.heroTex('side', { stride: st, swing: sw, expr: 'santai' }));
  const heroR = heroSprite(T.sleep, 1.78); room.add(heroR);
  const heroH = heroSprite(T.back, 1.78); heroH.position.set(XH, YF, HZ); hall.add(heroH);

  // ---- tetes keringat & bola lampu ----
  const dropG = (() => { const pts = []; const r = 0.028;
    for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + (i / 14) * (Math.PI / 2 + 0.55); pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r)); }
    const a1 = 0.55; const p1 = new THREE.Vector2(Math.cos(a1) * r, Math.sin(a1) * r);
    for (let i = 1; i <= 8; i++) { const k = i / 8; pts.push(new THREE.Vector2(p1.x * (1 - k) * (1 - k * 0.3), p1.y + (r * 2.3 - p1.y) * k)); }
    return new THREE.LatheGeometry(pts, 32); })();
  const drop = new THREE.Group(); hall.add(drop);
  const dropSpin = new THREE.Group(); drop.add(dropSpin);
  const dropM = new THREE.Mesh(dropG, toonMat({ color: '#bdeaff', light: [-0.4, 0.8, -0.45] })); dropSpin.add(dropM); inkOutline(dropM, 0.0026);
  const dhl = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); dhl.position.set(-0.023, 0.012, -0.012); drop.add(dhl);
  const BR = 0.2, BYC = 0.13;
  const BULB = new THREE.Vector3(XH, YF + BULB_Y, HZ);
  const bulb = new THREE.Group(); hall.add(bulb);
  const glassM = toonMat({ color: '#e8f4f2', emissive: '#ffcf5a', emissiveAmt: 0, light: [-0.4, 0.8, -0.45] });
  {
    const pts = [new THREE.Vector2(0.088, -0.15)];
    for (let i = 1; i <= 6; i++) { const k = i / 6; pts.push(new THREE.Vector2(0.088 + (BR * Math.cos(-0.8) - 0.088) * k * k, -0.15 + (BYC + BR * Math.sin(-0.8) + 0.15) * k)); }
    for (let i = 1; i <= 24; i++) { const a = -0.8 + (i / 24) * (Math.PI / 2 + 0.8); pts.push(new THREE.Vector2(Math.max(0.0001, BR * Math.cos(a)), BYC + BR * Math.sin(a))); }
    const gm = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), glassM); bulb.add(gm); inkOutline(gm, 0.01);
    const baseM = toonMat({ color: '#a9b0b5', light: [-0.4, 0.8, -0.45] });
    const bs = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.085, 0.17, 28), baseM); bs.position.y = -0.235; bulb.add(bs); inkOutline(bs, 0.008);
    for (const y of [-0.18, -0.225, -0.27]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.011, 8, 28), baseM); r.rotation.x = Math.PI / 2; r.position.y = y; bulb.add(r); }
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.025, 0.05, 20), toonMat({ color: '#3a3438' })); tip.position.y = -0.345; bulb.add(tip); inkOutline(tip, 0.006);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.scale.set(0.6, 1.4, 0.3); hl.position.set(-0.1, BYC + 0.09, -0.12); bulb.add(hl);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  halo.scale.set(1.6, 1.6, 1); halo.renderOrder = 9; bulb.add(halo); halo.position.y = BYC;

  // ================= KAMERA =================
  const E = (x, y, z) => [x, y, z];
  const camExt = camPath([
    { t: 21.38, p: E(WX + 70, YF + 330, 6330), yaw: 2, pitch: 30, fov: 58, roll: -9 },
    { t: 21.56, p: E(WX + 60, YF + 272, 6200), yaw: 1, pitch: -10, fov: 57, roll: -4 },
    { t: 21.80, p: E(WX + 47, YF + 205, 6020), look: [WX, YF + 62, 5000], fov: 55, roll: -1 },
    { t: 22.62, p: E(WX + 24, YF + 128, 5580), look: [WX, YF + 56, 5000], fov: 54, roll: 0 },
    { t: 23.30, p: E(WX + 8, YF + 74, 5235), look: [WX, YF + 46, 5000], fov: 53, roll: 1 },
    { t: 23.86, p: E(WX + 2, YF + 20, 5085), look: [WX, YF + 9, 5000], fov: 52, roll: 0 },
    { t: 24.28, p: E(WX + 0.3, YF + 2.6, 5014), look: [WX, YF + 1.4, 5000], fov: 50 },
    { t: 24.72, p: E(WX + 0.1, YF + 1.95, 5007.5), look: [WX, YF + 0.65, 5000], fov: 48 },
    { t: 25.04, p: E(WX - 0.3, YF + 1.62, 4999.45), yaw: -8, pitch: -8, fov: 74 },
    { t: 25.55, p: E(WX - 0.35, YF + 1.5, 4999.15), look: [RX0 + 1.15, YF + 0.62, RZ0 + 0.8], fov: 80 },
    { t: 26.10, p: E(WX - 0.12, YF + 1.48, 4999.0), look: [WX - 0.2, YF + 0.95, RZ0 + 1.6], fov: 76 },
    { t: 26.62, p: E(WX, YF + 1.46, 4998.9), look: [WX, YF + 0.95, RZ0 + 1.6], fov: 74 },
    { t: 27.10, p: E(WX + 0.5, YF + 1.46, 4998.65), look: [WX + 0.66, YF + 0.98, RZ0 + 1.35], fov: 72 },
    { t: 27.62, p: E(WX + 1.15, YF + 1.47, 4998.5), look: [HDX - 0.1, YF + 1.05, RZ0 + 1.0], fov: 70 },
    { t: 28.10, p: E(HDX + 0.2, YF + 1.52, 4998.3), look: [HDX + 0.05, YF + 1.2, RZ0 - 1.2], fov: 60 },
    { t: 28.70, p: E(HDX + 0.16, YF + 1.5, 4997.9), look: [HDX + 0.02, YF + 1.25, RZ0 - 1.4], fov: 58 },
    { t: 28.96, p: E(HDX + 0.1, YF + 1.60, 4997.6), look: [HDX, YF + 1.52, RZ0 + 0.35], fov: 56 },
    { t: 29.22, p: E(HDX + 0.06, YF + 1.58, 4997.45), look: [HDX, YF + 1.52, RZ0 + 0.35], fov: 54 },
    { t: 30.00, p: E(HDX + 0.05, YF + 1.58, 4997.38), look: [HDX, YF + 1.53, RZ0 + 0.35], fov: 53 },
    { t: TC_WHIP, p: E(HDX + 0.14, YF + 1.59, 4997.37), yaw: 62, pitch: -4, fov: 58, roll: 7 },
  ]);
  const camHall = camPath([
    { t: TC_WHIP, p: E(XA + 10.0, YF + 1.8, ZH + 0.2), yaw: -152, pitch: 2, fov: 64, roll: 7 },
    { t: 30.48, p: E(XA + 9.7, YF + 1.8, ZH + 0.05), yaw: -97, pitch: 1, fov: 63, roll: 1 },
    { t: 31.00, p: E(XA + 9.3, YF + 1.8, ZH), yaw: -90, pitch: 0, fov: 62 },
    { t: 31.62, p: E(XA + 8.9, YF + 1.85, ZH), yaw: -90, pitch: -1, fov: 62 },
    { t: 32.00, p: E(XA + 16, YF + 2.2, ZH - 0.2), yaw: -90, pitch: -4, fov: 62, roll: -2 },
    { t: 32.60, p: E(XA + 44, YF + 2.35, ZH - 0.6), yaw: -90, pitch: -4, fov: 64, roll: -3 },
    { t: 33.20, p: E(XA + 80, YF + 2.4, ZH - 0.9), yaw: -90, pitch: -4, fov: 62, roll: 2 },
    { t: 33.72, p: E(XA + 112, YF + 2.5, ZH - 0.3), yaw: -90, pitch: -5, fov: 58, roll: 1 },
    { t: 33.98, p: E(XH + 0.4, YF + 2.76, HZ + 0.1), yaw: -89, pitch: -14, fov: 56 },
    { t: 34.26, p: E(XH + 2.7, YF + 2.1, HZ + 0.5), yaw: -87, pitch: -7, fov: 55 },
    { t: 34.76, p: E(XH + 2.45, YF + 1.9, HZ + 0.48), yaw: -87, pitch: -5, fov: 54 },
    // crane naik tembus plafon -> tampak atas (puncak rendah supaya kepala orang masih terbaca)
    { t: 35.02, p: E(XH + 2.4, YF + 2.8, HZ + 0.45), yaw: -88, pitch: -24, fov: 58 },
    { t: 35.25, p: E(XH + 1.6, YF + 9, ZH + 1.2), yaw: -88, pitch: -54, fov: 60 },
    { t: 35.70, p: E(XH - 2, YF + 62, ZH + 0.5), yaw: -90, pitch: -82, fov: 56 },
    { t: 36.40, p: E(XH - 14, YF + 250, ZH), yaw: -74, pitch: -88.5, fov: 54 },
    { t: 37.70, p: E(XH - 26, YF + 520, ZH), yaw: -42, pitch: -88.5, fov: 52 },
    // terjun balik ke wajah tokoh
    { t: 38.00, p: E(XH - 12, YF + 120, HZ), yaw: 40, pitch: -84, fov: 52 },
    { t: 38.14, p: E(XH - 3.2, YF + 3.6, HZ), yaw: 85, pitch: -62, fov: 52 },
    { t: 38.26, p: E(XH - 2.1, YF + 1.6, HZ), yaw: 90, pitch: -9, fov: 52 },
    { t: 38.45, p: E(XH - 1.8, YF + 1.42, HZ), yaw: 90, pitch: -8, fov: 50 },
    { t: 40.00, p: E(XH - 1.32, YF + 1.40, HZ), yaw: 90, pitch: -8, fov: 47 },
  ]);
  const GB = BULB.y + BYC;
  const camBulb = camPath([
    { t: TC_MATCH, p: E(XH - 2.96, GB + 0.12, HZ), yaw: 90, pitch: 0, fov: 40 },
    { t: 40.60, p: E(XH - 3.05, GB - 0.02, HZ + 0.1), look: [XH, GB + 0.16, HZ], fov: 46 },
    { t: 40.88, p: E(XH - 3.1, GB - 0.06, HZ + 0.2), look: [XH, GB + 0.16, HZ], fov: 46 },
    { t: 41.06, p: E(XH - 3.5, YF + 1.72, HZ + 0.5), look: [XH, YF + 1.56, HZ], fov: 54 },
    { t: 42.60, p: E(XH - 3.6, YF + 1.68, HZ + 0.8), look: [XH, YF + 1.54, HZ], fov: 54 },
    { t: 44.30, p: E(XH - 3.5, YF + 1.7, HZ - 0.75), look: [XH, YF + 1.56, HZ], fov: 54 },
    { t: 44.86, p: E(XH - 3.45, YF + 1.72, HZ - 0.7), look: [XH, YF + 1.58, HZ], fov: 54 },
    { t: 45.14, p: E(XH - 2.5, GB - 0.26, HZ - 0.45), look: [XH, GB - 0.12, HZ], fov: 52 },
    { t: 45.52, p: E(XH - 1.55, GB, HZ - 0.2), look: [XH, GB, HZ], fov: 50 },
    { t: 45.86, p: E(XH - 0.75, GB, HZ - 0.06), look: [XH, GB, HZ], fov: 50 },
    { t: 46.05, p: E(XH - 0.4, GB, HZ), look: [XH, GB, HZ], fov: 52 },
    { t: 46.50, p: E(XH - 0.27, GB, HZ), look: [XH, GB, HZ], fov: 52 },
  ]);
  const shakeAmp = (t) => {
    let a = 0;
    a += 0.004 * Math.exp(-Math.max(0, t - 29.15) * 6) * (t > 29.1 && t < TC_WHIP ? 1 : 0);
    a += 0.03 * Math.max(0, 1 - Math.abs(t - 32.7) / 0.9);
    a += 0.006 * Math.exp(-Math.max(0, t - 38.22) * 5) * (t > 38.2 && t < 40 ? 1 : 0);
    return a;
  };

  // tetes keringat: lahir di pelipis (sisi kanan layar), meluncur, jatuh berputar
  const dropAt = (t, out) => {
    const p0 = new THREE.Vector3(XH - 0.08, YF + 1.43, HZ + 0.235);
    let y = p0.y - 0.05 * ease.io(seg(t, 39.95, 40.1));
    if (t > 40.1) y -= 0.5 * 9.8 * (t - 40.1) * (t - 40.1);
    return out.set(p0.x, y, p0.z);
  };
  const dropCam = (t) => {
    const d = dropAt(t, new THREE.Vector3());
    const pos = d.clone().add(new THREE.Vector3(-0.55, 0.012, -0.02));
    const dir = d.clone().sub(pos).normalize();
    return { pos, dir, fov: 40, roll: 0 };
  };

  function setScene(t, camera) {
    // kamera
    let c;
    if (t < TC_WHIP) c = camExt(t);
    else if (t < 40.0) c = camHall(t);
    else if (t < TC_MATCH) {
      const a = camHall(40.0), b = dropCam(t), w = ease.io(seg(t, 40.0, TC_MATCH - 0.02));
      c = { pos: a.pos.clone().lerp(b.pos, w), dir: a.dir.clone().lerp(b.dir, w).normalize(), fov: a.fov + (b.fov - a.fov) * w, roll: 0 };
    } else c = camBulb(t);
    applyCam(camera, c, shake(t, shakeAmp(t)));

    W.update(t);
    // fasad / dunia luar hanya relevan sebelum masuk kamar
    const outside = t < 25.3;
    W.sky.visible = W.ground.visible = W.props.visible = W.ribbons.visible = W.plaza.visible = W.gates.visible = W.clouds.visible = W.paint.visible = outside;
    paint.visible = outside;

    // ---- kamar: tokoh ----
    let tex = T.sleep, rz = Math.PI / 2, sy = 1, sx = 1;
    const lie = new THREE.Vector3(RX0 + 0.05 + 1.95, YF + 0.73, RZ0 + 0.05 + 0.75), stand = new THREE.Vector3(WX - 0.05, YF, RZ0 + 1.75);
    const atDoor = new THREE.Vector3(HDX, YF, RZ0 + 1.3);          // berdiri di dalam, di luar sapuan daun pintu
    const door = new THREE.Vector3(HDX, YF, RZ0 + 0.35);           // melangkah ke tengah lubang pintu
    if (t < 25.74) heroR.position.copy(lie);
    else if (t < 26.08) {
      const k = seg(t, 25.74, 26.08), e = ease.out(k);
      heroR.position.copy(lie).lerp(stand, e); heroR.position.y += Math.sin(k * Math.PI) * 0.25;
      rz = Math.PI / 2 * (1 - e) - Math.sin(k * Math.PI) * 0.12; tex = k < 0.35 ? T.sleep : T.stretch;
    } else if (t < 26.62) {
      heroR.position.copy(stand); rz = 0; tex = T.stretch;
      const k = seg(t, 26.08, 26.62); sy = 1 + 0.06 * Math.sin(k * Math.PI); sx = 1 - 0.03 * Math.sin(k * Math.PI);
    } else if (t < 27.62) {
      const k = seg(t, 26.62, 27.62); rz = 0;
      heroR.position.copy(stand).lerp(atDoor, ease.io(k) * 0.35 + k * 0.65);
      const ph = Math.floor((t - 26.62) * 7.5) % 4; tex = T.side[ph];
      heroR.position.y = YF + Math.abs(Math.sin((t - 26.62) * 7.5 * Math.PI / 2)) * 0.03;
    } else if (t < 28.42) { heroR.position.copy(atDoor); rz = 0; tex = T.back; }
    else if (t < 28.78) {               // melangkah masuk ke lubang pintu
      const k = seg(t, 28.42, 28.78); rz = 0; tex = T.back;
      heroR.position.copy(atDoor).lerp(door, ease.io(k));
      heroR.position.y = YF + Math.abs(Math.sin(k * Math.PI * 2)) * 0.025;
    } else {
      const k = seg(t, 28.78, 28.92); tex = k < 0.5 ? T.back : T.kaget; sx = Math.abs(Math.cos(k * Math.PI)) * 0.9 + 0.1;
      heroR.position.copy(door); rz = 0;
      if (k >= 1) { sx = 1; const j = seg(t, 28.92, 29.14); sy = 1 + 0.04 * Math.sin(j * Math.PI); }
      heroR.position.z += 0.1 * ease.out(seg(t, 28.92, 29.3));     // mundur sedikit karena kaget
    }
    heroR.setTex(tex); heroR.faceCam(camera); heroR.rotation.z = rz; heroR.scale.set(sx, sy, 1);
    // pintu membuka ke dalam
    doorPiv.rotation.y = -1.98 * ease.io(seg(t, 27.78, 28.42)) + 0.05 * Math.sin(seg(t, 28.42, 28.78) * Math.PI);

    // ---- aula ----
    const neon = 1 - 0.62 * ease.io(seg(t, 40.4, 40.9));
    hall.userData.ceil.material.uniforms.uNeon.value = neon;
    hall.userData.plan.material.uniforms.uT.value = t;
    const blink = t > 31.4 && t < 31.9 ? 0.6 + 0.6 * Math.abs(Math.sin((t - 31.4) * 18)) : 0.8;
    arrowMat.uniforms.uEmA.value = blink;
    heroH.setTex(t < 37.9 ? T.back : T.gerah); heroH.faceCam(camera);
    cAhead.mesh.visible = t < 37.9;
    cBehind.mesh.visible = t > 36.5;
    for (const cr of crowds) cr.update(t);
    const dim = 1 - 0.3 * ease.io(seg(t, 40.5, 41.0));
    for (const cr of [cLane, cLaneP, cBehind]) cr.mat.uniforms.uLight.value = dim;
    hall.userData.plan.material.uniforms.uLight.value = dim;

    // tetes & lampu
    drop.visible = t > 39.8 && t < TC_MATCH;
    if (drop.visible) {
      dropAt(t, drop.position);
      const g = ease.out(seg(t, 39.8, 39.98)); drop.scale.setScalar(Math.max(0.001, g));
      dropSpin.rotation.x = Math.PI * ease.io(seg(t, 40.12, TC_MATCH));
    }
    bulb.visible = t >= TC_MATCH;
    if (bulb.visible) {
      const k = seg(t, TC_MATCH, 40.72);
      bulb.position.copy(BULB); bulb.position.y += 0.28 * (1 - ease.out(k)) - Math.sin(k * Math.PI) * 0.02;
      bulb.position.y += Math.sin((t - 40.7) * 2.2) * 0.012 * seg(t, 40.7, 41.2);
      bulb.rotation.y = Math.sin(t * 0.8) * 0.15;
      const on = ease.out(seg(t, 40.54, 40.66));
      const flick = t > 40.54 && t < 40.62 ? 0.5 : 1;
      glassM.uniforms.uEmA.value = 0.95 * on * flick;
      glassM.uniforms.uCol.value.set(on > 0.5 ? '#fff6d2' : '#e8f4f2');
      halo.material.opacity = on * flick * (0.85 + 0.15 * Math.sin(t * 9));
      const hs = 1.5 + 0.9 * seg(t, 45.3, 46.2); halo.scale.set(hs, hs, 1);
    }
  }

  return {
    t0: T0, t1: T1, scene,
    blendIn: 0.3,
    shutter: (t) => (t > 31.9 && t < 33.8 ? 0.2 : t > 26.5 && t < 28.9 ? 0.4 : 0.5),
    groundY: YF,
    frame(t, camera) { setScene(t, camera); },
    post(t) {
      const warm = ease.io(seg(t, 38.1, 39.7));
      const lit = t > 40.54 ? Math.exp(-(t - 40.58) * 6) * 0.22 * (t < 41.2 ? 1 : 0) : 0;
      const flash = 0.1 * seg(t, 45.55, 45.84) + 0.75 * ease.io(seg(t, 45.84, 45.96)) + lit + 0.12 * Math.max(0, 1 - Math.abs(t - 25.02) / 0.1);
      return { sat: 1.12 - 0.02 * warm, fade: 0, flash: Math.min(0.85, flash), tint: [1.12, 0.9, 0.7], tintAmt: 0.3 * warm, vig: 0.2 + 0.12 * warm + (t > 25.2 && t < 30.2 ? 0.06 : 0), contrast: 1.06 };
    },
    labels(t, camera, W2, H2) {
      const out = [];
      const add = (text, t0, t1, y, size) => { const p = pop(t, t0, t1); if (p.op > 0) out.push({ text, x: W2 / 2, y: y * H2, size, op: p.op, scale: p.scale }); };
      add('LANTAI 612', 24.32, 25.2, 0.13, 0.115);
      add('10 JUTA', 35.08, 37.95, 0.2, 0.16);
      add('100 W', 42.62, 45.5, 0.125, 0.15);
      return out;
    },
  };
}
