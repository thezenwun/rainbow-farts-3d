// The Toybox: trails, hats, coats and toots. Every prize is earned by a feat, never random and never bought.
import * as THREE from 'three';
import { toon, addOutline, RAINBOW } from './look.js';

const s = (n, one) => `${n} more ${one}${n === 1 ? '' : 's'}`;
// kind, id, name in the Toybox, title in the "new prize" banner, which count it watches, how many, the feat, the unit, and the "so close" line
const P = (kind, id, name, title, key, goal, feat, unit, near) => ({ kind, id, name, title, key, goal, feat, unit, near });
export const PRIZES = [
  // Trails
  P('trail', 'classic', 'Classic'),
  P('trail', 'bubblegum', 'Bubblegum', 'Bubblegum Trail', 'world1', 1, 'Finish World 1', '', () => 'Finish World 1 for the Bubblegum Trail'),
  P('trail', 'lanes', 'Bowling Lanes', 'Bowling Lanes Trail', 'strikes', 5, 'Get 5 strikes', 'strikes', (h, g) => `${s(g - h, 'strike')} for the Bowling Lanes Trail`),
  P('trail', 'glitter', 'Glitter', 'Glitter Trail', 'chain', 5, 'Air chain of 5', 'chain', h => `Air chain of 5 for the Glitter Trail. Your best is ${h}!`),
  P('trail', 'goldrush', 'Gold Rush', 'Gold Rush Trail', 'gold', 3, 'Catch 3 golden gnomes', 'golden gnomes', (h, g) => `Catch ${s(g - h, 'golden gnome')} for the Gold Rush Trail`),
  P('trail', 'dragon', 'Dragon Fire', 'Dragon Fire Trail', 'grumps', 25, 'Pop 25 Big Grumps', 'Big Grumps', (h, g) => `Pop ${s(g - h, 'Big Grump')} for the Dragon Fire Trail`),
  P('trail', 'galaxy', 'Starlight', 'Starlight Trail', 'rushScore', 250000, 'Score 250,000 in Rush', 'points', (h, g) => `${(g - h).toLocaleString('en-US')} more in Gnome Rush for the Starlight Trail`),
  // Hats
  P('hat', 'none', 'No Hat'),
  P('hat', 'party', 'Party Hat', 'Party Hat', 'plays', 1, 'Play Gnome Rush', '', () => 'Play Gnome Rush for the Party Hat'),
  P('hat', 'chef', 'Chef Hat', 'Chef Hat', 'snacks', 10, 'Eat 10 snacks', 'snacks', (h, g) => `Eat ${s(g - h, 'snack')} for the Chef Hat`),
  P('hat', 'wizard', 'Wizard Hat', 'Wizard Hat', 'chain', 6, 'Air chain of 6', 'chain', h => `Air chain of 6 for the Wizard Hat. Your best is ${h}!`),
  P('hat', 'flower', 'Flower Crown', 'Flower Crown', 'saved', 20, 'Save 20 islands', 'islands', (h, g) => `Save ${s(g - h, 'island')} for the Flower Crown`),
  P('hat', 'halo', 'Angel Halo', 'Angel Halo', 'stars3', 1, '3 stars on 1 world', 'worlds', () => 'Get 3 stars on any world for the Angel Halo'),
  P('hat', 'crown', 'Gold Crown', 'Gold Crown', 'king', 1, 'Beat the King', '', () => 'Beat the King for the Gold Crown'),
  P('hat', 'propeller', 'Propeller Cap', 'Propeller Cap', 'rushScore', 350000, 'Score 350,000 in Rush', 'points', (h, g) => `${(g - h).toLocaleString('en-US')} more in one Gnome Rush for the Propeller Cap`),
  // Unicorn Coats
  P('coat', 'classic', 'Cream'),
  P('coat', 'cotton', 'Cotton Candy', 'Cotton Candy Coat', 'saved', 5, 'Save 5 islands', 'islands', (h, g) => `Save ${s(g - h, 'island')} for the Cotton Candy Coat`),
  P('coat', 'peach', 'Sunset Peach', 'Sunset Peach Coat', 'gold', 1, 'Catch a golden gnome', '', () => 'Catch a golden gnome for the Sunset Peach Coat'),
  P('coat', 'mint', 'Mint Frost', 'Mint Frost Coat', 'plays', 3, 'Play 3 Gnome Rushes', 'runs', (h, g) => `Play ${s(g - h, 'Gnome Rush')} for the Mint Frost Coat`),
  P('coat', 'starlight', 'Moonbeam', 'Moonbeam Coat', 'strikes', 12, 'Get 12 strikes', 'strikes', (h, g) => `${s(g - h, 'strike')} for the Moonbeam Coat`),
  P('coat', 'golden', 'Golden Star', 'Golden Star Coat', 'stars3', 5, '3 stars on all 5 worlds', 'worlds', (h, g) => `3 stars on ${s(g - h, 'world')} for the Golden Star Coat`),
  // Toots
  P('toot', 'classic', 'Classic'),
  P('toot', 'whoopee', 'Whoopee', 'Whoopee Toots', 'strikes', 2, 'Get 2 strikes', 'strikes', (h, g) => `${s(g - h, 'strike')} for Whoopee Toots`),
  P('toot', 'squeaky', 'Squeaky', 'Squeaky Toots', 'grumps', 10, 'Pop 10 Big Grumps', 'Big Grumps', (h, g) => `Pop ${s(g - h, 'Big Grump')} for Squeaky Toots`),
  P('toot', 'laser', 'Laser Zap', 'Laser Zap Toots', 'plays', 5, 'Play 5 Gnome Rushes', 'runs', (h, g) => `Play ${s(g - h, 'Gnome Rush')} for Laser Zap Toots`),
  P('toot', 'disco', 'Disco Funk', 'Disco Funk Toots', 'rushScore', 100000, 'Score 100,000 in Rush', 'points', (h, g) => `${(g - h).toLocaleString('en-US')} more in Gnome Rush for Disco Funk Toots`),
  P('toot', 'tuba', 'Tuba', 'Tuba Toots', 'chain', 8, 'Air chain of 8', 'chain', h => `Air chain of 8 for Tuba Toots. Your best is ${h}!`),
  P('toot', 'kazoo', 'Kazoo', 'Kazoo Toots', 'stars3', 3, '3 stars on 3 worlds', 'worlds', (h, g) => `3 stars on ${s(g - h, 'world')} for Kazoo Toots`),
];

