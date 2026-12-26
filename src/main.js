// Rainbow Farts 3D. She toot-flies where you point: tap or hold. Tap a bad guy to blast them. Space works too. Everything you can tune is in CFG.
import * as THREE from 'three';
import { Sfx, Music } from './audio.js';
import { RAINBOW, clamp, lerp, ease, angDiff, toon, addOutline } from './look.js';
import { STYLES, makeIsland, makeThorn, makePad, makeStar, makeSky, makeFood, makeBubble, FOOD_COLORS } from './world.js';
import { Fx } from './fx.js';
import { Actor, loadModels, SIZE } from './actors.js';
import { LEVELS, RUSH } from './levels.js';
import { PRIZES, TRAILS, COATS, makeHat, toyArt } from './toys.js';

const CFG = {
  GRAV: 24, SNAP: 1.5, EDGE: 0.75, AIR_TOOTS: 3, MAX_TOOTS: 6, MAX_FALL: 17,
  // powered flight: top speed, how soon it slows for the target (speed = distance x ARRIVE), how fast speed follows, height above ground
  FLY: 11, ARRIVE: 4.5, STEER: 18, CRUISE: 2.2, LIFT: 110, GLIDE: 1.6, TOUCH: 0.35, LAND: 1.2, TRAIL: 0.75, STEP_OFF: 0.9,
  PIP_S: 0.85, DRIFT_S: 0.6, DRIFT_G: 0.22, FLAP_S: 0.28, CHASE_S: 4, HOME_S: 0.35,
  PACE: [1, 1.1, 1.8, 2, 1.5],   // how fast bad guys get back to attacking, per world. Their warnings never get shorter.
  // Big Grumps: hits to finish, size, color, how much they swell per hit, and the last-hit hit stop
  BIG_HP: { gnome: 4, bat: 3 }, BIG_SCALE: 1.4, BIG_TINT: 0xff9a86, SWELL: 0.07, LAUNCH_STOP: 0.09,
  // the juggle: popped up this high on this light gravity, nudged this hard, then dizzy this long if you stop.
  // Hit out past his island, he drifts back (POP_PULL a second, at most POP_PULL_MAX units a second), never a jump.
  // A hit that doesn't finish him pays only the flat JUGGLE_PTS (no multiplier): the money is in finishing him.
  // Finishing a Big Grump, by blast or ball, pays his kind's points once for every hit he can take.
  POP_H: 2, POP_G: 10, POP_PUSH: 1.6, POP_DIZZY: 1.2, POP_PULL: 4, POP_PULL_MAX: 9, JUGGLE_PTS: 20,
  // air chain: knock-outs in a row (blast, ball or Fever) without touching ground. Each one makes the next dash faster and splash wider (both capped),
  // and pays CHAIN_PTS. Shown from CHAIN_SHOW. Landing with CHAIN_SUM or more pays CHAIN_END each. A new island mid chain is a RELAY.
  CHAIN_SPEED: 0.06, CHAIN_SPEED_CAP: 0.3, CHAIN_SPLASH: 0.15, CHAIN_SPLASH_CAP: 0.75, CHAIN_PTS: 25, CHAIN_PTS_CAP: 8, CHAIN_SHOW: 2, CHAIN_SUM: 3, CHAIN_END: 100, RELAY_PTS: 150,
  // once your island is saved, the camera leans until the next battle island is within LEAD of the screen edge (LEAD_MAX units at most)
  LEAD: 0.62, LEAD_MAX: 10,
  // Gnome Rush: RUSH_S seconds. Someone new pops in every RUSH_GAP seconds (start, end) while fewer than RUSH_ALIVE (start, end) are up,
  // and they get quicker (RUSH_PACE). The last RUSH_LATE seconds tick and the music speeds up (RUSH_BPM).
  RUSH_S: 45, RUSH_GAP: [1.2, 0.55], RUSH_ALIVE: [4, 9], RUSH_PACE: [1.3, 2.3], RUSH_LATE: 10, RUSH_BPM: [132, 152],
  // end card: the card comes up after CARD_MS, and keys restart KEY_MS after that
  CARD_MS: 500, KEY_MS: 200,
  // the one "so close" line: within NEAR of your best score, or within NEAR_CHAIN of your best air chain (once that record is NEAR_CHAIN_MIN)
  NEAR: 0.15, NEAR_CHAIN: 2, NEAR_CHAIN_MIN: 3,
  // hats: where they sit on her head (character space) and their size
  HAT: [0, 1.31, 0.32], HAT_SIZE: 1.15,
  // golden gnome: one a world, one about every GOLD_EVERY s in the arena (the first at GOLD_FIRST). He runs for GOLD_S, then he's gone.
  // GOLD_SPEED is well under hers, so he is always catchable. In the arena a catch adds GOLD_BONUS_S.
  GOLD_S: 5, GOLD_SPEED: 3.5, GOLD_SIZE: 1.15, GOLD_PTS: 500, GOLD_FIRST: 10, GOLD_EVERY: 15, GOLD_BONUS_S: 3,
  // bowling: a finished bad guy flies flat and fast, hitting what he touches for BALL_S seconds. He bends toward the nearest
  // live one within BALL_CONE degrees either side (BALL_TURN radians a second). Fresh arrivals are safe for BALL_GRACE.
  BALL_SPEED: 22, BALL_UP: 4.5, BALL_G: 11, BALL_S: 0.8, BALL_R: 0.35, BALL_TALL: 2, BALL_CONE: 35, BALL_TURN: 1.8, BALL_GRACE: 0.45, STRIKE_PTS: 150,
  // she hops back and hangs this far beside him (spring HANG_K, at most HANG_S seconds); a queued tap goes after HOP_S
  HANG_D: 1.3, HANG_K: 130, HOP_BACK: 4, HOP_UP: 4, HOP_S: 0.12, HANG_S: 2.5,
  // presses: a drag (DRAG_PX) or a long press (HOLD_S) steers, a press on a bad guy steers only after STEER_PX. Grab sizes for stars and snacks.
  HOLD_S: 0.22, DRAG_PX: 12, STEER_PX: 24, ITEM_PX: 34, ITEM_TOUCH_PX: 44,
  DASH_SPEED: 34, DASH_RANGE: 7.5, SPLASH: 1.5, RECOIL_UP: 10.5, RECOIL_BACK: 3.2, TAP_PX: 46,
  HEARTS: 4, HURT_SAFE: 1.5, HITSTOP: 0.075,
  STAR_GRAB: 1.55, MAGNET: 2.6, MAGNET_BIG: 5.5, SPICY_S: 8, MAGNET_S: 10,
  COMBO_STEPS: [0, 2, 4, 7, 11], COMBO_MULTS: [1, 2, 3, 5, 10], COMBO_S: 4,
  HYPE: { foe: 14, dodge: 12, star: 2, bounce: 5, chili: 4, strike: 10, relay: 8 }, FEVER_S: 7, DIZZY_S: 1.8, ZAP_R: 1.7,
  CAM_DIST: 25, CAM_PITCH: 0.86, CAM_FOV: 36,
};
const KIND = { g: 'gnome', b: 'bat', c: 'cloud', K: 'king', G: 'gnome', B: 'bat' }, BIG = 'GB';
const FOOD = { c: 'chili', d: 'donut', m: 'mallow' };
const FOOD_WORD = { chili: 'SPICY BLAST!', donut: 'STAR MAGNET!', mallow: 'BUBBLE SHIELD!' };
const FIRE = [0xeb5324, 0xfcb315, 0xfff200];
const STRIKES = ['', 'STRIKE!', 'DOUBLE STRIKE!', 'TRIPLE STRIKE!', 'MEGA STRIKE!'];
const FOE = {
  gnome: { up: 0, r: 0.6, hp: 1, mid: 0.7, pts: 100, words: ['TOOTED!', 'GNOME MORE!', 'BYE!'] },
  bat: { up: 2.2, r: 0.6, hp: 1, mid: 0.5, pts: 120, words: ['BAT BREATH!', 'PHEW!', 'SPLAT!'] },
  cloud: { up: 3.6, r: 0.95, hp: 2, mid: 0.85, pts: 150, words: ['CLEARED UP!', 'SUNNY!'] },
  king: { up: 0, r: 1.9, hp: 18, mid: 1.9, pts: 2000, words: ['DETHRONED!'] },
};
const $ = s => document.querySelector(s), V3 = THREE.Vector3, tmp = new V3(), tmp2 = new V3();
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('rf3-' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('rf3-' + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

class Game {
  constructor() {
    this.r = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: true, powerPreference: 'high-performance' });
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(CFG.CAM_FOV, 1.7, 0.5, 120);
    this.sky = makeSky(); this.scene.add(this.sky);
    this.scene.add(new THREE.HemisphereLight(0xfff6e4, 0xb5b1d8, 1.75));
    const s = this.sun = new THREE.DirectionalLight(0xfff0d0, 2.1); s.castShadow = true; s.shadow.mapSize.set(2048, 2048);
    Object.assign(s.shadow.camera, { left: -19, right: 19, top: 16, bottom: -16, near: 1, far: 70 }); s.shadow.bias = -0.0008; s.shadow.normalBias = 0.04; this.scene.add(s, s.target);
    this.fx = new Fx(this.scene, $('#pops')); this.sfx = new Sfx(); this.music = new Music(this.sfx);
    this.world = new THREE.Group(); this.scene.add(this.world);
    const flat = (geo, color, opacity) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); m.rotation.x = -Math.PI / 2; this.scene.add(m); return m; };
    this.cue = flat(new THREE.RingGeometry(0.4, 0.62, 28), 0xffffff, 0.85);       // where she is going, or where a click would send her
    this.drop = flat(new THREE.CircleGeometry(0.5, 24), 0x2a1238, 0.4);           // straight below the unicorn
    this.aim = new THREE.Mesh(new THREE.RingGeometry(0.87, 1, 48, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthTest: false })); const ag = this.aim.geometry; ag.setIndex([...ag.index.array].filter((_, i) => Math.floor(i / 6) % 12 < 8)); this.aim.renderOrder = 15; this.scene.add(this.aim);
    this.uni = new Actor('unicorn'); this.scene.add(this.uni.root);
    this.bubble = makeBubble(); this.scene.add(this.bubble);
    this.starGeo = makeStar(); this.starMat = new THREE.MeshToonMaterial({ color: 0xffdd00, emissive: 0x996600 });
    this.rushRec = { score: 0, chain: 0, strikes: 0, plays: 0, ...store.get('rush', {}) };   // kept here too, so records hold when storage is blocked
    Object.assign(this, { look: new V3(), trauma: 0, kick: new V3(), stop: 0, slow: 0, slowK: 1, time: 0, acc: 0, best: store.get('best', {}), open: store.get('open', 0), stats: { strikes: 0, chain: 0, gold: 0, saved: 0, grumps: 0, snacks: 0, ...store.get('stats', {}) }, mode: 'title', auto: true, cache: {}, waveMeshes: [], toyTab: 'trail' });
    this.worn = { trail: 'classic', hat: 'none', coat: 'classic', toot: 'classic', ...store.get('wear', {}) }; this.owned = new Set(store.get('prizes', []));
    this.load(Math.min(this.open, LEVELS.length - 1)); this.checkPrizes(true); this.dress(); this.resize(); addEventListener('resize', () => this.resize());
    const c = $('#c');
    c.addEventListener('pointerdown', e => {
      e.preventDefault(); if (e.button > 0 || (this.held && !e.isPrimary)) return; this.held = null; this.touch = e.pointerType !== 'mouse'; if (this.touch) this.hover = null;   // a second finger is ignored
      try { c.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ }
      this.down(e.clientX, e.clientY, e.pointerId);
    }, { passive: false });
    c.addEventListener('pointermove', e => { const mouse = e.pointerType === 'mouse'; if (mouse) { this.touch = false; this.hover = { x: e.clientX, y: e.clientY }; } this.moveTo(e.clientX, e.clientY, mouse && this.held?.id === 'key' ? 'key' : e.pointerId); });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(k, e => this.up(e.pointerId));
    c.addEventListener('pointerleave', () => { this.hover = null; });
    c.addEventListener('contextmenu', e => e.preventDefault());   // a long press must not open a menu
    const drop = () => { if (this.held) this.up(this.held.id); this.hover = null; }; addEventListener('blur', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });
    addEventListener('keydown', e => {
      if (e.key === 'm' || e.key === 'M') this.mute();
      if (this.mode === 'over' && (e.code === 'Space' || e.key === 'Enter') && document.activeElement?.id !== 'cmore') {   // one key restarts the arena
        e.preventDefault(); if (!e.repeat && document.body.dataset.mode === 'over' && performance.now() - this.cardAt > CFG.KEY_MS) this.again();
      } else if (e.code === 'Space' && this.mode === 'play') { e.preventDefault(); document.activeElement?.blur?.(); if (!e.repeat) this.space(); }   // (on the menus, Space still presses the focused button)
    });
    addEventListener('keyup', e => { if (e.code === 'Space') this.up('key'); });
    document.addEventListener('visibilitychange', () => { if (!this.sfx.ctx) return; if (document.hidden) this.sfx.ctx.suspend(); else this.sfx.ctx.resume(); });
  }
  // ------------------------------------------------------------------ the Toybox
  facts() {   // every count a prize watches
    const r = this.rushRecord(), S = this.stats;
    return { ...S, world1: +!!this.best[0], king: +!!this.best[LEVELS.length - 1], stars3: Object.values(this.best).filter(b => b.stars === 3).length, plays: r.plays, rushScore: Math.max(r.score, this.rush ? this.score : 0) };
  }
  has(p) { return !p.goal || this.owned.has(p.id); }
  checkPrizes(quiet) {
    const f = this.facts(); for (const p of PRIZES) if (!this.has(p) && f[p.key] >= p.goal) { this.owned.add(p.id); store.set('prizes', [...this.owned]); if (!quiet) this.toast(`NEW PRIZE: ${p.title}!`); }
  }
  nextPrize() {   // the one you're closest to
    const f = this.facts(), part = p => Math.min(1, f[p.key] / p.goal); const p = PRIZES.filter(p => !this.has(p)).sort((a, b) => part(b) - part(a) || (a.goal - f[a.key]) - (b.goal - f[b.key]))[0];
    return p && { p, have: Math.min(f[p.key], p.goal) };
  }
  prizeNear() { const n = this.nextPrize(); return n ? n.p.near(n.have, n.p.goal) : ''; }
  prizeLine() { const n = this.nextPrize(); if (!n) return ''; const { p, have } = n; return p.unit ? `${p.name}: ${have.toLocaleString('en-US')} of ${p.goal.toLocaleString('en-US')} ${p.unit}` : `${p.name}: ${p.feat}`; }
  dress() {
    const w = this.worn; this.fx.theme((TRAILS[w.trail] || TRAILS.classic).cols); this.sfx.voice = w.toot; this.uni.wear(makeHat(w.hat), ...CFG.HAT, CFG.HAT_SIZE); this.uni.coat((COATS[w.coat] || COATS.classic).hex);
  }
  toast(text) { const d = document.createElement('b'); d.textContent = text; $('#prize').append(d); this.sfx.newBest(); setTimeout(() => d.remove(), 2800); }   // never stops play
  toybox(tab = this.toyTab || 'trail') {
    this.mode = 'toys'; this.toyTab = tab; document.body.dataset.mode = 'toys'; const f = this.facts();
    const cats = [['trail', 'Trails'], ['hat', 'Hats'], ['coat', 'Coats'], ['toot', 'Toots']];
    const gotAll = PRIZES.filter(p => this.has(p)).length;
    $('#tcnt').textContent = `${gotAll} / ${PRIZES.length}`;
    $('#ttabs').innerHTML = cats.map(([kind, label]) => {
      const list = PRIZES.filter(p => p.kind === kind), got = list.filter(p => this.has(p)).length;
      return `<button class="ttab${tab === kind ? ' on' : ''}" data-tab="${kind}">${label} <span>${got}/${list.length}</span></button>`;
    }).join('');
    for (const t of $('#ttabs').querySelectorAll('button')) t.onclick = () => this.toybox(t.dataset.tab);
    $('#toyrows').innerHTML = PRIZES.filter(p => p.kind === tab).map(p => {
      const mine = this.has(p), on = this.worn[p.kind] === p.id, have = p.goal ? Math.min(f[p.key] || 0, p.goal) : 1, pct = p.goal ? Math.round(have / p.goal * 100) : 100;
      const count = p.goal > 1 ? `<span class="tprog"><i style="width:${pct}%"></i></span><small>${have.toLocaleString('en-US')} / ${p.goal.toLocaleString('en-US')}</small>` : '';
      const badge = on ? '<span class="tbadge">ON</span>' : mine ? '' : '<span class="tbadge">LOCK</span>';
      return `<button class="toy${on ? ' on' : ''}" data-kind="${p.kind}" data-id="${p.id}" ${mine ? '' : 'disabled'}>${badge}<span class="tart">${toyArt(p.kind, p.id)}</span>${p.name}<small>${mine ? (on ? 'Wearing' : 'Tap to use') : p.feat}</small>${mine ? '' : count}</button>`;
    }).join('');
    for (const b of $('#toyrows').querySelectorAll('button')) b.onclick = () => {
      this.worn[b.dataset.kind] = b.dataset.id; store.set('wear', this.worn); this.dress(); this.sfx.init();
      this.sqV = 6; this.spin = 6.283;
      if (b.dataset.kind === 'trail' || b.dataset.kind === 'toot') { this.sfx.toot(1, 0.5); this.fx.puff(this.butt(), 16, { speed: 5.5, size: 0.34 }); }
      else { this.sfx.star(5); this.fx.star(new V3(this.x, this.y + 1.2, this.z), 10, { speed: 4.5, size: 0.7 }); }
      this.toybox(this.toyTab);
    };
    $('#trand').onclick = () => {
      for (const [kind] of cats) { const pool = PRIZES.filter(p => p.kind === kind && this.has(p)); this.worn[kind] = pool[Math.random() * pool.length | 0].id; }
      store.set('wear', this.worn); this.dress(); this.sfx.init(); this.sfx.toot(1.1, 0.5); this.sqV = 7; this.spin = 6.283;
      this.fx.puff(this.butt(), 18, { speed: 6, size: 0.36 }); this.fx.star(new V3(this.x, this.y + 1.2, this.z), 12, { speed: 5, size: 0.75 });
      this.toybox(this.toyTab);
    };
    $('#tback').onclick = () => this.title();
  }

  get W() { return innerWidth; }
  get H() { return innerHeight; }
  resize() { this.r.setSize(this.W, this.H, false); this.cam.aspect = this.W / this.H; this.cam.updateProjectionMatrix(); this.sky.u.uAspect.value = this.cam.aspect; }

  // ------------------------------------------------------------------ level setup
  load(n) {
    this.n = n; const L = this.L = n < 0 ? RUSH : LEVELS[n], st = STYLES[L.style];
    for (const e of this.foes || []) this.scrap(e);
    this.world.traverse(o => { if (o.geometry && o.geometry !== this.starGeo && !o.geometry.userData.shared) o.geometry.dispose(); }); this.world.clear(); this.due = new Set();
    this.fx.reset(); this.sky.setStyle(st); this.scene.fog = new THREE.Fog(st.deep, 46, 90);
    this.isles = L.islands.map((d, i) => { const o = makeIsland(d, st, n < 0 ? i + 91 : i + n * 17); o.i = i; this.world.add(o.mesh); return o; });
    this.foes = []; this.hazards = []; this.waves = [];
    for (const o of this.isles) {
      o.waves = L.islands[o.i].foes.split('/').filter(Boolean); o.foes = 0; this.wave(o);
      for (const [dx, dz] of o.thorns || []) { const m = makeThorn(); m.position.set(dx, 0, dz); o.mesh.add(m); this.hazards.push({ o, dx, dz, r: 0.75, h: 1.6 }); }
    }
    this.pads = (L.pads || []).map(([x, y, z]) => { const m = makePad(); this.world.add(m); return { x, y, z, y0: y, r: 1.6, m, sq: 0, pad: true }; });
    // star arcs show the way from island to island
    this.stars = []; const g = this.starMesh = new THREE.InstancedMesh(this.starGeo, this.starMat, 240); g.frustumCulled = false; this.world.add(g);
    for (let i = 0; !L.rush && i + 1 < this.isles.length; i++) {
      const a = this.isles[i], b = this.isles[i + 1], d = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / d, uz = (b.z - a.z) / d, from = a.r * 0.7, to = Math.max(from + 2, d - b.r * 0.7), k = Math.max(3, Math.round((to - from) / 1.3));
      // level at the height she flies, dipping only at the two ends
      for (let j = 0; j <= k; j++) { const q = lerp(from, to, j / k), x = a.x + ux * q, z = a.z + uz * q; this.stars.push({ x, ph: x, y: this.level(a, b, x, z) + 0.7 + CFG.CRUISE * Math.min(1, 0.5 + Math.min(j, k - j) * 0.3), z, v: 0, got: false, leg: i }); }
    }
    // island food, set toward the far sides so you have to move for it
    this.foods = [];
    for (const o of this.isles) [...o.food || ''].forEach((c, j) => {
      const prev = this.isles[o.i - 1] || o, d = o.r * 0.62, h = j % 2 ? 2.4 : 0.95, kind = FOOD[c];
      let a = Math.atan2(o.z - prev.z, o.x - prev.x) + [0.9, -1.2, 2.8][j % 3];
      for (let k = 0; k < 6 && (o.thorns || []).some(([tx, tz]) => Math.hypot(Math.cos(a) * d - tx, Math.sin(a) * d - tz) < 1.8); k++) a += 0.9;
      const m = makeFood(kind, h); this.world.add(m); this.foods.push({ o, kind, m, h, dx: Math.cos(a) * d, dz: Math.sin(a) * d, got: false });
    });
    this.beans = []; for (let i = 0; !L.rush && i + 1 < this.isles.length; i++) {
      const a = this.isles[i], b = this.isles[i + 1]; if (i % 2 && !b.move && !L.beans?.includes(i)) continue;
      const x = lerp(a.x, b.x, 0.5), z = lerp(a.z, b.z, 0.5), y = lerp(a.y, b.y, 0.5) + 3.1 + (n === 0 && i === 0 ? 0 : 1.4), m = makeBean(); m.position.set(x, y, z); this.world.add(m); this.beans.push({ x, y, z, m, got: false });
    }
    this.chainWas = this.stats.chain;   // the record to beat on this go
    Object.assign(this, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: Math.PI / 2, face: Math.PI / 2, spin: 0, sq: 0, sqV: 0, ground: this.isles[0], last: this.isles[0], gas: CFG.AIR_TOOTS, maxGas: CFG.AIR_TOOTS, dash: null, queue: null, go: null, held: null, hang: null, coast: false, drift: 0, flapT: 0, strikes: 0, chain: 0, chainBest: 0, chainO: null, ready: false,
      spicy: 0, magnet: 0, shield: false, shoved: false, hearts: CFG.HEARTS, safe: 0, score: 0, shown: 0, combo: 0, comboT: 0, maxCombo: 0, tier0: 0, hype: 0, fever: 0, kos: 0, clock: 0, tootT: 9, hurtT: 9, koT: 0, winT: 0, starN: 0, starT: 0, stop: 0, slow: 0 });
    document.body.classList.remove('fever', 'ready'); this.isles[0].saved = true; this.isles[0].paint = 0.01; this.camSnap = true; this.hint = n === 0 ? 'fly' : ''; this.cache = {};
    this.rush = L.rush ? { left: CFG.RUSH_S, t: 0, next: 1, gold: CFG.GOLD_FIRST, sec: 0, big: false, out: false } : null; document.body.classList.toggle('rush', !!L.rush); document.body.classList.remove('late');
    const fights = this.isles.filter(o => o.i && !L.islands[o.i].foes.includes('K'));   // where the golden gnome may turn up
    this.goldAt = L.rush ? null : n === 0 ? this.isles[3] : fights[Math.random() * fights.length | 0];
    if (L.rush) {   // colorful from the start, and a good first target right there
      for (const o of this.isles) { o.saved = true; o.paint = 40; }
      this.z = 1.5; for (const [i, dx, dz] of [[0, 3.6, 0.5], [0, -3.8, -1.5], [3, 0, 0]]) { const o = this.isles[i]; this.spawn('gnome', o, o.x + dx, o.z + dz).t = 3; }
    }
  }
  wave(o, pop) {
    const list = [...o.waves.shift() || '']; list.forEach((k, j) => {
      const a = j / list.length * 6.283 + 0.6 + o.i + o.waves.length, d = list.length > 1 ? o.r * 0.55 : k === 'K' ? 0 : 0.6, e = this.spawn(KIND[k], o, o.x + Math.cos(a) * d, o.z + Math.sin(a) * d, BIG.includes(k));
      if (pop) { e.born = this.time; e.t = 0.7 + j * 0.35; e.sq = -0.6; this.fx.puff(tmp.set(e.x, e.y + 0.4, e.z), 9, { cols: [0xffffff, 0xb5b1d8], size: 0.35 }); }
    });
  }
  spawn(kind, o, x, z, big = false) {
    const a = new Actor(kind), F = FOE[kind], s = big ? CFG.BIG_SCALE : 1, hp = big ? CFG.BIG_HP[kind] : F.hp; this.world.add(a.root); if (big) { a.root.scale.setScalar(s); a.tint(CFG.BIG_TINT); }
    const e = { kind, a, o, big, s, x, y: o.y + F.up, z, hx: x - o.x, hz: z - o.z, up: F.up, vx: 0, vy: 0, vz: 0, r: F.r * s, hp, max: hp, yaw: 0, st: 'idle', t: Math.random() * 1.5, born: -9, ph: Math.random() * 6, hot: false, flash: 0, sq: 0, dead: 0, spin: 0 };
    this.foes.push(e); o.foes++; return e;
  }
  unmark(e) { if (!e.mark) return; for (const m of [e.mark, e.bolt]) { this.world.remove(m); m.geometry.dispose(); m.material.dispose(); } e.mark = null; }   // a cloud's circle and bolt
  scrap(e) { this.unmark(e); e.ring?.material.dispose(); e.a.dispose(); this.world.remove(e.a.root); }   // a bad guy leaves for good: free what was made just for him
  start(n) {
    this.load(n); this.mode = 'play'; document.body.dataset.mode = 'play'; this.sfx.init(); this.music.start(); this.music.muffle(false); this.music.fever = false; this.music.level = 0; this.music.bpm = this.rush ? CFG.RUSH_BPM[0] : 120 + n * 5; this.banner(this.L.name, this.rush ? CFG.RUSH_S + ' seconds' : 'World ' + (n + 1));
  }

  // ------------------------------------------------------------------ controls: she goes where you point
  // this.go is where she is headed: { o, x, z } (measured from island o if there is one, so moving islands work),
  // plus alt and item for things up in the air, or { e } for a bad guy to chase. Tap or hold, same rule.
  down(px, py, id = 0) {
    this.sfx.init(); if (this.mode !== 'play' || (this.held && this.held.id !== id)) return;   // a second finger does nothing
    const T = this.resolve(px, py); this.held = { id, x: px, y: py, sx: px, sy: py, t: 0, drag: false, foe: !!T?.e }; if (T) this.command(T);
  }
  moveTo(px, py, id = 0) { const h = this.held; if (!h || h.id !== id) return; h.x = px; h.y = py; this.follow(0); }
  up(id = 0) {
    const h = this.held; if (h?.id !== id) return; this.held = null;
    if (h.drag && this.dash) this.queue = this.aimed(h.x, h.y) || this.queue;   // steered away mid-dash: go there after the blast
    else if (h.drag && (this.go ? !this.go.e : this.coast)) this.go = this.aimed(h.x, h.y) || this.go;   // letting go lands it like a tap, with the same help at the rim
    if (this.ground && this.go && !this.go.e && this.away(this.go) < CFG.STEP_OFF && !this.lift(this.go)) this.go = null;
  }
  press(px, py) { this.down(px, py, 'tap'); this.up('tap'); }   // a plain tap
  // while the press lasts, the target stays under the pointer (the camera moves too, so re-aim every step)
  follow(dt) {
    const h = this.held; if (!h || this.mode !== 'play') return; h.t += dt;
    if (!h.drag) { const moved = Math.hypot(h.x - h.sx, h.y - h.sy); if (!(h.foe ? moved > CFG.STEER_PX : moved > CFG.DRAG_PX || h.t > CFG.HOLD_S)) return; h.drag = true; }
    if (this.go?.e) this.go = null;
    if (this.dash || this.coast || (!this.ground && this.gas <= 0 && this.drift <= 0)) return;   // after a blast or a boing, steering picks up at the top
    const T = this.aimed(h.x, h.y, true); if (!T) return; this.go = T; if (this.ground && (this.away(T) > CFG.STEP_OFF || this.lift(T))) this.takeoff();
  }
  command(T) {   // a fresh tap
    if (T.e) return this.tapFoe(T.e);
    const a = this.ground || this.last; if (T.o && !T.o.pad && Math.abs(T.o.i - a.i) === 1) T.leg = Math.min(T.o.i, a.i);   // across a gap: follow that star trail
    this.setGo(T);
  }
  setGo(T) {
    if (this.dash) { this.queue = T; return; }
    if (!this.ground && this.gas <= 0 && this.drift <= 0) return this.pfft();
    this.go = T; this.coast = false; T.d0 = this.away(T);
    if (!this.ground) this.toot(); else if (T.d0 > 0.3 || (T.alt ?? this.y) - this.y > 0.5) this.takeoff(); else { this.go = null; this.sqV = 5; }
  }
  fly(x, z, y, o) { this.command(o ? { o, x: x - o.x, z: z - o.z } : { x, z }); }   // a tap on a spot in the world (Space and the tools)
  where(g) { return g.e ? { x: g.e.x, z: g.e.z } : g.o ? { x: g.o.x + g.x, z: g.o.z + g.z } : { x: g.x, z: g.z }; }
  lift(g) { return g.alt != null && g.alt - this.y > 0.5; }   // something up in the air above her
  away(g) { const T = this.where(g); return Math.hypot(T.x - this.x, T.z - this.z); }
  mid(e) { return FOE[e.kind].mid * e.s; }
  screen(x, y, z, px, py) { tmp.set(x, y, z).project(this.cam); return tmp.z > 1 ? 1e9 : Math.hypot((tmp.x + 1) / 2 * this.W - px, (1 - tmp.y) / 2 * this.H - py); }
  // what you point at is what you get, judged on screen: a bad guy first, then a star or snack, then ground, then open sky
  resolve(px, py) { const e = this.pick(px, py); return e ? { e } : this.aimed(px, py); }
  pick(px, py) {
    let best = null, bd = 1e9; const m = Math.max(CFG.TAP_PX, Math.min(this.W, this.H) * 0.075) * (this.touch ? 1.3 : 1);
    for (const e of this.foes) {
      if (e.dead) continue; const d = this.screen(e.x, e.y + this.mid(e), e.z, px, py), lim = m * (e.kind === 'king' ? 2.1 : e.kind === 'cloud' ? 1.35 : e.big ? 1.25 : 1);
      if (d < lim && d < bd) { bd = d; best = e; }
    }
    return best;
  }
  item(px, py, steering) {
    let best = null, bd = this.touch ? CFG.ITEM_TOUCH_PX : CFG.ITEM_PX;
    const near = (x, y, z) => { const d = this.screen(x, y, z, px, py); if (d >= bd) return false; bd = d; return true; };
    if (!steering) for (const s of this.stars) if (!s.got && !s.v && near(s.x, s.y, s.z)) best = { x: s.x, z: s.z, alt: s.y - 0.7, item: s };   // while steering, stars are swept up, not stopped at
    for (const b of this.beans) if (!b.got && near(b.x, b.y, b.z)) best = { x: b.x, z: b.z, alt: b.y - 0.7, item: b };
    for (const f of this.foods) if (!f.got && near(f.o.x + f.dx, f.o.y + f.h, f.o.z + f.dz)) best = { o: f.o, x: f.dx, z: f.dz, alt: f.o.y + f.h - 0.7, item: f };
    return best;
  }
  aimed(px, py, steering) {
    const it = this.item(px, py, steering); if (it) return it;
    const p = this.point(px, py, steering); if (!p) return null; const o = p.o; if (!o) return { x: p.x, z: p.z, y: p.y };
    let x = p.x - o.x, z = p.z - o.z; const d = Math.hypot(x, z), m = o.r * (o.pad ? 0.5 : 0.85); if (d > m && !steering) { x *= m / d; z *= m / d; } return { o, x, z };   // a tap lands just inside the rim
  }
  // a tap forgives a near miss of an island or pad; a held pointer is taken exactly, so it never pins her to a rim
  point(px, py, steering) {
    tmp.set(px / this.W * 2 - 1, 1 - py / this.H * 2, 0.5).unproject(this.cam).sub(this.cam.position).normalize(); const c = this.cam.position; let best = null, bt = 1e9;
    const at = y => { const t = (y - c.y) / tmp.y; return t > 0 ? { t, x: c.x + tmp.x * t, z: c.z + tmp.z * t, y } : null; };
    let near = null, ne = 1e9;
    for (const o of [...this.isles, ...this.pads]) {
      const p = at(o.y); if (!p) continue; const edge = Math.hypot(p.x - o.x, p.z - o.z) - o.r;
      if (edge < 0) { if (p.t < bt) { bt = p.t; best = { ...p, o }; } }   // dead on wins
      else if (!steering && edge < (o.pad || o === this.ground ? 0.9 : CFG.SNAP) && edge < ne) { ne = edge; near = { ...p, o }; }   // close counts, more so for the place you're headed
    }
    const sky = this.last.y + CFG.CRUISE + 0.7; if (steering && !best) {   // dragging off a rim: ease from ground height up to flying height, so the target never jumps
      let y = sky, e = 3; for (const o of this.isles) { const p = at(o.y), d = p ? Math.hypot(p.x - o.x, p.z - o.z) - o.r : 9; if (d < e) { e = Math.max(0, d); y = lerp(o.y, sky, e / 3); } } return at(y);
    }
    return best || near || at(sky);   // open sky: at the height her middle flies, so she shows up right under the pointer
  }
  // Space: the same as pressing at the mouse, or with no mouse on screen, do the sensible thing
  space() {
    if (this.held) return; this.sfx.init(); this.touch = false; if (this.hover) return this.down(this.hover.x, this.hover.y, 'key');
    const dist = e => Math.hypot(e.x - this.x, e.y - this.y, e.z - this.z), e = this.foes.filter(e => !e.dead && this.hittable(e) && this.inRange(e)).sort((a, b) => dist(a) - dist(b))[0];
    if (e) return this.tapFoe(e);
    if (this.rush) { const f = this.foes.filter(f => !f.dead).sort((a, b) => dist(a) - dist(b))[0]; if (f) this.tapFoe(f); return; }
    const goal = this.isles.find(o => !o.saved); if (!goal) return;
    const o = this.isles[this.last.i + Math.sign(goal.i - this.last.i)];
    const k = this.foes.find(f => !f.dead && f.kind === 'king' && f.o === o);
    if (k) { const a = Math.atan2(this.z - k.z, this.x - k.x) + 0.9; return this.fly(o.x + Math.cos(a) * o.r * 0.75, o.z + Math.sin(a) * o.r * 0.75, o.y, o); }
    this.fly(o.x, o.z, o.y, o);
  }
  hittable(e) { return this.fever > 0 || this.ready || e.kind !== 'king' || e.st === 'dizzy'; }   // everyone can be blasted, the King only while dizzy (or with a Fever blast)
  range() { return CFG.DASH_RANGE * (this.fever || this.ready ? 1.6 : 1); }   // Fever, or a Fever waiting to start, reaches farther
  inRange(e) { return Math.hypot(e.x - this.x, e.y + this.mid(e) - this.y - 0.7, e.z - this.z) <= this.range(); }
  // tap a bad guy from anywhere: she flies over and blasts by herself once she's close enough
  // at full hype Fever waits for you: your next tap on a bad guy carries it (fv), and it starts when that tap's dash does
  tapFoe(e) { this.attack(e, this.ready); }
  attack(e, fv) {
    if (this.dash) { this.queue = { e, fv }; return; }
    this.coast = false; const chase = { e, t: 0, fv };
    if (this.inRange(e)) return this.startDash(chase);
    if (!this.ground && this.gas <= 0 && this.drift <= 0) return this.pfft();
    this.go = chase; if (this.ground) this.takeoff(); else this.toot();
  }
  startDash(chase) { if (chase.fv && this.ready) this.startFever(); this.go = null; this.queue = null; this.hang = null; this.coast = false; this.dash = { e: chase.e, t: 0 }; this.ground = null; this.tootT = 0; this.sfx.toot(1.5, 0.35); this.fx.puff(this.butt(), 8, { speed: 3, size: 0.25 }); }
  butt() { const a = this.yaw + this.spin; return new V3(this.x - Math.sin(a) * 0.6, this.y + 0.75, this.z - Math.cos(a) * 0.6); }
  pfft() { this.sfx.empty(); this.fx.puff(this.butt(), 2, { size: 0.14, cols: [0xc1c494], speed: 1 }); this.fx.word(tmp.set(this.x, this.y + 1.6, this.z), 'pfft', 'dim', 18, 0.5); }
  // the kick off the ground: instant, so a click is felt on the very next frame
  takeoff() {
    const T = this.where(this.go), dx = T.x - this.x, dz = T.z - this.z, d = Math.hypot(dx, dz) || 1, s = Math.min(CFG.FLY, d * CFG.ARRIVE) * 0.45;
    this.ground = null; this.vx = dx / d * s; this.vz = dz / d * s; this.vy = clamp(3.5 + d * 0.8, 4.5, 8); this.toot();
  }
  toot() {
    const T = this.where(this.go), dx = T.x - this.x, dz = T.z - this.z; if (Math.hypot(dx, dz) > 0.3) this.face = Math.atan2(dx, dz); this.tootT = 0; this.sqV = 9; this.flapT = CFG.FLAP_S;
    this.fx.puff(this.butt(), 12, { dir: { x: -Math.sin(this.face), y: -0.7, z: -Math.cos(this.face) }, speed: 5, spread: 0.45, size: 0.3 }); this.sfx.toot(1 + (this.maxGas - this.gas) * 0.14, 0.4);
    for (const e of this.foes) if (e.hot && !e.dodged && this.safe <= 0 && Math.hypot(e.x - this.x, e.z - this.z) < (e.kind === 'cloud' ? 2 : 2.4) && Math.abs(e.y - this.y) < 5) this.dodge(e);
  }

  // ------------------------------------------------------------------ rewards
  tier() { let i = 0; while (i + 1 < CFG.COMBO_STEPS.length && this.combo >= CFG.COMBO_STEPS[i + 1]) i++; return i; }
  mult() { return CFG.COMBO_MULTS[this.tier()]; }
  addHype(v) {
    if (this.fever || this.ready || this.mode !== 'play') return; this.hype = Math.min(100, this.hype + v); if (this.hype < 100) return;
    this.ready = true; document.body.classList.add('ready'); this.sfx.ready(); this.fx.word(tmp.set(this.x, this.y + 3.4, this.z), 'NEXT TAP = FEVER!', 'fever', 40, 1.8);   // saved until you want it
  }
  unready() { this.ready = false; document.body.classList.remove('ready'); }
  stylish(hype) {
    this.combo++; this.comboT = CFG.COMBO_S; this.maxCombo = Math.max(this.maxCombo, this.combo); const t = this.tier();
    if (t > this.tier0) { this.sfx.comboUp(t); this.pulse('#mult'); } this.tier0 = t; this.music.level = t >= 3 ? 2 : t >= 1 ? 1 : 0; this.addHype(hype);
  }
  pts(base, p, text, cls, size) { const v = base * this.mult(); this.score += v; this.fx.word(p, text ? `${text} ${v}` : '+' + v, cls, size); }
  startFever() {
    this.unready(); this.fever = CFG.FEVER_S; this.sfx.feverStart(); this.music.fever = true; this.slow = 0.5; this.slowK = 0.3; this.gas = this.maxGas; this.trauma = 0.5; document.body.classList.add('fever');
    this.fx.word(tmp.set(this.x, this.y + 3, this.z), 'RAINBOW FEVER!', 'fever', 46, 1.6); this.fx.ring(new V3(this.x, this.y + 0.3, this.z), 12, 0xffffff, 0.7);
  }
  endFever() { this.fever = 0; this.hype = 0; this.music.fever = this.mode === 'win'; this.safe = Math.max(this.safe, 1); document.body.classList.remove('fever'); }
  dodge(e) { e.dodged = true; this.stylish(CFG.HYPE.dodge); this.pts(50, new V3(this.x, this.y + 1.8, this.z), 'CLOSE ONE!', 'gold', 26); this.sfx.closeCall(); this.slow = 0.28; this.slowK = 0.35; this.safe = Math.max(this.safe, 0.45); }

  // the payoff: spin, butt first, BLAST
  blast(e) {
    const dx = e.x - this.x, dz = e.z - this.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d; this.dash = null; this.yaw = this.face = Math.atan2(ux, uz); this.spin = Math.PI;
    const at = new V3(e.x, e.y + this.mid(e), e.z), hit = new V3(lerp(this.x, at.x, 0.6), at.y, lerp(this.z, at.z, 0.6)), king = e.kind === 'king';
    if (king && this.fever <= 0 && e.st !== 'dizzy') {   // the King's armor: clang, bounce off, no heart lost
      this.fx.burst(hit, 1.2); this.vx = -ux * 8; this.vz = -uz * 8; this.vy = 9; this.guard(this.near(2.5) || e.o); this.shoved = true; this.gas = Math.max(this.gas, 2); this.go = null; this.coast = true; this.drift = 0; this.safe = Math.max(this.safe, 0.6); this.trauma = 0.35; this.stop = 0.06;
      this.sfx.clang(); this.fx.word(at, 'CLANG! WAIT FOR DIZZY', 'gold', 28, 1.1); e.sq = 0.15; return;
    }
    if (e.hot && !king) { this.pts(75, new V3(at.x, at.y + 1.6, at.z), 'COUNTER!', 'fever', 32); this.sfx.closeCall(); this.addHype(CFG.HYPE.dodge); }   // caught mid-attack: extra points
    const big = this.fever > 0, hot = this.spicy > 0, splash = big ? 5.5 : CFG.SPLASH + (hot ? 1.7 : 0) + Math.min(CFG.CHAIN_SPLASH_CAP, CFG.CHAIN_SPLASH * this.chain), lvl = this.tier(), grp = { n: 0 }; let n = 0;
    for (const f of [...this.foes]) {
      if (f.dead) continue; const q = f === e ? 0 : Math.hypot(f.x - at.x, (f.y + this.mid(f) - at.y) * 0.7, f.z - at.z);
      if (f === e || (q < splash + f.r && f.kind !== 'king')) { n++; this.damage(f, big && f.kind !== 'king' ? 9 : hot ? 2 : 1, ux, uz, hot ? 1.45 : 1, grp); }
    }
    this.settle();
    if (n > 1) this.fx.word(tmp.set(at.x, at.y + 4.2, at.z), ['', '', 'DOUBLE!', 'TRIPLE!', 'QUAD!'][Math.min(n, 4)], 'fever', 38);
    const last = !this.rush && this.foes.every(f => f.dead || f.gold) && this.isles.every(o => !o.waves.length);
    this.stop = CFG.HITSTOP + lvl * 0.01 + (last ? 0.1 : 0); if (last) { this.slow = 0.7; this.slowK = 0.25; }
    this.trauma = Math.min(1, 0.45 + lvl * 0.08 + n * 0.08); this.kick.set(ux * 0.9, 0, uz * 0.9); this.fx.burst(hit, 1.9 + lvl * 0.15 + (big ? 0.8 : 0));
    this.fx.puff(hit, 34 + lvl * 8, { dir: { x: ux, y: 0.35, z: uz }, speed: 13, spread: 0.6, size: big ? 0.75 : 0.5, life: 0.7, drag: 4 }); this.fx.star(at, 10 + lvl * 3);
    this.fx.ring(new V3(at.x, Math.max(e.o.y + 0.08, at.y - 1), at.z), splash + 1.2, 0xffffff, 0.4); this.fx.ring(new V3(at.x, Math.max(e.o.y + 0.1, at.y - 0.9), at.z), splash * 0.75, RAINBOW[this.combo % 6], 0.55);
    if (hot) { this.fx.ring(new V3(at.x, Math.max(e.o.y + 0.14, at.y - 0.8), at.z), splash + 1.6, 0xff7a1a, 0.6); this.fx.ring(new V3(at.x, Math.max(e.o.y + 0.17, at.y - 0.7), at.z), splash, 0xfcb315, 0.5); this.fx.puff(hit, 30, { cols: FIRE, speed: 12, size: 0.6, life: 0.7 }); this.sfx.feverSmash(); this.addHype(CFG.HYPE.chili); }
    if (big) this.sfx.feverSmash(); this.sfx.mega(); this.sfx.bonk(); navigator.vibrate?.(18);
    if (e.big && e.dead) { this.stop += CFG.LAUNCH_STOP; this.trauma = 1; this.fx.word(tmp.set(at.x, at.y + 2.6, at.z), ['POP!', 'BONK!'][this.combo % 2], 'fever', 56, 1.3); }
    if (e.big && !e.dead) {   // juggle: a small hop back, then hang right beside him, ready for the next tap
      this.hang = { e, ux, uz, t: 0, next: null }; this.vx = -ux * CFG.HOP_BACK; this.vz = -uz * CFG.HOP_BACK; this.vy = CFG.HOP_UP; this.ground = null; this.coast = false;
    } else { this.vx = -ux * CFG.RECOIL_BACK; this.vz = -uz * CFG.RECOIL_BACK; this.vy = CFG.RECOIL_UP; this.guard(this.near(2.5) || e.o); this.coast = true; this.hang = null; }
    this.gas = this.maxGas; this.go = null; this.drift = 0; this.sqV = 14; this.tootT = 0; this.safe = Math.max(this.safe, 0.35);
    if (this.hint === 'fly' || this.hint === 'hit') this.hint = 'gap';
  }
  damage(e, n, ux, uz, push = 1, grp = { n: 0 }) {
    if (e.gold) return this.caught(e, ux, uz, push, grp);
    const F = FOE[e.kind], p = new V3(e.x, e.y + this.mid(e) + 0.9, e.z); e.hp -= n; e.flash = 1; e.sq = 0.4;
    if (e.hp > 0) { this.stylish(CFG.HYPE.foe * 0.5); if (e.big) { this.score += CFG.JUGGLE_PTS; this.fx.word(p, '+' + CFG.JUGGLE_PTS, 'gold', 20); this.pop(e, ux, uz); } else this.pts(40, p, '', 'gold', 24); if (e.kind === 'king') { e.beat = (e.beat || 0) + 1; if (e.beat >= 5) { e.beat = 0; e.st = 'idle'; e.t = 0.8; this.fx.word(tmp.set(e.x, e.y + 5, e.z), 'ENOUGH!', 'bad', 40, 1); } } if (e.kind === 'cloud') { e.vx = ux * 7 * push; e.vz = uz * 7 * push; e.st = 'dizzy'; e.t = CFG.DIZZY_S; e.hot = false; } return; }
    this.stylish(CFG.HYPE.foe); this.link(e); this.pts(F.pts * (e.big ? e.max : 1), new V3(p.x, p.y + (e.kind === 'king' ? 3.4 : 2.5), p.z), F.words[this.combo % F.words.length], 'gold', e.kind === 'king' ? 54 : 24 + this.tier() * 3);
    e.dead = 0.001; e.hot = false; e.spin = (Math.random() < 0.5 ? -1 : 1) * 15; e.o.foes--; if (e.big) this.bump('grumps');
    if (e.kind === 'king') { e.vx = ux * 17 * push; e.vz = uz * 13 * push - 3; e.vy = 13 * push; }   // the King just flies off
    else { e.ball = { grp, hit: new Set() }; e.vx = ux * CFG.BALL_SPEED * push; e.vz = uz * CFG.BALL_SPEED * push; e.vy = CFG.BALL_UP; }   // everyone else is a bowling ball now
    this.unmark(e);
    if (e.kind === 'king') for (const f of this.foes) if (!f.dead) this.damage(f, 9, ux, uz, 1, grp);
    this.due.add(e.o);   // looked at in settle(), once every point for this hit is in
  }
  settle() { for (const o of this.due) { this.due.delete(o); this.check(o); } }
  // the air chain counts knock-outs only: each one pays more, and a new island mid chain is a RELAY
  link(e) {
    const k = this.chain++; this.chainBest = Math.max(this.chainBest, this.chain); if (this.chain > this.stats.chain) this.bump('chain', this.chain - this.stats.chain);
    if (k) {
      this.score += CFG.CHAIN_PTS * Math.min(k, CFG.CHAIN_PTS_CAP) * this.mult(); this.pulse('#chain');
      if (e.o !== this.chainO) { this.stylish(CFG.HYPE.relay); this.pts(CFG.RELAY_PTS, new V3(e.x, e.y + this.mid(e) + 3, e.z), 'RELAY!', 'fever', 36); this.sfx.closeCall(); }
    }
    this.chainO = e.o;
  }
  // a flying bad guy: bend a little toward a live one ahead, and knock over whatever he touches
  roll(b, dt) {
    const sp = Math.hypot(b.vx, b.vz) || 1, by = b.y + this.mid(b), cone = Math.cos(CFG.BALL_CONE * Math.PI / 180); let best = null, bd = 1e9;
    for (const f of this.foes) {
      if (f.dead || f.kind === 'king' || this.time - f.born < CFG.BALL_GRACE || b.ball.hit.has(f)) continue;
      const dx = f.x - b.x, dz = f.z - b.z, d = Math.hypot(dx, dz);
      if (d < b.r + f.r + CFG.BALL_R && Math.abs(f.y + this.mid(f) - by) < CFG.BALL_TALL) { b.ball.hit.add(f); this.knockOver(b, f, b.vx / sp, b.vz / sp); }
      else if (d < bd && (dx * b.vx + dz * b.vz) / ((d || 1) * sp) > cone) { bd = d; best = f; }
    }
    if (!best) return; const a = Math.atan2(b.vx, b.vz), turn = clamp(angDiff(a, Math.atan2(best.x - b.x, best.z - b.z)), -CFG.BALL_TURN * dt, CFG.BALL_TURN * dt);
    b.vx = Math.sin(a + turn) * sp; b.vz = Math.cos(a + turn) * sp; if (bd < 8) b.vy += ((best.y + this.mid(best) - by) * 6 - b.vy) * ease(4, dt);
  }
  knockOver(b, f, ux, uz) {
    const grp = b.ball.grp, at = new V3(f.x, f.y + this.mid(f) + 2, f.z); this.damage(f, b.big ? f.hp : 1, ux, uz, 1, grp); this.fx.burst(tmp.set(f.x, f.y + this.mid(f), f.z), 1.3); this.trauma = Math.max(this.trauma, 0.4);
    if (!f.dead) return this.sfx.strike(1);
    const n = ++grp.n; this.strikes++; this.bump('strikes'); this.stylish(CFG.HYPE.strike); this.sfx.strike(n); this.pts(CFG.STRIKE_PTS * n, at, STRIKES[Math.min(n, 4)], 'fever', 28 + n * 4);
    this.settle();   // after the strike points, so a world won by a ball keeps them
  }
  endChain() {   // she touched ground (or the fight is over): a good chain pays out
    const n = this.chain; this.chain = 0; if (n < CFG.CHAIN_SUM) return; const v = CFG.CHAIN_END * n; this.score += v; this.sfx.ready(); this.fx.word(tmp.set(this.x, this.y + 3.4, this.z), `CHAIN ${n}! +${v}`, 'gold', 36, 1.4);
  }
  pop(e, ux, uz) {   // a Big Grump takes a hit: up he goes (a bat hit low in his swoop starts below home, h under 0, and still floats past it)
    const h = e.y - e.o.y - e.o.dip - e.up; e.st = 'pop'; e.hot = false; e.vy = Math.sqrt(2 * CFG.POP_G * Math.max(0.35, CFG.POP_H - h)); e.vx = ux * CFG.POP_PUSH; e.vz = uz * CFG.POP_PUSH; e.sq = 0.75;
    this.fx.star(tmp.set(e.x, e.y + this.mid(e), e.z), 4, { speed: 5, size: 0.8 }); this.sfx.juggle(e.max - e.hp);
  }
  check(o) {
    if (o.saved || o.foes > 0) return; if (o.waves.length) { this.wave(o, true); this.sfx.tell(); return; } o.saved = true; o.paint = 0.01; this.bump('saved'); this.score += 200; this.sfx.bloom(); this.pulse('#isles');
    this.fx.star(new V3(o.x, o.y + 1.5, o.z), 14, { speed: 5 }); this.fx.word(tmp.set(o.x, o.y, o.z + o.r + 0.6), 'ISLAND SAVED +200', '', 26, 1.5); if (this.isles.every(i => i.saved)) this.win();
  }
  hurt(text) {
    if (this.safe > 0 || this.fever || this.mode !== 'play') return;
    if (this.shield) {   // the marshmallow takes it: no heart lost, combo kept
      this.shield = false; this.safe = CFG.HURT_SAFE; this.trauma = 0.35; this.stop = 0.06; this.sfx.pop(); const p = new V3(this.x, this.y + 0.9, this.z);
      this.fx.word(tmp.set(p.x, p.y + 2.2, p.z), 'BUBBLE POP!', '', 34); this.fx.puff(p, 18, { cols: [0xffffff, 0xa7d4e4, 0xf9c1ce], size: 0.28, speed: 8 }); this.fx.ring(p, 3, 0xbfefff, 0.45); return;
    }
    this.hearts--; this.safe = CFG.HURT_SAFE; this.hurtT = 0; this.dash = null; this.queue = null; this.go = this.hang = null; this.trauma = 0.7; this.stop = 0.09; this.combo = 0; this.tier0 = 0; this.music.level = 0; this.sfx.crash(); navigator.vibrate?.(60); this.pulse('#hearts');
    this.fx.word(new V3(this.x, this.y + 3.1, this.z), text, 'bad', 34); this.fx.puff(new V3(this.x, this.y + 0.8, this.z), 10, { cols: [0xffffff, 0xf27291], size: 0.3, speed: 6 }); if (this.hearts <= 0) this.ko();
  }
  knock(x, z, p = 9) { if (Math.hypot(this.x - x, this.z - z) < 0.1) { const a = Math.atan2(this.last.z - z, this.last.x - x); x -= Math.cos(a); z -= Math.sin(a); }   // dead center: push toward the middle of the island
    const d = Math.hypot(this.x - x, this.z - z) || 1; this.vx = (this.x - x) / d * p; this.vz = (this.z - z) / d * p; this.vy = 9; this.ground = null; this.guard(this.near(2.5)); this.shoved = true; this.gas = Math.max(this.gas, 2); this.go = this.hang = null; this.coast = true; this.drift = 0; }
  // the closest island, if its rim is within `slack`
  near(slack) { let best = null, bd = slack; for (const o of this.isles) { const d = Math.hypot(this.x - o.x, this.z - o.z) - o.r; if (d < bd) { bd = d; best = o; } } return best; }
  // A shove never throws you off the island you're fighting on: trim it so you come down on the grass.
  guard(o) {
    if (!o) return; const T = (this.vy + Math.sqrt(this.vy * this.vy + 2 * CFG.GRAV * Math.max(0, this.y - o.y))) / CFG.GRAV; if (T < 0.05) return;
    const lx = this.x + this.vx * T - o.x, lz = this.z + this.vz * T - o.z, d = Math.hypot(lx, lz), m = o.r * 0.85; if (d <= m) return;
    this.vx = (o.x + lx / d * m - this.x) / T; this.vz = (o.z + lz / d * m - this.z) / T;
  }
  eat(f) {
    f.got = true; f.m.visible = false; const at = new V3(f.o.x + f.dx, f.o.y + f.o.dip + f.h, f.o.z + f.dz), col = FOOD_COLORS[f.kind];
    let word = FOOD_WORD[f.kind];
    if (f.kind === 'chili') { this.spicy = CFG.SPICY_S; this.sfx.chili(); this.fx.puff(at, 16, { cols: FIRE, size: 0.35, speed: 7 }); }
    else if (f.kind === 'donut') { this.magnet = CFG.MAGNET_S; this.gas = this.maxGas; if (this.hearts < CFG.HEARTS) { this.hearts++; this.pulse('#hearts'); } this.sfx.magnet(); this.pulse('#gas'); }
    else if (this.shield) { if (this.hearts < CFG.HEARTS) { this.hearts++; this.pulse('#hearts'); } else this.addHype(15); this.sfx.shield(); word = 'BUBBLE BOOST!'; }
    else { this.shield = true; this.sfx.shield(); }
    this.score += 50 * this.mult(); this.bump('snacks'); this.fx.word(tmp.set(at.x, at.y + 2, at.z), word, f.kind === 'mallow' ? '' : 'gold', 38, 1.3); this.fx.star(at, 10, { speed: 5 }); this.fx.ring(at, 3.2, col, 0.5);
  }
  ko() { if (this.rush) { this.rush.out = true; return this.rushOver(); } this.mode = 'ko'; this.chain = 0; this.go = this.held = this.hang = null; this.kos++; this.koT = 0; this.music.muffle(true); setTimeout(() => this.card('ko'), 650); }
  // Keep every island you saved. Being knocked out only costs your combo and a star.
  revive() {
    if (this.mode !== 'ko') return; this.mode = 'play'; document.body.dataset.mode = 'play'; this.hearts = CFG.HEARTS; this.spicy = this.magnet = 0; this.shield = false; this.music.muffle(false); this.respawn(); this.safe = 2.5; this.waves = [];
    for (const f of this.foods) if (!f.o.saved) { f.got = false; f.m.visible = true; }
    for (const e of this.foes) if (!e.dead && e.st !== 'dizzy') { e.hot = false; e.st = 'idle'; e.t = 1.5; }
  }
  respawn() { const o = this.last; this.shoved = false; this.x = o.x; this.z = o.z; this.y = o.y + 7; this.vx = this.vz = 0; this.vy = -2; this.ground = null; this.dash = null; this.queue = null; this.go = this.held = this.hang = null; this.coast = false; this.drift = 0; this.chain = 0; this.gas = this.maxGas; this.fx.trail.length = 0; }
  win() {
    for (const e of this.foes) if (e.gold && !e.dead) { e.dead = 0.001; e.vx = e.vz = 0; e.vy = 10; e.spin = 6; }
    this.endChain(); this.unready(); this.mode = 'win'; this.go = this.held = this.hang = null; this.winT = 0; this.spicy = this.magnet = 0; this.shield = false; if (this.fever) this.endFever(); this.music.fever = true; const t = this.clock, n = this.n, b = this.best[n] || { score: 0, stars: 0 };
    this.stars3 = 1 + (this.kos === 0 ? 1 : 0) + (this.maxCombo >= 7 && t <= this.L.par ? 1 : 0);
    this.newBest = this.score > b.score; this.best0 = b.score; this.best[n] = { score: Math.max(b.score, this.score), stars: Math.max(b.stars, this.stars3) }; store.set('best', this.best); this.open = Math.max(this.open, Math.min(n + 1, LEVELS.length - 1)); store.set('open', this.open); this.checkPrizes();
    setTimeout(() => { if (this.mode !== 'win' || this.n !== n) return; if (this.newBest) this.sfx.newBest(); this.card('win'); }, 2300);
  }

  // ------------------------------------------------------------------ Gnome Rush
  rushStep(dt) {
    const R = this.rush; R.t += dt; R.left -= dt; if (R.left <= 0) { R.left = 0; return this.rushOver(); }
    const u = clamp(R.t / CFG.RUSH_S, 0, 1), live = this.foes.filter(f => !f.dead && !f.gold);
    if ((R.gold -= dt) <= 0) { R.gold = CFG.GOLD_EVERY; this.goldGnome(this.isles[Math.random() * this.isles.length | 0]); }
    if ((R.next -= dt) <= 0 || !live.length) { R.next = lerp(...CFG.RUSH_GAP, u); if (live.length < Math.round(lerp(...CFG.RUSH_ALIVE, u))) this.rushSpawn(live); }
    const sec = Math.ceil(R.left); if (sec !== R.sec) { R.sec = sec; const late = sec <= CFG.RUSH_LATE; document.body.classList.toggle('late', late); this.music.bpm = CFG.RUSH_BPM[+late]; if (late) { this.pulse('#isles'); this.sfx.tick(sec); } this.checkPrizes(); }
  }
  rushSpawn(live) {   // the mix gets harder: gnomes, then bats, then Big Grumps, then a cloud
    const R = this.rush, t = R.t, pool = t < 8 ? 'g' : t < 18 ? 'ggb' : t < 28 ? 'ggbbGB' : 'ggbGBc';
    for (let n = live.length <= 1 ? 2 : 1; n > 0; n--) {
      let k = pool[Math.random() * pool.length | 0]; if (!R.big && t > 12) { R.big = true; k = 'G'; } if (k === 'c' && this.foes.some(f => f.kind === 'cloud' && !f.dead)) k = 'g';
      const o = this.isles[Math.random() < 0.55 ? 0 : 1 + (Math.random() * (this.isles.length - 1) | 0)]; let x, z, tries = 0;
      do { const a = Math.random() * 6.283, d = Math.random() * o.r * 0.65; x = o.x + Math.cos(a) * d; z = o.z + Math.sin(a) * d; } while (Math.hypot(x - this.x, z - this.z) < 3 && ++tries < 8);
      const e = this.spawn(KIND[k], o, x, z, BIG.includes(k)); e.born = this.time; e.t = 1.2 + Math.random(); e.sq = -0.6; this.fx.puff(tmp.set(e.x, e.y + 0.4, e.z), 9, { cols: [0xffffff, 0xb5b1d8], size: 0.35 });
    }
  }
  // time up or out of hearts: keep the records, then the card. No revive in the arena.
  rushOver() {
    if (this.mode !== 'play') return; this.endChain(); if (this.fever) this.endFever(); this.unready(); this.mode = 'over'; this.go = this.held = this.hang = this.dash = this.queue = null; this.spicy = this.magnet = 0; this.shield = false; this.music.muffle(true); this.sfx.bloom();
    const was = this.was = this.rushRecord(); this.newBest = this.score > was.score;
    this.rushRec = { score: Math.max(was.score, this.score), chain: Math.max(was.chain, this.chainBest), strikes: Math.max(was.strikes, this.strikes), plays: was.plays + 1 };
    store.set('rush', this.rushRec); this.checkPrizes();
    setTimeout(() => { if (this.mode !== 'over') return; if (this.newBest) this.sfx.newBest(); this.card('over'); }, CFG.CARD_MS);
  }
  rushRecord() { return this.rushRec; }
  goldGnome(o) {
    const a = Math.random() * 6.283, e = this.spawn('gnome', o, o.x + Math.cos(a) * o.r * 0.6, o.z + Math.sin(a) * o.r * 0.6);
    o.foes--; e.gold = { left: CFG.GOLD_S, a, way: Math.random() < 0.5 ? -1 : 1 }; e.born = this.time; e.s = CFG.GOLD_SIZE; e.r *= e.s; e.a.root.scale.setScalar(e.s); e.a.gild();   // he never counts toward saving the island
    e.ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.98, 48, 1), new THREE.MeshBasicMaterial({ color: 0xfff200, side: THREE.DoubleSide, depthWrite: false })); e.ring.position.y = 0.09; e.a.root.add(e.ring);
    this.sfx.golden(); this.fx.star(tmp.set(e.x, e.y + 1, e.z), 8, { speed: 5 }); this.fx.word(tmp.set(e.x, e.y + 2.6, e.z), 'GOLDEN GNOME!', 'gold', 30, 1.3);
  }
  goldRun(e, dt) {   // he only runs: never hurts, and leaves with no penalty
    const g = e.gold, o = e.o, r = o.r * 0.6; e.hot = false; g.left -= dt;
    if (g.left <= 0) { g.left = 0; e.dead = 0.001; e.vx = Math.cos(g.a) * 8; e.vz = Math.sin(g.a) * 8; e.vy = 10; e.spin = 6; this.fx.word(tmp.set(e.x, e.y + 2.6, e.z), 'He got away!', 'dim', 28, 1.4); return; }
    g.a += g.way * CFG.GOLD_SPEED / r * dt; e.x = o.x + Math.cos(g.a) * r; e.z = o.z + Math.sin(g.a) * r; e.y = o.y + o.dip + Math.abs(Math.sin(e.ph * 12)) * 0.2; e.yaw = Math.atan2(-Math.sin(g.a) * g.way, Math.cos(g.a) * g.way);
  }
  caught(e, ux, uz, push, grp) {
    const at = new V3(e.x, e.y + this.mid(e), e.z); e.hp = 0; e.flash = 1; e.dead = 0.001; e.spin = 15; e.ball = { grp, hit: new Set() }; e.vx = ux * CFG.BALL_SPEED * push; e.vz = uz * CFG.BALL_SPEED * push; e.vy = CFG.BALL_UP;
    this.stylish(CFG.HYPE.foe); this.pts(CFG.GOLD_PTS, new V3(at.x, at.y + 2.4, at.z), 'GOLDEN!', 'fever', 42); this.bump('gold'); this.sfx.golden(); this.sfx.newBest();
    this.fx.star(at, 36, { speed: 10, cols: [0xffdd00, 0xfcb315, 0xffffff] }); this.fx.ring(at, 4, 0xffdd00, 0.6);
    if (this.rush) { this.rush.left += CFG.GOLD_BONUS_S; this.fx.word(tmp.set(at.x, at.y + 4.2, at.z), '+' + CFG.GOLD_BONUS_S + ' seconds', 'gold', 30, 1.2); this.pulse('#isles'); }
  }
  pace() { return this.rush ? lerp(...CFG.RUSH_PACE, clamp(this.rush.t / CFG.RUSH_S, 0, 1)) : CFG.PACE[this.n]; }

  // ------------------------------------------------------------------ simulation (small fixed steps, no drawing in here)
  step(dt) {
    this.time += dt; const play = this.mode === 'play'; if (play) this.clock += dt;
    for (const o of this.isles) {
      if (o.move) { const [ax, d, s] = o.move, p = o.home[ax] + Math.sin(this.time / s * 6.283) * d, dv = p - o[ax]; o[ax] = p; if (this.ground === o) this[ax] += dv; else if (this.go?.o === o) this[ax] += dv * clamp((6 - this.away(this.go)) / 4, 0, 1);   // closing in on a moving island: drift along with it
        for (const e of this.foes) if (e.o === o && !e.dead) e[ax] += dv; }
      o.dipV += (-o.dip * 90 - o.dipV * 9) * dt; o.dip += o.dipV * dt; if (o.paint > 0 && o.paint < 30) o.paint += dt * (5 + o.paint * 1.2);
    }
    for (const p of this.pads) { p.sq *= Math.exp(-6 * dt); p.y = p.y0 + Math.sin(this.time * 1.4 + p.x) * 0.2; }
    this.player(dt); for (const e of [...this.foes]) this.foe(e, dt);
    if (this.foes.some(e => e.dead > 1.6)) this.foes = this.foes.filter(e => { if (e.dead > 1.6) this.scrap(e); return e.dead <= 1.6; });
    for (const w of this.waves) {
      w.r += w.v * dt; const d = Math.hypot(this.x - w.x, this.z - w.z); if (w.hit || !play || Math.abs(d - w.r) > 0.55) continue; w.hit = true;
      if (this.ground) { if (this.safe <= 0 && !this.fever) { this.hurt('QUAKE!'); this.knock(w.x, w.z); } } else if (this.y - w.y < 5 && !this.dash) { this.stylish(CFG.HYPE.dodge); this.pts(50, new V3(this.x, this.y + 1.8, this.z), 'JUMPED IT!', 'gold', 24); }
    }
    this.waves = this.waves.filter(w => w.r < w.max);
    if (play) {
      this.spicy = Math.max(0, this.spicy - dt); this.magnet = Math.max(0, this.magnet - dt);
      const pull = this.magnet > 0 ? CFG.MAGNET_BIG : this.ground ? 0 : CFG.MAGNET;
      for (const s of this.stars) {
        if (s.got) continue; let dx = s.x - this.x, dy = s.y - this.y - 0.7, dz = s.z - this.z; const d = Math.hypot(dx, dy, dz);
        if (!s.v && d < pull) s.v = 6;
        if (s.v) { s.v += 90 * dt; const k = 1 - Math.min(s.v * dt, d) / (d || 1); dx *= k; dy *= k; dz *= k; s.x = this.x + dx; s.y = this.y + 0.7 + dy; s.z = this.z + dz; }   // caught: it zips to you
        if (dx * dx + dy * dy * 0.6 + dz * dz > CFG.STAR_GRAB * CFG.STAR_GRAB) continue;
        s.got = true; this.starN = this.time - this.starT < 0.8 ? this.starN + 1 : 0; this.starT = this.time; this.score += 10 * this.mult(); this.sfx.star(this.starN); this.fx.star(tmp.set(s.x, s.y, s.z), 3, { speed: 3, size: 0.5, life: 0.4 }); this.addHype(CFG.HYPE.star);
        if (!this.stars.some(q => q.leg === s.leg && !q.got)) { this.score += 100; this.sfx.ready(); this.fx.word(tmp.set(s.x, s.y + 1.4, s.z), 'ALL STARS! +100', 'gold', 30, 1.2); }
      }
      for (const f of this.foods) {
        if (!f.got && Math.hypot(f.o.x + f.dx - this.x, f.o.z + f.dz - this.z) < 1.4 && Math.abs(f.o.y + f.h - this.y - 0.7) < 1.5) this.eat(f);
      }
      for (const b of this.beans) {
        if (b.got || Math.hypot(b.x - this.x, (b.y - this.y - 0.7) * 0.8, b.z - this.z) > 1.35) continue; b.got = true; b.m.visible = false; const up = this.maxGas < CFG.MAX_TOOTS; if (up) this.maxGas++; this.gas = this.maxGas;
        this.sfx.boing(); this.sfx.star(6); this.fx.star(tmp.set(b.x, b.y, b.z), 10, { speed: 5 }); this.fx.puff(tmp, 10, { cols: [0x87c540, 0xd5e88f], size: 0.3, speed: 5 }); this.pts(up ? 50 : 150, new V3(b.x, b.y + 1.2, b.z), up ? '+1 TOOT!' : 'FULL TANK!', 'gold', 30); this.pulse('#gas'); this.addHype(CFG.HYPE.bounce);
      }
      // the combo clock only runs while you stand still on the ground, so staying in the air is the way to keep it
      if (this.combo && this.ground) { this.comboT -= dt; if (this.comboT <= 0) { if (this.combo > 1) this.sfx.comboLost(); this.combo = 0; this.tier0 = 0; this.music.level = 0; } }
      if (this.fever) { this.fever -= dt; if (this.fever <= 0) this.endFever(); }
      // flown past a hint: move on instead of leaving it behind
      if (this.hint === 'fly' || this.hint === 'hit') { const o = this.isles[1], d = this.x - o.x; if (d > o.r + 1) this.hint = 'gap'; else if (d > -o.r) this.hint = 'hit'; }
      // the last hint waits for the first time she is out over the sky
      if (this.hint === 'gap' && !this.ground && !this.dash && !this.isles.some(o => Math.hypot(this.x - o.x, this.z - o.z) < o.r)) { this.hint = 'hold'; this.hintT = 3.5; }
      if (this.hint === 'hold' && ((this.hintT -= dt) <= 0 || (this.held?.drag && this.held.t > 0.8))) this.hint = '';
      const G = this.goldAt; if (G && Math.hypot(this.x - G.x, this.z - G.z) < G.r + 1.5) { this.goldAt = null; this.goldGnome(G); }   // he turns up as you get there
      if (this.rush && this.mode === 'play') this.rushStep(dt);
    }
    this.fx.step(dt);
  }
  player(dt) {
    this.safe -= dt; this.tootT += dt; this.hurtT += dt; this.sqV += (-this.sq * 260 - this.sqV * 15) * dt; this.sq += this.sqV * dt; this.spin *= Math.exp(-7 * dt); if (Math.abs(this.spin) < 0.02) this.spin = 0;
    if (this.mode === 'ko') { this.koT += dt; this.vy -= CFG.GRAV * dt; this.y += this.vy * dt; this.x += this.vx * dt; this.z += this.vz * dt; return; }
    if (this.dash) {
      const { e } = this.dash; this.dash.t += dt; if (e.dead || this.dash.t > 0.9) { this.dash = null; this.vy = 4; return; }
      const dx = e.x - this.x, dy = e.y + this.mid(e) - 0.75 - this.y, dz = e.z - this.z, d = Math.hypot(dx, dy, dz) || 0.01, reach = e.r + 0.75, s = Math.min(CFG.DASH_SPEED * (1 + Math.min(CFG.CHAIN_SPEED_CAP, CFG.CHAIN_SPEED * this.chain)) * dt, Math.max(0, d - reach));
      this.yaw = this.face = Math.atan2(dx, dz); this.x += dx / d * s; this.y += dy / d * s; this.z += dz / d * s; this.fx.trailStep(this.butt(), 1.1, dt);
      if (d - s <= reach + 0.02) {
        this.blast(e); const q = this.queue; this.queue = null; if (this.mode !== 'play') return;
        if (q && !this.held?.drag) { if (!q.e) this.setGo(q); else if (!q.e.dead) { if (this.hang) this.hang.next = q; else this.attack(q.e, q.fv); } }   // beside a Big Grump it waits for the hop
      }
      return;
    }
    this.yaw += angDiff(this.yaw, this.face) * ease(12, dt);
    if (this.coast && this.vy <= 0) this.coast = false;
    this.follow(dt);
    if (this.hang) { if (this.go) this.hang = null; else return this.hanging(dt); }
    let g = this.go;
    if (g?.e) { g.t += dt; if (g.e.dead || g.t > CFG.CHASE_S) g = this.go = null; else if (!this.coast && this.inRange(g.e)) return this.startDash(g); }
    if (g?.item?.got) { const T = this.where(g), o = this.isles.find(o => Math.hypot(T.x - o.x, T.z - o.z) < o.r); g = this.go = o ? { o, x: T.x - o.x, z: T.z - o.z } : { x: T.x, z: T.z }; }   // grabbed it: settle there
    if (g && !g.o && !g.e && !this.held && !this.ground && this.gas > 0 && this.away(g) < 0.6 && (g.idle = (g.idle || 0) + dt) > CFG.HOME_S) {   // hovering with nobody steering: float back to the closest island
      const o = this.near(1e9), q = Math.hypot(this.x - o.x, this.z - o.z) || 1; g = this.go = { o, x: (this.x - o.x) / q * o.r * 0.7, z: (this.z - o.z) / q * o.r * 0.7 };
    }
    if (this.ground && g && !this.coast) { if (this.away(g) > (this.held ? CFG.STEP_OFF : 0.3) || this.lift(g)) this.takeoff(); else if (!g.e && !this.held) g = this.go = null; }
    if (this.ground) {
      const o = this.ground, f = Math.exp(-10 * dt); this.y = o.y + o.dip; this.vx *= f; this.vz *= f; this.x += this.vx * dt; this.z += this.vz * dt; this.fx.trailStep(this.butt(), 0, dt);
      const d = Math.hypot(this.x - o.x, this.z - o.z), m = o.r * 0.9; if (d > m) { const k = (m + (d - m) * Math.exp(-11 * dt)) / d; this.x = o.x + (this.x - o.x) * k; this.z = o.z + (this.z - o.z) * k; }   // ease in from the rim
    } else {
      if (g && !this.coast && (this.gas > 0 || this.drift > 0)) this.steer(dt); else this.fall(dt);
      // shoved out over nothing with an empty tank: one free toot to get home
      if (!this.ground && this.shoved && this.gas <= 0 && this.vy < 0 && this.mode === 'play' && !this.isles.some(o => Math.hypot(this.x - o.x, this.z - o.z) < o.r + CFG.EDGE)) {
        this.shoved = false; this.gas = 1; this.drift = 0; this.sfx.ready(); this.fx.word(tmp.set(this.x, this.y + 2.6, this.z), 'EMERGENCY TOOT!', 'gold', 30, 1.1);
      }
      if (this.y < this.last.y - 9) { if (this.mode === 'play' && !this.fever) { this.safe = 0; this.hurt('SPLOOSH!'); } if (this.mode !== 'ko' && this.mode !== 'over') this.respawn(); }   // no way back once the run is over
    }
    if (this.chain && this.ground && !this.dash) this.endChain();   // landing ends the chain
    if (this.safe <= 0 && this.mode === 'play') for (const t of this.hazards) { const tx = t.o.x + t.dx, tz = t.o.z + t.dz; if (Math.hypot(this.x - tx, this.z - tz) < t.r + 0.3 && this.y - t.o.y < t.h && this.y > t.o.y - 1) this.thorn(tx, tz); }
  }
  hanging(dt) {   // beside a popped Big Grump: she follows him through the air, gas full, until he lands or you tap
    const h = this.hang, e = h.e; h.t += dt;
    if (h.next && h.t > CFG.HOP_S) { const n = h.next; h.next = null; if (!n.e.dead) return this.attack(n.e, n.fv); }
    if (e.dead || e.st !== 'pop' || h.t > CFG.HANG_S) { this.hang = null; this.vx *= 0.3; this.vz *= 0.3; return; }
    const o = e.o, gap = e.r + CFG.HANG_D; let tx = e.x - h.ux * gap, tz = e.z - h.uz * gap; const d = Math.hypot(tx - o.x, tz - o.z), m = Math.max(o.r * 0.9, Math.hypot(e.x - o.x, e.z - o.z)); if (d > m) { tx = o.x + (tx - o.x) / d * m; tz = o.z + (tz - o.z) / d * m; }   // while he drifts back from past the rim, she rides along
    const ty = Math.max(o.y + 0.3, e.y + this.mid(e) - 0.75), k = CFG.HANG_K, c = 2 * Math.sqrt(k);
    this.vx += ((tx - this.x) * k - this.vx * c) * dt; this.vy += ((ty - this.y) * k - this.vy * c) * dt; this.vz += ((tz - this.z) * k - this.vz * c) * dt;
    this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; this.face = Math.atan2(e.x - this.x, e.z - this.z); this.fx.trailStep(this.butt(), 0.6, dt);
  }
  thorn(x, z) {   // flying somewhere else, she hops over it; aim at it (or get knocked onto it) and it stings
    const g = this.go; if (g && !this.ground && !this.coast && (this.gas > 0 || this.drift > 0) && (g.e || Math.hypot(this.where(g).x - x, this.where(g).z - z) > 1.3)) { this.vy = Math.max(this.vy, 8); return; }
    this.hurt('OUCH!'); this.knock(x, z, 6);
  }
  fall(dt) {   // no target or no puff: a plain arc (recoil, knocks and boings)
    const py = this.y; this.vy = Math.max(-CFG.MAX_FALL, this.vy - CFG.GRAV * dt); this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; this.fx.trailStep(this.butt(), this.fever ? 2 : this.vy > -4 ? 0.8 : 0.35, dt);
    if (this.vy < 0) {
      for (const p of this.pads) if (py >= p.y + 0.3 && this.y < p.y + 0.6 && Math.hypot(this.x - p.x, this.z - p.z) < p.r) this.boing(p);
      for (const o of this.isles) if (py >= o.y - 0.6 && this.y <= o.y && Math.hypot(this.x - o.x, this.z - o.z) < o.r + CFG.EDGE) { this.land(o); break; }
    }
  }
  // ground height on the way from island a to island b: flying and the star trails both use it
  level(a, b, x, z) { if (!b || a === b) return a.y; const da = Math.max(0, Math.hypot(x - a.x, z - a.z) - a.r), db = Math.max(0, Math.hypot(x - b.x, z - b.z) - b.r); return da + db ? lerp(a.y, b.y, da / (da + db)) : b.y; }
  // how high to fly: cruising over the gap, dipping to land, to grab something or to reach a bad guy
  height(g, d) {
    const o = g.e ? g.e.o : g.o, base = this.level(this.last, o, this.x, this.z);
    if (g.e) return Math.max(base + 0.9, g.e.y + this.mid(g.e) - 0.75);
    if (g.alt != null) return d > 4 ? Math.max(base + CFG.CRUISE, g.alt) : g.alt;
    if (!o) return base + CFG.CRUISE;
    if (o.pad && this.y < o.y + 0.5) return o.y + 1.4;   // come at a bounce pad from above, never get stuck under it
    const top = o === this.last ? clamp(1.2 + (g.d0 ?? d) * 0.25, 1.2, CFG.CRUISE) : CFG.CRUISE;   // short moves are a low quick hop
    return base + clamp((d - CFG.TOUCH) * CFG.GLIDE, -0.3, top);
  }
  // powered flight: ease toward the target and slow down on arrival, so there is no overshoot and no circling
  steer(dt) {
    const g = this.go, T = this.where(g), dx = T.x - this.x, dz = T.z - this.z, d = Math.hypot(dx, dz), py = this.y;
    let ux = d ? dx / d : 0, uz = d ? dz / d : 0; const spd = Math.min(CFG.FLY, d * CFG.ARRIVE);
    if (g.leg != null) {   // lean toward the next star that is still ahead, never back
      let best = null, far = 0;
      for (const s of this.stars) {
        if (s.got || s.v || s.leg !== g.leg) continue; const left = Math.hypot(T.x - s.x, T.z - s.z), sx = s.x - this.x, sz = s.z - this.z, q = Math.hypot(sx, sz) || 1;
        if (left < d - 0.6 && left > far && (sx * ux + sz * uz) / q > 0.5) { far = left; best = [sx / q, sz / q]; }
      }
      if (best) { ux = lerp(ux, best[0], CFG.TRAIL); uz = lerp(uz, best[1], CFG.TRAIL); const n = Math.hypot(ux, uz); ux /= n; uz /= n; }
    }
    if (this.gas > 0) {
      this.drift = 0; this.gas = Math.max(0, this.gas - dt / CFG.PIP_S); if (!this.gas) { this.drift = CFG.DRIFT_S; this.pfft(); }
      if ((this.flapT -= dt) <= 0) { this.flapT = CFG.FLAP_S; this.tootT = 0.12; this.sqV += 2.6; this.sfx.flap(0.9 + Math.random() * 0.2); this.fx.puff(this.butt(), 3, { speed: 2, spread: 0.5, size: 0.2, life: 0.45 }); }
      this.vy = clamp(this.vy + ((this.height(g, d) - this.y) * CFG.LIFT - this.vy * 2 * Math.sqrt(CFG.LIFT)) * dt, -CFG.MAX_FALL, 12);
    } else { this.drift -= dt; this.vy -= CFG.GRAV * CFG.DRIFT_G * dt; }   // out of puff: sink slowly, still steering
    const a = ease(CFG.STEER, dt); this.vx += (ux * spd - this.vx) * a; this.vz += (uz * spd - this.vz) * a; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
    if (Math.hypot(this.vx, this.vz) > 1.5) this.face = Math.atan2(this.vx, this.vz); this.fx.trailStep(this.butt(), this.fever ? 2 : 0.8, dt);
    for (const p of this.pads) if (this.vy <= 0 && py >= p.y + 0.3 && this.y < p.y + 0.6 && Math.hypot(this.x - p.x, this.z - p.z) < p.r) return this.boing(p);
    for (const o of this.isles) {   // land where you were headed, skim over anything else
      if (py < o.y - 0.6 || this.y > o.y || Math.hypot(this.x - o.x, this.z - o.z) >= o.r + CFG.EDGE) continue;
      if (this.gas <= 0 || (o === g.o && d < CFG.LAND && this.vy <= 0)) this.land(o, this.gas > 0); else { this.y = o.y; this.vy = Math.max(0, this.vy); }
      break;
    }
  }
  boing(p) { this.vy = 16; this.gas = this.maxGas; this.coast = true; this.drift = 0; if (this.go?.o === p) this.go = null; p.sq = 1; this.sqV = 12; this.sfx.boing(); if (this.mode !== 'play') return; this.stylish(CFG.HYPE.bounce); this.pts(25, new V3(p.x, p.y + 1.8, p.z), 'BOING!', '', 28); this.fx.puff(tmp.set(p.x, p.y + 0.4, p.z), 8, { cols: [0xffffff, 0xf9c1ce], size: 0.3 }); }
  land(o, soft) {
    const out = Math.hypot(this.x - o.x, this.z - o.z); this.shoved = false;
    if (out > o.r * 0.9) { this.vx = this.vz = 0; if (out > o.r + 0.2 && this.mode === 'play') this.fx.word(tmp.set(this.x, o.y + 2.4, this.z), 'NICE SAVE!', 'gold', 26, 0.8); }   // the ground step pulls you onto the grass
    o.dipV = -1.2 - Math.abs(this.vy) * 0.12; this.ground = o; this.last = o; this.y = o.y; if (!soft) { this.vx *= 0.25; this.vz *= 0.25; }   // a flown landing keeps its speed and glides to a stop
    this.vy = 0; this.gas = this.maxGas; this.drift = 0; this.coast = false; if (!this.go?.e) this.go = null; this.sqV = soft ? -6 : -9; this.sfx.land(); this.fx.puff(tmp.set(this.x, o.y + 0.15, this.z), 7, { cols: [0xffffff], size: 0.22, speed: 3, g: 0 });
    if (o.i === 1 && this.hint === 'fly') this.hint = 'hit'; if (this.mode === 'play') this.check(o);
  }

  // ------------------------------------------------------------------ bad guys
  foe(e, dt) {
    e.flash = Math.max(0, e.flash - dt * 7); e.sq *= Math.exp(-9 * dt); e.t -= dt * (e.st === 'idle' && !e.dead ? this.pace() : 1); e.ph += dt;
    if (e.dead) { e.dead += dt; if (e.ball && e.dead < CFG.BALL_S && this.mode === 'play') this.roll(e, dt); e.vy -= (e.ball ? CFG.BALL_G : 12) * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; if (Math.random() < dt * 40) this.fx.puff(tmp.set(e.x, e.y + 0.5, e.z), 1, { speed: 0.5, size: 0.28 }); if (e.dead > 1.5 && !e.tink) { e.tink = 1; this.fx.star(tmp.set(e.x, e.y, e.z), 4, { speed: 2 }); } return; }
    if (e.st === 'pop') return this.popped(e, dt);
    if (this.mode !== 'play') { e.hot = false; return; }
    if (e.gold) return this.goldRun(e, dt);
    const o = e.o, dx = this.x - e.x, dz = this.z - e.z, d = Math.hypot(dx, dz);
    const face = r => { e.yaw += angDiff(e.yaw, Math.atan2(dx, dz)) * ease(r, dt); };
    const touch = (r, text) => { if (this.safe > 0 || this.dash || this.hang || e.dead || Math.hypot(this.x - e.x, this.z - e.z) > r || Math.abs(this.y + 0.7 - e.y - this.mid(e)) > r) return; if (this.fever) this.blast(e); else { this.hurt(text); this.knock(e.x, e.z); } };
    const tell = () => { this.sfx.tell(); this.fx.word(tmp.set(e.x, e.y + 2, e.z), '!', 'bad', 40, 0.6); };
    if (e.kind === 'gnome') {
      const on = this.ground === o || (d < o.r * 1.5 && this.y - o.y < 2.5 && this.y >= o.y - 0.5); e.y = o.y + o.dip;
      if (e.st === 'idle') {
        e.hot = false;
        if (on) { face(6); if (e.t <= 0) { e.st = 'aim'; e.t = 0.7; tell(); } }
        else { e.t = Math.max(e.t, 0.5); const a = e.ph * 0.5, c = Math.cos(a), s = Math.sin(a), qx = o.x + e.hx * c - e.hz * s * 0.8 - e.x, qz = o.z + e.hz * c + e.hx * s * 0.8 - e.z, q = Math.hypot(qx, qz); if (q > 0.02) { e.yaw += angDiff(e.yaw, Math.atan2(qx, qz)) * ease(5, dt); const m = Math.min(q, 1.3 * dt); e.x += qx / q * m; e.z += qz / q * m; } }
      } else if (e.st === 'aim') { face(14); if (e.t <= 0) { e.st = 'charge'; e.t = 0.85; e.hot = true; e.dodged = false; e.vx = Math.sin(e.yaw) * 9.5; e.vz = Math.cos(e.yaw) * 9.5; } }
      else if (e.st === 'charge') {
        e.x += e.vx * dt; e.z += e.vz * dt; touch(1.05, 'BONK!'); if (Math.random() < dt * 30) this.fx.puff(tmp.set(e.x, e.y + 0.1, e.z), 1, { cols: [0xffffff], size: 0.2, speed: 1 });
        const q = Math.hypot(e.x - o.x, e.z - o.z), m = o.r * 0.9; if (q > m) { e.x = o.x + (e.x - o.x) / q * m; e.z = o.z + (e.z - o.z) / q * m; e.t = 0; } if (e.t <= 0) { e.st = 'dizzy'; e.t = 1.7; e.hot = false; }
      } else if (e.t <= 0) { e.st = 'idle'; e.t = 1.2 + Math.random() * 0.8; }
      if (e.st === 'idle') touch(0.75, 'BONK!');
    } else if (e.kind === 'bat') {
      if (e.st === 'idle') { const k = ease(3, dt); e.x = lerp(e.x, o.x + e.hx + Math.cos(e.ph * 1.1) * 1.8, k); e.y = lerp(e.y, o.y + e.up + Math.sin(e.ph * 2.3) * 0.35, k); e.z = lerp(e.z, o.z + e.hz + Math.sin(e.ph * 1.1) * 1.4, k); face(6); if (d > 10) e.t = Math.max(e.t, 0.8); if (e.t <= 0) { e.st = 'aim'; e.t = 0.65; tell(); } }
      else if (e.st === 'aim') { face(14); e.y += dt * 1.2; if (e.t <= 0) { const dy = this.y + 0.3 - e.y, q = Math.hypot(dx, dy, dz) || 1; e.vx = dx / q * 13; e.vy = dy / q * 13; e.vz = dz / q * 13; e.st = 'swoop'; e.t = Math.min(1, q / 13 + 0.3); e.hot = true; e.dodged = false; } }
      else if (e.st === 'dizzy') { e.y = lerp(e.y, o.y + e.up, ease(3, dt)); if (e.t <= 0) { e.st = 'idle'; e.t = 1.2 + Math.random(); } }
      else { e.x += e.vx * dt; e.y = Math.max(o.y + 0.1, e.y + e.vy * dt); e.z += e.vz * dt; touch(1.05, 'CHOMP!'); if (e.t <= 0) { e.st = 'idle'; e.t = 2 + Math.random() * 1.5; e.hot = false; } }
    } else if (e.kind === 'cloud') {
      const f = Math.exp(-3 * dt), on = d < o.r * 2 + 1; e.vx *= f; e.vz *= f; e.x += e.vx * dt; e.z += e.vz * dt; e.y = lerp(e.y, o.y + e.up + Math.sin(e.ph * 1.6) * 0.2, ease(4, dt)); face(5);
      if (e.st === 'idle') { if (on && d > 0.1) { e.x += dx / d * 1.7 * dt; e.z += dz / d * 1.7 * dt; } const w = Math.hypot(e.x - o.x, e.z - o.z); if (w > o.r) { e.x = o.x + (e.x - o.x) / w * o.r; e.z = o.z + (e.z - o.z) / w * o.r; } if (!on) e.t = Math.max(e.t, 1); if (e.t <= 0) { e.st = 'aim'; e.t = 1.05; e.hot = true; e.dodged = false; e.vx = e.vz = 0; this.sfx.tell(); } }   // it holds still while it charges
      else if (e.st === 'aim') { if (e.t <= 0) { e.st = 'zap'; e.t = 0.28; this.sfx.zap(); this.trauma = Math.max(this.trauma, 0.3); this.fx.puff(tmp.set(e.x, o.y + 0.2, e.z), 10, { cols: [0xffdd00, 0xffffff], size: 0.25, speed: 7 });
        if (Math.hypot(this.x - e.x, this.z - e.z) < CFG.ZAP_R && this.y < e.y && this.safe <= 0 && !this.fever && !this.dash && !this.hang) { this.hurt('ZAP!'); this.knock(e.x, e.z, 5); } } }   // only if you're in the circle when it strikes
      else if (e.st === 'dizzy') { if (e.t <= 0) { e.st = 'idle'; e.t = 1.2 + Math.random(); } }
      else if (e.t <= 0) { e.st = 'idle'; e.t = 2.2 + Math.random(); e.hot = false; }
    } else this.king(e, dt, face, touch);
  }
  popped(e, dt) {   // floating after a juggle hit: he can't attack or hurt. Left alone, he lands dizzy.
    const o = e.o, base = o.y + o.dip + e.up; e.hot = false; e.vy -= CFG.POP_G * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt; const f = Math.exp(-2.5 * dt); e.vx *= f; e.vz *= f;
    const d = Math.hypot(e.x - o.x, e.z - o.z), m = o.r * 0.75; if (d > m) { const k = 1 - Math.min((d - m) * CFG.POP_PULL, CFG.POP_PULL_MAX) * dt / d; e.x = o.x + (e.x - o.x) * k; e.z = o.z + (e.z - o.z) * k; }
    if (e.vy < 0 && e.y <= base) { e.y = base; e.vx = e.vz = 0; e.st = 'dizzy'; e.t = CFG.POP_DIZZY; e.sq = 0.3; this.fx.puff(tmp.set(e.x, o.y + 0.15, e.z), 6, { cols: [0xffffff], size: 0.22, speed: 3, g: 0 }); }
  }
  king(e, dt, face, touch) {
    const o = e.o, on = Math.hypot(this.x - o.x, this.z - o.z) < o.r + 3, mad = e.hp <= 6 ? 2 : e.hp <= 12 ? 1 : 0; if (e.st !== 'leap') e.y = o.y + o.dip;
    if (e.st === 'idle') {
      face(5); e.hot = false; if (!on) { e.t = Math.max(e.t, 0.6); return; }
      if (!e.met) { e.met = 1; e.t = 1.6; this.trauma = 0.4; this.sfx.thud(); this.fx.word(tmp.set(e.x, e.y + 5, e.z), 'WHO TOOTED?!', 'bad', 44, 1.6); return; }
      if (e.t <= 0) { e.slams = mad; e.st = 'aim'; e.t = 0.7; this.sfx.tell(); }
    } else if (e.st === 'aim') {
      face(10); if (e.t <= 0) { e.st = 'leap'; e.T = e.t = 0.95 - mad * 0.1; e.hot = true; e.dodged = false; e.sx = e.x; e.sz = e.z; const q = Math.hypot(this.x - o.x, this.z - o.z), m = Math.min(1, o.r * 0.72 / (q || 1)); e.tx = o.x + (this.x - o.x) * m; e.tz = o.z + (this.z - o.z) * m; this.fx.ring(new V3(e.tx, o.y + 0.12, e.tz), 2.6, 0xe31f26, e.T); }
    } else if (e.st === 'leap') {
      const u = clamp(1 - e.t / e.T, 0, 1); e.x = lerp(e.sx, e.tx, u); e.z = lerp(e.sz, e.tz, u); e.y = o.y + Math.sin(u * Math.PI) * 5; if (u > 0.85) touch(2.4, 'SQUISH!');
      if (u >= 1) {
        this.sfx.thud(); this.trauma = 0.9; this.kick.set(0, -0.8, 0); o.dipV = -7; e.sq = 0.5; e.hot = false; this.waves.push({ x: e.x, y: o.y, z: e.z, r: 1.4, v: 8.5 + mad, max: o.r * 2 }); this.fx.puff(tmp.set(e.x, o.y + 0.2, e.z), 22, { cols: [0xffffff, 0xfcb315], speed: 9, size: 0.45 });
        if (e.slams-- > 0) { e.st = 'aim'; e.t = 0.6; } else { e.st = 'dizzy'; e.beat = 0; e.t = 3.6; this.fx.word(tmp.set(e.x, e.y + 5, e.z), 'DIZZY! TAP HIM!', 'fever', 40, 1.5); }
      }
    } else if (e.t <= 0) {
      e.st = 'idle'; e.t = 1.1; if (this.foes.filter(f => !f.dead).length < 3) for (const k of mad ? ['gnome', 'bat'] : ['gnome']) { const a = Math.random() * 6.28, f = this.spawn(k, o, o.x + Math.cos(a) * o.r * 0.6, o.z + Math.sin(a) * o.r * 0.6); f.t = 1.5; this.fx.puff(tmp.set(f.x, f.y + 0.5, f.z), 8, { cols: [0xffffff] }); }
    }
    if (e.st === 'idle' || e.st === 'aim') touch(1.9, 'OOF!');
  }

  // ------------------------------------------------------------------ drawing
  frame(now) {
    const real = Math.min(0.05, (now - (this.prev ?? now)) / 1000); this.prev = now;
    if (this.auto) {
      if (this.stop > 0) this.stop -= real;
      else { let k = 1; if (this.slow > 0) { this.slow -= real; k = this.slowK; } this.acc += real * k; while (this.acc >= 1 / 120) { this.acc -= 1 / 120; this.step(1 / 120); if (this.stop > 0) { this.acc = 0; break; } } }
    }
    this.draw(real); requestAnimationFrame(t => this.frame(t));
  }
  draw(dt) {
    const t = this.time;
    for (const o of this.isles) { o.mesh.position.set(o.x, o.y + o.dip, o.z); o.mat.userData.u.uPaint.value = o.paint; o.mat.userData.u.uTime.value = t; }
    for (const p of this.pads) { p.m.position.set(p.x, p.y, p.z); p.m.scale.set(1 + p.sq * 0.35, 1 - p.sq * 0.5, 1 + p.sq * 0.35); }
    this.drawUnicorn(t); for (const e of this.foes) this.drawFoe(e, t);
    // marker on the bad guy you could blast right now
    let best = null, bd = 1e9; if (this.mode === 'play' && !this.dash) for (const e of this.foes) if (!e.dead && this.hittable(e) && this.inRange(e)) { const d = Math.hypot(e.x - this.x, e.y - this.y, e.z - this.z); if (d < bd) { bd = d; best = e; } }
    const hov = this.mode === 'play' && !this.dash && this.hover && !this.held?.drag ? this.pick(this.hover.x, this.hover.y) : null; if (hov) best = this.hittable(hov) ? hov : null; this.drawCue(hov ? null : this.hover, t);
    this.aim.material.color.set(hov && Math.hypot(hov.x - this.x, hov.y + this.mid(hov) - this.y - 0.7, hov.z - this.z) > this.range() ? 0xc9c3e6 : hov ? 0xffdd00 : 0xffffff);
    this.aim.visible = !!best; if (best) { this.aim.position.set(best.x, best.y + this.mid(best), best.z); this.aim.quaternion.copy(this.cam.quaternion); this.aim.rotateZ(t * 2); this.aim.scale.setScalar(best.r * (1.55 + Math.sin(t * 8) * 0.1)); }
    for (const f of this.foods) if (!f.got) { const { body, halo } = f.m.userData; f.m.position.set(f.o.x + f.dx, f.o.y + f.o.dip + f.h, f.o.z + f.dz); body.position.y = Math.sin(t * 3 + f.dx) * 0.12; body.rotation.y = Math.sin(t * 1.7 + f.dz) * 0.8; halo.scale.setScalar(1 + Math.sin(t * 5 + f.dx) * 0.12); }
    for (const b of this.beans) if (!b.got) { b.m.rotation.set(0.5, t * 2.2, Math.sin(t * 3) * 0.3); b.m.position.y = b.y + Math.sin(t * 2.5 + b.x) * 0.15; }
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.4, Math.sin(t * 2.4) * 0.7, 0)), m = new THREE.Matrix4(), one = new V3(1, 1, 1); let i = 0;
    for (const a of this.stars) if (!a.got) this.starMesh.setMatrixAt(i++, m.compose(tmp.set(a.x, a.y + (a.v ? 0 : Math.sin(t * 3 + a.ph) * 0.1), a.z), q, one)); this.starMesh.count = i; this.starMesh.instanceMatrix.needsUpdate = true;
    this.waves.forEach((w, k) => { let r = this.waveMeshes[k]; if (!r) { r = this.waveMeshes[k] = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 60), new THREE.MeshBasicMaterial({ color: 0xfcb315 })); r.rotation.x = -Math.PI / 2; this.scene.add(r); } r.position.set(w.x, w.y + 0.25, w.z); r.scale.set(w.r, w.r, 7); });
    this.waveMeshes.forEach((r, k) => { r.visible = k < this.waves.length; });
    if (this.mode === 'win') {
      this.winT += dt; if (Math.random() < dt * 14) { const p = new V3(this.x + (Math.random() - 0.5) * 12, this.y + 2 + Math.random() * 3, this.z + (Math.random() - 0.5) * 8); this.fx.puff(p, 12, { speed: 7, size: 0.3 }); this.fx.star(p, 5); }
      if (this.ground) { this.vy = 8.5; this.ground = null; this.sqV = 8; this.spin = 6.283; this.sfx.toot(0.8 + Math.random() * 0.8, 0.25); }
    }
    this.camera(dt); this.fx.draw(this.stop > 0 ? dt * 0.4 : dt, this.cam, this.W, this.H); this.hud(); this.r.render(this.scene, this.cam);
  }
  // high and pulled back, leaning toward where you are heading
  camera(dt) {
    const a = clamp(this.cam.aspect, 0.55, 2), boss = this.L.boss && this.last.r > 7, arena = this.rush && this.mode !== 'title' && this.mode !== 'toys';
    const D = CFG.CAM_DIST * (a < 1.3 ? lerp(1.55, 1.05, (a - 0.55) / 0.75) : 1) * (this.fever ? 1.08 : 1) * (arena ? 1.25 : boss ? 1.12 : 1) * (this.mode === 'title' || this.mode === 'toys' ? 0.62 : this.mode === 'win' ? 0.8 : 1); this.dist = this.camSnap ? D : lerp(this.dist, D, ease(2.5, dt));
    const ko = this.mode === 'ko', toyShift = this.mode === 'toys' && this.W >= 680 ? 4.2 : 0, fx = arena ? this.x * 0.15 : boss ? lerp(this.x, this.last.x, 0.55) : this.x + (this.mode === 'play' ? 2.4 : toyShift) + this.vx * 0.15, fz = (arena ? this.z * 0.15 - 1.6 : boss ? lerp(this.z, this.last.z, 0.55) : this.z + this.vz * 0.1) - 0.4, fy = Math.max(lerp(this.last.y, this.y, 0.35) + 0.8, this.last.y - 1);
    tmp.set(fx, fy, fz); if (this.mode === 'play' && !boss) this.lead(tmp, D); if (this.camSnap) { this.look.copy(tmp); this.camSnap = false; } else if (!ko) this.look.lerp(tmp, ease(5, dt));
    this.trauma = Math.max(0, this.trauma - dt * 1.9); this.kick.multiplyScalar(Math.exp(-11 * dt)); const sh = this.trauma ** 2 * 0.7, n = performance.now() / 1000 * 31;
    this.cam.position.set(this.look.x + Math.sin(n) * sh, this.look.y + Math.sin(CFG.CAM_PITCH) * this.dist + Math.sin(n * 1.3 + 1) * sh, this.look.z + Math.cos(CFG.CAM_PITCH) * this.dist).add(this.kick); this.cam.lookAt(tmp2.copy(this.look).addScaledVector(this.kick, 0.8)); this.cam.updateMatrixWorld();
    this.sun.target.position.copy(this.look); this.sun.position.copy(this.look).add(tmp.set(-11, 27, 9)); const u = this.sky.u; u.uT.value = this.time; u.uOff.value.set(this.look.x * 0.035, -this.look.z * 0.035); u.uFever.value = lerp(u.uFever.value, this.fever ? 1 : 0, ease(6, dt));
  }
  // a relay has to be a fair choice: once your island is saved, the next fight comes into view (and stays while you're there)
  lead(look, D) {
    if (!this.last.saved || !this.last.i) return; const next = this.isles.find(o => !o.saved && o.foes > 0); if (!next) return;
    const v = Math.tan(CFG.CAM_FOV * Math.PI / 360) * D, hw = v * this.cam.aspect, hh = v / Math.sin(CFG.CAM_PITCH);
    for (const [ax, half, me] of [['x', hw, this.x], ['z', hh, this.z]]) {   // never so far that she leaves the screen
      const d = next[ax] - look[ax], over = Math.abs(d) - half * CFG.LEAD; if (over > 0) look[ax] += Math.sign(d) * Math.min(over, CFG.LEAD_MAX, Math.max(0, half * 0.8 - Math.abs(look[ax] - me)));
    }
  }
  drawUnicorn(t) {
    const U = this.uni, fl = this.ground ? 0 : 1, stretch = clamp(this.sq * 1.1, -0.35, 0.45), idle = fl ? 0 : Math.sin(t * 4) * 0.02, puffed = Math.max(0, 1 - this.tootT * 4), run = this.dash ? 1 : 0, kick = Math.sin(t * 26) * 0.5 * run;
    U.root.visible = !(this.safe > 0.35 && this.hurtT < 2.5 && Math.floor(t * 18) % 2); U.root.position.set(this.x, this.y, this.z); U.root.rotation.y = this.yaw + this.spin;
    U.tilt.position.y = 0.55; U.tilt.children[0].position.y = -0.55; U.tilt.rotation.x = this.mode === 'ko' ? this.koT * 9 : run ? 0.5 : fl ? clamp(-this.vy * 0.045, -0.5, 0.45) : 0; U.tilt.scale.set(1 - stretch * 0.5, 1 + stretch + idle, 1 - stretch * 0.4);
    U.rot('leg_fl', -0.9 * fl + kick); U.rot('leg_fr', -0.6 * fl - kick); U.rot('leg_bl', 0.8 * fl - puffed * 0.5 - kick); U.rot('leg_br', 0.95 * fl - puffed * 0.5 + kick);
    U.rot('tail', 0.8 * puffed + Math.sin(t * 5) * 0.12, Math.sin(t * 3.1) * 0.35 + this.spin * 0.2, 0); U.rot('head', (fl ? clamp(this.vy * 0.03, -0.3, 0.35) : Math.sin(t * 2) * 0.05) - (this.mode === 'win' ? 0.3 : 0), Math.sin(t * 1.1) * 0.12 * (1 - fl), 0); U.scale('body', 1 + puffed * 0.12);
    const B = this.bubble; B.visible = this.shield && this.mode !== 'title'; if (B.visible) { B.u.uT.value = t; B.position.set(this.x, this.y + 0.85, this.z); B.scale.set(1 + Math.sin(t * 5) * 0.03, 1 - Math.sin(t * 5) * 0.03, 1 + Math.sin(t * 5) * 0.03); }
    if (this.spicy > 0 && Math.random() < 0.45) this.fx.puff(this.butt(), 1, { cols: [FIRE[Math.random() * 3 | 0]], size: 0.26, speed: 1.5, life: 0.45 });
    if (this.magnet > 0 && Math.random() < 0.3) this.fx.stars.add({ x: this.x + (Math.random() - 0.5) * 2, y: this.y + Math.random() * 1.6, z: this.z + (Math.random() - 0.5) * 2, vx: 0, vy: 0.8, vz: 0, s: 0.45, c: Math.random() < 0.5 ? 0xf27291 : 0xffdd00, life: 0.45, t: 0, r: 0, spin: 6 });
    U.set('uTime', t); U.set('uFlash', this.hurtT < 0.1 ? 1 : 0); U.set('uRim', this.fever || this.ready ? 1.6 : 0.35);
    const spin = U.hat?.userData.spin; if (spin) spin.rotation.y = t * (this.ground ? 5 : 22);
    const bob = U.hat?.userData.bob; if (bob) { bob.position.y = 0.28 + Math.sin(t * 4.5) * 0.04; bob.rotation.y = t * 1.4; }
    const sparkle = TRAILS[this.worn.trail]?.sparkle; if (sparkle && !this.ground && Math.random() < 0.5) this.fx.stars.add({ x: this.x + Math.random() - 0.5, y: this.y + Math.random(), z: this.z + Math.random() - 0.5, vx: 0, vy: -0.6, vz: 0, s: 0.35, c: sparkle[Math.random() * sparkle.length | 0], life: 0.6, t: 0, r: 0, spin: 7 });
    if (this.ready || this.glowing) { this.glowing = this.ready; for (const m of U.mats) this.ready ? m.emissive.setHSL(t * 0.9 % 1, 1, 0.24 + 0.08 * Math.sin(t * 9)) : m.emissive.setHex(0); }   // Fever is ready: she glows rainbow
    if ((this.fever && Math.random() < 0.6) || (this.ready && Math.random() < 0.3)) this.fx.stars.add({ x: this.x + Math.random() - 0.5, y: this.y + Math.random() * 1.5, z: this.z + Math.random() - 0.5, vx: 0, vy: 1, vz: 0, s: 0.4, c: RAINBOW[Math.random() * 6 | 0], life: 0.5, t: 0, r: 0, spin: 6 });
    // shadow, the cue that makes height easy to read
    let under = null; for (const o of this.isles) if (Math.hypot(this.x - o.x, this.z - o.z) < o.r + CFG.EDGE && this.y > o.y - 0.5 && (!under || o.y > under.y)) under = o;
    this.drop.visible = !!under; if (under) { this.drop.position.set(this.x, under.y + under.dip + 0.07, this.z); this.drop.scale.setScalar(1.2 * clamp(1 - (this.y - under.y) * 0.09, 0.35, 1)); }
  }
  // one ring: the place she is flying to, or else where a click would send her. Gold on a star or snack, red if the puff won't last.
  drawCue(h, t) {
    const R = this.cue, go = this.go; let T = null;
    if (this.mode === 'play' && !this.dash) T = go && !go.e && (this.held || !this.hover || this.away(go) > 0.8) ? go : h ? this.aimed(h.x, h.y) : null;
    R.visible = !!T; if (!T) return; const p = this.where(T);
    R.position.set(p.x, T.alt != null ? T.alt + 0.7 : T.o ? T.o.y + (T.o.dip || 0) + (T.o.pad ? 0.7 : 0.09) : T.y ?? this.last.y + CFG.CRUISE + 0.7, p.z);
    const left = (this.ground ? this.maxGas : this.gas) * CFG.PIP_S + this.drift, d = this.away(T);
    R.material.color.set((T !== go || d > CFG.LAND) && d / CFG.FLY + 0.15 > left ? 0xf58e84 : T.item ? 0xffdd00 : 0xffffff); R.scale.setScalar(1 + Math.sin(t * 8) * 0.08);
  }
  drawFoe(e, t) {
    const A = e.a, w = e.ph, T = A.tilt; A.root.position.set(e.x, e.y, e.z); A.root.rotation.y = e.yaw; A.set('uFlash', e.flash); A.set('uHot', e.hot ? 1 : 0); A.set('uTime', t); A.set('uSick', e.dead ? 1 : 0);
    const sw = e.big ? 1 + CFG.SWELL * (e.max - Math.max(0, e.hp)) : 1;
    if (e.dead) { if (e.ring) e.ring.visible = false; T.rotation.set(e.dead * e.spin, 0, e.dead * e.spin * 0.6); T.scale.setScalar(sw * clamp(1 - (e.dead - 1.1) * 2, 0.01, 1)); return; }
    if (e.ring) { e.ring.rotation.set(-Math.PI / 2, 0, -e.yaw); e.ring.geometry.setDrawRange(0, Math.ceil(e.gold.left / CFG.GOLD_S * 48) * 6); if (Math.random() < 0.3) this.fx.stars.add({ x: e.x + Math.random() - 0.5, y: e.y + Math.random() * 1.6, z: e.z + Math.random() - 0.5, vx: 0, vy: 0.9, vz: 0, s: 0.4, c: Math.random() < 0.5 ? 0xffdd00 : 0xffffff, life: 0.5, t: 0, r: 0, spin: 6 }); }
    const q = e.sq, aim = e.st === 'aim', pop = e.st === 'pop'; T.scale.set(sw * (1 + q * 0.5), sw * (1 - q * 0.6), sw * (1 + q * 0.5)); T.position.set(aim ? Math.sin(t * 60) * 0.05 : 0, 0, 0); T.rotation.set(0, 0, 0);
    if (e.kind === 'gnome' || e.kind === 'king') {
      const k = e.kind === 'king', run = e.st === 'charge', walk = e.st === 'idle' && !k, am = run ? 0.9 : walk ? 0.45 : 0, s = Math.sin(w * (run ? 26 : 9)); A.rot('leg_l', s * am); A.rot('leg_r', -s * am); T.position.y = am ? Math.abs(s) * 0.07 : 0;
      let al = -s * am * 0.7, ar = s * am * 0.7, zl = 0, hx = Math.sin(t * 2.2 + e.hx) * 0.06, hy = 0;
      if (pop) { T.rotation.z = Math.sin(t * 13) * 0.35; T.rotation.x = -0.35; al = ar = -2.3; zl = 0.5; hy = Math.sin(t * 11) * 0.4; } else if (run) { T.rotation.x = 0.85; al = ar = 1; } else if (aim) { T.rotation.x = -0.25; zl = k ? 1.4 : 0.6; }
      else if (e.st === 'dizzy') { T.rotation.z = Math.sin(t * 7) * 0.22; T.rotation.x = Math.cos(t * 7) * 0.16; hy = Math.sin(t * 9) * 0.5; zl = -0.3; } else if (e.st === 'leap') { const u = 1 - e.t / e.T; al = ar = -2.4 + u * u * 2.6; T.rotation.x = -0.3 + u * 0.6; } else if (k) { zl = Math.sin(t * 2) * 0.08; T.scale.y *= 1 + Math.sin(t * 2.4) * 0.02; }
      A.rot('arm_l', al, 0, zl); A.rot('arm_r', ar, 0, -zl); A.rot('head', hx, hy, 0);
      if (e.st === 'dizzy' && Math.random() < 0.25) { const a = t * 6 + Math.random() * 6, rr = k ? 1.3 : 0.5; this.fx.stars.add({ x: e.x + Math.cos(a) * rr, y: e.y + SIZE[e.kind] * e.s + 0.2, z: e.z + Math.sin(a) * rr, vx: 0, vy: 0.4, vz: 0, s: k ? 0.9 : 0.5, c: 0xffdd00, life: 0.5, t: 0, r: a, spin: 4 }); }
    } else if (e.kind === 'bat') { const sw = e.st === 'swoop', f = Math.sin(w * (aim ? 30 : sw ? 8 : 15)) * (sw ? 0.25 : 0.75); A.rot('wing_l', 0, sw ? 0.5 : 0, f); A.rot('wing_r', 0, sw ? -0.5 : 0, -f); T.rotation.x = sw ? 0.5 : 0.12; }
    else {
      T.scale.multiplyScalar((e.hp < e.max ? 0.85 : 1) * (1 + Math.sin(t * 3 + e.hx) * 0.025) * (aim ? 1.1 : 1)); T.rotation.x = 0.25;
      if (e.st === 'dizzy') { T.rotation.z = Math.sin(t * 7) * 0.2; if (Math.random() < 0.25) { const a = t * 6 + Math.random() * 6; this.fx.stars.add({ x: e.x + Math.cos(a), y: e.y + SIZE.cloud + 0.2, z: e.z + Math.sin(a), vx: 0, vy: 0.4, vz: 0, s: 0.5, c: 0xffdd00, life: 0.5, t: 0, r: a, spin: 4 }); } }
      if (!e.mark) {
        e.mark = new THREE.Mesh(new THREE.CircleGeometry(1.7, 36), new THREE.MeshBasicMaterial({ color: 0xffdd00, transparent: true, depthWrite: false })); e.mark.rotation.x = -Math.PI / 2;
        const sh = new THREE.Shape([[0.1, 1], [-0.42, 0.42], [-0.1, 0.42], [-0.34, 0], [0.42, 0.6], [0.08, 0.6], [0.36, 1]].map(p => new THREE.Vector2(...p))); e.bolt = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: 0xfff200, side: THREE.DoubleSide })); this.world.add(e.mark, e.bolt);
      }
      const zap = e.st === 'zap'; e.mark.visible = aim || zap; e.mark.position.set(e.x, e.o.y + 0.1, e.z); e.mark.material.opacity = aim ? 0.25 + 0.3 * (1 - e.t) + Math.sin(t * 30) * 0.08 : 0.8; e.bolt.visible = zap; e.bolt.position.set(e.x, e.o.y, e.z); e.bolt.scale.set(2.6, e.y - e.o.y + 0.5, 1); e.bolt.rotation.y = Math.sin(t * 90) * 0.3;
    }
  }

  // ------------------------------------------------------------------ words on screen
  bump(key, n = 1) { this.stats[key] += n; store.set('stats', this.stats); this.checkPrizes(); }   // lifetime counts
  // the one line that says how close you came: new best, then nearly your best, then nearly your best chain, then the next prize
  soClose(best, record, isNew) {
    if (isNew) return 'NEW BEST!';
    const short = best - this.score, c = this.chainBest;
    if (short > 0 && short <= best * CFG.NEAR) return `Only ${short.toLocaleString('en-US')} points from your best!`;
    if (record >= CFG.NEAR_CHAIN_MIN && c >= record - CFG.NEAR_CHAIN) return c > record ? `New chain record: ${c}!` : c === record ? `Chain of ${c}. You tied your record!` : `Chain of ${c}. Your record is ${record}!`;
    return this.prizeNear();
  }
  pulse(s) { const d = $(s); d.classList.remove('pulse'); void d.offsetWidth; d.classList.add('pulse'); }
  set(s, v, f) { if (this.cache[s] !== v) { this.cache[s] = v; f($(s), v); } }
  hud() {
    const T = (d, v) => { d.textContent = v; }, pips = n => (d, v) => { d.innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i < v ? '' : 'off'}"></i>`).join(''); };
    const gas = this.ground ? this.maxGas : Math.ceil(this.gas * 20) / 20, tank = (d, v) => {   // puff drains smoothly: the last pip is part full
      if (d.children.length !== this.maxGas) d.innerHTML = '<i></i>'.repeat(this.maxGas);
      [...d.children].forEach((p, i) => { const f = clamp(parseFloat(v) - i, 0, 1); p.classList.toggle('off', !f); p.style.setProperty('--f', f); });
    };
    this.shown = Math.abs(this.score - this.shown) < 2 ? this.score : lerp(this.shown, this.score, 0.2); this.set('#score', Math.round(this.shown).toLocaleString('en-US'), T);
    this.set('#hearts', Math.max(0, this.hearts), pips(CFG.HEARTS)); this.set('#gas', gas + '/' + this.maxGas, tank);
    const fly = this.mode === 'play' && !this.ground; this.set('#puffs', fly ? gas + '/' + this.maxGas : '', (d, v) => { d.style.display = v ? 'flex' : 'none'; if (v) tank(d, v); d.classList.toggle('empty', v.startsWith('0/')); });
    this.set('#chain', fly && this.chain >= CFG.CHAIN_SHOW ? 'CHAIN ' + this.chain : '', (d, v) => { d.textContent = v; d.style.display = v ? 'block' : 'none'; });
    if (fly) { tmp.set(this.x, this.y + 2.2, this.z).project(this.cam); const at = `translate(${((tmp.x + 1) / 2 * this.W).toFixed(1)}px,${((1 - tmp.y) / 2 * this.H).toFixed(1)}px) translate(-50%,`; $('#puffs').style.transform = at + '-50%)'; $('#chain').style.transform = at + '-160%)'; }
    this.set('#isles', this.rush ? Math.ceil(this.rush.left) + 's' : this.isles.filter(o => o.saved).length + ' / ' + this.isles.length, (d, v) => { d.lastElementChild.textContent = v; }); this.set('#mult', this.combo > 1 ? 'x' + this.mult() : '', T);
    this.set('#combo', this.combo > 1 ? Math.ceil(this.comboT / CFG.COMBO_S * 20) : 0, (d, v) => { d.style.setProperty('--v', v / 20); d.style.opacity = v ? 1 : 0; });
    const P = [['spicy', 'Spicy', Math.ceil(this.spicy)], ['magnet', 'Magnet', Math.ceil(this.magnet)], ['shield', 'Bubble', +this.shield]];
    this.set('#power', P.map(p => p[2]).join(), d => { d.innerHTML = P.filter(p => p[2]).map(([c, n, v]) => `<b class="${c}">${n}${c === 'shield' ? '' : ' ' + v + 's'}</b>`).join(''); });
    this.set('#hype', Math.round(this.fever ? this.fever / CFG.FEVER_S * 100 : this.hype), (d, v) => d.style.setProperty('--v', v / 100));
    this.set('#hypel', this.ready ? 'FEVER READY!' : 'Fever', T);
    const k = this.foes.find(e => e.kind === 'king' && !e.dead); this.set('#boss', k?.met ? k.hp : 0, (d, v) => { d.style.display = v ? 'block' : 'none'; if (v) d.style.setProperty('--v', v / k.max); });
    // the only tutorial: a ring that taps the right thing
    let p = null, txt = ''; if (this.mode === 'play' && this.hint === 'fly') { const o = this.isles[1]; p = tmp.set(o.x - 0.8, o.y, o.z + 0.6); txt = 'Tap to fly over!'; } else if (this.mode === 'play' && this.hint === 'hit') { const e = this.foes.find(f => !f.dead && f.o.i === 1); if (e) { p = tmp.set(e.x, e.y + 0.7, e.z); txt = 'Tap him!'; } }
    else if (this.mode === 'play' && this.hint === 'hold') { p = tmp.set(this.x + 4, this.y, this.z); txt = 'Hold to steer!'; }
    const h = $('#hand'); h.style.opacity = p ? 1 : 0; if (p) { p.project(this.cam); h.style.transform = `translate(${((p.x + 1) / 2 * this.W).toFixed(1)}px,${((1 - p.y) / 2 * this.H).toFixed(1)}px)`; this.set('#handt', txt, T); }
  }
  banner(a, b) { const d = $('#banner'); d.innerHTML = '<small></small><b></b>'; d.firstChild.textContent = b; d.lastChild.textContent = a; d.classList.remove('go'); void d.offsetWidth; d.classList.add('go'); }
  mute() { this.music.toggleMute(); $('#mute').textContent = this.music.muted ? 'Music off' : 'Music on'; }
  card(kind) {
    if (this.mode !== kind) return; document.body.dataset.mode = kind; const go = $('#cgo'), more = $('#cmore'), rush = $('#crush'), n = this.n, near = t => { $('#near').textContent = t; $('#next').textContent = t === this.prizeNear() ? '' : this.prizeLine(); }; rush.hidden = true;
    if (kind === 'over') {
      $('#ct').textContent = this.rush.out ? 'Out of puff!' : 'Time!'; $('#cstars').innerHTML = $('#goals').innerHTML = '';
      $('#cs').textContent = `${this.score.toLocaleString('en-US')} points. Best chain ${this.chainBest}, strikes ${this.strikes}.`; near(this.soClose(this.was.score, this.was.chain, this.newBest));
      go.textContent = 'Try again'; go.onclick = () => this.again(); more.textContent = 'Menu'; more.onclick = () => this.title(); this.cardAt = performance.now(); go.focus(); return;
    }
    if (kind === 'ko') {
      const left = this.foes.filter(f => !f.dead && !f.gold).length + this.isles.reduce((n, o) => n + o.waves.join('').length, 0); $('#ct').textContent = 'Out of puff!'; $('#cstars').innerHTML = $('#goals').innerHTML = ''; $('#cs').textContent = left <= 3 ? `Only ${left} bad ${left === 1 ? 'guy' : 'guys'} left! Your saved islands stay saved.` : `${this.isles.filter(o => o.saved).length} of ${this.isles.length} islands saved, and they stay saved.`;
      near(this.soClose(this.best[n]?.score || 0, this.chainWas, false)); go.textContent = 'Keep going'; go.onclick = () => this.revive(); more.textContent = 'Restart world'; more.onclick = () => this.start(n); return;
    }
    const end = n >= LEVELS.length - 1, secs = Math.ceil(this.clock), sky = this.stars.filter(s => s.got).length;
    const goals = [[true, 'Save every island'], [this.kos === 0, 'Never get knocked out'], [this.maxCombo >= 7 && this.clock <= this.L.par, `7 combo in under ${this.L.par}s (you: ${this.maxCombo} combo, ${secs}s)`]];
    $('#goals').innerHTML = goals.map(([ok, text]) => `<li class="${ok ? 'on' : ''}"><i></i>${text}</li>`).join('');
    $('#ct').textContent = this.L.boss ? 'The sky is saved!' : 'World saved!'; $('#cstars').innerHTML = [1, 2, 3].map(i => `<i class="${i <= this.stars3 ? '' : 'off'}"></i>`).join('');
    $('#cs').textContent = `${this.score.toLocaleString('en-US')} points. Sky stars: ${sky} of ${this.stars.length}.`; near(this.soClose(this.best0, this.chainWas, this.newBest));
    go.textContent = end ? 'Play again' : 'Next world'; go.onclick = () => this.start(end ? n : n + 1); more.textContent = end ? 'All worlds' : 'Replay'; more.onclick = () => (end ? this.title() : this.start(n));
    rush.hidden = n !== 0; rush.onclick = () => this.start(-1);
  }
  again() { document.activeElement?.blur?.(); this.start(-1); }
  title() {
    this.load(this.open); this.mode = 'title'; document.body.dataset.mode = 'title'; this.music.fever = false; this.music.level = 0; this.music.muffle(false); this.music.bpm = 120 + this.open * 5;
    $('#worlds').innerHTML = LEVELS.map((l, i) => `<button ${i > this.open ? 'disabled' : ''}><b>${i + 1}</b><span>${l.name}</span><em>${[1, 2, 3].map(s => `<i class="${(this.best[i]?.stars || 0) >= s ? '' : 'off'}"></i>`).join('')}</em></button>`).join('');
    [...$('#worlds').children].forEach((b, i) => { b.onclick = () => this.start(i); }); $('#play').onclick = () => this.start(this.open);
    const open = !!this.best[0], R = $('#rush'); R.disabled = !open; R.innerHTML = open ? 'Gnome Rush' + (this.rushRecord().plays ? '' : '<sup>NEW</sup>') : 'Gnome Rush<small>Beat World 1</small>'; R.onclick = () => this.start(-1);
    $('#toy').onclick = () => this.toybox();
  }
}

const bar = $('#load'), got = await loadModels(v => bar.style.setProperty('--v', v)), g = window.RF = new Game();
g.models = got; g.CFG = CFG; g.LEVELS = LEVELS; $('#mute').onclick = () => g.mute(); $('#mute').textContent = g.music.muted ? 'Music off' : 'Music on'; g.title(); requestAnimationFrame(t => g.frame(t));

// A Power Bean: grab one in the air for an extra toot (up to six) and a full tank.
function makeBean() {
  const g = new THREE.Group(), b = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.34, 6, 14), toon({ color: 0x87c540, rim: 0.9 })); b.rotation.z = 1.1; b.scale.set(1, 1, 0.85); addOutline(b, 0.05, 0x2a1238); g.add(b);
  const s = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); s.position.set(-0.12, 0.16, 0.2); g.add(s); g.scale.setScalar(1.25); return g;
}
