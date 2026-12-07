// The field: walking, jumping and climbing through towns, roads and towers; the foes you can see (touch one and the
// battle starts on the spot); chests, doors, exits and the save. The battle itself lives in battle.js.
import { VW, VH, GROUND, clamp, lerp, rnd, ck } from './util.js';
import { held, hit } from './input.js';
import { MAPS } from './world.js';
import { buildTower, landOn, standing, ladderAt } from './tower.js';
import { MEMBERS, newMember, memberStats, expNext } from './party.js';
import { CANDIDATES } from './candidates.js';
import { FOLK } from './folk.js';
import { OPT } from './cast.js';
import { makeItem, setUid, curUid, rand, BASES } from './items.js';
import { sfx } from './audio.js';

// ---- saved progress
export const SAVE_KEY = 'longmen-turns-v1';
export function newSave() {
  const s = { v: 1, party: {}, roster: [], active: [], items: { med: 4, qiPill: 2, antidote: 1, revive: 1, bun: 2 }, bag: [], stash: [], gold: 60,
    flags: {}, quests: {}, kills: {}, visited: { longmen: true }, map: 'longmen', x: 300, time: 0, keys: {}, keyItems: {}, uid: 1, shopSeed: {} };
  return s;
}
export let S = newSave();
export function setSave(s) { S = s; if (s.uid) setUid(s.uid); }
export function join(id, lv) {
  if (S.party[id]) return;
  const avg = S.roster.length ? Math.round(S.roster.reduce((a, k) => a + S.party[k].lv, 0) / S.roster.length) : 1;
  const m = newMember(id, Math.max(lv || 1, avg));
  // what each one brings
  const START = { yirui: ['blade0', 'body0'], yishuo: ['ball0', 'boots0'], liu: ['sword2', 'body2', 'head1'], kuchan: ['staff3', 'body3', 'amulet1'], leng: ['spear4', 'body4', 'gloves3'] }[id] || [];
  for (const b of START) { const it = makeItem(b, 'n', m.lv); const k = BASES[b].kind; m.eq[k === 'ring' ? 'ring1' : k] = it; }
  const st = memberStats(m); m.hp = st.maxHp; m.qi = st.maxQi;
  S.party[id] = m; S.roster.push(id); if (S.active.length < 3) S.active.push(id);
}
export const leadId = () => S.active[0] || S.roster[0] || 'yirui';
export function persist() { if (G.demo) return; try { S.uid = curUid(); S.mapSaved = G.mapId; S.x = Math.round(G.p ? G.p.x : S.x); S.y = Math.round(G.p ? G.p.y : 0); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* storage blocked */ } }
export function loadSaved() { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return s && s.v === 1 && s.roster && s.roster.length ? s : null; } catch (e) { return null; } }
export function healAll() { for (const id of S.roster) { const m = S.party[id], st = memberStats(m); m.hp = st.maxHp; m.qi = st.maxQi; } }
export function gainExp(m, n) {
  const ups = [];
  m.exp += n;
  while (m.exp >= expNext(m.lv)) { const before = memberStats(m); m.exp -= expNext(m.lv); m.lv++; const after = memberStats(m); m.hp += after.maxHp - before.maxHp; m.qi += after.maxQi - before.maxQi; ups.push({ lv: m.lv, before, after }); }
  return ups;
}

// ---- runtime
export const G = {
  mapId: '', map: null, cam: 0, camY: 0, p: null, foes: [], npcs: [], fx: [], chests: [], texts: [], events: [], time: 0, trail: [],
  shake: 0, flash: 0, lock: false, prompt: null, god: false, toasts: [], battle: null, safeT: 0, stats: {},
};
const ev = (type, o = {}) => { G.stats[type] = (G.stats[type] || 0) + 1; G.events.push({ type, ...o }); };
export const toast = (text, dur = 2.4) => {
  const key = text.slice(0, 4), old = G.toasts.find((t) => t.text.slice(0, 4) === key);
  if (old) { old.text = text; old.t = Math.min(old.t, 0.2); old.dur = dur; return; }
  G.toasts.push({ text, t: 0, dur }); if (G.toasts.length > 4) G.toasts.shift();
};
export function popText(x, y, text, col) { G.texts.push({ x, y, text, col, t: 0 }); }

