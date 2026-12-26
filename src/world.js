// Floating islands, sky, bounce clouds and thorn rocks.
import * as THREE from 'three';
import { mergeGeometries } from './../vendor/utils/BufferGeometryUtils.js';
import { toon, addOutline, rng } from './look.js';

const C = h => new THREE.Color(h);
// Every world: sky top, sky bottom, cloud sea, grass, grass edge, dirt, rock, leaves, flowers
export const STYLES = {
  meadow: { sky: 0x78cdd0, deep: 0x5a82b3, puff: 0xbce4e5, grass: 0x87c540, lip: 0x489b6e, path: 0xafd472, dirt: 0xeeb480, rock: 0xc27544, leaf: [0xf8b6ba, 0xf58e84, 0xf9c1ce], flower: [0xffffff, 0xf27291, 0xffdd00] },
  peach: { sky: 0xf8b6ba, deep: 0xd46d7a, puff: 0xfdd4bd, grass: 0x96d1aa, lip: 0x00b49b, path: 0xb5decc, dirt: 0xfdc57e, rock: 0xd46d7a, leaf: [0xfcb315, 0xf68c50, 0xffdd00], flower: [0xffffff, 0xbf5892, 0xfff200] },
  lilac: { sky: 0xb5b1d8, deep: 0x66629c, puff: 0xca92a8, grass: 0xf9c1ce, lip: 0xbf5892, path: 0xffffff, dirt: 0xfdbf68, rock: 0x80719e, leaf: [0x78cdd0, 0x62c6bf, 0xa7d4e4], flower: [0xffdd00, 0xffffff, 0x00b49b] },
  sunset: { sky: 0xf68c50, deep: 0xb73f74, puff: 0xfdbf68, grass: 0xc7d14f, lip: 0x719470, path: 0xf5ecc2, dirt: 0xd8a37b, rock: 0x8c4c62, leaf: [0x00b49b, 0x00978d, 0x62c6bf], flower: [0xffffff, 0xe31f26, 0xf9c1ce] },
  throne: { sky: 0x6450a1, deep: 0x12354e, puff: 0x9a72aa, grass: 0x00b49b, lip: 0x007190, path: 0x96d1aa, dirt: 0xfcb315, rock: 0x713b4c, leaf: [0xf27291, 0xf48067, 0xf9c1ce], flower: [0xffdd00, 0xffffff, 0xf8b6ba] },
};

function paintGeo(g, color, pivot = [0, 0, 0, 0]) {
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv');
  const n = g.attributes.position.count, c = new Float32Array(n * 3), p = new Float32Array(n * 4), col = C(color);
  for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; p.set(pivot, i * 4); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('pivot', new THREE.BufferAttribute(p, 4));
  return g;
}
// Stack of wobbly rings: [radius, y, color, wobble]
function rings(list, seg, wob, flat) {
  const pos = [], col = [];
  const P = (i, k) => { const [r, y, , w = 1] = list[i], a = (k % seg) / seg * Math.PI * 2; const rr = r * (1 + (wob(a) - 1) * w); return [Math.cos(a) * rr, y, Math.sin(a) * rr]; };
  for (let i = 0; i < list.length - 1; i++) {
    const c = C(list[i + 1][2]);
    for (let k = 0; k < seg; k++) {
      const a = P(i, k), b = P(i, k + 1), d = P(i + 1, k), e = P(i + 1, k + 1);
      for (const v of [a, b, d, b, e, d]) { pos.push(...v); col.push(c.r, c.g, c.b); }
    }
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  if (!flat) smoothNormals(g);
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('pivot', new THREE.BufferAttribute(new Float32Array(pos.length / 3 * 4), 4));
  return g;
}
export function smoothNormals(g) {
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), v = m.get(k) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); m.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = m.get(key(i)), l = Math.hypot(...v) || 1; n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }
}

