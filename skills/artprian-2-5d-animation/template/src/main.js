// main.js — orkestra frame deterministik (KIT TERKUNCI — agent babak TIDAK mengedit file ini).
// - Babak (acts) dimuat dari ACTS; ?acts=a3 memuat hanya babak itu (isolasi saat agent bekerja paralel).
// - Transisi antar-babak: babak boleh punya blendIn (dtk): selama [t0, t0+blendIn] babak sebelumnya
//   dan babak ini sama-sama dirender lalu dicampur (bobot smoothstep) di buffer akumulasi.
// - Motion blur akumulasi adaptif (N sub-frame s/d 48), shutter per babak (act.shutter(t), default 0.5).
// - Pasca-proses per babak: act.post(t) -> {sat, fade, flash, tint:[r,g,b], tintAmt, vig, contrast}.
// - Caption per kata (putih polos, tanpa stroke/shadow), label DOM dari act.labels().
// ?scale=0.5 preview, &mb=0 tanpa motion blur.
import * as THREE from 'three';
import { buildCrowdAtlas, buildHeroTex } from './atlas.js';

const ACTS = [
  { id: 'a1', mod: './acts/a1_hook.js' },
  { id: 'a2', mod: './acts/a2_skala.js' },
  { id: 'a3', mod: './acts/a3_lantai612.js' },
  { id: 'a4', mod: './acts/a4_panas.js' },
  { id: 'a5', mod: './acts/a5_tangga.js' },
];

const Q = new URLSearchParams(location.search);
const SC = +(Q.get('scale') || 1), FPS = 24, MBN = Q.get('mb') === '0' ? 1 : +(Q.get('mbn') || 6);
const W = Math.round(1080 * SC), H = Math.round(1920 * SC);
const DURATION = 90.74;
window.__FPS = FPS; window.__DURATION = DURATION;

await document.fonts.load('800 100px Cap');
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
{ const gl = renderer.getContext(); const x = gl.getExtension('WEBGL_debug_renderer_info'); window.__GPU = String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); }

