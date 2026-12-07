// 回合制戰鬥: touching a foe on the field turns the spot into a turn-based battle. The party lines up on the left, the foes
// on the right, on the same backdrop. Turns follow speed on a CTB order bar; commands are 攻擊 / 武學 / 防禦 / 物品 / 換人 /
// 逃跑. Elements, 異狀 (點穴 中毒 流血 冰封 灼燒 破防 內傷), buffs, 合擊 when partners stand together, bosses with phases and
// telegraphed ultimates that enough damage can break (破招). Every action is a coroutine (a generator yielding seconds),
// so the whole battle can be stepped with a fixed clock by the tests.
import { VW, VH, clamp, lerp, rnd, R, px, crescent, shade, PXM } from './util.js';
// a length on a fighter (his size: his scale, and 3/4 in the fine pixel mode, util.js PXM)
const us = (u) => (u.scale || 1) * PXM.k;
import { G, S, toast, gainExp, leadId } from './game.js';
import { MEMBERS, SKILLS, COMBOS, STATUS, skillsOf, skillTier, memberStats, MASTERY, nextSkill } from './party.js';
import { GRUNTS, ETYPES, ESK, BOSSES, bossSpec, villainSpec } from './chars.js';
import { HEROES, POSES, drawBlade, drawBall } from './cast.js';
import { rollDrop, rollQuality, itemBlade, rand, itemName, makeItem, UNI } from './items.js';
// each kind of foe's elite form carries a unique of its own (Moonshadow Castle II's elite drops)
export const ELITE_DROP = { louluo: '聚義腰帶', biaoshou: '黑風鏢', langya: '熊皮', wolf: '踏雪無痕', dog: '飛石子', zhifa: '鐵鍊', cike: '易容刺客的夜行衣', youming: '幽冥毒鏢', xuedao: '血刀', wanghun: '劍冢遺鋒', jiaseng: '千佛木杖', puppet: '天機環', hufu: '盟主府斬馬刀' };
import { ITEMS } from './story.js';
import { sfx } from './audio.js';
import { PL, plSpecial, plHitTime } from './pl.js';

export const HERO = Object.fromEntries(HEROES.map((h) => [h.id, h]));
const ev = (type, o = {}) => { G.stats[type] = (G.stats[type] || 0) + 1; G.events.push({ type, ...o }); };
let B = null;
export const battle = () => B;

// ---- units
function partyUnit(id, slot) {
  const m = S.party[id], st = memberStats(m), H = HERO[id];
  const wpn = m.eq.weapon, blade = itemBlade(wpn) || H.blade;
  return { side: 'p', id, m, name: MEMBERS[id].name, spec: { ...H, blade }, st, hp: m.hp, maxHp: st.maxHp, qi: m.qi, maxQi: st.maxQi, atk: st.atk, def: st.def, spd: st.spd,
    crit: st.crit, cdmg: st.cdmg, eva: st.eva, res: { ice: st.rIce, fire: st.rFire, psn: st.rPsn, thu: st.rThu }, status: {}, wait: 0, slot, ko: m.hp <= 0, anim: 'idle', frame: 0, at: rnd(slot) * 3, face: 1, scale: 1, imbue: null };
}
const ELITE = [['狂暴', { atk: 1.35 }, '#ff5a3a'], ['鐵壁', { def: 2 }, '#c8c8d8'], ['迅捷', { spd: 1.45 }, '#9affd8'], ['毒體', { on: ['poison', 40, 3] }, '#7aff5a'], ['寒冰', { on: ['freeze', 18, 1] }, '#9ae8ff'], ['吸血', { ls: 0.3 }, '#ff3050'], ['烈焰', { on: ['burn', 35, 3] }, '#ff9a30']];
function foeUnit(type, lv, slot, elite) {
  const T = ETYPES[type], k = 1 + (lv - 1) * 0.16, beast = T.kind === 'beast';
  const u = { side: 'e', type, name: beast ? T.name : GRUNTS[type].name, spec: beast ? null : GRUNTS[type], kind: beast ? 'beast' : 'human', sprite: T.sprite,
    hp: Math.round(T.hp * (1 + (lv - 1) * 0.22) * 1.25), atk: Math.round(T.atk * k), def: Math.round(T.def * k), spd: T.spd + lv * 0.08, crit: 5, cdmg: 50, eva: 4, res: { ...(T.res || {}) },
    skills: T.skills, exp: Math.round(T.exp * k * 1.2), gold: Math.round(T.gold * k), lv, status: {}, wait: 0, slot, anim: 'idle', frame: 0, at: rnd(slot + 3) * 3, face: -1, scale: 1, ghost: GRUNTS[type] && GRUNTS[type].ghost };
  if (elite) {
    const [an, mod, col] = ELITE[Math.floor(rand() * ELITE.length)];
    u.elite = { name: an, col, ...mod }; u.name = '精英・' + an + u.name.replace(/^.*?(?=\S{2,4}$)/, '');
    u.hp = Math.round(u.hp * 2.6); u.atk = Math.round(u.atk * (mod.atk || 1.2)); u.def = Math.round(u.def * (mod.def || 1.2)); u.spd *= mod.spd || 1.05; u.exp *= 3; u.gold *= 3;
  }
  u.maxHp = u.hp;
  return u;
}
function bossUnit(id, slot) {
  const Bs = bossSpec(id);
  const u = { side: 'e', type: id, boss: id, name: Bs.name, title: Bs.title, spec: Bs, kind: 'human', hp: Bs.hp, maxHp: Bs.hp, atk: Bs.atk, def: Bs.def, spd: Bs.spd, crit: 8, cdmg: 50, eva: 3,
    res: { ...(Bs.res || {}) }, skills: Bs.moves, ults: Bs.ults, exp: Bs.exp, gold: Bs.gold, lv: Bs.lv, status: {}, wait: 0, slot, anim: 'idle', frame: 0, at: 0, face: -1, scale: 1, phase: 0, ultCd: 2, charge: null };
  return u;
}
// ---- the stage: where everyone stands (screen pixels on the 384x216 buffer)
function homeOf(u) {
  const line = B.line;
  if (u.side === 'p') { const i = u.slot; return [92 - i * 30, line + [0, 7, -7][i % 3]]; }
  const foes = B.foes.filter((f) => !f.gone), n = Math.max(foes.length, 1), i = u.slot;
  return [u.boss ? 292 : 236 + (i % 4) * 36 + (n <= 2 ? 24 : 0), line + [0, 7, -7, 3][i % 4]];
}
function place(u) { const [x, y] = homeOf(u); u.hx = x; u.hy = y; if (u.x == null) { u.x = x; u.y = y; } }

