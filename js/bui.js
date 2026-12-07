// The battle menus at screen resolution: the CTB order bar, the party's panels, the six commands (攻擊 武學 防禦 物品 換人
// 逃跑), the lists under them, choosing a target (keys, pad or a tap on the fighter), the boss's bar with his gathering
// power, and the results (EXP, levels and stats, new 武學 and 熟練, silver, loot). Big buttons for 844x390 phones; in
// portrait the menus sit under the scene.
import { VW, VH, clamp, setAutoPref, setFastPref } from './util.js';
import { hit } from './input.js';
import { G, S } from './game.js';
import { battle, orderPreview, choose, comboReady, costOf, alive, autoAction } from './battle.js';
import { SKILLS, COMBOS, STATUS, MEMBERS, skillsOf, skillTier, TIER_NAME, expNext } from './party.js';
import { ITEMS } from './story.js';
import { itemName, itemCol, itemIcon } from './items.js';
import { UI, V, W, H, s, ox, oy, dpr, u, fs, F, panel, text, wrap, bar, button, click, icon, drawImg, bx, by, portrait, memberPortrait, confirmHit, textW } from './ui.js';
import { portraitOf } from './render.js';
import { sfx } from './audio.js';

const CMDS = [['攻擊', 'attack'], ['武學', 'skill'], ['防禦', 'defend'], ['物品', 'item'], ['換人', 'swap'], ['逃跑', 'flee']];
const back = () => hit.back || hit.menu || hit.dodge;
// ---- the layout: where the panels go for this screen
function layout() {
  const P = portrait();
  const stageB = oy + VH * s;
  if (P) { const top = stageB + 6 * dpr, h = H - top - 6 * dpr; return { P, party: { x: 6 * dpr, y: top, w: W * 0.46, h }, cmd: { x: W * 0.48, y: top, w: W * 0.52 - 6 * dpr, h }, list: { x: 6 * dpr, y: top, w: W - 12 * dpr, h } }; }
  const h = Math.max(92 * dpr, Math.min(u(62), H * 0.34)), y = H - h - 4 * dpr;
  return { P, party: { x: 4 * dpr, y, w: W * 0.47, h }, cmd: { x: W * 0.5, y, w: W * 0.5 - 4 * dpr, h }, list: { x: W * 0.36, y: Math.max(4 * dpr, y - h * 0.9), w: W * 0.64 - 4 * dpr, h: h * 1.9 } };
}
// ---- input
export function updBattleUI() {
  const B = battle(); if (!B) return;
  if (B.result) { if (confirmHit() || (UI.tapped && !UI.tapUsed && B.resT > 0.6)) { B.resultDone = true; } return; }
  const M = B.menu; if (!M) return;
  if (B.phase === 'target') return updTarget(B);
  if (M.level === 'top') {
    const n = CMDS.length;
    if (hit.left || hit.right) { M.sel = (M.sel % 2 === 0 ? M.sel + 1 : M.sel - 1); sfx.menu(); }
    if (hit.up) { M.sel = (M.sel + n - 2) % n; sfx.menu(); }
    if (hit.down) { M.sel = (M.sel + 2) % n; sfx.menu(); }
    if (confirmHit()) pickCmd(B, CMDS[M.sel][1]);
  } else {
    const rows = listRows(B, M);
    if (hit.up) { M.lsel = (M.lsel + rows.length - 1) % Math.max(1, rows.length); sfx.menu(); }
    if (hit.down) { M.lsel = (M.lsel + 1) % Math.max(1, rows.length); sfx.menu(); }
    if (confirmHit() && rows[M.lsel]) pickRow(B, rows[M.lsel]);
    if (back()) { M.level = 'top'; sfx.menu(); }
  }
}
function pickCmd(B, cmd) {
  const M = B.menu, uu = M.u; sfx.select();
  if (cmd === 'attack') return target(B, { cmd: 'attack', u: uu }, 'foe');
  if (cmd === 'defend') return choose({ cmd: 'defend', u: uu });
  if (cmd === 'flee') return choose({ cmd: 'flee', u: uu });
  M.level = cmd; M.lsel = 0;
}
function listRows(B, M) {
  const uu = M.u;
  if (M.level === 'skill') {
    const rows = [];
    for (const c of Object.values(COMBOS)) if (comboReady(uu, c)) { const other = B.party.find((p) => p.id === (c.a === uu.id ? c.b : c.a)); const cost = B.finaleBoost && c.id === 'fengdao' ? 0 : costOf(uu, c.cost); rows.push({ kind: 'combo', c, name: c.name, cost, ok: uu.qi >= cost && (B.finaleBoost && c.id === 'fengdao' || other.qi >= costOf(other, c.cost)), desc: '合擊・與' + other.name + '同出手：' + c.desc, tgt: c.tgt }); }
    for (const sk of skillsOf(uu.m)) { const cost = costOf(uu, sk.cost); rows.push({ kind: 'skill', sk, name: sk.name, cost, ok: uu.qi >= cost, tier: skillTier(uu.m, sk.id) + (uu.st.skill || 0), desc: sk.desc, tgt: sk.tgt }); }
    return rows;
  }
  if (M.level === 'item') return Object.keys(ITEMS).filter((k) => S.items[k] > 0).map((k) => ({ kind: 'item', id: k, name: ITEMS[k].name, n: S.items[k], ok: true, desc: ITEMS[k].desc }));
  if (M.level === 'swap') return B.reserve.map((id) => ({ kind: 'swap', id, name: MEMBERS[id].name, ok: S.party[id].hp > 0, desc: MEMBERS[id].title + '・Lv ' + S.party[id].lv + '　氣血 ' + S.party[id].hp }));
  return [];
}
function pickRow(B, r) {
  const uu = B.menu.u;
  if (!r.ok) { sfx.deny(); return; }
  sfx.select();
  if (r.kind === 'combo') { if (r.tgt === 'one') return target(B, { cmd: 'combo', id: r.c.id, u: uu }, 'foe'); return choose({ cmd: 'combo', id: r.c.id, u: uu, tgt: null }); }
  if (r.kind === 'skill') { const t = r.sk.tgt; if (t === 'one') return target(B, { cmd: 'skill', id: r.sk.id, u: uu }, 'foe'); if (t === 'ally') return target(B, { cmd: 'skill', id: r.sk.id, u: uu }, 'ally'); if (t === 'ko') return target(B, { cmd: 'skill', id: r.sk.id, u: uu }, 'ko'); return choose({ cmd: 'skill', id: r.sk.id, u: uu, tgt: uu }); }
  if (r.kind === 'item') { const I = ITEMS[r.id]; if (I.all) return choose({ cmd: 'item', id: r.id, u: uu }); return target(B, { cmd: 'item', id: r.id, u: uu }, I.ko ? 'ko' : 'ally'); }
  if (r.kind === 'swap') return choose({ cmd: 'swap', id: r.id, u: uu });
}
function target(B, a, side) {
  const list = side === 'foe' ? B.foes.filter(alive) : side === 'ko' ? B.party.filter((p) => p.ko) : B.party.filter(alive);
  if (!list.length) { sfx.deny(); return; }
  B.pending = a; B.targets = list; B.tsel = side === 'foe' && B.boss && alive(B.boss) ? list.indexOf(B.boss) : 0; B.tside = side; B.phase = 'target';
}
function updTarget(B) {
  const n = B.targets.length;
  if (hit.left || hit.up) { B.tsel = (B.tsel + n - 1) % n; sfx.menu(); }
  if (hit.right || hit.down) { B.tsel = (B.tsel + 1) % n; sfx.menu(); }
  if (confirmHit()) { const t = B.targets[B.tsel]; B.targets = null; B.phase = 'command'; choose({ ...B.pending, tgt: t }); return; }
  if (back()) { B.targets = null; B.phase = 'command'; sfx.menu(); }
}

