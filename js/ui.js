// Everything drawn at screen resolution over the pixel world: the HUD, signs and names, dialogue boxes with portraits and
// calligraphy names, title cards, move cards, the pause menu frame, the title screen and the touch controls.
// The battle menus live in bui.js, the equipment / bag / shops / smith / 賭石 / stash in inv.js. Also runs talk scripts.
import { VW, VH, clamp, ease, KAI, SANS, SIGN, rnd, canvas, ck } from './util.js';
import { held, hit, touch, setTouchLayout, lastDevice } from './input.js';
import { G, S, loadSaved, leadId, persist } from './game.js';
import { MAPS, MAP_POS, TOWNS } from './world.js';
import { HEROES } from './cast.js';
import { NPC_CHARS, bossSpec } from './chars.js';
import { portraitOf, drawHuman, memberC, folkTop } from './render.js';
import { QUESTS, questProgress, objective, KEY_ITEMS } from './story.js';
import { MEMBERS, memberStats } from './party.js';
import { sfx, isMuted, setMuted } from './audio.js';
import { IMG } from './art.js';
import { ICONS } from './icons.js';

export const UI = { mode: 'loading', dlg: null, shop: null, menu: null, card: null, cols: null, fade: 0, fadeTo: 0, onFade: null, progress: 0, title: { sel: 0 }, clicks: [], trans: null };
export let V, W = 0, H = 0, s = 1, ox = 0, oy = 0, dpr = 1;
let view;
export function bindView(c) { view = c; V = c.getContext('2d'); }
export function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  W = Math.round(innerWidth * dpr); H = Math.round(innerHeight * dpr);
  view.width = W; view.height = H; view.style.width = innerWidth + 'px'; view.style.height = innerHeight + 'px';
  s = Math.min(W / VW, H / VH);
  const si = Math.floor(s); if (si >= 2 && s - si < 0.12) s = si;
  ox = Math.round((W - VW * s) / 2); oy = Math.round((H - VH * s) / 2);
  if (H > W * 1.1) oy = Math.round(H * 0.06);   // portrait: the scene at the top, the menus below it
}
export const portrait = () => H > W * 1.1;
export const u = (v) => v * s;
export const F = (px, w = 400, fam = SANS) => `${w} ${Math.round(px)}px ${fam}`;
export const fs = (v, min = 12) => Math.max(min * dpr, Math.min(u(v), v * 3.2 * dpr));

// ---- drawing helpers
export function panel(x, y, w, h, a = 0.82) {
  V.fillStyle = `rgba(10,8,12,${a})`; V.fillRect(x, y, w, h);
  V.strokeStyle = 'rgba(200,170,120,0.55)'; V.lineWidth = Math.max(1, dpr); V.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  V.strokeStyle = 'rgba(160,30,30,0.7)'; V.strokeRect(x + 3 * dpr, y + 3 * dpr, w - 6 * dpr, h - 6 * dpr);
}
export function text(t, x, y, size, col = '#f0e6d0', o = {}) {
  V.font = F(size, o.bold ? 700 : 400, o.kai ? KAI : SANS); V.textAlign = o.align || 'left'; V.textBaseline = o.base || 'middle';
  if (o.shadow !== false) { V.fillStyle = 'rgba(0,0,0,0.75)'; V.fillText(t, x + Math.max(1, size * 0.06), y + Math.max(1, size * 0.06)); }
  V.fillStyle = col; V.fillText(t, x, y);
}
export function textW(t, size, o = {}) { V.font = F(size, o.bold ? 700 : 400, o.kai ? KAI : SANS); return V.measureText(t).width; }
export function wrap(t, maxW, size, kai) {
  V.font = F(size, 400, kai ? KAI : SANS);
  const lines = []; let line = '';
  for (const ch of t) { if (ch === '\n') { lines.push(line); line = ''; continue; } if (V.measureText(line + ch).width > maxW && line) { lines.push(line); line = ch; } else line += ch; }
  if (line) lines.push(line);
  return lines;
}
export function bar(x, y, w, h, k, col, bg = 'rgba(0,0,0,0.6)') { V.fillStyle = bg; V.fillRect(x, y, w, h); V.fillStyle = col; V.fillRect(x, y, w * clamp(k), h); V.fillStyle = 'rgba(255,255,255,0.25)'; V.fillRect(x, y, w * clamp(k), Math.max(1, h * 0.3)); V.strokeStyle = 'rgba(0,0,0,0.8)'; V.lineWidth = dpr; V.strokeRect(x, y, w, h); }
export function seal(x, y, sz, chars, col = '#b0141f') {
  V.save(); V.translate(x, y); V.rotate(-0.04); V.fillStyle = col; V.fillRect(-sz / 2, -sz / 2, sz, sz);
  V.strokeStyle = '#f2d8c8'; V.lineWidth = Math.max(1, sz * 0.05); V.strokeRect(-sz * 0.42, -sz * 0.42, sz * 0.84, sz * 0.84);
  V.fillStyle = '#f6e6da'; V.textAlign = 'center'; V.textBaseline = 'middle';
  if (chars.length === 1) { V.font = F(sz * 0.62, 700, KAI); V.fillText(chars, 0, sz * 0.03); }
  else { V.font = F(sz * 0.38, 700, KAI); V.fillText(chars[0], 0, -sz * 0.19); V.fillText(chars[1], 0, sz * 0.21); }
  V.restore();
}
export function click(x, y, w, h, fn, label = '') { UI.clicks.push({ x, y, w, h, fn, label }); }
export function button(label, x, y, w, h, on, fn, o = {}) {
  V.fillStyle = o.dis ? 'rgba(30,26,30,0.6)' : on ? 'rgba(150,20,30,0.88)' : 'rgba(12,10,16,0.8)'; V.fillRect(x, y, w, h);
  V.strokeStyle = on ? 'rgba(255,220,180,0.95)' : 'rgba(200,170,120,0.55)'; V.lineWidth = Math.max(1, dpr); V.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  text(label, x + w / 2, y + h / 2, o.size || h * 0.46, o.dis ? '#7a7068' : on ? '#fff4e0' : (o.col || '#e8dcc4'), { align: 'center', kai: true, bold: true });
  if (fn) click(x, y, w, h, fn, label);
}
export function drawImg(img, x, y, sc) { V.imageSmoothingEnabled = false; V.drawImage(img, Math.round(x), Math.round(y), Math.round(img.width * sc), Math.round(img.height * sc)); }
export function icon(name, x, y, size, alpha = 1) { const c = ICONS[name] || [0, 0]; if (!IMG.icons) return; V.imageSmoothingEnabled = false; V.globalAlpha = alpha; V.drawImage(IMG.icons, c[0] * 34, c[1] * 34, 34, 34, Math.round(x), Math.round(y), Math.round(size), Math.round(size)); V.globalAlpha = 1; }
export const wx = (x) => ox + (x - (G.camDrawn ?? G.cam)) * s, wy = (y) => oy + (y - (G.camYDrawn || 0)) * s;
export const bx = (x) => ox + x * s, by = (y) => oy + y * s;   // the battle stage (the buffer's own pixels)