// what the toot puffs and the ribbon are made of
export const TRAILS = {
  classic: { cols: RAINBOW },
  bubblegum: { cols: [0xff4f9e, 0xff86c0, 0xffc2e0, 0xffffff, 0x9fe8ff, 0xff6fb5] },
  lanes: { cols: [0xffffff, 0xe31f26, 0xffffff, 0x2a62d8, 0xffffff, 0xe31f26] },
  glitter: { cols: [0xffffff, 0xfff6a8, 0xc9f0ff, 0xffd6f5, 0xe2dbff, 0xffffff], sparkle: [0xffffff, 0xc9f0ff, 0xffd6f5] },
  goldrush: { cols: [0xffdd00, 0xfcb315, 0xfff200, 0xffe97a, 0xf68c50, 0xfff6c0], sparkle: [0xffdd00, 0xfcb315] },
  dragon: { cols: [0xe31f26, 0xeb5324, 0xfcb315, 0xfff200, 0xff6b35, 0xe31f26], sparkle: [0xfff200, 0xeb5324, 0xffdd00] },
  galaxy: { cols: [0x3d246c, 0x7b42bc, 0xc65bcf, 0x5ce1e6, 0x9a72aa, 0x2a1238], sparkle: [0xffffff, 0x5ce1e6, 0xfff200] },
};

