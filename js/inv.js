// 行囊與兵器譜 at screen resolution: the pause menu's tabs (隊伍 裝備 行囊 武學 任務 江湖圖 系統), item tooltips with the
// comparison against what is worn, and the town panels: the shop (buy / sell), the smith (精煉 開孔 重鑄 鑲嵌 取玉 合玉),
// 賭石 (gambling), the inn's 倉庫 (stash) and 同行 (who fights).
import { clamp, PXM } from './util.js';
import { hit, lastDevice, touch } from './input.js';
import { G, S, persist, toast, healAll } from './game.js';
import { MAPS, MAP_POS, TOWNS } from './world.js';
import { MEMBERS, SKILLS, COMBOS, memberStats, statsWith, setCounts, skillsOf, skillTier, TIER_NAME, MASTERY, expNext, nextSkill } from './party.js';
import { SLOTS, SLOT_NAME, slotKind, BASES, WCLASS, QUALITY, AFFIX, UNI, SET, GEMS, gemStat, statLine, itemStats, itemName, itemCol, itemIcon, itemKind, itemValue,
  upgradeCost, socketCost, reforgeCost, unsocketCost, canUpgrade, canSocket, canReforge, reforge, canCombine, makeGem, gambleCost, gamble, shopStock, seedLoot, rand } from './items.js';
import { ITEMS, SHOPS, QUESTS, questProgress, KEY_ITEMS, objective, shopGreeting, NEXT_DEST } from './story.js';
import { UI, V, W, H, s, ox, oy, dpr, u, fs, F, panel, text, wrap, bar, button, click, icon, drawImg, portrait, memberPortrait, confirmHit, textW, drawMenuFrame, menuBox, TABS, canTravel } from './ui.js';
import { drawHuman, memberC } from './render.js';
import { canvas } from './util.js';
import { sfx, isMuted, setMuted } from './audio.js';

const back = () => hit.back || hit.menu || hit.dodge;
const MEMBER_TABS = [0, 1, 3];   // 隊伍, 裝備, 武學 show one member at a time
const ITEM_ICON = { med: 'P_Red01', qiPill: 'P_Blue01', bigPill: 'P_Medicine01', antidote: 'I_Antidote', revive: 'P_Yellow01', bun: 'I_C_Bread', lotus: 'I_Leaf' };
export const classesOwned = () => S.roster.map((id) => MEMBERS[id].cls);
const equippedBy = (it) => S.roster.find((id) => SLOTS.some((sl) => S.party[id].eq[sl] === it));
export function canEquip(m, it) {
  if (!it || it.q === 'gem') return '不能裝備';
  const b = BASES[it.b];
  if (b.kind === 'weapon' && b.cls !== MEMBERS[m.id].cls) return MEMBERS[m.id].name + '不用' + WCLASS[b.cls].name;
  if ((it.req || 1) > m.lv) return '需求等級 ' + it.req;
  return null;
}
function slotsFor(it) { const k = itemKind(it); return k === 'ring' ? ['ring1', 'ring2'] : [k]; }
export function equip(m, it, slot) {
  const why = canEquip(m, it); if (why) { toast(why); sfx.deny(); return false; }
  slot = slot || slotsFor(it)[0];
  if (slotKind(slot) !== itemKind(it)) return false;
  const i = S.bag.indexOf(it); if (i >= 0) S.bag.splice(i, 1);
  const old = m.eq[slot]; if (old) S.bag.push(old);
  m.eq[slot] = it;
  const st = memberStats(m); m.hp = Math.min(m.hp, st.maxHp); m.qi = Math.min(m.qi, st.maxQi);
  sfx.select(); return true;
}
export function unequip(m, slot) { const it = m.eq[slot]; if (!it) return; S.bag.push(it); delete m.eq[slot]; const st = memberStats(m); m.hp = Math.min(m.hp, st.maxHp); m.qi = Math.min(m.qi, st.maxQi); sfx.menu(); }
// the best piece for a slot (the autopilot and 「一鍵裝備」)
export function score(m, it, slot) { const st = statsWith(m, slot, it); return st.atk * 2.2 + st.def * 1.6 + st.maxHp * 0.3 + st.maxQi * 0.3 + st.spd * 6 + st.crit * 2 + st.eva * 2 + (st.ice + st.fire + st.psn + st.thu) * 1.2 + st.skill * 12 + st.mf * 0.1 + st.ls * 3 + st.regen * 1.5; }
export function autoEquip(m) {
  let changed = 0;
  for (const slot of SLOTS) {
    const cands = S.bag.filter((it) => it.q !== 'gem' && slotsFor(it).includes(slot) && !canEquip(m, it));
    let best = m.eq[slot], bs = score(m, m.eq[slot], slot);
    for (const it of cands) { const sc = score(m, it, slot); if (sc > bs + 0.5) { best = it; bs = sc; } }
    if (best && best !== m.eq[slot]) { equip(m, best, slot); changed++; }
  }
  return changed;
}

