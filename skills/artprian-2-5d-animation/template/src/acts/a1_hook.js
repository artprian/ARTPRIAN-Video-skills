// a1_hook.js — Babak 1 bagian awal: 0,00–12,10 dtk, satu tarikan kamera tanpa potong (revisi v3).
// 0,00 rush rendah (±40–75 m) di atas lautan antrean plaza menuju gerbang menyala, dinding gedung menjulang
// 1,00 tarik mundur + naik keras: semua sungai manusia mengalir dari cakrawala ke gedung ("seluruh manusia di bumi")
// 2,40 terjun ke aliran #7, lewat di atas kepala, whip 180°, rem di wajah tokoh (kagum)  ("dimasukkan ke dalam satu gedung?")
// 4,30 whip balik + mendongak, roket naik fasad (angka lantai)   6,9 tembus awan   8,3 atap "830 LANTAI"
// 9,5 crash zoom out ke tampak jauh + penggaris "2,5 KM"
import * as THREE from 'three';
import { buildWorld, B, FOG, fogUniforms } from '../world.js';
import { pathCrowd, plazaCrowd } from '../crowd.js';
import { camPath, shake, applyCam } from '../cam.js';

export const T0 = 0, T1 = 12.10;

function heroMesh(tex) {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uMap: { value: tex } }, side: THREE.DoubleSide, alphaToCoverage: true,
    vertexShader: `#include <common>\n#include <logdepthbuf_pars_vertex>\nvarying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;\n#include <logdepthbuf_vertex>\n}`,
    fragmentShader: `#include <logdepthbuf_pars_fragment>\n${FOG}\nuniform sampler2D uMap; varying vec2 vUv; varying vec3 vW; void main(){\n#include <logdepthbuf_fragment>\n vec4 t = texture2D(uMap, vUv); if (t.a < 0.45) discard; gl_FragColor = vec4(applyFog(t.rgb / max(t.a,1e-3) * uLight, vW), 1.0); }`,
  });
  const g = new THREE.PlaneGeometry(0.89, 1.78); g.translate(0, 0.89, 0);
  const me = new THREE.Mesh(g, m); me.frustumCulled = false;
  return me;
}

