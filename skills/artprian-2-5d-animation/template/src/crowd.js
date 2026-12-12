// crowd.js — kerumunan sprite instanced, DIANIMASIKAN DI GPU (vertex shader) supaya ratusan ribu orang
// tetap ringan walau motion blur s/d 48 sub-frame per frame.
// Dua mode:
//   PATH  : orang berjalan di sepanjang aliran (polyline -> tekstur data), v(t) = v0 - spd*t (dibungkus di [vmin,vmax])
//   PLAZA : orang berjalan lurus dari titik S ke gerbang G, berulang (fract) -> corong antrean di depan gerbang
// Billboard tegak berjangkar di kaki, condong ke kamera saat dilihat dari atas. Tampak dipilih dari sudut
// arah jalan vs arah ke kamera (depan / belakang / samping + cermin). Baju magenta di atlas -> warna acak.
// Zona bebas: tokoh utama (uHero) dan garis kamera->tokoh saat kamera rendah (uClear) -> orang disingkirkan.
import * as THREE from 'three';
import { FOG, fogUniforms } from './world.js';
import { SHIRTS } from '../chars/charlib.js';

const VS = (mode) => /* glsl */`
#define ${mode}
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec4 aA; attribute vec4 aB; attribute vec2 aC; attribute vec3 aIC;
uniform float uT; uniform float uTilt; uniform vec3 uHero; uniform float uClear; uniform float uWalk;
#ifdef PATH
uniform sampler2D uPath; uniform vec2 uVr;
vec4 pathAt(float v){ float f = clamp(v / 2.0, 0.0, 999.0); int i = int(floor(f)); float u = f - float(i);
  return mix(texelFetch(uPath, ivec2(i, 0), 0), texelFetch(uPath, ivec2(min(i + 1, 1000), 0), 0), u); }
#endif
varying vec2 vUv; varying vec3 vIC; varying vec3 vW;
float segD(vec2 p, vec2 a, vec2 b){ vec2 ab = b - a; float u = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0); return length(p - (a + ab * u)); }
void main(){
  vec3 P; vec2 fd;
#ifdef PATH
  float L = uVr.y - uVr.x;
  float v = uVr.x + mod(aA.x - uVr.x - uT * aA.z, L);
  vec4 pa = pathAt(v); vec2 d = normalize(pa.zw);
  P = vec3(pa.x - d.y * aA.y, 0.0, pa.y + d.x * aA.y);
  fd = -d;
#elif defined(STATIC)
  // berdiri/berdesakan di tempat: aA = (x, y, z, yaw); goyang kecil
  P = aA.xyz + vec3(sin(uT * 1.3 + aB.y) * 0.04, 0.0, cos(uT * 1.1 + aB.y * 1.7) * 0.04);
  fd = vec2(sin(aA.w), cos(aA.w));
#else
  float k = fract(aC.x + uT * aC.y);
  vec2 S = aA.xy, G = aA.zw;
  P = vec3(mix(S, G, k), 0.0).xzy;
  fd = normalize(G - S);
#endif
  // zona bebas
  bool kill = length(P.xz - uHero.xz) < 0.75;
  if (uClear > 0.5) { if (length(P.xz - cameraPosition.xz) < 1.1 || segD(P.xz, cameraPosition.xz, uHero.xz) < 0.6) kill = true; }
  // STATIC: zona bebas tidak berlaku kecuali uClear
  if (kill) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }

  vec3 toCam = cameraPosition - P; float dist = length(toCam); vec3 tc = toCam / dist;
  vec3 h = normalize(vec3(tc.x, 0.0, tc.z) + 1e-5);
  vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), h));
  float el = asin(clamp(tc.y, -1.0, 1.0));
  vec3 upCam = normalize(cross(tc, right));
  vec3 up = normalize(mix(vec3(0.0, 1.0, 0.0), upCam, uTilt * smoothstep(0.35, 1.2, el)));
  vec3 fwd = vec3(fd.x, 0.0, fd.y);
  float c = dot(fwd, h); float s = dot(cross(fwd, h), vec3(0.0, 1.0, 0.0));
  float ph = aB.y + uT * 1.9 * uWalk;
  float col; float flip = 0.0;
  if (c > 0.6) col = 0.0; else if (c < -0.6) col = 1.0; else { col = 2.0 + mod(floor(ph * 4.0), 4.0); flip = s > 0.0 ? 1.0 : 0.0; }
  float bob = abs(sin(ph * 3.14159)) * 0.05 * uWalk;
  float Hh = 1.78 * aB.z, Wd = Hh * 0.5;
  vec3 p = P + right * (position.x * Wd) + up * ((position.y + 0.5) * Hh + bob);
  vec2 uv2 = uv; if (flip > 0.5) uv2.x = 1.0 - uv2.x;
  vUv = vec2((col + uv2.x) / 6.0, 1.0 - ((aB.x + 1.0 - uv2.y) / 6.0));
  vIC = aIC; vW = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  #include <logdepthbuf_vertex>
}`;

const FS = /* glsl */`
#include <logdepthbuf_pars_fragment>
${FOG}
uniform sampler2D uMap; varying vec2 vUv; varying vec3 vIC; varying vec3 vW;
void main(){
  #include <logdepthbuf_fragment>
  vec4 t = texture2D(uMap, vUv);
  if (t.a < 0.45) discard;
  vec3 c = t.rgb / max(t.a, 1e-3);
  float k = clamp((min(c.r, c.b) - c.g) * 1.6, 0.0, 1.0);
  c = mix(c, vIC * max(c.r, c.b), k);
  gl_FragColor = vec4(applyFog(c * uLight, vW), 1.0);
}`;