// ---- starting a battle. o: { foes: [types], lv, elite, boss, first: 'party'|'foe'|null, fieldFoe, line, story }
export function startBattle(o) {
  const line0 = o.line ?? 184, lift = Math.max(0, line0 - 136);
  B = { o, phase: 'intro', t: 0, line: line0 - lift, lift, units: [], party: [], foes: [], reserve: [], log: [], fx: [], texts: [], co: null, waitT: 0, sel: null, menu: null, turn: null,
    dark: 0, shake: 0, result: null, first: o.first, combos: 0, ults: 0, breaks: 0, skillsUsed: 0, itemsUsed: 0, mastery: [] };
  S.active.forEach((id, i) => B.party.push(partyUnit(id, i)));
  B.reserve = S.roster.filter((id) => !S.active.includes(id));
  if (o.boss) { const b = bossUnit(o.boss, 0); B.foes.push(b); B.boss = b; (o.adds || []).forEach((t, i) => B.foes.push(foeUnit(t, b.lv, i + 1))); }
  else o.foes.forEach((t, i) => B.foes.push(foeUnit(t, o.lv, i, i === 0 && o.elite)));
  B.units = [...B.party, ...B.foes];
  for (const u of B.units) place(u);
  // party enters from the left, foes from the right
  for (const u of B.party) u.x = u.hx - 120; for (const u of B.foes) u.x = u.hx + 140;
  for (const u of B.units) {
    const base = 100 / effSpd(u);
    u.wait = base * (0.55 + rand() * 0.5);
    if (o.first === 'party') u.wait = u.side === 'p' ? base * 0.15 * (1 + u.slot * 0.2) : base * 1.1;
    if (o.first === 'foe') u.wait = u.side === 'e' ? base * 0.15 * (1 + u.slot * 0.2) : base * 1.1;
  }
  B.co = introCo();
  ev('battleStart', { boss: o.boss, first: o.first });
  return B;
}
function* introCo() {
  for (let k = 0; k <= 1; k += 1 / 20) { for (const u of B.units) { u.x = lerp(u.side === 'p' ? u.hx - 120 : u.hx + 140, u.hx, 1 - Math.pow(1 - k, 3)); u.anim = 'run'; u.frame = Math.floor(B.t * 16) % 12; } yield 0.02; }
  for (const u of B.units) { u.x = u.hx; u.anim = 'idle'; }
  if (B.first === 'party') { say('先發制人！', '#ffe080'); yield 0.6; }
  if (B.first === 'foe') { say('遭到偷襲！', '#ff7060'); yield 0.6; }
  if (B.boss && B.boss.spec.line) ev('bossLine', { lines: B.boss.spec.line, who: B.boss.title + '・' + B.boss.name });
  B.phase = 'run';
}
function say(text, col = '#ffe8c0') { B.banner = { text, col, t: 0 }; }

// ---- speed and the order bar
const alive = (u) => !u.ko && !u.gone && u.hp > 0;
export function effSpd(u) { let s = u.spd; if (u.status.spdUp) s *= 1.3; if (u.status.spdDn) s *= 0.72; if (u.status.bind) s *= 0.55; return Math.max(2, s); }
function actors() { return B.units.filter((u) => alive(u) && (u.side === 'e' || B.party.includes(u))); }
export function orderPreview(n = 9) {
  const sim = actors().map((u) => ({ u, w: u.wait }));
  const out = [];
  for (let i = 0; i < n && sim.length; i++) { sim.sort((a, b) => a.w - b.w); const f = sim[0]; out.push(f.u); const dw = f.w; for (const s of sim) s.w -= dw; f.w = 100 / effSpd(f.u); }
  return out;
}
function nextActor() {
  const list = actors(); if (!list.length) return null;
  list.sort((a, b) => a.wait - b.wait);
  const u = list[0], dw = u.wait;
  for (const v of list) v.wait -= dw;
  return u;
}
const endTurn = (u, rank = 1) => { u.wait = (100 / effSpd(u)) * rank; };

// ---- the per-frame update
export function updBattle(dt) {
  if (!B) return;
  B.t += dt; B.dark = Math.max(0, B.dark - dt * 0.6); G.flash = Math.max(0, G.flash - dt * 3); B.shake = Math.max(0, B.shake - dt * 10);
  if (B.banner) { B.banner.t += dt; if (B.banner.t > 1.4) B.banner = null; }
  for (const u of B.units) {
    u.at += dt;
    if (u.tw) { u.tw.t += dt; const k = clamp(u.tw.t / u.tw.d); const e = u.tw.ease ? 1 - Math.pow(1 - k, 3) : k; u.x = lerp(u.tw.x0, u.tw.x1, e); u.y = lerp(u.tw.y0, u.tw.y1, e) - (u.tw.arc || 0) * Math.sin(Math.PI * k); if (k >= 1) u.tw = null; }
    if (u.flash) u.flash = Math.max(0, u.flash - dt);
    if (u.animT != null) { u.animT += dt; }
    // a PixelLab sheet's anims run on their own clock from the moment they begin (render.js renderBattle)
    const k = u.ko ? 'hurt2' : u.flash > 0 ? 'hurt1' : u.victory ? 'win' : u.anim === 'crouch' ? 'crouch' + u.frame : u.anim;
    if (u._plK !== k) { u._plK = k; u._plT = B.t; }
  }
  for (const f of B.fx) f.t += dt;
  B.fx = B.fx.filter((f) => f.t < f.life);
  for (const t of B.texts) { t.t += dt; t.y -= dt * 18; }
  B.texts = B.texts.filter((t) => t.t < 1.1);
  // the coroutine
  if (B.co) {
    if (B.waitT > 0) { B.waitT -= dt; return; }
    const r = B.co.next();
    if (r.done) B.co = null; else B.waitT = r.value || 0;
    return;
  }
  if (B.phase === 'run') nextTurn();
}
function nextTurn() {
  const res = outcome(); if (res) { finish(res); return; }
  const u = nextActor(); if (!u) return;
  B.turn = u;
  B.co = turnCo(u);
}
function outcome() {
  if (B.party.every((u) => !alive(u))) return 'lose';
  if (B.boss && B.boss.spec.end && B.boss.hp <= B.boss.maxHp * B.boss.spec.end.at) return 'yield';
  if (B.foes.every((u) => !alive(u))) return 'win';
  return null;
}
// the start of a turn: what hurts, what holds you, then the action
function* turnCo(u) {
  u.defend = false;
  const st = u.status;
  const dot = (frac, col, label) => { const d = Math.max(1, Math.round(u.maxHp * frac * (u.boss ? 0.35 : 1))); hurt(u, d, col); popT(u, label + ' ' + d, col); };
  if (st.poison) { dot(0.06, '#7aff5a', '毒'); yield 0.35; }
  if (st.burn) { dot(0.05, '#ff8a30', '灼'); yield 0.35; }
  if (st.inner && u.side === 'p') { u.qi = Math.max(0, u.qi - Math.round(u.maxQi * 0.1)); }
  if (st.regen) { heal(u, Math.round(u.maxHp * 0.08)); yield 0.25; }
  if (u.side === 'p') { const g = u.st; if (g.regen) heal(u, g.regen); if (g.qregen) u.qi = Math.min(u.maxQi, u.qi + g.qregen); u.qi = Math.min(u.maxQi, u.qi + Math.round(u.maxQi * 0.05)); }
  if (!alive(u)) { yield 0.3; tick(u); return; }
  if (st.stun || st.freeze) { popT(u, st.freeze ? '冰封' : '點穴', st.freeze ? '#9ae8ff' : '#ffe060'); yield 0.6; tick(u); endTurn(u, 0.8); return; }
  if (u.side === 'p') {
    if (B.auto) { const a = B.auto(u); yield* act(u, a); }
    else { B.phase = 'command'; B.menu = { u, level: 'top', sel: B.lastCmd && B.lastCmd[u.id] || 0 }; ev('command', { u }); while (B.phase === 'command' || B.phase === 'target') yield 0; yield* act(u, B.chosen); B.chosen = null; }
  } else yield* foeTurn(u);
  tick(u);
  B.phase = 'run';
}
function tick(u) {
  for (const k of Object.keys(u.status)) { if (k === 'charge') continue; u.status[k]--; if (u.status[k] <= 0) delete u.status[k]; }
  if (u.status.bleed && alive(u)) { const d = Math.max(1, Math.round(u.maxHp * 0.05 * (u.boss ? 0.35 : 1))); hurt(u, d, '#ff4a4a'); popT(u, '血 ' + d, '#ff4a4a'); }
}
// the player chose: called by the battle UI
export function choose(action) { B.chosen = action; B.phase = 'acting'; B.menu = null; if (action.cmd && action.cmd !== 'flee') { B.lastCmd = B.lastCmd || {}; B.lastCmd[action.u.id] = Math.max(0, ['attack', 'skill', 'defend', 'item', 'swap'].indexOf(action.cmd)); } }   // a failed 逃跑 is not remembered as the next default