// unicorn coat tints (applied cleanly without compounding)
export const COATS = {
  classic: { hex: 0xffffff, fill: '#fff6e4', mane: '#f27291' },
  cotton: { hex: 0xffb8dc, fill: '#ffb8dc', mane: '#78cdd0' },
  peach: { hex: 0xffcfa3, fill: '#ffcfa3', mane: '#ffdd00' },
  mint: { hex: 0xaef2dd, fill: '#aef2dd', mane: '#9a72aa' },
  starlight: { hex: 0xc5b8ff, fill: '#c5b8ff', mane: '#5ce1e6' },
  golden: { hex: 0xffe875, fill: '#ffe875', mane: '#fff6e4' },
};

const part = (parent, geo, color, x = 0, y = 0, z = 0, line = 0.022) => { const m = new THREE.Mesh(geo, toon({ color, rim: 0.6 })); m.position.set(x, y, z); m.castShadow = true; if (line) addOutline(m, line); parent.add(m); return m; };
const ball = r => new THREE.SphereGeometry(r, 10, 8);
// Small shapes that sit on her head, origin at the brim. A propeller is left in userData.spin; floating halo in userData.bob.
export function makeHat(id) {
  const g = new THREE.Group();
  if (id === 'party') {
    part(g, new THREE.ConeGeometry(0.19, 0.42, 16), 0xf27291, 0, 0.21, 0); part(g, new THREE.TorusGeometry(0.115, 0.028, 6, 18).rotateX(Math.PI / 2), 0xfff200, 0, 0.17, 0, 0);
    part(g, ball(0.075), 0x78cdd0, 0, 0.45, 0);
  } else if (id === 'flower') {
    part(g, new THREE.TorusGeometry(0.22, 0.04, 8, 22).rotateX(Math.PI / 2), 0x489b6e, 0, 0.03, 0);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, x = Math.cos(a) * 0.22, z = Math.sin(a) * 0.22; part(g, ball(0.075), [0xf27291, 0xffffff, 0x9a72aa, 0xfcb315][i % 4], x, 0.07, z, 0.018).scale.y = 0.7; part(g, ball(0.03), 0xffdd00, x, 0.13, z, 0); }
  } else if (id === 'crown') {
    part(g, new THREE.CylinderGeometry(0.19, 0.17, 0.13, 16), 0xffdd00, 0, 0.07, 0);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 1.57, x = Math.cos(a) * 0.155, z = Math.sin(a) * 0.155; part(g, new THREE.ConeGeometry(0.055, 0.15, 8), 0xffdd00, x, 0.2, z); part(g, ball(0.028), 0xe31f26, x, 0.29, z, 0); }
    part(g, ball(0.04), 0x78cdd0, 0, 0.08, 0.19, 0);
  } else if (id === 'propeller') {
    part(g, new THREE.SphereGeometry(0.22, 16, 8, 0, 6.283, 0, 1.571), 0x2f93bd).scale.y = 0.85; part(g, new THREE.CylinderGeometry(0.235, 0.235, 0.05, 18), 0xe31f26, 0, 0.02, 0);
    part(g, new THREE.CylinderGeometry(0.02, 0.02, 0.12, 6), 0xfff6e4, 0, 0.23, 0, 0);
    const spin = g.userData.spin = new THREE.Group(); spin.position.y = 0.3; g.add(spin); for (const [x, c] of [[0.14, 0xfff200], [-0.14, 0xf27291]]) part(spin, ball(0.13), c, x, 0, 0, 0.016).scale.set(1, 0.18, 0.45);
    part(spin, ball(0.035), 0xe31f26);
  } else if (id === 'wizard') {
    part(g, new THREE.CylinderGeometry(0.32, 0.34, 0.045, 20), 0x5a2d82, 0, 0.02, 0);
    part(g, new THREE.ConeGeometry(0.2, 0.48, 16), 0x6b38a3, 0, 0.25, -0.02).rotation.x = -0.14;
    part(g, new THREE.TorusGeometry(0.19, 0.028, 6, 18).rotateX(Math.PI / 2), 0xffdd00, 0, 0.06, 0, 0);
    part(g, ball(0.045), 0xfff200, 0, 0.18, 0.16, 0);
    part(g, ball(0.032), 0x5ce1e6, 0.12, 0.28, 0.06, 0);
  } else if (id === 'chef') {
    part(g, new THREE.CylinderGeometry(0.19, 0.18, 0.14, 16), 0xffffff, 0, 0.07, 0);
    part(g, new THREE.TorusGeometry(0.185, 0.024, 6, 18).rotateX(Math.PI / 2), 0xe31f26, 0, 0.04, 0, 0);
    part(g, ball(0.16), 0xffffff, 0, 0.25, 0, 0.02);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; part(g, ball(0.115), 0xffffff, Math.cos(a) * 0.13, 0.21, Math.sin(a) * 0.13, 0.018); }
  } else if (id === 'halo') {
    const bob = g.userData.bob = new THREE.Group(); bob.position.y = 0.28; g.add(bob);
    part(bob, new THREE.TorusGeometry(0.22, 0.036, 10, 24).rotateX(Math.PI / 2), 0xfff200, 0, 0, 0, 0.018);
  } else return null;
  return g;
}

