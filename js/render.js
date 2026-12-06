// Drawing the world into the 384x216 pixel buffer: the recoloured backdrops, the scenery, the people, the fights and the
// weather. Words (signs, plaques, names, numbers) are collected in G.wtexts and drawn at screen resolution by ui.js.
import { VW, VH, GROUND, clamp, lerp, rnd, canvas, R, px, crescent, shade, mix, pline } from './util.js';
import { IMG, ART, recolour, cached, buildHouse, prop, bigTree, cem, groundTile, npcSheet, NPC_SHEETS, NPC_LOOKS, tint, paintRoof } from './art.js';
import * as PR from './props.js';
import { drawBall as drawBallC } from './cast.js';
import { A, BEAST } from './anim.js';
import { THEMES } from './world.js';
import { POSES, drawBlade, drawAcc, drawFigure, IDLE_EYE, HEADO, buildChar, HEROES, OPT } from './cast.js';
import { NPC_CHARS } from './chars.js';
import { G, S, groundAt, setPrep, leadId, trailAt, FOLLOW_GAP } from './game.js';
import { paintTower, drawTowerBack, drawTowerLive, caveDark, FH } from './tower.js';
import { MEMBERS } from './party.js';
import { itemBlade } from './items.js';

// ---- characters built on the hero sheet (cached by spec)
const built = new Map();
export function charOf(spec, key) {
  const k = (key || spec.id || spec.name) + (OPT.smallEyes ? ':se' : '');
  if (!built.has(k)) { const C = buildChar(spec, { hero: IMG.hero, shoulder: IMG.shoulder }, ART.heroClean); if (spec.shrink) shrinkChar(C, spec.shrink); built.set(k, C); }
  return built.get(k);
}
// a shorter figure on the same sheet (奕碩, the younger brother): whole rows taken out of the torso (below the chin) and
// the shins of every frame, never scaled. Idle frames close up towards the top (drawn k rows lower); the action rows close
// up towards the feet (everything over the cut is drawn k rows lower). shrink: [torso rows, shin rows]
function cutFrame(c, x, y, w, h, bands, bottom) {
  const g = c.getContext('2d'), keep = [];
  for (let r = 0; r < h; r++) if (!bands.some(([a, b]) => r >= a && r < b)) keep.push(r);
  const tmp = canvas(w, h); tmp.getContext('2d').drawImage(c, x, y, w, h, 0, 0, w, h);
  g.clearRect(x, y, w, h);
  const off = bottom ? h - keep.length : 0;
  keep.forEach((r, i) => g.drawImage(tmp, 0, r, w, 1, x, y + off + i, w, 1));
}
function shrinkChar(C, [kT, kL]) {
  C.shrinkK = kT + kL; C.shrinkIdle = [[17, 17 + kT], [33, 33 + kL]];
  for (const cv of [C.shoulder, C.body]) for (let f = 0; f < 4; f++) cutFrame(cv, f * 30, 0, 30, 43, C.shrinkIdle, false);
  if (C.sheet) { const sh = C.sheet = (() => { const c = canvas(C.sheet.width, C.sheet.height); c.getContext('2d').drawImage(C.sheet, 0, 0); return c; })();
    for (const k in A) { const a = A[k]; for (let f = 0; f < a.n; f++) { const ey = a.eye[f][1], ay = a.ay[f], t0 = Math.min(ey + 8, a.h - kT - kL - 2), l0 = Math.max(t0 + kT, Math.min(ay - 8, a.h - kL));
      cutFrame(sh, f * a.w, a.y, a.w, a.h, [[t0, t0 + kT], [l0, l0 + kL]], true); } } }
}
const shrinkFist = (C, fy) => C.shrinkIdle ? fy - C.shrinkIdle.reduce((n, [a, b]) => n + Math.max(0, Math.min(b, fy) - a), 0) : fy;
const HERO_BY = Object.fromEntries(HEROES.map((h) => [h.id, h]));
// a party member's look with the weapon he holds now
export function memberC(id) { const C = charOf(HERO_BY[id], 'hero:' + id), m = S.party && S.party[id], bl = m && itemBlade(m.eq.weapon); return bl ? { ...C, blade: bl } : C; }
export const heroC = () => memberC(leadId());

// ---- per-map preparation: building metrics for doors and signs
setPrep((M) => {
  const T = THEMES[M.theme];
  for (const p of M.props || []) {
    if (p.t !== 'house') continue;
    const b = buildHouse(p.kind, T.walls, T[p.roof || 'roof'], p.x, T.warm || null);
    p.doorX = b.door; p.bw = b.w;
  }
});

