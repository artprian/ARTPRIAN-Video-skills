// lib_a4_world.js — perangkat eksterior khusus babak a4 (panas -> pendingin -> padam).
// Varian gedung (salinan shader world.js) + mode thermal, kipas AC per lantai, padam berantai per lantai,
// langit varian (senja / thermal / dingin / malam), lantai berkilau (lautan bola lampu), plafon, bola lampu,
// menara pendingin reaktor + uap kartun, kipas AC instanced berputar, kabut panas.
import * as THREE from 'three';
import { B, SUN, FOG, fogUniforms } from '../world.js';
import { inkOutline, toonMat } from '../kit.js';

const VH = '#include <common>\n#include <logdepthbuf_pars_vertex>\n';
const FH = '#include <logdepthbuf_pars_fragment>\n';

// ---------- gedung varian ----------
export function makeBuilding() {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      ...fogUniforms(), uFH: { value: B.floorH }, uCut: { value: 1e9 }, uT: { value: 0 },
      uHeat: { value: 0 }, uHeatY: { value: 1e9 }, uWob: { value: 0 },
      uFans: { value: 0 }, uLed: { value: 0 }, uCool: { value: 0 }, uCoolX: { value: -1e9 }, uEdge: { value: 0 },
      uNight: { value: 0 }, uOffY: { value: 1e9 }, uFlick: { value: 1 }, uEmerg: { value: 0 },
    },
    vertexShader: VH + `varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FH + FOG + `uniform float uFH, uCut, uT, uHeat, uHeatY, uWob, uFans, uLed, uCool, uCoolX, uEdge, uNight, uOffY, uFlick, uEmerg;
    varying vec3 vW; varying vec3 vN;
    vec3 iron(float h){
      h = clamp(h, 0.0, 1.0);
      vec3 c0 = vec3(0.16,0.03,0.20), c1 = vec3(0.55,0.04,0.22), c2 = vec3(0.90,0.16,0.08), c3 = vec3(1.0,0.42,0.06), c4 = vec3(1.0,0.70,0.16), c5 = vec3(1.0,0.92,0.60);
      if (h < 0.2) return mix(c0, c1, h / 0.2); if (h < 0.4) return mix(c1, c2, (h - 0.2) / 0.2);
      if (h < 0.6) return mix(c2, c3, (h - 0.4) / 0.2); if (h < 0.8) return mix(c3, c4, (h - 0.6) / 0.2); return mix(c4, c5, (h - 0.8) / 0.2);
    }
    void main(){
      #include <logdepthbuf_fragment>
      if (vW.y > uCut) discard;
      vec3 n = normalize(vN);
      float ndl = dot(n, uSun);
      float lit = ndl > 0.25 ? 1.0 : ndl > -0.05 ? 0.78 : 0.6;
      float dist = length(vW - cameraPosition);
      float hk = uHeat * (1.0 - smoothstep(uHeatY - 90.0, uHeatY, vW.y));
      float cool = uCool * (1.0 - smoothstep(uCoolX - 140.0, uCoolX, vW.x));
      hk *= 1.0 - cool;
      if (n.y > 0.5) {
        vec2 p = vW.xz; vec2 q = abs(fract(p / 250.0) - 0.5); float fw = max(fwidth(p.x), fwidth(p.y)) / 250.0;
        vec3 c = vec3(0.74,0.64,0.58) * mix(0.9, 1.0, h21(floor(p / 250.0)));
        c = mix(c * 0.8, c, smoothstep(0.0, fw * 1.5 + 0.004, 0.5 - max(q.x, q.y)));
        float hv = 0.58 + 0.08 * sin(p.x * 0.002 + uT * 1.7) + 0.06 * sin(p.y * 0.003 - uT * 2.1) + 0.08 * h21(floor(p / 250.0));
        c = mix(c, iron(hv), hk);
        c = mix(c, c * vec3(0.62,0.80,1.12), cool * 0.6);
        c *= mix(1.0, 0.16, uNight);
        gl_FragColor = vec4(applyFog(c * 1.02, vW), 1.0); return;
      }
      float u = abs(n.x) > 0.5 ? vW.z * sign(n.x) : -vW.x * sign(n.z);
      float y = vW.y;
      // udara panas bergelombang (amplitudo sebanding jarak -> tampak di layar)
      float wob = uWob * dist * 0.0026 * hk;
      u += sin(y * 0.05 + uT * 7.0 + u * 0.003) * wob;
      y += sin(u * 0.035 - uT * 6.0) * wob * 0.5;
      float fi = floor(y / uFH);
      vec2 cell = vec2(u / 4.0, y / uFH);
      vec2 fc = fract(cell);
      vec2 fw = vec2(fwidth(cell.x), fwidth(cell.y));
      float wx = smoothstep(0.12 - fw.x, 0.12 + fw.x, fc.x) * (1.0 - smoothstep(0.88 - fw.x, 0.88 + fw.x, fc.x));
      float wy = smoothstep(0.22 - fw.y, 0.22 + fw.y, fc.y) * (1.0 - smoothstep(0.86 - fw.y, 0.86 + fw.y, fc.y));
      float win = wx * wy;
      float far = smoothstep(0.25, 0.6, max(fw.x, fw.y));
      win = mix(win, mix(0.62, 0.82, uNight), far);
      vec3 wall = mix(vec3(0.86,0.38,0.30), vec3(1.0,0.70,0.48), smoothstep(0.0, 2500.0, y));
      vec3 glass = mix(vec3(0.06,0.16,0.26), vec3(0.22,0.26,0.48), smoothstep(0.0, 2500.0, y));
      float lightOn = step(0.93, h21(floor(cell))) * (1.0 - far);
      vec2 bc = floor(cell / vec2(8.0, 6.0)); float bfw = max(fwidth(cell.x / 8.0), fwidth(cell.y / 6.0));
      float blk = step(0.9, h21(bc + 3.1)) * far * (1.0 - smoothstep(0.6, 1.4, bfw));
      // malam + padam berantai: batas gelap/terang TEGAS (pita turun dari atap)
      float off = smoothstep(uOffY - 2.5, uOffY + 2.5, y);
      float on = (1.0 - off) * uFlick;
      // jauh: pita cahaya per 10 lantai (kolom 170 m) supaya tetap terbaca di layar HP
      float bandI = floor(fi / 10.0), colI = floor(u / 170.0);
      float bandOn = step(0.26, h21(vec2(bandI, colI) + 7.7));
      bandOn *= 0.55 + 0.45 * h21(vec2(bandI + 31.0, colI + 3.0));
      float nOn = mix(step(0.46, h21(floor(cell) + 1.3)), bandOn, far) * on;
      // garis terang tepat di muka gelombang padam
      nOn = min(1.0, nOn + 0.55 * exp(-pow((y - uOffY) / 24.0, 2.0)) * (1.0 - off) * step(uOffY, 2560.0));
      vec3 warm = vec3(1.0,0.80,0.46);
      glass = mix(glass, warm, (lightOn * 0.9 + blk * 0.35 + far * 0.03) * (1.0 - uNight));
      vec3 nglass = mix(vec3(0.02,0.03,0.06), mix(vec3(1.0,0.84,0.46) * 1.15, vec3(1.0,0.80,0.40) * 1.65, far), nOn);
      glass = mix(glass, nglass, uNight);
      vec3 c = mix(mix(wall * lit, vec3(0.05,0.06,0.12), uNight), glass, win);
      float pu = abs(fract(u / 500.0 + 0.5) - 0.5) * 500.0; float fpu = fwidth(u) * 1.5;
      c = mix(c, wall * lit * 1.06 * mix(1.0, 0.22, uNight), 1.0 - smoothstep(9.0, 9.0 + fpu, pu));
      float band = mod(fi, 100.0); float isB = step(98.0, band);
      c = mix(c, vec3(0.42,0.22,0.27) * lit * mix(1.0, 0.25, uNight), isB);
      c *= 1.0 - (1.0 - smoothstep(0.0, fw.y * 1.5 + 0.01, fc.y)) * 0.25 * (1.0 - far);
      float hv = 0.50 + 0.20 * win + 0.08 * sin(y * 0.012 + u * 0.004 + uT * 2.0) + 0.08 * h21(floor(cell / vec2(8.0, 6.0))) + 0.06 * sin(u * 0.0011 - uT * 1.3);
      hv += 0.18 * (1.0 - smoothstep(0.0, 1.0, abs(y - 1250.0) / 1250.0)) - 0.05;
      c = mix(c, iron(hv), hk);
      c = mix(c, c * vec3(0.26,0.42,0.72) + vec3(0.02,0.06,0.14), cool * 0.85 * (1.0 - uNight));
      // unit AC per lantai (tiap 8 m), kipas bundar + LED biru (digambar di atas panas/dingin)
      if (uFans > 0.0) {
        float ux = u / 8.0; float cu = fract(ux) - 0.5; float fy = fract(y / uFH);
        float fwu = fwidth(ux), fwy = fwidth(y / uFH);
        float ufar = smoothstep(0.35, 0.75, max(fwu * 8.0 / 2.6, fwy));
        float unitX = 1.0 - smoothstep(0.16 - fwu, 0.16 + fwu, abs(cu));
        float unitY = smoothstep(0.10 - fwy, 0.10 + fwy, fy) * (1.0 - smoothstep(0.84 - fwy, 0.84 + fwy, fy));
        float unitN = unitX * unitY;
        vec2 q = vec2(cu * 8.0, (fy - 0.47) * uFH);
        float r = length(q); float fr2 = fwidth(r) * 1.5;
        float disc = 1.0 - smoothstep(0.9, 0.9 + fr2, r);
        float core = 1.0 - smoothstep(0.25, 0.32, r);
        float coolm = 1.0 - smoothstep(uCoolX - 140.0, uCoolX, vW.x);
        float ledOn = uLed * on * coolm;
        vec3 house = mix(vec3(0.80,0.84,0.88), vec3(0.30,0.38,0.50), uCool) * lit * mix(1.0, 0.12, uNight);
        vec3 uc = mix(house, vec3(0.10,0.14,0.20), disc);
        float ring = (1.0 - smoothstep(0.06, 0.06 + fr2, abs(r - 0.8))) * disc;
        float mid = smoothstep(0.1, 0.35, max(fwu * 8.0 / 2.6, fwy));
        uc = mix(uc, vec3(0.45,0.92,1.0), clamp(ledOn * (ring + core) * (1.0 - mid * 0.7), 0.0, 1.0));
        c = mix(c, uc, unitN * (1.0 - ufar) * uFans);
        c = mix(c, house, 0.2 * ufar * uFans);
        c = mix(c, vec3(0.45,0.92,1.0), 0.22 * ufar * uFans * ledOn);
      }
      c += vec3(0.35,0.85,1.0) * exp(-pow((vW.x - uCoolX) / 70.0, 2.0)) * uEdge;
      // lampu darurat merah (lantai padam)
      float emFar = step(0.90, h21(floor(cell / vec2(5.0, 8.0)) + 2.3)) * 0.55;
      float em = mix(step(0.965, h21(floor(cell) + 5.1)) * wx * wy, emFar, far) * off * uEmerg;
      c = mix(c, vec3(1.0,0.10,0.07), clamp(em, 0.0, 1.0));
      gl_FragColor = vec4(applyFog(c, vW), 1.0);
    }`,
  });
  const g = new THREE.BoxGeometry(B.half * 2, B.h, B.half * 2); g.translate(0, B.h / 2, 0);
  const me = new THREE.Mesh(g, m); me.frustumCulled = false;
  return me;
}

// ---------- langit varian ----------
export function makeSky() {
  const m = new THREE.ShaderMaterial({
    uniforms: { uSun: { value: SUN }, uTh: { value: 0 }, uCoolS: { value: 0 }, uNight: { value: 0 } }, side: THREE.BackSide, depthWrite: false,
    vertexShader: VH + `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FH + `uniform vec3 uSun; uniform float uTh, uCoolS, uNight; varying vec3 vD;
    float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    void main(){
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
      // thermal: merah marun -> ungu gelap
      vec3 th = mix(vec3(0.62,0.12,0.10), vec3(0.20,0.03,0.16), smoothstep(-0.02, 0.35, y));
      th = mix(th, vec3(0.07,0.01,0.10), smoothstep(0.3, 0.8, y));
      c = mix(c, th, uTh);
      // dingin: senja biru
      vec3 cs = mix(vec3(0.62,0.80,0.95), vec3(0.32,0.46,0.78), smoothstep(0.0, 0.2, y));
      cs = mix(cs, vec3(0.10,0.17,0.40), smoothstep(0.18, 0.7, y));
      c = mix(c, cs, uCoolS);
      // malam
      vec3 nc = mix(vec3(0.13,0.13,0.26), vec3(0.03,0.04,0.10), smoothstep(-0.02, 0.4, y));
      vec2 sp = vD.xz / max(0.2, vD.y + 0.3) * 260.0; float st = step(0.996, hh(floor(sp))) * smoothstep(0.05, 0.3, y);
      nc += vec3(0.9,0.9,1.0) * st * 0.7;
      c = mix(c, nc, uNight);
      gl_FragColor = vec4(c, 1.0); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(140000, 48, 24), m); s.frustumCulled = false; s.renderOrder = -10;
  return s;
}

// ---------- lantai berkilau: lautan orang + bola lampu (dari jauh) ----------
export function makeGlitterFloor() {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uT: { value: 0 }, uHero: { value: new THREE.Vector2() }, uR: { value: 60 }, uGlow: { value: 1 } },
    vertexShader: VH + `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FH + FOG + `uniform float uT, uR, uGlow; uniform vec2 uHero; varying vec3 vW;
    void main(){
      #include <logdepthbuf_fragment>
      vec2 p = vW.xz;
      vec3 base = vec3(0.30,0.10,0.08);
      float fr = max(fwidth(p.x), fwidth(p.y));
      // ruangan 36 m: sekat teal (dekat), lorong gelap (jauh), terang tiap ruang & distrik beda
      vec2 rq = abs(fract(p / 36.0) - 0.5) * 36.0;
      vec2 rc = floor(p / 36.0);
      float wall = (1.0 - smoothstep(0.3, 0.3 + fr * 1.5, min(rq.x, rq.y))) * (1.0 - smoothstep(0.5, 3.0, fr));
      float corr = (1.0 - smoothstep(2.2, 2.2 + fr * 1.5, min(rq.x, rq.y))) * smoothstep(1.0, 4.0, fr);
      base = mix(base, vec3(0.10,0.40,0.42), wall);
      float rv = (0.45 + 0.55 * h21(rc + 1.7)) * (0.65 + 0.6 * h21(floor(p / 470.0) + 4.2));
      vec2 g = p / 1.3; vec2 cell = floor(g); vec2 f = fract(g) - 0.5;
      vec2 jj = vec2(h21(cell), h21(cell + 3.7)) - 0.5;
      float d = length(f - jj * 0.4);
      float fw = max(fwidth(g.x), fwidth(g.y));
      float far = smoothstep(0.25, 0.8, fw);
      float present = step(0.12, h21(cell + 9.1));
      float tw = 0.75 + 0.25 * sin(uT * 6.0 + h21(cell) * 40.0);
      float core = (1.0 - smoothstep(0.05, 0.09, length(f - jj * 0.4 + vec2(0.12, -0.12)))) * present;
      float halo = exp(-d * d * 24.0) * present;
      vec3 bulb = vec3(1.0,0.90,0.55);
      float rr = h21(cell + 5.3);
      vec3 shirt = rr < 0.12 ? vec3(0.91,0.28,0.23) : rr < 0.24 ? vec3(0.95,0.69,0.20) : rr < 0.36 ? vec3(0.18,0.64,0.48) : rr < 0.48 ? vec3(0.24,0.50,0.85) : rr < 0.6 ? vec3(0.54,0.36,0.84) : rr < 0.72 ? vec3(0.94,0.48,0.66) : rr < 0.84 ? vec3(0.13,0.66,0.72) : vec3(0.96,0.89,0.76);
      float body = (1.0 - smoothstep(0.20, 0.27, length((f - jj * 0.4) * vec2(1.0, 0.8)))) * present;
      float head = (1.0 - smoothstep(0.10, 0.14, length(f - jj * 0.4 - vec2(0.0, 0.04)))) * present;
      vec3 cn = mix(base * 0.85, shirt * 0.85, body);
      cn = mix(cn, vec3(0.97,0.94,0.88), head * 0.9);
      cn += vec3(1.0,0.50,0.15) * (halo * 0.9 * tw + 0.35) * rv * uGlow;
      cn = mix(cn, bulb, core * uGlow);
      vec2 bc = floor(g / 5.0); float bfw = max(fwidth(g.x / 5.0), fwidth(g.y / 5.0));
      float sp = step(0.86, h21(bc + floor(uT * 4.0 + h21(bc) * 3.0) * 0.37)) * (1.0 - smoothstep(0.6, 1.6, bfw));
      float spR = step(0.86, h21(rc + floor(uT * 6.0 + h21(rc) * 4.0) * 0.21)) * (1.0 - smoothstep(4.0, 14.0, fr));
      vec3 cf = base + vec3(1.0,0.56,0.18) * 1.0 * rv * uGlow + vec3(1.0,0.88,0.55) * (sp * 0.55 + spR * 0.6) * uGlow;
      cf *= 1.0 - 0.7 * corr;
      vec3 c = mix(cn, cf, far);
      float nz = 1.0 - smoothstep(uR - 8.0, uR, length(p - uHero));
      c = mix(c, base * 0.95 + vec3(0.30,0.12,0.03) * uGlow, nz);
      gl_FragColor = vec4(applyFog(c, vW), 1.0); }`,
  });
  m.uniforms.uFogDen.value = 1 / 140000;
  const g = new THREE.PlaneGeometry(B.half * 2, B.half * 2); g.rotateX(-Math.PI / 2);
  const me = new THREE.Mesh(g, m); me.frustumCulled = false;
  return me;
}

