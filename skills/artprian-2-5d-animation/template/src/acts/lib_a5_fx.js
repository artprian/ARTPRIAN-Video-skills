// lib_a5_fx.js — helper lokal babak a5 (tangga darurat): pencahayaan darurat (lampu merah + senter putih),
// material toon ber-lampu, tambalan shader kerumunan/tokoh (pakai lampu yang sama), uap, glow lampu, berkas senter,
// langit malam. Milik a5 saja (kit tidak diubah).
import * as THREE from 'three';

const VH = '#include <common>\n#include <logdepthbuf_pars_vertex>\n';
const FHD = '#include <logdepthbuf_pars_fragment>\n';

// ---- uniform cahaya bersama (dipakai bersama oleh banyak material: objek {value} yang sama) ----
export function lightU({ amb = [0.2, 0.1, 0.11], red = [1.0, 0.16, 0.12], fog = [0.06, 0.012, 0.016], fogD = 1 / 60 } = {}) {
  return {
    uAmb: { value: new THREE.Color(...amb) },
    uRed: { value: new THREE.Color(...red) },
    uFlick: { value: 1 },
    uSpotP: { value: new THREE.Vector3(0, -1e5, 0) },
    uSpotD: { value: new THREE.Vector3(0, 0, -1) },
    uSpotCos: { value: 0.96 },
    uSpotI: { value: 0 },
    uSpotC: { value: new THREE.Color(1.0, 0.97, 0.9) },
    uFogC: { value: new THREE.Color(...fog) },
    uFogD: { value: fogD },
  };
}

export const LIGHT_DECL = /* glsl */`
uniform vec3 uAmb, uRed, uSpotP, uSpotD, uSpotC, uFogC; uniform float uFlick, uSpotCos, uSpotI, uFogD;
vec3 fogX(vec3 c, vec3 p){ float d = length(p - cameraPosition); return mix(c, uFogC, 1.0 - exp(-d * uFogD)); }
vec3 spotL(vec3 p){
  vec3 v = p - uSpotP; float d = length(v); float cs = dot(v / max(d, 1e-3), uSpotD);
  float cone = smoothstep(uSpotCos, mix(uSpotCos, 1.0, 0.5), cs);
  return uSpotC * uSpotI * cone / (1.0 + d * d * 0.035);
}
`;

// lampu koridor: lampu darurat di plafon tiap 7 m (x = x0 - 7k), papan hijau di pintu tangga
export function corridorLamps({ x0, y, z, door }) {
  return /* glsl */`
vec3 emL(vec3 p){
  vec3 L = uAmb;
  float k = floor((${x0.toFixed(3)} - p.x) / 7.0 + 0.5);
  float lx = ${x0.toFixed(3)} - 7.0 * k;
  vec3 d = vec3(p.x - lx, (p.y - ${y.toFixed(3)}) * 1.2, (p.z - ${z.toFixed(3)}) * 0.8);
  L += uRed * uFlick * 3.0 / (1.0 + dot(d, d) * 0.22);
  vec3 dg = p - vec3(${door[0].toFixed(3)}, ${door[1].toFixed(3)}, ${door[2].toFixed(3)});
  L += vec3(0.12, 0.85, 0.42) * 0.9 / (1.0 + dot(dg, dg) * 1.4);
  return L + spotL(p);
}`;
}

