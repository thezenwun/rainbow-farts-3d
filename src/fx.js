// Puffs, stars, shock rings, flashes, the rainbow ribbon and floating words.
import * as THREE from 'three';
import { RAINBOW, INK } from './look.js';
import { makeStar } from './world.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), E = new THREE.Euler(), COL = new THREE.Color();
class Pool {
  constructor(scene, geo, mat, n) { this.m = new THREE.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.m.count = 0; this.n = n; this.p = []; this.m.setColorAt(0, COL.set(0xffffff)); scene.add(this.m); }
  add(o) { if (this.p.length >= this.n) this.p.shift(); this.p.push(o); return o; }
  step(dt) {
    let k = 0;
    for (const o of this.p) {
      o.t += dt; if (o.t >= o.life) continue;
      const f = Math.exp(-(o.drag || 0) * dt); o.vx *= f; o.vy = o.vy * f - (o.g || 0) * dt; o.vz *= f; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.r += (o.spin || 0) * dt; this.p[k++] = o;
    }
    this.p.length = k;
  }
  draw() {
    let i = 0;
    for (const o of this.p) {
      if (o.t < 0) continue; const u = o.t / o.life, s = o.s * (u < 0.15 ? 0.4 + u * 4 : 1 - Math.pow((u - 0.15) / 0.85, o.pow || 2));
      M.compose(V.set(o.x, o.y, o.z), Q.setFromEuler(E.set(o.spin ? o.r : 0, o.r, 0)), S.setScalar(Math.max(0.001, s))); this.m.setMatrixAt(i, M); this.m.setColorAt(i, COL.set(o.c)); i++;
    }
    this.m.count = i; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
  }
}