// ---- the world (pixel buffer) blitted, then words over it
export function blit(buf) {
  V.fillStyle = '#000'; V.fillRect(0, 0, W, H);
  V.imageSmoothingEnabled = false;
  V.drawImage(buf, 0, 0, buf.width, buf.height, ox, oy, VW * s, VH * s);
}
// the people's layer over the scenery and its painted words
export function blitLayer(buf) { V.imageSmoothingEnabled = false; V.drawImage(buf, 0, 0, buf.width, buf.height, ox, oy, VW * s, VH * s); }
// layer 'back': words painted on the scenery (behind anyone walking past), in the brush 楷書; 'front': words over the
// people (a 首領 mark, a goal label); none: all of them (a frame drawn on one layer)
export function drawSigns(layer) {
  V.save(); V.beginPath(); V.rect(ox, oy, VW * s, VH * s); V.clip();
  for (const t of G.wtexts || []) {
    if (layer && (t.layer || 'back') !== layer) continue;
    const x = wx(t.x), y = wy(t.y), size = u(t.size || 8);
    if (x < -100 || x > W + 100) continue;
    V.font = F(size, 700, (t.layer || 'back') === 'back' ? SIGN : KAI); V.textAlign = 'center'; V.textBaseline = 'middle';
    if (t.vertical) { const n = t.text.length; for (let i = 0; i < n; i++) { V.fillStyle = t.col; V.fillText(t.text[i], x, y + (i - (n - 1) / 2) * size * 1.02); } continue; }
    if (!t.noShadow) { V.fillStyle = 'rgba(0,0,0,0.6)'; V.fillText(t.text, x + size * 0.06, y + size * 0.06); }
    V.fillStyle = t.col; V.fillText(t.text, x, y);
  }
  V.restore();
}
function drawNames() {
  for (const t of G.texts) { const k = t.t / 0.9; V.globalAlpha = 1 - k * k; text(t.text, wx(t.x), wy(t.y), fs(7, 13), t.col, { align: 'center', bold: true }); V.globalAlpha = 1; }
  const p = G.p; if (!p) return;
  for (const n of G.npcs) if (!n.hidden && Math.abs(n.x - p.x) < 60 && Math.abs(n.y - p.y) < 40) text(n.name, wx(n.x), wy(n.y - ck(n.hero && NPC_CHARS[n.hero] ? folkTop(NPC_CHARS[n.hero], n.hero) : 52)), fs(5.5, 11), '#f4e4c0', { align: 'center', kai: true });
  if (G.prompt && UI.mode === 'play' && !UI.dlg && !G.battle) {
    const pr = G.prompt, r = pr.ref;
    const X = pr.kind === 'npc' ? r.x : pr.kind === 'door' ? r.x + r.doorX : r && r.x != null ? r.x : p.x;
    const Y = pr.kind === 'npc' ? r.y - ck(r.hero && NPC_CHARS[r.hero] ? folkTop(NPC_CHARS[r.hero], r.hero) : 52) - 10 : p.y - ck(62);
    const key = touch.on ? '談' : lastDevice === 'pad' ? 'RB' : '↑/E';
    const label = key + '  ' + pr.label, size = fs(6, 12);
    V.font = F(size, 700, KAI); const w = V.measureText(label).width + size, x = wx(X), y = wy(Y) + Math.sin(G.time * 5) * u(1);
    V.fillStyle = 'rgba(10,8,12,0.8)'; V.fillRect(x - w / 2, y - size * 0.8, w, size * 1.6); V.strokeStyle = 'rgba(220,180,120,0.7)'; V.strokeRect(x - w / 2, y - size * 0.8, w, size * 1.6);
    text(label, x, y, size, '#ffe6b0', { align: 'center', kai: true, bold: true });
  }
}