// ---- drawing
export function drawBattleUI(dt) {
  const B = battle(); if (!B) return;
  UI.clicks = UI.clicks || [];
  drawNumbers(B);
  drawFoeBars(B);
  drawOrder(B);
  if (B.banner) { const a = clamp(Math.min(B.banner.t * 5, (1.4 - B.banner.t) * 3)), size = fs(9, 16); V.globalAlpha = a; const w = textW(B.banner.text, size, { kai: true, bold: true }) + size * 3; V.fillStyle = 'rgba(10,4,6,0.8)'; V.fillRect(W / 2 - w / 2, oy + VH * s * 0.3 - size, w, size * 2); text(B.banner.text, W / 2, oy + VH * s * 0.3, size, B.banner.col, { align: 'center', kai: true, bold: true }); V.globalAlpha = 1; }
  if (B.result) { B.resT = (B.resT || 0) + dt; drawResult(B); return; }
  const L = layout();
  drawParty(B, L.party);
  if (B.menu && (B.phase === 'command' || B.phase === 'target')) drawCommands(B, L);
  else if (!L.P) { /* acting: nothing more */ }
  // 自動 (auto battle) toggle
  const sz = fs(5.5, 11);
  button(B.fast ? '倍速：開' : '倍速', W - sz * 12.6 - 6 * dpr, oy + 4 * dpr, sz * 6, sz * 2.4, !!B.fast, () => toggleFast(B), { size: sz });
  button(B.autoOn ? '自動：開' : '自動', W - sz * 6 - 6 * dpr, oy + 4 * dpr, sz * 6, sz * 2.4, !!B.autoOn, () => toggleAuto(B), { size: sz });
}
// the 倍速 button: double speed for this battle, remembered for the next ones
export function toggleFast(B) { B.fast = !B.fast; setFastPref(B.fast); }
// the 自動 button: switch auto for this battle, and remember it for the next ones
export function toggleAuto(B) {
  B.autoOn = !B.autoOn; setAutoPref(B.autoOn); B.auto = B.autoOn ? autoAction : null;
  if (B.autoOn && B.menu) choose(autoAction(B.menu.u));
}
function drawNumbers(B) {
  for (const t of B.texts) { const k = t.t / 1.1, size = fs(t.big ? 10 : 7, t.big ? 18 : 13); V.globalAlpha = 1 - k * k; text(t.text, bx(t.x), by(t.y), size * (k < 0.12 ? 1.3 - k * 2 : 1), t.col, { align: 'center', bold: true }); V.globalAlpha = 1; }
}
function drawFoeBars(B) {
  for (const f of B.foes) {
    if (!alive(f) || f.boss) continue;
    const w = u(26), x = bx(f.x) - w / 2, y = by(f.y + 4);
    bar(x, y, w, Math.max(3 * dpr, u(1.6)), f.hp / f.maxHp, '#c8282e');
    text(f.name, bx(f.x), y + u(4.2), fs(4.2, 10), f.elite ? f.elite.col : '#f0e0c8', { align: 'center', kai: true });
  }
  const b = B.boss;
  if (b && !b.ko) {
    const w = Math.min(W * 0.5, u(190)), x = (W - w) / 2, y = oy + VH * s - u(12) - (portrait() ? 0 : 0), hh = Math.max(6 * dpr, u(3.2));
    const yy = portrait() ? oy + VH * s - u(10) : oy + u(30);
    text(b.title + '　' + b.name, x, yy - hh * 1.1, fs(6, 12), '#f6e6d0', { kai: true, bold: true });
    bar(x, yy, w, hh, b.hp / b.maxHp, '#b01828');
    for (const P of b.spec.phases || []) { V.fillStyle = '#ffe080'; V.fillRect(x + w * P.at - dpr, yy - 2 * dpr, 2 * dpr, hh + 4 * dpr); }
    if (b.spec.end) { V.fillStyle = '#80c0ff'; V.fillRect(x + w * b.spec.end.at - dpr, yy - 2 * dpr, 2 * dpr, hh + 4 * dpr); }
    if (b.charge) { const C = b.charge, kk = clamp(C.dmg / (b.maxHp * C.ult.brk)); text('蓄勢：' + C.ult.name + '（' + C.turns + '）', x + w, yy - hh * 1.1, fs(5.5, 11), '#ff9070', { align: 'right', kai: true, bold: true }); bar(x, yy + hh + 2 * dpr, w, Math.max(3 * dpr, hh * 0.5), kk, '#ffe080'); text('破招', x - 4 * dpr, yy + hh + 3 * dpr, fs(4.5, 10), '#ffe080', { align: 'right', kai: true }); }
    void y;
  }
}
function drawOrder(B) {
  const list = orderPreview(9), sz = Math.max(22 * dpr, u(13)), gap = 3 * dpr, x0 = ox + 6 * dpr, y0 = oy + 4 * dpr;
  text('順序', x0, y0 + sz / 2, fs(4.5, 10), '#c8b898', { kai: true });
  const lx = x0 + fs(4.5, 10) * 2.6;
  list.forEach((uu, i) => {
    const x = lx + i * (sz + gap), cur = i === 0;
    V.fillStyle = uu.side === 'p' ? 'rgba(30,40,80,0.85)' : uu.boss ? 'rgba(90,20,30,0.9)' : 'rgba(60,20,20,0.85)'; V.fillRect(x, y0, sz, sz);
    V.save(); V.beginPath(); V.rect(x, y0, sz, sz); V.clip();
    const por = uu.side === 'p' ? memberPortrait(uu.id) : uu.kind === 'beast' ? null : portraitOf(uu.boss ? uu.spec : uu.spec, uu.boss ? 'boss:' + (uu.unmasked ? uu.spec.id + '_u' : uu.boss) : 'grunt:' + uu.type, 40);
    if (por) drawImg(por, x + sz / 2 - 20 * sz / 30, y0 - sz * 0.12, sz / 30); else text('獸', x + sz / 2, y0 + sz / 2, sz * 0.5, '#e0c0a0', { align: 'center', kai: true });
    V.restore();
    V.strokeStyle = cur ? '#ffe080' : uu.charge ? '#ff5040' : 'rgba(200,170,120,0.6)'; V.lineWidth = (cur ? 2 : 1) * dpr; V.strokeRect(x + 0.5, y0 + 0.5, sz - 1, sz - 1);
    if (uu.charge) text('蓄', x + sz - 2 * dpr, y0 + sz - 4 * dpr, sz * 0.4, '#ff6040', { align: 'right', kai: true, bold: true });
  });
}
function drawParty(B, R) {
  panel(R.x, R.y, R.w, R.h, 0.84);
  const n = B.party.length, rh = Math.min((R.h - 8 * dpr) / Math.max(3, n), 64 * dpr), size = Math.min(fs(6, 12), rh * 0.36);
  B.party.forEach((p, i) => {
    const y = R.y + 4 * dpr + i * rh, on = B.menu && B.menu.u === p;
    if (on) { V.fillStyle = 'rgba(150,20,30,0.45)'; V.fillRect(R.x + 4 * dpr, y, R.w - 8 * dpr, rh - 2 * dpr); }
    const pz = Math.min(rh - 4 * dpr, R.w * 0.22);
    V.save(); V.beginPath(); V.rect(R.x + 6 * dpr, y + 2 * dpr, pz, pz); V.clip(); drawImg(memberPortrait(p.id), R.x + 6 * dpr + pz / 2 - 20 * pz / 30, y + 2 * dpr - pz * 0.12, pz / 30); V.restore();
    if (p.ko) { V.fillStyle = 'rgba(0,0,0,0.6)'; V.fillRect(R.x + 6 * dpr, y + 2 * dpr, pz, pz); }
    const tx = R.x + 10 * dpr + pz, bw = R.w - (tx - R.x) - 8 * dpr;
    text(p.name, tx, y + size * 0.75, size, p.ko ? '#8a7a70' : '#f6ecd8', { kai: true, bold: true });
    const sts = Object.keys(p.status).filter((k) => STATUS[k]).slice(0, 4).map((k) => STATUS[k].name).join(' ');
    if (p.defend) text('防禦', tx + bw, y + size * 0.75, size * 0.8, '#8ab0ff', { align: 'right', kai: true });
    else if (sts) text(sts, tx + bw, y + size * 0.75, size * 0.75, '#ffb080', { align: 'right', kai: true });
    const bh = Math.max(4 * dpr, rh * 0.16);
    bar(tx, y + size * 1.45, bw, bh, p.hp / p.maxHp, p.hp / p.maxHp < 0.3 ? '#ff3030' : '#c8282e');
    text(Math.ceil(p.hp) + '/' + p.maxHp, tx + 2 * dpr, y + size * 1.45 + bh / 2, Math.max(9 * dpr, bh * 1.1), '#fff', { bold: true });
    bar(tx, y + size * 1.45 + bh + 2 * dpr, bw, bh * 0.75, p.qi / p.maxQi, '#3a7aff');
    text(Math.floor(p.qi) + '', tx + bw - 2 * dpr, y + size * 1.45 + bh + 2 * dpr + bh * 0.37, Math.max(8 * dpr, bh * 0.9), '#d0e0ff', { align: 'right', bold: true });
  });
}
function drawCommands(B, L) {
  const M = B.menu;
  if (B.phase === 'target') {
    const R = L.cmd; panel(R.x, R.y, R.w, R.h, 0.84);
    const size = fs(7, 14);
    text('選擇目標', R.x + R.w / 2, R.y + size * 1.2, size, '#ffe8c0', { align: 'center', kai: true, bold: true });
    const t = B.targets[B.tsel];
    if (t) text(t.name + (t.elite ? '（精英）' : ''), R.x + R.w / 2, R.y + size * 2.6, size * 0.9, '#f0e0c8', { align: 'center', kai: true });
    const bw = R.w * 0.28, bh = Math.min(R.h * 0.34, 48 * dpr);
    button('◀', R.x + 8 * dpr, R.y + R.h - bh - 8 * dpr, bw, bh, false, () => { B.tsel = (B.tsel + B.targets.length - 1) % B.targets.length; });
    button('確定', R.x + R.w / 2 - bw / 2, R.y + R.h - bh - 8 * dpr, bw, bh, true, () => { const tt = B.targets[B.tsel]; B.targets = null; B.phase = 'command'; choose({ ...B.pending, tgt: tt }); });
    button('▶', R.x + R.w - bw - 8 * dpr, R.y + R.h - bh - 8 * dpr, bw, bh, false, () => { B.tsel = (B.tsel + 1) % B.targets.length; });
    button('返回', R.x + R.w - 60 * dpr, R.y + 4 * dpr, 56 * dpr, size * 1.8, false, () => { B.targets = null; B.phase = 'command'; }, { size: size * 0.8 });
    // tap the fighter itself
    for (let i = 0; i < B.targets.length; i++) { const tt = B.targets[i], w = u(26), h = u(46); click(bx(tt.x) - w / 2, by(tt.y) - h, w, h, () => { if (B.tsel === i) { B.targets = null; B.phase = 'command'; choose({ ...B.pending, tgt: tt }); } else B.tsel = i; }); }
    return;
  }
  if (M.level === 'top') {
    const R = L.cmd; panel(R.x, R.y, R.w, R.h, 0.84);
    const cw = (R.w - 16 * dpr) / 2, ch = (R.h - 16 * dpr) / 3;
    CMDS.forEach(([label, cmd], i) => {
      const x = R.x + 6 * dpr + (i % 2) * (cw + 4 * dpr), y = R.y + 6 * dpr + Math.floor(i / 2) * (ch + 2 * dpr);
      const dis = (cmd === 'swap' && !B.reserve.some((id) => S.party[id].hp > 0)) || (cmd === 'flee' && B.boss) || (cmd === 'item' && !Object.keys(ITEMS).some((k) => S.items[k] > 0));
      button(label, x, y, cw, ch, M.sel === i, () => { M.sel = i; pickCmd(B, cmd); }, { size: Math.min(ch * 0.5, cw * 0.3), dis });
    });
    return;
  }
  const R = L.list, rows = listRows(B, M), size = fs(6.2, 13), rh = Math.max(size * 2.2, 30 * dpr);
  panel(R.x, R.y, R.w, R.h, 0.92);
  const title = { skill: M.u.name + '・武學', item: '物品', swap: '換人' }[M.level];
  text(title, R.x + size, R.y + size * 1.1, size * 1.1, '#f6e6c8', { kai: true, bold: true });
  text('內力 ' + Math.floor(M.u.qi) + '/' + M.u.maxQi, R.x + R.w - size * 5.5, R.y + size * 1.1, size * 0.85, '#8ab0ff', { align: 'right', kai: true });
  button('返回', R.x + R.w - size * 5, R.y + 4 * dpr, size * 4.6, size * 1.9, false, () => { M.level = 'top'; sfx.menu(); }, { size: size * 0.85 });
  const top = R.y + size * 2.4, maxRows = Math.max(1, Math.floor((R.h - size * 5.2) / rh)), start = clamp((M.lsel || 0) - maxRows + 1, 0, Math.max(0, rows.length - maxRows));
  if (!rows.length) text('空空如也', R.x + R.w / 2, top + size * 2, size, '#8a8070', { align: 'center', kai: true });
  rows.slice(start, start + maxRows).forEach((r, k) => {
    const i = start + k, y = top + k * rh, on = i === M.lsel;
    if (on) { V.fillStyle = 'rgba(150,20,30,0.55)'; V.fillRect(R.x + 6 * dpr, y, R.w - 12 * dpr, rh - 2 * dpr); }
    const col = !r.ok ? '#7a7068' : r.kind === 'combo' ? '#ffe080' : '#f6ecd8';
    if (r.kind === 'item') icon({ med: 'P_Red01', qiPill: 'P_Blue01', bigPill: 'P_Medicine01', antidote: 'I_Antidote', revive: 'P_Yellow01', bun: 'I_C_Bread', lotus: 'I_Leaf' }[r.id] || 'P_Red01', R.x + 8 * dpr, y + (rh - size * 1.6) / 2, size * 1.6);
    text((r.kind === 'combo' ? '合・' : '') + r.name + (r.tier > 1 ? ' ' + TIER_NAME[Math.min(7, r.tier)] : ''), R.x + (r.kind === 'item' ? size * 2.4 : size), y + rh / 2, size, col, { kai: true, bold: true });
    if (r.cost != null) text(r.cost + ' 內力', R.x + R.w - size, y + rh / 2, size * 0.85, r.ok ? '#8ab0ff' : '#6a6a8a', { align: 'right' });
    if (r.n != null) text('×' + r.n, R.x + R.w - size, y + rh / 2, size * 0.9, '#ffe8c0', { align: 'right' });
    click(R.x, y, R.w, rh, () => { if (M.lsel === i) pickRow(B, r); else { M.lsel = i; sfx.menu(); } });
  });
  const cur = rows[M.lsel];
  if (cur && cur.desc) { const ls = wrap(cur.desc, R.w - size * 2, size * 0.85, true); ls.slice(0, 2).forEach((l, i) => text(l, R.x + size, R.y + R.h - size * 2.4 + i * size * 1.2, size * 0.85, '#c8b898', { kai: true })); }
}
// ---- the results
function drawResult(B) {
  const R = B.result, P = portrait(), pw = Math.min(W - 12 * dpr, u(320)), size = fs(6, 12);
  const lines = Math.max(0, ...R.ups.map((up) => (up.levels.length ? 5 : 0) + up.learned.length + R.mastery.filter((q) => q.id === up.id).length));
  const want = size * (5.2 + 3.6 + lines * 1.12 + 1.2) + (R.drops.length ? size * (2.2 + Math.ceil(R.drops.length / 2) * 1.5) : size * 1.6);
  const ph = Math.min(P ? H - oy - 10 * dpr : H - 12 * dpr, want), x0 = (W - pw) / 2, y0 = P ? oy + VH * s * 0.15 : (H - ph) / 2;
  V.fillStyle = 'rgba(0,0,0,0.5)'; V.fillRect(0, 0, W, H);
  panel(x0, y0, pw, ph, 0.95);
  text(R.res === 'yield' ? '勝負已分' : '勝', x0 + pw / 2, y0 + size * 1.4, size * 1.8, '#ffe6b0', { align: 'center', kai: true, bold: true });
  text('經驗 +' + R.exp + '　　銀 +' + R.gold + ' 兩', x0 + pw / 2, y0 + size * 3.1, size, '#f0e0c8', { align: 'center', kai: true });
  // who grew
  const colW = (pw - size * 2) / Math.max(1, R.ups.length);
  R.ups.forEach((up, i) => {
    const x = x0 + size + i * colW, y = y0 + size * 4.4, m = S.party[up.id];
    const pz = Math.min(colW * 0.5, size * 3.2);
    V.save(); V.beginPath(); V.rect(x, y, pz, pz); V.clip(); drawImg(memberPortrait(up.id), x + pz / 2 - 20 * pz / 30, y - pz * 0.12, pz / 30); V.restore();
    text(MEMBERS[up.id].name, x + pz + 3 * dpr, y + size * 0.6, size * 0.9, '#f6ecd8', { kai: true, bold: true });
    text('Lv ' + m.lv, x + pz + 3 * dpr, y + size * 1.8, size * 0.85, up.levels.length ? '#ffe060' : '#c8b898', { kai: true });
    bar(x, y + pz + 3 * dpr, colW - 8 * dpr, Math.max(3 * dpr, size * 0.3), m.exp / expNext(m.lv), '#e8c040');
    let yy = y + pz + size * 1.2;
    if (up.levels.length) {
      const a = up.levels[0].before, b = up.levels[up.levels.length - 1].after;
      text('升級！', x, yy, size * 0.85, '#ffe060', { kai: true, bold: true }); yy += size * 1.15;
      for (const [k, nm] of [['maxHp', '氣血'], ['maxQi', '內力'], ['atk', '攻擊'], ['def', '防禦']]) { text(nm + ' ' + a[k] + '→' + b[k], x, yy, size * 0.78, '#9aff9a', { kai: true }); yy += size * 1.05; }
    }
    for (const sk of up.learned) { text('習得「' + sk.name + '」', x, yy, size * 0.8, '#ffb080', { kai: true, bold: true }); yy += size * 1.1; }
    for (const ms of R.mastery.filter((q) => q.id === up.id)) { text(SKILLS[ms.skill].name + ' → ' + TIER_NAME[Math.min(7, ms.tier)], x, yy, size * 0.75, '#8ac8ff', { kai: true }); yy += size * 1.05; }
  });
  // the loot
  const ly = y0 + ph - size * (R.drops.length ? 2.2 + Math.ceil(R.drops.length / 2) * 1.5 : 2.4);
  if (R.drops.length) {
    text('戰利品', x0 + size, ly, size * 0.9, '#e8c890', { kai: true, bold: true });
    R.drops.forEach((it, i) => { const x = x0 + size + (i % 2) * (pw / 2 - size), y = ly + size * 1.4 + Math.floor(i / 2) * size * 1.5; icon(itemIcon(it), x, y - size * 0.65, size * 1.3); text(itemName(it), x + size * 1.6, y, size * 0.85, itemCol(it), { kai: true, bold: true }); });
  }
  if (B.resT > 0.6) text(UI && (G.touchOn) ? '點擊繼續' : '▼', x0 + pw / 2, y0 + ph - size * 0.8, size * 0.8, '#c8a070', { align: 'center', kai: true });
  click(0, 0, W, H, () => { if (B.resT > 0.6) B.resultDone = true; });
}