// Hand-crafted cartoon SVG illustrations for every Toybox option (thick #2a1238 ink outlines, zero external requests)
const SVG = body => `<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true">${body}</svg>`;
const INK = '#2a1238';
const hexStr = c => '#' + (typeof c === 'number' ? c.toString(16).padStart(6, '0') : c.getHexString());

function trailSvg(id) {
  const tr = TRAILS[id] || TRAILS.classic;
  const cols = tr.cols.slice(0, 5).map(hexStr);
  const arcs = cols.map((c, i) => {
    const r = 24 - i * 3.8;
    return `<path d="M ${32 - r} 46 A ${r} ${r} 0 0 1 ${32 + r} 46" fill="none" stroke="${c}" stroke-width="4.4" stroke-linecap="round"/>`;
  }).join('');
  const puff = `<g fill="#fff" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"><circle cx="15" cy="47" r="7"/><circle cx="24" cy="49" r="8"/><circle cx="49" cy="47" r="7"/><circle cx="40" cy="49" r="8"/></g>`;
  const sparks = tr.sparkle ? `<g fill="#fff200" stroke="${INK}" stroke-width="1.6"><path d="M14 16l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/><path d="M51 14l1.5 3.5 3.5 1.5-3.5 1.5L51 24l-1.5-3.5L46 19l3.5-1.5z"/></g>` : '';
  return SVG(`<path d="M 8 46 A 24 24 0 0 1 56 46" fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>${arcs}${puff}${sparks}`);
}

function coatSvg(id) {
  const c = COATS[id] || COATS.classic;
  return SVG(`
    <path d="M22 14 L29 4 L33 16 Z" fill="#ffdd00" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M16 26 C14 17 21 13 27 17 C24 23 23 30 22 38 C16 36 14 31 16 26 Z" fill="${c.mane}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M20 40 C20 24 26 16 37 16 C45 16 50 22 50 29 C53 31 55 36 53 41 C51 46 44 47 38 46 L36 55 L20 55 Z" fill="${c.fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="47" cy="37" rx="7" ry="6" fill="#f9c1ce" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="38" cy="29" r="3.4" fill="${INK}"/><circle cx="39.2" cy="27.8" r="1.2" fill="#fff"/>
    <circle cx="49" cy="36" r="1.4" fill="${INK}"/>
    <path d="M31 16 L36 8 L40 16 Z" fill="${c.fill}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
  `);
}