// ---- backdrop pieces
function themeLayer(L, key) { return cached('layer:' + key + L.img + L.stops.join(), () => recolour(IMG[L.img], L.stops, L.gain || 1.25)); }
function tileX(g, img, x0, y) { const w = img.width; let x = ((x0 % w) + w) % w - w; for (; x < VW; x += w) g.drawImage(img, Math.round(x), Math.round(y)); }
function skyImg(T) { return cached('sky:' + T.sky.img + T.sky.stops.join(), () => recolour(IMG[T.sky.img], T.sky.stops, T.sky.gain || 1.25)); }
function roofline(L) {
  return cached('roofline' + L.col, () => {
    const c = canvas(400, 90), g = c.getContext('2d');
    let x = 0, i = 0;
    while (x < 400) {
      const w = 40 + (i * 37) % 30, h = 26 + (i * 23) % 22;
      R(g, x + 4, 90 - h, w - 8, h, L.col);
      paintRoof(g, x, w, 90 - h + 2, 12, { tiles: [L.col, shade(L.col, 0.08), shade(L.col, 0.16)], ridge: L.col }, i);
      for (let k = 0; k < 2; k++) if ((i + k) % 3) R(g, x + 10 + k * 14, 90 - h + 8, 3, 4, L.lit);
      x += w + 2; i++;
    }
    return c;
  });
}
function palaceLayer() {
  return cached('palace', () => {
    const c = canvas(640, 120), g = c.getContext('2d');
    const roof = { tiles: ['#120e20', '#181430', '#201a3c'], ridge: '#0e0a1a' };
    const wall = tint(PR.cityWall(640, '#1a1630', '#221c3c', 34).cv, '#141024', 0.3);
    g.drawImage(wall, 0, 120 - wall.height);
    for (const gx of [60, 380]) { const t = tint(PR.gateTower(roof, '#1a1630', '#2a1a30', 140).cv, '#140e26', 0.45); g.drawImage(t, gx, 120 - t.height + 20); }
    const pg = tint(PR.pagoda('#120e22', 7, 3).cv, '#120e22', 0.2); g.drawImage(pg, 280, 120 - pg.height - 20);
    // lit windows of the far halls
    for (let i = 0; i < 18; i++) { const x = (i * 97) % 640, y = 88 + (i * 13) % 20; R(g, x, y, 2, 2, '#ffb860'); }
    return c;
  });
}
function drawSea(g, T, cam, t) {
  const S2 = T.sea, y0 = S2.y, [d, m, l, h] = S2.cols;
  const gr = g.createLinearGradient(0, y0, 0, GROUND); gr.addColorStop(0, l); gr.addColorStop(0.15, m); gr.addColorStop(1, d);
  g.fillStyle = gr; g.fillRect(0, y0, VW, GROUND - y0 + 4);
  for (let i = 0; i < 46; i++) {
    const yy = y0 + 2 + Math.pow(rnd(i), 1.6) * (GROUND - y0 - 2), sp = 0.3 + (yy - y0) / 40;
    const xx = ((rnd(i + 9) * 600 - cam * sp * 0.4 + t * (6 + i % 5)) % 420 + 420) % 420 - 20, w = 4 + rnd(i + 3) * 12 * (yy - y0) / 30;
    g.globalAlpha = 0.5; R(g, xx, yy, w, 1, i % 3 ? l : h); g.globalAlpha = 1;
  }
  if (S2.sun) { // the sun's road on the water
    const [sx] = S2.sun;
    for (let yy = y0 + 1; yy < GROUND; yy += 2) { const w = 3 + (yy - y0) * 0.5, j = Math.sin(yy * 1.7 + t * 3) * 2; g.globalAlpha = 0.55 - (yy - y0) / 140; R(g, sx - cam * 0.03 - w / 2 + j, yy, w, 1, h); }
    g.globalAlpha = 1;
  }
  R(g, 0, y0, VW, 1, h);
}
function drawBackdrop(g, T, cam, t) {
  const sk = skyImg(T);
  g.fillStyle = T.sky.stops[0]; g.fillRect(0, 0, VW, VH);
  tileX(g, sk, -cam * 0.02, T.sky.y);
  // under the sky image (it ends): continue with its bottom colour
  if (T.sky.y + sk.height < VH) { const c = sk.getContext('2d').getImageData(4, sk.height - 1, 1, 1).data; g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.fillRect(0, T.sky.y + sk.height, VW, VH); }
  if (T.light === 'night' || T.weather === 'festival') { // the moon's halo (the moon sky has one)
    g.globalCompositeOperation = 'lighter';
    const mx = 192 - cam * 0.02 % 384, my = 40;
    const rg = g.createRadialGradient(mx, my, 4, mx, my, 80); rg.addColorStop(0, 'rgba(120,130,200,0.18)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.fillRect(mx - 80, my - 80, 160, 160); g.globalCompositeOperation = 'source-over';
  }
  if (T.weather === 'festival') drawSkyLanterns(g, cam, t);
  for (const L of T.layers || []) {
    if (L.pagodas) { for (let i = 0; i < 3; i++) { const pg = PR.pagoda(L.col, 5 + (i % 2) * 2, i); const x = ((i * 520 + 120 - cam * L.par) % 1560 + 1560) % 1560 - 140; g.drawImage(pg.cv, Math.round(x), L.y - pg.cv.height + 20); } continue; }
    if (L.roofline) { tileX(g, roofline(L), -cam * L.par, L.y); R(g, 0, L.y + 90, VW, VH, L.col); continue; }
    if (L.palace) { tileX(g, palaceLayer(), -cam * L.par, L.y); continue; }
    const im = themeLayer(L, T.sky.img);
    tileX(g, im, -cam * L.par, L.y);
    if (L.fill !== false && L === T.layers[T.layers.length - 1] && L.y + im.height < GROUND) { /* the last layer runs to the ground */ }
  }
  if (T.sea) drawSea(g, T, cam, t);
}
function drawSkyLanterns(g, cam, t) {
  for (let i = 0; i < 16; i++) {
    const sp = 6 + rnd(i) * 6, x = ((rnd(i + 3) * 500 - cam * 0.05 + Math.sin(t * 0.3 + i) * 8) % 420 + 420) % 420 - 20, y = 150 - ((t * sp + rnd(i + 7) * 200) % 190);
    g.globalAlpha = 0.85; R(g, x, y, 2, 3, '#ffb050'); px(g, x, y, '#ffe0a0'); g.globalAlpha = 0.2; R(g, x - 2, y - 2, 6, 7, '#ff9030');
  }
  g.globalAlpha = 1;
}

// ---- the ground strip, following the ground line (canals left open)
function drawGround(g, M, T, cam) {
  const [style, cols] = T.ground, tile = groundTile(style, cols, 3);
  const alts = (M.groundAlt || []).map(([a, b, st, c]) => [a, b, groundTile(st, c, 5)]);
  for (let sx = 0; sx < VW; sx += 1) {
    const wx = sx + Math.floor(cam);
    if (M.canals && M.canals.some(([cx, cw]) => wx >= cx && wx < cx + cw)) continue;
    const gy = groundAt(wx);
    let tl = tile; for (const [a, b, t2] of alts) if (wx >= a && wx < b) tl = t2;
    const tx = ((wx % 64) + 64) % 64;
    g.drawImage(tl, tx, 0, 1, 40, sx, gy, 1, 40);
    if (gy + 40 < VH) R(g, sx, gy + 40, 1, VH - gy - 40, cols[0]);
  }
}
function drawCanals(g, M, cam, t) {
  for (const [cx, cw] of M.canals || []) {
    const x0 = cx - cam; if (x0 > VW || x0 + cw < 0) continue;
    R(g, x0, GROUND - 2, cw, VH, '#081020');
    for (let i = 0; i < 30; i++) { const xx = x0 + rnd(i) * cw, yy = GROUND + 6 + rnd(i + 4) * 26, w = 3 + rnd(i + 2) * 8; g.globalAlpha = 0.4 + 0.3 * Math.sin(t * 2 + i); R(g, xx + Math.sin(t + i) * 2, yy, w, 1, '#2a4a7a'); }
    g.globalAlpha = 1;
    // the stone banks
    R(g, x0 - 4, GROUND - 2, 4, VH, '#2a3446'); R(g, x0 + cw, GROUND - 2, 4, VH, '#2a3446');
    // lantern light on the water
    for (let k = 0; k < 3; k++) { g.globalAlpha = 0.35 + 0.15 * Math.sin(t * 3 + k); R(g, x0 + cw * (0.25 + k * 0.25) + Math.sin(t * 2 + k) * 2, GROUND + 10 + k * 7, 3, 1, '#e0a050'); }
    g.globalAlpha = 1;
  }
}

// ---- scenery (behind the actors)
function W(text, x, y, o = {}) { G.wtexts.push({ text, x, y, ...o }); }
function drawProps(g, M, T, cam, t) {
  const night = T.light === 'night';
  for (const p of M.props || []) {
    const sx = Math.round(p.x - cam), pw = p.w || (p.x1 ? p.x1 - p.x0 : 0) || p.bw || 0;
    if (p.x0 != null ? (p.x0 - cam > VW + 40 || p.x1 - cam < -40) : (sx > VW + 260 || sx + pw < -300)) continue;
    const gy = groundAt(p.x + (p.bw ? p.bw / 2 : 0));
    switch (p.t) {
      case 'house': {
        const b = buildHouse(p.kind, p.dark ? T.walls.map((c) => shade(c, -0.4)) : T.walls, T[p.roof || 'roof'], p.x, T.warm || null);
        const top = gy - b.h + 2;
        g.drawImage(b.cv, sx, top);
        if (p.sign) { // a signboard under the eaves
          const n = p.sign.length, bw = n * 9 + 6, cx = sx + b.front + (b.w - b.front) / 2, by = top + b.eave + 6;
          R(g, cx - bw / 2 - 1, by - 1, bw + 2, 12, '#e0b040'); R(g, cx - bw / 2, by, bw, 10, '#24140c');
          W(p.sign, cx + cam, by + 5, { size: 8, col: '#f4d890' });
        }
        if (p.use) for (const dx of [-14, 14]) PR.lantern(g, sx + b.door + dx, top + b.eave + (b.tier ? b.tier - b.eave + 4 : 22), t, '#d8282a', night ? 1 : 0.35);
        break;
      }
      case 'paifang': { const pf = PR.paifang(T.roof2.thatch ? T.roof : T.roof2, '#a0201c', 132, T.roof.snow || null); g.drawImage(pf.cv, sx - pf.ax, gy - pf.ay + 2); W(p.text, p.x - pf.ax + pf.plaque[0], gy - pf.ay + 2 + pf.plaque[1], { size: 9, col: '#f4d890' }); break; }
      case 'grave': { const m = PR.graveMound(); g.drawImage(m.cv, sx - m.ax, gy - m.ay + 1); W('無名俠士之墓', p.x, gy - 18, { size: 4.5, col: '#2a2a30', vertical: true, noShadow: true });
        for (let i = 0; i < 6; i++) { const k = ((t * 0.4 + i / 6) % 1); g.globalAlpha = 0.5 * (1 - k); px(g, sx - 10 + Math.sin(k * 6 + i) * 2, gy - 10 - k * 30, '#d8d0c8'); } g.globalAlpha = 1; R(g, sx - 11, gy - 9, 1, 6, '#8a6a4a'); px(g, sx - 11, gy - 10, '#ff6020'); break; }
      case 'tomb': { const c = cem(p.name, T.tree); g.drawImage(c, sx - c.width / 2, gy - c.height + 2); break; }
      case 'plum': { const pl = PR.plumTree(p.seed || 1, !!p.snow, p.bloom); g.drawImage(pl.cv, sx - pl.ax, gy - pl.ay); break; }
      case 'bamboo': { const bb = PR.bamboo(p.seed || 1, p.h || 120, mix(T.tree[2], '#5a9a4a', 0.5)); g.drawImage(bb.cv, sx - bb.ax, gy - bb.ay); break; }
      case 'willow': { const wl = PR.willow(p.seed || 1, T.tree[2]); g.drawImage(wl.cv, sx - wl.ax, gy - wl.ay); break; }
      case 'tree': { const tr = bigTree(T.tree); g.drawImage(tr, sx - tr.width / 2, gy - tr.height + 6); break; }
      case 'net': { const n = PR.netRack(); g.drawImage(n.cv, sx - n.ax, gy - n.ay); break; }
      case 'boat': {
        const bt = PR.boat(p.len || 70); const wy = T.sea ? (T.sea.y + 16 + ((p.x / 37) % 1) * 20) : GROUND + 8;
        g.drawImage(bt.cv, sx - bt.ax, Math.round(wy - bt.ay + Math.sin(t * 1.4 + p.x) * 1.2)); break;
      }
      case 'stall': { const st = PR.stall(p.cloth, '#e8dcc0', p.goods, Math.round(p.x)); g.drawImage(st.cv, sx - st.ax, gy - st.ay); break; }
      case 'banner': { const b = PR.banner(g, sx, gy, t, p.cloth || '#e8dcc0', '#a01a1a'); W(p.text, b.x + cam, b.y, { size: 9, col: '#a01a1a', noShadow: true, bold: true }); break; }
      case 'flag': { const f = PR.flag(g, sx, gy, t, p.col); if (p.text) W(p.text, f.x + cam, f.y, { size: 7, col: p.col === '#16161a' || p.col === '#121214' ? '#e8e0d0' : '#2a1010' }); break; }
      case 'lantern': PR.lantern(g, sx, p.y, t, '#d8282a', night ? 1 : 0.4); break;
      case 'lanterns': PR.lanternString(g, p.x0 - cam, p.x1 - cam, p.y, t, p.n, '#d8282a'); break;
      case 'torch': PR.torch(g, sx, gy - 24, t); break;
      case 'palisade': { const pl = PR.palisade(p.w, '#2a1c12'); g.drawImage(pl.cv, sx, gy - pl.ay + 2); break; }
      case 'wall': { const w = PR.cityWall(p.w, shade(T.walls[1], -0.1), T.walls[2], 70); g.drawImage(w.cv, sx, gy - w.ay - 4); break; }
      case 'gateTower': { const gt = PR.gateTower(T.roof, shade(T.walls[1], -0.05), '#7a2018', 150); g.drawImage(gt.cv, sx - gt.ax + 90, gy - gt.ay); W(p.text, p.x + 90, gy - gt.ay + 112, { size: 8, col: '#f4d890' }); break; }
      case 'temple': { const th = PR.templeHall(p.dark ? T.roof : { ...T.roof, pearl: '#e8c040' }, p.dark ? '#2a1414' : '#8a2a1e', 200); g.drawImage(th.cv, sx - th.ax, gy - th.ay + 2); W(p.text, p.x - th.ax + th.plaque[0], gy - th.ay + 2 + th.plaque[1], { size: 9, col: '#f4d890' }); break; }
      case 'tower': { const wt = PR.watchtower(T.roof, '#3a2818'); g.drawImage(wt.cv, sx - wt.ax, gy - wt.ay); break; }
      case 'bridge': break;   // drawn after the ground
      case 'stele': { R(g, sx - 9, gy - 50, 18, 50, '#5a5e5a'); R(g, sx - 9, gy - 50, 18, 2, '#8a8e8a'); R(g, sx - 11, gy - 4, 22, 4, '#3a3e3a'); R(g, sx + 7, gy - 48, 2, 44, '#3a3e3a'); const ch = p.text.slice(0, 8); for (let i = 0; i < ch.length; i++) W(ch[i], p.x - (ch.length > 4 ? (i < 4 ? -3 : 3) : 0), gy - 44 + (i % 4) * 10, { size: 6, col: '#e8e4d8', noShadow: true }); break; }
      case 'bell': { R(g, sx - 16, gy - 54, 2, 54, '#5a3a1a'); R(g, sx + 14, gy - 54, 2, 54, '#5a3a1a'); R(g, sx - 18, gy - 56, 36, 4, '#7a4a20'); const sw = Math.sin(t * 1.2) * 1; R(g, sx - 8 + sw, gy - 50, 16, 3, '#6a5a2a'); R(g, sx - 9 + sw, gy - 47, 18, 18, '#8a7a3a'); R(g, sx - 10 + sw, gy - 30, 20, 3, '#a89a4a'); R(g, sx - 7 + sw, gy - 44, 2, 12, '#a89a4a'); break; }
      case 'towerDoor': { drawTowerDoor(g, p, sx, gy, t); W(p.label, p.x, gy - 74, { size: 6, col: '#ffe0a0' }); break; }
      case 'sign': { R(g, sx, gy - 34, 2, 34, '#4a3220'); R(g, sx - 16, gy - 34, 34, 11, '#6a4a2a'); R(g, sx - 16, gy - 34, 34, 1, '#9a7448'); R(g, sx - 16, gy - 24, 34, 1, '#3a2414'); W(p.text + ' →', p.x + 1, gy - 28.5, { size: 6, col: '#f0e0c0' }); break; }
      default: {
        if (['crates', 'crate', 'barrel', 'cart', 'well', 'lamp'].includes(p.t)) {
          const im = prop(p.t, T.props, 1.3, T.warm || null);
          g.drawImage(im, sx - Math.round(im.width / 2), gy - im.height + 1);
          if (p.t === 'lamp') PR.lantern(g, sx, gy - im.height + 18, t, '#d8282a', night ? 1 : 0.4);
        }
      }
    }
  }
}

// ---- people on the hero sheet: drawn into a small canvas facing right, then mirrored, flashed or turned
const OFF = canvas(180, 130), OG = OFF.getContext('2d');
const AX = 90, AY = 112;
function drawBow(g, fx, fy, drawn) {
  for (let i = -9; i <= 9; i++) px(g, fx + 3 - (i * i) / 27, fy + i, i % 4 === 0 ? '#8a6234' : '#5a3a1a');
  pline(g, fx + 3 - 3, fy - 9, fx + (drawn ? -4 : 0), fy, '#d8d0c0'); pline(g, fx + (drawn ? -4 : 0), fy, fx, fy + 9, '#d8d0c0');
  if (drawn) for (let i = -6; i < 12; i++) px(g, fx + i, fy, i > 9 ? '#d0d8e0' : '#8a6a4a');
}
// ---- townsfolk bodies, drawn in code (C.build): height, shoulders, belly, stoop, a long robe or 短打, and a stance with
// its own idle loop. The head is the character's own head pixels (so hats, hair and faces attach as on the heroes);
// the body below it is drawn in whole pixels from the palette. Facing right; mirrored by the caller.
// build: { h: feet to chin, sw: half the shoulders, belly, stoop (head and shoulders forward), short (短打), stance, salute }
const OUT = '#140c10';
export function folkTop(spec) { return spec.civil ? civHeight(spec) + 7 + (spec.acc.some((a) => a[0] === 'strawhat' || a[0] === 'taoguan' || a[0] === 'crown') ? 3 : 0) - (spec.civil.stoop >= 2 ? 2 : 0) : spec.build ? spec.build.h + 14 : 52; }
function limb(g, x0, y0, x1, y1, w, col, edge) { // a sleeve: a thick pixel line with an outline
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n); R(g, x - w / 2 - 1, y - w / 2 - 1, w + 2, w + 2, edge); }
  for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n); R(g, x - w / 2, y - w / 2, w, w, col); }
}
function hand(g, x, y, sk) { R(g, x - 1, y - 1, 3, 3, OUT); R(g, x - 1, y - 1, 2, 2, sk[1]); px(g, x - 1, y - 1, sk[0]); }
function drawFolk(g, C, f, t, o) {
  const b = C.build, P = C.pal, robe = P.cloak, under = P.cloth, sk = P.skin, belt = P.leather[0];
  const trim = (C.acc.find((a) => a[0] === 'collar') || [0, { c: [robe[0], belt] }])[1].c;
  const walking = o.walk != null, ph = (o.walk || 0) * Math.PI * 2, swing = walking ? Math.round(Math.sin(ph) * 3) : 0;   // a walk loop (child passers-by)
  const salute = b.salute && o.near && !walking, stance = walking ? (b.walk || 'walkarm') : salute ? 'salute' : b.stance;
  // the idle loop
  const breathe = Math.round(Math.sin(t * 2.2 + (b.seed || 0)) * 0.6);
  const bounce = walking ? -Math.round(Math.abs(Math.cos(ph))) : stance === 'fidget' ? -Math.round(Math.abs(Math.sin(t * 5 + (b.seed || 0))) * 2) : 0;
  const sway = stance === 'sway' ? Math.round(Math.sin(t * 1.3) * 1.2) : 0;
  const stoop = (b.stoop || 0) + (salute ? 2 : 0);
  const H = b.h, cx = AX + sway, foot = AY + bounce, neck = foot - H + breathe + (salute ? 1 : 0);
  const sw = b.sw, belly = b.belly || 0, waist = neck + Math.round(H * (b.short ? 0.48 : 0.42));
  const top = (y) => clamp((y - neck) / Math.max(1, waist - neck)), lean = (y) => Math.round(stoop * (1 - top(y)) * (y < waist ? 1 : 0));
  // the half-widths of the robe at each row: shoulders, torso, a belly in front, the skirt flaring to the hem
  const rowsOf = [];
  for (let y = neck + 1; y <= foot - 1; y++) {
    const k = top(y);
    let back = y < neck + 3 ? sw - (neck + 3 - y) : y <= waist ? Math.round(lerp(sw, sw - 1 + Math.round(belly * 0.4), k)) : Math.round(lerp(sw - 1 + Math.round(belly * 0.4), sw + (b.short ? 0 : 1), (y - waist) / Math.max(1, foot - waist)));
    let front = back;
    if (belly && y > neck + 3) { const d = Math.abs(y - (waist - 1)), r = Math.round(H * 0.28); if (d < r) front += Math.round(belly * Math.sqrt(1 - (d / r) * (d / r))); }
    if (b.short && y > waist + 3) { rowsOf.push(null); continue; }
    rowsOf.push([y, cx + lean(y) - back, cx + lean(y) + front]);
  }
  const hx = cx + 1 + stoop, ey = neck - 4;
  // what is behind the body: the back sleeve, long hair, a basket
  drawAcc(g, C, 'back', hx - Math.max(0, sw - 5), ey, t, false);
  // legs and feet (短打: trousers with leg wraps; robes: only the shoes show)
  if (b.short) {
    const ly = waist + 3;
    for (const lx of [cx - 3 - swing, cx + 1 + swing]) { R(g, lx - 1, ly, 4, foot - ly, OUT); R(g, lx, ly, 2, foot - ly - 1, under[1]); for (let y = foot - 6; y < foot - 1; y += 2) R(g, lx, y, 2, 1, under[2]); }
  }
  R(g, cx - 4 - swing, foot - 1, 4, 1, OUT); R(g, cx + 1 + swing, foot - 1, 4, 1, OUT);
  // the robe: outline, body, shading on the back, light on the front edge
  for (const r of rowsOf) if (r) R(g, r[1] - 1, r[0], r[2] - r[1] + 3, 1, OUT);
  R(g, cx + lean(neck + 1) - sw + 1, neck, sw * 2 - 1, 1, OUT);
  for (const r of rowsOf) if (r) { const [y, x0, x1] = r; R(g, x0, y, x1 - x0 + 1, 1, robe[1]); R(g, x0, y, 2, 1, robe[2]); px(g, x1, y, robe[0]); }
  // a hump on a stooped back
  if (stoop >= 2) for (let i = 0; i < 4; i++) R(g, cx - sw - 1 + i * 0 + lean(neck + 2 + i) - (i < 2 ? 1 : 0), neck + 2 + i, 2, 1, robe[2]);
  // the under-robe showing at the hem, the hem's trim
  const last = rowsOf.filter(Boolean).pop();
  if (last && !b.short) { R(g, last[1], last[0] - 1, last[2] - last[1] + 1, 1, trim[0]); R(g, cx - 1, last[0] - 4, 3, 4, under[1]); }
  // 交領: the crossed collar, left over right; the sash
  for (let i = 0; i < 6; i++) px(g, hx - 3 + i, neck + 1 + i, trim[0]);
  for (let i = 0; i < 3; i++) px(g, hx + 2 - i, neck + 1 + i, trim[0]);
  R(g, cx + lean(waist) - sw + 1, waist, sw * 2 - 1 + belly, 2, trim[1] || belt); R(g, cx + lean(waist) - sw + 1, waist + 2, 1, 3, trim[1] || belt);
  // an apron, beads
  const ap = C.acc.find((a) => a[0] === 'apron'); if (ap) { const [M, D] = ap[1].c; R(g, cx + 1, waist + 2, sw + belly, foot - waist - 5, M); R(g, cx + 1, waist + 2, sw + belly, 1, D); }
  const bd = C.acc.find((a) => a[0] === 'beads');
  // the arms for the stance
  const child = H < 22;   // a child: thin short arms that end at the hip
  const sF = [cx + lean(neck + 2) + sw - 1, neck + 3], sB = [cx + lean(neck + 2) - sw + 2, neck + 3], sl = robe[1], arm = (x0, y0, x1, y1) => limb(g, x0, y0, x1, y1, child ? 2 : 3, sl, OUT);
  const chest = [hx + 3, neck + 7], waistF = [cx + lean(waist) + sw + belly, waist + 1];
  const B = C.blade;
  switch (stance) {
    case 'walkarm': { const hx2 = sF[0] - swing, hy2 = child ? waist - 1 : waist; arm(sF[0], sF[1], hx2, hy2); hand(g, hx2, hy2 + 1, sk); break; }
    case 'behind': arm(sF[0], sF[1], sF[0] - 1, waist - 2); arm(sF[0] - 1, waist - 2, sF[0] - 4, waist); break;
    case 'fold': arm(sB[0] + 1, sB[1], sB[0] + 2, neck + 8); arm(sB[0] + 2, neck + 8, sF[0] + 2, neck + 8); arm(sF[0], sF[1], sF[0] + 2, neck + 8); break;
    case 'clasp': arm(sF[0], sF[1], waistF[0] - 1, waist - 1); hand(g, waistF[0] - 1, waist - 1, sk); hand(g, waistF[0], waist, sk); break;
    case 'salute': arm(sF[0], sF[1], chest[0] + 1, chest[1]); hand(g, chest[0] + 2, chest[1] - 1, sk); hand(g, chest[0] + 2, chest[1] + 1, sk); break;
    case 'pray': arm(sF[0], sF[1], chest[0] + 1, chest[1] + 1); R(g, chest[0] + 1, chest[1] - 3, 2, 5, OUT); R(g, chest[0] + 1, chest[1] - 2, 1, 4, sk[1]);
      if (bd) { const [b0, b1, big] = bd[1].c; for (let i = 0; i < 7; i++) px(g, chest[0] + 2 + Math.round(Math.sin(i * 0.9) * 1), chest[1] + 2 + i, i % 2 ? b1 : b0); px(g, chest[0] + 2, chest[1] + 9, big); } break;
    case 'cane': { const hxy = [sF[0] + 4 + Math.max(0, swing), waist + 1]; arm(sF[0], sF[1], hxy[0], hxy[1]); for (let y = hxy[1] - 2; y < foot; y++) px(g, hxy[0] + 1, y, '#6a4a24'); R(g, hxy[0], hxy[1] - 3, 3, 1, '#8a6234'); hand(g, hxy[0], hxy[1], sk); break; }
    case 'hilt': { const hp = [waistF[0] + 1, waist]; arm(sF[0], sF[1], hp[0], hp[1]); if (B && !C.unarmed) { drawBlade(g, hp[0] + 1, hp[1] + 1, Math.PI - 0.4, { ...B, len: Math.min(B.len, 24), w: 2, curve: 0, tassel: null, glow: null }, 1, -1, '#2a1a12', { a: t, noHilt: true }); drawBlade(g, hp[0] + 1, hp[1] + 1, Math.PI - 0.4, { ...B, len: 0 }, 1, -1, null, { a: t }); } hand(g, hp[0], hp[1], sk); break; }
    case 'fan': { const fp = [chest[0] + 2, chest[1] - 1], a = -Math.PI / 2 + 0.5 + Math.sin(t * 3) * 0.35; arm(sF[0], sF[1], fp[0], fp[1]); if (B) drawBlade(g, fp[0], fp[1], a, B, 1, -1, null, { open: 1, a: t }); hand(g, fp[0], fp[1], sk); break; }
    case 'pipe': { const pp = [hx + 5, ey + 4]; arm(sF[0], sF[1], sF[0] + 2, neck + 7); arm(sF[0] + 2, neck + 7, pp[0], pp[1] + 1); hand(g, pp[0], pp[1] + 1, sk); break; }
    case 'abacus': { const ax = waistF[0] - 2, ay = waist - 3; arm(sF[0], sF[1], ax + 3, ay + 2); const ab = (C.acc.find((q) => q[0] === 'abacus') || [0, { c: ['#5a3a1a', '#e8d8b0'] }])[1].c;
      R(g, ax, ay, 9, 6, OUT); R(g, ax + 1, ay + 1, 7, 4, ab[0]); for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) px(g, ax + 1 + k * 2 + ((k === Math.floor(t * 3) % 4 && r === 0) ? 1 : 0), ay + 1 + r * 2, ab[1]); hand(g, ax + 8, ay + 3, sk); hand(g, ax, ay + 4, sk); break; }
    case 'wipe': { const wx2 = waistF[0] + 1 + Math.round(Math.sin(t * 4) * 2), wy2 = waist - 2; arm(sF[0], sF[1], wx2, wy2); R(g, wx2 - 1, wy2 + 1, 4, 3, '#f4f0e4'); hand(g, wx2, wy2, sk); break; }
    case 'hammer': { const ph = (t * 1.2) % 1, up = ph < 0.7 ? ph / 0.7 : 1 - (ph - 0.7) / 0.3, a = lerp(0.2, -2.2, up), hp2 = [sF[0] + 2, neck + 6]; arm(sF[0], sF[1], hp2[0], hp2[1]); if (B) drawBlade(g, hp2[0], hp2[1], a, B, 1, -1, null, { a: t }); hand(g, hp2[0], hp2[1], sk);
      if (ph > 0.97 || ph < 0.03) { px(g, hp2[0] + 12, hp2[1] + 4, '#ffe080'); px(g, hp2[0] + 13, hp2[1] + 2, '#ffffff'); } break; }
    case 'pole': { const hp3 = [sF[0] + 3, neck + 8]; pline(g, cx - 10, foot, cx + 12, neck - 14, '#6a4a24'); arm(sF[0], sF[1], hp3[0], hp3[1]); hand(g, hp3[0], hp3[1], sk); break; }
    case 'hold': { const hp4 = [waistF[0] + 1, waist - 2]; arm(sF[0], sF[1], hp4[0], hp4[1]);
      if (B && B.bow) { for (let i = -9; i <= 9; i++) px(g, hp4[0] + 3 - (i * i) / 27, hp4[1] + i, i % 4 === 0 ? '#8a6234' : '#5a3a1a'); pline(g, hp4[0], hp4[1] - 9, hp4[0], hp4[1] + 9, '#d8d0c0'); }
      else if (B) drawBlade(g, hp4[0], hp4[1], -Math.PI / 2 + 0.12, B, 1, -1, null, { a: t }); hand(g, hp4[0], hp4[1], sk); break; }
    case 'fidget': { const s2 = Math.sin(t * 5 + (b.seed || 0)), hy = child ? waist - 1 : waist + 1, hx = sF[0] + (child ? 0 : 1) + Math.round(s2 * (child ? 1 : 2));
      arm(sF[0], sF[1], hx, hy); hand(g, hx, hy + 1, sk);
      if (B && B.ball) { const up = Math.abs(Math.sin(t * 3.2 + (b.seed || 0))); drawBallC(g, cx + 6, foot - 3 - Math.round(up * 7), { ...B, r: child ? 2 : 3 }, 1, null, { spin: t * 2 }); }   // keepy-uppy at his feet
      else if (B && !C.unarmed) drawBlade(g, hx, hy + 1, 0.9, child ? { ...B, len: Math.min(B.len || 12, 14) } : B, 1, -1, null, { a: t }); break; }
    case 'sway': default: arm(sF[0], sF[1], sF[0] + 1, waist + 1); hand(g, sF[0] + 1, waist + 2, sk); break;
  }
  // the head: his own head pixels, tilted a little for 冉七, and what he wears on it
  const tilt = stance === 'still' ? Math.round(Math.sin(t * 0.7) * 1) : 0;
  R(g, hx - 2, neck - 1, 4, 2, sk[2]);   // the neck
  g.drawImage(C.head, 0, 0, 30, 14, hx - 16 + tilt, ey - 9 + (stance === 'still' ? Math.abs(tilt) : 0), 30, 14);
  drawAcc(g, C, 'head', hx + tilt, ey + (stance === 'still' ? Math.abs(tilt) : 0), t, false);
  if (o.eyeFlash) eyeFlash(g, hx, ey, o.eyeFlash);
}
// ---- 路人 on the party's own figure: the shoulder frames of the ansimuz hero sheet (CC0) in the person's colours, the
// armoured torso repainted as a gown and, for 短打, the cape taken off; then a skirt, sash, sleeve, hand, prop and head
// drawn on in code. C.civil (chars.js civ) holds the ramps. Facing right, mirrored by the caller.
const CAPE = new Set([0xed053e, 0x810936, 0x800735]), TORSO_LIT = new Set([0x573b60, 0x966495]), METAL = new Set([0xffcc61, 0xbc6c17, 0x983e1d, 0x8d470f]);
// proportions (V.geo): t / l rows added to (or taken from) the torso and the shins, w columns to the body's breadth. The
// sheet is resampled by whole rows and columns only (rows and columns repeated or dropped, never scaled), so outlines
// and shading stay one pixel; the head keeps its size.
const SEG_Y = [[16, 28, 't'], [30, 41, 'l']], SEG_X = [11, 22];
function geoOf(V) { const g = V.geo || {}; return { t: g.t || 0, l: g.l || 0, w: g.w || 0 }; }
function segMap(a, b, n, i) { return n <= 1 ? a : a + Math.round(i * (b - 1 - a) / (n - 1)); }
function mapY(G, y) { // old row -> new row
  let off = 0;
  for (const [a, b, k] of SEG_Y) { const n = b - a + G[k]; if (y < a) return y + off; if (y < b) return a + off + Math.round((y - a) * (n - 1) / (b - 1 - a)); off += n - (b - a); }
  return y + off;
}
function mapX(G, x) { const [a, b] = SEG_X, n = b - a + G.w; return x < a ? x : x < b ? a + Math.round((x - a) * (n - 1) / (b - 1 - a)) : x + G.w; }
function stretch(src, G) { // 4 frames 30x43 -> 4 frames (30+w) x (43+t+l)
  const FW = 30 + G.w, FH = 43 + G.t + G.l, rowsOf = [], colsOf = [];
  for (let y = 0, k = 0; y < 43;) { const sg = SEG_Y.find(([a]) => a === y); if (sg) { const [a, b, kk] = sg, n = b - a + G[kk]; for (let i = 0; i < n; i++) rowsOf.push(segMap(a, b, n, i)); y = b; } else rowsOf.push(y++); }
  for (let x = 0; x < 30;) { if (x === SEG_X[0]) { const [a, b] = SEG_X, n = b - a + G.w; for (let i = 0; i < n; i++) colsOf.push(segMap(a, b, n, i)); x = b; } else colsOf.push(x++); }
  const mid = canvas(FW * 4, 43), mg = mid.getContext('2d'), out = canvas(FW * 4, FH), og = out.getContext('2d');
  for (let f = 0; f < 4; f++) colsOf.forEach((sx, j) => mg.drawImage(src, f * 30 + sx, 0, 1, 43, f * FW + j, 0, 1, 43));
  rowsOf.forEach((sy, i) => og.drawImage(mid, 0, sy, FW * 4, 1, 0, i, FW * 4, 1));
  return out;
}
let SHD0 = null;
function civBody(C) {
  if (C._civ) return C._civ;
  const V = C.civil, Gm = geoOf(V), FW = 30 + Gm.w, FH = 43 + Gm.t + Gm.l, X = (x) => mapX(Gm, x), Y = (y) => mapY(Gm, y);
  if (!SHD0) { const t = canvas(120, 43); t.getContext('2d').drawImage(IMG.shoulder, 0, 0); SHD0 = t; }
  const c = stretch(C.body, Gm), x = c.getContext('2d'), W = c.width, H = c.height, SH = stretch(SHD0, Gm).getContext('2d').getImageData(0, 0, W, H).data;
  const head = Gm.w ? stretch(C.head, { t: Gm.t, l: Gm.l, w: 0 }) : C.head;   // the head keeps its width (shifted at draw time)
  const d = x.getImageData(0, 0, W, H), p = d.data;
  const oc = (X0, Y0) => { if (X0 < 0 || Y0 < 0 || X0 >= W || Y0 >= H) return -1; const i = (Y0 * W + X0) * 4; return SH[i + 3] ? (SH[i] << 16) | (SH[i + 1] << 8) | SH[i + 2] : -1; };
  const hx = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const set = (i, col) => { const [r, g, b] = hx(col); p[i] = r; p[i + 1] = g; p[i + 2] = b; p[i + 3] = 255; };
  const G4 = V.gown, L3 = V.legs, removed = new Uint8Array(W * H), hip = Y(30), top = Y(12);
  if (V.short) for (let Y0 = hip; Y0 < H; Y0++) for (let X0 = 0; X0 < W; X0++) if (CAPE.has(oc(X0, Y0))) { removed[Y0 * W + X0] = 1; p[(Y0 * W + X0) * 4 + 3] = 0; }
  // no cape at all (common folk): everything in the cape's colours goes except the knot at the throat; the back arm and
  // the jacket's back are drawn in code (drawCivil)
  if (V.nocape) { const sx0 = X(11), sx1 = X(19), sy0 = Y(11), sy1 = Y(18);
    for (let Y0 = 0; Y0 < H; Y0++) for (let X0 = 0; X0 < W; X0++) { const lx = X0 % FW; if ((CAPE.has(oc(X0, Y0)) && !(lx >= sx0 && lx <= sx1 && Y0 >= sy0 && Y0 <= sy1)) || (p[(Y0 * W + X0) * 4 + 3] && (lx < 9 || (lx <= 10 && Y0 < Y(13))))) { removed[Y0 * W + X0] = 1; p[(Y0 * W + X0) * 4 + 3] = 0; } } }
  const gone = (X0, Y0) => { if (X0 < 0 || Y0 < 0 || X0 >= W || Y0 >= H) return true; const i = Y0 * W + X0; return removed[i] || !p[i * 4 + 3]; };
  if (!V.armour) for (let Y0 = top; Y0 < H; Y0++) for (let X0 = 0; X0 < W; X0++) {
    const lx = X0 % FW, i = (Y0 * W + X0) * 4, o = oc(X0, Y0); if (!p[i + 3] || o < 0) continue;
    if (lx < 9 && !(V.short && Y0 >= hip) && !V.nocape) continue;
    const leg = Y0 >= hip, edge = gone(X0 - 1, Y0) || gone(X0 + 1, Y0) || gone(X0, Y0 - 1) || gone(X0, Y0 + 1) || (CAPE.has(oc(X0 - 1, Y0)) && !V.short);
    if (removed[Y0 * W + X0 - 1] || removed[Y0 * W + X0 + 1] || (Y0 > 0 && removed[(Y0 - 1) * W + X0])) { set(i, V.out); continue; }
    if (o === 0x130a1b && !edge) {
      if (leg) set(i, V.short ? L3[1] : G4[2]);
      else { let k = 0; while (k < 4 && !gone(X0 - k - 1, Y0) && !CAPE.has(oc(X0 - k - 1, Y0))) k++; set(i, k <= 1 ? G4[3] : k >= 9 ? G4[1] : G4[2]); }
    } else if (TORSO_LIT.has(o)) set(i, leg ? (V.short ? L3[0] : G4[1]) : G4[0]);
    else if (METAL.has(o) && leg) set(i, V.short ? V.wraps : G4[2]);
    else if (METAL.has(o) && lx >= 14 && Y0 >= Y(19)) set(i, o === 0xffcc61 ? G4[0] : G4[2]);
    else if (METAL.has(o) && V.nocape) set(i, o === 0xffcc61 ? G4[0] : o === 0xbc6c17 ? G4[1] : o === 0x983e1d ? G4[2] : G4[3]);   // the shoulder in the jacket's cloth
  }
  x.putImageData(d, 0, 0);
  return (C._civ = { body: c, head, FW, FH });
}
// the height of a civil figure from feet to the top of the head (for name tags)
export function civHeight(spec) { const G0 = geoOf(spec.civil); return 43 + G0.t + G0.l; }
function drawCivil(g, C, f, t, o) {
  const V = C.civil, Gm = geoOf(V), { body, head, FW, FH } = civBody(C), X0 = (x) => mapX(Gm, x), Y0 = (y) => mapY(Gm, y);
  const walking = o.walk != null, ph = (o.walk || 0) * Math.PI * 2, sw = walking ? Math.round(Math.sin(ph) * 3) : 0;
  const bob = walking ? -Math.round(Math.abs(Math.cos(ph))) : 0, bx = AX - 12, by = AY - FH + bob, sk = C.pal.skin, OUTc = V.out, G4 = V.gown;
  const X = (x) => bx + X0(x), Y = (y) => by + Y0(y), [ex, ey] = IDLE_EYE[f], hdx = Math.round(Gm.w / 2);
  const hip = Y0(30), waist = V.ruqun ? 19 : 26;
  // the body frame; walking, the legs are drawn in code below the hip
  const cut = walking ? hip : FH;
  const bare = (hx, hy, x0, y0) => { // a sleeve rolled to the elbow, the forearm bare
    const mx = (x0 + hx) / 2 + 1, my = Math.max(y0 + 3, (y0 + hy) / 2 + 1); limb(g, x0, y0, mx, my, 3, V.coat, OUTc); limb(g, mx, my, hx, hy - 1, 2, sk[1], OUTc); px(g, mx, my, V.trim); px(g, mx + 1, my, V.trim); };
  if (V.nocape) { // the back arm, behind the body
    const s0 = [X(8), Y(13)], h = [X(10) + Math.round(sw * 0.9), Y(25)], mx = (s0[0] + h[0]) / 2 - 1, my = (s0[1] + h[1]) / 2;
    const dk = shade(V.coat, -0.25);
    if (V.bare) { limb(g, s0[0], s0[1], mx, my, 3, dk, OUTc); limb(g, mx, my, h[0], h[1] - 1, 2, sk[2], OUTc); } else { limb(g, s0[0], s0[1], mx, my, 3, dk, OUTc); limb(g, mx, my, h[0], h[1] - 1, 3, dk, OUTc); }
    R(g, h[0] - 1, h[1] - 1, 3, 3, OUTc); R(g, h[0] - 1, h[1] - 1, 2, 2, sk[2]);
    // the shoulder and back of the jacket, rounding the cut-off side
    const qx = X(9), qy = Y(12); R(g, qx - 3, qy, 5, 8, OUTc); R(g, qx - 2, qy - 1, 4, 1, OUTc); R(g, qx - 2, qy, 4, 7, G4[3]); R(g, qx - 1, qy, 3, 2, G4[2]); px(g, qx - 1, qy, G4[1]);
    for (let yy = qy + 7; yy < (V.short ? Y(27) : Y(27)); yy++) { R(g, qx - 2, yy, 1, 1, OUTc); R(g, qx - 1, yy, 2, 1, G4[3]); }
  }
  g.drawImage(body, f * FW, 0, FW, cut, bx, by, FW, cut);
  if (walking && !V.short) g.drawImage(body, f * FW, hip, 9, FH - hip, bx, by + hip, 9, FH - hip);   // the coat's tail behind
  if (V.bundle) { const qx = bx + 1, qy = Y(12); R(g, qx - 1, qy - 1, 9, 10, OUTc); R(g, qx, qy, 7, 8, V.bundle); R(g, qx, qy, 7, 2, shade(V.bundle, 0.3)); R(g, qx + 1, qy + 6, 6, 2, shade(V.bundle, -0.3)); R(g, qx + 3, qy - 2, 2, 2, V.bundle); px(g, qx + 6, qy + 3, '#f0e8d0'); }
  const shoe = (x0, y0) => { R(g, x0 - 1, y0 - 1, 6, 3, OUTc); R(g, x0, y0, 4, 1, V.shoe || '#3a2a24'); px(g, x0, y0, shade(V.shoe || '#3a2a24', 0.25)); if (V.sandal) { px(g, x0 + 3, y0 - 1, sk[1]); px(g, x0 + 1, y0, '#8a6a34'); } };
  const feetY = by + FH - 1;
  if (V.short || V.armour) {
    if (walking) for (const [hx0, fx0, back] of [[13, 12 - sw, 1], [17, 18 + sw, 0]]) {
      const L3 = V.legs, a = X(hx0), b = X(fx0), top = Y(29), bot = feetY;
      limb(g, a, top, b, bot - 1, 3, back ? L3[2] : L3[1], OUTc);
      for (let y = bot - 5; y < bot - 1; y += 2) R(g, Math.round(lerp(a, b, (y - top) / (bot - top))) - 1, y, 3, 1, V.wraps);
      shoe(b - 1, bot);
    }
  } else {
    // the skirt from the sash to the shoes, flaring a little, swinging with the step (襦裙: from a high waist)
    const y0 = Y(waist + 1), y1 = feetY - 1, K = V.skirt || G4;
    if (walking) { shoe(X(10) - sw, feetY); shoe(X(18) + sw, feetY); } else { shoe(X(10), feetY); shoe(X(18), feetY); }
    for (let Yy = y0; Yy <= y1; Yy++) {
      const k = (Yy - y0) / Math.max(1, y1 - y0), s2 = Math.round(sw * Math.max(0, Yy - (y1 - 8)) / 8 * 0.6);
      const xl = X(9) - Math.floor(k * 2.4) + s2, xr = X(21) + Math.floor(k * 3.2) + s2 + (V.belly >= 4 ? 1 : 0);
      R(g, xl, Yy, xr - xl + 1, 1, OUTc);
      if (Yy === y1) continue;
      R(g, xl + 1, Yy, xr - xl - 1, 1, K[2]);
      R(g, xl + 1, Yy, 2, 1, K[3]); px(g, xr - 1, Yy, K[1]); if (Yy > y0 + 2) px(g, xr - 2, Yy, K[0]);
      const f1 = xl + 5 + Math.round(k * 1), f2 = xl + 9 + Math.round(k * 2.5) + Math.round(Gm.w * 0.5);
      if (Yy > y0 + 3) { px(g, f1, Yy, K[3]); px(g, f1 + 1, Yy, K[1]); }
      if (Yy > y0 + 6) { px(g, f2, Yy, K[3]); px(g, f2 + 1, Yy, K[1]); }
      if (Yy >= y1 - 2) R(g, xl + 1, Yy, xr - xl - 1, 1, Yy === y1 - 1 ? shade(V.trim, -0.25) : V.trim);
    }
  }
  // 短打 without a cape: the jacket's skirt over the hips, split at the side
  if (V.short && V.nocape) { const y0 = Y(26), y1 = Y(31);
    for (let Yy = y0; Yy <= y1; Yy++) { const k = (Yy - y0) / (y1 - y0), xl = X(9) - Math.round(k), xr = X(21) + Math.round(k * 1.5);
      R(g, xl, Yy, xr - xl + 1, 1, OUTc); if (Yy === y1) continue; R(g, xl + 1, Yy, xr - xl - 1, 1, G4[2]); R(g, xl + 1, Yy, 1, 1, G4[3]); px(g, xr - 1, Yy, G4[1]);
      if (Yy === y1 - 1) R(g, xl + 1, Yy, xr - xl - 1, 1, V.rags ? G4[3] : shade(V.trim, -0.2)); px(g, X(15), Yy, G4[3]); }
    if (V.rags) for (let x2 = X(9); x2 <= X(22); x2 += 2) px(g, x2, y1 + 1, G4[3]); }
  if (V.rags) { const pc = V.rags; R(g, X(12), Y(17), 4, 3, OUTc); R(g, X(12) + 1, Y(17) + 1, 3, 2, pc); R(g, X(17), Y(22), 3, 3, OUTc); R(g, X(17), Y(22), 2, 2, shade(pc, 0.2)); px(g, X(14), Y(21), OUTc); px(g, X(19), Y(15), OUTc);
    if (!walking) { R(g, X(18), Y(34), 3, 3, OUTc); R(g, X(18), Y(34), 2, 2, pc); } }
  // 袈裟: a patched mantle over one shoulder; 官服: a square badge on the chest
  if (V.kasaya) { const c0 = V.kasaya; for (let i = 0; i <= 14; i++) { const x1 = X(11) + Math.round(i * (X0(21) - X0(11)) / 14), y1 = Y(13) + Math.round(i * (Y0(27) - Y0(13)) / 14); R(g, x1 - 2, y1, 5, 1, i % 5 === 0 ? shade(c0, 0.35) : c0); px(g, x1 - 2, y1, shade(c0, -0.35)); px(g, x1 + 3, y1, V.trim); } }
  if (V.badge) { const qx = X(14), qy = Y(16); R(g, qx - 1, qy - 1, 8, 8, OUTc); R(g, qx, qy, 6, 6, V.badge); R(g, qx + 1, qy + 1, 4, 4, shade(V.badge, -0.2)); px(g, qx + 2, qy + 2, '#ffffff'); px(g, qx + 3, qy + 3, V.trim); }
  // a belly under the gown
  const bel = V.belly || 0;
  if (bel >= 2) { const c0 = Y0(23), r0 = Math.round((Y0(29) - Y0(16)) / 2);
    for (let yy = c0 - r0; yy <= c0 + r0 + 1; yy++) { const d = (yy - c0) / (r0 + 1), e = Math.round(bel * 0.75 * Math.sqrt(Math.max(0, 1 - d * d))); if (e < 1) continue; const Yy = by + yy, x0 = X(19);
      R(g, x0, Yy, 3 + e, 1, OUTc); R(g, x0, Yy, 2 + e, 1, G4[2]); if (yy < c0 + 1) px(g, x0 + e, Yy, G4[0]); else px(g, x0 + e, Yy, G4[1]); if (yy > c0 + 2) R(g, x0, Yy, 2, 1, G4[3]); } }
  if (V.apron) { const ax = X(14), ay = Y(waist + 1), ah = feetY - 5 - ay; R(g, ax, ay, X(21) - ax + Math.round(bel * 0.7), ah, V.apron); R(g, ax, ay, X(21) - ax + Math.round(bel * 0.7), 1, shade(V.apron, -0.25)); R(g, ax, ay + ah - 1, X(21) - ax + Math.round(bel * 0.7), 1, shade(V.apron, -0.2)); }
  // the sash and its knot
  const sy = Y(waist), bw = Math.round(bel * 0.7);
  R(g, X(10), sy, X(22) - X(10) + bw, 2, V.sash); R(g, X(10), sy, X(22) - X(10) + bw, 1, shade(V.sash, 0.25)); R(g, X(9), sy - 1, 1, 3, OUTc); px(g, X(22) + bw, sy, OUTc); px(g, X(22) + bw, sy + 1, OUTc);
  const kx = X(18); R(g, kx, sy + 1, 3, 2, V.sash); px(g, kx, sy + 3, V.sash); px(g, kx + 2, sy + 3, V.sash); px(g, kx, sy + 4, shade(V.sash, -0.3)); px(g, kx + 2, sy + 5, shade(V.sash, -0.3));
  if (V.gourd) { const gx = X(12), gy = sy + 2; R(g, gx - 1, gy - 1, 5, 4, OUTc); R(g, gx - 2, gy + 2, 7, 6, OUTc); R(g, gx, gy, 3, 3, V.gourd); R(g, gx - 1, gy + 3, 5, 4, V.gourd); px(g, gx, gy + 3, '#ffffff'); R(g, gx, gy - 2, 3, 1, '#c02020'); }
  drawAcc(g, C, 'body', bx + ex + hdx, by + ey, t, false);
  // the arm for the stance (shoulder at 21,15), a sleeve of the coat with a cuff and a bare hand
  const S0 = [X(20), Y(14)], st = walking ? V.walk : V.salute && o.near ? 'salute' : V.stance, B = C.blade;
  const sleeve = (hx, hy) => V.bare ? bare(hx, hy, S0[0], S0[1]) : sleeveC(hx, hy);
  const sleeveC = (hx, hy) => { const mx = (S0[0] + hx) / 2 + 1, my = Math.max(S0[1] + 3, (S0[1] + hy) / 2 + 1); limb(g, S0[0], S0[1], mx, my, 3, V.coat, OUTc); limb(g, mx, my, hx, hy - 1, 3, V.coat, OUTc); R(g, hx - 1, hy - 2, 3, 1, V.trim); px(g, S0[0] - 1, S0[1] - 1, shade(V.coat, 0.3)); };
  const hand = (hx, hy) => { R(g, hx - 1, hy - 1, 3, 3, OUTc); R(g, hx - 1, hy - 1, 2, 2, sk[1]); px(g, hx - 1, hy - 1, sk[0]); };
  const HW = Y(25), HC = Y(18);   // hand at the waist / at the chest
  switch (st) {
    case 'fan': { const h = [X(25), Y(21)], a = -0.75 + Math.sin(t * 3) * 0.25; sleeve(h[0], h[1]); if (B) drawBlade(g, h[0], h[1] - 1, a, B, 1, -1, null, { open: 1, a: t }); hand(h[0], h[1]); break; }
    case 'cane': { const h = [X(26) + Math.max(0, sw), Y(24)]; sleeve(h[0], h[1]); for (let y = h[1] - 2; y <= feetY - bob; y++) { px(g, h[0] + 1, y, '#6a4a24'); px(g, h[0] + 2, y, '#3a2a14'); } R(g, h[0] - 1, h[1] - 3, 4, 2, '#8a6234'); hand(h[0], h[1]); break; }
    case 'umbrella': { const h = [X(24), Y(17)]; sleeve(h[0], h[1]); const ux = h[0] - 1, uy = by - 6, col = V.umbrella || '#c84a3a';
      for (let y = uy; y < h[1]; y++) px(g, h[0], y, '#5a3a1a');
      for (let i = -12; i <= 12; i++) { const hg = Math.round(7 * Math.sqrt(Math.max(0, 1 - (i / 12.5) ** 2))); R(g, ux + i, uy - hg - 1, 1, hg + 3, OUTc); }
      for (let i = -11; i <= 11; i++) { const hg = Math.round(7 * Math.sqrt(Math.max(0, 1 - (i / 12.5) ** 2))); R(g, ux + i, uy - hg, 1, hg + 1, i % 4 === 0 ? shade(col, -0.35) : i < -3 ? shade(col, 0.25) : i > 5 ? shade(col, -0.18) : col); px(g, ux + i, uy + 1, i % 2 ? shade(col, -0.35) : OUTc); }
      R(g, ux - 1, uy - 9, 3, 2, '#3a2a1a'); hand(h[0], h[1]); break; }
    case 'carrypole': { const py = Y(9), k = walking ? Math.round(Math.sin(ph * 2)) : 0, h = [X(23), py + 2], cxp = X(15), hang = Math.min(11, Math.max(6, feetY - py - 20));
      for (let i = -20; i <= 20; i++) R(g, cxp + i, py + Math.round(Math.abs(i) * 0.05) - 1, 1, 3, OUTc);
      for (let i = -20; i <= 20; i++) R(g, cxp + i, py + Math.round(Math.abs(i) * 0.05), 1, 1, '#9a7038');
      for (const ex2 of [cxp - 19, cxp + 19]) { for (let i = 1; i < hang; i++) px(g, ex2, py + i, '#d8c088');
        const qy = py + hang + k; R(g, ex2 - 6, qy - 1, 13, 10, OUTc); R(g, ex2 - 5, qy, 11, 8, '#b08a48'); for (let r2 = 2; r2 < 8; r2 += 2) R(g, ex2 - 5, qy + r2, 11, 1, '#8a6a34'); R(g, ex2 - 5, qy, 11, 1, '#e0c078');
        for (let j = 0; j < 4; j++) { R(g, ex2 - 4 + j * 3, qy - 2, 2, 2, (V.goods || ['#5aa040', '#e84a3a', '#e8c040', '#8ad050'])[j]); px(g, ex2 - 4 + j * 3, qy - 2, '#ffffff'); } }
      sleeve(h[0], h[1]); hand(h[0], h[1]); break; }
    case 'pray': { const h = [X(23), HC]; sleeve(h[0], h[1]); R(g, h[0] + 1, h[1] - 4, 3, 6, OUTc); R(g, h[0] + 2, h[1] - 3, 1, 4, sk[1]); px(g, h[0] + 2, h[1] - 3, sk[0]); break; }
    case 'clasp': { const h = [X(23) + bw, Y(24)]; sleeve(h[0], h[1]); hand(h[0], h[1]); hand(h[0] + 1, h[1] + 1); break; }
    case 'salute': { const h = [X(25) + bw, HC]; sleeve(h[0], h[1]); hand(h[0] + 1, h[1] - 1); hand(h[0] + 1, h[1] + 1); break; }
    case 'hilt': { const h = [X(24) + bw, HW]; sleeve(h[0], h[1]); if (B && !C.unarmed) { drawBlade(g, h[0] + 1, h[1] + 1, Math.PI - 0.4, { ...B, len: Math.min(B.len, 24), w: 2, curve: 0, tassel: null, glow: null }, 1, -1, '#2a1a12', { a: t, noHilt: true }); drawBlade(g, h[0] + 1, h[1] + 1, Math.PI - 0.4, { ...B, len: 0 }, 1, -1, null, { a: t }); } hand(h[0], h[1]); break; }
    case 'abacus': { const h = [X(25) + bw, HW]; sleeve(h[0], h[1]); const ax = X(18) + bw, ay = HW - 4; R(g, ax, ay, 10, 7, OUTc); R(g, ax + 1, ay + 1, 8, 5, '#5a3a1a'); for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) px(g, ax + 2 + k * 2 + ((k === Math.floor(t * 3) % 4 && r === 0) ? 1 : 0), ay + 2 + r * 2, '#e8d8b0'); hand(h[0], h[1]); hand(ax, ay + 5); break; }
    case 'hammer': { const p2 = (t * 1.2) % 1, up = p2 < 0.7 ? p2 / 0.7 : 1 - (p2 - 0.7) / 0.3, a = lerp(0.2, -2.2, up), h = [X(23), Y(19)]; sleeve(h[0], h[1]); if (B) drawBlade(g, h[0], h[1], a, B, 1, -1, null, { a: t }); hand(h[0], h[1]);
      if (p2 > 0.97 || p2 < 0.03) { px(g, h[0] + 12, h[1] + 4, '#ffe080'); px(g, h[0] + 13, h[1] + 2, '#ffffff'); } break; }
    case 'wipe': { const h = [X(25) + bw + Math.round(Math.sin(t * 4) * 2), Y(23)]; sleeve(h[0], h[1]); R(g, h[0] - 2, h[1] + 1, 5, 3, '#f4f0e4'); R(g, h[0] - 2, h[1] + 3, 5, 1, '#c8c0b0'); hand(h[0], h[1]); break; }
    case 'hold': { const h = [X(25), Y(22)]; sleeve(h[0], h[1]); if (B) drawBlade(g, h[0], h[1], -Math.PI / 2 + 0.12, B, 1, -1, null, { a: t }); hand(h[0], h[1]); break; }
    case 'shoulder': { const h = [X(24), Y(17)]; sleeve(h[0], h[1]); if (B) drawBlade(g, h[0], h[1], -Math.PI + 0.55, B, 1, -1, null, { a: t }); hand(h[0], h[1]); break; }
    case 'scroll': { const h = [X(25), Y(21)]; sleeve(h[0], h[1]); R(g, h[0] - 1, h[1] - 6, 4, 12, OUTc); R(g, h[0], h[1] - 5, 2, 10, '#f0e4c4'); px(g, h[0], h[1] - 5, '#ffffff'); R(g, h[0] - 1, h[1] - 6, 4, 1, '#8a2a1a'); R(g, h[0] - 1, h[1] + 5, 4, 1, '#8a2a1a'); hand(h[0], h[1]); break; }
    case 'basket': { const h = [X(25) + bw, Y(23)]; sleeve(h[0], h[1]); const qx = h[0] - 3, qy = h[1] + 1; R(g, qx - 1, qy - 1, 10, 7, OUTc); R(g, qx, qy, 8, 5, '#c8a868'); R(g, qx, qy + 2, 8, 1, '#8a6a3a'); for (let j = 0; j < 3; j++) R(g, qx + 1 + j * 2, qy - 2, 2, 2, ['#f0f0e0', '#e84a3a', '#f0f0e0'][j]); pline(g, qx, qy, h[0], h[1] - 2, '#8a6a3a'); hand(h[0], h[1]); break; }
    case 'pole': { const h = [X(25), Y(21)]; for (let i = 0; i <= 60; i++) { const x2 = lerp(X(13), X(40), i / 60), y2 = lerp(feetY, by - 14, i / 60); px(g, x2, y2, i > 50 ? '#c8b070' : '#8a7a3a'); } sleeve(h[0], h[1]); hand(h[0], h[1]); break; }
    case 'fold': { sleeve(X(24), Y(20)); limb(g, X(24), Y(20), X(14), Y(19), 3, V.coat, OUTc); R(g, X(13), Y(18), 3, 3, OUTc); R(g, X(13), Y(18), 2, 2, sk[1]); R(g, X(22), Y(19), 3, 1, V.trim); break; }
    case 'behind': { const mx = S0[0] - 1, my = S0[1] + 6; limb(g, S0[0], S0[1], mx, my, 3, V.coat, OUTc); limb(g, mx, my, X(15), HW - 1, 3, V.coat, OUTc); px(g, S0[0] - 1, S0[1] - 1, shade(V.coat, 0.3)); break; }
    case 'fidget': { const h = [X(24) + Math.round(Math.sin(t * 5 + (V.seed || 0)) * 2), HW]; sleeve(h[0], h[1]); if (B && !C.unarmed) drawBlade(g, h[0], h[1] + 1, 0.9, B, 1, -1, null, { a: t }); hand(h[0], h[1]); break; }
    case 'swing': default: { const h = [X(23) - Math.round(sw * 0.9), HW]; sleeve(h[0], h[1]); if (st === 'swing' && B && B.shaft && !C.unarmed) drawBlade(g, h[0], h[1], -Math.PI / 2 + 0.12, B, 1, -1, null, { a: t }); hand(h[0], h[1]); break; }
  }
  // the head
  const st2 = V.stoop >= 2 ? 2 : V.stoop || 0;
  drawAcc(g, C, 'back', bx + ex + st2 + hdx, by + ey + st2, t, false);
  g.drawImage(head, f * 30, 0, 30, 43, bx + st2 + hdx, by + st2, 30, 43);
  drawAcc(g, C, 'head', bx + ex + st2 + hdx, by + ey + st2, t, false);
}
export function drawHuman(g, C, anim, frame, x, y, face, o = {}) {
  OG.clearRect(0, 0, OFF.width, OFF.height);
  const tt = o.t ?? G.time;
  const B = C.blade || {};
  if (C.civil && anim === 'idle') { drawCivil(OG, C, ((frame % 4) + 4) % 4, tt, o); finishActor(g, x, y, face, o); return; }
  if (C.build && anim === 'idle') { drawFolk(OG, C, frame, tt, o); finishActor(g, x, y, face, o); return; }
  if (anim === 'idle') {
    const f = ((frame % 4) + 4) % 4, bx = AX - 12, by = AY - 43;
    let pose = o.hero ? (B.scroll ? { fist: [26, 17], ang: -0.75 } : B.ball ? POSES.ball : B.shaft ? POSES.pole : { fist: [24, 11], ang: -Math.PI + 0.3 }) : POSES[o.raise ? 'high' : C.pose || 'down'] || POSES.down;
    if (o.wind && !o.hero && C.ai !== 'archer') pose = POSES.high;
    const bow = B.bow, noBlade = C.unarmed || bow;
    const r = drawFigure(OG, C, f, bx, by + (C.shrinkK || 0), C.shrinkK ? [pose.fist[0], shrinkFist(C, pose.fist[1])] : pose.fist, pose.ang, { a: tt, wholeFace: true, blade: !noBlade });
    if (bow) drawBow(OG, r.fx + 1, r.fy, o.wind);
    if (o.eyeFlash) eyeFlash(OG, r.ex, r.ey, o.eyeFlash);
  } else {
    const a = A[anim], f = clamp(frame | 0, 0, a.n - 1), ay = a.ay[f], bx = AX - Math.round(a.ax), by0 = AY - ay, by = by0 + (C.shrinkK || 0);
    const [ex, ey, noface] = a.eye[f];
    if (anim === 'run' && !o.hero && B.len !== undefined && !B.bow && !C.unarmed && !B.ball) drawBlade(OG, bx + ex - 3, by + ey + 5, Math.PI - 1.0, B, 1, -1, null, { a: tt });
    OG.drawImage(C.sheet, f * a.w, a.y, a.w, a.h, bx, by0, a.w, a.h);
    for (const layer of ['back', 'body', 'head']) drawAcc(OG, C, layer, bx + ex, by + ey, tt, false, !!noface);
    if (anim === 'attack' && !C.original) {
      if (B.bow) { if (f >= 2) drawBow(OG, bx + 50, by + 12, f === 2); }
      else if (!C.unarmed && !B.ball) {
        const near = B.scroll || B.fan;   // a scroll or a fan opens from the fist itself
        if (f === 2) drawBlade(OG, bx + (near ? 47 : 56), by + 13, 0.06, B, 1, -1, null, { noHilt: true, a: tt, open: B.scroll ? 0.7 : undefined });
        if (f === 3) drawBlade(OG, bx + (near ? 46 : 50), by + 11, 0, B, 1, -1, null, { noHilt: !B.shaft, a: tt });
      }
    }
    if (anim === 'attack' && f === 2 && o.smear !== false && !C.unarmed && !B.bow && !B.ball) {
      const q = C.qi || { mid: '#9aa6b8', light: '#e4eaf2' };
      crescent(OG, AX + 4, AY - 22, 30, 9, -0.12, q.smear || q.mid, 0.45, 0.7);
      crescent(OG, AX + 4, AY - 22, 29, 5, -0.12, q.smearL || q.light, 0.8, 0.7);
      crescent(OG, AX + 4, AY - 22, 29, 2, -0.12, '#ffffff', 0.9, 0.7);
    }
    if (o.eyeFlash && !noface) eyeFlash(OG, bx + ex, by + ey, o.eyeFlash);
  }
  finishActor(g, x, y, face, o);
}
function eyeFlash(g, ex, ey, col) { g.globalCompositeOperation = 'lighter'; R(g, ex - 1, ey, 3, 1, col); R(g, ex, ey - 1, 1, 3, col); g.globalAlpha = 0.5; R(g, ex - 3, ey, 7, 1, col); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
function finishActor(g, x, y, face, o) {
  if (o.flash || o.tint) {
    OG.globalCompositeOperation = 'source-atop';
    if (o.tint) { OG.globalAlpha = o.tint[1]; OG.fillStyle = o.tint[0]; OG.fillRect(0, 0, OFF.width, OFF.height); }
    if (o.flash) { OG.globalAlpha = 0.85; OG.fillStyle = typeof o.flash === 'string' ? o.flash : '#ffffff'; OG.fillRect(0, 0, OFF.width, OFF.height); }
    OG.globalAlpha = 1; OG.globalCompositeOperation = 'source-over';
  }
  g.save(); g.translate(Math.round(x), Math.round(y - (o.rot ? Math.abs(Math.sin(o.rot)) * 9 : 0))); if (face < 0) g.scale(-1, 1); if (o.scale && o.scale !== 1 && Number.isInteger(o.scale)) g.scale(o.scale, o.scale);   // whole-pixel scaling only, so every sprite shares one pixel size if (o.rot) g.rotate(o.rot);
  if (o.alpha != null) g.globalAlpha = o.alpha;
  g.drawImage(OFF, -AX, -AY);
  g.restore();
}
export function drawBeast(g, key, anim, frame, x, y, face, o = {}) {
  const Bs = BEAST[key], a = Bs[anim] || Bs.run, f = ((frame | 0) % a.n + a.n) % a.n, img = key === 'wolf' ? IMG.wolf : ART[key] || IMG[key];
  OG.clearRect(0, 0, OFF.width, OFF.height);
  OG.drawImage(img, f * a.w, a.y, a.w, a.h, AX - Math.round(a.ax), AY - a.ay[f], a.w, a.h);
  finishActor(g, x, y, Bs.faceLeft ? -face : face, o);
}
function drawNpcSheet(g, look, walking, t, x, y, face, tintC) {
  const s = NPC_SHEETS[NPC_LOOK_SHEET(look)], img = npcSheet(look), n = walking ? s.walk : s.idle, f = Math.floor(t * (walking ? 10 : 6)) % n;
  OG.clearRect(0, 0, OFF.width, OFF.height);
  OG.drawImage(img, f * s.w, walking ? s.wy : 0, s.w, s.h, AX - Math.round(s.w / 2), AY - s.h, s.w, s.h);
  finishActor(g, x, y, face, { tint: tintC });
}
const NPC_LOOK_SHEET = (look) => NPC_LOOKS[look][0];
function shadow(g, x, y, w, a = 0.35) { g.fillStyle = `rgba(0,0,6,${a})`; g.fillRect(Math.round(x - w / 2), Math.round(y) - 1, Math.round(w), 2); g.fillRect(Math.round(x - w / 2 + 2), Math.round(y) + 1, Math.round(w - 4), 1); }

function drawNpcs(g, T, cam, t) {
  for (const n of G.npcs) {
    if (n.hidden) continue;
    const sx = n.x - cam; if (sx < -40 || sx > VW + 40) continue;
    const face = n.face;
    const NB = n.hero && NPC_CHARS[n.hero].build;
    shadow(g, sx, n.y, NB ? NB.sw * 2 + 8 + (NB.belly || 0) : 18);
    if (n.hero) drawHuman(g, charOf(NPC_CHARS[n.hero], n.hero), 'idle', Math.floor(n.t * 5) % 4, sx, n.y, face, { t: n.t, near: G.p && Math.abs(G.p.x - n.x) < 46, tint: T.npcTint ? [T.npcTint[0], T.npcTint[1] * 0.6] : null });
    else drawNpcSheet(g, n.look, false, n.t, sx, n.y, face, T.npcTint);
  }
}
// ---- projectiles and effects
// the look of a technique's projectile (hero.qi.style / a boss's styles): wind off a fan, a palm of qi, characters
// flying off an unrolled scroll, shards of ice, binding threads, sun and moon
const STYLE = {
  wind(g, q, x, y, t) { // three nested arcs of a fan's gust and streaks behind them
    const Q = q.q, ang = q.ang ?? (q.vx > 0 ? 0 : Math.PI), R0 = 12 + Math.min(1, q.t * 8) * 6;
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) crescent(g, x - Math.cos(ang) * k * 6, y - Math.sin(ang) * k * 6, R0 - k * 3, 2, ang, k ? Q.mid : Q.light, 0.75 - k * 0.2, 0.9);
    for (let i = 0; i < 6; i++) { const yy = y + (rnd(i + (q.seed | 0)) - 0.5) * 22, l = 6 + rnd(i + 3) * 10, xx = x - Math.cos(ang) * (10 + ((q.t * 120 + i * 9) % 26)); g.globalAlpha = 0.5; R(g, Math.min(xx, xx - Math.cos(ang) * l), yy, l, 1, Q.light); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  },
  palm(g, q, x, y, t) { // a palm print of qi: the heel, the palm, four fingers and a thumb
    const Q = q.q, d = q.vx >= 0 ? 1 : -1, sc = 1 + Math.min(1, q.t * 6) * 0.5;
    g.globalCompositeOperation = 'lighter';
    for (let k = 4; k >= 1; k--) { g.globalAlpha = 0.18; R(g, x - d * k * 6 - 6 * sc, y - 7 * sc, 12 * sc, 14 * sc, Q.dark || Q.mid); }
    g.globalAlpha = 0.55; R(g, x - 5 * sc, y - 6 * sc, 10 * sc, 12 * sc, Q.outer || Q.mid);
    for (let f = 0; f < 4; f++) R(g, x + d * 5 * sc - (d < 0 ? 6 * sc : 0), y - 6 * sc + f * 3.2 * sc, 6 * sc, 2 * sc, Q.mid);
    R(g, x - 3 * sc, y - 9 * sc, 5 * sc, 3 * sc, Q.mid);
    g.globalAlpha = 0.9; R(g, x - 3 * sc, y - 4 * sc, 6 * sc, 8 * sc, Q.light);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  },
  script(g, q, x, y, t, cam) { // a strip of paper flying flat, a written character riding on it
    const Q = q.q, d = q.vx >= 0 ? 1 : -1, wv = Math.sin(t * 14 + (q.seed || 0)) * 1.5;
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35; R(g, x - d * 26 - (d < 0 ? 0 : 0), y - 8, 26 * 1, 16, Q.mid); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 22; i++) { const xx = x - d * i, yy = y + Math.sin(i * 0.4 + t * 12) * 1.2 * (i / 22) + wv * (i / 22); R(g, xx, yy - 5, 1, 10, i % 5 === 0 ? (Q.ink || '#2a1a14') : '#f2e6c8'); px(g, xx, yy - 6, Q.mid); px(g, xx, yy + 5, Q.mid); }
    const gl = q.glyphs || '書'; const ch = gl[Math.floor(q.seed || 0) % gl.length];
    G.wtexts.push({ text: ch, x: x - d * 8 + cam, y: y + wv * 0.5, size: 11, col: Q.ink || '#2a1410', noShadow: true });
    for (let i = 0; i < 4; i++) { const k = ((t * 3 + i / 4 + (q.seed || 0)) % 1); g.globalAlpha = 1 - k; px(g, x - d * (24 + k * 20), y + (rnd(i + (q.seed | 0)) - 0.5) * 18, Q.light); } g.globalAlpha = 1;
  },
  glyph(g, q, x, y, t, cam) { // written characters of light flying in a short column, ink mist behind
    const Q = q.q, d = q.vx >= 0 ? 1 : -1, gl = q.glyphs || '字';
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 5; k++) { g.globalAlpha = 0.25 - k * 0.04; R(g, x - d * (6 + k * 6) - 6, y - 8 + Math.sin(t * 9 + k) * 2, 12, 16, Q.mid); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    for (let k = 0; k < 2; k++) G.wtexts.push({ text: gl[(Math.floor(q.seed || 0) + k) % gl.length], x: x - d * k * 11 + cam, y: y + (k ? 5 : -3) + Math.sin(t * 10 + k) * 1.5, size: 10 - k * 2, col: Q.ink || '#ffffff' });
  },
  ice(g, q, x, y, t) { // a long shard of ice, frost trailing
    const Q = q.q, ang = q.ang ?? (q.vx > 0 ? 0 : Math.PI), c = Math.cos(ang), s2 = Math.sin(ang);
    for (let i = -10; i <= 6; i++) { const w = i < 0 ? Math.round((10 + i) / 4) : Math.max(0, 2 - Math.round(i / 3)); for (let k = -w; k <= w; k++) px(g, x + c * i - s2 * k, y + s2 * i + c * k, Math.abs(k) === w ? Q.mid : i > 2 ? '#ffffff' : Q.light); }
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const k = ((t * 4 + i / 6) % 1); g.globalAlpha = (1 - k) * 0.8; px(g, x - c * (12 + k * 22) + (rnd(i + (q.seed | 0)) - 0.5) * 8, y - s2 * (12 + k * 22) + (rnd(i + 5) - 0.5) * 8, '#e8faff'); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  },
  thread(g, q, x, y, t) { // 散元線: a fine green thread whipping out, its tip a knot of light
    const ang = q.ang ?? Math.atan2(q.vy, q.vx), L = 18;
    for (let i = 0; i < L; i++) px(g, x - Math.cos(ang) * i + Math.sin(i * 0.8 + t * 20) * 1.2 * Math.sin(ang + 1.57), y - Math.sin(ang) * i + Math.sin(i * 0.8 + t * 20) * 1.2, i % 3 ? '#7aff9a' : '#d8ffe0');
    g.globalCompositeOperation = 'lighter'; R(g, x - 1, y - 1, 3, 3, '#c8ffd0'); g.globalCompositeOperation = 'source-over';
  },
  sunmoon(g, q, x, y, t) { // 日月並行: a sun and a moon flying side by side
    const off = Math.sin(t * 10) * 2;
    g.globalCompositeOperation = 'lighter';
    for (let r = 8; r > 0; r -= 2) { g.globalAlpha = 0.2; R(g, x - r, y - 7 - r + off, r * 2, r * 2, '#ffb030'); R(g, x - r, y + 7 - r - off, r * 2, r * 2, '#a0c8ff'); }
    g.globalAlpha = 1; R(g, x - 3, y - 10 + off, 6, 6, '#ffe070'); R(g, x - 3, y + 4 - off, 6, 6, '#e8f0ff'); R(g, x - 1, y + 4 - off, 4, 4, '#0a0a20');
    g.globalCompositeOperation = 'source-over';
  },
};
// telegraph markers and area attacks of the ultimates
function drawHazard(g, q, x, y, t, cam) {
  const col = q.col || '#ff4040';
  if (q.kind === 'tline') { // where the beam will pass: a flickering line across the arena
    const a = 0.35 + 0.45 * (Math.floor(t * 12) % 2); g.globalAlpha = a; R(g, q.x0 - cam, q.y, q.x1 - q.x0, 1, col); g.globalAlpha = a * 0.4; R(g, q.x0 - cam, q.y - 6, q.x1 - q.x0, 13, col); g.globalAlpha = 1;
    for (let xx = q.x0; xx < q.x1; xx += 24) { px(g, xx - cam, q.y - 8, '#ffffff'); px(g, xx - cam, q.y + 8, '#ffffff'); }
  } else if (q.kind === 'circle') { // the reach of a nova: an ellipse of dots on the ground
    const k = 1 - q.life; g.globalAlpha = 0.5 + 0.4 * Math.sin(t * 16);
    for (let i = 0; i < 64; i++) { const an = i / 64 * Math.PI * 2; px(g, q.x - cam + Math.cos(an) * q.r, q.y - 1 + Math.sin(an) * 6, i % 2 ? col : '#ffffff'); }
    R(g, q.x - cam - q.r, q.y - 1, 2, 1, '#ffffff'); R(g, q.x - cam + q.r - 1, q.y - 1, 2, 1, '#ffffff'); void k; g.globalAlpha = 1;
  } else if (q.kind === 'mark') { // the ground of the arena lit (a rush or a quake is coming)
    g.globalAlpha = 0.25 + 0.25 * Math.sin(t * 14); R(g, q.x0 - cam, q.y - 2, q.x1 - q.x0, 3, col);
    if (q.cracks) for (let xx = q.x0; xx < q.x1; xx += 18) pline(g, xx - cam, q.y - 1, xx - cam + 5, q.y - 5 - (xx % 7), col);
    g.globalAlpha = 1;
  } else if (q.kind === 'beam') { // the beam itself
    const k = clamp(q.life / 0.5), hh = q.h * (0.6 + 0.4 * k);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.55 * k; R(g, q.x0 - cam, q.y - hh, q.x1 - q.x0, hh * 2, col);
    if (q.style === 'rainbow') { const RB = ['#ff4a4a', '#ffa030', '#ffe040', '#50e070', '#4aa0ff', '#a060ff']; for (let i = 0; i < 6; i++) { g.globalAlpha = 0.8 * k; R(g, q.x0 - cam, q.y - hh + i * hh / 3, q.x1 - q.x0, Math.ceil(hh / 3), RB[i]); } }
    g.globalAlpha = 0.9 * k; R(g, q.x0 - cam, q.y - hh * 0.3, q.x1 - q.x0, hh * 0.6, '#ffffff');
    for (let i = 0; i < 40; i++) { const xx = q.x0 + ((i * 37 + t * 600) % (q.x1 - q.x0)); g.globalAlpha = 0.8 * k; R(g, xx - cam, q.y - hh - 3 + (i % 5) * (hh * 0.5), 6, 1, '#ffffff'); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  } else if (q.kind === 'ring') { // two walls of force rolling outward
    g.globalCompositeOperation = 'lighter';
    for (const d of [-1, 1]) { const xx = q.x + d * q.r - cam; for (let k = 0; k < 4; k++) { g.globalAlpha = 0.5 - k * 0.1; R(g, xx - d * k * 4 - 3, q.y - q.h + k * 3, 6, q.h - k * 3, k ? col : '#ffffff'); } }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
}
// what falls from the sky (a boss's 'swords' move): ice spikes, plum blossoms, or a rain of weapons
const FALL = {
  snake(g, q, x, y, t) {
    if (q.kind === 'warn') { if (Math.floor(t * 14) % 2) R(g, x - 6, y - 1, 13, 2, '#80ff40'); return; }
    for (let i = 0; i < 14; i++) px(g, x + Math.sin(i * 0.8 + t * 18) * 2, y - i, i < 2 ? '#e0ff60' : i % 2 ? '#4ac040' : '#2a8a2a');
    px(g, x - 1, y, '#ff3030');
  },
  feather(g, q, x, y, t) {
    if (q.kind === 'warn') { if (Math.floor(t * 14) % 2) R(g, x - 6, y - 1, 13, 2, '#8ec4ff'); return; }
    const sw = Math.sin(t * 10 + (q.seed || 0)) * 2;
    for (let i = 0; i < 12; i++) { px(g, x + sw * (i / 12), y - i, '#e8f4ff'); if (i > 2 && i < 11) { px(g, x + sw * (i / 12) - 1 - (i % 3 === 0), y - i, '#5a90ff'); px(g, x + sw * (i / 12) + 1, y - i, '#2e64e0'); } }
  },
  ice(g, q, x, y, t) {
    if (q.kind === 'warn') { if (Math.floor(t * 14) % 2) R(g, x - 6, y - 1, 13, 2, '#9ae8ff'); return; }
    for (let i = 0; i < 22; i++) { const w = Math.max(0, 2 - Math.floor(i / 8)); R(g, x - w, y - i, w * 2 + 1, 1, i < 4 ? '#ffffff' : i % 3 ? '#bff0ff' : '#7ad0f0'); }
  },
  plum(g, q, x, y, t) {
    if (q.kind === 'warn') { if (Math.floor(t * 14) % 2) R(g, x - 6, y - 1, 13, 2, '#ffd0e0'); return; }
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + t * 6, cx = x + Math.cos(a) * 3, cy = y - 6 + Math.sin(a) * 3; R(g, cx - 1, cy - 1, 3, 3, '#ffffff'); px(g, cx, cy, '#ffc8d8'); }
    R(g, x - 1, y - 7, 2, 2, '#ffd040');
    g.globalAlpha = 0.5; for (let i = 1; i < 6; i++) px(g, x + Math.sin(i + t * 8) * 2, y - 8 - i * 4, '#e8f4ff'); g.globalAlpha = 1;
  },
  blades(g, q, x, y, t) {
    if (q.kind === 'warn') { if (Math.floor(t * 14) % 2) R(g, x - 6, y - 1, 13, 2, '#ffd060'); return; }
    R(g, x, y - 24, 1, 20, '#e8ecf4'); R(g, x + 1, y - 24, 1, 18, '#8a96a8'); R(g, x - 3, y - 26, 8, 2, '#c8a040'); R(g, x, y - 32, 2, 6, '#5a3a1a');
  },
};
// ---- the stylish end of a boss (as Sword Qi): the frame split at the neck, the head flies, the body crumples
export function headCut(e) {
  const C = charOf(e.spec, 'boss:' + (e.spec.v || e.type)), P = POSES[C.pose] || POSES.down, VF = 0;
  const body = canvas(100, 84), head = canvas(48, 48), bg = body.getContext('2d'), hg = head.getContext('2d');
  const fr = drawFigure(bg, C, VF, 35, 32, P.fist, P.ang, { part: 'body', a: G.time, blade: false });
  drawFigure(hg, C, VF, 14, 18, P.fist, P.ang, { part: 'head', a: G.time });
  const face = e.face, x0 = e.x, y0 = groundAt(e.x), neck = y0 - 43 + 13 + HEADO[VF][1];
  // the head's flight: thrown up and back, two bounces, a roll
  const path = []; let hx = x0 - face * 2, hy = neck - 4, vx = -face * 50, vy = -150, r = 0, vr = -face * 12;
  for (let i = 0; i < 240 * 4; i++) { path.push([hx, hy, r]); vy += 520 / 240; hx += vx / 240; hy += vy / 240; r += vr / 240; if (hy > y0 - 5) { hy = y0 - 5; if (vy > 45) { vy = -vy * 0.36; vx *= 0.55; vr *= 0.45; } else { vy = 0; vx *= 0.98; vr = vx / 4.5; } } }
  const bladeFist = [fr.fx - 35, fr.fy - 32];
  const drops = []; for (let i = 0; i < 16; i++) drops.push({ t0: i * 0.02, vx: (-face) * (8 + rnd(i + 5) * 40), vy: -45 - rnd(i + 9) * 60 });
  e.cutDone = true;
  return { k: 'custom', t: 0, life: 9, draw(g, cam, t) {
    const sep = 0.15, FALL = 0.85, FD = 0.27;
    const X = x0 - cam;
    // the body
    const tk = t < FALL ? 0 : clamp((t - FALL) / FD), tip = -(Math.PI / 2 - 0.06) * tk * tk, sink = Math.round(3 * clamp((t - 0.35) / 0.5));
    const st = t < FALL ? Math.sin(clamp((t - sep) / 0.6) * Math.PI) * 4 * -face : 0;
    shadow(g, X + st, y0, tk >= 1 ? 40 : 20);
    g.save(); g.beginPath(); g.rect(-100, -100, VW + 200, y0 + 101); g.clip();
    g.translate(Math.round(X + st), y0); if (face < 0) g.scale(-1, 1);
    // the dropped weapon
    if (t > FALL - 0.05 && C.blade && !C.unarmed) { const k = clamp((t - FALL + 0.05) / 0.3); drawBlade(g, bladeFist[0] - 12 - 3 * k, lerp(bladeFist[1] - 43, -2, k * k), lerp(P.ang, 0, k), C.blade, 1, -1, null, { a: 0 }); }
    g.save(); g.translate(-12, 0); g.scale(1, 1 - 0.4 * tk * tk); g.rotate(tip); g.translate(12, 0);
    g.drawImage(body, 0, 30 + 32, 100, 84 - 62, -12 - 35, -43 + 30, 100, 84 - 62);
    g.drawImage(body, 0, 0, 100, 62, -12 - 35, -43 - 32 + sink, 100, 62);
    g.restore();
    if (t < FALL - 0.05 && C.blade && !C.unarmed) drawBlade(g, bladeFist[0] - 12, bladeFist[1] - 43 + sink, P.ang, C.blade, 1, -1, null, { a: 0 });
    g.restore();
    // the head (before it comes free it sits on the body)
    const i = Math.min(path.length - 1, Math.floor(Math.max(0, t - sep) * 240)), [hx2, hy2, rr] = t < sep ? [x0, neck - 6, 0] : path[i];
    if (t >= sep) {
      g.save(); g.translate(Math.round(hx2 - cam), Math.round(hy2)); g.rotate(Math.round(rr / (Math.PI / 8)) * (Math.PI / 8)); if (face < 0) g.scale(-1, 1);
      g.drawImage(head, -14 - 12 + 2, -18 - 4);
      g.restore();
    } else {
      g.save(); g.translate(Math.round(X), y0); if (face < 0) g.scale(-1, 1); g.drawImage(head, -14 - 12, -18 - 43); g.restore();
      R(g, X - 8 * face - (face < 0 ? 13 : 0), neck + 1, 13, 1, '#ffffff');
    }
    // a short dark-red pixel spray, a few drops on the ground (no more)
    for (let k = 0; k < drops.length; k++) {
      const d = drops[k], age = t - sep - d.t0; if (age < 0) continue;
      let x = x0 + d.vx * age, y = neck + d.vy * age + 210 * age * age, landed = false;
      if (y >= y0 - 1) { y = y0 - 1 + (k % 2); landed = true; if (age > 2.5) continue; x = x0 + d.vx * Math.min(age, 0.5); }
      g.globalAlpha = landed ? 0.75 : 1; px(g, x - cam, y, k % 3 === 0 ? '#9a1622' : landed ? '#3e0810' : '#6a0c18'); g.globalAlpha = 1;
    }
    // dust when he lands
    if (t > FALL + FD && t < FALL + FD + 1) { const a = t - FALL - FD; for (let k = 0; k < 14; k++) { g.globalAlpha = 0.5 * (1 - a); px(g, X - face * 20 + (rnd(k) - 0.5) * 40 + (k % 2 ? 1 : -1) * a * 20, y0 - 1 - rnd(k + 3) * 4 - a * 6, '#8a8a90'); } g.globalAlpha = 1; }
  } };
}

// ---- weather and light (in front of everything)
function drawWeather(g, T, cam, t) {
  const w = T.weather;
  if (w === 'rain' || w === 'storm') {
    const n = w === 'storm' ? 150 : 110;
    g.fillStyle = 'rgba(160,180,220,0.45)';
    for (let i = 0; i < n; i++) { const sp = 300 + rnd(i) * 120, x = ((rnd(i + 1) * 500 - cam * 0.9 - t * 60) % 420 + 420) % 420 - 20, y = ((rnd(i + 2) * 240 + t * sp) % 240) - 20; g.fillRect(Math.round(x - (y * 0.25) % 1), Math.round(y), 1, 6); }
    for (let i = 0; i < 24; i++) { const x = (rnd(i + 30) * VW + t * 37 * (i % 3)) % VW, k = (t * 3 + rnd(i)) % 1; g.globalAlpha = 1 - k; R(g, x - k * 3, GROUND - 1, 1 + k * 6, 1, '#9ab0d8'); } g.globalAlpha = 1;
    if (w === 'storm') { const l = (t % 7.3); if (l < 0.12 || (l > 0.2 && l < 0.26)) { g.fillStyle = 'rgba(220,220,255,0.35)'; g.fillRect(0, 0, VW, VH); } }
  }
  if (w === 'snow' || w === 'blizzard') {
    const n = w === 'blizzard' ? 140 : 80, wind = w === 'blizzard' ? 70 : 12;
    for (let i = 0; i < n; i++) { const sp = 18 + rnd(i) * 26, x = ((rnd(i + 1) * 500 - cam * (0.6 + rnd(i) * 0.5) + t * wind + Math.sin(t + i) * 6) % 420 + 420) % 420 - 20, y = ((rnd(i + 2) * 230 + t * sp) % 230) - 10; px(g, x, y, i % 4 ? '#ffffff' : '#c8d8f0'); if (i % 5 === 0) px(g, x + 1, y, '#ffffff'); }
    if (w === 'blizzard') { g.fillStyle = 'rgba(220,230,245,0.12)'; g.fillRect(0, 0, VW, VH); }
  }
  if (w === 'leaves') for (let i = 0; i < 10; i++) { const x = ((rnd(i) * 500 - cam * 0.8 - t * 14) % 420 + 420) % 420 - 20, y = ((rnd(i + 5) * 200 + t * (10 + i)) % 210) - 10 + Math.sin(t * 2 + i) * 4; px(g, x, y, i % 3 ? T.tree[2] : '#c8a040'); px(g, x + 1, y + (Math.sin(t * 5 + i) > 0 ? 1 : 0), T.tree[1]); }
  if (w === 'dust') { for (let i = 0; i < 40; i++) { const x = ((rnd(i) * 500 - cam * 0.7 + t * 40) % 420 + 420) % 420 - 20, y = 100 + rnd(i + 3) * 110 + Math.sin(t + i) * 4; g.globalAlpha = 0.5; px(g, x, y, '#f0c890'); } g.globalAlpha = 1; }
  if (w === 'gulls') for (let i = 0; i < 3; i++) { const x = ((t * (14 + i * 4) + i * 140 - cam * 0.1) % 460) - 40, y = 40 + i * 14 + Math.sin(t * 2 + i) * 4, f = Math.floor(t * 6 + i) % 2; px(g, x, y, '#3a2a3a'); px(g, x - 1, y - f, '#3a2a3a'); px(g, x + 1, y - f, '#3a2a3a'); px(g, x - 2, y - 1, '#3a2a3a'); px(g, x + 2, y - 1, '#3a2a3a'); }
  if (w === 'fireflies' || w === 'festival') for (let i = 0; i < (w === 'festival' ? 0 : 18); i++) { const x = ((rnd(i) * 500 - cam * 0.9 + Math.sin(t * 0.5 + i) * 20) % 420 + 420) % 420 - 20, y = 120 + rnd(i + 4) * 60 + Math.sin(t * 0.9 + i * 2) * 8; g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i)); px(g, x, y, '#d8ff80'); } g.globalAlpha = 1;
  if (w === 'festival') { // fireworks
    for (let k = 0; k < 2; k++) {
      const cyc = 3.1 + k * 1.3, ph = (t + k * 1.7) % cyc, n = Math.floor((t + k * 1.7) / cyc), cx = 60 + rnd(n * 3 + k) * 260, cy = 30 + rnd(n * 5 + k) * 40, col = ['#ff5a5a', '#ffd040', '#7ad0ff', '#ff8ad0'][(n + k) % 4];
      if (ph < 0.5) { R(g, cx, cy + (1 - ph / 0.5) * 80, 1, 3, '#ffe0a0'); }
      else if (ph < 1.7) { const a = (ph - 0.5) / 1.2; for (let i = 0; i < 18; i++) { const an = i / 18 * Math.PI * 2, r = 26 * Math.sqrt(a); g.globalAlpha = 1 - a; px(g, cx + Math.cos(an) * r, cy + Math.sin(an) * r + a * a * 10, col); px(g, cx + Math.cos(an) * r * 0.7, cy + Math.sin(an) * r * 0.7 + a * a * 8, '#ffffff'); } g.globalAlpha = 1; }
    }
  }
  if (w === 'fog') { const fog = cached('fog', () => recolour(IMG.clouds, ['#000000', '#040a0c', '#30484e'])); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35; tileX(g, fog, -cam * 0.5 - t * 8, 96); g.globalAlpha = 0.25; tileX(g, fog, 70 - cam * 0.7 - t * 14, 120); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  if (w === 'storm' || w === 'rain') { const fog = cached('rfog', () => recolour(IMG.clouds, ['#000000', '#05080e', '#2a3a5a'])); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.18; tileX(g, fog, -cam * 0.6 - t * 10, 120); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
}
let vignette = null;
function drawLight(g, T) {
  if (!vignette) { vignette = canvas(VW, VH); const v = vignette.getContext('2d'), rg = v.createRadialGradient(VW / 2, VH * 0.55, VH * 0.35, VW / 2, VH * 0.55, VW * 0.65); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,8,0.55)'); v.fillStyle = rg; v.fillRect(0, 0, VW, VH); }
  if (T.light === 'dawn') { const gr = g.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, 'rgba(255,140,120,0.12)'); gr.addColorStop(1, 'rgba(255,200,150,0.05)'); g.fillStyle = gr; g.fillRect(0, 0, VW, VH); }
  if (T.light === 'dusk') { g.fillStyle = 'rgba(255,120,60,0.07)'; g.fillRect(0, 0, VW, VH); }
  if (T.light === 'night') g.drawImage(vignette, 0, 0);
  else { g.globalAlpha = 0.5; g.drawImage(vignette, 0, 0); g.globalAlpha = 1; }
}

