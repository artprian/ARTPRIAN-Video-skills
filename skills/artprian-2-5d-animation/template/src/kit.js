// kit.js — helper bersama untuk babak (KIT TERKUNCI — agent babak hanya MEMAKAI, tidak mengedit).
import * as THREE from 'three';
import { FOG, fogUniforms } from './world.js';

const VH = '#include <common>\n#include <logdepthbuf_pars_vertex>\n';
const FH = '#include <logdepthbuf_pars_fragment>\n';

// Material toon datar (2–3 tingkat terang), kabut opsional, emissive opsional.
// color/emissive = warna tampilan (tanpa konversi). light = arah cahaya kunci (world).
export function toonMat({ color = '#cccccc', light = [0.4, 0.8, 0.45], emissive = '#000000', emissiveAmt = 0, fog = true, side = THREE.FrontSide, opacity = 1 } = {}) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uCol: { value: new THREE.Color(color) }, uEm: { value: new THREE.Color(emissive) }, uEmA: { value: emissiveAmt },
      uKey: { value: new THREE.Vector3(...light).normalize() }, uFog: { value: fog ? 1 : 0 }, uOp: { value: opacity } },
    side, transparent: opacity < 1,
    vertexShader: VH + `varying vec3 vW; varying vec3 vN; void main(){
      vec4 w = modelMatrix * vec4(position, 1.0);
      #ifdef USE_INSTANCING
        w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
      #else
        vN = normalize(mat3(modelMatrix) * normal);
      #endif
      vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FH + FOG + `uniform vec3 uCol, uEm, uKey; uniform float uEmA, uFog, uOp; varying vec3 vW; varying vec3 vN; void main(){
      #include <logdepthbuf_fragment>
      float d = dot(normalize(vN), uKey); float l = d > 0.35 ? 1.0 : d > -0.1 ? 0.8 : 0.64;
      vec3 c = uCol * l * uLight + uEm * uEmA;
      if (uFog > 0.5) c = applyFog(c, vW);
      gl_FragColor = vec4(c, uOp); }`,
  });
  return m;
}

// Garis tinta gaya kartun (inverted hull): salinan sisi belakang yang digembungkan sepanjang normal.
// width dalam meter dunia. Untuk kotak, normal per-sisi -> sudut sedikit terbuka (masih terbaca kartun).
export function inkOutline(mesh, width = 0.03, color = '#1b1820') {
  const m = new THREE.ShaderMaterial({
    uniforms: { uW: { value: width }, uC: { value: new THREE.Color(color) } }, side: THREE.BackSide,
    vertexShader: VH + `uniform float uW; void main(){
      vec3 p = position + normalize(normal) * uW;
      #ifdef USE_INSTANCING
        vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
      #else
        vec4 w = modelMatrix * vec4(p, 1.0);
      #endif
      gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FH + `uniform vec3 uC; void main(){
      #include <logdepthbuf_fragment>
      gl_FragColor = vec4(uC, 1.0); }`,
  });
  const o = mesh.isInstancedMesh ? new THREE.InstancedMesh(mesh.geometry, m, mesh.count) : new THREE.Mesh(mesh.geometry, m);
  if (mesh.isInstancedMesh) o.instanceMatrix = mesh.instanceMatrix;
  o.frustumCulled = false;
  mesh.add(o);
  return o;
}

// Sprite tokoh/benda 2D dari tekstur (billboard silinder: putar ke kamera tiap frame dengan faceCam()).
export function heroSprite(tex, h = 1.78, aspect = 0.5) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uMap: { value: tex } }, side: THREE.DoubleSide, alphaToCoverage: true,
    vertexShader: VH + `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: FH + FOG + `uniform sampler2D uMap; varying vec2 vUv; varying vec3 vW; void main(){\n#include <logdepthbuf_fragment>\n vec4 t = texture2D(uMap, vUv); if (t.a < 0.45) discard; gl_FragColor = vec4(applyFog(t.rgb / max(t.a,1e-3) * uLight, vW), 1.0); }`,
  });
  const g = new THREE.PlaneGeometry(h * aspect, h); g.translate(0, h / 2, 0);
  const me = new THREE.Mesh(g, m); me.frustumCulled = false;
  me.setTex = (t) => { m.uniforms.uMap.value = t; };
  me.faceCam = (cam) => { me.rotation.y = Math.atan2(cam.position.x - me.position.x, cam.position.z - me.position.z); };
  return me;
}

// Set uniform di semua material dalam root (mis. 'uLight' untuk meredupkan seluruh dunia saat listrik padam).
export function setUniformAll(root, name, value) {
  root.traverse((o) => { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) if (m && m.uniforms && m.uniforms[name]) m.uniforms[name].value = value; });
}

// Proyeksi titik dunia -> piksel layar (untuk label yang menempel objek)
export function toScreen(v, camera, W, H) {
  const p = v.clone().project(camera);
  return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H, behind: p.z > 1 };
}

// Animasi label "pop": skala 0.6 -> 1.08 -> 1 dalam ±0.25 dtk sejak t0; opacity ikut. Hilang di t1 (fade 0.15).
export function pop(t, t0, t1 = 1e9) {
  if (t < t0) return { op: 0, scale: 0.6 };
  const k = Math.min(1, (t - t0) / 0.25);
  const back = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
  const s = 0.6 + 0.4 * back;
  const op = Math.min(1, (t - t0) / 0.08) * (1 - THREE.MathUtils.smoothstep(t, t1 - 0.15, t1));
  return { op, scale: s };
}

export const ease = {
  io: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  out: (x) => 1 - Math.pow(1 - x, 3),
  in: (x) => x * x * x,
  clamp01: (x) => Math.min(1, Math.max(0, x)),
};
export const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
