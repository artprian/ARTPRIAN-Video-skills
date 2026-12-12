// cam.js — jalur kamera dari keyframe: posisi Catmull-Rom (centripetal), arah pandang yaw/pitch,
// waktu -> parameter lewat interpolasi kubik monoton (Fritsch–Carlson) supaya speed ramp mulus
// tanpa patah kecepatan. yaw 0 = menghadap -z (ke gedung), 180 = +z. pitch + = mendongak.
import * as THREE from 'three';

function monotone(xs, ys) {
  const n = xs.length, d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

export function ypFrom(p, l) {
  const d = new THREE.Vector3(l[0] - p[0], l[1] - p[1], l[2] - p[2]).normalize();
  return [THREE.MathUtils.radToDeg(Math.atan2(d.x, -d.z)), THREE.MathUtils.radToDeg(Math.asin(d.y))];
}

// keys: [{t, p:[x,y,z], look:[x,y,z] | yaw,pitch, fov, roll}]
export function camPath(keys) {
  let prevYaw = null;
  for (const k of keys) {
    if (k.look) { const [y, p] = ypFrom(k.p, k.look); k.yaw = y; k.pitch = p; }
    if (prevYaw !== null && k.free !== true) { while (k.yaw - prevYaw > 180) k.yaw -= 360; while (k.yaw - prevYaw < -180) k.yaw += 360; }
    prevYaw = k.yaw;
  }
  const n = keys.length, ts = keys.map((k) => k.t), idx = keys.map((_, i) => i / (n - 1));
  const sOf = monotone(ts, idx);
  const curve = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.p)), false, 'centripetal');
  const yawF = monotone(idx, keys.map((k) => k.yaw)), pitF = monotone(idx, keys.map((k) => k.pitch));
  const fovF = monotone(idx, keys.map((k) => k.fov ?? 60)), rollF = monotone(idx, keys.map((k) => k.roll ?? 0));
  return (t) => {
    const s = sOf(t);
    const pos = curve.getPoint(Math.min(1, Math.max(0, s)));
    const yaw = THREE.MathUtils.degToRad(yawF(s)), pit = THREE.MathUtils.degToRad(pitF(s));
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit));
    return { pos, dir, fov: fovF(s), roll: rollF(s) };
  };
}

// guncangan halus deterministik (jumlah sinus), amplitudo meter & derajat
export function shake(t, amp) {
  if (amp <= 0) return [0, 0, 0, 0];
  const f = (a, b, c) => Math.sin(t * a + b) * 0.6 + Math.sin(t * c + b * 2.3) * 0.4;
  return [f(37, 1, 61) * amp, f(41, 2, 53) * amp, f(29, 3, 47) * amp * 0.5, f(23, 4, 71) * amp * 1.6];
}

export function applyCam(camera, c, sh = [0, 0, 0, 0]) {
  camera.position.copy(c.pos).add(new THREE.Vector3(sh[0], sh[1], sh[2]));
  camera.fov = c.fov; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0);
  camera.lookAt(camera.position.clone().add(c.dir));
  camera.rotateZ(THREE.MathUtils.degToRad((c.roll || 0) + sh[3]));
}