let _seed = 1;
const rng = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
const pickDesign = (rnd) => { const r = rnd(); return r < 0.3 ? (rnd() < 0.5 ? 0 : 1) : r < 0.6 ? (rnd() < 0.5 ? 2 : 3) : r < 0.74 ? (rnd() < 0.5 ? 4 : 5) : Math.floor(rnd() * 4); };

export class GpuCrowd {
  constructor(atlas, mode, n, fill, extraU = {}) {
    const g = new THREE.InstancedBufferGeometry();
    const base = new THREE.PlaneGeometry(1, 1);
    g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv'));
    const A = new Float32Array(n * 4), Bv = new Float32Array(n * 4), C = new Float32Array(n * 2), IC = new Float32Array(n * 3);
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) { const r = fill(i); A.set(r.a, i * 4); Bv.set(r.b, i * 4); C.set(r.c || [0, 0], i * 2); col.set(r.shirt); IC.set([col.r, col.g, col.b], i * 3); }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4));
    g.setAttribute('aB', new THREE.InstancedBufferAttribute(Bv, 4));
    g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 2));
    g.setAttribute('aIC', new THREE.InstancedBufferAttribute(IC, 3));
    g.instanceCount = n;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { ...fogUniforms(), uMap: { value: atlas }, uT: { value: 0 }, uTilt: { value: 1 }, uWalk: { value: 1 }, uHero: { value: new THREE.Vector3(1e6, 0, 1e6) }, uClear: { value: 0 }, ...extraU },
      vertexShader: VS(mode), fragmentShader: FS, alphaToCoverage: true, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false;
    this.count = n;
  }
  update(t, hero, clear) {
    this.mat.uniforms.uT.value = t;
    if (hero) this.mat.uniforms.uHero.value.copy(hero);
    this.mat.uniforms.uClear.value = clear ? 1 : 0;
  }
}

// orang di sepanjang aliran: v ∈ [vmin,vmax], lebar w (m), kepadatan per m²
export function pathCrowd(atlas, stream, vmin, vmax, w, dens, seed = 3) {
  const data = new Float32Array(1001 * 4), p = new THREE.Vector3(), d = new THREE.Vector3();
  for (let i = 0; i <= 1000; i++) { stream.at(i * 2, p); stream.dir(i * 2, d); data.set([p.x, p.z, d.x, d.z], i * 4); }
  const tex = new THREE.DataTexture(data, 1001, 1, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
  const rnd = rng(seed), n = Math.floor((vmax - vmin) * w * dens);
  return new GpuCrowd(atlas, 'PATH', n, () => {
    const ds = pickDesign(rnd);
    return { a: [vmin + rnd() * (vmax - vmin), (rnd() - 0.5) * w, 0.45 + rnd() * 0.4, 0], b: [ds, rnd() * 10, ds >= 4 ? 1 : 0.94 + rnd() * 0.12, 0], shirt: SHIRTS[Math.floor(rnd() * SHIRTS.length)] };
  }, { uPath: { value: tex }, uVr: { value: new THREE.Vector2(vmin, vmax) } });
}

// corong antrean di plaza: x ∈ [x0,x1], dari z belakang zb ke gerbang terdekat (kelipatan 600 m) di z=zg
export function plazaCrowd(atlas, x0, x1, zb, zg, dens, seed = 11) {
  const rnd = rng(seed), n = Math.floor((x1 - x0) * (zb - zg) * dens);
  return new GpuCrowd(atlas, 'PLAZA', n, () => {
    const xs = x0 + rnd() * (x1 - x0), zs = zb + rnd() * 30;
    const gate = Math.round(xs / 600) * 600;
    const gx = gate + Math.max(-62, Math.min(62, (xs - gate) * 0.28 + (rnd() - 0.5) * 30));
    const len = Math.hypot(gx - xs, zs - zg), spd = 0.5 + rnd() * 0.45;
    const ds = pickDesign(rnd);
    return { a: [xs, zs, gx, zg], b: [ds, rnd() * 10, ds >= 4 ? 1 : 0.94 + rnd() * 0.12, 0], c: [rnd(), spd / len], shirt: SHIRTS[Math.floor(rnd() * SHIRTS.length)] };
  });
}
void _seed;

// kerumunan diam/berdesakan di posisi bebas (koridor, tangga, lobi lift). list: [{x,y,z,yaw, d?, shirt?, s?}]
// mat.uniforms.uWalk = 0 (berdiri, goyang kecil) .. 1 (animasi langkah di tempat)
export function staticCrowd(atlas, list, seed = 21, walk = 0) {
  const rnd = rng(seed);
  const c = new GpuCrowd(atlas, 'STATIC', list.length, (i) => {
    const q = list[i], ds = q.d ?? pickDesign(rnd);
    return { a: [q.x, q.y || 0, q.z, q.yaw || 0], b: [ds, rnd() * 10, q.s ?? (ds >= 4 ? 1 : 0.94 + rnd() * 0.12), 0], shirt: q.shirt || SHIRTS[Math.floor(rnd() * SHIRTS.length)] };
  });
  c.mat.uniforms.uWalk.value = walk;
  return c;
}
export { rng, pickDesign };