export function makeIsland(def, style, seed, waterless = true) {
  const R = def.r, rnd = rng(seed + 3), ph = [rnd() * 6, rnd() * 6, rnd() * 6];
  const wob = a => 1 + 0.045 * Math.sin(a * 3 + ph[0]) + 0.03 * Math.sin(a * 5 + ph[1]) + 0.018 * Math.sin(a * 9 + ph[2]);
  const deep = 1.6 + R * 0.75, parts = [];
  parts.push(rings([[0.001, 0.02, style.grass], [R * 0.6, 0.02, style.grass], [R * 0.93, 0, style.grass], [R * 1.02, -0.12, style.grass], [R * 1.05, -0.42, style.lip], [R * 0.98, -0.62, style.lip]], 64, wob));
  // drippy grass lip over a candy-cake side
  const drip = a => wob(a) * (1 + 0.05 * Math.sin(a * 11 + ph[1]));
  parts.push(rings([[R * 0.99, -0.45, style.dirt], [R * 0.95, -1.0, style.dirt, 0.9], [R * 0.86, -1.35, style.dirt], [R * 0.84, -1.4, style.rock], [R * 0.62, -1.4 - deep * 0.35, style.rock, 2], [R * 0.34, -1.4 - deep * 0.7, style.rock, 3], [0.05, -1.4 - deep, style.rock]], 18, drip, true));
  // round mowed patches give the top some pattern without clutter
  for (let i = 0; i < Math.round(R * 1.1); i++) {
    const a = rnd() * 6.28, d = Math.sqrt(rnd()) * R * 0.72, s = 0.35 + rnd() * R * 0.13;
    const g = new THREE.CircleGeometry(s, 14); g.rotateX(-Math.PI / 2); g.scale(1, 1, 0.8); g.translate(Math.cos(a) * d, 0.03 + i * 0.002, Math.sin(a) * d); parts.push(paintGeo(g, style.path));
  }
  const solid = []; // [x, z, r] things you bump around (kept near the rim, out of the way)
  const nTree = def.bare ? 0 : Math.max(1, Math.round(R * 0.55));
  for (let i = 0; i < nTree; i++) {
    const a = rnd() * 1.9 + Math.PI * 1.05 + (i % 3 === 2 ? Math.PI * 0.9 : 0), d = R * 0.8, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 0.9 + rnd() * 0.5, c = style.leaf[i % 3], pv = [x, 0, z, 2];
    const t = new THREE.CylinderGeometry(0.11, 0.17, h, 7); t.translate(x, h / 2, z); parts.push(paintGeo(t, 0xa36752, pv));
    for (const [ox, oy, oz, s] of [[0, 0.45, 0, 0.62], [0.36, 0.2, 0.1, 0.42], [-0.34, 0.22, -0.05, 0.44]]) { const b = new THREE.IcosahedronGeometry(s, 2); b.translate(x + ox, h + oy, z + oz); parts.push(paintGeo(b, c, pv)); }
  }
  for (let i = 0; i < Math.round(R * 1.6); i++) {           // mushrooms and flowers that sprout with the color
    const a = rnd() * 6.28, d = R * (0.5 + rnd() * 0.42), x = Math.cos(a) * d, z = Math.sin(a) * d, pv = [x, 0, z, 1];
    if (i % 4 === 0) {
      const st = new THREE.CylinderGeometry(0.09, 0.12, 0.3, 7); st.translate(x, 0.15, z); parts.push(paintGeo(st, 0xffefae, pv));
      const cap = new THREE.SphereGeometry(0.27, 12, 6, 0, 6.29, 0, 1.6); cap.translate(x, 0.26, z); parts.push(paintGeo(cap, 0xeb5324, pv));
    } else {
      const c = style.flower[i % 3];
      const st = new THREE.CylinderGeometry(0.03, 0.03, 0.3, 4); st.translate(x, 0.15, z); parts.push(paintGeo(st, style.lip, pv));
      for (let k = 0; k < 5; k++) { const p = new THREE.SphereGeometry(0.1, 6, 4); p.scale(1, 0.5, 1); p.translate(x + Math.cos(k * 1.257) * 0.12, 0.33, z + Math.sin(k * 1.257) * 0.12); parts.push(paintGeo(p, c, pv)); }
      const y = new THREE.SphereGeometry(0.075, 6, 4); y.translate(x, 0.36, z); parts.push(paintGeo(y, 0xfcb315, pv));
    }
  }
  const geo = mergeGeometries(parts.map(g => { if (g.index) g = g.toNonIndexed(); if (g.attributes.uv) g.deleteAttribute('uv'); return g; }));
  const mat = toon({ paint: true, vertexColors: true, rim: 0.12 });
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(def.x, def.y, def.z);
  return { ...def, home: new THREE.Vector3(def.x, def.y, def.z), mesh, mat, solid, paint: 0, saved: false, foes: 0, dip: 0, dipV: 0 };
}