// lampu tangga: SATU lampu darurat merah di tiap bordes sudut (4 bordes / lantai, berputar seperempat
// tiap R4) -> kolam cahaya di bordes, tangga di antaranya gelap = tangga terbaca bertingkat & dalam.
// Sebagian bordes (pola tetap periode 4 lantai) punya senter HP putih milik penghuni.
export function stairLamps({ cx, cz, FH }) {
  return /* glsl */`
vec3 emL(vec3 p){
  vec3 L = uAmb;
  vec3 q = p - vec3(${cx.toFixed(3)}, 0.0, ${cz.toFixed(3)});
  for (int k = 0; k < 4; k++) {
    vec2 lp = k == 0 ? vec2(-5.9, -4.4) : k == 1 ? vec2(4.4, -5.9) : k == 2 ? vec2(5.9, 4.4) : vec2(-4.4, 5.9);
    float off = float(k) * ${(FH / 4).toFixed(5)} + 2.3;
    float f = floor((q.y - off) / ${FH.toFixed(5)} + 0.5);
    vec3 d = q - vec3(lp.x, f * ${FH.toFixed(5)} + off, lp.y);
    d.y *= 0.8;
    L += uRed * uFlick * 9.0 / (1.0 + dot(d, d) * 2.6);
    float idx = mod(f, 4.0) * 4.0 + float(k);
    if (fract(idx * 0.4142 + 0.17) > 0.30) {
      float o = fract(idx * 0.7373);
      vec3 d2 = d + vec3(2.4 * o - 1.2, -1.35, 1.9 - 2.6 * o);
      L += vec3(0.82, 0.88, 1.0) * 4.6 / (1.0 + dot(d2, d2) * 2.4);
    }
  }
  return L + spotL(p);
}`;
}
// pola senter HP di bordes (harus sama dengan GLSL di atas)
export const phoneOn = (f, k) => { const i = (f % 4) * 4 + k, v = i * 0.4142 + 0.17; return v - Math.floor(v) > 0.30; };
export const phoneOff = (f, k) => { const i = (f % 4) * 4 + k, v = i * 0.7373; return v - Math.floor(v); };

// lampu eksterior: cahaya bulan redup + lampu banjir merah di gerbang tengah
export function extLamps() {
  return /* glsl */`
vec3 emL(vec3 p){
  vec3 L = uAmb;
  vec3 d = p - vec3(0.0, 46.0, 5016.0);
  L += uRed * uFlick * 1.35 / (1.0 + dot(d, d) / 5200.0);
  vec3 d2 = p - vec3(-105.0, 38.0, 5034.0);
  L += uRed * uFlick * 1.1 / (1.0 + dot(d2, d2) / 2600.0);
  return L + spotL(p);
}`;
}