// ---------- plafon lantai (panel mustard + strip lampu), lubang membesar di sekitar titik ----------
export function makeCeiling() {
  const m = new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uC: { value: new THREE.Vector2() }, uHole: { value: 0 } },
    vertexShader: VH + `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FH + FOG + `uniform vec2 uC; uniform float uHole; varying vec3 vW;
    void main(){
      #include <logdepthbuf_fragment>
      vec2 p = vW.xz;
      vec2 tc = floor(p / 1.5) * 1.5 + 0.75;
      if (length(tc - uC) < uHole) discard;
      vec2 q = abs(fract(p / 1.5) - 0.5); float fr = max(fwidth(p.x), fwidth(p.y)) / 1.5;
      vec3 c = vec3(0.86,0.66,0.24);
      c = mix(c * 0.72, c, smoothstep(0.0, fr * 1.5 + 0.01, 0.5 - max(q.x, q.y)));
      // strip lampu tiap 6 m
      float sx = abs(fract(p.x / 6.0) - 0.5) * 6.0;
      float strip = 1.0 - smoothstep(0.18, 0.18 + fr * 2.0, sx);
      c = mix(c, vec3(1.0,0.95,0.75), strip * (1.0 - smoothstep(0.3, 1.0, fr)));
      gl_FragColor = vec4(applyFog(c, vW), 1.0); }`,
  });
  const g = new THREE.PlaneGeometry(B.half * 2, B.half * 2); g.rotateX(Math.PI / 2);
  const me = new THREE.Mesh(g, m); me.frustumCulled = false;
  return me;
}

// ---------- bola lampu kartun (billboard instanced) + halo aditif ----------
function bulbTex() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 192;
  const g = cv.getContext('2d');
  g.lineJoin = 'round'; g.strokeStyle = '#1b1820'; g.lineWidth = 9;
  // dasar ulir
  g.fillStyle = '#9aa0ab';
  g.beginPath(); g.roundRect(44, 112, 40, 40, 6); g.fill(); g.stroke();
  g.lineWidth = 5; for (const y of [124, 136]) { g.beginPath(); g.moveTo(44, y); g.lineTo(84, y); g.stroke(); }
  g.fillStyle = '#1b1820'; g.beginPath(); g.roundRect(54, 150, 20, 10, 4); g.fill();
  // kaca
  g.lineWidth = 9;
  g.beginPath(); g.arc(64, 62, 46, Math.PI * 0.80, Math.PI * 2.20); g.lineTo(84, 112); g.lineTo(44, 112); g.closePath();
  const grd = g.createRadialGradient(64, 66, 4, 64, 62, 50); grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.45, '#fff6c4'); grd.addColorStop(1, '#ffd45a');
  g.fillStyle = grd; g.fill(); g.stroke();
  // filamen
  g.lineWidth = 5; g.strokeStyle = '#ff8a1e'; g.beginPath(); g.moveTo(52, 104); g.lineTo(56, 70); g.quadraticCurveTo(64, 58, 72, 70); g.lineTo(76, 104); g.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

// list: [{x,y,z}] posisi pusat bola lampu. size = tinggi sprite (m)
export function makeBulbs(list, size = 0.34) {
  const n = list.length;
  const base = new THREE.PlaneGeometry(1, 1);
  const mk = (frag, blend, sc) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv'));
    const P = new Float32Array(n * 4);
    list.forEach((q, i) => P.set([q.x, q.y, q.z, (i * 0.618034 % 1) * 6.28], i * 4));
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(P, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({
      uniforms: { ...fogUniforms(), uMap: { value: null }, uT: { value: 0 }, uS: { value: size * sc }, uOn: { value: 1 } },
      vertexShader: VH + `attribute vec4 aP; uniform float uS, uT; varying vec2 vUv; varying vec3 vW; varying float vTw;
        void main(){ vUv = uv; vW = aP.xyz; vTw = 0.8 + 0.2 * sin(uT * 7.0 + aP.w * 5.0);
          vec4 mv = viewMatrix * vec4(aP.xyz, 1.0); mv.xy += position.xy * vec2(uS * ${sc === 1 ? '0.6667' : '1.0'}, uS);
          gl_Position = projectionMatrix * mv;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: FH + FOG + frag,
      transparent: blend, depthWrite: !blend, blending: blend ? THREE.AdditiveBlending : THREE.NormalBlending,
      alphaToCoverage: !blend,
    });
    const me = new THREE.Mesh(g, m); me.frustumCulled = false;
    return me;
  };
  const sprite = mk(`uniform sampler2D uMap; uniform float uOn; varying vec2 vUv; varying vec3 vW; varying float vTw; void main(){
      #include <logdepthbuf_fragment>
      vec4 t = texture2D(uMap, vUv); if (t.a < 0.45) discard; vec3 c = t.rgb / max(t.a, 1e-3);
      gl_FragColor = vec4(applyFog(c, vW), 1.0); }`, false, 1);
  sprite.material.uniforms.uMap.value = bulbTex();
  const halo = mk(`uniform float uOn; varying vec2 vUv; varying vec3 vW; varying float vTw; void main(){
      #include <logdepthbuf_fragment>
      vec2 q = vUv - 0.5; float r2 = dot(q, q) * 4.0;
      float a = exp(-r2 * 5.0) * 0.55 * vTw * uOn;
      gl_FragColor = vec4(vec3(1.0,0.62,0.22) * a, 1.0); }`, true, 3.2);
  halo.renderOrder = 4;
  const grp = new THREE.Group(); grp.add(sprite, halo);
  grp.update = (t, on = 1) => { for (const me of [sprite, halo]) { me.material.uniforms.uT.value = t; me.material.uniforms.uOn.value = on; } };
  return grp;
}