// ---- the HUD on the field: the party's life and 內力, silver, the place and the goal
export function memberPortrait(id, size = 40) { return portraitOf(HEROES.find((h) => h.id === id), 'hero:' + id, size); }
function drawHUD() {
  const m = Math.max(6 * dpr, u(4)), ph = Math.max(30 * dpr, u(17)), bw = Math.max(70 * dpr, u(46));
  S.active.forEach((id, i) => {
    const M = S.party[id]; if (!M) return;
    const st = memberStats(M), x = ox + m + i * (ph + bw + 8 * dpr), y = oy + m;
    V.fillStyle = 'rgba(8,6,10,0.65)'; V.fillRect(x, y, ph, ph); V.strokeStyle = 'rgba(200,160,110,0.7)'; V.lineWidth = dpr; V.strokeRect(x, y, ph, ph);
    V.save(); V.beginPath(); V.rect(x, y, ph, ph); V.clip(); drawImg(memberPortrait(id), x + ph / 2 - 20 * ph / 34, y - ph * 0.1, ph / 34); V.restore();
    const tx = x + ph + 4 * dpr, bh = Math.max(5 * dpr, u(2.8));
    text(MEMBERS[id].name + ' Lv' + M.lv, tx, y + bh * 1.1, fs(4.6, 10), '#f4e4c0', { kai: true, bold: true });
    bar(tx, y + bh * 2.3, bw, bh, M.hp / st.maxHp, M.hp / st.maxHp < 0.3 ? '#ff3030' : '#c8282e');
    bar(tx, y + bh * 3.6, bw, bh * 0.8, M.qi / st.maxQi, '#3a7aff');
  });
  text('銀 ' + S.gold + ' 兩', ox + m, oy + m + ph + fs(5, 11), fs(5, 11), '#e8dcc0', { kai: true });
  const M = G.map;
  text(M.name, ox + VW * s - m, oy + m + fs(9, 16) * 0.6, fs(9, 18), '#f6eedc', { align: 'right', kai: true, bold: true });
  text(M.sub || '', ox + VW * s - m, oy + m + fs(9, 16) * 1.45, fs(4.5, 11), '#c8b48a', { align: 'right', kai: true });
  const ob = objective();
  if (ob) text('◆ ' + ob, ox + VW * s - m, oy + m + fs(9, 16) * 2.2, fs(5, 11), '#ffe0a0', { align: 'right', kai: true });
  drawGoalArrow();
  drawToasts();
}
// when the goal is off screen: an arrow at the edge of the scene pointing to it, with its name
function drawGoalArrow() {
  const q = G.goal; if (!q || G.demo) return;
  const sx = q.x - (G.camDrawn ?? G.cam), sy = q.y - (G.camYDrawn || 0);
  const off = sx < 0 ? -1 : sx > VW ? 1 : 0, offY = G.map.kind === 'tower' ? (sy < 20 ? -1 : sy > VH ? 1 : 0) : 0;
  if (!off && !offY) return;
  const k = 0.5 + 0.5 * Math.sin(G.time * 5), size = fs(7, 14);
  let x = off > 0 ? ox + VW * s - size * 1.4 : off < 0 ? ox + size * 1.4 : ox + clamp(sx, 20, VW - 20) * s, y = offY < 0 ? oy + size * 4.5 : offY > 0 ? oy + VH * s - size * 1.6 : oy + VH * s * 0.55;
  const ang = offY ? (offY < 0 ? -Math.PI / 2 : Math.PI / 2) : off > 0 ? 0 : Math.PI;
  V.save(); V.translate(x + Math.cos(ang) * k * size * 0.3, y + Math.sin(ang) * k * size * 0.3); V.rotate(ang);
  V.fillStyle = 'rgba(10,6,4,0.7)'; V.beginPath(); V.arc(0, 0, size * 1.05, 0, Math.PI * 2); V.fill();
  V.fillStyle = '#ffe080'; V.beginPath(); V.moveTo(size * 0.7, 0); V.lineTo(-size * 0.4, -size * 0.55); V.lineTo(-size * 0.15, 0); V.lineTo(-size * 0.4, size * 0.55); V.closePath(); V.fill();
  V.restore();
  const lw = textW(q.label, size * 0.8, { kai: true, bold: true });
  text(q.label, clamp(x - (off > 0 ? lw / 2 + size * 1.2 : off < 0 ? -lw / 2 - size * 1.2 : 0), lw / 2 + 4 * dpr, W - lw / 2 - 4 * dpr), y + (offY ? (offY < 0 ? size * 1.6 : -size * 1.6) : 0), size * 0.8, '#ffe6a0', { align: 'center', kai: true, bold: true });
}
export function drawToasts() {
  G.toasts.forEach((t, i) => {
    const a = Math.min(1, t.t * 5, (t.dur - t.t) * 3), size = fs(6, 13), y = oy + u(52) + i * size * 1.9;
    V.globalAlpha = a; V.font = F(size, 700, KAI); const w = V.measureText(t.text).width + size * 2;
    V.fillStyle = 'rgba(10,6,8,0.78)'; V.fillRect(W / 2 - w / 2, y - size * 0.8, w, size * 1.6);
    text(t.text, W / 2, y, size, '#ffe8c0', { align: 'center', kai: true, bold: true }); V.globalAlpha = 1;
  });
}