export async function create(ctx) {
  const scene = new THREE.Scene();
  const PX = 450; // setengah lebar zona sprite di plaza
  const HIDE = { s: 7, v0: 0, v1: 1650 };
  const W = buildWorld(scene, HIDE, PX);
  const st = W.streams[7];
  const P = st.at(1200), hx = P.x, hz = P.z;
  const heroP = new THREE.Vector3(hx, 0, hz);

  // kerumunan GPU: corong plaza (±215 rb) + aliran #7 (±49 rb)
  const plaza = plazaCrowd(ctx.atlas, -PX, PX, B.half + 432, B.half + 4, 0.55, 11);
  const path = pathCrowd(ctx.atlas, st, 400, 1650, 46, 0.85, 3);
  scene.add(plaza.mesh, path.mesh);

  // tokoh utama berdiri diam di antrean, mendongak kagum
  const hero = heroMesh(await ctx.heroTex('kaget', { pose: 'down', eye: { py: -11 } }));
  hero.position.copy(heroP); scene.add(hero);

  // penggaris 2,5 KM
  const ruler = new THREE.Group();
  const rm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(40, B.h, 40), rm); bar.position.set(0, B.h / 2, 0); ruler.add(bar);
  for (const y of [0, B.h]) { const tk = new THREE.Mesh(new THREE.BoxGeometry(320, 40, 40), rm); tk.position.set(0, y, 0); ruler.add(tk); }
  ruler.position.set(2200, 0, B.half + 300); scene.add(ruler);

  const Z = B.half;
  const cam = camPath([
    // rush rendah di atas antrean plaza menuju gerbang tengah
    { t: 0.00, p: [25, 18, Z + 385], yaw: 0, pitch: -8, fov: 74, roll: -6 },
    { t: 0.50, p: [20, 17, Z + 370], yaw: 0, pitch: -4, fov: 64, roll: -3 },
    { t: 0.98, p: [10, 18, Z + 336], yaw: 0, pitch: 8, fov: 52, roll: 0 },
    // tarik mundur + naik keras: reveal semua sungai manusia
    { t: 1.38, p: [-60, 280, Z + 720], look: [0, 0, Z + 260], fov: 66, roll: 5 },
    { t: 1.95, p: [-480, 1180, Z + 3400], look: [0, 150, Z + 200], fov: 62, roll: 2 },
    { t: 2.42, p: [-700, 1650, Z + 4800], look: [0, 300, Z + 600], fov: 60, roll: 0 },
    // terjun ke aliran #7 -> whip -> rem di wajah tokoh
    { t: 2.88, p: [hx - 30, 240, hz + 650], look: [hx, 0, hz + 60], fov: 62, roll: -4 },
    { t: 3.12, p: [hx - 3, 5, hz - 5], yaw: 0, pitch: -8, fov: 62 },
    { t: 3.27, p: [hx + 0.5, 1.6, hz - 3.4], yaw: 120, pitch: -2, fov: 50 },
    { t: 3.44, p: [hx, 1.46, hz - 1.95], yaw: 180, pitch: -10, fov: 46 },
    { t: 4.08, p: [hx, 1.44, hz - 1.70], yaw: 180, pitch: -10, fov: 43 },
    // whip balik + mendongak, roket naik fasad
    { t: 4.30, p: [hx - 0.3, 1.5, hz - 1.7], yaw: 250, pitch: 12, fov: 52 },
    { t: 4.58, p: [hx - 2, 6, hz - 12], yaw: 360, pitch: 46, fov: 62, roll: -6 },
    { t: 5.15, p: [hx - 60, 200, Z + 420], yaw: 358, pitch: 52, fov: 66, roll: -10 },
    { t: 5.90, p: [-250, 900, Z + 110], yaw: 357, pitch: 62, fov: 72, roll: -4 },
    { t: 6.55, p: [-285, 1660, Z + 90], yaw: 358, pitch: 48, fov: 68, roll: 3 },
    { t: 6.90, p: [-300, 1990, Z + 150], yaw: 358, pitch: 22, fov: 64 },
    { t: 7.60, p: [-300, 2300, Z + 200], yaw: 358, pitch: 4, fov: 60 },
    // atap: sudah tinggi saat "lantai" (8,50) supaya tulisan atap di setengah atas frame
    { t: 8.30, p: [-300, 3250, Z + 330], look: [-300, 2500, 4720], fov: 58 },
    { t: 9.46, p: [-300, 3750, Z + 250], look: [-300, 2500, 4720], fov: 58 },
    // crash zoom out
    { t: 10.20, p: [-2400, 3300, 9000], look: [-300, 1400, 4000], fov: 58 },
    { t: 11.00, p: [-3200, 1100, 15500], look: [0, 1100, 5000], fov: 58 },
    { t: 12.10, p: [-3400, 700, 17500], look: [200, 1200, 5000], fov: 58 },
  ]);
  const shakeAmp = (t) => {
    let a = 0;
    a += 0.03 * Math.max(0, 1 - Math.abs(t - 0.7) / 0.7);
    a += 0.05 * Math.exp(-Math.max(0, t - 3.44) * 9) * (t > 3.42 ? 1 : 0);
    a += 0.6 * Math.max(0, 1 - Math.abs(t - 7.25) / 0.45);
    return a;
  };

  // awan transparan saat kamera di dalamnya (tidak putih total, caption tetap terbaca)
  const clouds = W.clouds.children;
  const fadeClouds = (cp) => { for (const c of clouds) { const d = c.position.distanceTo(cp) / Math.max(c.scale.x, 1); let o = THREE.MathUtils.smoothstep(d, 0.25, 0.9); if (c.position.y < 2300 && c.position.y > 1800) o *= 1 - THREE.MathUtils.smoothstep(cp.y, 2600, 3100); c.material.opacity = o; } };

  return {
    t0: T0, t1: T1, scene,
    // shutter lebih pendek di pembuka supaya orang di lautan antrean tetap terbaca
    shutter: (t) => 0.5 - 0.38 * (1 - THREE.MathUtils.smoothstep(t, 0.75, 1.05)),
    frame(t, camera) {
      const c = cam(t);
      applyCam(camera, c, shake(t, shakeAmp(t)));
      W.update(t);
      const low = camera.position.y < 4;
      plaza.update(t, heroP, low); path.update(t, heroP, low);
      fadeClouds(camera.position);
      hero.rotation.y = Math.atan2(camera.position.x - hero.position.x, camera.position.z - hero.position.z);
      rm.opacity = THREE.MathUtils.smoothstep(t, 10.3, 10.8);
    },
    labels(t, camera, W2, H2) {
      const out = [];
      const r = THREE.MathUtils.smoothstep(t, 10.3, 10.8);
      if (r > 0) {
        const p = new THREE.Vector3(2200, B.h, B.half + 300).project(camera);
        out.push({ text: '2,5 KM', x: (p.x * 0.5 + 0.5) * W2, y: (-p.y * 0.5 + 0.5) * H2 - H2 * 0.045, size: 0.075, op: r });
      }
      return out;
    },
  };
}
