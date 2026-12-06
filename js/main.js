// 龍門雙奕・天機行 — boot, the frame loop, the encounter transition, battles in and out, the story's events and the hooks
// for scripted tests (window.__jh).
import { VW, VH, canvas, clamp, rnd } from './util.js';
if (document.fonts) for (const w of [400, 700]) document.fonts.load(`${w} 16px JianghuMing`, '龍門雙奕天機行').catch(() => {});
import { held, hit, pollPad, bindPointer, endFrame, simHold, simPress, touch } from './input.js';
import * as AU from './audio.js';
import { loadArt } from './art.js';
import { G, S, setSave, newSave, loadMap, step, persist, loadSaved, toast, SAVE_KEY, join, healAll, leadId, encounter, spawnFoes, snapCam, floorAt } from './game.js';
import { renderWorld, charOf, drawHuman, portraitOf, memberC } from './render.js';
import { MAPS, TOWNS, TOWERS } from './world.js';
import { HEROES } from './cast.js';
import { BOSSES, ETYPES, GRUNTS, NPC_CHARS, bossSpec } from './chars.js';
import { startBattle, updBattle, endBattle, battle, autoAction, choose } from './battle.js';
import { updBattleUI, drawBattleUI } from './bui.js';
import { autoEquip, doGamble, openPanel, equip } from './inv.js';
import { npcTalk, prologue, ending, onEnter, bossScene, finaleLines, ringBell, objective } from './story.js';
import { rollDrop, seedLoot, COUNTS, makeItem, UNI } from './items.js';
import { MEMBERS } from './party.js';
import { UI, bindView, resize, blit, overlayInput, drawOverlays, runScript, queueScript, advance, openMenu, showCols, drawTitle, updTitle, drawGameOver, updGameOver, drawEnding, drawLoading, showMove, updMoveCards, clearMoveCards, takeTaps } from './ui.js';

const view = document.getElementById('view');
bindView(view); resize(); addEventListener('resize', resize);
bindPointer(view);
const buf = canvas(VW, VH), BG = buf.getContext('2d');
const snap = canvas(VW, VH), SG = snap.getContext('2d');
const unlockAudio = () => AU.unlock();
addEventListener('pointerdown', unlockAudio); addEventListener('keydown', unlockAudio);
UI.drawBattle = drawBattleUI;

let ready = false, goT = 0, endT = 0, timers = [];
const after = (sec, fn) => timers.push({ t: sec, fn });
const q = new URLSearchParams(location.search);

// ---- modes
function toTitle() {
  UI.mode = 'title'; UI.dlg = null; UI.menu = null; UI.shop = null; UI.card = null; UI.title.sel = 0; G.battle = null; endBattle();
  setSave(newSave()); join('yirui'); join('yishuo'); G.demo = true;
  loadMap('longmen', 'start', 900); G.p.face = 1;
  AU.music('title');
}
function fadeThen(fn, dur = 0.3) { UI.fadeTo = 1; UI.fadeDur = dur; UI.onFade = fn; }
function newGame() {
  fadeThen(() => {
    setSave(newSave()); join('yirui', 1); join('yishuo', 1); G.beaten = {};
    G.demo = false; UI.mode = 'play';
    loadMap('longmen', 'start');
    AU.music('prologue');
    runScript(prologue(), {}, () => { AU.music(MAPS.longmen.music); persist(); tip('walk', '←→ 移動　K 跳　J 出手（先砍中敵人可先發制人）', '左搖桿／十字鍵移動　A 跳　X 出手', '左邊搖桿移動　「跳」「攻」在右邊'); toast('◆ 往村東走（→），跟著金色箭頭', 6); });
  });
}
function continueGame() {
  const sv = loadSaved(); if (!sv) return newGame();
  fadeThen(() => {
    setSave(sv); G.demo = false; UI.mode = 'play'; G.beaten = {};
    const m = MAPS[sv.map] ? sv.map : 'longmen';
    loadMap(m, MAPS[m].kind === 'town' ? 'rest' : MAPS[m].kind === 'tower' ? 'start' : 'left');
    for (const id of S.roster) if (S.party[id].hp <= 0) S.party[id].hp = 1;
  });
}
function travel(to, entry, fast, x) { fadeThen(() => { loadMap(to, entry, x ?? null); }, fast ? 0.45 : 0.25); }