// ---- damage
function popT(u, text, col, big) { B.texts.push({ x: u.x + (rnd(B.t * 9) - 0.5) * 10, y: u.y - 46 * us(u), text, col, t: 0, big }); }
function hurt(u, d, col) { if (G.god && u.side === 'p') d = Math.min(d, Math.max(0, u.hp - 1)); u.hp = Math.max(0, u.hp - d); u.flash = 0.12; u.hitT = B.t; if (u.hp <= 0) ko(u); if (u.boss && u.charge) u.charge.dmg += d; checkPhase(u); }
function heal(u, n) { if (!alive(u)) return 0; const k = u.status.inner ? 0.5 : 1, h = Math.round(n * k * (1 + ((u.st && u.st.heal) || 0) / 100)); u.hp = Math.min(u.maxHp, u.hp + h); popT(u, '+' + h, '#7aff9a'); return h; }
function ko(u) { u.ko = true; u.status = {}; u.charge = null; u.anim = 'hurt'; if (u.side === 'e') { u.dieT = 0; sfx.slash(); } else sfx.hurt(); }
function resOf(u, elem) { return (u.res && u.res[elem]) || 0; }
// one blow. o: { pow, elem, crit, st, drain, noRider, combo }
function strike(src, tgt, o) {
  if (!alive(tgt)) return 0;
  const pe = src.side === 'p';
  // evade
  const eva = tgt.status.freeze || tgt.status.stun ? 0 : tgt.eva - (pe ? (src.st.acc - 95) : 0);
  if (!o.sure && rand() * 100 < eva) { popT(tgt, '閃', '#c8d8ff'); return 0; }
  let atk = src.atk * (src.status.atkUp ? 1.3 : 1) * (src.status.atkDn ? 0.75 : 1);
  let def = tgt.def * (tgt.status.brk ? 0.45 : 1) * (tgt.status.defUp ? 1.45 : 1) * (tgt.status.burn ? 0.85 : 1);
  let dmg = atk * o.pow * (o.tierK || 1) * 60 / (60 + def);
  const elem = o.elem || (src.imbue && src.status.atkUp ? src.imbue : 'phys');
  dmg *= 1 - resOf(tgt, elem) / 100;
  // the gear's elemental damage rides on every blow
  if (pe && !o.noRider) for (const e of ['ice', 'fire', 'psn', 'thu']) if (src.st[e]) dmg += src.st[e] * (o.pow > 1 ? 0.8 + o.pow * 0.25 : 1) * (1 - resOf(tgt, e) / 100);
  if (tgt.status.freeze && elem === 'phys') { dmg *= 1.5; delete tgt.status.freeze; popT(tgt, '碎冰', '#e8faff'); }
  let crit = rand() * 100 < src.crit + (o.crit || 0);
  if (crit) dmg *= 1 + src.cdmg / 100;
  if (tgt.defend) dmg *= 0.5;
  if (tgt.status.shield) dmg *= 0.6;
  if (pe && tgt.boss && src.st.dmgBoss) dmg *= 1 + src.st.dmgBoss / 100;
  if (B.finaleBoost && pe && o.combo) dmg *= 2.5;
  dmg = Math.max(1, Math.round(dmg * (0.9 + rand() * 0.2)));
  hurt(tgt, dmg);
  popT(tgt, String(dmg), crit ? '#ffd040' : pe ? '#ffffff' : '#ff6a5a', crit);
  if (crit) popT(tgt, '會心', '#ffd040');
  spark(tgt, crit ? 12 : 7, pe ? (src.spec.qi ? src.spec.qi.light : '#ffffff') : '#ff8a6a');
  sfx.hit(crit || o.pow > 1.6);
  if (crit || o.pow > 1.8) B.shake = Math.max(B.shake, 3);
  // statuses: the move's own, the gear's on-hit, an elite's
  const tryStatus = (s, ch, turns) => { if (!s || !alive(tgt)) return; const resist = (tgt.side === 'p' ? tgt.st.sres : tgt.boss ? 45 : 0); if (rand() * 100 < ch * (1 - resist / 100)) { tgt.status[s] = Math.max(tgt.status[s] || 0, turns + (s === 'stun' || s === 'freeze' ? 0 : 0)); popT(tgt, STATUS[s].name, STATUS[s].col); if (s === 'freeze' || s === 'stun') tgt.wait += 4; } };
  if (o.st) tryStatus(o.st[0], o.st[1], o.st[2]);
  if (pe) for (const [s, ch] of Object.entries(src.st.onHit)) if (ch) tryStatus(s, ch, s === 'stun' || s === 'freeze' ? 1 : 3);
  if (!pe && src.elite && src.elite.on) tryStatus(...src.elite.on);
  // drain, lifesteal, qi steal
  if (pe) { const ls = (src.st.ls || 0) / 100 + (o.drain || 0); if (ls > 0) heal(src, Math.max(1, Math.round(dmg * ls))); if (src.st.qs) src.qi = Math.min(src.maxQi, src.qi + Math.round(dmg * src.st.qs / 100)); src.qi = Math.min(src.maxQi, src.qi + 2); }
  else if (src.elite && src.elite.ls) heal(src, Math.round(dmg * src.elite.ls));
  // thorns and counters (single melee blows on the party)
  if (!pe && alive(tgt) && o.melee) {
    if (tgt.st.thorns) { const t2 = Math.round(tgt.st.thorns); hurt(src, t2); popT(src, '反震 ' + t2, '#e8d8ff'); }
    if (tgt.st.counter && rand() * 100 < tgt.st.counter && alive(src)) B.counter = tgt;
  }
  return dmg;
}
function spark(u, n, col) { for (let i = 0; i < n; i++) B.fx.push({ k: 'spark', x: u.x, y: u.y - 22 * us(u), vx: (rand() - 0.5) * 160, vy: (rand() - 0.9) * 140, col, t: 0, life: 0.3 + rand() * 0.2 }); }