const HAT_SVGS = {
  none: SVG(`<circle cx="32" cy="32" r="21" fill="#edf2f7" stroke="${INK}" stroke-width="3"/><line x1="18" y1="46" x2="46" y2="18" stroke="#f27291" stroke-width="5" stroke-linecap="round"/>`),
  party: SVG(`<polygon points="32,12 13,52 51,52" fill="#f27291" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M20 38 Q32 44 44 38" fill="none" stroke="#fff200" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="11" r="6.5" fill="#78cdd0" stroke="${INK}" stroke-width="2.8"/><circle cx="27" cy="29" r="2.5" fill="#fff"/><circle cx="38" cy="45" r="2.5" fill="#78cdd0"/>`),
  flower: SVG(`<ellipse cx="32" cy="36" rx="22" ry="11" fill="none" stroke="#489b6e" stroke-width="7"/><ellipse cx="32" cy="36" rx="22" ry="11" fill="none" stroke="${INK}" stroke-width="2.4"/><g stroke="${INK}" stroke-width="2.2"><circle cx="15" cy="32" r="7" fill="#f27291"/><circle cx="26" cy="25" r="7" fill="#fff"/><circle cx="39" cy="25" r="7" fill="#9a72aa"/><circle cx="49" cy="33" r="7" fill="#fcb315"/><circle cx="32" cy="44" r="7" fill="#f27291"/></g><g fill="#ffdd00"><circle cx="15" cy="32" r="2.7"/><circle cx="26" cy="25" r="2.7"/><circle cx="39" cy="25" r="2.7"/><circle cx="49" cy="33" r="2.7"/><circle cx="32" cy="44" r="2.7"/></g>`),
  crown: SVG(`<path d="M11 48 L11 24 L22 33 L32 16 L42 33 L53 24 L53 48 Z" fill="#ffdd00" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="11" y="44" width="42" height="7" rx="3" fill="#fcb315" stroke="${INK}" stroke-width="2.8"/><circle cx="32" cy="15" r="3.5" fill="#e31f26" stroke="${INK}" stroke-width="2"/><circle cx="11" cy="23" r="3" fill="#e31f26" stroke="${INK}" stroke-width="2"/><circle cx="53" cy="23" r="3" fill="#e31f26" stroke="${INK}" stroke-width="2"/><circle cx="32" cy="39" r="3.5" fill="#78cdd0" stroke="${INK}" stroke-width="2"/>`),
  propeller: SVG(`<path d="M12 44 A20 19 0 0 1 52 44 Z" fill="#2f93bd" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="9" y="42" width="46" height="8" rx="4" fill="#e31f26" stroke="${INK}" stroke-width="3"/><rect x="30" y="17" width="4" height="9" fill="#fff6e4" stroke="${INK}" stroke-width="2.2"/><ellipse cx="20" cy="17" rx="10" ry="4" fill="#fff200" stroke="${INK}" stroke-width="2.4"/><ellipse cx="44" cy="17" rx="10" ry="4" fill="#f27291" stroke="${INK}" stroke-width="2.4"/><circle cx="32" cy="17" r="4" fill="#e31f26" stroke="${INK}" stroke-width="2.4"/>`),
  wizard: SVG(`<ellipse cx="32" cy="50" rx="25" ry="7" fill="#5a2d82" stroke="${INK}" stroke-width="3"/><path d="M16 48 L29 10 L42 18 L48 48 Z" fill="#6b38a3" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M16 44 Q32 49 48 44" fill="none" stroke="#ffdd00" stroke-width="5"/><path d="M31 27l2 4.5 4.5 1.5-4.5 1.5L31 39l-2-4.5L24.5 33 29 31.5z" fill="#fff200" stroke="${INK}" stroke-width="1.6"/>`),
  chef: SVG(`<path d="M17 34 C10 32 10 19 20 18 C22 10 42 10 44 18 C54 19 54 32 47 34 L46 50 L18 50 Z" fill="#fff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="18" y="43" width="28" height="7" fill="#e31f26" stroke="${INK}" stroke-width="2.6"/><path d="M26 24v12M32 21v15M38 24v12" stroke="#cbd5e1" stroke-width="2.4" stroke-linecap="round"/>`),
  halo: SVG(`<ellipse cx="32" cy="28" rx="22" ry="9" fill="none" stroke="${INK}" stroke-width="10"/><ellipse cx="32" cy="28" rx="22" ry="9" fill="none" stroke="#fff200" stroke-width="5.5"/><path d="M14 45l2 4 4 2-4 2-2 4-2-4-4-2 4-2zM50 42l1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5 3-1.5z" fill="#ffdd00" stroke="${INK}" stroke-width="1.5"/>`),
};