// ---- the tooltip: name, base, the numbers, sockets, the set and its bonuses, the flavour, the comparison
export function itemLines(it, m) {
  const L = [], add = (t, c = '#f0e6d0', o = {}) => L.push({ t, c, ...o });
  if (it.q === 'gem') {
    const G2 = GEMS[it.gem]; add(itemName(it), QUALITY.gem.col, { big: true }); add('玉石・鑲入有孔的裝備', '#a89878');
    for (const [k, n] of [['w', '兵器・暗器'], ['a', '衣甲・頭冠・靴帶'], ['j', '戒佩・頸飾']]) { const [st, vals] = G2[k]; add(n + '：' + statLine(st, vals[it.grade]), '#8ac8ff'); }
    if (it.grade < 3) add('三顆同品可在鐵匠鋪合成上一品', '#a89878');
    add('價值 ' + itemValue(it) + ' 兩', '#c8a868'); return L;
  }
  const b = BASES[it.b], U = it.u ? UNI[it.u] : null;
  add(itemName(it), itemCol(it), { big: true });
  if (it.q === 'r' || U) add(b.name, '#d8ccb4');
  add(QUALITY[it.q].name + '・' + SLOT_NAME[b.kind] + (b.cls ? '（' + WCLASS[b.cls].name + '）' : ''), QUALITY[it.q].col);
  const up = 1 + 0.1 * (it.up || 0);
  if (b.atk) add('攻擊 ' + Math.round(b.atk * up) + (it.up ? '（精煉 +' + it.up + '）' : ''), '#ffffff');
  if (b.def) add('防禦 ' + Math.round(b.def * up) + (it.up ? '（精煉 +' + it.up + '）' : ''), '#ffffff');
  const lvOk = !m || (it.req || 1) <= m.lv, clsOk = !m || b.kind !== 'weapon' || b.cls === MEMBERS[m.id].cls;
  add('需求等級 ' + (it.req || 1) + (b.cls ? '　' + WCLASS[b.cls].name + '：' + (S.roster.filter((id) => MEMBERS[id].cls === b.cls).map((id) => MEMBERS[id].name).join('、') || Object.values(MEMBERS).filter((M) => M.cls === b.cls).map((M) => M.name).join('、')) : ''), lvOk && clsOk ? '#a8a8b8' : '#ff6a5a');
  for (const a of it.affs) add(statLine(AFFIX[a.id].stat, a.v), '#7a9aff');
  if (U) for (const [k, v] of Object.entries(U.s || {})) if (v) add(v < 0 ? statLine(k, v).replace('+-', '-') : statLine(k, v), U.q === 's' ? '#3ad83a' : '#d8b060');
  if (it.socks) { add('鑲孔 ' + it.gems.length + '/' + it.socks, '#a8a8a8'); for (const g of it.gems) { const [st, v] = gemStat(g, b.kind); add('◆ ' + itemName(g) + '：' + statLine(st, v), GEMS[g.gem].col); } for (let i = it.gems.length; i < it.socks; i++) add('◇ 空孔', '#6a6a6a'); }
  if (U && U.set) {
    const Sx = SET[U.set], worn = m ? setCounts(m)[U.set] || 0 : 0;
    add('【' + Sx.sect + '・' + Sx.name + '】' + worn + '/' + Sx.pieces.length, '#3ad83a');
    for (const P of Sx.pieces) { const has = m && SLOTS.some((sl) => m.eq[sl] && m.eq[sl].u === P.id); add('　' + P.name, has ? '#3ad83a' : '#5a6a5a'); }
    for (const [k, bo] of Object.entries(Sx.bonus)) { const need = k === 'full' ? Sx.pieces.length : Number(k); const on = worn >= need; add((k === 'full' ? '全套' : '(' + k + ')') + ' ' + Object.entries(bo).map(([a, v]) => statLine(a, v)).join('，'), on ? '#3ad83a' : '#5a6a5a'); }
  }
  if (U && U.f) add('「' + U.f + '」', '#c8a050', { kai: true });
  add('價值 ' + itemValue(it) + ' 兩', '#c8a868');
  return L;
}
export function compareLines(m, it) {
  if (!m || !it || it.q === 'gem') return [];
  const slots = slotsFor(it), slot = slots.length > 1 && m.eq.ring1 && !m.eq.ring2 ? 'ring2' : slots[0];
  if (equippedBy(it) === m.id) return [{ t: '（' + MEMBERS[m.id].name + '正裝備著）', c: '#a8a8b8' }];
  const a = memberStats(m), b = statsWith(m, slot, it), out = [{ t: '與' + MEMBERS[m.id].name + (m.eq[slot] ? '的「' + itemName(m.eq[slot]) + '」' : '（空）') + '相比：', c: '#e8d8b0' }];
  for (const [k, n] of [['atk', '攻擊'], ['def', '防禦'], ['maxHp', '氣血'], ['maxQi', '內力'], ['spd', '身法'], ['crit', '會心'], ['eva', '閃避'], ['ice', '寒勁'], ['fire', '炎勁'], ['psn', '毒勁'], ['thu', '雷勁'], ['mf', '尋寶'], ['skill', '武學']]) {
    const d = Math.round((b[k] - a[k]) * 10) / 10; if (!d) continue;
    out.push({ t: (d > 0 ? '▲ ' : '▼ ') + n + ' ' + (d > 0 ? '+' : '') + d, c: d > 0 ? '#6aff6a' : '#ff6a6a' });
  }
  if (out.length === 1) out.push({ t: '　數值相同', c: '#a8a8b8' });
  return out;
}
export function drawTooltip(it, x, y, w, m, maxH) {
  if (!it) return 0;
  const lines = itemLines(it, m).concat(compareLines(m, it));
  let size = fs(5.6, 11.5), lh, wrapped, h;
  for (let tries = 0; tries < 6; tries++) {
    lh = size * 1.32; wrapped = []; for (const l of lines) { for (const t of wrap(l.t, w - size * 3.6, l.big ? size * 1.15 : size, true)) wrapped.push({ ...l, t }); }
    h = wrapped.length * lh + size * 1.6;
    if (!maxH || h <= maxH || size <= 8.5 * dpr) break;
    size *= 0.9;
  }
  if (maxH && h > maxH) h = maxH;
  y = Math.max(4 * dpr, Math.min(y, H - h - 4 * dpr));
  V.fillStyle = 'rgba(6,4,10,0.96)'; V.fillRect(x, y, w, h); V.strokeStyle = itemCol(it); V.lineWidth = dpr; V.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  icon(itemIcon(it), x + w - size * 3.2, y + size * 0.6, size * 2.6);
  V.save(); V.beginPath(); V.rect(x, y, w, h); V.clip();
  wrapped.forEach((l, i) => text(l.t, x + size * 0.7, y + size * 1.1 + i * lh, l.big ? size * 1.15 : size, l.c, { kai: true, bold: !!l.big }));
  V.restore();
  return h;
}