// ---- material permukaan toon ber-lampu ----
// pattern: 0 polos, 1 karpet, 2 dinding koridor (wainscot), 3 dinding tangga (panel beton), 4 lantai beton
export function surfMat(U, lampGL, { color = '#888888', pattern = 0, side = THREE.FrontSide, em = '#000000', emAmt = 0, band = 0.5, vcol = false, discard = '', y0 = 0 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, uCol: { value: new THREE.Color(color) }, uEm: { value: new THREE.Color(em) }, uEmA: { value: emAmt } },
    side, vertexColors: vcol,
    vertexShader: VH + `varying vec3 vW; varying vec3 vN; varying vec3 vC; void main(){
      #ifdef USE_COLOR
        vC = color;
      #else
        vC = vec3(1.0);
      #endif
      #ifdef USE_INSTANCING
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
      #else
        vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal);
      #endif
      vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FHD + LIGHT_DECL + lampGL + `
    uniform vec3 uCol, uEm; uniform float uEmA; varying vec3 vW; varying vec3 vN; varying vec3 vC;
    float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main(){
      #include <logdepthbuf_fragment>
      ${discard}
      vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
      float kd = dot(n, normalize(vec3(0.3, 0.85, 0.45)));
      float tl = kd > 0.35 ? 1.0 : kd > -0.1 ? 0.84 : 0.7;
      vec3 col = uCol * vC;
      ${pattern === 1 ? `{ vec2 g = vW.xz * vec2(1.0, 1.0); vec2 f = abs(fract(g * 0.9) - 0.5); float dm = step(0.32, f.x + f.y);
          col = mix(col, col * 0.78, dm); float edge = smoothstep(1.7, 1.85, abs(vW.z - 4984.0)); col = mix(col, col * 0.62, edge); }` : ''}
      ${pattern === 2 ? `{ float y = vW.y - ${y0.toFixed(3)}; if (y < 1.0) col *= 0.72; if (abs(y - 1.0) < 0.04) col = vec3(0.85, 0.75, 0.45); }` : ''}
      ${pattern === 3 ? `{ float u = abs(n.x) > 0.5 ? vW.z : vW.x; vec2 g = vec2(u / 1.6, vW.y / 0.753);
          vec2 f = abs(fract(g) - 0.5); float ln = 1.0 - smoothstep(0.47, 0.49, max(f.x * 0.98, f.y));
          col *= mix(0.9, 1.0, hh(floor(g))); col *= mix(0.78, 1.0, ln); }` : ''}
      ${pattern === 4 ? `{ vec2 g = vW.xz / 1.2; vec2 f = abs(fract(g) - 0.5); col *= mix(0.92, 1.0, hh(floor(g))) * (1.0 - 0.18 * smoothstep(0.46, 0.49, max(f.x, f.y))); }` : ''}
      vec3 L = emL(vW);
      vec3 Lq = mix(L, floor(L * 7.0 + 0.5) / 7.0, ${band.toFixed(2)});
      vec3 c = col * tl * Lq + uEm * uEmA;
      gl_FragColor = vec4(fogX(c, vW), 1.0);
    }`,
  });
}

// ---- tambal shader kerumunan / tokoh supaya diterangi lampu darurat yang sama ----
export function litPatch(mat, U, lampGL, from, to, minLight = [0.04, 0.03, 0.035]) {
  Object.assign(mat.uniforms, U, { uMin: { value: new THREE.Color(...minLight) } });
  if (!mat.fragmentShader.includes(from)) throw new Error('litPatch: pola tidak ditemukan: ' + from);
  mat.fragmentShader = mat.fragmentShader.replace('void main(){', LIGHT_DECL + lampGL + '\nuniform vec3 uMin;\nvoid main(){').replace(from, to);
  mat.needsUpdate = true;
}
export const patchCrowd = (crowd, U, lampGL, minL) => litPatch(crowd.mat, U, lampGL, 'applyFog(c * uLight, vW)', 'fogX(c * min(emL(vW) + uMin, vec3(1.2)), vW)', minL);
export const patchHero = (hero, U, lampGL, minL) => litPatch(hero.material, U, lampGL, 'applyFog(t.rgb / max(t.a,1e-3) * uLight, vW)', 'fogX(t.rgb / max(t.a,1e-3) * min(emL(vW) + uMin, vec3(1.12)), vW)', minL);

// ---- glow lampu (billboard aditif, instanced) ----
export function glowField(points, { color = [1, 0.18, 0.12], size = 1.4, inten = 1, fogK = 0.35, U } = {}) {
  const n = points.length;
  const g = new THREE.InstancedBufferGeometry();
  const base = new THREE.PlaneGeometry(1, 1);
  g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv'));
  const P = new Float32Array(n * 4);
  points.forEach((p, i) => P.set([p[0], p[1], p[2], p[3] ?? Math.random() * 10], i * 4));
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4));
  g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(...color) }, uSize: { value: size }, uI: { value: inten }, uT: { value: 0 }, uFlick: U ? U.uFlick : { value: 1 }, uFogD: U ? U.uFogD : { value: 0 }, uFogK: { value: fogK }, uTw: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: VH + `attribute vec4 iP; uniform float uSize, uT, uTw; varying vec2 vUv; varying float vD; varying float vTw; void main(){
      vUv = uv; vec4 mv = viewMatrix * vec4(iP.xyz, 1.0); vD = length(mv.xyz);
      vTw = mix(1.0, 0.55 + 0.45 * sin(uT * (5.0 + iP.w) + iP.w * 7.0), uTw);
      mv.xy += position.xy * uSize; gl_Position = projectionMatrix * mv;
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FHD + `uniform vec3 uCol; uniform float uI, uFlick, uFogD, uFogK; varying vec2 vUv; varying float vD; varying float vTw; void main(){
      #include <logdepthbuf_fragment>
      float r = length(vUv - 0.5) * 2.0; if (r > 1.0) discard;
      float a = exp(-r * r * 5.0) * 0.8 + smoothstep(0.22, 0.0, r) * 0.9;
      float f = exp(-vD * uFogD * uFogK);
      gl_FragColor = vec4(uCol * a * uI * uFlick * f * vTw, 1.0); }`,
  });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 4;
  return me;
}

