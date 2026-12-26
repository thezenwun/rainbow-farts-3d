// Shared look: toon shading, ink outlines, gray-to-color painting. Colors are named after
// swatches in Sanzo Wada's "A Dictionary of Color Combinations" where one fits.
import * as THREE from 'three';

export const INK = 0x2a1238;                                   // plum ink, never pure black
export const RAINBOW = [0xf27291, 0xfcb315, 0xfff200, 0x87c540, 0x78cdd0, 0x9a72aa].map(c => new THREE.Color(c));
// Spinel Red, Orange Yellow, Yellow, Night Green, Calamine Blue, Light Mauve

const ramp = new THREE.DataTexture(new Uint8Array([120, 120, 170, 255, 255, 255].flatMap(v => [v, v, v, 255])), 6, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;

// Toon material. opts.paint = island material whose color spreads out from its center.
export function toon(opts = {}) {
  const { paint, map, color = 0xffffff, vertexColors = false, rim = 0.35 } = opts;
  const m = new THREE.MeshToonMaterial({ color, map: map || null, vertexColors, gradientMap: ramp });
  m.userData.u = { uFlash: { value: 0 }, uHot: { value: 0 }, uPaint: { value: 0 }, uRim: { value: rim }, uTime: { value: 0 }, uSick: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.userData.u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${paint ? 'attribute vec4 pivot; varying vec3 vObj; varying float vPlant;' : ''} uniform float uPaint, uTime;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${paint ? `
        vObj = position; vPlant = pivot.w;
        if (pivot.w > 0.5) {                                   // plants pop up as the color wave reaches them
          float g = clamp((uPaint - length(pivot.xz)) * 0.55, 0.0, 1.0);
          float k = g < 1.0 ? g * (1.0 + 1.6 * (1.0 - g)) : 1.0;
          if (pivot.w > 1.5) k = mix(0.62, 1.0, k);            // trees and rocks are always there, just droopy
          transformed = pivot.xyz + (transformed - pivot.xyz) * k;
          transformed.x += sin(uTime * 1.8 + pivot.x * 2.0) * 0.05 * max(0.0, position.y - pivot.y) * k;
        }` : ''}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform float uFlash, uHot, uPaint, uRim, uTime, uSick;\n${paint ? 'varying vec3 vObj; varying float vPlant;' : ''}`)
      .replace('#include <opaque_fragment>', `
        float fres = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
        outgoingLight += uRim * fres * vec3(1.0, 0.93, 0.85) * step(0.35, fres + 0.2);
        ${paint ? `
          float ang = atan(vObj.z, vObj.x);
          float edge = uPaint - length(vObj.xz) + (sin(ang * 7.0) * 0.35 + sin(ang * 13.0 + 1.0) * 0.2) * min(1.0, uPaint) - step(uPaint, 0.001) * 9.0;
          float lum = dot(outgoingLight, vec3(0.3, 0.55, 0.15));
          vec3 drained = mix(vec3(0.30, 0.31, 0.42), vec3(0.72, 0.74, 0.84), clamp(lum * 1.25, 0.0, 1.0));
          outgoingLight = mix(drained, outgoingLight, smoothstep(-0.05, 0.05, edge));
          float band = smoothstep(0.0, 0.15, edge) * (1.0 - smoothstep(0.9, 1.1, edge)) * step(uPaint, 22.0);
          outgoingLight = mix(outgoingLight, 0.5 + 0.5 * cos(6.283 * (edge * 0.9 + vec3(0.0, 0.33, 0.67))) + 0.25, band * 0.85);` : ''}
        outgoingLight = mix(outgoingLight, vec3(0.45, 0.75, 0.25), uSick * 0.5);
        outgoingLight = mix(outgoingLight, vec3(1.0, 0.86, 0.2), uHot * (0.35 + 0.3 * sin(uTime * 26.0)));
        outgoingLight = mix(outgoingLight, vec3(1.6), uFlash);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'toon' + (paint ? 'P' : '');
  return m;
}

const outlineMats = new Map();
export function outlineMat(w = 0.035, color = INK) {
  const k = w + '|' + color; if (outlineMats.has(k)) return outlineMats.get(k);
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normalize(normal) * ${w.toFixed(4)};`).replace('#include <project_vertex>', `#include <project_vertex>\n gl_Position.z += ${(w * 0.028).toFixed(5)} * gl_Position.w;`); };
  m.customProgramCacheKey = () => 'ol' + w;
  outlineMats.set(k, m); return m;
}
export function addOutline(mesh, w, color) {
  let o;
  if (mesh.isSkinnedMesh) { o = new THREE.SkinnedMesh(mesh.geometry, outlineMat(w, color)); o.bind(mesh.skeleton, mesh.bindMatrix); }
  else o = new THREE.Mesh(mesh.geometry, outlineMat(w, color));
  o.frustumCulled = mesh.frustumCulled; o.userData.outline = true; mesh.add(o); return o;
}

// Small deterministic random, so every level looks the same each time
export function rng(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (r, dt) => 1 - Math.exp(-r * dt);
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
