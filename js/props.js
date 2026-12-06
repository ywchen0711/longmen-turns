// Pieces of the scenery drawn in code, in the pixel style of the packs: lanterns, banners, stalls, boats, plum trees,
// bamboo, willows, palisades, gates, bridges, pagodas and city walls. Static pieces are built once into canvases.
import { canvas, R, px, rng, shade, mix, clamp, pline } from './util.js';
import { cached, paintRoof } from './art.js';

// ---- a red paper lantern (animated sway + glow, drawn each frame)
export function lantern(g, x, y, t, col = '#d8282a', lit = 1, sz = 1) {
  const sw = Math.round(Math.sin(t * 1.7 + x * 0.05) * 1.2);
  const w = 7 * sz, h = 9 * sz;
  R(g, x, y, 1, 3, '#2a1a10');
  const cx = x + sw, cy = y + 3;
  if (lit > 0) {
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.18 * lit;
    const rg = g.createRadialGradient(cx, cy + h / 2, 1, cx, cy + h / 2, 16 * sz);
    rg.addColorStop(0, '#ffb060'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(cx - 18 * sz, cy - 12, 36 * sz, 40 * sz);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  R(g, cx - Math.floor(w / 2), cy + 1, w, h - 2, col);
  R(g, cx - Math.floor(w / 2) + 1, cy, w - 2, h, col);
  R(g, cx - 1, cy + 1, 2, h - 2, lit > 0 ? '#ffd08a' : shade(col, 0.3));
  R(g, cx - Math.floor(w / 2) + 1, cy + 3, w - 2, 1, shade(col, -0.35));
  R(g, cx - 2, cy - 1, 4, 1, '#2a1a10'); R(g, cx - 2, cy + h, 4, 1, '#2a1a10');
  R(g, cx, cy + h + 1, 1, 3, '#e8c040');
}
// a string of lanterns hung between two points
export function lanternString(g, x0, x1, y, t, n, col) {
  for (let i = 0; i <= 20; i++) { const k = i / 20, xx = x0 + (x1 - x0) * k, yy = y + Math.sin(k * Math.PI) * 10; px(g, xx, yy, '#2a1a10'); }
  for (let i = 1; i < n; i++) { const k = i / n; lantern(g, Math.round(x0 + (x1 - x0) * k), Math.round(y + Math.sin(k * Math.PI) * 10), t + i, col, 1); }
}
// a vertical cloth banner on a pole (the character is drawn on top by the UI at screen resolution)
export function banner(g, x, groundY, t, cloth = '#e8dcc0', edge = '#a01a1a', h = 64) {
  R(g, x, groundY - h - 6, 2, h + 6, '#3a2616'); R(g, x - 1, groundY - h - 8, 4, 2, '#5a3a20');
  R(g, x + 2, groundY - h - 4, 14, 1, '#3a2616');
  for (let i = 0; i < 26; i++) {
    const w = Math.round(Math.sin(t * 2.4 + i * 0.35) * clamp(i / 10) * 1.6);
    R(g, x + 3 + w, groundY - h - 3 + i, 12, 1, i % 26 === 25 ? edge : cloth);
    px(g, x + 3 + w, groundY - h - 3 + i, edge); px(g, x + 14 + w, groundY - h - 3 + i, edge);
  }
  return { x: x + 9, y: groundY - h + 10 };
}
// a waving pennant on a pole (stronghold, frontier)
export function flag(g, x, groundY, t, col = '#1a1a1a', h = 70) {
  R(g, x, groundY - h, 2, h, '#3a2616');
  for (let i = 0; i < 18; i++) { const yy = groundY - h + 2 + Math.round(Math.sin(t * 4 + i * 0.5) * 1.5 * (i / 18)); R(g, x + 2 + i, yy, 1, 12 - Math.floor(i / 4), col); }
  return { x: x + 10, y: groundY - h + 8 };
}
// a torch with flickering fire
export function torch(g, x, y, t) {
  R(g, x - 1, y, 3, 22, '#3a2616'); R(g, x - 2, y - 2, 5, 3, '#5a4030');
  const f = Math.sin(t * 18 + x) * 1.2;
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.22;
  const rg = g.createRadialGradient(x, y - 6, 1, x, y - 6, 26); rg.addColorStop(0, '#ff9a30'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(x - 28, y - 34, 56, 56);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  R(g, x - 2, y - 6 + f * 0.3, 5, 5, '#e85010'); R(g, x - 1, y - 9 + f, 3, 6, '#ff9a20'); R(g, x, y - 11 + f, 1, 4, '#ffe080');
}

// ---- static pieces (cached canvases); each returns { cv, ax, ay } with its foot point
export function stall(cloth = '#b02a2a', cloth2 = '#e8d8b8', goods = 'veg', seed = 1) {
  return cached('stall' + cloth + cloth2 + goods + seed, () => {
    const c = canvas(64, 52), g = c.getContext('2d'), r = rng(seed);
    R(g, 4, 14, 2, 38, '#3a2616'); R(g, 58, 14, 2, 38, '#3a2616');
    for (let x = 0; x < 64; x++) { const s = Math.floor(x / 8) % 2 ? cloth : cloth2; const sag = Math.round(Math.sin((x % 16) / 16 * Math.PI) * 2); R(g, x, 8, 1, 7 + sag, s); px(g, x, 15 + sag, shade(s, -0.4)); }
    R(g, 0, 7, 64, 1, shade(cloth, -0.5));
    R(g, 2, 34, 60, 4, '#6a4a2a'); R(g, 2, 34, 60, 1, '#9a7448'); R(g, 6, 38, 52, 14, '#3e2a18'); R(g, 6, 38, 52, 1, '#2a1a10');
    const cols = goods === 'veg' ? ['#5aa040', '#e0a030', '#c03a2a', '#8ac050'] : goods === 'cloth' ? ['#3a6ac0', '#c04a8a', '#e0c060', '#4aa08a'] : goods === 'pots' ? ['#8a6a4a', '#6a8a9a', '#a07a5a', '#4a4a5a'] : ['#e8d080', '#d8a050', '#f0e0b0', '#c08040'];
    for (let x = 6; x < 58; x += 5) { const cc = cols[Math.floor(r() * cols.length)], h = 2 + Math.floor(r() * 4); R(g, x, 34 - h, 4, h, cc); px(g, x + 1, 34 - h, shade(cc, 0.4)); }
    return { cv: c, ax: 32, ay: 52 };
  });
}
export function boat(len = 70, seed = 1) {
  return cached('boat' + len + seed, () => {
    const c = canvas(len + 10, 40), g = c.getContext('2d');
    for (let x = 0; x < len; x++) { const k = x / len, curve = Math.round(Math.pow(Math.abs(k - 0.5) * 2, 3) * 7); R(g, x + 5, 26 - curve, 1, 10 + curve - Math.round(curve * 0.6), x % 7 === 0 ? '#3a2414' : '#5a3a20'); px(g, x + 5, 26 - curve, '#8a6038'); }
    // the woven awning (烏篷)
    for (let x = Math.round(len * 0.3); x < len * 0.72; x++) { const k = (x - len * 0.3) / (len * 0.42), h = Math.round(Math.sin(k * Math.PI) * 11); R(g, x + 5, 25 - h, 1, h, (x % 3) ? '#1e1e24' : '#34343c'); }
    R(g, Math.round(len * 0.85) + 5, 4, 1, 22, '#3a2616');   // the pole
    return { cv: c, ax: Math.round(len / 2) + 5, ay: 34 };
  });
}
export function netRack(seed = 1) {
  return cached('net' + seed, () => {
    const c = canvas(60, 60), g = c.getContext('2d');
    R(g, 4, 6, 2, 54, '#3a2616'); R(g, 54, 6, 2, 54, '#3a2616'); R(g, 2, 6, 56, 2, '#4a3220');
    for (let y = 8; y < 44; y += 3) for (let x = 6; x < 54; x += 3) { const sag = Math.round(Math.sin((x - 6) / 48 * Math.PI) * 4); px(g, x, y + sag, 'rgba(200,190,160,0.8)'); px(g, x + 1, y + 1 + sag, 'rgba(160,150,120,0.6)'); }
    return { cv: c, ax: 30, ay: 60 };
  });
}
// a plum tree: dark crooked branches and red-pink blossoms (snow on the branches if asked)
export function plumTree(seed = 1, snow = false, bloom = '#e83a5a') {
  return cached('plum' + seed + snow + bloom, () => {
    const c = canvas(90, 100), g = c.getContext('2d'), r = rng(seed), tips = [];
    const branch = (x, y, ang, len, w, d) => {
      let cx = x, cy = y;
      for (let i = 0; i < len; i++) {
        ang += (r() - 0.5) * 0.5; cx += Math.cos(ang); cy += Math.sin(ang);
        R(g, cx, cy, w, w, '#2a1a14'); if (w > 1) px(g, cx, cy, '#4a3024');
        if (snow && r() < 0.4 && w <= 2) px(g, cx, cy - 1, '#f4f8ff');
      }
      tips.push([cx, cy]);
      if (d > 0) { branch(cx, cy, ang - 0.5 - r() * 0.4, len * 0.7, Math.max(1, w - 1), d - 1); branch(cx, cy, ang + 0.4 + r() * 0.4, len * 0.65, Math.max(1, w - 1), d - 1); }
    };
    branch(45, 99, -Math.PI / 2, 26, 4, 3);
    for (const [x, y] of tips) for (let i = 0; i < 9; i++) { const bx = x + (r() - 0.5) * 12, by = y + (r() - 0.5) * 10; px(g, bx, by, bloom); if (r() < 0.4) px(g, bx + 1, by, shade(bloom, 0.4)); }
    return { cv: c, ax: 45, ay: 100 };
  });
}
export function bamboo(seed = 1, h = 120, col = '#4a8a4a') {
  return cached('bamboo' + seed + h + col, () => {
    const c = canvas(56, h), g = c.getContext('2d'), r = rng(seed);
    for (let s = 0; s < 6; s++) {
      const x0 = 6 + s * 8 + Math.round(r() * 4), lean = (r() - 0.5) * 0.18, cc = mix(col, '#1e3a22', r() * 0.55), top = 4 + r() * 24;
      for (let y = h; y > top; y--) {
        const x = x0 + (h - y) * lean, node = (h - y) % 13 === 0;
        R(g, x, y, 3, 1, node ? shade(cc, -0.45) : cc); px(g, x, y, shade(cc, 0.3)); px(g, x + 2, y, shade(cc, -0.25));
        if (node) R(g, x - 1, y, 5, 1, shade(cc, -0.3));
      }
      for (let k = 0; k < 7; k++) { // sprays of narrow leaves
        const yy = top + 4 + r() * (h * 0.55), xx = x0 + (h - yy) * lean + 1, dir = k % 2 ? 1 : -1;
        for (let l = 0; l < 3; l++) for (let i = 0; i < 8; i++) px(g, xx + dir * i, yy + i * (0.25 + l * 0.22) + l, i < 2 ? cc : shade(col, 0.1 + l * 0.08));
      }
    }
    return { cv: c, ax: 28, ay: h };
  });
}
export function willow(seed = 1, col = '#5a8a3a') {
  return cached('willow' + seed + col, () => {
    const c = canvas(100, 110), g = c.getContext('2d'), r = rng(seed);
    for (let y = 110; y > 40; y--) R(g, 46 + Math.sin(y * 0.08) * 2, y, 5, 1, '#3a2a1c');
    for (let i = 0; i < 40; i++) {
      const x0 = 20 + r() * 60, y0 = 30 + r() * 20, L = 30 + r() * 40;
      for (let k = 0; k < L; k++) px(g, x0 + Math.sin(k * 0.08 + i) * 2, y0 + k, k % 4 ? col : shade(col, 0.25));
    }
    for (let i = 0; i < 60; i++) R(g, 22 + r() * 56, 26 + r() * 22, 3, 2, shade(col, -0.2 + r() * 0.3));
    return { cv: c, ax: 48, ay: 110 };
  });
}
export function palisade(w = 64, col = '#4a3220') {
  return cached('pal' + w + col, () => {
    const c = canvas(w, 60), g = c.getContext('2d');
    for (let x = 0; x < w; x += 6) { const h = 50 + (x * 7) % 8; R(g, x, 60 - h, 5, h, col); R(g, x, 60 - h, 1, h, shade(col, 0.2)); px(g, x + 2, 60 - h - 1, col); px(g, x + 1, 60 - h, shade(col, 0.3)); }
    R(g, 0, 22, w, 3, shade(col, -0.3)); R(g, 0, 44, w, 3, shade(col, -0.3));
    return { cv: c, ax: 0, ay: 60 };
  });
}
// a 牌坊 gate over the road: three bays on four posts, a high roof over the middle and lower ones over the sides;
// the plaque text is drawn by the UI
export function paifang(roof, post = '#a0201c', w = 132, snow = null) {
  return cached('pf' + JSON.stringify(roof) + post + w + snow, () => {
    const h = 112, c = canvas(w + 24, h + 30), g = c.getContext('2d'), x0 = 12, H = h + 30;
    const P = [x0 + 2, x0 + 36, x0 + w - 42, x0 + w - 8];
    for (const [i, x] of P.entries()) {
      const top = i === 1 || i === 2 ? 30 : 58;
      R(g, x, top, 6, H - top - 6, post); R(g, x + 1, top, 2, H - top - 6, shade(post, 0.25)); R(g, x + 5, top, 1, H - top - 6, shade(post, -0.3));
      R(g, x - 3, H - 10, 12, 10, '#5a5a62'); R(g, x - 3, H - 10, 12, 1, '#8a8a96'); R(g, x - 2, H - 16, 10, 6, '#4a4a52');
    }
    // beams: the middle bay high, the side bays low
    R(g, P[1], 44, P[2] - P[1] + 6, 5, post); R(g, P[1], 44, P[2] - P[1] + 6, 1, shade(post, 0.3)); R(g, P[1], 66, P[2] - P[1] + 6, 4, post);
    R(g, P[0], 70, P[1] - P[0] + 6, 4, post); R(g, P[2], 70, P[3] - P[2] + 6, 4, post); R(g, P[0], 84, P[1] - P[0] + 6, 3, post); R(g, P[2], 84, P[3] - P[2] + 6, 3, post);
    for (const xa of [P[0] + 8, P[2] + 8]) { R(g, xa, 75, P[1] - P[0] - 10, 8, '#2a3a5a'); R(g, xa + 2, 77, P[1] - P[0] - 14, 4, '#3a5a7a'); }
    const pw = P[2] - P[1] - 6;
    R(g, P[1] + 6, 49, pw, 17, '#1e1610'); R(g, P[1] + 7, 50, pw - 2, 15, '#3a2414'); R(g, P[1] + 6, 49, pw, 1, '#d8b040'); R(g, P[1] + 6, 65, pw, 1, '#d8b040');
    paintRoof(g, P[1] - 14, P[2] - P[1] + 34, 44, 24, { ...roof, curl: 7, snow }, 7);
    paintRoof(g, P[0] - 10, P[1] - P[0] + 22, 70, 14, { ...roof, curl: 5, snow }, 8);
    paintRoof(g, P[2] - 6, P[3] - P[2] + 22, 70, 14, { ...roof, curl: 5, snow }, 9);
    return { cv: c, ax: Math.round((w + 24) / 2), ay: H, plaque: [Math.round((P[1] + P[2] + 6) / 2), 57] };
  });
}
// a stone arch bridge (the walkable top follows the arch: see the map's ground points)
export function archBridge(w = 120, rise = 22, stone = ['#3a3e48', '#5a606e', '#8a90a0']) {
  return cached('bridge' + w + rise + stone.join(), () => {
    const c = canvas(w, rise + 46), g = c.getContext('2d'), [d, m, l] = stone;
    for (let x = 0; x < w; x++) {
      const k = x / (w - 1), top = Math.round(rise * (1 - Math.pow(2 * k - 1, 2)));
      const archR = w * 0.32, ax = Math.abs(x - w / 2), archTop = ax < archR ? Math.round(Math.sqrt(archR * archR - ax * ax) * 0.95) : 0;
      const yTop = rise - top + 6, yBot = rise + 46 - archTop;
      for (let y = yTop; y < yBot; y++) { const row = Math.floor((y - yTop) / 5), brick = Math.floor((x + (row % 2) * 4) / 8); g.fillStyle = (y - yTop) % 5 === 4 || (x + (row % 2) * 4) % 8 === 0 ? d : (brick * 7 + row * 3) % 5 === 0 ? l : m; g.fillRect(x, y, 1, 1); }
      R(g, x, yTop, 1, 2, l); R(g, x, yTop - 4, 1, 1, d); if (x % 10 < 2) R(g, x, yTop - 4, 1, 4, m);   // the railing
      if (archTop > 0) px(g, x, yBot, l);
    }
    return { cv: c, ax: 0, ay: rise + 46 };
  });
}
// distant silhouettes: a pagoda, a gate tower on a city wall
export function pagoda(col = '#1e2230', floors = 5, seed = 1) {
  return cached('pagoda' + col + floors + seed, () => {
    const W = 44, c = canvas(W, floors * 14 + 24), g = c.getContext('2d'), H = c.height;
    for (let f = 0; f < floors; f++) {
      const y = H - 8 - f * 14, w = 26 - f * 3;
      R(g, W / 2 - w / 2 + 3, y - 10, w - 6, 10, col);
      for (let x = -w / 2 - 4; x <= w / 2 + 4; x++) { const up = Math.abs(x) > w / 2 ? Math.abs(x) - w / 2 : 0; R(g, W / 2 + x, y - 13 - up * 0.7, 1, 3, col); }
      if (f % 1 === 0) { px(g, W / 2 - 2, y - 6, '#ffd890'); }
    }
    R(g, W / 2 - 1, 0, 2, H - floors * 14 - 4, col);
    R(g, W / 2 - 8, H - 8, 16, 8, col);
    return { cv: c, ax: W / 2, ay: H };
  });
}
export function cityWall(w, col = '#3a3a44', top = '#5a5a66', h = 60) {
  return cached('wall' + w + col + top + h, () => {
    const c = canvas(w, h + 8), g = c.getContext('2d');
    R(g, 0, 8, w, h, col);
    for (let y = 12; y < h + 8; y += 6) for (let x = (y / 6) % 2 ? 0 : 6; x < w; x += 12) R(g, x, y, 1, 6, shade(col, -0.25));
    for (let y = 12; y < h + 8; y += 6) R(g, 0, y, w, 1, shade(col, -0.2));
    for (let x = 0; x < w; x += 10) R(g, x, 0, 6, 8, top);
    R(g, 0, 8, w, 2, top);
    return { cv: c, ax: 0, ay: h + 8 };
  });
}
export function gateTower(roof, wallCol = '#3a3a44', body = '#7a2018', w = 150) {
  return cached('gt' + JSON.stringify(roof) + wallCol + body + w, () => {
    const c = canvas(w + 30, 170), g = c.getContext('2d'), x0 = 15;
    R(g, x0, 90, w, 80, wallCol);
    for (let y = 94; y < 170; y += 6) R(g, x0, y, w, 1, shade(wallCol, -0.2));
    for (let y = 94; y < 170; y += 12) for (let x = x0; x < x0 + w; x += 14) R(g, x + ((y / 12) % 2) * 7, y, 1, 6, shade(wallCol, -0.25));
    // the gateway
    const gw = 40, gx = x0 + w / 2 - gw / 2;
    R(g, gx, 120, gw, 50, '#0c0a0e');
    for (let x = 0; x < gw; x++) { const k = (x - gw / 2) / (gw / 2), t = Math.round(Math.sqrt(Math.max(0, 1 - k * k)) * 14); R(g, gx + x, 120 - t, 1, t, '#0c0a0e'); }
    // the tower's hall: red posts under two roofs
    R(g, x0 + 18, 56, w - 36, 34, body);
    for (let x = x0 + 22; x < x0 + w - 20; x += 16) { R(g, x, 56, 3, 34, shade(body, -0.35)); R(g, x + 6, 64, 6, 10, '#ffcf80'); }
    paintRoof(g, x0 + 4, w - 8, 58, 18, { ...roof, curl: 6 }, 3);
    R(g, x0 + 30, 24, w - 60, 20, body);
    paintRoof(g, x0 + 18, w - 36, 28, 22, { ...roof, curl: 7 }, 5);
    return { cv: c, ax: Math.round((w + 30) / 2), ay: 170 };
  });
}
// a temple hall front: red walls, big doors, a glazed roof (the plaque is drawn by the UI)
export function templeHall(roof, wall = '#8a2a1e', w = 200) {
  return cached('th' + JSON.stringify(roof) + wall + w, () => {
    const c = canvas(w + 30, 150), g = c.getContext('2d'), x0 = 15;
    R(g, x0, 64, w, 86, wall);
    for (let x = x0; x < x0 + w; x += 4) px(g, x, 64 + (x * 7) % 80, shade(wall, -0.2));
    for (const x of [x0 + 8, x0 + w - 14, x0 + w / 2 - 40, x0 + w / 2 + 34]) { R(g, x, 64, 6, 86, shade(wall, 0.15)); R(g, x, 64, 1, 86, shade(wall, 0.35)); }
    R(g, x0 + w / 2 - 28, 92, 56, 58, '#4a1a10'); R(g, x0 + w / 2 - 1, 92, 2, 58, '#2a0c08');
    for (let y = 98; y < 150; y += 8) for (let x = x0 + w / 2 - 24; x < x0 + w / 2 + 24; x += 8) px(g, x + 3, y, '#d8a040');
    R(g, x0 + 20, 100, 24, 28, '#2a1a14'); R(g, x0 + w - 44, 100, 24, 28, '#2a1a14');
    for (let i = 0; i < 6; i++) { R(g, x0 + 21 + i * 4, 100, 1, 28, '#6a4a2a'); R(g, x0 + w - 43 + i * 4, 100, 1, 28, '#6a4a2a'); }
    R(g, x0 + w / 2 - 26, 70, 52, 16, '#1e1610'); R(g, x0 + w / 2 - 25, 71, 50, 14, '#2a2014'); R(g, x0 + w / 2 - 26, 70, 52, 1, '#e0b848');
    R(g, x0 - 4, 146, w + 8, 4, '#6a6a72'); R(g, x0 - 4, 146, w + 8, 1, '#9a9aa6');
    paintRoof(g, 0, w + 30, 66, 40, { ...roof, curl: 8, pearl: roof.pearl }, 9);
    return { cv: c, ax: Math.round((w + 30) / 2), ay: 150, plaque: [Math.round((w + 30) / 2), 78] };
  });
}
// a watchtower of wood (frontier, stronghold)
export function watchtower(roof, wood = '#4a3220') {
  return cached('wt' + JSON.stringify(roof) + wood, () => {
    const c = canvas(60, 140), g = c.getContext('2d');
    for (const x of [10, 46]) { R(g, x, 40, 4, 100, wood); R(g, x, 40, 1, 100, shade(wood, 0.25)); }
    for (let y = 60; y < 140; y += 26) { pline(g, 12, y, 48, y + 22, wood); pline(g, 48, y, 12, y + 22, wood); }
    R(g, 6, 38, 48, 4, shade(wood, 0.1)); R(g, 6, 28, 2, 12, wood); R(g, 52, 28, 2, 12, wood); R(g, 6, 28, 48, 2, wood);
    paintRoof(g, 0, 60, 26, 14, { ...roof, curl: 4 }, 2);
    return { cv: c, ax: 30, ay: 140 };
  });
}
// the master's grave: a mound and a stone
export function graveMound() {
  return cached('mound', () => {
    const c = canvas(60, 34), g = c.getContext('2d');
    for (let x = 0; x < 60; x++) { const h = Math.round(Math.sqrt(Math.max(0, 1 - Math.pow((x - 30) / 30, 2))) * 14); R(g, x, 34 - h, 1, h, x % 5 ? '#4a3e30' : '#3a3024'); px(g, x, 34 - h, '#6a8a4a'); }
    R(g, 24, 4, 12, 26, '#6a6a72'); R(g, 24, 4, 12, 1, '#9a9aa6'); R(g, 23, 5, 1, 25, '#4a4a52'); R(g, 36, 5, 1, 25, '#4a4a52');
    R(g, 20, 28, 20, 4, '#5a5a62');
    return { cv: c, ax: 30, ay: 34 };
  });
}