// ---- uap / kabut (billboard lembut, instanced), diterangi emL() di posisi piksel ----
// puffs: [{p:[x,y,z], s, birth?(dtk, -1 = selalu), vel?:[x,y,z], op?}]
export function steamField(puffs, U, lampGL, { op = 0.3, tint = [0.9, 0.9, 0.92], near = 0.9 } = {}) {
  const n = puffs.length;
  const g = new THREE.InstancedBufferGeometry();
  const base = new THREE.PlaneGeometry(1, 1);
  g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv'));
  const A = new Float32Array(n * 4), V = new Float32Array(n * 4);
  puffs.forEach((q, i) => { A.set([q.p[0], q.p[1], q.p[2], q.s], i * 4); const v = q.vel || [0, 0, 0]; V.set([v[0], v[1], v[2], q.birth ?? -1], i * 4); });
  g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4));
  g.setAttribute('iV', new THREE.InstancedBufferAttribute(V, 4));
  g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, uT: { value: 0 }, uOp: { value: op }, uTint: { value: new THREE.Color(...tint) }, uNear: { value: near }, uMin: { value: new THREE.Color(0.02, 0.01, 0.012) } },
    transparent: true, depthWrite: false,
    vertexShader: VH + `attribute vec4 iA; attribute vec4 iV; uniform float uT; varying vec2 vUv; varying vec3 vW; varying float vA; varying float vSeed; void main(){
      vUv = uv; float b = iV.w; float age = uT - max(b, 0.0);
      float s = iA.w; float a = 1.0;
      vec3 c = iA.xyz;
      if (b < 0.0) { c += iV.xyz * uT + vec3(sin(uT * 0.4 + iA.x) * 0.3, sin(uT * 0.3 + iA.z) * 0.15, 0.0); }
      else { if (age < 0.0) a = 0.0; float k = 1.0 - exp(-max(age, 0.0) * 2.2); c += iV.xyz * k; s *= 0.35 + 1.3 * k; a *= smoothstep(0.0, 0.08, age) * (1.0 - smoothstep(1.2, 2.6, age)); }
      vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
      vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
      float rot = iA.x * 3.7 + uT * 0.15;
      vec2 pp = mat2(cos(rot), -sin(rot), sin(rot), cos(rot)) * position.xy;
      vec3 w = c + (right * pp.x + up * pp.y) * s;
      vW = w; vA = a; vSeed = fract(iA.x * 0.731 + iA.z * 0.377);
      gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FHD + LIGHT_DECL + lampGL + `uniform float uOp, uNear; uniform vec3 uTint, uMin; varying vec2 vUv; varying vec3 vW; varying float vA; varying float vSeed;
    float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      float a = fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5); float b = fract(sin(dot(i + vec2(1, 0), vec2(12.9898, 78.233))) * 43758.5);
      float c = fract(sin(dot(i + vec2(0, 1), vec2(12.9898, 78.233))) * 43758.5); float d = fract(sin(dot(i + vec2(1, 1), vec2(12.9898, 78.233))) * 43758.5);
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
    void main(){
      #include <logdepthbuf_fragment>
      float r = length(vUv - 0.5) * 2.0; if (r > 1.0 || vA < 0.002) discard;
      float nz = n2(vUv * 4.0 + vSeed * 17.0) * 0.6 + n2(vUv * 9.0 - vSeed * 11.0) * 0.4;
      float a = smoothstep(1.0, 0.2, r) * (0.45 + 0.75 * nz);
      float dc = length(vW - cameraPosition); a *= smoothstep(uNear * 0.4, uNear, dc);
      vec3 sp = spotL(vW); vec3 col = uTint * (emL(vW) - sp * 0.6 + uMin);
      gl_FragColor = vec4(fogX(col, vW), clamp(a * uOp * vA, 0.0, 1.0)); }`,
  });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 6;
  return me;
}

// ---- berkas senter volumetrik (kerucut terbuka aditif). setBeam(origin, target, len, halfAngleDeg, inten) ----
export function beamMesh() {
  const geo = new THREE.ConeGeometry(1, 1, 40, 8, true);
  geo.translate(0, -0.5, 0); geo.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({
    uniforms: { uI: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: VH + `varying float vZ; varying vec3 vN; varying vec3 vV; void main(){ vZ = position.z;
      vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz);
      gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FHD + `uniform float uI; varying float vZ; varying vec3 vN; varying vec3 vV; void main(){
      #include <logdepthbuf_fragment>
      float face = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
      float a = face * smoothstep(0.0, 0.22, vZ) * pow(1.0 - vZ, 1.3) * uI;
      gl_FragColor = vec4(vec3(1.0, 0.96, 0.88) * a, 1.0); }`,
  });
  const me = new THREE.Mesh(geo, m); me.frustumCulled = false; me.renderOrder = 7;
  me.setBeam = (o, tgt, len, half, inten) => {
    me.position.copy(o); me.lookAt(tgt);
    const r = Math.tan(THREE.MathUtils.degToRad(half)) * len; me.scale.set(r, r, len);
    m.uniforms.uI.value = inten; me.visible = inten > 0.001;
  };
  return me;
}

