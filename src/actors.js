// Characters. Each one is a model (or a simple stand-in) with named bones that are moved in code.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';
// Plain <img> textures: the default loader fetches blob: links, which strict hosts block.
const gltf = new GLTFLoader().register(p => { p.textureLoader = new THREE.TextureLoader(p.options.manager); return { name: 'RF_img' }; });
import { clone as cloneSkinned } from '../vendor/utils/SkeletonUtils.js';
import { toon, addOutline } from './look.js';

export const SIZE = { unicorn: 1.5, gnome: 1.5, bat: 1.15, cloud: 1.7, king: 4.2 };
const models = {};
const bytes = t => Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer;
export async function loadModels(progress = () => {}) {
  const names = Object.keys(SIZE); let done = 0;
  await Promise.all(names.map(async n => {
    try {
      const src = window.RF_ASSETS?.[n] ?? await fetch(`assets/models/${n}.glb.txt`).then(r => { if (!r.ok) throw new Error('missing'); return r.text(); });
      models[n] = (await gltf.parseAsync(bytes(src), '')).scene;
      models[n].traverse(x => { if (x.geometry) x.geometry.userData.shared = true; });   // every copy uses these: never dispose them
    } catch (e) { console.warn('model', n, e.message); }
    progress(++done / names.length);
  }));
  return Object.keys(models);
}

const B = (geo, color, x, y, z, parent, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, toon({ color })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; addOutline(m, 0.03); parent.add(m); return m; };
const sph = (r = 1) => new THREE.SphereGeometry(r, 18, 12), G = (x, y, z, p) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
// Stand-ins, only used if a model file fails to load
const STAND = {
  unicorn(root) {
    const b = {}, body = b.body = G(0, 0.62, 0, root), W = 0xfff6e4; B(sph(0.42), W, 0, 0, -0.05, body, 1, 0.95, 1.25);
    const h = b.head = G(0, 0.28, 0.38, body); B(sph(0.34), W, 0, 0.18, 0.1, h); B(sph(0.24), 0xf9c1ce, 0, 0.06, 0.34, h); B(new THREE.ConeGeometry(0.09, 0.4, 8), 0xfcb315, 0, 0.62, 0.14, h);
    for (const s of [-1, 1]) B(sph(0.08), 0x2a1238, s * 0.2, 0.24, 0.34, h);
    [0xf27291, 0xfcb315, 0x87c540, 0x78cdd0, 0x9a72aa].forEach((c, i) => B(sph(0.13), c, 0, 0.48 - i * 0.13, -0.08 - i * 0.07, h));
    const t = b.tail = G(0, 0.1, -0.5, body); [0xf27291, 0xfcb315, 0x87c540, 0x78cdd0].forEach((c, i) => B(sph(0.13), c, 0, -i * 0.08, -0.1 - i * 0.13, t));
    for (const [n, x, z] of [['leg_fl', 0.22, 0.28], ['leg_fr', -0.22, 0.28], ['leg_bl', 0.22, -0.3], ['leg_br', -0.22, -0.3]]) { const l = b[n] = G(x, -0.28, z, body); B(new THREE.CylinderGeometry(0.11, 0.12, 0.34, 10), W, 0, -0.14, 0, l); }
    return b;
  },
  gnome(root) {
    const b = {}, body = b.body = G(0, 0.45, 0, root); B(sph(0.36), 0x00908a, 0, 0, 0, body, 1, 1.05, 0.9); const h = b.head = G(0, 0.3, 0, body);
    B(sph(0.27), 0xfdd4bd, 0, 0.1, 0, h); B(sph(0.26), 0xffffff, 0, -0.04, 0.12, h); B(new THREE.ConeGeometry(0.32, 0.75, 12), 0xe31f26, 0, 0.6, -0.02, h);
    for (const [n, s] of [['arm_l', 1], ['arm_r', -1]]) { const a = b[n] = G(s * 0.33, 0.12, 0, body); B(sph(0.13), 0x00908a, s * 0.08, -0.12, 0, a); }
    for (const [n, s] of [['leg_l', 1], ['leg_r', -1]]) { const a = b[n] = G(s * 0.16, -0.25, 0, body); B(sph(0.15), 0x7c4226, 0, -0.1, 0.05, a); }
    return b;
  },
  bat(root) {
    const b = {}, body = b.body = G(0, 0.5, 0, root); B(sph(0.4), 0x80719e, 0, 0, 0, body);
    for (const s of [-1, 1]) { B(sph(0.08), 0xffdd00, s * 0.16, 0.08, 0.35, body); B(new THREE.ConeGeometry(0.12, 0.3, 6), 0x66629c, s * 0.22, 0.42, 0, body); const w = b[s > 0 ? 'wing_l' : 'wing_r'] = G(s * 0.32, 0.05, 0, body); B(sph(0.4), 0x59256a, s * 0.4, 0, 0, w, 1, 0.12, 0.6); }
    return b;
  },
  cloud(root) { const b = {}, body = b.body = G(0, 0.85, 0, root); for (const [x, y, s] of [[0, 0.1, 0.6], [0.6, -0.1, 0.42], [-0.6, -0.1, 0.42]]) B(sph(s), 0x70727c, x, y, 0, body); for (const s of [-1, 1]) B(sph(0.11), 0xffffff, s * 0.22, 0.12, 0.55, body); return b; },
  king(root) { const g = G(0, 0, 0, root); g.scale.setScalar(2.8); const b = STAND.gnome(g); B(new THREE.CylinderGeometry(0.3, 0.26, 0.18, 8), 0xffdd00, 0, 0.42, 0, b.head); return b; },
};