// bola lampu 3D tokoh utama (toon + garis tinta + halo)
export function heroBulb() {
  const grp = new THREE.Group();
  const glassM = toonMat({ color: '#fff3b8', emissive: '#ffe48a', emissiveAmt: 0.55, fog: false });
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 20), glassM); glass.position.y = 0.17; glass.scale.set(1, 1.08, 1);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.08, 24), glassM); neck.position.y = 0.075;
  const baseM = toonMat({ color: '#9aa0ab', fog: false });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.07, 24), baseM); base.position.y = 0.0;
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.03, 16), toonMat({ color: '#2a2630', fog: false })); tip.position.y = -0.045;
  for (const me of [glass, neck, base, tip]) { inkOutline(me, 0.008); grp.add(me); }
  // filamen
  const fil = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 8, 24, Math.PI), new THREE.MeshBasicMaterial({ color: 0xff8a1e }));
  fil.position.y = 0.16; grp.add(fil);
  // halo
  const hm = new THREE.ShaderMaterial({
    uniforms: { uA: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: VH + `varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(0.0,0.0,0.0,1.0); mv.xy += position.xy; gl_Position = projectionMatrix * mv;
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FH + `uniform float uA; varying vec2 vUv; void main(){
      #include <logdepthbuf_fragment>
      vec2 q = vUv - 0.5; float r2 = dot(q, q) * 4.0; float a = (exp(-r2 * 4.0) * 0.5 + exp(-r2 * 30.0) * 0.4) * uA;
      gl_FragColor = vec4(vec3(1.0,0.70,0.30) * a, 1.0); }`,
  });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), hm); halo.position.y = 0.17; halo.frustumCulled = false; halo.renderOrder = 6;
  grp.add(halo);
  grp.halo = hm;
  return grp;
}

// ---------- menara pendingin (hiperboloid toon) ----------
export function makeTowers(spots) {
  const prof = [];
  const H = 1, N = 24;
  for (let i = 0; i <= N; i++) {
    const y = i / N; const yy = (y - 0.68) / 0.42;
    const r = 0.30 * Math.sqrt(1 + yy * yy * 1.25) * (1 + 0.02 * (1 - y));
    prof.push(new THREE.Vector2(r, y * H));
  }
  const geo = new THREE.LatheGeometry(prof, 40);
  const mat = toonMat({ color: '#e8ddd2', light: [-0.5, 0.5, 0.7], side: THREE.DoubleSide });
  const im = new THREE.InstancedMesh(geo, mat, spots.length);
  im.frustumCulled = false;
  const ol = inkOutline(im, 0.006);
  // pita gelap di bibir atas (cincin)
  const ringG = new THREE.TorusGeometry(0.39, 0.012, 6, 40); ringG.rotateX(Math.PI / 2); ringG.translate(0, 1.0, 0);
  const ring = new THREE.InstancedMesh(ringG, toonMat({ color: '#6b5a58' }), spots.length); ring.frustumCulled = false;
  // cahaya oranye di mulut menara ("menyala")
  const glowG = new THREE.CircleGeometry(0.385, 32); glowG.rotateX(-Math.PI / 2); glowG.translate(0, 0.97, 0);
  const glowM = new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const glow = new THREE.InstancedMesh(glowG, glowM, spots.length); glow.frustumCulled = false;
  const grp = new THREE.Group(); grp.add(im, ring, glow);
  const o = new THREE.Object3D();
  grp.set = (scaleOf) => {
    for (let i = 0; i < spots.length; i++) {
      const s = spots[i], k = scaleOf(i);
      o.position.set(s.x, 0, s.z); o.rotation.set(0, s.r, 0);
      o.scale.set(s.w * Math.max(k, 1e-3) ** 0.35, s.h * Math.max(k, 1e-4), s.w * Math.max(k, 1e-3) ** 0.35);
      o.updateMatrix(); im.setMatrixAt(i, o.matrix); ring.setMatrixAt(i, o.matrix); glow.setMatrixAt(i, o.matrix);
    }
    im.instanceMatrix.needsUpdate = true; ring.instanceMatrix.needsUpdate = true; glow.instanceMatrix.needsUpdate = true;
  };
  grp.glow = glowM; grp.mat = mat; grp.outline = ol;
  return grp;
}

// ---------- uap kartun (puff instanced, naik + membesar) ----------
function puffTex() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const g = cv.getContext('2d');
  const blobs = [[128, 140, 70], [80, 150, 50], [176, 150, 52], [104, 100, 50], [156, 102, 48], [128, 176, 52]];
  const path = () => { g.beginPath(); for (const [x, y, r] of blobs) { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); } };
  g.lineWidth = 14; g.strokeStyle = '#1b1820'; path(); g.stroke();
  const grd = g.createLinearGradient(0, 60, 0, 230); grd.addColorStop(0, '#ffffff'); grd.addColorStop(1, '#d9d4dc');
  g.fillStyle = grd; path(); g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  return t;
}

// emitters: [{x,y,z, s (ukuran awal), rise (tinggi naik), t0 (waktu mulai)}], per emitter k puff
export function makeSteam(emitters, k = 5, rate = 0.35) {
  const n = emitters.length * k;
  const base = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.setAttribute('position', base.getAttribute('position')); g.setAttribute('uv', base.getAttribute('uv'));
  const A = new Float32Array(n * 4), Bv = new Float32Array(n * 4);
  let i = 0;
  for (const e of emitters) for (let j = 0; j < k; j++, i++) { A.set([e.x, e.y, e.z, e.s], i * 4); Bv.set([e.rise, e.t0, j / k + (e.ph || 0), e.drift ?? 0.3], i * 4); }
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(Bv, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uMap: { value: puffTex() }, uT: { value: 0 }, uRate: { value: rate }, uTint: { value: new THREE.Color(1, 1, 1) }, uBoost: { value: 1 } },
    vertexShader: VH + `attribute vec4 aA; attribute vec4 aB; uniform float uT, uRate, uBoost; varying vec2 vUv; varying vec3 vW;
      void main(){
        vUv = uv;
        float age = uT - aB.y;
        if (age < 0.0) { gl_Position = vec4(2.0,2.0,2.0,1.0); return; }
        float ph = fract(aB.z + age * uRate);
        float grow = smoothstep(0.0, 0.4, age);
        float s = aA.w * (0.55 + ph * 1.6) * grow * uBoost * (1.0 - smoothstep(0.82, 1.0, ph));
        vec3 P = aA.xyz + vec3(sin(aB.z * 17.0) * aB.w * aA.w * ph, aB.x * ph, cos(aB.z * 11.0) * aB.w * aA.w * ph);
        vW = P;
        vec4 mv = viewMatrix * vec4(P, 1.0);
        float a = aB.z * 7.0 + age * 0.4; mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a));
        mv.xy += R * position.xy * s;
        gl_Position = projectionMatrix * mv;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: FH + FOG + `uniform sampler2D uMap; uniform vec3 uTint; varying vec2 vUv; varying vec3 vW; void main(){
      #include <logdepthbuf_fragment>
      vec4 t = texture2D(uMap, vUv); if (t.a < 0.5) discard; vec3 c = t.rgb / max(t.a, 1e-3);
      gl_FragColor = vec4(applyFog(c * uTint * uLight, vW), 1.0); }`,
    alphaToCoverage: true,
  });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false;
  me.update = (t) => { m.uniforms.uT.value = t; };
  return me;
}