// ---- boss phases: thresholds, unmasking, men called in
function checkPhase(u) {
  if (!u.boss || u.ko) return;
  const P = u.spec.phases || [];
  const next = P[u.phase];
  if (next && u.hp <= u.maxHp * next.at) { u.phase++; B.pendingPhase = { u, P: next }; }
  if (u.spec.final && u.unmasked && u.hp <= u.maxHp * 0.25 && !B.finale) { B.finale = true; B.pendingFinale = true; }
}
function* runPhase() {
  const { u, P } = B.pendingPhase; B.pendingPhase = null;
  B.dark = 1; B.shake = 4; sfx.drum(0.8); ev('bossPhase', { u });
  u.charge = null; delete u.status.charge;
  if (P.say) ev('bossLine', { lines: [P.say], who: u.title + '・' + u.name });
  yield 0.6;
  if (P.unmask) {
    for (let i = 0; i < 16; i++) B.fx.push({ k: 'puff', x: u.x + (rand() - 0.5) * 20 * us(u), y: u.y - rand() * 40 * us(u), vx: (rand() - 0.5) * 40, vy: -20 - rand() * 30, col: '#d8d0c8', t: 0, life: 0.9 });
    const V = villainSpec(P.unmask);
    u.spec = { ...u.spec, ...V, phases: u.spec.phases, end: u.spec.end, final: u.spec.final, line: null };
    u.name = V.name; u.title = V.title; u.unmasked = true;
    if (P.hpTo) { u.maxHp = P.hpTo; u.hp = Math.round(P.hpTo * 0.98); }
    if (P.ults) u.ults = P.ults;
    ev('unmask', { u });
    yield 0.9;
  }
  if (P.moves) u.skills = P.moves;
  if (P.summon) for (const t of P.summon) { const f = foeUnit(t, u.lv, B.foes.length, false); B.foes.push(f); B.units.push(f); place(f); f.x = f.hx + 140; f.tw = { x0: f.x, y0: f.hy, x1: f.hx, y1: f.hy, t: 0, d: 0.5, ease: true }; f.wait = 100 / effSpd(f); }
  if (P.summon) { relayout(); yield 0.6; }
}
function relayout() { const live = B.foes.filter((f) => !f.gone); live.forEach((f, i) => { f.slot = i; const [x, y] = homeOf(f); f.hx = x; f.hy = y; if (!f.tw) f.tw = { x0: f.x, y0: f.y, x1: x, y1: y, t: 0, d: 0.3 }; }); }

// ---- the party acts
export function comboReady(u, c) {
  if (c.a !== u.id && c.b !== u.id) return false;
  const other = B.party.find((p) => p.id === (c.a === u.id ? c.b : c.a));
  return other && alive(other) && !other.status.stun && !other.status.freeze;
}
export const costOf = (u, cost) => Math.max(1, Math.round(cost * (1 - (u.st.cost || 0) / 100)));
function* act(u, a) {
  if (!a) { endTurn(u); return; }
  if (a.cmd === 'attack') { yield* doAttack(u, a.tgt); endTurn(u); }
  else if (a.cmd === 'skill') { const s = SKILLS[a.id]; u.qi -= costOf(u, s.cost); yield* doSkill(u, s, a.tgt); endTurn(u, s.rank || (s.big ? 1.15 : 1)); }
  else if (a.cmd === 'combo') { const c = COMBOS[a.id]; const other = B.party.find((p) => p.id === (c.a === u.id ? c.b : c.a)); const cost = B.finaleBoost && a.id === 'fengdao' ? 0 : c.cost; u.qi -= costOf(u, cost); other.qi = Math.max(0, other.qi - costOf(other, cost)); yield* doCombo(u, other, c, a.tgt); endTurn(u); other.wait += 100 / effSpd(other) * 0.8; }
  else if (a.cmd === 'defend') { u.defend = true; u.qi = Math.min(u.maxQi, u.qi + Math.round(u.maxQi * 0.12)); popT(u, '防禦', '#8ab0ff'); u.anim = 'crouch'; u.frame = 1; yield 0.4; endTurn(u, 0.6); }
  else if (a.cmd === 'item') { yield* useItemCo(u, a.id, a.tgt); endTurn(u, 0.8); }
  else if (a.cmd === 'swap') { yield* swapCo(u, a.id); }
  else if (a.cmd === 'flee') { yield* fleeCo(u); }
  if (B.counter) { const c = B.counter; B.counter = null; }
  if (B.pendingPhase) yield* runPhase();
  if (B.pendingFinale) { B.pendingFinale = false; B.finaleBoost = true; ev('finale'); yield 1.0; }
}
// moving in to strike and back
function* goTo(u, x, y, d = 0.22, arc = 0) { u.tw = { x0: u.x, y0: u.y, x1: x, y1: y, t: 0, d, ease: true, arc }; u.anim = 'run'; while (u.tw) { u.frame = Math.floor(u.at * 18) % 12; yield 0; } }
function* swing(u) { u.anim = 'attack'; for (let f = 0; f < 6; f++) { u.frame = f; yield 0.035; } }
// the PixelLab sheet a unit wears (pl.js) and the special anim it plays for a skill (null: the plain attack)
function plOf(u) { const id = u.side === 'p' ? u.id : u.boss ? (u.unmasked ? u.spec.id : u.spec.v) : u.kind === 'beast' ? null : u.type; return id && PL[id] ? id : null; }
const specialOf = (u, skill) => (skill ? plSpecial(plOf(u), skill) : null);
// a special's wind-up: the anim starts and runs on its own clock; this waits until its blow lands
function* special(u, anim) { u.anim = anim; u.frame = 0; yield plHitTime(plOf(u), anim); }
function* back(u) { u.face = -u.face; yield* goTo(u, u.hx, u.hy, 0.2); u.face = u.side === 'p' ? 1 : -1; u.anim = 'idle'; }
function frontOf(t, side) { return [t.x + (side === 'p' ? -26 : 26) * us(t), t.y]; }
function* doAttack(u, tgt) {
  if (!alive(tgt)) tgt = B.foes.find(alive); if (!tgt) return;
  if (u.spec.blade && u.spec.blade.ball) { yield* kickBall(u, [tgt], { pow: 1 }); return; }
  yield* goTo(u, ...frontOf(tgt, 'p'));
  yield* swingHit(u, () => strike(u, tgt, { pow: 1 }));
  yield* back(u);
}
function* swingHit(u, hitFn, sp = null) {
  if (sp) { yield* special(u, sp); slashFx(u); hitFn(); yield 0.25; return; }
  u.anim = 'attack'; for (let f = 0; f < 6; f++) { u.frame = f; if (f === 3) { slashFx(u); hitFn(); } yield 0.035; } yield 0.12; }