// ---- the pause menu
UI.updMenu = () => {
  const m = UI.menu;
  if (m.sub) { if (back()) { m.sub = null; sfx.menu(); } return; }
  // Esc / the menu button shuts the whole menu; B (Backspace, the pad's B) goes back one level: out of a slot's list
  // first, and only from the top shuts the menu
  if (hit.menu) { UI.menu = null; sfx.menu(); return; }
  if (hit.back || hit.dodge) { if (m.inList) { m.inList = false; m.listWas = false; sfx.menu(); return; } UI.menu = null; sfx.menu(); return; }
  // the member shown on 隊伍 / 裝備 / 武學: Q / R (PageUp / PageDown), the pad's LB steps to the next
  if (!m.inList && MEMBER_TABS.includes(m.tab) && S.roster.length > 1) {
    const n = S.roster.length, d = hit.prevM ? -1 : hit.nextM || hit.med ? 1 : 0;
    if (d) { m.member = ((m.member || 0) + d + n) % n; if (m.tab !== 0) m.sel = 0; sfx.menu(); }
  }
  if (hit.left && !m.inList) { m.tab = (m.tab + TABS.length - 1) % TABS.length; m.sel = 0; sfx.menu(); }
  if (hit.right && !m.inList) { m.tab = (m.tab + 1) % TABS.length; m.sel = 0; sfx.menu(); }
  const rows = m.rows || [];
  if (rows.length) {
    if (hit.up) { m.sel = (m.sel + rows.length - 1) % rows.length; sfx.menu(); }
    if (hit.down) { m.sel = (m.sel + 1) % rows.length; sfx.menu(); }
    if (confirmHit() && rows[m.sel] && rows[m.sel].fn) rows[m.sel].fn();
  }
};
UI.drawMenu = () => {
  const m = UI.menu, R = drawMenuFrame();
  m.rows = [];
  [drawParty, drawEquip, drawBag, drawSkills, drawQuests, drawMap, drawSystem][m.tab](m, R);
  const many = MEMBER_TABS.includes(m.tab) && S.roster.length > 1 && !m.inList;
  const hint = touch.on ? '' : lastDevice === 'pad' ? '←→ 分頁　↑↓ 選擇　A 確定　B 上一層' + (many ? '　LB 換人' : '')
    : '←→ 分頁　↑↓ 選擇　Enter 確定　Backspace 上一層　Esc 關閉' + (many ? '　Q／R 換人' : '');
  text(hint, R.x0 + R.pw / 2, R.y0 + R.ph - R.size * 0.55, R.size * 0.72, '#8a7a60', { align: 'center', kai: true });
};
// a column of fighters to pick from
function memberTabs(m, x, y, w, size) {
  const ids = S.roster, bh = Math.min(size * 2.2, 40 * dpr);
  ids.forEach((id, i) => { const on = (m.member || 0) === i; button(MEMBERS[id].name + (S.active.includes(id) ? '' : '・候'), x + i * (w / ids.length), y, w / ids.length - 3 * dpr, bh, on, () => { m.member = i; m.sel = 0; sfx.menu(); }, { size: Math.min(size * 0.95, (w / ids.length) * 0.22) }); });
  return S.party[ids[clamp(m.member || 0, 0, ids.length - 1)]];
}
function drawParty(m, R) {
  const size = R.size, M = memberTabs(m, R.x0 + size, R.y0, R.pw - size * 2, size), st = memberStats(M), Mm = MEMBERS[M.id];
  // ↑↓ choose the member, Enter puts them in the line-up
  m.rows = S.roster.map((id) => ({ fn: () => { if (S.active.includes(id)) return; if (S.active.length < 3) S.active.push(id); else S.active[2] = id; sfx.select(); } }));
  if (m.sel !== (m.member || 0)) { if (m.lastSel === m.sel) m.sel = m.member || 0; else m.member = clamp(m.sel, 0, S.roster.length - 1); }
  m.lastSel = m.sel;
  const top = R.y0 + size * 2.8;
  const big = canvas(60, 60); drawHuman(big.getContext('2d'), memberC(M.id), 'idle', Math.floor(G.time * 6) % 4, 30, 56, 1, { hero: true, t: G.time, scale: M.id === 'yishuo' ? 0.86 : 1 });
  const sc = Math.max(1.5, Math.min(u(1.4), (R.ph - size * 6) / 60)); drawImg(big, R.x0 + size, top, sc);
  const tx = R.x0 + size * 2 + 60 * sc, lh = size * 1.32;
  const L = [[Mm.title + '　' + Mm.name, '#f6e6c8', true], ['等級 ' + M.lv + '　經驗 ' + M.exp + '/' + expNext(M.lv), '#e8d8b0'], ['氣血 ' + M.hp + '/' + st.maxHp + '　內力 ' + M.qi + '/' + st.maxQi, '#e8d8b0'],
    ['攻擊 ' + st.atk + '　防禦 ' + st.def + '　身法 ' + st.spd, '#e8d8b0'], ['會心 ' + st.crit + '%　會心傷害 +' + st.cdmg + '%　閃避 ' + st.eva + '%', '#e8d8b0'],
    ['寒勁 ' + st.ice + '　炎勁 ' + st.fire + '　毒勁 ' + st.psn + '　雷勁 ' + st.thu, '#8ac8ff'], ['抗寒 ' + st.rIce + '%　抗炎 ' + st.rFire + '%　抗毒 ' + st.rPsn + '%　抗雷 ' + st.rThu + '%', '#8ac8ff'],
    ['吸血 ' + st.ls + '%　回春 ' + st.regen + '　異抗 ' + st.sres + '%　尋寶 ' + st.mf + '%', '#c8b898'], ['兵器：' + WCLASS[Mm.cls].name + '　全武學 +' + st.skill + ' 重', '#c8b898']];
  for (const [sid, n] of Object.entries(setCounts(M))) L.push(['套裝【' + SET[sid].name + '】' + n + '/' + SET[sid].pieces.length, '#3ad83a']);
  L.forEach(([t, c, b], i) => text(t, tx, top + size * 0.6 + i * lh, b ? size * 1.15 : size * 0.92, c, { kai: true, bold: !!b }));
  const ns = nextSkill(M); if (ns) text('下一式：Lv ' + ns.lv + '「' + ns.name + '」', tx, top + size * 0.6 + L.length * lh, size * 0.9, '#ffb080', { kai: true });
  const bw = size * 7;
  button(S.active.includes(M.id) ? '出戰中' : '換上出戰', R.x0 + R.pw - bw - size, R.y0 + R.ph - size * 3.4, bw, size * 2, S.active.includes(M.id), () => { if (S.active.includes(M.id)) return; if (S.active.length < 3) S.active.push(M.id); else S.active[2] = M.id; sfx.select(); }, { size: size * 0.9 });
  if (S.active.indexOf(M.id) > 0) button('設為領隊', R.x0 + R.pw - bw * 2 - size * 1.5, R.y0 + R.ph - size * 3.4, bw, size * 2, false, () => { const i = S.active.indexOf(M.id); S.active.splice(i, 1); S.active.unshift(M.id); sfx.select(); }, { size: size * 0.9 });
}
function drawEquip(m, R) {
  const size = R.size, M = memberTabs(m, R.x0 + size, R.y0, R.pw - size * 2, size), P = portrait();
  const top = R.y0 + size * 2.6, colW = P ? R.pw * 0.5 : R.pw * 0.36, rh = Math.min(size * 1.9, (R.ph - size * 4.5) / SLOTS.length);
  // the ten slots
  SLOTS.forEach((sl, i) => {
    const y = top + i * rh, on = !m.inList && m.sel === i, it = M.eq[sl];
    if (on) { V.fillStyle = 'rgba(150,20,30,0.55)'; V.fillRect(R.x0 + 6 * dpr, y, colW - 6 * dpr, rh - 1 * dpr); }
    text(SLOT_NAME[sl], R.x0 + size * 0.8, y + rh / 2, size * 0.85, '#a89878', { kai: true });
    if (it) { icon(itemIcon(it), R.x0 + size * 4.3, y + 1 * dpr, rh - 2 * dpr); text(itemName(it), R.x0 + size * 4.5 + rh, y + rh / 2, Math.min(size * 0.92, rh * 0.62), itemCol(it), { kai: true, bold: true }); }
    else text('—', R.x0 + size * 5, y + rh / 2, size * 0.9, '#5a5a5a');
    click(R.x0, y, colW, rh, () => { if (m.sel === i && !m.inList) { m.inList = true; m.listWas = false; m.lsel = 0; m.listSel = 0; } else { m.sel = i; m.inList = false; } sfx.menu(); });
  });
  const slot = SLOTS[clamp(m.sel, 0, SLOTS.length - 1)];
  const cands = S.bag.filter((it) => it.q !== 'gem' && slotsFor(it).includes(slot));
  m.rows = m.inList ? cands.map((it) => ({ fn: () => { equip(M, it, slot); m.inList = false; } })).concat([{ fn: () => { unequip(M, slot); m.inList = false; } }]) : SLOTS.map((sl, i) => ({ fn: () => { m.inList = true; m.listWas = false; m.lsel = 0; m.listSel = 0; m.sel = i; } }));
  if (m.inList) { m.lsel = m.sel; }
  // the list of what could go there (beside the slots; in portrait, under them)
  const lx = R.x0 + colW + 6 * dpr, lw = R.pw - colW - 12 * dpr;
  const listX = P ? R.x0 + size : lx, listY = P ? top + SLOTS.length * rh + size * 1.6 : top + size * 1.3, listW = P ? R.pw - size * 2 : lw * 0.48;
  const tipX = P ? lx : lx + listW + 6 * dpr, tipW = P ? lw : lw - listW - 8 * dpr;
  text(SLOT_NAME[slot] + '：行囊裡的', listX, listY - size * 0.9, size * 0.85, '#e8c890', { kai: true, bold: true });
  const lh2 = Math.min(size * 1.7, Math.max(rh, 26 * dpr)), maxN = Math.max(1, Math.floor((R.y0 + R.ph - size * 3.6 - listY) / lh2));
  const ls = clamp(m.listSel || 0, 0, Math.max(0, cands.length));
  const selIt = m.inList ? cands[ls] : null;
  const start = clamp(ls - maxN + 1, 0, Math.max(0, cands.length + 1 - maxN));
  [...cands, null].slice(start, start + maxN).forEach((it, k) => {
    const i = start + k, y = listY + k * lh2, on = m.inList && ls === i;
    if (on) { V.fillStyle = 'rgba(150,20,30,0.55)'; V.fillRect(listX, y, listW, lh2 - 1); }
    if (it) { icon(itemIcon(it), listX + 2 * dpr, y, lh2 - 2 * dpr); const why = canEquip(M, it); text(itemName(it), listX + lh2 + 3 * dpr, y + lh2 / 2, Math.min(size * 0.85, lh2 * 0.6), why ? '#7a6a6a' : itemCol(it), { kai: true, bold: true }); }
    else text(M.eq[slot] ? '（卸下）' : '', listX + size, y + lh2 / 2, size * 0.85, '#c8b898', { kai: true });
    click(listX, y, listW, lh2, () => { if (m.inList && ls === i) { if (it) equip(M, it, slot); else unequip(M, slot); m.inList = false; } else { m.inList = true; m.listSel = i; } sfx.menu(); });
  });
  // the press that opened the list must not also pick from it: the list answers keys only from the frame after it opened
  const listReady = m.inList && m.listWas; m.listWas = m.inList;
  if (m.inList) { if (listReady) { if (hit.up) m.listSel = Math.max(0, ls - 1); if (hit.down) m.listSel = Math.min(cands.length, ls + 1); if (confirmHit()) { const it = cands[ls]; if (it) equip(M, it, slot); else unequip(M, slot); m.inList = false; } } m.rows = []; if (back()) m.inList = false; }
  const show = selIt || M.eq[slot];
  if (show) drawTooltip(show, tipX, top, tipW, M, P ? listY - top - size * 2.2 : R.ph - size * 4);
  button('一鍵裝備', R.x0 + size, R.y0 + R.ph - size * 3.2, size * 7, size * 1.9, false, () => { const n = autoEquip(M); toast(n ? '換上了 ' + n + ' 件更好的' : '已是最好的了'); }, { size: size * 0.85 });
}
function bagRows() { return [...Object.keys(ITEMS).filter((k) => S.items[k] > 0).map((k) => ({ cons: k })), ...S.bag.map((it) => ({ it }))]; }
function drawBag(m, R) {
  const size = R.size, rows = bagRows(), P = portrait(), lw = P ? R.pw - size * 2 : R.pw * 0.5, rh = Math.min(size * 1.75, 30 * dpr), top = R.y0 + size * 0.6;
  const maxN = Math.floor((R.ph - size * (P ? 14 : 4.2)) / rh), sel = clamp(m.sel, 0, Math.max(0, rows.length - 1)), start = clamp(sel - maxN + 1, 0, Math.max(0, rows.length - maxN));
  text('行囊 ' + S.bag.length + ' 件　銀 ' + S.gold + ' 兩', R.x0 + size, top, size * 0.85, '#e8c890', { kai: true });
  rows.slice(start, start + maxN).forEach((r, k) => {
    const i = start + k, y = top + size * 0.9 + k * rh, on = i === sel;
    if (on) { V.fillStyle = 'rgba(150,20,30,0.55)'; V.fillRect(R.x0 + 6 * dpr, y, lw, rh - 1); }
    if (r.cons) { icon(ITEM_ICON[r.cons], R.x0 + size, y, rh - 2 * dpr); text(ITEMS[r.cons].name + '　×' + S.items[r.cons], R.x0 + size + rh + 4 * dpr, y + rh / 2, size * 0.88, '#f0e6d0', { kai: true }); }
    else { icon(itemIcon(r.it), R.x0 + size, y, rh - 2 * dpr); text(itemName(r.it), R.x0 + size + rh + 4 * dpr, y + rh / 2, Math.min(size * 0.88, rh * 0.62), itemCol(r.it), { kai: true, bold: true }); }
    click(R.x0, y, lw, rh, () => { if (m.sel === i) useRow(r); else { m.sel = i; sfx.menu(); } });
  });
  m.rows = rows.map((r) => ({ fn: () => useRow(r) }));
  const r = rows[sel];
  const tx = P ? R.x0 + size : R.x0 + lw + size, ty = P ? R.y0 + R.ph - size * 13 : top, tw = P ? R.pw - size * 2 : R.pw - lw - size * 2;
  if (r && r.it) drawTooltip(r.it, tx, ty, tw, S.party[S.active[0]], P ? size * 10 : R.ph - size * 4);
  if (r && r.cons) { panel(tx, ty, tw, size * 4, 0.9); text(ITEMS[r.cons].name, tx + size, ty + size * 1.2, size * 1.05, '#ffe8c0', { kai: true, bold: true }); text(ITEMS[r.cons].desc, tx + size, ty + size * 2.6, size * 0.88, '#c8b898', { kai: true }); }
}
function useRow(r) {
  if (r.cons) { const I = ITEMS[r.cons]; const ids = S.roster.filter((id) => (I.ko ? S.party[id].hp <= 0 : S.party[id].hp > 0)); const id = ids.sort((a, b) => S.party[a].hp / memberStats(S.party[a]).maxHp - S.party[b].hp / memberStats(S.party[b]).maxHp)[0]; if (!id) { sfx.deny(); return; }
    S.items[r.cons]--; for (const t of I.all ? S.roster.filter((k) => S.party[k].hp > 0) : [id]) { const mm = S.party[t], st = memberStats(mm); if (I.revive) mm.hp = Math.max(1, Math.round(st.maxHp * I.revive)); if (I.hp) mm.hp = Math.min(st.maxHp, mm.hp + Math.round(st.maxHp * I.hp)); if (I.qi) mm.qi = Math.min(st.maxQi, mm.qi + Math.round(st.maxQi * I.qi)); } sfx.heal(); toast('用了' + I.name); return; }
  // gear: put it on whoever can wear it
  const it = r.it; if (it.q === 'gem') { toast('玉石要到鐵匠鋪鑲嵌'); return; }
  const who = S.active.concat(S.roster).find((id) => !canEquip(S.party[id], it)); if (!who) { toast(canEquip(S.party[S.active[0]], it)); sfx.deny(); return; }
  equip(S.party[who], it); toast(MEMBERS[who].name + '換上了' + itemName(it));
}
function drawSkills(m, R) {
  const size = R.size, M = memberTabs(m, R.x0 + size, R.y0, R.pw - size * 2, size), st = memberStats(M);
  const all = Object.values(SKILLS).filter((sk) => sk.who === M.id), lh = Math.min(size * 1.9, (R.ph - size * 6) / (all.length + 2));
  let y = R.y0 + size * 3;
  all.forEach((sk) => { const has = sk.lv <= M.lv, tier = skillTier(M, sk.id) + st.skill, uses = (M.uses[sk.id] || 0), next = MASTERY.find((n) => n > uses);
    icon(sk.elem === 'ice' ? 'S_Ice01' : sk.elem === 'fire' ? 'S_Fire01' : sk.elem === 'thu' ? 'S_Thunder01' : sk.heal || sk.revive ? 'S_Holy01' : sk.buff ? 'S_Buff01' : sk.anim === 'ball' ? 'S_Wind01' : 'S_Sword01', R.x0 + size, y - lh * 0.4, lh * 0.85, has ? 1 : 0.3);
    text(sk.name + (has ? '　' + TIER_NAME[Math.min(7, tier)] : '　（Lv ' + sk.lv + ' 習得）'), R.x0 + size + lh, y, size * 0.95, has ? '#f6ecd8' : '#6a6460', { kai: true, bold: true });
    text((has ? sk.cost + ' 內力　' + (next ? '熟練 ' + uses + '/' + next : '已臻化境') : '') + '　' + sk.desc, R.x0 + size * 13, y, size * 0.78, has ? '#c8b898' : '#5a5450', { kai: true });
    y += lh; });
  const combos = Object.values(COMBOS).filter((c) => c.a === M.id || c.b === M.id);
  if (combos.length) { text('合擊：' + combos.map((c) => c.name + '（' + MEMBERS[c.a === M.id ? c.b : c.a].name + (S.party[c.a === M.id ? c.b : c.a] ? '' : '・未同行') + '）').join('　'), R.x0 + size, y + size * 0.4, size * 0.85, '#ffe080', { kai: true }); }
}
function drawQuests(m, R) {
  const size = R.size; let y = R.y0 + size * 1;
  text('主線：' + objective(), R.x0 + size, y, size, '#ffe0a0', { kai: true, bold: true }); y += size * 1.7;
  for (const [id, st] of Object.entries(S.quests)) { const Q = QUESTS[id], pr = questProgress(id); text((st === 'done' ? '✓ ' : '・') + Q.title + '（' + Q.where + '）' + (st === 'active' && pr ? '　' + pr[0] + '/' + pr[1] : ''), R.x0 + size, y, size * 0.9, st === 'done' ? '#8a9a7a' : '#f0e6d0', { kai: true }); if (st !== 'done') { text(Q.desc, R.x0 + size * 2, y + size * 1.1, size * 0.76, '#a89878', { kai: true }); y += size * 1.1; } y += size * 1.35; }
  y += size * 0.5; text('要物', R.x0 + size, y, size * 0.95, '#e8c890', { kai: true, bold: true }); y += size * 1.3;
  for (const k of Object.keys(S.keyItems)) if (KEY_ITEMS[k]) { text('◇ ' + KEY_ITEMS[k][0] + '：' + KEY_ITEMS[k][1], R.x0 + size, y, size * 0.8, '#d8ccb4', { kai: true }); y += size * 1.2; }
}
function drawMap(m, R) {
  const size = R.size, x = R.x0 + R.pw * 0.36, y = R.y0 + size * 0.5, w = R.pw * 0.6, h = R.ph - size * 3;
  V.fillStyle = '#d8c8a0'; V.fillRect(x, y, w, h);
  V.strokeStyle = 'rgba(120,30,20,0.6)'; V.setLineDash([3 * dpr, 3 * dpr]); V.beginPath();
  ['longmen', 'tingyu', 'hanjiang', 't_baolong', 'shoupo', 'qianfo', 'mengfu', 't_falls'].forEach((t, i) => { const [a, b] = MAP_POS[t]; if (i === 0) V.moveTo(x + a * w, y + b * h); else V.lineTo(x + a * w, y + b * h); }); V.stroke(); V.setLineDash([]);
  { const nd = NEXT_DEST(), [a, b] = MAP_POS[nd], k = 0.5 + 0.5 * Math.sin(G.time * 4), X = x + a * w, Y = y + b * h; V.strokeStyle = '#c01818'; V.lineWidth = 2 * dpr; V.beginPath(); V.arc(X, Y, Math.max(8 * dpr, w * 0.04) * (1 + k * 0.4), 0, Math.PI * 2); V.stroke(); text('下一站：' + MAPS[nd].name, X, Y - size * 1.4, size * 0.8, '#a01010', { align: 'center', kai: true, bold: true, shadow: false }); }
  for (const t of Object.keys(MAP_POS)) { const [a, b] = MAP_POS[t], vis = S.visited[t], here = t === G.mapId; V.fillStyle = vis ? (here ? '#c01818' : '#5a1a10') : 'rgba(80,60,40,0.4)'; V.beginPath(); V.arc(x + a * w, y + b * h, Math.max(4 * dpr, w * 0.02), 0, Math.PI * 2); V.fill(); if (vis) text(MAPS[t].name, x + a * w, y + b * h + size * 1.1, size * 0.8, '#2a1408', { align: 'center', kai: true, bold: true, shadow: false }); }
  const towns = TOWNS.filter((t) => S.visited[t]), rh = size * 2;
  text(canTravel() ? '江湖圖：點選前往' : '只能在城鎮中使用江湖圖', R.x0 + size, R.y0 + size, size * 0.85, '#e8c890', { kai: true });
  towns.forEach((t, i) => { const yy = R.y0 + size * 2 + i * rh, on = m.sel === i; button(MAPS[t].name, R.x0 + size, yy, R.pw * 0.3, rh - 3 * dpr, on, () => { m.sel = i; travelTo(t); }, { size: size * 0.9, dis: !canTravel() }); });
  m.rows = towns.map((t) => ({ fn: () => travelTo(t) }));
}
function travelTo(t) { if (!canTravel() || t === G.mapId) { sfx.deny(); return; } UI.menu = null; G.events.push({ type: 'travel', to: t, entry: 'rest', fast: true }); }
function drawSystem(m, R) {
  const size = R.size, rows = [['聲音：' + (isMuted() ? '關' : '開'), () => setMuted(!isMuted())], ['人物：' + (PXM.fine ? '細緻（3/4）' : '經典'), () => UI.setPx(!PXM.fine)], ['存檔', () => { persist(); toast('已存檔'); }], ['回到標題', () => { UI.menu = null; G.events.push({ type: 'toTitle' }); }]];
  rows.forEach(([l, fn], i) => button(l, R.x0 + R.pw / 2 - size * 6, R.y0 + size * 1.5 + i * size * 2.6, size * 12, size * 2.1, m.sel === i, fn, { size }));
  m.rows = rows.map(([, fn]) => ({ fn }));
  text('進入新地點與住店時會自動存檔（' + 'localStorage：longmen-turns-v1）', R.x0 + R.pw / 2, R.y0 + size * 12.4, size * 0.75, '#8a7a60', { align: 'center', kai: true });
}