// ---------- kipas AC instanced (rumah + bilah berputar di shader) ----------
// spots: [{x,y,z}] pusat kipas di permukaan fasad depan (menghadap +z)
export function makeFans(spots) {
  const n = spots.length;
  const grp = new THREE.Group();
  const o = new THREE.Object3D();
  const place = (im, dz = 0) => { for (let i = 0; i < n; i++) { o.position.set(spots[i].x, spots[i].y, spots[i].z + dz); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; };
  // rumah unit
  const hg = new THREE.BoxGeometry(2.56, 2.25, 0.9); hg.translate(0, 0, 0.45);
  const house = new THREE.InstancedMesh(hg, toonMat({ color: '#b3bcc7', light: [0.3, 0.6, 0.8] }), n); place(house); inkOutline(house, 0.05);
  // lubang kipas (silinder gelap)
  const sg = new THREE.CylinderGeometry(0.98, 0.98, 0.12, 40); sg.rotateX(Math.PI / 2); sg.translate(0, 0, 0.88);
  const shroudM = toonMat({ color: '#1d2530', emissive: '#59e6ff', emissiveAmt: 0 });
  shroudM.uniforms.uCX = { value: -1e9 };
  shroudM.fragmentShader = shroudM.fragmentShader.replace('uniform vec3 uCol, uEm, uKey;', 'uniform float uCX; uniform vec3 uCol, uEm, uKey;')
    .replace('uEm * uEmA;', 'uEm * uEmA * (1.0 - smoothstep(uCX - 30.0, uCX, vW.x));');
  const shroud = new THREE.InstancedMesh(sg, shroudM, n); place(shroud);
  const rimG = new THREE.TorusGeometry(0.98, 0.07, 8, 40); rimG.translate(0, 0, 0.92);
  const rim = new THREE.InstancedMesh(rimG, toonMat({ color: '#8d96a3' }), n); place(rim);
  // bilah: 4 daun, rotasi per instance di vertex shader
  const bl = [];
  for (let k = 0; k < 4; k++) { const b = new THREE.BoxGeometry(0.34, 0.86, 0.04); b.translate(0, 0.5, 0); b.rotateY(0.35); b.rotateZ(k * Math.PI / 2); bl.push(b); }
  const hub = new THREE.CylinderGeometry(0.17, 0.17, 0.12, 20); hub.rotateX(Math.PI / 2);
  const bg = mergeGeos([...bl, hub]); bg.translate(0, 0, 1.0);
  const ph = new Float32Array(n); for (let i = 0; i < n; i++) ph[i] = (i * 0.618034 % 1) * 6.28;
  bg.setAttribute('aPh', new THREE.InstancedBufferAttribute(ph, 1));
  const bladeM = toonMat({ color: '#eef2f6', light: [0.3, 0.6, 0.8] });
  const rot = (m, posName) => {
    m.uniforms.uSpin = m.uniforms.uSpin || { value: 0 };
    m.vertexShader = m.vertexShader.replace('void main(){', 'attribute float aPh; uniform float uSpin;\nvec3 spinP(vec3 p){ float a = uSpin + aPh; float c = cos(a), s = sin(a); vec3 q = p - vec3(0.0,0.0,1.0); return vec3(c*q.x - s*q.y, s*q.x + c*q.y, q.z) + vec3(0.0,0.0,1.0); }\nvoid main(){');
    m.vertexShader = m.vertexShader.split(posName).join('spinP(position), 1.0');
  };
  rot(bladeM, 'position, 1.0');
  bladeM.vertexShader = bladeM.vertexShader.replace('vN = normalize(mat3(modelMatrix * instanceMatrix) * normal);', 'float aa = uSpin + aPh; vec3 nn = vec3(cos(aa)*normal.x - sin(aa)*normal.y, sin(aa)*normal.x + cos(aa)*normal.y, normal.z); vN = normalize(mat3(modelMatrix * instanceMatrix) * nn);');
  const blades = new THREE.InstancedMesh(bg, bladeM, n); place(blades);
  const bo = inkOutline(blades, 0.03);
  bo.material.uniforms.uSpin = bladeM.uniforms.uSpin;
  bo.material.vertexShader = bo.material.vertexShader.replace('void main(){', 'attribute float aPh; uniform float uSpin;\nvec3 spinP(vec3 p){ float a = uSpin + aPh; float c = cos(a), s = sin(a); vec3 q = p - vec3(0.0,0.0,1.0); return vec3(c*q.x - s*q.y, s*q.x + c*q.y, q.z) + vec3(0.0,0.0,1.0); }\nvoid main(){')
    .replace('vec3 p = position + normalize(normal) * uW;', 'float aa = uSpin + aPh; vec3 nn = vec3(cos(aa)*normal.x - sin(aa)*normal.y, sin(aa)*normal.x + cos(aa)*normal.y, normal.z); vec3 p = spinP(position) + normalize(nn) * uW;');
  grp.add(house, shroud, rim, blades);
  grp.setSpin = (a) => { bladeM.uniforms.uSpin.value = a; };
  grp.setLed = (v, cx) => { shroudM.uniforms.uEmA.value = v; shroudM.uniforms.uCX.value = cx; };
  grp.mats = [house.material, shroudM, rim.material, bladeM];
  return grp;
}

export function mergeGeos(list) {
  const out = new THREE.BufferGeometry();
  const pos = [], nor = [], idx = []; let off = 0;
  for (const g0 of list) {
    const g = g0.index ? g0 : g0; const p = g.getAttribute('position'), nn = g.getAttribute('normal');
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(nn.getX(i), nn.getY(i), nn.getZ(i)); }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off);
    else for (let i = 0; i < p.count; i++) idx.push(i + off);
    off += p.count;
  }
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setIndex(idx);
  return out;
}