// ---- first-time hints, in the words of the device in hand
import { lastDevice } from './input.js';
function tip(id, key, pad, tch) { if (G.demo || S.flags['tip_' + id]) return; S.flags['tip_' + id] = true; toast(touch.on ? tch : lastDevice === 'pad' ? pad : key, 6); }
function checkTips() {
  if (G.demo || UI.mode !== 'play' || G.battle || UI.dlg) return;
  const q = G.goal, p = G.p;
  if (G.prompt && G.prompt.kind === 'npc') tip('talk', '走近的人頭上有提示：按 ↑ 或 E 交談', '靠近人時按 RB 交談', '靠近人時按右下的「談」');
  if (q && q.exit && Math.abs(q.x - p.x) < VW * 0.6) tip('exit', '出口在右邊：一直往右走到盡頭就會離開（→）', '出口在右邊：一直往右走到盡頭就會離開', '出口在右邊：搖桿推向右，走到盡頭就會離開');
  if (q && q.ladder) tip('climb', '站在梯子・繩索前按 ↑ 攀爬，↓ 往下', '站在梯子前推 ↑ 攀爬，↓ 往下', '站在梯子前把搖桿推向上攀爬');
  if (G.prompt && G.prompt.kind === 'tower') tip('door', '按 ↑ 或 E 進去', '按 RB 進去', '按「談」進去');
  if (S.flags.boss1 && G.mapId !== 'longmen') tip('map', 'Esc 開選單（裝備・武學・任務），M 開江湖圖', 'Start 開選單，Back 開江湖圖', '上方「☰」開選單與江湖圖');
}
// ---- the encounter: freeze the field, ink spreads from the spot, a sword flash splits it, the battle is there
function snapshotField() { renderWorld(BG); SG.clearRect(0, 0, VW, VH); SG.drawImage(buf, 0, 0); }
function battleLine() { const y = G.p ? G.p.y - (G.camY || 0) : 184; return clamp(Math.round(y), 150, 200); }
function startFieldBattle(e, first) {
  const M = G.map;
  if (e.boss) { G.lock = true; runScript(bossScene(e.boss), {}, () => { G.lock = false; }); return; }
  const pool = M.pool || ['louluo'], n = (M.lv < 4 ? 0 : 1) + Math.floor(rnd(e.x + S.time) * 2), foes = [e.type];
  for (let i = 0; i < n; i++) foes.push(pool[Math.floor(rnd(i * 13 + e.x + (S.time | 0)) * pool.length)]);
  beginBattle({ foes, lv: M.lv + (M.kind === 'tower' ? 1 : 0), elite: e.elite, first, fieldFoe: e }, null);
}
let battleDone = null;
function beginBattle(o, done) {
  snapshotField();
  const p = G.p;
  UI.trans = { t: 0, x: p ? p.x - G.camDrawn : VW / 2, y: p ? p.y - (G.camYDrawn || 0) - 20 : VH / 2, first: o.first, boss: !!o.boss };
  G.battle = true;
  startBattle({ ...o, line: battleLine() });
  battleDone = done;
  if (G.autoBattle) battle().auto = autoAction;
  AU.sfx.slash();
  AU.music(o.boss ? (BOSSES[o.boss].music || 'boss') : 'battle');
}
UI.onFight = (f, resume) => {
  // a story fight: force the brothers into the line for the last one (風刀合璧)
  if (BOSSES[f.boss].final) { for (const id of ['yishuo', 'yirui']) if (!S.active.includes(id)) { S.active.unshift(id); if (S.active.length > 3) S.active.pop(); } }
  G.lock = true;
  beginBattle({ boss: f.boss, adds: f.adds, first: null }, resume);
};
function finishBattle() {
  const B = endBattle(); G.battle = null;
  const res = B.res, o = B.o;
  G.p.st = 'normal'; G.p.vx = 0; G.lock = false; G.safeT = 1.6; G.nudgeT = 0;
  if (res === 'lose') { for (const id of S.roster) S.party[id].hp = Math.max(0, S.party[id].hp); UI.mode = 'gameover'; goT = 0; UI.goSel = 0; AU.music('gameover', false); battleDone = null; UI.dlg = null; return; }
  if (res === 'win' || res === 'yield') { for (const id of S.roster) if (S.party[id].hp <= 0) S.party[id].hp = 1; if (o.fieldFoe) { o.fieldFoe.dead = true; G.foes = G.foes.filter((f) => f !== o.fieldFoe); } }
  if (res === 'flee' && o.fieldFoe) { o.fieldFoe.x += (o.fieldFoe.x > G.p.x ? 60 : -60); o.fieldFoe.st = 'patrol'; G.safeT = 2.4; }
  AU.music(G.map.music);
  persist();
  const d = battleDone; battleDone = null; if (d) d(res !== 'lose');
}
function drawTransition(g) {
  const T = UI.trans; if (!T) return;
  const t = T.t, A = 0.38, D = 0.95;
  if (t < A) { // the field frozen, ink blots spreading from where they met
    g.drawImage(snap, 0, 0);
    const k = t / A;
    g.fillStyle = '#0a0608';
    for (let i = 0; i < 22; i++) { const a = rnd(i) * Math.PI * 2, d = rnd(i + 5) * 260 * k, r = (10 + rnd(i + 9) * 40) * Math.min(1, k * 1.6); g.beginPath(); g.arc(T.x + Math.cos(a) * d, T.y + Math.sin(a) * d * 0.7, r, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.arc(T.x, T.y, 300 * k * k, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 60; i++) { const a = rnd(i + 40) * Math.PI * 2, d = (30 + rnd(i + 70) * 220) * Math.min(1, k * 1.3), r = 1 + rnd(i + 90) * 3; g.beginPath(); g.arc(T.x + Math.cos(a) * d, T.y + Math.sin(a) * d * 0.7, r, 0, Math.PI * 2); g.fill(); }   // splatter
    g.globalAlpha = 0.35; g.beginPath(); g.arc(T.x, T.y, 340 * k, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;   // the wash at the edge
    if (T.first === 'foe') { g.fillStyle = `rgba(160,0,0,${0.35 * k})`; g.fillRect(0, 0, VW, VH); }
    return;
  }
  // a sword flash cuts the ink; the two halves slide apart over the battle
  const k = (t - A) / (D - A), off = k * k * 180, ang = -0.42;
  const nx = Math.sin(ang), ny = -Math.cos(ang);
  for (const side of [-1, 1]) {
    g.save(); g.beginPath();
    const cx = VW / 2, cy = VH / 2, L = 600;
    const ux = Math.cos(ang), uy = Math.sin(ang);
    g.moveTo(cx - ux * L, cy - uy * L); g.lineTo(cx + ux * L, cy + uy * L); g.lineTo(cx + ux * L + nx * side * L, cy + uy * L + ny * side * L); g.lineTo(cx - ux * L + nx * side * L, cy - uy * L + ny * side * L); g.closePath(); g.clip();
    g.translate(nx * side * off, ny * side * off);
    g.globalAlpha = 1 - k * 0.6; g.fillStyle = '#0a0608'; g.fillRect(-200, -200, VW + 400, VH + 400); g.globalAlpha = 1;
    g.restore();
  }
  if (k < 0.35) { const a = 1 - k / 0.35; g.save(); g.translate(VW / 2, VH / 2); g.rotate(ang); g.globalCompositeOperation = 'lighter'; g.fillStyle = T.first === 'party' ? `rgba(255,220,120,${a})` : T.first === 'foe' ? `rgba(255,80,60,${a})` : `rgba(255,255,255,${a})`; g.fillRect(-400, -1.5, 800, 3); g.globalAlpha = a * 0.5; g.fillRect(-400, -6, 800, 12); g.restore(); }
}

// ---- events from the field, the battle and the story
function handleEvents() {
  const evs = G.events.splice(0);
  for (const e of evs) {
    switch (e.type) {
      case 'mapEnter': {
        UI.cols = null; clearMoveCards();
        if (G.demo) break;
        AU.music(G.map.music);
        const sc = onEnter(G.mapId); if (sc) runScript(sc);
        break;
      }
      case 'travel': travel(e.to, e.entry, e.fast, e.x); break;
      case 'blocked': toast(e.msg || '◆ ' + objective(), 4); break;
      case 'encounter': if (G.demo) { G.lock = false; break; } startFieldBattle(e.foe, e.first); break;
      case 'townBoss': runScript(bossScene(e.boss), {}, () => { G.lock = false; }); break;
      case 'move': showMove(e.name, { boss: e.boss, seal: e.seal, col: e.col, tag: e.tag, ult: e.ult, combo: e.combo }); AU.sfx.drum(e.ult || e.combo ? 0.9 : 0.5); break;
      case 'moveSmall': break;
      case 'bossLine': showCols(e.lines.map((l) => l), e.who); break;
      case 'ultTele': showMove(e.ult.name, { boss: true, tag: e.ult.tag, ult: true, tele: true, seal: e.u.spec.seal }); AU.sfx.gong(); break;
      case 'unmask': toast(e.u.title + '・' + e.u.name + ' 現出真面目！', 3); break;
      case 'break': AU.sfx.clang(); break;
      case 'finale': showCols(finaleLines(), '風刀合璧'); toast('風刀合璧！不耗內力，威力倍增', 4); break;
      case 'battleEnd': break;
      case 'joined': AU.sfx.level(); break;
      case 'nudge': toast('◆ ' + objective() + '　（跟著金色箭頭走）', 5); break;
      case 'say': toast(e.text); break;
      case 'rest': persist(); toast('好好睡了一覺。氣血內力全滿，已存檔。', 2.6); AU.sfx.heal(); break;
      case 'script': queueScript(e.steps); break;
      case 'theEnd': startEnding(); break;
      case 'new': newGame(); break;
      case 'continue': continueGame(); break;
      case 'retry': continueGame(); break;
      case 'toTitle': fadeThen(toTitle); break;
    }
  }
}
function startEnding() {
  AU.music('ending', false);
  UI.dlg = null;
  runScript(ending(), {}, () => {
    fadeThen(() => {
      S.flags.cleared = true; persist();
      G.demo = true; loadMap('longmen', 'start', 900); G.p.face = -1;
      UI.mode = 'ending'; endT = 0;
    }, 1.2);
  });
}

// ---- talking, doors, chests, towers
function interact() {
  const pr = G.prompt; if (!pr) return;
  if (pr.kind === 'npc') { const n = pr.ref; n.face = G.p.x > n.x ? 1 : -1; runScript(npcTalk(n), { npc: n }); return; }
  if (pr.kind === 'door') { const b = pr.ref; const n = G.npcs.find((k) => k.atDoor === b.use); if (n) runScript(npcTalk(n), { npc: n }); return; }
  if (pr.kind === 'chest') { openChest(pr.ref); return; }
  if (pr.kind === 'tower') { const b = pr.ref; travel(b.to, 'start'); return; }
  if (pr.kind === 'exit' || pr.kind === 'leave') { const M = G.map; travel(M.out, 'start', false, M.outX); return; }
  if (pr.kind === 'bell') { const b = pr.ref; S.flags['bell_' + b.x] = true; runScript(ringBell()); return; }
}
function openChest(c) {
  c.open = true; S.flags['chest_' + c.id] = true;
  const lv = G.map.lv, it = rollDrop({ lvl: lv + 1, chest: true, mf: 50 }, S.roster.map((id) => MEMBERS[id].cls));
  S.bag.push(it); const g = 20 + lv * 8; S.gold += g;
  AU.sfx.coin(); toast('寶箱：' + (it.q === 'gem' ? '' : '') + itemNameSafe(it) + '　銀 ' + g + ' 兩', 3);
  persist();
}
import { itemName } from './items.js';
const itemNameSafe = (it) => itemName(it);

// ---- the loop
const DT = 1 / 60;
let acc = 0, last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  try { tick(dt); } catch (err) { console.error(err); }
  requestAnimationFrame(frame);
}
function stepBattle(dt) {
  if (UI.trans) { UI.trans.t += dt; if (UI.trans.t > 0.95) UI.trans = null; return; }
  { const B0 = battle(); if (B0 && B0.auto && B0.phase === 'command' && B0.menu) choose(B0.auto(B0.menu.u)); }
  { const B1 = battle(), k = (G.battleSpeed || 1) * (B1 && B1.fast ? 2 : 1); for (let i = 0; i < k; i++) updBattle(dt); }
  updMoveCards(dt);
  for (const t of G.toasts) t.t += dt; G.toasts = G.toasts.filter((t) => t.t < t.dur);   // toasts age in battle too
  const B = battle();
  if (B && B.phase === 'end' && (!B.result || B.resultDone || G.autoBattle)) finishBattle();
}
function tick(dt) {
  if (!ready) { drawLoading(UI.progress); return; }
  if (window.__jhFreeze) { render(0); return; }   // scripted tests drive the clock themselves
  pollPad();
  AU.tickMusic(dt);
  for (const t of timers) t.t -= dt;
  const due = timers.filter((t) => t.t <= 0); timers = timers.filter((t) => t.t > 0); due.forEach((t) => t.fn());
  if (UI.fadeTo === 1) { UI.fade = Math.min(1, UI.fade + dt / (UI.fadeDur || 0.3)); if (UI.fade >= 1) { const f = UI.onFade; UI.onFade = null; UI.fadeTo = 0; if (f) f(); } }
  else UI.fade = Math.max(0, UI.fade - dt / 0.3);
  takeTaps();
  let stepped = 0;
  const dlgFree = !UI.dlg || UI.dlg.waiting;
  if (UI.mode === 'play' && G.battle && dlgFree && !UI.menu && !UI.shop && !UI.card) { updBattleUI(); stepBattle(dt); }
  else if (UI.mode === 'play' && G.battle) overlayInput(dt);
  const worldRuns = !G.battle && overlayInput(dt) && UI.fadeTo !== 1;
  if (UI.mode === 'play' && worldRuns && !window.__jhFreeze) {
    if (hit.menu) openMenu(0);
    else if (hit.map) openMenu(5);
    else if ((hit.talk || (hit.up && !G.ladderNear)) && G.prompt && G.p.st === 'normal' && !G.lock) interact();
    if (!UI.menu && !UI.dlg && !UI.shop) {
      acc += dt;
      while (acc >= DT && stepped < 4) { step(DT); updMoveCards(DT); acc -= DT; stepped++; if (stepped === 1) endFrame(); }
      if (acc > DT * 4) acc = 0;
    }
  } else if (UI.mode === 'title') { updTitle(!!loadSaved()); G.time += dt; G.cam = 700 + Math.sin(G.time * 0.05) * 200; }
  else if (UI.mode === 'gameover') { goT += dt; updGameOver(goT); G.time += dt; }
  else if (UI.mode === 'ending') { endT += dt; G.time += dt; if (endT > 6 && (hit.ok || hit.atk || hit.talk || touch.taps.length) && endDone) fadeThen(toTitle); }
  else G.time += dt;
  handleEvents();
  checkTips();
  render(dt);
  if (!stepped || UI.mode !== 'play') endFrame();
}
let endDone = false;
function render(dt) {
  UI.clicks = [];
  renderWorld(BG);
  if (UI.trans) drawTransition(BG);
  blit(buf);
  if (UI.mode === 'title') drawTitle(!!loadSaved());
  if (UI.mode === 'gameover') drawGameOver(goT);
  if (UI.mode === 'ending') endDone = drawEnding(endT);
  drawOverlays(dt);
}

loadArt((p) => { UI.progress = p; }).then(() => {
  ready = true; toTitle();
  if (q.get('play') === '1') newGame();
}).catch((e) => { console.error(e); });
requestAnimationFrame(frame);

// ---- hooks for scripted tests and screenshots
const towerOf = { r_red: ['t_baolong'], shoupo: ['t_watch', 't_cave'], qianfo: ['t_pagoda'], r_falls: ['t_falls'] };
const bossOfTower = { t_baolong: 'leng', t_watch: 'heixiong2', t_cave: 'tu', t_pagoda: 'daoba', t_falls: 'bai' };
window.__jh = {
  get G() { return G; }, get S() { return S; }, get UI() { return UI; }, get B() { return battle(); },
  ready: () => ready,
  state: () => { const B = battle(); return { mode: UI.mode, map: G.mapId, x: Math.round(G.p.x), y: Math.round(G.p.y), gold: S.gold, dlg: !!UI.dlg, card: !!UI.card, menu: !!UI.menu, shop: !!UI.shop, battle: B ? { phase: B.phase, res: B.res, boss: B.boss && B.boss.name, foes: B.foes.filter((f) => !f.ko).length } : null,
    trans: !!UI.trans, party: S.roster.map((id) => [id, S.party[id].lv, S.party[id].hp]), active: S.active.slice(), flags: { ...S.flags }, quests: { ...S.quests }, fade: UI.fade, prompt: G.prompt ? G.prompt.label : null, bag: S.bag.length, objective: objective() }; },
  // the world, n fixed steps (battles and their transitions included)
  step(n = 1, hold = {}) {
    for (const k in hold) simHold(k, hold[k]);
    for (let i = 0; i < n; i++) {
      for (const t of timers) t.t -= DT;
      const due = timers.filter((t) => t.t <= 0); timers = timers.filter((t) => t.t > 0); due.forEach((t) => t.fn());
      if (UI.fadeTo === 1) { UI.fade = 1; const f = UI.onFade; UI.onFade = null; UI.fadeTo = 0; if (f) f(); } else UI.fade = Math.max(0, UI.fade - DT / 0.3);
      if (UI.mode === 'play') {
        if (G.battle && (!UI.dlg || UI.dlg.waiting) && !UI.menu && !UI.shop && !UI.card) { updBattleUI(); stepBattle(DT); }
        else if (!G.battle && !UI.dlg && !UI.menu && !UI.shop && !UI.card) { if ((hit.talk || (hit.up && !G.ladderNear)) && G.prompt && G.p.st === 'normal' && !G.lock) interact(); step(DT); updMoveCards(DT); }
        else if (UI.card) { UI.card.t += DT; if (UI.card.t > 2.7) this._next(); }
      }
      handleEvents();
      endFrame();
    }
    for (const k in hold) simHold(k, false);
    return this.state();
  },
  press(b) { simPress(b); }, hold(b, on) { simHold(b, on); },
  talkThrough(pick = 0, max = 400) {
    for (let i = 0; i < max && (UI.dlg || UI.card || UI.shop); i++) {
      if (G.battle) return this.state();
      if (UI.shop) { const d = UI.shop.done; UI.shop = null; if (d) d(); continue; }
      const D = UI.dlg;
      if (D && D.waiting) return this.state();
      if (!UI.card && D && D.cur && D.cur.choice) { const [, st] = D.cur.choice[Math.min(pick, D.cur.choice.length - 1)]; D.queue = (Array.isArray(st) ? st : []).concat(D.queue); }
      this._next();
      handleEvents();
    }
    handleEvents();
    return this.state();
  },
  _next() { advance(); handleEvents(); },
  talk(id) { const n = G.npcs.find((k) => k.id === id); if (!n) return false; G.p.x = n.x - 14; runScript(npcTalk(n), { npc: n }); return true; },
  tp(id, x = null, entry = 'start') { UI.mode = 'play'; G.demo = false; loadMap(id, entry, x); handleEvents(); return this.state(); },
  newGame() { setSave(newSave()); join('yirui', 1); join('yishuo', 1); G.beaten = {}; G.demo = false; UI.mode = 'play'; loadMap('longmen', 'start'); handleEvents(); runScript(prologue(), {}, () => { tip('walk', '←→ 移動　K 跳　J 出手（先砍中敵人可先發制人）', '左搖桿／十字鍵移動　A 跳　X 出手', '左邊搖桿移動　「跳」「攻」在右邊'); toast('◆ 往村東走（→），跟著金色箭頭', 6); }); return this.state(); },
  gold(n) { S.gold += n; }, join(id) { join(id); },
  level(n) { for (const id of S.roster) { const m = S.party[id]; while (m.lv < n) { m.lv++; } } healAll(); },
  autoBattle(on = true) { G.autoBattle = on; const B = battle(); if (B) B.auto = on ? autoAction : null; },
  // finish whatever battle is running (with the automatic choices), to its end
  fightOut(max = 40000) { const B = battle(); if (!B) return null; B.auto = autoAction; const ab = G.autoBattle; G.autoBattle = true; let i = 0; while (battle() && i++ < max) this.step(1); G.autoBattle = ab; return this.state(); },
  // a simple autopilot: walk toward the goal (right; in towers, from ladder to ladder), fight what comes, talk through it
  autoStep(n = 600) {
    const start = G.mapId;
    G.autoBattle = true; G.battleSpeed = 4;
    for (let i = 0; i < n; i++) {
      if (UI.mode !== 'play') { this.step(1); continue; }
      if (G.battle) { const B = battle(); if (B && !B.auto) B.auto = autoAction; this.step(1); continue; }
      if ((UI.dlg && !UI.dlg.waiting) || UI.card || UI.shop || UI.menu) { UI.menu = null; this.talkThrough(0); continue; }
      if (UI.fadeTo === 1 || UI.fade > 0.5) { this.step(1); continue; }
      const p = G.p, M = G.map, hold = {};
      let goal = null, act = null;
      if (M.kind === 'tower') {
        const fi = M.floorY.findIndex((y) => Math.abs(y - p.y) < 3);
        const bossDone = S.flags['boss_' + M.bossT.id];
        if (bossDone) { goal = M.exitT.x; if (Math.abs(p.x - goal) < 8 && Math.abs(p.y - M.exitT.y) < 4) act = 'talk'; }
        else if (p.st === 'climb') { act = M.dir === 'down' ? 'down' : 'up'; }
        else if (fi >= 0) {
          const bossFloor = M.floorY.indexOf(M.bossT.y);
          if (fi === bossFloor) goal = M.bossT.x;
          else if (M.dir === 'up') { const L = M.ladders.find((l) => l.floor === fi); if (L) { goal = L.x; if (Math.abs(p.x - L.x) < 5) act = 'up'; } }
          else { const L = M.ladders.find((l) => l.floor === fi - 1); if (L) { goal = L.x; if (Math.abs(p.x - L.x) < 5) act = 'down'; } }
          this.lastGoal = goal;
        } else if (!p.ground) goal = this.lastGoal;
      } else {
        const doors = (towerOf[G.mapId] || []).filter((t) => !S.flags['boss_' + bossOfTower[t]]);
        if (doors.length) { const d = M.props.find((pp) => pp.t === 'towerDoor' && pp.to === doors[0]); goal = d.x; if (Math.abs(p.x - d.x) < 10) act = 'talk'; }
        else goal = M.w + 50;
      }
      if (act === 'up') hold.up = true; else if (act === 'down') hold.down = true;
      else if (act === 'talk') simPress('talk');
      if (goal != null && act !== 'up' && act !== 'down' && Math.abs(goal - p.x) > 4) {
        hold[goal > p.x ? 'right' : 'left'] = true;
        // jump the gaps between ledges
        if (M.kind === 'tower' && p.ground) { const ahead = p.x + Math.sign(goal - p.x) * 6; if (floorAt(ahead, p.y) > p.y + 4 && !this.jT) { simPress('jump'); this.jT = 24; } }
      }
      // strike first when a foe is close ahead
      const f = G.foes.find((e) => !e.dead && !e.boss && Math.abs(e.y - p.y) < 20 && (e.x - p.x) * p.face > 0 && (e.x - p.x) * p.face < 40);
      if (f && i % 4 === 0) simPress('atk');
      if (this.jT) { this.jT--; hold.jump = this.jT > 0; }
      for (const k of ['left', 'right', 'up', 'down', 'jump']) simHold(k, !!hold[k]);
      this.step(1);
      if (G.mapId !== start) break;
    }
    for (const k of ['left', 'right', 'up', 'down', 'jump']) simHold(k, false); this.jT = 0;
    return this.state();
  },
  // screenshots
  encounterNow(type = 'louluo', first = null) { const e = { type, x: G.p.x + 30, y: G.p.y, key: 'test', elite: false, at: 0 }; startFieldBattle(e, first); return this.state(); },
  bossNow(id) { G.lock = true; beginBattle({ boss: id, first: null }, () => { G.lock = false; }); return this.state(); },
  render() { render(0); },
  renderWorld() { renderWorld(BG); },
  music: () => AU.musicName(),
  menu(tab) { openMenu(tab); }, panel(k) { openPanel(k, null); },
  clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } },
  autoEquip() { let n = 0; for (const id of S.roster) n += autoEquip(S.party[id]); return n; },
  gamble(kind) { const it = doGamble(kind); return it ? [it.q, itemName(it)] : null; },
  give(uniqueName) { const U = Object.values(UNI).find((x) => x.name === uniqueName); if (!U) return null; const it = makeItem(U.b, U.q, U.lv, { u: U.id }); S.bag.push(it); return it; },
  counts: () => COUNTS(),
  choose(a) { choose(a); }, equip(id, it, slot) { return equip(S.party[id], it, slot); },
  seed(n) { seedLoot(n); },
};
import { trailAt } from './game.js';
window.__jhTrailAt = (d) => trailAt(d);
window.__jhLayout = () => touch.buttons.map((b) => ({ b: b.b, x: b.x, y: b.y, r: b.r }));
// every townsman on one sheet against a height ruler (the heroes' height in red), idle facing both ways, named
window.__jhFolkSheet = (sc = 3) => {
  const keys = Object.keys(NPC_CHARS).sort((a, b) => (NPC_CHARS[a].build ? NPC_CHARS[a].build.h : 30) - (NPC_CHARS[b].build ? NPC_CHARS[b].build.h : 30));
  const cols = 8, cw = 60, chh = 74, rowsN = Math.ceil(keys.length / cols), c = canvas((cw * cols + 20) * sc, rowsN * chh * sc), g = c.getContext('2d');
  g.fillStyle = '#3a4250'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false;
  for (let r = 0; r < rowsN; r++) {
    const base = (r * chh + 58) * sc;
    for (let h = 0; h <= 50; h += 5) { g.fillStyle = h % 10 ? '#6a7484' : '#9aa4b4'; g.fillRect(4 * sc, base - h * sc, (h % 10 ? 4 : 8) * sc, sc); g.fillRect(14 * sc, base - h * sc, (cw * cols + 6) * sc, 0.34 * sc); }
    g.fillStyle = '#c04040'; g.fillRect(14 * sc, base - 43 * sc, (cw * cols + 6) * sc, sc * 0.5);
  }
  keys.forEach((k, i) => {
    const t = canvas(cw, chh), tg = t.getContext('2d');
    drawHuman(tg, charOf(NPC_CHARS[k], k), 'idle', 0, cw / 2 - 12, 58, 1, { t: 0.6 + i * 0.37, near: false });
    drawHuman(tg, charOf(NPC_CHARS[k], k), 'idle', 0, cw / 2 + 12, 58, -1, { t: 1.1 + i * 0.37, near: true });
    const x = (20 + (i % cols) * cw) * sc, y = Math.floor(i / cols) * chh * sc; g.drawImage(t, x, y, cw * sc, chh * sc);
    g.fillStyle = '#f4e8c8'; g.font = `700 ${6 * sc}px JianghuMing, serif`; g.textAlign = 'center'; g.fillText(NPC_CHARS[k].name, x + cw * sc / 2, y + (chh - 5) * sc);
    const B = NPC_CHARS[k].build; if (B) { g.fillStyle = '#a8b0c0'; g.font = `400 ${4 * sc}px JianghuMing, serif`; g.fillText(B.stance + (B.salute ? '・抱拳' : '') + ' h' + B.h, x + cw * sc / 2, y + (chh - 0.5) * sc); }
  });
  return c.toDataURL();
};
// a close-up of one townsman (key) or party member (id) at several moments of his idle loop
window.__jhCloseup = (key, sc = 6) => {
  const spec = NPC_CHARS[key] || HEROES.find((h) => h.id === key), C = NPC_CHARS[key] ? charOf(spec, key) : memberC(key);
  const cw = 50, ch = 64, n = 4, c = canvas(cw * n, ch), g = c.getContext('2d');
  g.fillStyle = '#2e3a4a'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < n; i++) drawHuman(g, C, 'idle', i, i * cw + cw / 2, ch - 6, 1, { t: i * 0.4, near: i === 3, hero: !NPC_CHARS[key], scale: spec.scale || 1 });
  const big = canvas(c.width * sc, c.height * sc), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, big.width, big.height);
  return big.toDataURL();
};
// every kind of passer-by beside 奕叡 and 奕碩: standing, and two steps of the walk
import { makePasser, PASSER_KINDS as PK } from './chars.js';
window.__jhPasserSheet = (sc = 4) => {
  const kinds = Object.keys(PK), named = ['f_bai_npc', 'f_zhanggui', 'f_dashen', 'f_wudadan'], cw = 34, c = canvas(cw * (2 + named.length + kinds.length * 3) + 20, 76), g = c.getContext('2d');
  g.fillStyle = '#3a4250'; g.fillRect(0, 0, c.width, c.height);
  let r0 = 0.41; const rr = () => { r0 = (r0 * 9301 + 0.4929) % 1; return r0; };
  const label = (s2, x) => { g.fillStyle = '#f4e8c8'; g.font = '7px serif'; g.fillText(s2, x - 10, 74); };
  drawHuman(g, memberC('yirui'), 'idle', 0, 20, 66, 1, { hero: true, t: 0.3 }); drawHuman(g, memberC('yishuo'), 'idle', 1, 20 + cw, 66, 1, { hero: true, t: 0.6 });
  named.forEach((k, i) => { const x0 = 20 + cw * (2 + i); drawHuman(g, charOf(NPC_CHARS[k], k), 'idle', i % 4, x0, 66, 1, { t: 0.4 }); label(NPC_CHARS[k].name, x0); });
  kinds.forEach((k, i) => { const sp = makePasser(k, rr), C = charOf(sp, 'sheet:' + k), x0 = 20 + cw * (2 + named.length + i * 3);
    drawHuman(g, C, 'idle', 0, x0, 66, 1, { t: 0.4 }); drawHuman(g, C, 'idle', 0, x0 + cw, 66, 1, { t: 0.4, walk: 0.25 }); drawHuman(g, C, 'idle', 0, x0 + cw * 2, 66, -1, { t: 0.4, walk: 0.75 });
    label(k, x0); });
  const big = canvas(c.width * sc, c.height * sc), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, big.width, big.height);
  return big.toDataURL();
};
// the party, every foe and every boss in idle / run / attack / hurt, at whole pixels
window.__jhCastSheet = (sc = 4) => {
  const rows = [HEROES.map((h) => ['p', h.id]), Object.keys(GRUNTS).map((k) => ['g', k]), Object.keys(BOSSES).filter((b, i, a) => a.findIndex((x) => BOSSES[x].v === BOSSES[b].v) === i).map((b) => ['b', b])];
  const anims = [['idle', 0], ['run', 3], ['attack', 2], ['attack', 3], ['hurt', 1]], cw = 56, ch = 64, perRow = 3;
  const items = rows.flat(), cols = perRow, c = canvas(cw * anims.length * cols + 20, ch * Math.ceil(items.length / cols) + 10), g = c.getContext('2d');
  g.fillStyle = '#3a4a3a'; g.fillRect(0, 0, c.width, c.height);
  items.forEach(([k, id], i) => {
    const C = k === 'p' ? memberC(id) : k === 'g' ? charOf(GRUNTS[id], 'grunt:' + id) : charOf(bossSpec(id), 'boss:' + id);
    const col = i % cols, row = Math.floor(i / cols);
    anims.forEach(([a, f], j) => drawHuman(g, C, a, f, 10 + col * cw * anims.length + j * cw + 26, row * ch + 58, 1, { hero: k === 'p', t: 0.5 }));
  });
  const big = canvas(c.width * sc, c.height * sc), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, big.width, big.height);
  return big.toDataURL();
};