function slashFx(u) { const q = (u.spec.qi) || { mid: '#c8d0dc', light: '#ffffff' }; B.fx.push({ k: 'slash', x: u.x + u.face * 18 * us(u), y: u.y - 22 * us(u), face: u.face, col: q.mid, light: q.light, t: 0, life: 0.18 }); sfx.swing(1); }
// 奕碩's ball: kicked across, bounces back
function* kickBall(u, tgts, o, big, sp = null) {
  if (sp) yield* special(u, sp); else { u.anim = 'attack'; u.frame = 1; yield 0.08; u.frame = 3; }
  const B2 = u.spec.blade, q = u.spec.qi;
  for (const t of tgts) {
    if (!alive(t)) continue;
    const f = { k: 'ball', x: u.x + 12 * us(u), y: u.y - 8 * us(u), x0: u.x + 12 * us(u), y0: u.y - 8 * us(u), x1: t.x, y1: t.y - 20 * us(t), t: 0, life: 9, d: 0.28, ball: B2, wind: big ? q : null };
    B.fx.push(f); sfx.swing(1.3);
    yield 0.28; strike(u, t, o); f.x0 = t.x; f.y0 = t.y - 20 * us(t); f.x1 = u.x + 10 * us(u); f.y1 = u.y - 8 * us(u); f.t = 0; f.back = true; yield 0.1;
    f.life = f.t + 0.25;
  }
  yield 0.2; u.anim = 'idle';
}
function tgtList(u, s, tgt) {
  if (s.tgt === 'all') return B.foes.filter(alive);
  if (s.tgt === 'rand') { const L = B.foes.filter(alive), out = []; for (let i = 0; i < (s.hits || 3); i++) if (L.length) out.push(L[Math.floor(rand() * L.length)]); return out; }
  if (s.tgt === 'allies') return B.party.filter(alive);
  if (s.tgt === 'self') return [u];
  return [tgt];
}
function* doSkill(u, s, tgt) {
  const m = u.m; m.uses[s.id] = (m.uses[s.id] || 0) + 1;
  const before = m.uses[s.id] - 1, tierB = tierFromUses(before), tierA = tierFromUses(m.uses[s.id]);
  if (tierA > tierB) B.mastery.push({ id: u.id, skill: s.id, tier: tierA + (u.st.skill || 0) });
  const tier = skillTier(m, s.id) + (u.st.skill || 0), tierK = 1 + 0.12 * (tier - 1);
  B.skillsUsed++;
  if (s.card) ev('move', { name: s.name, seal: u.spec.seal, col: u.spec.qi && u.spec.qi.flash, canon: s.canon });
  else ev('moveSmall', { name: s.name, u });
  const L = tgtList(u, s, tgt), o = { pow: s.pow, elem: s.elem, st: s.st, crit: s.crit, drain: s.drain, tierK };
  const sp = specialOf(u, s.id);   // the sheet's own move for this skill
  if (s.anim === 'buff' || s.anim === 'heal' || s.heal || s.revive) {
    if (sp) { u.anim = sp; u.frame = 0; } else { u.anim = 'crouch'; u.frame = 2; } aura(u, s.heal || s.revive ? '#7aff9a' : (u.spec.qi.mid));
    yield 0.35;
    for (const t of (s.tgt === 'ko' ? [tgt] : L)) {
      if (s.revive && t && t.ko) { t.ko = false; t.hp = 1; heal(t, Math.round(t.maxHp * s.revive * tierK)); t.anim = 'idle'; aura(t, '#ffffff'); }
      if (s.heal) heal(t, Math.round(t.maxHp * s.heal * tierK));
      if (s.cleanse) for (const k of Object.keys(t.status)) if (STATUS[k] && STATUS[k].bad) delete t.status[k];
      for (const [b, n] of s.buff || []) { t.status[b] = n + Math.floor((tier - 1) / 2); popT(t, STATUS[b].name, STATUS[b].col); }
      if (s.imbue) t.imbue = s.imbue;
      aura(t, '#e8ffe8');
    }
    sfx.heal(); yield 0.4; u.anim = 'idle'; return;
  }
  if (s.anim === 'ball') { yield* kickBall(u, s.tgt === 'one' ? [tgt] : L, o, s.big, sp); if (s.dispel) for (const t of L) for (const k of ['atkUp', 'defUp', 'spdUp', 'shield', 'regen']) delete t.status[k]; return; }
  if (s.anim === 'slash' && s.tgt === 'one') {
    yield* goTo(u, ...frontOf(tgt, 'p'));
    for (let h = 0; h < (s.hits || 1); h++) { yield* swingHit(u, () => strike(u, tgt, o), h ? null : sp); if (!alive(tgt)) break; }
    yield* back(u); return;
  }
  if (s.anim === 'spin') { // into the middle of them, a sweep
    yield* goTo(u, 220, B.line); u.anim = sp || 'attack'; u.frame = 0;
    for (let i = 0; i < 8; i++) { if (!sp) { u.frame = 2 + (i % 2); u.face = i % 2 ? -1 : 1; } B.fx.push({ k: 'spin', x: u.x, y: u.y - 22 * us(u), col: u.spec.qi.mid, light: u.spec.qi.light, t: 0, life: 0.12, a: i }); yield 0.04; }
    for (const t of L) strike(u, t, o); yield 0.2; u.face = 1; yield* back(u); return;
  }
  // ranged: wave (a crescent along the ground), palm (a palm print), rain (falls on all), shout
  if (sp) yield* special(u, sp); else { u.anim = 'attack'; u.frame = 1; yield 0.12; u.frame = 3; }
  if (s.anim === 'wave' || s.anim === 'palm') {
    const big = s.big || s.anim === 'palm' && s.tgt === 'all';
    const tg = L[0] || B.foes.find(alive); if (!tg) return;
    const f = { k: s.anim, x: u.x + 16 * us(u), y: u.y - (s.anim === 'wave' ? 16 : 24) * us(u), x0: u.x + 16 * us(u), x1: s.tgt === 'all' ? VW + 30 : tg.x, t: 0, life: 9, d: 0.32, q: u.spec.qi, big, style: u.spec.qi.style };
    B.fx.push(f); sfx.qi();
    if (s.tgt === 'all') { for (let i = 0; i < 16; i++) { yield 0.02; for (const t of L) if (!t._hit && f.x >= t.x - 8) { t._hit = 1; strike(u, t, o); } } for (const t of L) delete t._hit; }
    else { yield 0.3; for (let h = 0; h < (s.hits || 1); h++) strike(u, tg, o); }
    f.life = f.t + 0.05; yield 0.25; u.anim = 'idle'; return;
  }
  if (s.anim === 'rain') {
    for (const t of L) for (let i = 0; i < 5; i++) B.fx.push({ k: 'fall', x: t.x + (rand() - 0.5) * 30, y: -10 - i * 18 - rand() * 20, ty: t.y - 6, style: s.style || 'ice', q: u.spec.qi, t: 0, life: 0.8 });
    yield 0.45; for (const t of L) strike(u, t, o); B.shake = 3; yield 0.35; u.anim = 'idle'; return;
  }
  if (s.anim === 'shout') {
    B.fx.push({ k: 'ring', x: u.x, y: u.y - 22 * us(u), col: u.spec.qi.mid, t: 0, life: 0.6 }); sfx.drum(0.6); yield 0.3;
    for (const t of L) strike(u, t, o); yield 0.35; u.anim = 'idle'; return;
  }
  for (const t of L) strike(u, t, o); yield 0.3; u.anim = 'idle';
}
const tierFromUses = (n) => { let t = 1; for (let i = 1; i < MASTERY.length; i++) if (n >= MASTERY[i]) t = i + 1; return t; };
function aura(u, col) { B.fx.push({ k: 'aura', x: u.x, y: u.y, col, t: 0, life: 0.7 }); }
// 合擊: both fighters run in together
function* doCombo(u, v, c, tgt) {
  B.combos++;
  ev('move', { name: c.name, seal: '合', col: '#ffe080', combo: true, canon: c.canon });
  B.dark = 1.4;
  const L = c.tgt === 'all' ? B.foes.filter(alive) : c.tgt === 'allies' ? B.party.filter(alive) : [tgt && alive(tgt) ? tgt : B.foes.find(alive)];
  const o = { pow: c.pow, elem: c.elem, st: c.st, combo: true, sure: true };
  if (c.heal || c.buff) {
    aura(u, '#ffe080'); aura(v, '#ffe080'); yield 0.5;
    for (const t of L) { if (c.heal) heal(t, Math.round(t.maxHp * c.heal)); if (c.cleanse) for (const k of Object.keys(t.status)) if (STATUS[k] && STATUS[k].bad) delete t.status[k]; for (const [b, n] of c.buff || []) { t.status[b] = n; popT(t, STATUS[b].name, STATUS[b].col); } aura(t, '#ffffff'); }
    sfx.heal(); yield 0.5; return;
  }
  // a feint, then the real thing: the two charge across together, the screen flashes
  const mid = L.length === 1 ? L[0].x - 30 * us(L[0]) : 210;
  yield* goTo(v, mid - 20 * PXM.k, B.line - 6, 0.25, 10);
  yield* goTo(u, mid, B.line + 4, 0.18);
  for (const w of [v, u]) { w.anim = 'attack'; }
  for (let f = 0; f < 6; f++) { u.frame = f; v.frame = f; yield 0.04; }
  B.fx.push({ k: 'combo', x: mid + 30 * PXM.k, y: B.line - 26 * PXM.k, q1: u.spec.qi, q2: v.spec.qi, t: 0, life: 0.7 });
  G.flash = 0.8; B.shake = 6; sfx.slash();
  if (u.spec.blade.ball || v.spec.blade.ball) B.fx.push({ k: 'wave', x: mid, y: B.line - 16, x0: mid, x1: VW + 30, t: 0, life: 0.6, d: 0.4, q: u.spec.qi, big: true });
  yield 0.2;
  for (const t of L) strike(u, t, o);
  yield 0.5;
  yield* back(v); yield* back(u);
}
function* useItemCo(u, id, tgt) {
  const I = ITEMS[id]; S.items[id]--; B.itemsUsed++;
  u.anim = 'crouch'; u.frame = 2; popT(u, I.name, '#ffe8c0'); yield 0.3;
  const L = I.all ? B.party.filter(alive) : [tgt];
  for (const t of L) {
    if (I.revive) { if (t.ko) { t.ko = false; t.hp = 1; heal(t, Math.round(t.maxHp * I.revive)); t.anim = 'idle'; } continue; }
    if (!alive(t)) continue;
    if (I.hp) heal(t, Math.round(t.maxHp * I.hp));
    if (I.qi) { const n = Math.round(t.maxQi * I.qi); t.qi = Math.min(t.maxQi, t.qi + n); popT(t, '+' + n + ' 內力', '#8ab0ff'); }
    if (I.cleanse) for (const k of Object.keys(t.status)) if (STATUS[k] && STATUS[k].bad) delete t.status[k];
    aura(t, '#7aff9a');
  }
  sfx.heal(); yield 0.4; u.anim = 'idle';
}
function* swapCo(u, id) {
  const i = B.party.indexOf(u);
  const nu = partyUnit(id, u.slot);
  syncBack(u);
  yield* goTo(u, u.hx - 140, u.hy, 0.25);
  B.party[i] = nu; B.units[B.units.indexOf(u)] = nu;
  B.reserve = B.reserve.filter((r) => r !== id).concat([u.id]);
  S.active[S.active.indexOf(u.id)] = id;
  place(nu); nu.x = nu.hx - 140; yield* goTo(nu, nu.hx, nu.hy, 0.25); nu.anim = 'idle';
  popT(nu, '換人', '#ffe8c0');
  nu.wait = 100 / effSpd(nu) * 0.5;
}
function* fleeCo(u) {
  if (B.boss) { popT(u, '逃不掉！', '#ff7060'); yield 0.5; endTurn(u); return; }
  const ps = B.party.filter(alive).reduce((a, p) => a + effSpd(p), 0) / Math.max(1, B.party.filter(alive).length), fs = B.foes.filter(alive).reduce((a, p) => a + effSpd(p), 0) / Math.max(1, B.foes.filter(alive).length);
  const ch = clamp(0.5 + (ps - fs) * 0.04, 0.25, 0.92);
  if (rand() < ch) { for (const p of B.party) if (alive(p)) p.tw = { x0: p.x, y0: p.y, x1: -40, y1: p.y, t: 0, d: 0.4 }; for (const p of B.party) { p.face = -1; p.anim = 'run'; } yield 0.5; finish('flee'); B.co = null; yield 0; return; }
  popT(u, '逃跑失敗', '#ff7060'); yield 0.5; endTurn(u);
}