const rtScene = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const rtAcc = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quadGeo = new THREE.PlaneGeometry(2, 2);
const accMat = new THREE.ShaderMaterial({
  uniforms: { uTex: { value: null }, uW: { value: 1 } }, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: 'uniform sampler2D uTex; uniform float uW; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(uTex, vUv).rgb * uW, 1.0); }',
});
const postMat = new THREE.ShaderMaterial({
  uniforms: { uTex: { value: rtAcc.texture }, uSeed: { value: 0 }, uSat: { value: 1.12 }, uFade: { value: 0 }, uFlash: { value: 0 }, uRes: { value: new THREE.Vector2(W, H) },
    uTint: { value: new THREE.Vector3(1, 1, 1) }, uTintAmt: { value: 0 }, uVig: { value: 0.2 }, uCon: { value: 1.06 } },
  depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform sampler2D uTex; uniform float uSeed, uSat, uFade, uFlash, uTintAmt, uVig, uCon; uniform vec2 uRes; uniform vec3 uTint; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uSeed) * 43758.5453); }
    void main(){
      vec3 c = texture2D(uTex, vUv).rgb;
      float l = dot(c, vec3(0.299,0.587,0.114)); c = mix(vec3(l), c, uSat);
      c = mix(c, c * uTint, uTintAmt);
      c = (c - 0.5) * uCon + 0.5;
      vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y; float v = smoothstep(0.95, 0.25, length(q)); c *= mix(1.0 - uVig, 1.0, v);
      c += (h(vUv * uRes) - 0.5) * 0.035;
      c = mix(c, vec3(1.0), uFlash); c = mix(c, vec3(0.0), uFade);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }`,
});
const accScene = new THREE.Scene(); accScene.add(new THREE.Mesh(quadGeo, accMat));
const postScene = new THREE.Scene(); postScene.add(new THREE.Mesh(quadGeo, postMat));
const camera = new THREE.PerspectiveCamera(60, W / H, 0.05, 300000);

// ---------- aset bersama ----------
const atlas = await buildCrowdAtlas('normal');
const atlasPanic = await buildCrowdAtlas('panic');
const heroCache = {};
const ctx = {
  atlas, atlasPanic, renderer, W, H, FPS,
  heroTex: async (kind, opt = {}) => { const k = kind + JSON.stringify(opt); return (heroCache[k] ||= await buildHeroTex(kind, opt)); },
};
const only = Q.get('acts') ? Q.get('acts').split(',') : null;
const acts = [];
for (const A of ACTS) {
  if (only && !only.includes(A.id)) continue;
  try {
    const M = await import(A.mod);
    const a = await M.create(ctx); a.id = A.id; acts.push(a);
  } catch (e) {
    console.log(`[babak ${A.id} gagal dimuat] ${e.message}`);
    if (only) throw e;
  }
}
acts.sort((a, b) => a.t0 - b.t0);
for (const a of acts) { a.frame(a.t0, camera); renderer.compile(a.scene, camera); }
window.__ACTS = acts.map((a) => `${a.id}:${a.t0}-${a.t1}`);

// ---------- caption per kata (teks naskah; koreksi salah dengar ASR) ----------
const words = await (await fetch('vo/words.json')).json();
for (const w of words) if (/^labu/i.test(w.w)) w.w = w.w.replace(/labu/i, 'lampu');
for (let i = words.length - 1; i > 0; i--) if (/^,\d/.test(words[i].w) || /^-/.test(words[i].w)) { words[i - 1].w += words[i].w; words[i - 1].e = words[i].e; words.splice(i, 1); }
const capEl = document.getElementById('cap'), labsEl = document.getElementById('labs');
function caption(t, hide) {
  if (hide) { capEl.innerHTML = ''; return; }
  let cur = null;
  for (let i = 0; i < words.length; i++) {
    const w = words[i], nx = words[i + 1];
    const end = nx ? Math.min(nx.s, w.e + 0.45) : w.e + 0.4;
    if (t >= w.s - 0.02 && t < end) { cur = { w, k: Math.min(1, (t - w.s + 0.02) / 0.1) }; break; }
  }
  if (!cur) { capEl.innerHTML = ''; return; }
  const txt = cur.w.w.replace(/[.?!]+$/, '');
  const s = 0.82 + 0.18 * (1 - Math.pow(1 - cur.k, 3)) + Math.sin(cur.k * Math.PI) * 0.06;
  capEl.innerHTML = `<span style="transform:scale(${s.toFixed(3)})">${txt}</span>`;
}
// label: {text, x, y (px), size (fraksi lebar), op, scale}
function labels(list) {
  labsEl.innerHTML = list.map((l) => `<div class="lab" style="left:${l.x}px;top:${l.y}px;font-size:${(l.size * W).toFixed(1)}px;opacity:${l.op ?? 1};transform:translate(-50%,-50%) scale(${l.scale ?? 1})">${l.text}</div>`).join('');
}

function actAt(t) { let cur = acts[0]; for (const a of acts) if (t >= a.t0) cur = a; return cur; }

function accumulate(act, t, weight) {
  const sh = act.shutter ? act.shutter(t) : 0.5;
  let N = MBN;
  if (MBN > 1 && sh > 0) {
    const h = sh * 0.5 / FPS; act.frame(t - h, camera); const d0 = new THREE.Vector3(); camera.getWorldDirection(d0); const p0 = camera.position.clone();
    act.frame(t + h, camera); const d1 = new THREE.Vector3(); camera.getWorldDirection(d1); const p1 = camera.position.clone();
    const pxA = d0.angleTo(d1) / THREE.MathUtils.degToRad(camera.fov) * H;
    const pxT = p0.distanceTo(p1) / Math.max(1.5, Math.abs(camera.position.y - (act.groundY || 0)) * 1.2) / THREE.MathUtils.degToRad(camera.fov) * H;
    N = Math.max(MBN, Math.min(48, Math.ceil((pxA + pxT) / 4)));
  }
  for (let i = 0; i < N; i++) {
    const ts = N === 1 ? t : t + ((i + 0.5) / N - 0.5) * (sh / FPS);
    act.frame(ts, camera);
    renderer.setRenderTarget(rtScene); renderer.clear(); renderer.render(act.scene, camera);
    accMat.uniforms.uTex.value = rtScene.texture; accMat.uniforms.uW.value = weight / N;
    renderer.setRenderTarget(rtAcc); renderer.autoClear = false; renderer.render(accScene, quadCam); renderer.autoClear = true;
  }
}

const P0 = { sat: 1.12, fade: 0, flash: 0, tint: [1, 1, 1], tintAmt: 0, vig: 0.2, contrast: 1.06 };
const lerpPost = (a, b, w) => { const o = {}; for (const k in P0) o[k] = Array.isArray(P0[k]) ? a[k].map((v, i) => v + (b[k][i] - v) * w) : a[k] + (b[k] - a[k]) * w; return o; };

window.frame = (f) => {
  const t = f / FPS;
  const act = actAt(t);
  const idx = acts.indexOf(act), prev = acts[idx - 1];
  const bl = act.blendIn || 0;
  const w = prev && bl > 0 && t < act.t0 + bl ? THREE.MathUtils.smoothstep(t, act.t0, act.t0 + bl) : 1;
  renderer.setRenderTarget(rtAcc); renderer.setClearColor(0x000000, 1); renderer.clear();
  if (w < 1) accumulate(prev, t, 1 - w);
  accumulate(act, t, w);
  let post = { ...P0, ...(act.post ? act.post(t) : {}) };
  if (w < 1) { prev.frame(t, camera); const pp = { ...P0, ...(prev.post ? prev.post(t) : {}) }; post = lerpPost(pp, post, w); }
  act.frame(t, camera); // pose tengah untuk label
  post.fade = Math.max(post.fade, THREE.MathUtils.smoothstep(t, DURATION - 0.25, DURATION - 0.05)); // akhir: ke hitam
  postMat.uniforms.uSeed.value = (f % 97) * 1.37;
  postMat.uniforms.uSat.value = post.sat; postMat.uniforms.uFade.value = post.fade; postMat.uniforms.uFlash.value = post.flash;
  postMat.uniforms.uTint.value.set(...post.tint); postMat.uniforms.uTintAmt.value = post.tintAmt; postMat.uniforms.uVig.value = post.vig; postMat.uniforms.uCon.value = post.contrast;
  renderer.setRenderTarget(null); renderer.render(postScene, quadCam);
  caption(t, act.hideCaption ? act.hideCaption(t) : false);
  labels(act.labels ? act.labels(t, camera, W, H) : []);
};
window.__READY = true;