const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _c = new THREE.Color();
export class Actor {
  constructor(kind) {
    this.kind = kind; this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.root.add(this.tilt); this.bones = {}; this.mats = [];
    const src = models[kind];
    if (src) {
      const o = cloneSkinned(src); this.tilt.add(o); o.updateMatrixWorld(true); const meshes = []; o.traverse(x => { if (x.isMesh) meshes.push(x); });
      for (const m of meshes) { const tm = toon({ map: m.material.map, rim: 0.35 }); m.material = tm; m.castShadow = true; m.frustumCulled = false; this.mats.push(tm); addOutline(m, 0.026 + SIZE[kind] * 0.006); }
      o.traverse(x => { if (x.isBone) this.bones[x.name] = x; });
    } else { const g = new THREE.Group(); this.tilt.add(g); this.bones = STAND[kind](g); g.traverse(x => { if (x.material?.userData?.u) this.mats.push(x.material); }); }
    this.root.updateMatrixWorld(true); this.rest = {};
    for (const [n, b] of Object.entries(this.bones)) { const w = new THREE.Quaternion(); _m.copy(b.matrixWorld).decompose(new THREE.Vector3(), w, new THREE.Vector3()); this.rest[n] = { q: b.quaternion.clone(), w, wi: w.clone().invert(), s: b.scale.clone(), m: b.matrixWorld.clone() }; }
  }
  // put something on the head: x, y, z are where it sits on the character standing at rest, and it then follows the head
  wear(o, x, y, z, size = 1) {   // the old hat is freed first (outline materials are shared, so they stay)
    this.hat?.traverse(m => { m.geometry?.dispose(); if (!m.userData.outline) m.material?.dispose(); }); this.hat?.removeFromParent(); this.hat = o; if (!o) return;
    o.position.set(x, y, z); o.rotation.x = -0.18; o.scale.setScalar(size); o.updateMatrix(); const head = this.bones.head;
    if (head) o.matrix.premultiply(this.rest.head.m.clone().invert()).decompose(o.position, o.quaternion, o.scale); (head || this.tilt).add(o);
  }
  // turn a bone around the character's own x/y/z axes (x pitch, y yaw, z roll)
  rot(n, x = 0, y = 0, z = 0) { const b = this.bones[n]; if (!b) return; const r = this.rest[n]; b.quaternion.copy(r.q).multiply(r.wi).multiply(_q.setFromEuler(_e.set(x, y, z))).multiply(r.w); }
  scale(n, s) { const b = this.bones[n]; if (b) b.scale.copy(this.rest[n].s).multiplyScalar(s); }
  set(u, v) { for (const m of this.mats) m.userData.u[u].value = v; }
  tint(c) { for (const m of this.mats) m.color.multiply(_c.set(c)); }
  coat(hex = 0xffffff) { for (const m of this.mats) m.color.setHex(hex); }
  gild() { for (const m of this.mats) { m.color.set(0xfff06a); m.emissive.set(0xb08a00); } }
  dispose() {   // free this copy's own materials, bone textures and stand-in shapes (not the loaded model's)
    for (const m of this.mats) m.dispose();
    this.root.traverse(o => { o.skeleton?.dispose(); if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); });
  }
}