// ---- the foes act
function pickTarget(list) { const t = list.find((p) => p.status.taunt); if (t) return t; if (rand() < 0.35) return list.slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0]; return list[Math.floor(rand() * list.length)]; }
function* foeTurn(u) {
  const targets = B.party.filter(alive); if (!targets.length) return;
  // a boss gathering power: count down, then let it go (or it was broken)
  if (u.charge) {
    const C = u.charge;
    if (C.dmg >= u.maxHp * C.ult.brk) { u.charge = null; delete u.status.charge; B.breaks++; say('破招！', '#ffe080'); popT(u, '破招', '#ffe080', true); u.status.stun = 1; sfx.clang(); ev('break', { u }); yield 0.8; endTurn(u, 1.2); return; }
    C.turns--;
    if (C.turns > 0) { popT(u, '蓄勢…' + C.turns, C.ult.col || '#ff5050'); ev('ultTele', { u, ult: C.ult, again: true }); u.anim = 'crouch'; u.frame = 2; yield 0.6; endTurn(u, 0.9); return; }
    u.charge = null; delete u.status.charge;
    yield* ultCo(u, C.ult); endTurn(u, 1.1); return;
  }
  if (u.boss) {
    u.ultCd--;
    const pool = (u.ults || []).filter((x) => !x.phase2 || u.phase > 0);
    if (u.ultCd <= 0 && pool.length) {
      const ult = pool[Math.floor(rand() * pool.length)];
      u.charge = { ult, turns: ult.tele, dmg: 0 }; u.status.charge = 99; u.ultCd = 4 + Math.floor(rand() * 2);
      B.ults++; B.dark = 1.2;
      ev('ultTele', { u, ult });
      u.anim = 'crouch'; u.frame = 2; B.fx.push({ k: 'gather', u, col: '#ff4040', t: 0, life: 1.2 });
      yield 1.0; endTurn(u, 0.8); return;
    }
  }
  const sid = u.skills[Math.floor(rand() * u.skills.length)], s = ESK[sid] || ESK.hit;
  if (s.name && (s.card || u.boss)) ev('move', { name: s.name, boss: true, seal: u.spec && u.spec.seal, canon: s.canon });
  else if (s.name) say(u.name + '・' + s.name, '#ffc0b0');
  yield* foeSkill(u, s, pickTarget(targets), sid);
  endTurn(u, s.rank || 1);
}
function* foeSkill(u, s, tgt, sid = null) {
  const o = { pow: s.pow || 1, elem: s.elem, st: s.st, melee: s.anim === 'slash' || s.anim === 'bite' };
  const sp = specialOf(u, sid);
  if (s.tgt === 'self' || s.tgt === 'allyAll') {
    if (sp) yield* special(u, sp); else { u.anim = 'crouch'; u.frame = 2; yield 0.3; }
    for (const t of s.tgt === 'self' ? [u] : B.foes.filter(alive)) { if (s.heal) heal(t, Math.round(t.maxHp * s.heal)); for (const [b, n] of s.buff || []) { t.status[b] = n; popT(t, STATUS[b].name, STATUS[b].col); } aura(t, '#ffb080'); }
    yield 0.4; u.anim = 'idle'; return;
  }
  if (s.tgt === 'all') {
    if (sp) yield* special(u, sp); else { u.anim = 'attack'; u.frame = 2; }
    B.fx.push({ k: 'ring', x: u.x, y: u.y - 22 * us(u), col: s.elem === 'psn' ? '#7aff5a' : '#ff8060', t: 0, life: 0.6 }); yield 0.3;
    for (const t of B.party.filter(alive)) strike(u, t, o); yield 0.4; u.anim = 'idle'; return;
  }
  if (s.anim === 'dart' || s.anim === 'palm') {
    if (sp) yield* special(u, sp); else { u.anim = 'attack'; u.frame = 3; }
    B.fx.push({ k: s.anim === 'palm' ? 'palm' : 'dart', x: u.x - 14 * us(u), y: u.y - 24 * us(u), x0: u.x - 14 * us(u), x1: tgt.x, t: 0, life: 0.3, d: 0.26, q: (u.spec && u.spec.qi) || { mid: '#ff6a5a', light: '#ffe0d0', dark: '#4a0a0a' }, rev: true });
    yield 0.26; strike(u, tgt, o); yield 0.25; u.anim = 'idle'; return;
  }
  // melee
  yield* goTo(u, ...frontOf(tgt, 'e'));
  if (u.kind === 'beast') { u.anim = 'attack'; u.frame = 0; u.tw = { x0: u.x, y0: u.y, x1: tgt.x + 8 * PXM.k, y1: tgt.y, t: 0, d: 0.15, arc: 12 }; yield 0.15; strike(u, tgt, o); yield 0.15; }
  else yield* swingHit(u, () => strike(u, tgt, o), sp);
  yield* back(u);
  if (B.counter && alive(B.counter) && alive(u)) { const c = B.counter; B.counter = null; popT(c, '反擊', '#ffffff'); yield* doAttack(c, u); }
}
function* ultCo(u, ult) {
  ev('move', { name: ult.name, boss: true, ult: true, seal: u.spec.seal, tag: ult.tag, canon: ult.canon });
  B.dark = 2;
  const sp = specialOf(u, 'ult:' + ult.name.replace(/[〔〕]/g, ''));
  if (sp) { u.anim = sp; u.frame = 0; yield Math.max(0.5, plHitTime(plOf(u), sp)); } else { u.anim = 'attack'; u.frame = 1; yield 0.5; u.frame = 3; }
  const L = ult.tgt === 'all' ? B.party.filter(alive) : [pickTarget(B.party.filter(alive))];
  const q = (u.spec && u.spec.qi) || { mid: '#ff4a4a', light: '#ffd0c0', dark: '#4a0000' };
  B.fx.push({ k: 'ultwave', x: u.x, y: B.line - 24, q, t: 0, life: 0.8, all: ult.tgt === 'all', tx: L[0] && L[0].x });
  G.flash = 0.6; B.shake = 7; sfx.slash(); yield 0.35;
  for (const t of L) strike(u, t, { pow: ult.pow, elem: ult.elem, st: ult.st, sure: true });
  yield 0.7; u.anim = 'idle';
}