// ---- the ground (towns and roads): a line of points and one-way platforms on crates
export function groundAt(x) {
  const pts = G.map && G.map.groundPts; if (!pts) return GROUND;
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return Math.round(lerp(y0, y1, (x - x0) / (x1 - x0))); }
  return pts[pts.length - 1][1];
}
const isTower = () => G.map && G.map.kind === 'tower';
// the floor under (x, y): for towers the platform stood on or the one below
export function floorAt(x, y) {
  if (isTower()) { let best = null; for (const p of G.map.plats) if (x > p.x0 && x < p.x1 && p.y >= y - 2 && (best == null || p.y < best)) best = p.y; return best ?? G.map.h; }
  return groundAt(x);
}

// ---- maps
let prep = null;
export function setPrep(f) { prep = f; }
export function loadMap(id, entry = 'start', x = null) {
  const M = MAPS[id];
  if (M.kind === 'tower') buildTower(M);
  if (prep) prep(M);
  if (G.mapId !== id) G.beaten = {};   // foes beaten here stay down while you stay; leave and come back and they are out again
  G.mapId = id; G.map = M; S.map = id; S.visited[id] = true;
  M.groundPts = M.ground || null;
  if (M.kind !== 'tower') M.platsH = (M.props || []).filter((p) => p.plat).map((p) => p.t === 'crates' ? { x0: p.x - 34, x1: p.x + 34, y: groundAt(p.x) - 64 } : { x0: p.x - 18, x1: p.x + 18, y: groundAt(p.x) - 33 });
  let sx, sy;
  if (M.kind === 'tower') {
    if (entry === 'exit' && M.exitT) { sx = M.exitT.x - 20; sy = M.exitT.y; }
    else { sx = x ?? M.entryT.x; sy = M.entryT.y; }
  } else {
    const room = FOLLOW_GAP * Math.max(0, S.active.length - 1);   // so the followers fit inside the map behind him
    sx = x != null ? x : entry === 'right' ? M.w - 34 - room : entry === 'left' ? 34 + room : entry === 'rest' ? (M.rest || M.start || 60) : Math.max(M.start || 60, 34 + room);
    sy = groundAt(sx);
  }
  const old = G.p;
  G.p = makePlayer(sx, sy);
  if (old && entry !== 'start' && entry !== 'rest' && x == null) G.p.face = old.face;
  if (entry === 'right') G.p.face = -1;
  G.foes = []; G.fx = []; G.texts = []; G.lock = false; G.safeT = 1.2; G.toasts = []; G.nudgeT = 0;
  // followers start in a line behind the leader
  // followers start in a line behind the leader (in front of him if the wall is right behind)
  let dir = -G.p.face; const Wm = M.w || VW; if (sx + dir * FOLLOW_GAP * 3 < 6 || sx + dir * FOLLOW_GAP * 3 > Wm - 6) { if (M.kind === 'tower') dir = -dir; }
  G.trail = []; for (let k = 0; k < 120; k++) G.trail.push({ x: sx + dir * 2 * k, y: sy, face: G.p.face, anim: 'idle', frame: 0, climb: false });
  G.fol = []; updFollowers(0);
  G.npcs = (M.npcs || []).map((n) => makeNpc(n, M)).filter(Boolean);
  spawnWalkers(M);
  spawnFoes();
  G.chests = [];
  if (M.kind === 'tower') { for (const c of M.chestsT) G.chests.push({ ...c, open: !!S.flags['chest_' + c.id] }); }
  else for (const [cx, i] of M.chests || []) { const id = M.id + '_' + i; G.chests.push({ x: cx, y: groundAt(cx), id, open: !!S.flags['chest_' + id] }); }
  snapCam();
  ev('mapEnter', { id });
  persist();
}
export function snapCam() {
  const M = G.map;
  G.cam = clamp(G.p.x - VW / 2, 0, Math.max(0, (M.w || VW) - VW));
  G.camY = M.kind === 'tower' ? clamp(G.p.y - 140, 0, M.h - VH) : 0;
}
// foes on the field: each one leads a group (the battle fills it from the map's pool)
export function spawnFoes() {
  const M = G.map;
  G.foes = [];
  const list = M.kind === 'tower' ? M.foesT : (M.foes || []).map(([t, x]) => [t, x, null]);
  list.forEach(([type, x, y], i) => {
    const key = 'foe_' + M.id + '_' + i;
    if (G.beaten && G.beaten[key]) return;
    const elite = rnd(i * 7 + (S.time | 0) % 97 + M.lv) < 0.18 && M.lv >= 3;
    G.foes.push(makeFoe(type, x, y ?? groundAt(x), key, elite));
  });
  if (M.kind === 'tower' && M.bossT && !S.flags['boss_' + M.bossT.id]) { const b = makeFoe('boss', M.bossT.x, M.bossT.y, 'boss', false); b.boss = M.bossT.id; b.face = -1; G.foes.push(b); }
}
function makeFoe(type, x, y, key, elite) { return { type, x, y, home: x, face: -1, st: 'patrol', t: rnd(x) * 4, vx: 0, key, elite, at: 0, alert: 0 }; }
function makeNpc(n, M) {
  let x = n.x;
  if (n.door) {
    const use = n.id === 'innkeeper' ? 'inn' : n.id === 'smith' ? 'smith' : n.id === 'gambler' ? 'gamble' : 'shop';
    const b = (M.props || []).find((p) => p.t === 'house' && p.use === use);
    if (!b) return null;
    x = b.x + (b.doorX || 0); n = { ...n, atDoor: use, hidden: true };
  }
  if (n.when && !n.when()) return null;
  if (MEMBERS[n.id] && S.party[n.id]) return null; // already travelling with the party
  return { ...n, x, y: groundAt(x), face: n.face || 1, t: rnd(x) * 10, home: x };
}