// ---- town panels (UI.shop): shop, smith, gamble, stash, party
UI.onShop = (kind, done) => openPanel(kind, done);
export function openPanel(kind, done) {
  const town = G.mapId;
  if (kind === 'shop') {
    const key = town + ':' + Math.floor(S.party[S.roster[0]].lv / 4);
    if (!S.shopSeed[key]) S.shopSeed[key] = 1 + Math.floor(rand() * 1e6);
    seedLoot(S.shopSeed[key]); const stock = shopStock(MAPS[town].lv + 1, classesOwned()); seedLoot(Date.now() % 1e9);
    S.stock = S.stock || {}; if (!S.stock[key]) S.stock[key] = stock;
    UI.shop = { kind, tab: 0, sel: 0, done, stock: S.stock[key], msg: '客官看看，都是好東西。' };
    const gr = shopGreeting(); if (gr.length) G.events.push({ type: 'script', steps: gr });
  } else UI.shop = { kind, sel: 0, tab: 0, done, msg: { smith: '要打什麼？先選一件。', gamble: '原石一塊，開出什麼各憑天命。', stash: '倉庫裡的東西，走到哪家客棧都拿得到。', party: '選出戰的三人。' }[kind] };
  sfx.door();
}
function closePanel() { const d = UI.shop && UI.shop.done; UI.shop = null; sfx.door(); persist(); if (d) d(); }
UI.updShop = () => { const sh = UI.shop; if (back()) { if (sh.pick != null && sh.kind === 'smith') { sh.pick = null; return; } closePanel(); return; } const rows = sh.rows || []; if (rows.length) { if (hit.up) sh.sel = (sh.sel + rows.length - 1) % rows.length; if (hit.down) sh.sel = (sh.sel + 1) % rows.length; if (confirmHit() && rows[sh.sel]) rows[sh.sel](); } if (hit.left || hit.right) { sh.tab = (sh.tab || 0) ^ 1; sh.sel = 0; } };
UI.drawShop = () => {
  const sh = UI.shop, { x0, y0, pw, ph } = menuBox(), size = fs(6.2, 13);
  V.fillStyle = 'rgba(0,0,0,0.55)'; V.fillRect(0, 0, W, H);
  panel(x0, y0, pw, ph, 0.95);
  const title = { shop: '店鋪', smith: '鐵匠鋪', gamble: '賭石', stash: '倉庫', party: '同行' }[sh.kind];
  text(title, x0 + size, y0 + size * 1.3, size * 1.3, '#f6e6c8', { kai: true, bold: true });
  text('銀 ' + S.gold + ' 兩', x0 + pw - size * 4, y0 + size * 1.3, size, '#ffe080', { align: 'right', kai: true });
  button('離開', x0 + pw - size * 3.4, y0 + 4 * dpr, size * 3.2, size * 2.2, false, closePanel, { size: size * 0.85 });
  const R = { x0, y0: y0 + size * 2.7, pw, ph: ph - size * 2.7, size };
  sh.rows = [];
  ({ shop: drawShopP, smith: drawSmith, gamble: drawGamble, stash: drawStash, party: drawPartyP })[sh.kind](sh, R);
  text(sh.msg || '', x0 + pw / 2, y0 + ph - size * 0.9, size * 0.85, '#e8d8b0', { align: 'center', kai: true });
};
function listBox(sh, R, items, x, w, label, onPick, top, opts = {}) {
  const size = R.size, rh = Math.min(size * 1.8, 30 * dpr), maxN = Math.floor((R.ph - (top - R.y0) - size * 2.4) / rh), sel = opts.active ? clamp(sh.sel, 0, Math.max(0, items.length - 1)) : -1;
  const start = clamp(sel - maxN + 1, 0, Math.max(0, items.length - maxN));
  items.slice(start, start + maxN).forEach((r, k) => {
    const i = start + k, y = top + k * rh, on = i === sel;
    if (on) { V.fillStyle = 'rgba(150,20,30,0.55)'; V.fillRect(x, y, w, rh - 1); }
    icon(r.icon, x + 2 * dpr, y + 1, rh - 2 * dpr);
    text(r.name, x + rh + 4 * dpr, y + rh / 2, Math.min(size * 0.88, rh * 0.6), r.col || '#f0e6d0', { kai: true, bold: !!r.bold });
    if (r.right) text(r.right, x + w - 4 * dpr, y + rh / 2, size * 0.82, r.rcol || '#ffe080', { align: 'right' });
    click(x, y, w, rh, () => { if (opts.onSelect) opts.onSelect(i); if (sh.sel === i && opts.active) onPick(r, i); else { sh.sel = i; sfx.menu(); } });
  });
  if (opts.active) sh.rows = items.map((r, i) => () => onPick(r, i));
  if (label) text(label, x, top - size * 0.8, size * 0.85, '#e8c890', { kai: true, bold: true });
  return sel >= 0 ? items[sel] : null;
}
const gearRow = (it, price, buy) => ({ it, icon: itemIcon(it), name: itemName(it), col: itemCol(it), right: price != null ? price + ' 兩' : '', rcol: buy && S.gold < price ? '#a06050' : '#ffe080' });
function drawShopP(sh, R) {
  const size = R.size, tabs = ['買', '賣'];
  tabs.forEach((t, i) => button(t, R.x0 + size + i * size * 4.5, R.y0, size * 4, size * 1.9, sh.tab === i, () => { sh.tab = i; sh.sel = 0; }, { size: size * 0.9 }));
  const lw = R.pw * 0.5, top = R.y0 + size * 3.2;
  let cur;
  if (sh.tab === 0) {
    const cons = (SHOPS[G.mapId] || SHOPS.longmen).items.map((id) => ({ cons: id, icon: ITEM_ICON[id], name: ITEMS[id].name + '（有 ' + (S.items[id] || 0) + '）', right: ITEMS[id].price + ' 兩', price: ITEMS[id].price }));
    const gear = sh.stock.map((it) => ({ ...gearRow(it, Math.round(itemValue(it) * 1.6), true), price: Math.round(itemValue(it) * 1.6) }));
    cur = listBox(sh, R, [...cons, ...gear], R.x0 + size, lw - size, null, (r) => {
      if (S.gold < r.price) { sfx.deny(); sh.msg = '銀子不夠啊，客官。'; return; }
      S.gold -= r.price; sfx.coin();
      if (r.cons) { S.items[r.cons] = (S.items[r.cons] || 0) + 1; sh.msg = '買了一份' + ITEMS[r.cons].name + '。'; }
      else { S.bag.push(r.it); sh.stock.splice(sh.stock.indexOf(r.it), 1); sh.msg = '好眼光！「' + itemName(r.it) + '」是你的了。'; }
    }, top, { active: true });
  } else {
    const rows = S.bag.map((it) => gearRow(it, Math.round(itemValue(it) * 0.35)));
    cur = listBox(sh, R, rows, R.x0 + size, lw - size, null, (r) => { S.gold += Math.round(itemValue(r.it) * 0.35); S.bag.splice(S.bag.indexOf(r.it), 1); sfx.coin(); sh.msg = '賣了「' + itemName(r.it) + '」。'; }, top, { active: true });
  }
  if (cur && cur.it) drawTooltip(cur.it, R.x0 + lw + size * 0.5, top, R.pw - lw - size * 1.5, S.party[S.active[0]], R.ph - size * 4);
  else if (cur && cur.cons) { panel(R.x0 + lw + size * 0.5, top, R.pw - lw - size * 1.5, size * 4, 0.9); text(ITEMS[cur.cons].desc, R.x0 + lw + size, top + size * 1.8, size * 0.9, '#c8b898', { kai: true }); }
}
// every piece the party has, worn or not
function allGear() { const out = []; for (const id of S.roster) for (const sl of SLOTS) if (S.party[id].eq[sl]) out.push({ it: S.party[id].eq[sl], who: id }); for (const it of S.bag) if (it.q !== 'gem') out.push({ it, who: null }); return out; }
function drawSmith(sh, R) {
  const size = R.size, lw = R.pw * 0.42, top = R.y0 + size * 1.4, gear = allGear();
  const rows = gear.map((g) => ({ ...gearRow(g.it), right: g.who ? MEMBERS[g.who].name : '' }));
  const cur = listBox(sh, R, rows, R.x0 + size, lw - size, '選一件', () => {}, top + size * 0.6, { active: true });
  const it = cur && cur.it; if (!it) return;
  const tx = R.x0 + lw + size * 0.3, tw = R.pw - lw - size * 1.3;
  const th = drawTooltip(it, tx, top, tw, S.party[(gear.find((g) => g.it === it) || {}).who || S.active[0]], R.ph * 0.55);
  // the services
  const gems = S.bag.filter((g) => g.q === 'gem');
  const ops = [
    ['精煉 +' + ((it.up || 0) + 1), canUpgrade(it) ? upgradeCost(it) : null, () => { it.up = (it.up || 0) + 1; return '火候到了！「' + itemName(it) + '」'; }],
    ['開孔', canSocket(it) ? socketCost(it) : null, () => { it.socks++; return '開了一個孔，現在 ' + it.socks + ' 孔。'; }],
    ['重鑄', canReforge(it) ? reforgeCost(it) : null, () => { reforge(it); return '重新鍛打，詞綴換了一副。'; }],
    ['鑲嵌', it.gems.length < it.socks && gems.length ? 40 : null, () => { const g = gems.sort((a, b) => b.grade - a.grade)[0]; S.bag.splice(S.bag.indexOf(g), 1); it.gems.push(g); return '鑲上了' + itemName(g) + '。'; }],
    ['取玉', it.gems.length ? unsocketCost(it) : null, () => { S.bag.push(...it.gems); it.gems = []; return '玉石都取下來了。'; }],
  ];
  const bw = (tw - size) / 3, bh = size * 2.2, by0 = top + th + size * 0.6;
  ops.forEach(([label, cost, fn], i) => {
    const x = tx + (i % 3) * (bw + size * 0.5), y = by0 + Math.floor(i / 3) * (bh + size * 0.5), ok = cost != null;
    button(label + (ok ? ' ' + cost + '兩' : ''), x, y, bw, bh, false, () => { if (!ok) { sfx.deny(); sh.msg = '這件做不了。'; return; } if (S.gold < cost) { sfx.deny(); sh.msg = '銀子不夠。'; return; } S.gold -= cost; sh.msg = fn(); sfx.clang(); G.stats.smith = (G.stats.smith || 0) + 1; }, { size: Math.min(size * 0.8, bw * 0.14), dis: !ok });
  });
  // 合玉: three of a kind make the next grade
  const combo = Object.keys(GEMS).flatMap((g) => [0, 1, 2].filter((gr) => canCombine(S.bag, g, gr)).map((gr) => [g, gr]))[0];
  if (combo) button('合玉：三顆' + itemName({ q: 'gem', gem: combo[0], grade: combo[1] }) + ' → 一顆上品（' + (60 * (combo[1] + 1) ** 2) + '兩）', tx, by0 + (bh + size * 0.5) * 2, tw, bh, false, () => { const c = 60 * (combo[1] + 1) ** 2; if (S.gold < c) { sfx.deny(); return; } S.gold -= c; let n = 0; S.bag = S.bag.filter((g) => !(g.q === 'gem' && g.gem === combo[0] && g.grade === combo[1] && n++ < 3)); S.bag.push(makeGem(combo[0], combo[1] + 1)); sh.msg = '三玉合一！'; sfx.level(); }, { size: size * 0.8 });
}
const GAMBLE_KINDS = [['兵器', 'weapon'], ['衣甲', 'body'], ['頭冠', 'head'], ['腰帶', 'belt'], ['靴履', 'boots'], ['護手', 'gloves'], ['暗器', 'offhand'], ['戒佩', 'ring'], ['頸飾', 'amulet']];
export function doGamble(kind) {
  const lvl = Math.max(...S.roster.map((id) => S.party[id].lv)), cost = gambleCost(kind, lvl);
  if (S.gold < cost) return null;
  S.gold -= cost;
  const it = gamble(kind, lvl, classesOwned());
  S.bag.push(it); S.flags.stones = (S.flags.stones || 0) + 1; G.stats.gamble = (G.stats.gamble || 0) + 1;
  return it;
}
function drawGamble(sh, R) {
  const size = R.size, lvl = Math.max(...S.roster.map((id) => S.party[id].lv)), lw = R.pw * 0.44, top = R.y0 + size * 1.2;
  const bw = (lw - size * 2) / 3, bh = size * 2.6;
  GAMBLE_KINDS.forEach(([label, kind], i) => {
    const x = R.x0 + size + (i % 3) * (bw + size * 0.4), y = top + Math.floor(i / 3) * (bh + size * 0.5), cost = gambleCost(kind, lvl);
    button(label + '　', x, y, bw, bh, sh.sel === i, () => { sh.sel = i; const it = doGamble(kind); if (!it) { sfx.deny(); sh.msg = '銀子不夠。'; return; } sh.last = it; sh.crack = 0; sfx.clang(); sh.msg = it.q === 'u' ? '天哪！傳說之物！' : it.q === 's' ? '套裝！好運氣！' : it.q === 'r' ? '稀有！石頭裡有寶！' : '開出了一件精良。'; }, { size: size * 0.9 });
    text(cost + '兩', x + bw / 2, y + bh * 0.8, size * 0.7, '#ffe080', { align: 'center' });
  });
  sh.rows = GAMBLE_KINDS.map(([, kind], i) => () => { sh.sel = i; const it = doGamble(kind); if (it) { sh.last = it; sh.crack = 0; } });
  text('賭石：開出精良 74%・稀有 18%・套裝 4%・傳說 3%（等級 ' + lvl + ' 起）', R.x0 + size, top + (bh + size * 0.5) * 3 + size, size * 0.78, '#a89878', { kai: true });
  // the stone cracking open, then what was inside
  const tx = R.x0 + lw + size * 0.3, tw = R.pw - lw - size * 1.3;
  if (sh.last) {
    sh.crack = Math.min(1, (sh.crack || 0) + 0.04);
    if (sh.crack < 1) { const cx = tx + tw / 2, cy = top + size * 5, r = size * 3; V.fillStyle = '#7a7a72'; V.beginPath(); V.arc(cx, cy, r, 0, Math.PI * 2); V.fill(); V.strokeStyle = itemCol(sh.last); V.lineWidth = 2 * dpr; V.beginPath(); for (let i = 0; i < 6; i++) { V.moveTo(cx, cy); V.lineTo(cx + Math.cos(i) * r * sh.crack * 1.4, cy + Math.sin(i * 1.7) * r * sh.crack * 1.4); } V.stroke(); }
    else drawTooltip(sh.last, tx, top, tw, S.party[S.active[0]], R.ph - size * 4);
  }
}
function drawStash(sh, R) {
  const size = R.size, half = (R.pw - size * 3) / 2, top = R.y0 + size * 1.8;
  const bag = S.bag.map((it) => gearRow(it)), st = S.stash.map((it) => gearRow(it));
  if (sh.tab === 0) { listBox(sh, R, bag, R.x0 + size, half, '行囊（點兩下存入）→', (r) => { if (S.stash.length >= 100) { sh.msg = '倉庫滿了。'; return; } S.bag.splice(S.bag.indexOf(r.it), 1); S.stash.push(r.it); sfx.select(); }, top, { active: true }); listBox(sh, R, st, R.x0 + size * 2 + half, half, '倉庫 ' + S.stash.length + '/100', () => {}, top, { onSelect: (i) => { sh.tab = 1; sh.sel = i; } }); }
  else { listBox(sh, R, bag, R.x0 + size, half, '行囊', () => {}, top, { onSelect: (i) => { sh.tab = 0; sh.sel = i; } }); listBox(sh, R, st, R.x0 + size * 2 + half, half, '← 倉庫（點兩下取出）', (r) => { S.stash.splice(S.stash.indexOf(r.it), 1); S.bag.push(r.it); sfx.select(); }, top, { active: true }); }
}
function drawPartyP(sh, R) {
  const size = R.size, bw = (R.pw - size * 2) / Math.max(1, S.roster.length), top = R.y0 + size;
  S.roster.forEach((id, i) => {
    const x = R.x0 + size + i * bw, on = S.active.includes(id), m = S.party[id];
    V.fillStyle = on ? 'rgba(150,20,30,0.5)' : 'rgba(20,16,24,0.6)'; V.fillRect(x + 2 * dpr, top, bw - 4 * dpr, R.ph - size * 4);
    const pz = Math.min(bw * 0.7, size * 6);
    V.save(); V.beginPath(); V.rect(x + bw / 2 - pz / 2, top + size * 0.6, pz, pz); V.clip(); drawImg(memberPortrait(id), x + bw / 2 - pz / 2 + pz / 2 - 20 * pz / 30, top + size * 0.6 - pz * 0.12, pz / 30); V.restore();
    text(MEMBERS[id].name, x + bw / 2, top + pz + size * 1.4, size, '#f6ecd8', { align: 'center', kai: true, bold: true });
    text('Lv ' + m.lv + (on ? '・出戰' + (S.active.indexOf(id) + 1) : '・候補'), x + bw / 2, top + pz + size * 2.7, size * 0.8, on ? '#ffe080' : '#a89878', { align: 'center', kai: true });
    click(x, top, bw, R.ph - size * 4, () => { if (on) { if (S.active.length > 1) S.active.splice(S.active.indexOf(id), 1); } else if (S.active.length < 3) S.active.push(id); else S.active[2] = id; sfx.select(); });
  });
  sh.rows = [];
  sh.msg = '點選出戰（最多三人，第一位為領隊）';
}
export { GAMBLE_KINDS, healAll };