export function makeThorn(r = 0.7, h = 1.7) {
  const g = []; const add = (x, z, rr, hh, tx, tz, c) => { const k = new THREE.ConeGeometry(rr, hh, 6); k.translate(0, hh / 2, 0); k.rotateZ(tx); k.rotateX(tz); k.translate(x, -0.05, z); g.push(paintGeo(k, c)); };
  add(0, 0, r * 0.62, h, 0, 0, 0x40456a); add(r * 0.5, 0.1, r * 0.42, h * 0.7, -0.45, 0, 0x4f4086); add(-r * 0.5, 0.1, r * 0.42, h * 0.62, 0.5, 0.1, 0x40456a); add(0.1, r * 0.5, r * 0.4, h * 0.6, 0, 0.5, 0x59256a); add(0, -r * 0.5, r * 0.4, h * 0.55, 0.1, -0.5, 0x4f4086);
  const geo = mergeGeometries(g); geo.deleteAttribute('pivot'); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, toon({ vertexColors: true, rim: 0.5 })); m.castShadow = true; addOutline(m, 0.04); return m;
}
export function makePad() {
  const g = []; for (const [x, y, z, s] of [[0, 0, 0, 1], [0.85, -0.12, 0.1, 0.72], [-0.85, -0.12, 0, 0.74], [0.3, -0.1, 0.65, 0.66], [-0.35, -0.1, -0.6, 0.68]]) { const b = new THREE.IcosahedronGeometry(s, 3); b.scale(1, 0.62, 1); b.translate(x, y, z); g.push(b); }
  const m = new THREE.Mesh(mergeGeometries(g), toon({ color: 0xf9a8c4, rim: 0.6 })); m.castShadow = true; addOutline(m, 0.05, 0xb73f74);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: 0x7d133a })); e.position.set(s * 0.32, 0.3, 0.92); e.rotation.set(-0.5, 0, Math.PI); m.add(e); }
  return m;
}
export function makeStar() {
  const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.17 : 0.36; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 }); g.translate(0, 0, -0.05); return g;
}

// Island food. Plain shapes, toon shading and ink outlines, no textures.
export const FOOD_COLORS = { chili: 0xff6a1f, donut: 0xff6fb5, mallow: 0x6fd6ff };
export function makeFood(kind, h) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const add = (geo, color, x = 0, y = 0, z = 0, line = 0.045, parent = body) => { const m = new THREE.Mesh(geo, toon({ color, rim: 0.8 })); m.position.set(x, y, z); m.castShadow = true; if (line) addOutline(m, line); parent.add(m); return m; };
  const dot = (r, color, x, y, z, parent = body) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color })); m.position.set(x, y, z); parent.add(m); return m; };
  if (kind === 'chili') {
    const pod = new THREE.Group(); pod.rotation.set(-0.8, 0, -0.85); body.add(pod);   // tipped to show its long curvy side to the camera
    const geo = new THREE.LatheGeometry([[0.001, -0.56], [0.07, -0.46], [0.15, -0.24], [0.22, 0.04], [0.24, 0.26], [0.17, 0.39], [0.001, 0.43]].map(p => new THREE.Vector2(...p)), 18), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + (p.getY(i) - 0.15) ** 2 * 0.6 - 0.1);   // the curl
    geo.computeVertexNormals(); add(geo, 0xe8321e, 0, 0, 0, 0.045, pod);
    add(new THREE.SphereGeometry(0.14, 14, 8).scale(1.1, 0.55, 1.1), 0x3f9b45, -0.06, 0.43, 0, 0.035, pod);
    const stem = add(new THREE.CapsuleGeometry(0.045, 0.14, 4, 8), 0x3f9b45, -0.1, 0.55, 0, 0.03, pod); stem.rotation.z = 0.55;
    dot(0.05, 0xffffff, -0.02, 0.2, 0.22, pod); body.scale.setScalar(1.2);
  } else if (kind === 'donut') {
    const ring = new THREE.Group(); ring.rotation.x = -0.75; body.add(ring);
    add(new THREE.TorusGeometry(0.33, 0.18, 14, 28), 0xe8a24e, 0, 0, 0, 0.045, ring);
    add(new THREE.TorusGeometry(0.33, 0.17, 14, 28), 0xff7fbd, 0, 0, 0.075, 0, ring);
    const sp = [];
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, r = 0.33 + (i % 3 - 1) * 0.07, sg = new THREE.CapsuleGeometry(0.022, 0.07, 3, 6); sg.rotateZ(i * 2.1); sg.translate(Math.cos(a) * r, Math.sin(a) * r, 0.25); sp.push(paintGeo(sg, [0xfff200, 0x78cdd0, 0xffffff, 0x87c540][i % 4])); }
    const sg = mergeGeometries(sp); sg.deleteAttribute('pivot'); const sm = new THREE.Mesh(sg, toon({ vertexColors: true, rim: 0.5 })); ring.add(sm);
  } else {
    add(new THREE.LatheGeometry([[0.001, -0.33], [0.27, -0.33], [0.35, -0.28], [0.37, -0.18], [0.35, 0], [0.37, 0.18], [0.35, 0.28], [0.27, 0.33], [0.001, 0.34]].map(p => new THREE.Vector2(...p)), 22), 0xfff4fa);
    for (const s of [-1, 1]) { dot(0.05, 0x2a1238, s * 0.13, 0.05, 0.35); dot(0.06, 0xf9a8c4, s * 0.23, -0.07, 0.31); }
    body.scale.setScalar(1.05);
  }
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.72, 28), new THREE.MeshBasicMaterial({ color: FOOD_COLORS[kind], transparent: true, opacity: 0.75, depthWrite: false })); halo.rotation.x = -Math.PI / 2; halo.position.y = 0.09 - h; g.add(halo);
  g.userData = { body, halo }; return g;
}
// The bubble shield: clear in the middle, bright and shimmering at the edge
export function makeBubble() {
  const u = { uT: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 22), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 n, e, w; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); e = -mv.xyz; w = position; gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 n, e, w; uniform float uT; void main(){ float f = pow(1.0 - abs(dot(normalize(n), normalize(e))), 2.0); vec3 c = 0.75 + 0.25 * cos(6.283 * (w.y * 0.45 + uT * 0.35 + vec3(0.0, 0.33, 0.67))); float shine = smoothstep(0.93, 0.98, dot(normalize(n), normalize(vec3(-0.45, 0.6, 0.66)))); gl_FragColor = vec4(mix(c, vec3(1.0), shine), 0.07 + f * 0.75 + shine * 0.7); }' }));
  m.renderOrder = 12; m.visible = false; m.u = u; return m;
}