const TOOT_SVGS = {
  classic: SVG(`<g fill="#b5decc" stroke="${INK}" stroke-width="3"><circle cx="24" cy="36" r="11"/><circle cx="38" cy="32" r="13"/><circle cx="28" cy="24" r="9"/></g><path d="M48 22l5-4M51 32h6M48 42l5 4" stroke="#ffdd00" stroke-width="3.5" stroke-linecap="round"/>`),
  whoopee: SVG(`<ellipse cx="30" cy="34" rx="19" ry="17" fill="#f27291" stroke="${INK}" stroke-width="3"/><path d="M47 30 L57 26 L57 42 L47 38 Z" fill="#f27291" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M18 30 Q30 22 40 30" fill="none" stroke="#fff200" stroke-width="3.5" stroke-linecap="round"/><text x="30" y="42" text-anchor="middle" font-size="14" font-weight="bold" fill="#fff">PFF!</text>`),
  squeaky: SVG(`<path d="M14 40 C14 30 24 28 32 28 C34 18 46 16 48 25 C50 32 45 34 45 38 C46 47 37 50 26 50 C17 50 14 46 14 40 Z" fill="#ffdd00" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M47 25 L56 27 L47 30 Z" fill="#eb5324" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="42" cy="23" r="2.6" fill="${INK}"/><path d="M21 38 Q29 44 36 37" fill="none" stroke="#fcb315" stroke-width="3" stroke-linecap="round"/>`),
  laser: SVG(`<polygon points="36,8 16,35 30,35 24,56 49,27 35,27" fill="#5ce1e6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="48" cy="14" r="4" fill="#fff200" stroke="${INK}" stroke-width="2"/>`),
  disco: SVG(`<circle cx="32" cy="34" r="19" fill="#c9f0ff" stroke="${INK}" stroke-width="3"/><line x1="32" y1="6" x2="32" y2="15" stroke="${INK}" stroke-width="3"/><path d="M13 34h38M16 24h32M16 44h32M32 15v38M22 18c-3 10-3 22 0 32M42 18c3 10 3 22 0 32" fill="none" stroke="${INK}" stroke-width="1.8"/><rect x="24" y="25" width="7" height="7" fill="#f27291"/><rect x="33" y="34" width="7" height="7" fill="#ffdd00"/><rect x="24" y="35" width="7" height="6" fill="#9a72aa"/>`),
  tuba: SVG(`<ellipse cx="22" cy="18" rx="13" ry="7" fill="#fcb315" stroke="${INK}" stroke-width="3"/><path d="M14 21 L18 42 C18 52 46 52 46 39 C46 30 36 28 32 34 L30 22" fill="none" stroke="#ffdd00" stroke-width="9" stroke-linecap="round"/><path d="M14 21 L18 42 C18 52 46 52 46 39 C46 30 36 28 32 34 L30 22" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><circle cx="48" cy="36" r="4" fill="#fff6e4" stroke="${INK}" stroke-width="2.4"/>`),
  kazoo: SVG(`<path d="M10 38 L52 24 L54 34 L14 48 Z" fill="#9a72aa" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="26" y="19" width="11" height="10" rx="3" transform="rotate(-18 31 24)" fill="#ffdd00" stroke="${INK}" stroke-width="2.8"/><path d="M52 14l4-3M56 22h5M55 31l5 3" stroke="#f27291" stroke-width="3.2" stroke-linecap="round"/>`),
};

export function toyArt(kind, id) {
  if (kind === 'trail') return trailSvg(id);
  if (kind === 'coat') return coatSvg(id);
  if (kind === 'hat') return HAT_SVGS[id] || HAT_SVGS.none;
  return TOOT_SVGS[id] || TOOT_SVGS.classic;
}