// ---- the end
function syncBack(u) { if (u.side !== 'p') return; u.m.hp = u.ko ? 0 : Math.max(0, Math.round(u.hp)); u.m.qi = Math.round(u.qi); }
function finish(res) {
  B.phase = 'end'; B.res = res;
  for (const u of B.party) syncBack(u);
  if (res === 'win' || res === 'yield') {
    for (const u of B.party) if (!u.ko) { u.victory = true; u.tw = null; u.x = u.hx; u.y = u.hy; u.face = 1; }   // a flourish of the blade
    const foes = B.foes; let exp = 0, gold = 0;
    for (const f of foes) { exp += f.exp; gold += f.gold; S.kills[f.type] = (S.kills[f.type] || 0) + (f.ko ? 1 : 0); }
    const act = B.party.filter((u) => true);
    const xpK = 1 + act.reduce((a, u) => Math.max(a, u.st.xp || 0), 0) / 100, gfK = 1 + act.reduce((a, u) => a + (u.st.gf || 0), 0) / 100, mf = act.reduce((a, u) => a + (u.st.mf || 0), 0);
    exp = Math.round(exp * xpK); gold = Math.round(gold * gfK * (0.85 + rand() * 0.3));
    S.gold += gold;
    // loot: rank and file sometimes, elites always (and better), bosses three times over
    const drops = [], classes = S.roster.map((id) => MEMBERS[id].cls);
    for (const f of foes) {
      const n = f.boss ? 3 : f.elite ? 2 : rand() < 0.22 ? 1 : 0;
      for (let i = 0; i < n; i++) drops.push(rollDrop({ lvl: f.lv, elite: !!f.elite, boss: !!f.boss, mf }, classes));
      if (f.elite && ELITE_DROP[f.type] && rand() < 0.12 * (1 + mf / 250)) { const U = Object.values(UNI).find((x) => x.name === ELITE_DROP[f.type]); if (U) drops.push(makeItem(U.b, 'u', f.lv, { u: U.id })); }
    }
    for (const d of drops) S.bag.push(d);
    // experience, levels, new skills
    const ups = [];
    for (const id of S.roster) {
      const m = S.party[id], inBattle = B.party.some((u) => u.id === id);
      const share = inBattle ? exp : Math.round(exp * 0.6);
      const before = m.lv, L = gainExp(m, share);
      const learned = Object.values(SKILLS).filter((s) => s.who === id && s.lv > before && s.lv <= m.lv);
      ups.push({ id, exp: share, lv: m.lv, levels: L, learned });
    }
    B.result = { res, exp, gold, drops, ups, mastery: B.mastery };
    if (B.o.fieldFoe && !B.o.boss) { G.beaten = G.beaten || {}; G.beaten[B.o.fieldFoe.key] = true; }
    sfx.level();
  }
  ev('battleEnd', { res });
}
export function endBattle() { const r = B; B = null; return r; }
// an automatic choice for a fighter (the tests' autopilot, and 自動 in the menu)
export function autoAction(u) {
  const foes = B.foes.filter(alive), party = B.party.filter(alive);
  const weak = party.slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  const fallen = B.party.find((p) => p.ko);
  const tgt = (B.boss && alive(B.boss) ? B.boss : foes.slice().sort((a, b) => a.hp - b.hp)[0]);
  const sk = skillsOf(u.m).filter((s) => costOf(u, s.cost) <= u.qi);
  if (fallen && sk.find((s) => s.revive)) return { cmd: 'skill', id: sk.find((s) => s.revive).id, tgt: fallen, u };
  if (fallen && S.items.revive > 0) return { cmd: 'item', id: 'revive', tgt: fallen, u };
  if (weak && weak.hp < weak.maxHp * 0.4) { const h = sk.find((s) => s.heal); if (h) return { cmd: 'skill', id: h.id, tgt: weak, u }; if (S.items.med > 0) return { cmd: 'item', id: 'med', tgt: weak, u }; }
  if (B.boss && B.boss.charge && rand() < 0.3) return { cmd: 'defend', u };
  for (const c of Object.values(COMBOS)) if (comboReady(u, c) && u.qi >= costOf(u, B.finaleBoost && c.id === 'fengdao' ? 0 : c.cost) && (rand() < 0.5 || (B.finaleBoost && c.id === 'fengdao'))) { const o = B.party.find((p) => p.id === (c.a === u.id ? c.b : c.a)); if (o.qi >= c.cost || B.finaleBoost) return { cmd: 'combo', id: c.id, tgt, u }; }
  const off = sk.filter((s) => s.pow && (s.tgt !== 'all' || foes.length > 1 || s.big));
  if (off.length && rand() < 0.75) { off.sort((a, b) => b.pow * (b.tgt === 'all' ? foes.length : 1) - a.pow * (a.tgt === 'all' ? foes.length : 1)); return { cmd: 'skill', id: off[Math.floor(rand() * Math.min(2, off.length))].id, tgt, u }; }
  const buff = sk.find((s) => s.buff && !u.status[s.buff[0][0]]); if (buff && rand() < 0.3) return { cmd: 'skill', id: buff.id, tgt: u, u };
  return { cmd: 'attack', tgt, u };
}
export { alive, nextSkill, itemName, POSES, rollQuality, drawBlade, drawBall, R, px, crescent, shade };