// ---------- kabut panas: lembar aditif bergelombang naik ----------
export function makeHaze(w, h) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uA: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: VH + `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: FH + `uniform float uT, uA; varying vec2 vUv; void main(){
      #include <logdepthbuf_fragment>
      float x = vUv.x * 40.0 + sin(vUv.y * 9.0 - uT * 3.0) * 1.2 + sin(vUv.y * 23.0 - uT * 5.0) * 0.4;
      float s = pow(0.5 + 0.5 * sin(x), 6.0);
      float v = (1.0 - smoothstep(0.0, 1.0, vUv.y)) * smoothstep(0.0, 0.08, vUv.y) * smoothstep(0.0, 0.1, min(vUv.x, 1.0 - vUv.x));
      float a = s * v * uA * (0.6 + 0.4 * sin(vUv.y * 14.0 - uT * 4.0 + vUv.x * 30.0));
      gl_FragColor = vec4(vec3(1.0,0.45,0.12) * a, 1.0); }`,
  });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); me.frustumCulled = false; me.renderOrder = 8;
  return me;
}

// atur kabut (warna) + uLight untuk semua material dalam root
export function setMood(root, light, fogSun, fogAnti) {
  root.traverse((o) => {
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) {
      if (!m || !m.uniforms) continue;
      if (m.uniforms.uLight && light !== null) m.uniforms.uLight.value = light;
      if (m.uniforms.uFogSun && fogSun) m.uniforms.uFogSun.value.copy(fogSun);
      if (m.uniforms.uFogAnti && fogAnti) m.uniforms.uFogAnti.value.copy(fogAnti);
    }
  });
}