// followers stand this far apart along the leader's path: a body's width (a sprite with its cape and the weapon in front is about 34 px wide)
export const FOLLOW_GAP = 36;
// the point `dist` pixels back along the trail
export function trailAt(dist) {
  const T = G.p ? [{ ...(G.trail[0] || {}), x: G.p.x, y: G.p.y, climb: G.p.st === 'climb', face: G.p.face }, ...G.trail] : G.trail; if (!T.length) return null;   // measured from where the leader is now
  let acc = 0;
  for (let i = 1; i < T.length; i++) { const d = Math.hypot(T[i].x - T[i - 1].x, T[i].y - T[i - 1].y); if (acc + d >= dist) { const k = d ? (dist - acc) / d : 0, a = T[i - 1], b = T[i]; return { ...b, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; } acc += d; }
  return T[T.length - 1];
}
// each follower walks his own steps: the walk cycle advances with the distance he really covered this frame (a run
// frame every 7 px, as the leader's), climbing sways with height, and he goes idle only after standing still a moment
export function updFollowers(dt) {
  const n = Math.max(1, S.active.length), p = G.p;
  G.fol = G.fol || [];
  for (let i = 1; i < n; i++) {
    const t = trailAt(i * ck(FOLLOW_GAP)); if (!t) continue;   // bodies are smaller in the fine pixel mode
    let f = G.fol[i];
    if (!f || f.reset) { f = G.fol[i] = { x: t.x, y: t.y, walk: 0, still: 99, face: p.face, anim: 'idle', frame: 0, climb: false }; }
    const dx = t.x - f.x, dy = t.y - f.y, d = Math.hypot(dx, dy);
    f.x = t.x; f.y = t.y; f.climb = !!t.climb;
    if (d > 0.2) { f.still = 0; f.walk += d; if (Math.abs(dx) > 0.2) f.face = Math.sign(dx); } else f.still += dt;
    // crossing the leader when he turns round: a short hop over him rather than walking through his body
    const side = Math.sign(f.x - p.x) || f.side || 1;
    if (f.side && side !== f.side && !f.climb && Math.abs(f.y - p.y) < 4) f.hopT = 0.34;
    f.side = side; f.hopT = Math.max(0, (f.hopT || 0) - dt); f.yo = f.hopT > 0 ? -Math.round(Math.sin(Math.PI * (1 - f.hopT / 0.34)) * 16) : 0;
    if (f.hopT > 0) { f.anim = 'jump'; f.frame = f.hopT > 0.24 ? 1 : f.hopT > 0.1 ? 2 : 3; }
    else if (f.climb) { f.anim = 'idle'; f.frame = Math.floor(f.y / 5) % 4; f.face = t.face; }
    else if (f.still < 0.08) { f.anim = 'run'; f.frame = Math.floor(f.walk / 7) % 12; }
    else { f.anim = 'idle'; f.frame = Math.floor(G.time * 6 + i * 1.7) % 4; if (f.still > 0.25) f.face = p.face; }
  }
}
// ---- 路人: passers-by in towns, the 50 candidates (candidates.js) on the party's own figure (render.js drawCivil), each
// town with the people who fit it. They walk a stretch of street, stop, look about, and one pair stands chatting. They
// never block the way or a talk prompt (drawn behind, not solid). No look walks in a town where a named townsperson
// wears the same sheet (folk.js): #20 (胡半仙's), #12 (錢萬里's) are placed elsewhere.
export const TOWN_PASSERS = {
  longmen: [2, 22, 15, 24, 1, 9, 34, 38, 8, 6, 35],               // 龍門村: farmers, woodcutter, cowherd, hunter, children
  tingyu: [11, 46, 47, 49, 48, 10, 13, 14, 17, 21, 25],           // 聽雨樓・十字街: merchants, 胡商, storyteller, drunk, beggar
  hanjiang: [23, 16, 41, 50, 27, 19, 37, 18, 3, 7, 12, 20],       // 寒江閣: fishermen and porters by the water, the 俠客
  shoupo: [39, 24, 22, 29, 16, 33, 15],                           // 瘦猴坡 by 黑風寨: a bandit lounging, hunters, escorts
  qianfo: [5, 40, 45, 26, 36, 34, 18, 35, 4],                     // 千佛寺: monks, the nun, a Daoist, pilgrims
  mengfu: [43, 44, 42, 30, 31, 32, 28, 33, 36, 29, 26],           // 武林盟府: officials, the noblewoman, guards, the general
};
const speedOf = (c) => (c.spec.civil.stoop ? 13 : c.h < 34 ? 30 : c.h > 50 ? 20 : 24);
// the step cycle covers as much ground as the stride, so feet never slide: 14 px for the usual stride of 3
const gaitOf = (c) => (OPT.walkVariety && c.spec.civil.gait) || null;
export function spawnWalkers(M) {
  G.walkers = [];
  const nums = TOWN_PASSERS[M.id]; if (!nums) return;
  let seed = M.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 99991; const r = () => { seed = (seed * 16807) % 2147483647; return (seed % 10000) / 10000; };
  nums.forEach((n, i) => {
    const c = CANDIDATES[n - 1], x = 110 + (i + r() * 0.8) * (M.w - 260) / nums.length;
    const gt = gaitOf(c), jit = 0.9 + r() * 0.2;   // no two walk in lockstep
    const fk = c.spec.sprite && FOLK[c.spec.sprite];   // a hand-drawn sheet: its own pace, one walk cycle per its cycle of ground
    G.walkers.push({ n, spec: c.spec, key: 'cand:' + n, h: c.h, speed: fk ? fk.speed * jit : gt ? gt.speed * jit : speedOf(c), period: fk ? fk.cycle : gt ? gt.period : 14, ph0: r(), x, home: x, y: groundAt(x), face: r() < 0.5 ? 1 : -1, st: 'pause', t: r() * 3, walk: 0, tx: x, seed: i * 1.7 });
  });
  // one pair stands talking (two grown-ups with free hands)
  const ad = G.walkers.filter((w) => w.h >= 38 && !['carrypole', 'pole', 'umbrella'].includes(w.spec.civil.stance));
  if (ad.length >= 2) { const a = ad[ad.length - 1], b = ad[ad.length - 2]; b.x = a.x + 24; b.home = b.x; a.chat = b.chat = true; a.face = 1; b.face = -1; a.st = b.st = 'chat'; a.y = groundAt(a.x); b.y = groundAt(b.x); }
}
function updWalkers(dt) {
  const M = G.map;
  for (const w of G.walkers || []) {
    w.t -= dt;
    if (w.st === 'chat') { if (w.t < 0) { w.t = 2 + Math.random() * 3; w.say = w.say ? 0 : 1.6; } else if (w.say) w.say = Math.max(0, w.say - dt); continue; }
    if (w.st === 'pause') { if (w.t < 0) { w.st = 'walk'; w.tx = Math.max(70, Math.min(M.w - 90, w.home + (Math.random() - 0.5) * 260)); } continue; }
    const d = w.tx - w.x, step = Math.min(Math.abs(d), w.speed * dt);
    if (Math.abs(d) < 1) { w.st = 'pause'; w.t = 1.5 + Math.random() * 3; continue; }
    w.face = Math.sign(d); w.x += w.face * step; w.walk += step; w.y = groundAt(w.x);
  }
}
// ---- the leader on the field
function makePlayer(x, y) { return { x, y, vx: 0, vy: 0, face: 1, ground: true, st: 'normal', t: 0, anim: 'idle', frame: 0, at: 0, coyote: 0, jbuf: 0, climb: null, dropT: 0 }; }
function updatePlayer(p, dt) {
  const M = G.map, ctl = !G.lock;
  p.t += dt; p.at += dt;
  const L = ctl && held.left, Rt = ctl && held.right, U = ctl && held.up, D = ctl && held.down;
  if (ctl && hit.jump) p.jbuf = 0.12; else p.jbuf = Math.max(0, p.jbuf - dt);
  if (p.ground) p.coyote = 0.09; else p.coyote = Math.max(0, p.coyote - dt);
  const want = (Rt ? 1 : 0) - (L ? 1 : 0);
  switch (p.st) {
    case 'normal': {
      p.vx = lerp(p.vx, want * 112, Math.min(1, dt * (p.ground ? 16 : 7)));
      if (want) p.face = want;
      // a ladder, rope or stair: up to climb, down at its top to climb down
      if (isTower() && (U || D)) {
        const Ld = ladderAt(M, p.x, p.y, D && p.ground);
        if (Ld && (U || (D && Math.abs(p.y - Ld.top) < 4))) { p.st = 'climb'; p.climb = Ld; p.x = Ld.x; p.vx = 0; p.vy = 0; p.ground = false; if (D) p.y += 3; break; }
      }
      if (p.jbuf > 0 && (p.ground || p.coyote > 0)) {
        const pl = isTower() ? standing(M, p.x, p.y) : null;
        if (D && pl && !pl.solid) { p.y += 3; p.ground = false; p.dropT = 0.25; }
        else { p.vy = -330; p.ground = false; p.coyote = 0; sfx.jump(); }
        p.jbuf = 0;
      }
      if (!held.jump && p.vy < -130) p.vy = -130;
      if (ctl && hit.atk && p.ground) { p.st = 'slash'; p.t = 0; p.vx = p.face * 40; sfx.swing(1); }
      break;
    }
    case 'slash': {
      p.vx = lerp(p.vx, 0, Math.min(1, dt * 10));
      if (p.t > 0.06 && p.t < 0.2) for (const e of G.foes) if (!e.dead && Math.abs(e.y - p.y) < 24 && (e.x - p.x) * p.face > -6 && (e.x - p.x) * p.face < ck(46)) { encounter(e, 'party'); return; }
      if (p.t > 0.3) p.st = 'normal';
      break;
    }
    case 'climb': {
      const Ld = p.climb; p.vx = 0;
      p.vy = U ? -78 : D ? 78 : 0;
      p.y += p.vy * dt; p.vy = 0;
      if (p.y <= Ld.top) { p.y = Ld.top; p.st = 'normal'; p.ground = true; p.climb = null; break; }
      if (p.y >= Ld.bot) { p.y = Ld.bot; p.st = 'normal'; p.ground = true; p.climb = null; break; }
      if (p.jbuf > 0 && want) { p.st = 'normal'; p.climb = null; p.vy = -220; p.vx = want * 110; p.face = want; p.jbuf = 0; }
      animPlayer(p);
      return;
    }
  }
  // physics
  if (!p.ground) p.vy = Math.min(p.vy + 950 * dt, 520);
  const yPrev = p.y;
  p.x += p.vx * dt; p.y += p.vy * dt;
  const W = M.w || VW;
  if (p.x < 10) { p.x = 10; if (!isTower()) tryExit('left'); }
  if (p.x > W - 6) { p.x = W - 6; if (!isTower()) tryExit('right'); }
  p.dropT = Math.max(0, p.dropT - dt);
  if (isTower()) {
    if (p.ground) { const pl = standing(M, p.x, p.y); if (!pl) p.ground = false; }
    if (!p.ground && p.vy >= 0) { const y = landOn(M, p.x, yPrev, p.y, p.dropT > 0); if (y != null) { p.y = y; p.vy = 0; p.ground = true; if (yPrev < y - 20) sfx.land(); } }
    if (p.y > M.h + 40) { p.y = M.floorY[0]; p.x = 30; }
  } else {
    const g2 = groundAt(p.x);
    const onPl = (x, y) => M.platsH.find((pl) => x > pl.x0 && x < pl.x1 && Math.abs(y - pl.y) < 1.5);
    if (p.ground) { const pl = onPl(p.x, p.y); if (pl) p.y = pl.y; else if (p.y < g2 - 4 && !onPl(p.x, yPrev)) p.ground = false; else p.y = g2; }
    else {
      const pl = p.vy >= 0 && !(p.dropT > 0) ? M.platsH.find((q) => p.x > q.x0 && p.x < q.x1 && yPrev <= q.y + 1 && p.y >= q.y) : null;
      if (pl) { p.y = pl.y; p.vy = 0; p.ground = true; sfx.land(); }
      else if (p.y >= g2) { p.y = g2; p.vy = 0; p.ground = true; if (yPrev < g2 - 20) sfx.land(); }
    }
  }
  animPlayer(p);
}
function animPlayer(p) {
  let anim = 'idle', frame = Math.floor(p.at * 6) % 4;
  if (p.st === 'slash') { anim = 'attack'; frame = Math.min(5, Math.floor(p.t * 22)); }
  else if (p.st === 'climb') { anim = 'idle'; frame = Math.floor(p.y / 5) % 4; }   // hands on the rungs: the upright pose, swaying as he climbs
  else if (!p.ground) { anim = 'jump'; frame = p.vy < -200 ? 0 : p.vy < -60 ? 1 : p.vy < 60 ? 2 : p.vy < 200 ? 3 : 4; }
  else if (Math.abs(p.vx) > 20) { anim = 'run'; frame = Math.floor(p.at * 16) % 12; }
  p.anim = anim; p.frame = frame;
  // the followers walk the leader's trail
  // the trail only grows when the leader moves, so followers keep their spacing when he stands still
  const last = G.trail[0];
  p.moving = !last || Math.hypot(p.x - last.x, p.y - last.y) >= 2;
  if (p.moving) { G.trail.unshift({ x: p.x, y: p.y, face: p.face, anim, frame, climb: p.st === 'climb' }); if (G.trail.length > 120) G.trail.length = 120; }
}

// ---- foes on the field: they pace near home, chase when they see you on their level, and a touch is a battle
function updFoes(dt) {
  const p = G.p;
  for (const e of G.foes) {
    if (e.dead) continue;
    e.t += dt; e.at += dt;
    if (e.boss) { e.face = p.x > e.x ? 1 : -1; }
    else {
      const same = Math.abs(e.y - p.y) < 30, d = p.x - e.x;
      if (same && Math.abs(d) < 110 && G.safeT <= 0 && p.st !== 'climb') { e.st = 'chase'; e.alert = Math.min(1, e.alert + dt * 3); }
      else if (e.st === 'chase' && (!same || Math.abs(d) > 170)) e.st = 'patrol';
      if (e.st === 'chase') { e.face = Math.sign(d) || e.face; e.vx = lerp(e.vx, e.face * 70, Math.min(1, dt * 5)); }
      else { e.alert = Math.max(0, e.alert - dt); const tx = e.home + Math.sin(e.t * 0.6) * 40; e.vx = lerp(e.vx, clamp(tx - e.x, -1, 1) * 30, Math.min(1, dt * 3)); if (Math.abs(e.vx) > 4) e.face = Math.sign(e.vx); }
      let nx = e.x + e.vx * dt;
      if (isTower()) { const pl = standing(G.map, e.x, e.y); if (pl) nx = clamp(nx, pl.x0 + 6, pl.x1 - 6); }
      e.x = clamp(nx, 10, (G.map.w || VW) - 10);
      if (!isTower()) e.y = groundAt(e.x);
    }
    // a touch
    if (G.safeT <= 0 && !G.lock && Math.abs(e.x - p.x) < ck(15) && Math.abs(e.y - p.y) < 22 && p.st !== 'slash') {
      const behind = !e.boss && Math.sign(e.x - p.x) === -p.face && e.st === 'chase';
      encounter(e, behind ? 'foe' : null); return;
    }
  }
}
export function encounter(e, first) {
  if (G.lock || G.battle) return;
  G.lock = true;
  ev('encounter', { foe: e, first });
}

// ---- interaction: the nearest person, door, chest or exit
function findPrompt() {
  const p = G.p, M = G.map;
  let best = null, bd = 26;
  const offer = (d, o) => { if (d < bd) { bd = d; best = o; } };
  for (const n of G.npcs) { if (n.hidden) continue; if (Math.abs(n.y - p.y) < 20) offer(Math.abs(n.x - p.x), { kind: 'npc', ref: n, label: '交談' }); }
  for (const c of G.chests) if (!c.open && Math.abs(c.y - p.y) < 20) offer(Math.abs(c.x - p.x), { kind: 'chest', ref: c, label: '開箱' });
  if (M.kind === 'tower') {
    if (M.exitT && S.flags['boss_' + M.bossT.id] && Math.abs(M.exitT.y - p.y) < 20) offer(Math.abs(M.exitT.x - p.x), { kind: 'exit', label: M.dir === 'down' ? '出洞' : '下塔' });
    if (Math.abs(M.entryT.y - p.y) < 20) offer(Math.abs(M.entryT.x - p.x) + 6, { kind: 'leave', label: '離開' });
  } else {
    for (const b of M.props || []) {
      if (b.t === 'towerDoor') offer(Math.abs(b.x - p.x), { kind: 'tower', ref: b, label: b.label });
      if (b.t === 'bell' && !S.flags['bell_' + b.x]) offer(Math.abs(b.x - p.x), { kind: 'bell', ref: b, label: '敲鐘' });
      if (b.t !== 'house' || !b.use || b.doorX == null) continue;
      offer(Math.abs(b.x + b.doorX - p.x), { kind: 'door', ref: b, label: b.use === 'inn' ? '投宿' : b.use === 'smith' ? '打鐵' : b.use === 'gamble' ? '賭石' : '入店' });
    }
  }
  G.prompt = p.ground && p.st === 'normal' ? best : null;
  G.ladderNear = M.kind === 'tower' && !!(ladderAt(M, p.x, p.y, false) || ladderAt(M, p.x, p.y, true));
}
function tryExit(side) {
  const M = G.map, to = M[side];
  if (!to) return;
  const warn = (msg) => { if (!G.exitWarned || G.time - G.exitWarned > 3) { G.exitWarned = G.time; ev('blocked', { msg }); } };
  if (side === 'right' && M.block && !S.flags[M.block]) { warn(M.blockSay); return; }
  if (side === 'right' && M.event && !S.flags[M.event.flag]) {
    const E = M.event;
    if (E.need && !S.flags[E.need]) { warn(E.needSay); return; }
    if (!G.lock) { G.lock = true; ev('townBoss', { boss: E.boss, flag: E.flag }); }   // the story fight happens here rather than leaving the way shut
    return;
  }
  ev('travel', { to, entry: side === 'right' ? 'left' : 'right' });
}
// story fights in towns: walk past the spot once the story allows it
function checkEvent() {
  const E = G.map.event;
  if (!E || S.flags[E.flag] || G.lock) return;
  if (E.need && !S.flags[E.need]) return;
  if (G.p.x > E.x) { G.lock = true; ev('townBoss', { boss: E.boss, flag: E.flag }); }
}

// ---- where to go next on this map (the HUD arrow, the marker on the field, the autopilot's hint)
const TOWER_BOSS = { t_baolong: 'leng', t_watch: 'heixiong2', t_cave: 'tu', t_pagoda: 'daoba', t_falls: 'bai' };
export function goalOf() {
  const M = G.map, p = G.p, f = S.flags;
  if (!M || !p) return null;
  if (M.kind === 'tower') {
    if (f['boss_' + M.bossT.id]) return { x: M.exitT.x, y: M.exitT.y, label: M.dir === 'down' ? '出洞' : '下塔' };
    const fi = M.floorY.findIndex((y) => Math.abs(y - p.y) < 3); if (fi < 0) return G.goal;
    if (M.floorY[fi] === M.bossT.y) return { x: M.bossT.x, y: M.bossT.y, label: '首領' };
    const L = M.dir === 'up' ? M.ladders.find((l) => l.floor === fi) : M.ladders.find((l) => l.floor === fi - 1);
    return L ? { x: L.x, y: M.dir === 'up' ? L.bot : L.top, label: M.dir === 'up' ? '↑ 往上' : '↓ 往下', ladder: true } : null;
  }
  const E = M.event;
  if (E && !f[E.flag]) {
    if (E.need && !f[E.need]) { const who = { bai_told: 'bai', liu_refused: 'liu' }[E.need]; const n = who && G.npcs.find((k) => k.id === who); if (n) return { x: n.x, y: n.y, label: n.name }; }
    return { x: E.x, y: groundAt(E.x), label: '前方' };
  }
  const door = (M.props || []).find((d) => d.t === 'towerDoor' && !f['boss_' + TOWER_BOSS[d.to]]);
  if (door && (!M.block || !f[M.block]) && (M.id !== 'shoupo' || door.to === (f.boss_heixiong2 ? 't_cave' : 't_watch'))) return { x: door.x, y: groundAt(door.x), label: door.label };
  if (M.right && !(M.block && !f[M.block])) return { x: M.w - 6, y: groundAt(M.w - 6), label: '往' + MAPS[M.right].name, exit: true };
  return null;
}
// ---- one step of the field
export function step(dt) {
  G.time += dt; S.time += dt; G.safeT = Math.max(0, G.safeT - dt);
  updatePlayer(G.p, dt);
  updFollowers(dt);
  updWalkers(dt);
  if (!G.lock) updFoes(dt);
  for (const n of G.npcs) n.t += dt;
  for (const t of G.texts) { t.t += dt; t.y -= dt * 22; }
  G.texts = G.texts.filter((t) => t.t < 0.9);
  for (const t of G.toasts) t.t += dt;
  G.toasts = G.toasts.filter((t) => t.t < t.dur);
  for (const f of G.fx) f.t += dt;
  G.fx = G.fx.filter((f) => f.t < (f.life || 1));
  checkEvent();
  findPrompt();
  G.goal = goalOf();
  // a nudge when someone lingers without getting anywhere
  G.nudgeT = (G.nudgeT || 0) + dt;
  if (G.nudgeT > 45 && !G.lock && !G.demo) { G.nudgeT = -45; ev('nudge'); }
  G.shake = Math.max(0, G.shake - dt * 12); G.flash = Math.max(0, G.flash - dt * 3);
  const M = G.map, W = M.w || VW;
  const tgt = clamp(G.p.x - VW / 2 + G.p.face * 24, 0, Math.max(0, W - VW));
  G.cam = lerp(G.cam, tgt, Math.min(1, dt * 5));
  if (M.kind === 'tower') { const ty = clamp(G.p.y - 140, 0, M.h - VH); G.camY = lerp(G.camY, ty, Math.min(1, dt * 5)); }
}
export { MAPS, rand };