export class Fx {
  constructor(scene, layer) {
    this.scene = scene; this.layer = layer; this.cols = RAINBOW;
    const puffMat = new THREE.MeshToonMaterial({ color: 0xffffff, emissive: 0x777777 });
    this.puffs = new Pool(scene, new THREE.IcosahedronGeometry(1, 2), puffMat, 420);
    this.stars = new Pool(scene, makeStar(), new THREE.MeshToonMaterial({ color: 0xffffff, emissive: 0x888888 }), 200);
    this.rings = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); this.rings.push({ m, t: 9, life: 1 }); }
    // comic impact burst that faces the camera
    const sh = new THREE.Shape(); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, r = i % 2 ? 0.52 : (i % 4 ? 1 : 0.8); sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    this.bursts = []; for (let i = 0; i < 5; i++) { const g = new THREE.Group(); [[1.25, INK], [1.1, 0xfcb315], [0.75, 0xffffff]].forEach(([s, c], k) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true })); m.scale.setScalar(s); m.renderOrder = 20 + k; g.add(m); }); g.visible = false; scene.add(g); this.bursts.push({ g, t: 9, s: 1 }); }
    // rainbow ribbon
    this.N = 34; this.trail = []; const pos = new Float32Array(this.N * 7 * 3), col = [], idx = [];
    for (let i = 0; i < this.N; i++) for (let b = 0; b < 7; b++) { const c = RAINBOW[Math.min(b, 5)]; col.push(c.r, c.g, c.b); if (i < this.N - 1 && b < 6) { const a = i * 7 + b; idx.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); } }
    const g = this.rg = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    this.ribbon = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })); this.ribbon.frustumCulled = false; scene.add(this.ribbon);
    this.words = []; for (let i = 0; i < 14; i++) { const d = document.createElement('div'); d.className = 'pop'; layer.appendChild(d); this.words.push({ d, t: 9, life: 1, p: new THREE.Vector3() }); }
  }
  theme(cols) {   // the Toybox trail: toot puffs and the ribbon
    this.cols = cols; const a = this.rg.attributes.color; for (let i = 0; i < a.count; i++) { const c = COL.set(cols[Math.min(i % 7, 5)]); a.setXYZ(i, c.r, c.g, c.b); } a.needsUpdate = true;
  }
  reset() { this.puffs.p.length = this.stars.p.length = this.trail.length = 0; for (const r of this.rings) r.t = 9; for (const b of this.bursts) b.t = 9; for (const w of this.words) { w.t = 9; w.d.style.opacity = 0; } }
  puff(p, n, o = {}) {
    const { dir, speed = 4, spread = 1, size = 0.4, cols = this.cols, life = 0.6, g = -1, drag = 3 } = o;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), k = speed * (0.4 + Math.random() * 0.8);
      this.puffs.add({ x: p.x, y: p.y, z: p.z, vx: ((dir ? dir.x : 0) + Math.cos(a) * q * spread) * k, vy: ((dir ? dir.y : 0) + u * spread) * k, vz: ((dir ? dir.z : 0) + Math.sin(a) * q * spread) * k, s: size * (0.6 + Math.random() * 0.7), c: cols[i % cols.length], life: life * (0.6 + Math.random() * 0.7), t: 0, r: 0, g, drag }); }
  }
  star(p, n, o = {}) {
    const { speed = 8, size = 1, cols = [0xffdd00, 0xffffff, 0xf27291, 0x78cdd0], life = 0.8 } = o;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, k = speed * (0.5 + Math.random()); this.stars.add({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * k, vy: 3 + Math.random() * speed * 0.9, vz: Math.sin(a) * k, s: size * (0.6 + Math.random() * 0.7), c: cols[i % cols.length], life: life * (0.7 + Math.random() * 0.6), t: 0, r: Math.random() * 6, spin: 9, g: 22, drag: 1 }); }
  }
  ring(p, size, color, life = 0.45, o = 1) { const r = this.rings.reduce((a, b) => a.t / a.life > b.t / b.life ? a : b); r.t = 0; r.life = life; r.size = size; r.o = o; r.m.position.copy(p); r.m.material.color.set(color); return r; }
  burst(p, s) { const b = this.bursts.reduce((a, c) => a.t > c.t ? a : c); b.t = 0; b.s = s; b.g.position.copy(p); b.g.userData.r = Math.random() * 6; }
  word(p, text, cls = '', size = 26, life = 0.9) { const w = this.words.reduce((a, b) => a.t / a.life > b.t / b.life ? a : b); w.t = 0; w.life = life; w.p.copy(p); w.d.textContent = text; w.d.className = 'pop ' + cls; w.d.style.fontSize = size + 'px'; w.rot = (Math.random() - 0.5) * 14; }
  // camera-facing ribbon built from recent rear-end positions
  trailStep(p, width, dt) { for (const q of this.trail) q.a += dt; if (width > 0) { const l = this.trail[0]; if (!l || l.p.distanceToSquared(p) > 0.03) this.trail.unshift({ p: p.clone(), a: 0, w: width }); } while (this.trail.length > this.N || (this.trail.length && this.trail[this.trail.length - 1].a > 0.5)) this.trail.pop(); }
  step(dt) { this.puffs.step(dt); this.stars.step(dt); }
  draw(dt, cam, w, h) {
    this.puffs.draw(); this.stars.draw();
    for (const r of this.rings) { r.t += dt; const u = r.t / r.life; r.m.visible = u < 1; if (u < 1) { r.m.scale.setScalar(r.size * (1 - Math.pow(1 - u, 3)) + 0.01); r.m.material.opacity = (1 - u) * r.o; } }
    for (const b of this.bursts) { b.t += dt; b.g.visible = b.t < 0.16; if (b.g.visible) { b.g.quaternion.copy(cam.quaternion); b.g.rotateZ(b.g.userData.r); b.g.scale.setScalar(b.s * (b.t < 0.05 ? 0.5 + b.t * 14 : 1.2 - (b.t - 0.05) * 6)); } }
    const pos = this.rg.attributes.position.array, T = this.trail, side = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3();
    this.ribbon.visible = T.length > 1;
    for (let i = 0; i < this.N; i++) {
      const q = T[Math.min(i, T.length - 1)]; if (!q) break; const a = T[Math.max(0, Math.min(i, T.length - 1) - 1)], z = T[Math.min(i + 1, T.length - 1)];
      d.subVectors(a.p, z.p); up.subVectors(cam.position, q.p); side.crossVectors(d, up).normalize(); const wd = q.w * Math.max(0, 1 - q.a / 0.5);
      for (let b = 0; b < 7; b++) { const k = (b / 6 - 0.5) * wd, j = (i * 7 + b) * 3; pos[j] = q.p.x + side.x * k; pos[j + 1] = q.p.y + side.y * k + Math.sin(q.a * 18 + i) * 0.04; pos[j + 2] = q.p.z + side.z * k; }
    }
    this.rg.attributes.position.needsUpdate = true;
    for (const o of this.words) { if (o.t > o.life) { if (o.d.style.opacity !== '0') o.d.style.opacity = 0; continue; } o.t += dt; const u = o.t / o.life; V.copy(o.p).project(cam); const sc = u < 0.12 ? 0.4 + u * 7 : 1.24 - Math.min(0.24, (u - 0.12) * 2); o.d.style.opacity = u > 0.75 ? (1 - u) * 4 : 1; o.d.style.transform = `translate(-50%,-50%) translate(${((V.x + 1) / 2 * w).toFixed(1)}px,${((1 - V.y) / 2 * h - u * 46).toFixed(1)}px) rotate(${o.rot}deg) scale(${sc.toFixed(2)})`; }
  }
}