// a portrait of a hero-sheet character (for the picker, dialogue boxes and the HUD): the head and shoulders
export function portraitOf(spec, key, size = 40) {
  return cached('portrait:' + (key || spec.id) + size + (OPT.smallEyes ? 'se' : ''), () => {
    const C = charOf(spec, key), c = canvas(size, size), g = c.getContext('2d');
    const P = spec.unarmed ? null : POSES[spec.pose || 'down'];
    g.save(); g.translate(Math.round(size / 2 - 16), Math.round(size * 0.18 + 4));
    drawFigure(g, C, 0, 0, 0, P ? P.fist : [24, 20], P ? P.ang : 1.2, { a: 0, wholeFace: true, blade: false });
    g.restore();
    return c;
  });
}
export function npcPortrait(look, size = 40) {
  return cached('nportrait:' + look + size, () => {
    const s = NPC_SHEETS[NPC_LOOKS[look][0]], img = npcSheet(look), c = canvas(size, size), g = c.getContext('2d');
    g.drawImage(img, 0, 0, s.w, s.h, Math.round(size / 2 - s.w / 2), 4, s.w, s.h);
    return c;
  });
}
export { HEROES };

// ---- 龍門: tower doors, field foes, chests, the party on the field
function drawTowerDoor(g, p, sx, gy, t) {
  if (p.style === 'redrock') { for (let y = 0; y < 70; y += 2) { const w = 30 - y * 0.15; R(g, sx - w / 2, gy - 70 + y, w, 2, y % 6 ? '#a85a3a' : '#8a4030'); } R(g, sx - 6, gy - 22, 12, 22, '#2a0e08'); for (let y = gy - 70; y < gy; y += 3) px(g, sx + 18, y, y % 6 ? '#c8a868' : '#8a6a3a'); }
  else if (p.style === 'watch') { R(g, sx - 22, gy - 66, 4, 66, '#4a3220'); R(g, sx + 18, gy - 66, 4, 66, '#4a3220'); R(g, sx - 26, gy - 70, 52, 6, '#6a4a2e'); for (let y = gy - 60; y < gy; y += 8) R(g, sx - 8, y, 16, 2, '#8a6234'); R(g, sx - 8, gy - 64, 2, 64, '#8a6234'); R(g, sx + 6, gy - 64, 2, 64, '#8a6234'); }
  else if (p.style === 'cave') { for (let y = 0; y < 44; y++) { const w = 46 - Math.pow(y / 44, 2) * 0 - (44 - y) * 0.2; R(g, sx - w / 2, gy - 44 + y, w, 1, y < 4 ? '#3a3a4a' : '#24243a'); } R(g, sx - 14, gy - 34, 28, 34, '#05050a'); g.globalAlpha = 0.4 + 0.2 * Math.sin(t * 2); px(g, sx - 6, gy - 12, '#b070ff'); px(g, sx + 5, gy - 20, '#b070ff'); g.globalAlpha = 1; }
  else if (p.style === 'pagoda') { const pg = PR.pagoda('#6a2418', 7, 3); g.drawImage(pg.cv, sx - Math.round(pg.cv.width / 2), gy - pg.cv.height + 2); R(g, sx - 6, gy - 16, 12, 16, '#2a0806'); }
  else if (p.style === 'falls') { R(g, sx - 30, 0, 60, gy, '#3a7ab8'); for (let i = 0; i < 24; i++) { const x = sx - 30 + rnd(i) * 60, y = ((rnd(i + 3) * 200 + t * 180) % (gy + 10)) - 10; R(g, x, y, 1, 12, i % 3 ? '#7ab8e8' : '#e8f8ff'); } g.globalAlpha = 0.4; R(g, sx - 36, gy - 10, 72, 10, '#ffffff'); g.globalAlpha = 1; }
}
const ELITE_AURA = '#ff6a3a';
function drawFoes(g, t) {
  for (const e of G.foes) {
    if (e.dead) continue;
    const sx = e.x - G.cam; if (sx < -60 || sx > VW + 60) continue;
    shadow(g, sx, e.y, 18);
    const o = { t: e.at };
    if (e.elite) o.tint = [ELITE_AURA, 0.18 + 0.12 * Math.sin(t * 6)];
    if (e.boss) {
      const C = charOf(bossSpecFor(e.boss), 'boss:' + e.boss);
      drawHuman(g, C, 'idle', Math.floor(e.at * 6) % 4, sx, e.y, e.face, o);
      if (Math.floor(t * 2) % 2) W('首領', e.x, e.y - 62, { size: 5.5, col: '#ff8070' });
      continue;
    }
    const T = ETYPES[e.type];
    if (T.kind === 'beast') drawBeast(g, T.sprite, 'run', Math.abs(e.vx) > 5 ? Math.floor(e.at * 10) : 0, sx, e.y, e.face, o);
    else drawHuman(g, charOf(GRUNTS[e.type], 'grunt:' + e.type), Math.abs(e.vx) > 8 ? 'run' : 'idle', Math.abs(e.vx) > 8 ? Math.floor(e.at * 14) % 12 : Math.floor(e.at * 6) % 4, sx, e.y, e.face, { ...o, alpha: GRUNTS[e.type].ghost ? 0.7 + 0.15 * Math.sin(t * 3) : 1 });
    if (e.elite) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35; for (let i = 0; i < 6; i++) { const a = t * 3 + i; px(g, sx + Math.cos(a) * 10, e.y - 20 + Math.sin(a * 1.3) * 18, ELITE_AURA); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (e.st === 'chase' && e.alert > 0.5 && Math.floor(t * 8) % 2) { R(g, sx - 1, e.y - 52, 2, 5, '#ff4030'); R(g, sx - 1, e.y - 46, 2, 2, '#ff4030'); }
  }
}
function drawChests(g, t) {
  for (const c of G.chests) {
    const sx = c.x - G.cam; if (sx < -20 || sx > VW + 20) continue;
    const y = c.y;
    R(g, sx - 8, y - 10, 16, 10, c.open ? '#4a2e1a' : '#7a4a20'); R(g, sx - 8, y - 10, 16, 1, '#c8903a'); R(g, sx - 8, y - 6, 16, 1, '#3a2010'); R(g, sx - 1, y - 8, 2, 3, '#ffd040');
    if (!c.open) { R(g, sx - 9, y - 14, 18, 5, '#8a5a28'); R(g, sx - 9, y - 14, 18, 1, '#e0a848'); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.25 + 0.2 * Math.sin(t * 4); R(g, sx - 10, y - 16, 20, 16, '#ffe080'); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    else R(g, sx - 9, y - 18, 18, 4, '#5a3818');
  }
}
function drawParty(g) {
  const p = G.p; if (!p) return;
  const ids = S.active.length ? S.active : ['yirui'];
  for (let i = ids.length - 1; i >= 1; i--) { // followers: where they are and how they step come from game.js updFollowers
    const f = G.fol && G.fol[i]; if (!f) continue;
    if (!f.climb) shadow(g, f.x - G.cam, f.y, 14, 0.25);
    drawHuman(g, memberC(ids[i]), f.anim, f.frame, f.x - G.cam, f.y + (f.yo || 0), f.face, { hero: true, scale: HERO_BY[ids[i]].scale || 1, t: G.time + i });
  }
  const C = memberC(ids[0]);
  shadow(g, p.x - G.cam, p.y, 18);
  if (G.safeT > 0 && Math.floor(G.safeT * 12) % 2) return;
  drawHuman(g, C, p.anim, p.frame, p.x - G.cam, p.y, p.face, { hero: true, scale: HERO_BY[ids[0]].scale || 1 });
}
import { ETYPES, GRUNTS, bossSpec as bossSpecFor } from './chars.js';
import { battle, HERO } from './battle.js';
import { STATUS } from './party.js';
import { drawBall } from './cast.js';

// ---- where to go: a glowing exit with chevrons, a bobbing arrow over the goal, a lit ladder
function drawGoal(g, q, cam, t) {
  const x = Math.round(q.x - cam), y = q.y, k = 0.5 + 0.5 * Math.sin(t * 4);
  if (x < -20 || x > VW + 20) return;
  g.globalCompositeOperation = 'lighter';
  if (q.exit) {
    const gr = g.createLinearGradient(x - 40, 0, x + 6, 0); gr.addColorStop(0, 'rgba(255,210,120,0)'); gr.addColorStop(1, `rgba(255,210,120,${0.25 + 0.2 * k})`);
    g.fillStyle = gr; g.fillRect(x - 40, y - 70, 46, 70);
    for (let i = 0; i < 3; i++) { const cx = x - 34 + i * 10 + Math.round(k * 3); g.globalAlpha = 0.5 + 0.5 * ((i + t * 2) % 3) / 3; for (let j = 0; j < 5; j++) { px(g, cx + j, y - 30 - 5 + j, '#ffe6a0'); px(g, cx + j, y - 30 + 5 - j, '#ffe6a0'); } }
    g.globalAlpha = 1;
  } else if (q.ladder) {
    g.globalAlpha = 0.25 + 0.25 * k; g.fillStyle = '#ffe080'; g.fillRect(x - 9, Math.min(y, y) - 100, 18, 100); g.globalAlpha = 1;
  } else {
    const by = y - 62 - Math.round(k * 4); g.fillStyle = '#ffe080'; for (let i = 0; i < 5; i++) g.fillRect(x - 4 + i, by + i, 9 - i * 2, 1);
  }
  g.globalCompositeOperation = 'source-over';
  W(q.label + (q.exit ? ' →' : ''), q.x - (q.exit ? 22 : 0), q.y - (q.exit ? 78 : 70), { size: 6, col: '#ffe6a0' });
}
function drawWalkers(g, cam, t) {
  const T = THEMES[G.map.theme], tint = T && T.npcTint;
  for (const w of G.walkers || []) {
    const sx = w.x - cam; if (sx < -40 || sx > VW + 40) continue;
    const Bd = w.spec.build || w.spec.civil;
    shadow(g, sx, w.y, Bd.sw * 2 + 8, 0.3);
    drawHuman(g, charOf(w.spec, w.key), 'idle', Math.floor((G.time + w.seed) * 5) % 4, sx, w.y, w.face, { t: G.time + w.seed, walk: w.st === 'walk' ? (w.walk / 22) % 1 : null, tint: tint ? [tint[0], tint[1] * 0.6] : null });
    if (w.say) W('……', w.x + w.face * 6, w.y - Bd.h - 18, { size: 5, col: '#f4e8d0' });
  }
}
// ---- one frame of the world (and, in a fight, the battle on top of it)
export function renderWorld(g) {
  const M = G.map, t = G.time, Bt = battle();
  const sh = (G.shake > 0 ? (Math.random() - 0.5) * G.shake * 2 : 0) + (Bt && Bt.shake > 0 ? (Math.random() - 0.5) * Bt.shake * 2 : 0);
  G.wtexts = [];
  const lift = Bt ? Bt.lift : 0;
  g.save(); g.translate(Math.round(sh), -lift);
  const cam = Math.round(G.cam), camY = M.kind === 'tower' ? Math.round(G.camY) : 0;
  G.camDrawn = cam; G.camYDrawn = camY;
  if (M.kind === 'tower') {
    drawTowerBack(g, M, cam, camY, t);
    drawTowerLive(g, M, -cam, -camY, t, true);
    g.drawImage(paintTower(M), -cam, -camY);
    drawTowerLive(g, M, -cam, -camY, t);
    g.save(); g.translate(0, -camY);
    if (M.exitT && M.bossT && S.flags['boss_' + M.bossT.id]) { const ex = M.exitT.x - cam; R(g, ex - 8, M.exitT.y - 26, 16, 26, '#1a0c06'); R(g, ex - 9, M.exitT.y - 28, 18, 3, '#c8a040'); if (M.floors[M.floors.length - 1].gate) { R(g, ex - 14, M.exitT.y - 40, 28, 40, '#3ab08a'); R(g, ex - 10, M.exitT.y - 34, 20, 34, '#d8a838'); } }
    W(M.dir === 'down' ? '出口' : '入口', M.entryT.x, M.entryT.y - 34, { size: 5, col: '#e8d8b0' });
    M.floorY.forEach((y, i) => W((M.dir === 'down' ? '下' + (M.floors.length - i) : i + 1) + '層', 18, y - 24, { size: 5, col: '#e8d8b0' }));
  } else {
    const T = THEMES[M.theme];
    drawBackdrop(g, T, cam, t);
    drawProps(g, M, T, cam, t);
    drawCanals(g, M, cam, t);
    drawGround(g, M, T, cam);
    for (const p of M.props || []) if (p.t === 'bridge') { const br = PR.archBridge(p.w, 22, ['#1a2232', '#2e3a50', '#4e5e7a']); g.drawImage(br.cv, Math.round(p.x - cam), GROUND - 28); }
    g.save();
  }
  if (!Bt && G.goal && !G.demo) drawGoal(g, G.goal, cam, t);
  if (!Bt || Bt.phase === 'gone') {
    drawWalkers(g, cam, t);
    drawNpcs(g, M.kind === 'tower' ? {} : THEMES[M.theme], cam, t);
    drawChests(g, t);
    drawFoes(g, t);
    drawParty(g);
  }
  g.restore();
  if (M.kind === 'tower' && M.style === 'cave' && G.p) caveDark(g, G.p.x - cam, G.p.y - camY - 20);
  if (M.kind !== 'tower') { const T = THEMES[M.theme]; drawWeather(g, T, cam, t); drawLight(g, T); }
  if (lift) { g.restore(); g.save(); g.translate(Math.round(sh), 0); const gr = g.createLinearGradient(0, VH - lift - 4, 0, VH); gr.addColorStop(0, 'rgba(10,8,8,0.2)'); gr.addColorStop(1, '#0a0806'); g.fillStyle = gr; g.fillRect(0, VH - lift - 4, VW, lift + 4); }
  if (Bt) renderBattle(g, Bt);
  g.restore();
  if (G.flash > 0) { g.fillStyle = `rgba(255,255,255,${G.flash * 0.6})`; g.fillRect(0, 0, VW, VH); }
}

// ---- the battle on the pixel buffer: the backdrop dimmed, the two lines, every blow's effect
function unitChar(u) {
  if (u.side === 'p') { const C = charOf(HERO[u.id], 'hero:' + u.id); return u.spec.blade ? { ...C, blade: u.spec.blade } : C; }
  if (u.boss) return charOf(u.spec, 'boss:' + (u.unmasked ? u.spec.id + '_u' : u.boss));
  return charOf(GRUNTS[u.type], 'grunt:' + u.type);
}
export function renderBattle(g, B) {
  // dim the field and lay a band of ground under the fighters
  g.fillStyle = `rgba(6,4,10,${0.28 + Math.min(0.45, B.dark * 0.3)})`; g.fillRect(0, 0, VW, VH);
  const gr = g.createLinearGradient(0, B.line - 30, 0, B.line + 20); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.35)'); g.fillStyle = gr; g.fillRect(0, B.line - 30, VW, 60);
  const list = B.units.filter((u) => !u.gone).sort((a, b) => a.y - b.y);
  const t = B.t;
  for (const u of list) {
    const dead = u.ko && u.side === 'e';
    if (dead) { u.dieT = (u.dieT || 0) + 1 / 60; if (u.dieT > 1.2) continue; }
    shadow(g, u.x, u.y, 18 * (u.scale || 1), dead ? 0.35 * (1 - u.dieT) : 0.35);
    const o = { t: u.at, scale: u.scale, hero: u.side === 'p', flash: u.flash > 0 };
    if (u.status.freeze) o.tint = ['#9ae8ff', 0.5];
    else if (u.status.poison) o.tint = ['#7aff5a', 0.18];
    else if (u.status.burn) o.tint = ['#ff7a30', 0.2];
    if (u.elite) o.tint = [u.elite.col, 0.2 + 0.1 * Math.sin(t * 6)];
    if (u.charge) o.tint = ['#ff3a3a', 0.25 + 0.2 * Math.sin(t * 18)];
    if (u.ghost) o.alpha = 0.72;
    if (dead) { o.rot = -Math.min(1, u.dieT * 4) * (Math.PI / 2 - 0.15); o.alpha = Math.max(0, 1.2 - u.dieT); }
    let anim = u.anim, frame = u.frame;
    if (u.ko && u.side === 'p') { anim = 'hurt'; frame = 2; o.rot = -(Math.PI / 2 - 0.15); o.alpha = 0.8; }
    else if (anim === 'idle') frame = Math.floor(u.at * 6) % 4;
    if (u.flash > 0 && !u.ko) { anim = 'hurt'; frame = 1; }
    if (u.boss && !u.ko) { // a boss's presence: his qi rising round him like flame
      const q = (u.spec && u.spec.qi) || { mid: '#ff5040', light: '#ffc0a0' };
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 14; i++) { const k = ((t * 0.9 + i / 14) % 1), a = i * 2.4; g.globalAlpha = 0.45 * (1 - k); R(g, u.x + Math.sin(a + t) * (12 - k * 6), u.y - 4 - k * 50, 2, 3, i % 3 ? q.mid : q.light); }
      g.globalAlpha = 0.12 + 0.05 * Math.sin(t * 3); g.fillStyle = q.mid; g.beginPath(); g.ellipse(Math.round(u.x), Math.round(u.y - 22), 18, 28, 0, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    if (u.victory && !u.ko) { anim = 'attack'; frame = 3; }
    if (u.kind === 'beast') drawBeast(g, u.sprite, 'run', anim === 'run' ? Math.floor(u.at * 10) : 0, u.x, u.y, u.face, o);
    else drawHuman(g, unitChar(u), anim, frame, u.x, u.y, u.face, o);
    if (u.side === 'p' && u.defend) { g.globalCompositeOperation = 'lighter'; crescent(g, u.x + 10, u.y - 22, 20, 4, 0, '#8ab0ff', 0.6, 0.6); g.globalCompositeOperation = 'source-over'; }
    if (u.status.shield) { g.globalAlpha = 0.25 + 0.1 * Math.sin(t * 4); g.strokeStyle = '#e8f0ff'; g.beginPath(); g.ellipse(Math.round(u.x), Math.round(u.y - 20), 16, 24, 0, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; }
    if (u.charge) { // gathering power: rings of light closing in
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) { const r = 40 * (1 - ((t * 1.5 + i / 3) % 1)); crescent(g, u.x, u.y - 26, r + 6, 2, i * 2.1 + t * 3, '#ff4040', 0.8, 0.9); crescent(g, u.x, u.y - 26, r + 6, 2, i * 2.1 + t * 3 + Math.PI, '#ff8040', 0.8, 0.9); }
      g.globalCompositeOperation = 'source-over';
    }
    // status pips over the head
    const sts = Object.keys(u.status).filter((k) => STATUS[k]);
    sts.slice(0, 4).forEach((k, i) => { R(g, u.x - sts.length * 3 + i * 6, u.y - 50 * (u.scale || 1), 5, 3, STATUS[k].col); });
    // the arrow over whoever is choosing
    if (B.menu && B.menu.u === u) { const b = Math.sin(t * 6) * 2; R(g, u.x - 2, u.y - 58 + b, 5, 2, '#ffe080'); R(g, u.x - 1, u.y - 56 + b, 3, 2, '#ffe080'); px(g, u.x, u.y - 54 + b, '#ffe080'); }
    if (B.targets && B.targets.includes(u)) { const b = Math.sin(t * 8) * 2; for (let i = 0; i < 4; i++) R(g, u.x - 4 + i, u.y - 60 + b + i, 9 - i * 2, 1, '#ff5a4a'); }
  }
  drawBattleFx(g, B, t);
}
function drawBattleFx(g, B, t) {
  for (const f of B.fx) {
    const k = f.t / f.life;
    if (f.k === 'spark') { const x = f.x + f.vx * f.t, y = f.y + f.vy * f.t + 260 * f.t * f.t; g.globalAlpha = 1 - k; px(g, x, y, f.col); px(g, x - f.vx * 0.01, y - f.vy * 0.01, f.col); g.globalAlpha = 1; }
    else if (f.k === 'puff') { g.globalAlpha = (1 - k) * 0.6; R(g, f.x + f.vx * f.t - 2, f.y + f.vy * f.t - 2, 5, 5, f.col); g.globalAlpha = 1; }
    else if (f.k === 'slash') { g.globalCompositeOperation = 'lighter'; crescent(g, f.x, f.y, 24, 7, f.face > 0 ? -0.1 : Math.PI + 0.1, f.col, 0.6 * (1 - k), 0.7); crescent(g, f.x, f.y, 23, 3, f.face > 0 ? -0.1 : Math.PI + 0.1, f.light, 0.9 * (1 - k), 0.7); g.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'spin') { g.globalCompositeOperation = 'lighter'; crescent(g, f.x, f.y, 34, 6, f.a * 1.2, f.col, 0.5, 0.55); crescent(g, f.x, f.y, 33, 3, f.a * 1.2, f.light, 0.9, 0.55); g.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'ball') { const kk = clamp(f.t / f.d), x = lerp(f.x0, f.x1, kk), y = lerp(f.y0, f.y1, kk) - Math.sin(Math.PI * kk) * (f.back ? 14 : 8);
      if (f.wind) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) crescent(g, x, y, 9 + i * 3, 2, t * 20 + i * 2, f.wind.mid, 0.6, 0.9); g.globalCompositeOperation = 'source-over'; }
      for (let i = 1; i < 4; i++) { g.globalAlpha = 0.25 / i; R(g, x - (f.x1 - f.x0) * 0.04 * i - 2, y - 2, 4, 4, '#ffffff'); } g.globalAlpha = 1;
      drawBall(g, x, y, f.ball || { r: 3 }, 1, null, { spin: t * 3 }); }
    else if (f.k === 'wave') { const kk = clamp(f.t / f.d), x = lerp(f.x0, f.x1, kk), Q = f.q, R0 = f.big ? 22 : 15;
      g.globalCompositeOperation = 'lighter';
      for (let i = 5; i >= 1; i--) crescent(g, x - i * 6, f.y, R0 - i * 0.6, 5, 0, i > 3 ? Q.dark : Q.mid, 0.3 * (1 - i / 6), 1.4);
      crescent(g, x, f.y, R0 + 2, 9, 0, Q.outer || Q.mid, 0.5, 1.4); crescent(g, x, f.y, R0 + 1, 5, 0, Q.light, 0.85, 1.4);
      g.globalCompositeOperation = 'source-over'; crescent(g, x, f.y, R0, 2, 0, '#ffffff', 0.95, 1.4); }
    else if (f.k === 'palm' || f.k === 'dart') { const kk = clamp(f.t / f.d), x = lerp(f.x0, f.x1, kk), y = f.y, Q = f.q, d = f.x1 > f.x0 ? 1 : -1, sc = f.k === 'palm' ? (f.big ? 2.2 : 1.3) : 0.5;
      g.globalCompositeOperation = 'lighter';
      if (f.k === 'dart') { R(g, x - 4, y, 8, 1, Q.light); px(g, x + d * 4, y, '#ffffff'); }
      else { for (let i = 4; i >= 1; i--) { g.globalAlpha = 0.18; R(g, x - d * i * 6 - 6 * sc, y - 7 * sc, 12 * sc, 14 * sc, Q.dark || Q.mid); } g.globalAlpha = 0.6; R(g, x - 5 * sc, y - 6 * sc, 10 * sc, 12 * sc, Q.outer || Q.mid); for (let i = 0; i < 4; i++) R(g, x + d * 5 * sc - (d < 0 ? 6 * sc : 0), y - 6 * sc + i * 3.2 * sc, 6 * sc, 2 * sc, Q.mid); g.globalAlpha = 0.9; R(g, x - 3 * sc, y - 4 * sc, 6 * sc, 8 * sc, Q.light); g.globalAlpha = 1; }
      g.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'fall') { const y = lerp(f.y, f.ty, clamp(k * 1.6)); if (k < 0.62) { if (f.style === 'fire') { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) R(g, f.x - 2 + Math.sin(t * 30 + i), y - i * 2, 4, 3, i < 2 ? '#ffe060' : i < 4 ? '#ff8020' : '#ff3010'); g.globalCompositeOperation = 'source-over'; } else for (let i = 0; i < 16; i++) { const w = Math.max(0, 2 - Math.floor(i / 6)); R(g, f.x - w, y - i, w * 2 + 1, 1, i < 3 ? '#ffffff' : i % 3 ? '#bff0ff' : '#7ad0f0'); } }
      else { g.globalAlpha = 1 - k; R(g, f.x - 6, f.ty - 2, 12, 3, f.style === 'fire' ? '#ff8030' : '#e8faff'); g.globalAlpha = 1; } }
    else if (f.k === 'ring') { const r = 8 + k * 70; g.globalAlpha = 1 - k; g.strokeStyle = f.col; g.lineWidth = 2; g.beginPath(); g.ellipse(Math.round(f.x), Math.round(f.y), r, r * 0.5, 0, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; g.lineWidth = 1; }
    else if (f.k === 'aura') { for (let i = 0; i < 10; i++) { const a = t * 4 + i * 0.63, r = 16 - k * 10; px(g, f.x + Math.cos(a) * r, f.y - 20 + Math.sin(a) * r * 0.6 - k * 14, f.col); } }
    else if (f.k === 'gather') { const u = f.u; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + t, r = 40 * (1 - k); px(g, u.x + Math.cos(a) * r, u.y - 26 + Math.sin(a) * r * 0.7, f.col); } }
    else if (f.k === 'combo') { g.globalCompositeOperation = 'lighter'; const a = 1 - k; for (let i = 0; i < 3; i++) { crescent(g, f.x + k * 120, f.y, 40 + i * 10, 8, 0, i % 2 ? f.q2.mid : f.q1.mid, 0.6 * a, 1.3); } crescent(g, f.x + k * 120, f.y, 44, 4, 0, '#ffffff', 0.9 * a, 1.3); g.globalAlpha = 0.3 * a; R(g, 0, f.y - 3, VW, 6, '#ffffff'); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'ultwave') { const Q = f.q, a = 1 - k; g.globalCompositeOperation = 'lighter';
      if (f.all) { const x = f.x - k * 360; for (let i = 0; i < 4; i++) { g.globalAlpha = 0.45 * a; R(g, x - i * 10, f.y - 40 + i * 4, 14, 70 - i * 8, i ? Q.mid : Q.light); } g.globalAlpha = 0.18 * a; R(g, 0, 0, VW, VH, Q.mid); }
      else { const x = lerp(f.x, f.tx, clamp(k * 2)); for (let i = 0; i < 3; i++) crescent(g, x, f.y, 26 + i * 6, 8, Math.PI, i ? Q.mid : Q.light, 0.7 * a, 1.2); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  }
}
export { FH };