// ---- langit malam (gelap, sedikit bintang) ----
export function nightSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: VH + `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FHD + `varying vec3 vD; void main(){
      #include <logdepthbuf_fragment>
      float y = vD.y;
      vec3 hor = vec3(0.13, 0.06, 0.10), mid = vec3(0.05, 0.045, 0.10), top = vec3(0.015, 0.02, 0.05);
      vec3 c = mix(hor, mid, smoothstep(0.0, 0.12, y)); c = mix(c, top, smoothstep(0.1, 0.6, y));
      vec2 g = vec2(atan(vD.x, vD.z) * 160.0, y * 260.0); vec2 cell = floor(g); vec2 f = fract(g) - 0.5;
      float r = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5);
      if (y > 0.08 && r > 0.985) c += vec3(0.8, 0.8, 0.9) * smoothstep(0.25, 0.0, length(f)) * (r - 0.985) * 40.0 * smoothstep(0.08, 0.3, y);
      if (y < 0.0) c = hor * 0.7;
      gl_FragColor = vec4(c, 1.0); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(130000, 48, 24), m); s.frustumCulled = false; s.renderOrder = -10;
  return s;
}

// ---- gerbang malam: lorong gelap diterangi merah darurat (ganti gerbang menyala bawaan) ----
export function nightGates(xs) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uFlick: { value: 1 } },
    vertexShader: VH + `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FHD + `uniform float uFlick; varying vec2 vUv; void main(){
      #include <logdepthbuf_fragment>
      vec2 e = min(vUv, 1.0 - vUv);
      vec2 q = (vUv - vec2(0.5, 0.42)) * vec2(1.75, 1.0);
      float r = max(abs(q.x), abs(q.y));
      float depth = clamp(1.0 - r * 2.0, 0.0, 1.0);
      vec3 c = mix(vec3(0.22, 0.03, 0.03), vec3(0.02, 0.0, 0.005), pow(depth, 0.7));
      float ring = fract(-log(max(r, 0.02)) * 2.2);
      c += vec3(0.9, 0.08, 0.05) * (1.0 - smoothstep(0.0, 0.05, ring)) * (1.0 - depth * 0.8) * 0.8 * uFlick;
      if (min(e.x * 140.0, e.y * 80.0) < 6.0) c = vec3(0.08, 0.05, 0.07);
      if (vUv.y > 0.86 && e.x * 140.0 > 6.0) c = mix(c, vec3(0.12, 0.04, 0.05), 0.85);
      gl_FragColor = vec4(c, 1.0); }`,
  });
  const grp = new THREE.Group();
  const g = new THREE.PlaneGeometry(140, 80); g.translate(0, 40, 0);
  for (const x of xs) { const p = new THREE.Mesh(g, m); p.position.set(x, 0, 5000.8); grp.add(p); }
  grp.userData.mat = m;
  return grp;
}