// ---- talk scripts
let onScriptEnd = null;
export function runScript(steps, ctx = {}, onEnd = null) {
  UI.dlg = { queue: steps.slice(), ctx, cur: null, shown: 0, sel: 0, t: 0 };
  onScriptEnd = onEnd;
  nextStep();
}
export function queueScript(steps) { if (UI.dlg) UI.dlg.queue = UI.dlg.queue.concat(steps); else runScript(steps); }
export function advance() { if (UI.card) { UI.card = null; if (UI.dlg) nextStep(); return; } if (UI.dlg && !UI.dlg.waiting) nextStep(); }
export function nextStep() {
  const D = UI.dlg; if (!D) return;
  while (D.queue.length) {
    const st = D.queue.shift();
    if (st.do) { st.do(); if (UI.dlg !== D) return; continue; }
    if (st.shop) { D.cur = null; D.waiting = true; UI.onShop(st.shop, () => { D.waiting = false; nextStep(); }); return; }
    if (st.fight) { D.cur = null; D.waiting = true; UI.onFight(st.fight, (ok) => { D.waiting = false; if (ok) nextStep(); else { UI.dlg = null; onScriptEnd = null; } }); return; }
    if (st.card) { UI.card = { ...st.card, t: 0 }; D.cur = null; return; }
    D.cur = st; D.shown = 0; D.sel = 0; D.t = 0;
    if (st.who || st.narr) sfx.talk();
    return;
  }
  UI.dlg = null;
  const f = onScriptEnd; onScriptEnd = null;
  if (f) f();
}
function speaker(who, ctx) {
  if (who === 'npc') { const n = ctx.npc; if (!n) return { name: '' }; return { name: n.name, por: n.hero ? portraitOf(NPC_CHARS[n.hero], n.hero, 40) : null }; }
  if (who.party) return { name: who.name, por: memberPortrait(who.party) };
  if (who.boss) { const B = bossSpec(who.boss); return { name: who.name, por: portraitOf(B, 'boss:' + who.boss, 40), foe: true }; }
  if (who.hero) return { name: who.name, por: portraitOf(NPC_CHARS[who.hero], who.hero, 40) };
  return { name: who.name };
}
export const confirmHit = () => hit.atk || hit.talk || hit.ok || hit.jump;
function updDialog(dt) {
  const D = UI.dlg; if (!D || !D.cur) return;
  const st = D.cur; D.t += dt;
  const full = (st.text || st.narr || '').length;
  D.shown = Math.min(full, D.shown + dt * 40);
  if (st.choice) {
    if (hit.up) { D.sel = (D.sel + st.choice.length - 1) % st.choice.length; sfx.menu(); }
    if (hit.down) { D.sel = (D.sel + 1) % st.choice.length; sfx.menu(); }
    if (confirmHit()) choose(D.sel);
    return;
  }
  if (confirmHit() || (UI.tapped && !UI.tapUsed)) { if (D.shown < full) D.shown = full; else nextStep(); }
}
export function choose(i) {
  const D = UI.dlg, st = D.cur; sfx.select();
  const [, steps] = st.choice[i];
  D.queue = (Array.isArray(steps) ? steps : []).concat(D.queue);
  nextStep();
}
function drawDialog() {
  const D = UI.dlg; if (!D || !D.cur) return;
  const st = D.cur, P = portrait(), bw = Math.min(W - 16 * dpr, u(330)), bh = Math.max(96 * dpr, u(58)), bxx = (W - bw) / 2, byy = P ? oy + VH * s + 10 * dpr : Math.min(H - bh - 8 * dpr, oy + VH * s - bh - u(6));
  if (st.narr) {
    const size = fs(8, 16), lines = wrap(st.narr.slice(0, Math.floor(D.shown)), Math.min(W * 0.8, u(300)), size, true);
    const h = Math.max(lines.length, 1) * size * 1.6 + size * 1.6, y = oy + VH * s * 0.42 - h / 2;
    const gr = V.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.2, 'rgba(4,2,4,0.85)'); gr.addColorStop(0.8, 'rgba(4,2,4,0.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    V.fillStyle = gr; V.fillRect(0, y, W, h);
    lines.forEach((l, i) => text(l, W / 2, y + size * 1.3 + i * size * 1.6, size, '#f2e8d6', { align: 'center', kai: true }));
    if (D.shown >= st.narr.length) text('▼', W / 2, y + h - size * 0.5, size * 0.6, '#c8a070', { align: 'center' });
    return;
  }
  panel(bxx, byy, bw, bh, 0.9);
  const sp = st.who ? speaker(st.who, D.ctx) : { name: '' };
  const pz = bh - 14 * dpr;
  let tx = bxx + 12 * dpr;
  if (sp.por) {
    V.fillStyle = 'rgba(30,20,24,0.9)'; V.fillRect(bxx + 7 * dpr, byy + 7 * dpr, pz, pz);
    V.save(); V.beginPath(); V.rect(bxx + 7 * dpr, byy + 7 * dpr, pz, pz); V.clip();
    drawImg(sp.por, bxx + 7 * dpr + pz / 2 - 20 * pz / 30, byy + 7 * dpr - pz * 0.12, pz / 30); V.restore();
    V.strokeStyle = 'rgba(200,160,110,0.6)'; V.strokeRect(bxx + 7 * dpr, byy + 7 * dpr, pz, pz);
    tx = bxx + pz + 18 * dpr;
  }
  const size = fs(7, 15);
  if (sp.name) {
    V.font = F(size * 1.05, 700, KAI); const nw = V.measureText(sp.name).width + size;
    V.fillStyle = sp.foe ? '#2a2a5a' : '#8a1018'; V.fillRect(tx - 4 * dpr, byy - size * 0.7, nw, size * 1.5);
    text(sp.name, tx - 4 * dpr + nw / 2, byy + size * 0.05, size * 1.05, '#fff0dc', { align: 'center', kai: true, bold: true });
  }
  if (st.choice) {
    const qq = st.text || '';
    if (qq) text(qq, tx, byy + size * 1.4, size, '#f0e6d0', { kai: true });
    const n = st.choice.length, ch = Math.min(size * 1.9, (bh - size * 0.8) / n), y0 = byy + bh - n * ch - 4 * dpr;
    st.choice.forEach(([label], i) => {
      const y = y0 + i * ch, on = i === D.sel;
      if (on) { V.fillStyle = 'rgba(150,20,30,0.6)'; V.fillRect(tx - 4 * dpr, y, bw - (tx - bxx) - 8 * dpr, ch - 2 * dpr); }
      text((on ? '▶ ' : '　') + label, tx, y + ch / 2, Math.min(size * 0.95, ch * 0.6), on ? '#fff4e0' : '#d8ccb4', { kai: true });
      click(tx - 4 * dpr, y, bw - (tx - bxx), ch, () => { D.sel = i; choose(i); });
    });
    return;
  }
  const lines = wrap(st.text.slice(0, Math.floor(D.shown)), bxx + bw - tx - 14 * dpr, size, true);
  lines.slice(0, 3).forEach((l, i) => text(l, tx, byy + size * 1.45 + i * size * 1.5, size, '#f0e6d0', { kai: true }));
  if (D.shown >= st.text.length && Math.floor(G.time * 3) % 2) text('▼', bxx + bw - 14 * dpr, byy + bh - 12 * dpr, size * 0.7, '#e0b070', { align: 'center' });
}
function updCard(dt) {
  const c = UI.card; if (!c) return;
  c.t += dt;
  if (c.t > 2.6 || (c.t > 0.6 && (confirmHit() || UI.tapped))) { UI.card = null; if (UI.dlg) nextStep(); }
}
function drawCard() {
  const c = UI.card; if (!c) return;
  const a = Math.min(1, c.t / 0.4, (2.6 - c.t) / 0.4);
  V.globalAlpha = clamp(a) * 0.85; V.fillStyle = '#000'; V.fillRect(0, 0, W, H); V.globalAlpha = clamp(a);
  const size = Math.min(fs(22, 40), W * 0.9 / Math.max(4, c.title.length + 1)), k = ease(c.t / 0.8);
  V.save(); V.translate(W / 2, H * 0.45); V.scale(1 + 0.3 * (1 - k), 1 + 0.3 * (1 - k));
  V.font = F(size, 700, KAI); V.textAlign = 'center'; V.textBaseline = 'middle';
  V.shadowColor = 'rgba(190,20,30,0.9)'; V.shadowBlur = size * 0.3; V.fillStyle = '#f6eedc'; V.fillText(c.title, 0, 0); V.shadowBlur = 0;
  V.restore();
  text(c.sub || '', W / 2, H * 0.45 + size * 0.95, Math.max(12 * dpr, size * 0.32), '#c8b48a', { align: 'center', kai: true });
  seal(Math.min(W - size * 0.4, W / 2 + size * 0.52 * c.title.length + size * 0.45), H * 0.45 - size * 0.3, size * 0.5, '龍門');
  V.globalAlpha = 1;
}
// a boss's words as calligraphy columns (non-blocking)
export function showCols(lines, who) { UI.cols = { lines, who, t: 0 }; }
function drawCols(dt) {
  const c = UI.cols; if (!c) return;
  c.t += dt; if (c.t > 3.4) { UI.cols = null; return; }
  const fade = clamp(Math.min(c.t / 0.3, (3.4 - c.t) / 0.4)), size = fs(11, 18), x0 = ox + VW * s * 0.9, y0 = oy + VH * s * 0.2;
  let n = 0;
  c.lines.forEach((col, ci) => {
    const x = x0 - ci * size * 1.4;
    const g = V.createLinearGradient(x - size, 0, x + size, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(5,0,2,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    V.globalAlpha = fade; V.fillStyle = g; V.fillRect(x - size, y0 - size * 0.6, size * 2, size * 1.1 * col.length + size * 0.5);
    for (let i = 0; i < col.length; i++) {
      const p = clamp((c.t - 0.2 - (n + i) * 0.07) / 0.25); if (p <= 0) continue;
      const k = ease(p), sc = 1 + 0.6 * (1 - k);
      V.save(); V.translate(x, y0 + i * size * 1.1); V.scale(sc, sc); V.globalAlpha = fade * clamp(p * 1.6);
      V.font = F(size, 700, KAI); V.textAlign = 'center'; V.textBaseline = 'middle'; V.shadowColor = 'rgba(70,120,230,0.85)'; V.shadowBlur = size * 0.28;
      V.lineWidth = Math.max(1, size * 0.06); V.strokeStyle = 'rgba(10,0,0,0.85)'; V.strokeText(col[i], 0, 0); V.fillStyle = '#dfe6ee'; V.fillText(col[i], 0, 0); V.restore();
    }
    n += col.length;
  });
  if (c.who) { V.globalAlpha = fade; text(c.who, x0, y0 - size * 1.2, size * 0.45, '#9ab0e0', { align: 'center', kai: true, bold: true }); }
  V.globalAlpha = 1;
}

// ---- a technique's name in calligraphy (non-blocking): the party's on the left, a foe's on the right, over a sweep of
// ink. Names not from the sources keep their 〔〕. tag: how to answer an ultimate
export function showMove(name, o = {}) {
  const k = o.boss ? 'mvBoss' : 'mvHero'; if (UI[k] && UI[k].name === name && UI[k].t < 0.5) return;
  UI[k] = { name, t: 0, col: o.col, seal: o.seal, tag: o.tag, ult: o.ult, combo: o.combo, tele: o.tele };
  if (o.boss && UI.cols && UI.cols.t < 3) UI.cols.t = 3;
}
const MV_DUR = 1.5;
export function updMoveCards(dt) { for (const k of ['mvHero', 'mvBoss']) if (UI[k]) { UI[k].t += dt; if (UI[k].t > (UI[k].ult || UI[k].combo ? 2.2 : MV_DUR)) UI[k] = null; } }
export function clearMoveCards() { UI.mvHero = null; UI.mvBoss = null; }
function drawMoveCards() {
  for (const k of ['mvHero', 'mvBoss']) {
    const c = UI[k]; if (!c) continue;
    const D = c.ult || c.combo ? 2.2 : MV_DUR, boss = k === 'mvBoss', n = c.name.length;
    let size = fs(c.ult || c.combo ? 16 : 14, 24); const maxW = Math.min(W * 0.66, u(260)); if (size * 1.05 * n > maxW) size = maxW / (n * 1.05);
    const fade = clamp(Math.min(c.t / 0.12, (D - c.t) / 0.35)), wipe = ease(c.t / 0.2), tw = size * 1.05 * n;
    const cx = boss ? ox + VW * s * 0.62 : ox + VW * s * 0.36, cy = oy + VH * s * (boss ? 0.36 : 0.24);
    const x0 = cx - tw / 2 - size * 0.8, w = (tw + size * 1.6) * wipe;
    V.save(); V.globalAlpha = fade;
    const ink = c.combo ? '120,80,10' : boss ? '20,24,60' : '90,8,14';
    const gr = V.createLinearGradient(x0, 0, x0 + tw + size * 1.6, 0);
    gr.addColorStop(0, `rgba(${ink},0)`); gr.addColorStop(0.08, `rgba(${ink},0.88)`); gr.addColorStop(0.9, `rgba(${ink},0.82)`); gr.addColorStop(1, `rgba(${ink},0)`);
    V.fillStyle = gr; V.fillRect(x0, cy - size * 0.72, w, size * 1.44);
    V.fillStyle = `rgba(${ink},0.55)`; for (let i = 0; i < 9; i++) { const xx = x0 + (i / 9) * w, hh = size * (0.08 + 0.1 * rnd(i + n)); V.fillRect(xx, cy - size * 0.72 - hh, w / 12, hh); V.fillRect(xx + w / 30, cy + size * 0.72, w / 14, hh * 0.8); }
    const sc = 1 + 0.5 * (1 - ease(c.t / 0.18));
    V.translate(cx, cy); V.scale(sc, sc);
    V.font = F(size, 700, KAI); V.textAlign = 'center'; V.textBaseline = 'middle';
    V.shadowColor = c.col || (boss ? 'rgba(90,140,255,0.95)' : 'rgba(255,90,60,0.95)'); V.shadowBlur = size * 0.35;
    V.lineWidth = Math.max(1, size * 0.07); V.strokeStyle = 'rgba(10,0,0,0.9)'; V.strokeText(c.name, 0, 0);
    V.fillStyle = '#fbf3e2'; V.fillText(c.name, 0, 0); V.shadowBlur = 0;
    V.restore();
    if (c.combo) { V.globalAlpha = fade; text('合擊', cx, cy - size * 1.05, Math.max(11 * dpr, size * 0.4), '#ffe080', { align: 'center', kai: true, bold: true }); V.globalAlpha = 1; }
    if (c.tag) { V.globalAlpha = fade; const tt = (c.tele ? '蓄勢待發・' : '') + c.tag, ts2 = Math.max(11 * dpr, size * 0.4); V.font = F(ts2, 700, KAI); const w2 = V.measureText(tt).width + ts2; V.fillStyle = 'rgba(8,4,8,0.85)'; V.fillRect(cx - w2 / 2, cy + size * 0.85, w2, ts2 * 1.5); V.strokeStyle = '#ff9060'; V.lineWidth = dpr; V.strokeRect(cx - w2 / 2, cy + size * 0.85, w2, ts2 * 1.5); text(tt, cx, cy + size * 0.85 + ts2 * 0.75, ts2, '#ffb080', { align: 'center', kai: true, bold: true }); V.globalAlpha = 1; }
    if (c.seal && wipe > 0.9) { V.globalAlpha = fade; seal(Math.min(cx + tw / 2 + size * 0.75, W - size * 0.5), cy - size * 0.35, size * 0.62, c.seal, boss ? '#2a3a8a' : c.combo ? '#a07010' : '#b0141f'); V.globalAlpha = 1; }
  }
}

// ---- the pause menu frame (the tabs are drawn by inv.js)
export const TABS = ['隊伍', '裝備', '行囊', '武學', '任務', '江湖圖', '系統'];
export function openMenu(tab = 0) { UI.menu = { tab, sel: 0, member: 0, list: 0 }; sfx.select(); }
export const menuBox = () => { const P = portrait(), pw = Math.min(W - 10 * dpr, P ? W : u(350)), ph = P ? H - oy - 10 * dpr : Math.min(H - 8 * dpr, u(206)); return { x0: (W - pw) / 2, y0: P ? oy : (H - ph) / 2, pw, ph }; };
export function drawMenuFrame() {
  const m = UI.menu, { x0, y0, pw, ph } = menuBox(), size = fs(6.2, 13);
  V.fillStyle = 'rgba(0,0,0,0.55)'; V.fillRect(0, 0, W, H);
  panel(x0, y0, pw, ph, 0.95);
  const tw = (pw - size * 3) / TABS.length;
  TABS.forEach((t, i) => { const on = i === m.tab; if (on) { V.fillStyle = 'rgba(150,20,30,0.75)'; V.fillRect(x0 + i * tw + 2 * dpr, y0 + 4 * dpr, tw - 4 * dpr, size * 2.1); } text(t, x0 + i * tw + tw / 2, y0 + 4 * dpr + size * 1.05, Math.min(size * 1.05, tw * 0.36), on ? '#fff4e0' : '#c8b898', { align: 'center', kai: true, bold: true }); click(x0 + i * tw, y0, tw, size * 2.6, () => { m.tab = i; m.sel = 0; sfx.menu(); }); });
  button('✕', x0 + pw - size * 2.6, y0 + 3 * dpr, size * 2.4, size * 2.2, false, () => { UI.menu = null; }, { size });
  return { x0, y0: y0 + size * 2.9, pw, ph: ph - size * 2.9, size };
}
export const canTravel = () => G.map.kind === 'town' && !G.battle;

// ---- the title screen
export function drawTitle(hasSave) {
  const T = UI.title, size = fs(7, 13);
  V.fillStyle = 'rgba(0,0,6,0.45)'; V.fillRect(0, 0, W, H);
  const ts = Math.min(fs(26, 44), W * 0.1);
  V.save(); V.font = F(ts, 700, KAI); V.textAlign = 'center'; V.textBaseline = 'middle'; V.shadowColor = 'rgba(190,20,30,0.9)'; V.shadowBlur = ts * 0.25; V.fillStyle = '#f6eedc';
  V.fillText('龍門雙奕', W / 2, oy + VH * s * 0.16); V.restore();
  text('天　機　行', W / 2, oy + VH * s * 0.16 + ts * 0.85, ts * 0.42, '#e8c890', { align: 'center', kai: true, bold: true });
  seal(Math.min(W - ts * 0.4, W / 2 + ts * 2.4), oy + VH * s * 0.16 - ts * 0.3, ts * 0.42, '雙奕');
  text('孤刀一柄出龍門，腳下生風不讓人', W / 2, oy + VH * s * 0.16 + ts * 1.45, size * 0.85, '#c8b48a', { align: 'center', kai: true });
  const big = canvas(110, 60), bg = big.getContext('2d');
  drawHuman(bg, memberC('yirui'), 'idle', Math.floor(G.time * 6) % 4, 38, 56, 1, { hero: true, t: G.time });
  drawHuman(bg, memberC('yishuo'), 'idle', Math.floor(G.time * 6 + 2) % 4, 74, 56, -1, { hero: true, t: G.time + 1, scale: 0.86 });
  const sc = Math.max(1, Math.floor(Math.min(u(1.2), H * 0.26 / 60) * 10) / 10);
  drawImg(big, W / 2 - 55 * sc, oy + VH * s * 0.4, sc);
  const bw = Math.min(W * 0.42, u(110)), bh = Math.max(40 * dpr, u(18)), byy = oy + VH * s * 0.4 + 60 * sc;
  const labels = hasSave ? [['繼續旅程', 'continue'], ['新的旅程', 'new']] : [['新的旅程', 'new']];
  labels.forEach(([l, a], i) => { const n = labels.length, x = W / 2 - (n * bw + (n - 1) * u(8)) / 2 + i * (bw + u(8)); button(l, x, byy, bw, bh, T.sel === i, () => { T.sel = i; G.events.push({ type: a }); }); });
  if (hasSave) { const sv = loadSaved(); if (sv) text('存檔：' + MEMBERS[sv.roster[0]].name + '　Lv ' + sv.party[sv.roster[0]].lv + '　' + (MAPS[sv.map] ? MAPS[sv.map].name : ''), W / 2, byy + bh + size * 1.1, size * 0.8, '#a89878', { align: 'center', kai: true }); }
  text(touch.on ? '橫置手機遊玩效果更佳' : '↑↓ 選擇　Enter / J 開始', W / 2, H - size * 2.6, size * 0.8, '#8a8070', { align: 'center', kai: true });
  text('人物取自《龍門雙奕》・美術與音樂為開放授權素材（CC0／CC-BY）・見 CREDITS.md', W / 2, H - size * 1.1, size * 0.62, '#6a6a7a', { align: 'center' });
  button(isMuted() ? '🔇' : '🔊', W - 44 * dpr, 8 * dpr, 36 * dpr, 36 * dpr, false, () => setMuted(!isMuted()), { size: 18 * dpr });
}
export function updTitle(hasSave) {
  const T = UI.title, n = hasSave ? 2 : 1;
  if (hit.up || hit.down) { T.sel = (T.sel + 1) % n; sfx.menu(); }
  if (hit.ok || hit.atk || hit.talk) G.events.push({ type: hasSave && T.sel === 0 ? 'continue' : 'new' });
}
// ---- game over and the ending
export function drawGameOver(t) {
  V.fillStyle = `rgba(20,0,0,${Math.min(0.75, t * 0.6)})`; V.fillRect(0, 0, W, H);
  if (t < 1) return;
  const size = fs(16, 30);
  text('勝敗乃兵家常事', W / 2, H * 0.38, size, '#f0d8c8', { align: 'center', kai: true, bold: true });
  text('大俠請重新來過', W / 2, H * 0.38 + size * 1.1, size * 0.45, '#c8a090', { align: 'center', kai: true });
  const bw = Math.min(W * 0.4, u(100)), bh = Math.max(40 * dpr, u(17));
  button('從上次存檔再來', W / 2 - bw - u(4), H * 0.58, bw, bh, UI.goSel === 0, () => G.events.push({ type: 'retry' }));
  button('回到標題', W / 2 + u(4), H * 0.58, bw, bh, UI.goSel === 1, () => G.events.push({ type: 'toTitle' }));
}
export function updGameOver(t) {
  if (t < 1) return;
  if (hit.left || hit.right) { UI.goSel = 1 - (UI.goSel || 0); sfx.menu(); }
  if (hit.ok || hit.atk || hit.talk) G.events.push({ type: (UI.goSel || 0) === 0 ? 'retry' : 'toTitle' });
}
const CREDITS = [
  ['龍門雙奕・天機行', 'Longmen Twins: The Road to Tianji'], ['', ''], ['人物與故事', 'Characters and story'], ['《龍門雙奕》・武林積木：龍門江湖', '奕叡、奕碩、柳寒煙、苦禪、冷笑天、白先生……'], ['', ''],
  ['美術', 'Art'], ['Luis Zuno (@ansimuz)', 'Gothicvania 系列與山林背景（CC0）'], ['7Soul1 (Henrique Lazarini)', 'RPG 圖示（CC0／CC-BY 3.0）'], ['造型', 'Sprites'], ['以 ansimuz 的哥德劍士為底', '換色並以程式畫上髮冠、面具、足球與兵器'], ['ansimuz《Gothicvania Town》的鎮民', '逐格改畫為全部配角與路人（CC0）'], ['', ''],
  ['音樂', 'Music'], ['Kevin MacLeod (incompetech.com)', 'CC-BY 4.0'], ['Hitctrl・el-corleo・FoxSynergy・peastman・Machine', 'CC-BY 3.0'], ['migfus20・spenceryk99 (Spencer Y.K.)', 'CC-BY 4.0'], ['Jonathan Shaw (InspectorJ, www.jshaw.co.uk)', 'CC-BY 3.0'],
  ['Tsorthan Grove・TAD・Emma_MA', 'CC0'], ['字型', 'Font'], ['源雲明體 GenWanMin2 TW（ButTaiwan）', 'SIL OFL 1.1'], ['霞鶩文楷 TC（LXGW WenKai）', 'SIL OFL 1.1'], ['', ''], ['完整名單見 CREDITS.md', ''], ['', ''], ['雙奕出，天機變', '感謝遊玩'],
];
export function drawEnding(t) {
  const size = fs(8, 15), y0 = H + size * 2 - t * size * 1.8;
  V.fillStyle = 'rgba(0,0,0,0.6)'; V.fillRect(0, 0, W, H);
  CREDITS.forEach(([a, b], i) => {
    const y = y0 + i * size * 3.1; if (y < -size * 3 || y > H + size * 3) return;
    const head = !b || i === 0;
    text(a, W / 2, y, i === 0 ? size * 2.2 : head ? size * 1.2 : size, i === 0 ? '#f6eedc' : head ? '#e8c890' : '#f0e6d0', { align: 'center', kai: true, bold: head });
    if (b) text(b, W / 2, y + size * 1.25, size * 0.75, '#a89878', { align: 'center', kai: true });
  });
  return y0 + CREDITS.length * size * 3.1 < H * 0.45;
}

// ---- touch controls on the field
function drawTouch() {
  if (!touch.on || UI.mode !== 'play' || G.battle || UI.trans) { touch.active = false; setTouchLayout(null, []); return; }
  touch.active = !UI.dlg && !UI.menu && !UI.shop && !UI.card;
  const r = Math.min(H * 0.13, W * 0.075), m = r * 0.5;
  const stick = { r: r * 1.25, maxX: W * 0.45, minY: H * 0.3 };
  const base = touch.stick ? [touch.stick.ox, touch.stick.oy] : [m + r * 1.5, H - m - r * 1.5];
  V.globalAlpha = touch.active ? 0.5 : 0.18;
  V.strokeStyle = '#f0e0c8'; V.lineWidth = 2 * dpr; V.beginPath(); V.arc(base[0], base[1], stick.r, 0, Math.PI * 2); V.stroke();
  const kn = touch.stick ? [touch.stick.x, touch.stick.y] : base;
  const dx = kn[0] - base[0], dy = kn[1] - base[1], d = Math.hypot(dx, dy), lim = stick.r * 0.7, k = d > lim ? lim / d : 1;
  V.fillStyle = '#f0e0c8'; V.beginPath(); V.arc(base[0] + dx * k, base[1] + dy * k, r * 0.5, 0, Math.PI * 2); V.fill();
  const bxx = W - m - r, byy = H - m - r;
  const btns = [{ b: 'atk', x: bxx - r * 1.3, y: byy - r * 0.1, r: r * 0.95, l: '攻' }, { b: 'jump', x: bxx + r * 0.05, y: byy - r * 1.55, r: r * 0.85, l: '跳' }, { b: 'menu', x: W / 2, y: m + r * 0.5, r: r * 0.45, l: '☰' }];
  if (G.prompt) btns.push({ b: 'talk', x: bxx - r * 2.7, y: byy - r * 1.1, r: r * 0.8, l: '談' });
  for (const b of btns) {
    const on = held[b.b];
    V.globalAlpha = touch.active ? (on ? 0.85 : 0.55) : 0.18;
    V.fillStyle = on ? 'rgba(170,30,40,0.9)' : 'rgba(20,16,24,0.7)'; V.beginPath(); V.arc(b.x, b.y, b.r, 0, Math.PI * 2); V.fill();
    V.strokeStyle = 'rgba(240,220,190,0.8)'; V.lineWidth = 1.5 * dpr; V.stroke();
    text(b.l, b.x, b.y, b.r * 0.8, '#fff0dc', { align: 'center', kai: true, bold: true, shadow: false });
  }
  V.globalAlpha = 1;
  setTouchLayout(stick, btns);
}

// ---- per frame: taps first, then whichever overlay is up; returns true when the field may run
export function takeTaps() {
  UI.tapped = false; UI.tapUsed = false;
  for (const tp of touch.taps) {
    const c = [...UI.clicks].reverse().find((k) => tp.x >= k.x && tp.x <= k.x + k.w && tp.y >= k.y && tp.y <= k.y + k.h);
    if (c) { c.fn(); UI.tapUsed = true; } else UI.tapped = true;
  }
}
export function overlayInput(dt) {
  if (UI.mode !== 'play') return false;
  if (UI.card) { updCard(dt); return false; }
  if (UI.shop) { UI.updShop(dt); return false; }
  if (UI.dlg) { updDialog(dt); return false; }
  if (UI.menu) { UI.updMenu(dt); return false; }
  return true;
}
export function drawOverlays(dt) {
  const sl = G.wsplit ? 'front' : null;   // the back layer went down with the scenery (main.js render)
  if (UI.thumb) { if (!G.battle) drawSigns(sl); drawThumbTitle(); return; }
  if (UI.mode !== 'play') drawSigns(sl);
  if (UI.mode === 'play') {
    if (!G.battle) { drawSigns(sl); drawNames(); if (!UI.trans) drawHUD(); }
    else if (!UI.trans) { UI.drawBattle(dt); drawToasts(); }
    drawCols(dt);
    drawMoveCards();
    drawTouch();
    if (UI.menu) UI.drawMenu();
    if (UI.dlg) drawDialog();
    if (UI.shop) UI.drawShop();
    if (UI.card) drawCard();
  } else drawTouch();
  if (touch.on && portrait() && !UI.dlg && !UI.menu && !UI.shop && !G.battle) { text('橫置手機遊玩效果更佳', W / 2, H - 14 * dpr, Math.min(W * 0.04, 16 * dpr), '#a89878', { align: 'center', kai: true }); }
  if (UI.fade > 0) { V.fillStyle = `rgba(0,0,0,${UI.fade})`; V.fillRect(0, 0, W, H); }
}
function drawThumbTitle() {
  const ts = H * 0.15, x = W * 0.3, y = H * 0.2;
  const g = V.createLinearGradient(0, 0, W * 0.55, 0); g.addColorStop(0, 'rgba(0,0,0,0.6)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  V.fillStyle = g; V.fillRect(0, 0, W * 0.65, H * 0.44);
  V.save(); V.font = F(ts, 700, KAI); V.textAlign = 'center'; V.textBaseline = 'middle'; V.shadowColor = 'rgba(190,20,30,0.95)'; V.shadowBlur = ts * 0.25;
  V.lineWidth = ts * 0.05; V.strokeStyle = 'rgba(10,0,0,0.9)'; V.strokeText('龍門雙奕', x, y); V.fillStyle = '#f6eedc'; V.fillText('龍門雙奕', x, y); V.restore();
  seal(x + ts * 2.35, y - ts * 0.28, ts * 0.42, '雙奕');
  text('天機行', x, y + ts * 0.78, ts * 0.32, '#e8d0a0', { align: 'center', kai: true, bold: true });
}
export function drawLoading(p) {
  V.fillStyle = '#000'; V.fillRect(0, 0, W, H);
  text('龍門雙奕', W / 2, H * 0.45, Math.min(64 * dpr, W * 0.12), '#f6eedc', { align: 'center', kai: true, bold: true });
  bar(W * 0.3, H * 0.58, W * 0.4, 6 * dpr, p, '#b01828');
}
export { persist, KEY_ITEMS, QUESTS, questProgress, MAP_POS, TOWNS, leadId, MAPS, held, hit, touch, lastDevice };