// The whole background is a sea of clouds far below, drawn in three flat tones
export function makeSky() {
  const u = { uT: { value: 0 }, uTop: { value: C(0) }, uDeep: { value: C(0) }, uPuff: { value: C(0) }, uOff: { value: new THREE.Vector2() }, uFever: { value: 0 }, uAspect: { value: 1.7 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: `varying vec2 v; uniform float uT, uFever, uAspect; uniform vec3 uTop, uDeep, uPuff; uniform vec2 uOff;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float puff(vec2 p, float s){ float m = 0.0; vec2 i = floor(p), f = fract(p); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 g = vec2(float(x), float(y)); float k = h(i + g + s); vec2 o = g + vec2(k, fract(k * 17.3)) - f; float r = 0.25 + 0.75 * fract(k * 7.7); float q = max(0.0, 1.0 - dot(o * vec2(0.85, 1.5), o * vec2(0.85, 1.5)) / (r * r)); m += q * q; } return m; }
      void main(){
        vec2 p = vec2(v.x * uAspect, v.y); vec3 c = mix(uDeep, uTop, smoothstep(0.0, 1.0, v.y * 0.8 + 0.1));
        for (int i = 0; i < 2; i++) { float fi = float(i); vec2 w = p * (5.2 - fi * 2.0) + uOff * (0.6 + fi * 0.7) + vec2(uT * (0.015 + 0.02 * fi), fi * 7.0); float d = puff(w, fi * 3.0), l = puff(w + vec2(0.05, -0.1), fi * 3.0);
          vec3 lo = mix(c, mix(uTop, uPuff, 0.35), 0.35 + 0.3 * fi), hi = mix(c, uPuff, 0.4 + 0.25 * fi); c = mix(c, lo, smoothstep(0.40, 0.42, d)); c = mix(c, hi, smoothstep(0.40, 0.42, d) * smoothstep(0.50, 0.52, l)); }
        vec2 q = p - vec2(uAspect * 0.5, 0.5); float a = atan(q.y, q.x); vec3 r = 0.62 + 0.38 * cos(6.283 * (floor(fract(a / 6.283 * 2.0 + uT * 0.35) * 6.0) / 6.0 + vec3(0.0, 0.33, 0.67)));
        c = mix(c, r, uFever * 0.72);
        gl_FragColor = vec4(c, 1.0); #include <colorspace_fragment>
      }`.replace('; #include <colorspace_fragment>', ';\n#include <colorspace_fragment>\n') }));
  m.frustumCulled = false; m.renderOrder = -100;
  m.setStyle = s => { u.uTop.value.set(s.sky); u.uDeep.value.set(s.deep); u.uPuff.value.set(s.puff).lerp(C(0xffffff), 0.35); };
  m.u = u; return m;
}
