// The high-density candidates (gallery_hd.html): the same people at about twice the pixel detail, drawn procedurally in
// code at native resolution (nothing is upscaled). Each part (cape, limbs, skirt, torso, head, hat, props) is painted
// flat on its own layer, shaded by its span (back side dark, front edge lit, a top highlight), given a selective dark
// outline and laid on the figure, so parts separate the way hand-pixelled sprites do. Facing right.
import { canvas, shade, mix, clamp, lerp } from './util.js';

export const HW = 100, HH = 136, FY = 130, CX = 46;
const OUTC = '#140c10';
const hexN = (c) => parseInt(c.slice(1), 16);
const ramp = (c) => [shade(c, 0.45), shade(c, 0.2), c, shade(c, -0.3)];
const SK = { fair: '#f4c8a4', warm: '#e8aa7c', tan: '#c88a5a' };
const HAIRC = { black: '#2a2630', grey: '#9a9aa4', white: '#e8e8ec', brown: '#5a4434' };

// ---- a layer: draw flat, shade by span, outline, composite
const L = canvas(HW, HH), LG = L.getContext('2d');
function px(g, x, y, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function poly(g, pts, c) { // filled polygon on whole pixels (scanline, even-odd)
  const ys = pts.map((p) => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  g.fillStyle = c;
  for (let y = y0; y <= y1; y++) {
    const yc = y + 0.5, xs = [];
    for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + (yc - ay) * (bx - ax) / (by - ay)); }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.round(xs[i]), b = Math.round(xs[i + 1]); if (b > a) g.fillRect(a, y, b - a, 1); }
  }
}
function ell(g, cx, cy, rx, ry, c) { g.fillStyle = c; for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.5)) ** 2))); g.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } }
function thick(g, x0, y0, x1, y1, w, c) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1; g.fillStyle = c; for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n); g.fillRect(Math.round(x - w / 2), Math.round(y - w / 2), w, w); } }
function line(g, x0, y0, x1, y1, c) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) + 1; for (let i = 0; i <= n; i++) px(g, lerp(x0, x1, i / n), lerp(y0, y1, i / n), c); }
// shade the layer: pixels of the marker colour get the ramp by where they sit in their row's span
function shadeLayer(rp, opt = {}) {
  const d = LG.getImageData(0, 0, HW, HH), p = d.data, m = hexN(rp[2]), cols = rp.map((c) => { const n = hexN(c); return [n >> 16, (n >> 8) & 255, n & 255]; });
  let top = HH; for (let y = 0; y < HH && top === HH; y++) for (let x = 0; x < HW; x++) if (p[(y * HW + x) * 4 + 3]) { top = y; break; }
  for (let y = 0; y < HH; y++) {
    let x0 = -1, x1 = -1; for (let x = 0; x < HW; x++) if (p[(y * HW + x) * 4 + 3]) { if (x0 < 0) x0 = x; x1 = x; }
    if (x0 < 0) continue;
    const span = x1 - x0 + 1;
    for (let x = x0; x <= x1; x++) { const i = (y * HW + x) * 4; if (!p[i + 3] || ((p[i] << 16) | (p[i + 1] << 8) | p[i + 2]) !== m) continue;
      const rel = (x - x0) / span; let k = 2;
      if (rel < (opt.dark || 0.28)) k = 3; else if (x >= x1 - (opt.lit || 1)) k = 1;
      if (y - top < 2 && rel > 0.45 && k !== 3) k = 0;
      p[i] = cols[k][0]; p[i + 1] = cols[k][1]; p[i + 2] = cols[k][2]; }
  }
  LG.putImageData(d, 0, 0);
}
function outlineLayer() { // a dark outline taking a little of the colour it borders
  const d = LG.getImageData(0, 0, HW, HH), p = d.data, out = new Uint8ClampedArray(p), O = [0x14, 0x0c, 0x10];
  for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
    const i = (y * HW + x) * 4; if (p[i + 3]) continue;
    let n = -1; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= HW || Y >= HH) continue; const j = (Y * HW + X) * 4; if (p[j + 3]) { n = j; break; } }
    if (n < 0) continue;
    out[i] = Math.round(O[0] * 0.75 + p[n] * 0.25 * 0.5); out[i + 1] = Math.round(O[1] * 0.75 + p[n + 1] * 0.25 * 0.5); out[i + 2] = Math.round(O[2] * 0.75 + p[n + 2] * 0.25 * 0.5); out[i + 3] = 255;
  }
  d.data.set(out); LG.putImageData(d, 0, 0);
}
function part(g, draw, rp, detail, opt) { LG.clearRect(0, 0, HW, HH); draw(LG, rp ? rp[2] : null); if (rp) shadeLayer(rp, opt); if (detail) detail(LG); if (!opt || opt.outline !== false) outlineLayer(); g.drawImage(L, 0, 0); }

// ---- heads (22 x 22 or so), facing right three-quarters
function drawHead(g, D, hx, hy, t) {
  const sk = ramp(SK[D.skin || 'warm']), hr = ramp(D.hairC || HAIRC.black), hair = D.hair || 'knot';
  // what hangs behind: long hair, ponytail, braids
  if (hair === 'long' || hair === 'ladylong') part(g, (q, c) => { poly(q, [[hx - 10, hy - 6], [hx - 3, hy - 8], [hx - 3, hy + 10 + (D.hairLen || 14)], [hx - 11, hy + 8 + (D.hairLen || 14)]], c); }, hr, (q) => { for (let i = 0; i < 3; i++) line(q, hx - 9 + i * 2, hy - 2, hx - 10 + i * 2, hy + 8 + (D.hairLen || 14), hr[3]); });
  if (hair === 'pony') part(g, (q, c) => { const sw = Math.sin(t * 3) * 1.2; poly(q, [[hx - 7, hy - 10], [hx - 3, hy - 11], [hx - 12 + sw, hy + 6], [hx - 16 + sw, hy + 4]], c); }, hr, null);
  // the head: skull, jaw to the chin at the front, ear
  part(g, (q, c) => { ell(q, hx, hy, 9, 10, c); poly(q, [[hx - 2, hy + 4], [hx + 9, hy + 2], [hx + 9, hy + 6], [hx + 5, hy + 10], [hx, hy + 11], [hx - 5, hy + 8]], c); R(q, hx + 9, hy + 1, 2, 3, c); R(q, hx - 3, hy + 9, 6, 5, c); }, sk, (q) => {
    // ear
    R(q, hx - 4, hy, 3, 5, sk[3]); R(q, hx - 3, hy + 1, 1, 3, sk[1]);
    // eyes: the near eye with a white, an iris and a glint; the far eye a sliver at the profile
    const ey = hy + 1 + (D.eyeY || 0);
    R(q, hx + 3, ey - 2, 4, 1, D.old ? hr[1] : '#2a1a14');                 // the brow
    if (D.kid) { R(q, hx + 3, ey, 3, 3, '#ffffff'); R(q, hx + 4, ey, 2, 3, '#2a1a24'); px(q, hx + 4, ey, '#ffffff'); }
    else if (D.closed) { R(q, hx + 3, ey + 1, 3, 1, '#3a2018'); }
    else { R(q, hx + 3, ey, 3, 2, '#ffffff'); R(q, hx + 4, ey, 2, 2, D.eyeC || '#2a1a24'); px(q, hx + 4, ey, '#ffffff'); R(q, hx + 3, ey - 1, 3, 1, '#3a2018'); }
    R(q, hx + 8, ey, 1, 2, '#2a1a24'); px(q, hx + 8, ey - 2, D.old ? hr[1] : '#2a1a14');
    // nose and mouth
    px(q, hx + 10, hy + 3, sk[3]); px(q, hx + 9, hy + 4, sk[3]);
    const my = hy + 7;
    if (D.mouth === 'smile') { R(q, hx + 5, my, 3, 1, '#7a2a1a'); px(q, hx + 4, my - 1, '#7a2a1a'); px(q, hx + 8, my - 1, '#7a2a1a'); }
    else if (D.mouth === 'frown') { R(q, hx + 5, my, 3, 1, '#5a2a1a'); px(q, hx + 4, my + 1, '#5a2a1a'); }
    else if (D.lips) { R(q, hx + 5, my, 3, 1, D.lips); px(q, hx + 6, my + 1, shade(D.lips, -0.3)); }
    else R(q, hx + 5, my, 3, 1, '#8a3a2a');
    if (D.blush) { R(q, hx + 3, hy + 4, 2, 1, D.blush); }
    if (D.old) { px(q, hx + 2, ey + 3, sk[3]); px(q, hx + 7, my + 2, sk[3]); line(q, hx + 2, ey - 3, hx + 6, ey - 3, sk[3]); }
    if (D.scar) line(q, hx + 2, hy - 3, hx + 6, hy + 5, '#b04040');
  });
  // hair on the head
  const crown = (q, c) => { poly(q, [[hx - 9, hy + 1], [hx - 9, hy - 5], [hx - 5, hy - 10], [hx + 1, hy - 11], [hx + 7, hy - 9], [hx + 10, hy - 4], [hx + 9, hy - 2], [hx + 4, hy - 5], [hx - 1, hy - 4], [hx - 3, hy + 2], [hx - 6, hy + 4]], c); };
  const strands = (q) => { for (let i = 0; i < 5; i++) line(q, hx - 6 + i * 3, hy - 9 + (i % 2), hx - 8 + i * 3, hy - 3 + (i % 2), hr[3]); line(q, hx - 2, hy - 10, hx + 6, hy - 9, hr[0]); };
  if (hair === 'bald') part(g, () => {}, null, (q) => { R(q, hx + 1, hy - 8, 4, 1, sk[0]); px(q, hx + 2, hy - 7, '#ffffff'); R(q, hx - 7, hy - 4, 2, 4, sk[3]); if (D.monk) for (const [a, b] of [[-2, -7], [1, -8], [4, -7], [-1, -5], [2, -5]]) px(q, hx + a, hy + b, sk[3]); }, { outline: false });
  else if (!['straw', 'helmet', 'wusha', 'turban', 'kerchief', 'scholar'].includes(D.hat) || hair === 'long' || hair === 'ladylong') part(g, crown, hr, strands);
  if (hair === 'knot' || hair === 'topknot') part(g, (q, c) => { ell(q, hx - 1, hy - 12, 3, 3, c); }, hr, (q) => R(q, hx - 4, hy - 10, 7, 1, D.band || '#8a2a1a'));
  if (hair === 'bun' || hair === 'ladylong') part(g, (q, c) => { ell(q, hx - 5, hy - 10, 4, 3, c); }, hr, (q) => { if (D.pin) { line(q, hx - 11, hy - 11, hx - 1, hy - 12, D.pin); px(q, hx - 1, hy - 11, '#ff5a7a'); px(q, hx - 1, hy - 10, '#ff5a7a'); } if (D.flower) { R(q, hx - 1, hy - 9, 3, 3, D.flower); px(q, hx, hy - 8, '#ffffff'); } });
  if (hair === 'twin') part(g, (q, c) => { ell(q, hx - 6, hy - 10, 3, 3, c); ell(q, hx + 3, hy - 11, 3, 3, c); }, hr, (q) => { px(q, hx - 4, hy - 8, D.band || '#e02a2a'); px(q, hx + 1, hy - 9, D.band || '#e02a2a'); });
  if (hair === 'spiky') part(g, (q, c) => { for (let i = 0; i < 5; i++) poly(q, [[hx - 8 + i * 4, hy - 7], [hx - 6 + i * 4 - 3, hy - 14 + (i % 2) * 2], [hx - 4 + i * 4, hy - 7]], c); }, hr, null);
  // what is worn on it
  const hat = D.hat;
  if (hat === 'straw') part(g, (q, c) => { poly(q, [[hx - 16, hy - 4], [hx + 1, hy - 15], [hx + 17, hy - 4], [hx + 15, hy - 2], [hx - 14, hy - 2]], c); }, ramp('#d8b468'), (q) => { for (let i = 0; i < 4; i++) line(q, hx + 1, hy - 14, hx - 12 + i * 8, hy - 3, '#a8803a'); R(q, hx - 14, hy - 3, 29, 1, '#8a6a2a'); });
  if (hat === 'kerchief') part(g, (q, c) => { poly(q, [[hx - 10, hy - 1], [hx - 9, hy - 7], [hx - 4, hy - 11], [hx + 3, hy - 12], [hx + 9, hy - 8], [hx + 10, hy - 3], [hx - 2, hy - 3], [hx - 6, hy + 1]], c); poly(q, [[hx - 10, hy - 4], [hx - 15, hy - 1 + Math.sin(t * 3)], [hx - 14, hy + 2], [hx - 9, hy - 1]], c); }, ramp(D.hatC || '#c84a3a'), (q) => { line(q, hx - 8, hy - 4, hx + 8, hy - 5, shade(D.hatC || '#c84a3a', -0.35)); });
  if (hat === 'scholar') part(g, (q, c) => { poly(q, [[hx - 8, hy - 3], [hx - 8, hy - 13], [hx + 7, hy - 13], [hx + 8, hy - 3]], c); poly(q, [[hx - 8, hy - 6], [hx - 13, hy + 6], [hx - 11, hy + 6], [hx - 7, hy - 3]], c); }, ramp(D.hatC || '#2a2a34'), (q) => { R(q, hx - 7, hy - 8, 15, 1, shade(D.hatC || '#2a2a34', 0.25)); });
  if (hat === 'wusha') part(g, (q, c) => { poly(q, [[hx - 8, hy - 3], [hx - 7, hy - 12], [hx + 6, hy - 12], [hx + 8, hy - 3]], c); R(q, hx - 18, hy - 8, 10, 3, c); R(q, hx + 8, hy - 8, 6, 3, c); }, ramp('#24242e'), (q) => R(q, hx - 7, hy - 5, 15, 1, '#c8a040'));
  if (hat === 'helmet') part(g, (q, c) => { ell(q, hx, hy - 5, 10, 8, c); R(q, hx - 11, hy - 1, 22, 3, c); poly(q, [[hx - 10, hy - 1], [hx - 12, hy + 9], [hx - 5, hy + 8], [hx - 4, hy]], c); }, ramp(D.hatC || '#9aa0aa'), (q) => { R(q, hx - 1, hy - 17, 2, 5, '#c8a040'); for (let i = 0; i < 6; i++) px(q, hx - 1 - i * 0.7 + Math.sin(t * 4 + i) * 0.5, hy - 17 + i * 0.5, '#e02020'); R(q, hx - 10, hy - 1, 21, 1, shade(D.hatC || '#9aa0aa', -0.4)); });
  if (hat === 'turban') part(g, (q, c) => { ell(q, hx, hy - 6, 10, 7, c); }, ramp('#f0ece0'), (q) => { for (let i = 0; i < 3; i++) line(q, hx - 9, hy - 3 - i * 3, hx + 9, hy - 7 - i * 2, '#c8c0b0'); R(q, hx + 3, hy - 9, 3, 3, '#e02a2a'); });
  if (hat === 'guan') part(g, (q, c) => { R(q, hx - 4, hy - 15, 7, 4, c); R(q, hx - 7, hy - 12, 13, 1, c); }, ramp('#e8c050'), null);
  if (hat === 'headband') part(g, (q, c) => { R(q, hx - 9, hy - 4, 19, 2, c); const s = Math.sin(t * 6); poly(q, [[hx - 9, hy - 4], [hx - 19, hy - 1 + s], [hx - 18, hy + 1 + s], [hx - 9, hy - 2]], c); }, ramp(D.hatC || '#d82a2a'), null);
  // beards and moustaches
  if (D.beard === 'long') part(g, (q, c) => { poly(q, [[hx + 2, hy + 8], [hx + 9, hy + 7], [hx + 8, hy + 13], [hx + 4, hy + 23 + Math.sin(t * 2)], [hx + 1, hy + 13]], c); R(q, hx + 4, hy + 6, 6, 1, c); }, ramp(D.beardC || '#e8e8ec'), (q) => { line(q, hx + 5, hy + 9, hx + 4, hy + 20, shade(D.beardC || '#e8e8ec', -0.3)); });
  if (D.beard === 'full') part(g, (q, c) => { poly(q, [[hx - 3, hy + 4], [hx - 1, hy + 6], [hx + 4, hy + 6], [hx + 10, hy + 6], [hx + 8, hy + 12], [hx + 2, hy + 14], [hx - 3, hy + 10]], c); R(q, hx + 4, hy + 5, 6, 1, c); }, ramp(D.beardC || '#2a2420'), (q) => R(q, hx + 5, hy + 8, 3, 1, '#8a3a2a'), { outline: false });
  if (D.beard === 'goatee') part(g, (q, c) => { R(q, hx + 5, hy + 6, 4, 1, c); poly(q, [[hx + 4, hy + 9], [hx + 8, hy + 9], [hx + 6, hy + 14]], c); }, null, null, { outline: false });
  if (D.beard === 'moustache') part(g, (q) => { R(q, hx + 4, hy + 5, 6, 1, D.beardC || '#2a2018'); px(q, hx + 4, hy + 6, D.beardC || '#2a2018'); px(q, hx + 9, hy + 6, D.beardC || '#2a2018'); }, null, null, { outline: false });
}

// ---- the figure
export function drawHD(g, D, t, walk) {
  const walking = walk != null, ph = (walk || 0) * Math.PI * 2, sw = walking ? Math.sin(ph) * 6 : 0, bob = walking ? -Math.round(Math.abs(Math.cos(ph)) * 2) : 0;
  const seed = typeof D.n === 'number' ? D.n : D.n === 'yirui' ? 0.3 : 1.7, breathe = walking ? 0 : Math.round(Math.sin(t * 2.2 + seed) * 0.6);
  const T = D.h * 2, top = FY - T + bob, kid = D.h < 34;
  const st = D.stoop || 0, hx = CX + 2 + st * 3, hy = top + 11 + st * 2 + breathe;
  const shY = top + 24 + st * 2 + breathe, wd = D.w || 0, shw = (kid ? 7 : 10) + wd, bel = D.belly || 0;
  const torso = Math.round((FY - shY) * (D.outfit === 'ruqun' ? 0.3 : 0.44)), hipY = shY + torso, waw = shw - 2 + Math.round(bel * 0.3);
  const G = ramp(D.gown), C = ramp(D.coat || shade(D.gown, -0.2)), TR = D.trim || shade(D.gown, 0.55), SA = D.sash || shade(D.gown, -0.45), LG3 = ramp(D.legs || shade(D.gown, -0.1));
  const skn = ramp(SK[D.skin || 'warm']), robe = D.outfit === 'robe' || D.outfit === 'ruqun';
  const lean = (y) => Math.round(st * 3 * clamp(1 - (y - shY) / Math.max(1, torso)));
  // the cape / outer coat behind
  if (D.cape) part(g, (q, c) => { const s2 = walking ? Math.sin(ph) * 2 : Math.sin(t * 1.5) * 1; poly(q, [[CX - shw + 1 + lean(shY), shY - 1], [CX + 2, shY - 1], [CX + 3, FY - 3], [CX - shw - 6 + s2, FY - 2], [CX - shw - 2, hipY]], c); }, ramp(D.cape), (q) => { line(q, CX - shw - 1, shY + 6, CX - shw - 4, FY - 4, shade(D.cape, -0.3)); });
  // the back arm
  const bsh = [CX - shw + 4 + lean(shY), shY + 3], bh = [CX - shw + 3 - sw * 0.8, hipY + 1];
  part(g, (q, c) => { thick(q, bsh[0], bsh[1], bh[0], bh[1] - 2, robe ? 6 : 5, c); }, ramp(shade(D.coatSleeve || D.gown, -0.25)), null);
  part(g, (q, c) => { R(q, bh[0] - 2, bh[1] - 1, 4, 4, c); }, skn, null);
  // legs: trousers with wraps (短打), or only the shoes under a skirt
  const shoe = (x, y, back) => part(g, (q, c) => { R(q, x - 3, y - 2, 7, 3, c); R(q, x - 2, y - 3, 4, 1, c); }, ramp(D.shoe || '#3a2a24'), (q) => { if (D.sandal) { R(q, x, y - 3, 3, 1, skn[back ? 3 : 2]); line(q, x - 2, y - 2, x + 3, y - 2, '#8a6a34'); } }, { dark: 0.4 });
  const legs = (back) => { const hx2 = CX + (back ? -4 : 3), fx = CX + (back ? -5 - sw : 4 + sw), col = back ? ramp(shade(LG3[2], -0.15)) : LG3;
    part(g, (q, c) => { poly(q, [[hx2 - 4, hipY - 2], [hx2 + 4, hipY - 2], [fx + 3, FY - 3], [fx - 3, FY - 3]], c); }, col, (q) => { if (D.wraps !== false) for (let y = FY - 11; y < FY - 3; y += 2) line(q, lerp(hx2, fx, (y - hipY) / (FY - hipY)) - 3, y, lerp(hx2, fx, (y - hipY) / (FY - hipY)) + 3, y + 1, D.wrapsC || '#e8dcc0'); if (D.rags) { R(q, fx - 1, hipY + 8, 3, 3, D.rags); } });
    shoe(fx, FY, back); };
  if (!robe) { legs(true); legs(false); } else { shoe(CX - 5 - sw * 0.7, FY, true); shoe(CX + 5 + sw * 0.7, FY, false); }
  // the skirt of a robe (or a 襦裙 from a high waist)
  if (robe) { const K = D.outfit === 'ruqun' ? ramp(D.skirt) : G, y0 = D.outfit === 'ruqun' ? shY + 9 : hipY - 1, s2 = walking ? sw * 0.5 : 0;
    part(g, (q, c) => { poly(q, [[CX - waw, y0], [CX + waw + Math.round(bel * 0.6), y0], [CX + shw + 4 + s2, FY - 2], [CX - shw - 3 + s2, FY - 2]], c); }, K, (q) => {
      for (let i = 0; i < 3; i++) line(q, CX - 4 + i * 6, y0 + 4, CX - 5 + i * 7 + s2, FY - 4, K[3]);
      for (let i = 0; i < 3; i++) line(q, CX - 3 + i * 6, y0 + 6, CX - 4 + i * 7 + s2, FY - 5, K[1]);
      R(q, CX - shw - 2 + s2, FY - 5, shw * 2 + 6, 2, D.hem || TR); R(q, CX - shw - 2 + s2, FY - 3, shw * 2 + 6, 1, shade(D.hem || TR, -0.3)); }); }
  // the torso (a jacket for 短打, the top of the robe), the belly
  part(g, (q, c) => { const jb = robe ? hipY + 1 : hipY + 6;
    poly(q, [[CX - shw + 2 + lean(shY), shY], [CX + shw - 3 + lean(shY), shY], [CX + shw + 1 + lean(shY + 4), shY + 4], [CX + waw + 1, jb], [CX - waw - (robe ? 0 : 1), jb], [CX - shw - 1 + lean(shY + 4), shY + 5]], c);
    if (bel) ell(q, CX + waw - 2, Math.round(lerp(shY, hipY, 0.66)), Math.round(4 + bel * 0.9), Math.round(5 + bel * 0.7), c); }, G, (q) => {
    // 交領: the crossed collar, left over right
    const cx0 = CX - 1 + lean(shY); thick(q, cx0 - 4, shY, cx0 + 6, shY + 10, 2, TR); thick(q, cx0 + 5, shY, cx0 + 1, shY + 5, 2, TR); px(q, cx0 + 1, shY + 1, skn[2]); px(q, cx0 + 2, shY + 1, skn[2]);
    line(q, cx0 - 3, shY + 3, cx0 - 5, hipY - 2, G[3]);   // a fold
    if (!robe) { R(q, CX - waw - 1, hipY + 5, waw * 2 + 3, 1, D.rags ? G[3] : TR); if (D.rags) { R(q, CX + 1, shY + 8, 4, 4, D.rags); R(q, CX + 2, shY + 9, 2, 2, shade(D.rags, 0.2)); R(q, CX - 6, hipY + 2, 3, 3, shade(D.rags, -0.15)); } }
    if (D.badge) { R(q, CX - 2, shY + 6, 9, 9, '#3a2a10'); R(q, CX - 1, shY + 7, 7, 7, D.badge); line(q, CX, shY + 12, CX + 4, shY + 8, '#ffffff'); px(q, CX + 2, shY + 9, '#e02a2a'); }
    if (D.kasaya) { thick(q, CX - shw + 3, shY + 1, CX + waw, hipY - 1, 4, D.kasaya); for (let i = 0; i < 4; i++) { const k = i / 4; px(q, lerp(CX - shw + 3, CX + waw, k), lerp(shY + 1, hipY - 1, k) - 2, shade(D.kasaya, 0.4)); } }
    if (D.armour) { for (let y = shY + 6; y < hipY; y += 3) for (let x = CX - shw + 1; x < CX + shw; x += 3) { px(q, x + (y % 2), y, shade(D.armour, 0.3)); px(q, x + 1 + (y % 2), y + 1, shade(D.armour, -0.35)); } }
  });
  if (D.armour) part(g, (q, c) => { ell(q, CX - shw + 4 + lean(shY), shY + 3, 6, 4, c); }, ramp(D.armour), null);   // the shoulder plate
  // apron, sash and knot
  if (D.apron) part(g, (q, c) => { R(q, CX - 2, hipY - 2, waw + 4 + Math.round(bel * 0.6), FY - hipY - (robe ? 10 : 8)); }, ramp(D.apron), null);
  part(g, (q, c) => { R(q, CX - waw - 1, hipY - 2, waw * 2 + 3 + Math.round(bel * 0.6), 3, c); const kx = CX + waw - 3; R(q, kx, hipY - 3, 4, 4, c); poly(q, [[kx, hipY + 1], [kx + 2, hipY + 1], [kx + 1 + Math.sin(t * 2), hipY + 9], [kx - 1, hipY + 8]], c); }, ramp(SA), null);
  if (D.gourd) part(g, (q, c) => { ell(q, CX - waw + 1, hipY + 2, 2, 2, c); ell(q, CX - waw + 1, hipY + 7, 3, 4, c); }, ramp('#d8a848'), (q) => R(q, CX - waw, hipY - 1, 3, 1, '#c02020'));
  if (D.bundle) part(g, (q, c) => { poly(q, [[CX - shw - 6, shY + 2], [CX - shw + 2, shY], [CX - shw + 3, shY + 14], [CX - shw - 6, shY + 15]], c); }, ramp(D.bundle), (q) => line(q, CX - shw + 2, shY, CX + 4, hipY - 2, '#e8dcc0'));
  if (D.basketBack) part(g, (q, c) => { poly(q, [[CX - shw - 9, shY + 1], [CX - shw + 1, shY + 1], [CX - shw, shY + 17], [CX - shw - 8, shY + 17]], c); }, ramp('#c8a060'), (q) => { for (let y = shY + 4; y < shY + 17; y += 3) line(q, CX - shw - 8, y, CX - shw, y, '#8a6a34'); for (let i = 0; i < 3; i++) R(q, CX - shw - 7 + i * 3, shY - 1, 2, 2, '#5aa040'); });
  // the head
  drawHead(g, D, hx, hy, t);
  // the front arm for the stance, with its prop
  const fs = [CX + shw - 3 + lean(shY), shY + 3], sleeve = D.coatSleeve || D.gown;
  const arm = (h) => { const mx = (fs[0] + h[0]) / 2 + 1, my = Math.max(fs[1] + 4, (fs[1] + h[1]) / 2 + 2);
    part(g, (q, c) => { thick(q, fs[0], fs[1], mx, my, robe ? 6 : 5, c); thick(q, mx, my, h[0], h[1] - 2, D.bare ? 3 : robe ? 6 : 5, D.bare ? skn[2] : c); }, ramp(sleeve), (q) => { if (D.bare) R(q, mx - 2, my - 1, 4, 2, TR); else R(q, h[0] - 3, h[1] - 4, 6, 1, TR); });
    part(g, (q, c) => { R(q, h[0] - 2, h[1] - 2, 4, 4, c); px(q, h[0] + 2, h[1] - 1, c); }, skn, null); };
  const stance = walking && D.walk ? D.walk : D.stance || 'down', B = D.prop;
  const handAt = { down: [CX + shw + 1 - sw * 0.8, hipY + 2], clasp: [CX + waw + 3 + Math.round(bel * 0.6), hipY - 1], chest: [CX + shw + 3, shY + 11], high: [CX + shw + 2, shY + 6], hip: [CX + waw + 3, hipY + 2], shoulder: [CX + shw, shY + 5] };
  let h = handAt[stance] || handAt.down;
  if (B === 'umbrella') { h = handAt.high; const ux = h[0] - 1, uy = top - 8; part(g, (q, c) => { R(q, h[0], uy, 1, h[1] - uy, c); }, ['#8a6a3a', '#8a6a3a', '#6a4a24', '#4a2a14'], null);
    part(g, (q, c) => { for (let i = -22; i <= 22; i++) { const hg = Math.round(12 * Math.sqrt(Math.max(0, 1 - (i / 23) ** 2))); R(q, ux + i, uy - hg, 1, hg + 2, c); } }, ramp(D.propC || '#3a6aa0'), (q) => { for (let i = -20; i <= 20; i += 6) line(q, ux, uy - 12, ux + i, uy + 1, shade(D.propC || '#3a6aa0', -0.35)); for (let i = -22; i <= 22; i += 2) px(q, ux + i, uy + 2, shade(D.propC || '#3a6aa0', 0.3)); }); }
  if (B === 'pole') { const py = shY - 1, k = walking ? Math.sin(ph * 2) : 0; h = [CX + shw + 1, py + 4];
    part(g, (q, c) => { thick(q, CX - 36, py + 1, CX + 40, py + 1, 2, c); }, ramp('#9a7038'), null);
    for (const ex of [CX - 34, CX + 38]) { part(g, (q, c) => { line(q, ex - 6, py + 2, ex - 6, py + 16, c); line(q, ex + 6, py + 2, ex + 6, py + 16, c); }, ['#d8c088', '#d8c088', '#c8b078', '#8a7a48'], null, { outline: false });
      part(g, (q, c) => { poly(q, [[ex - 9, py + 16 + k], [ex + 9, py + 16 + k], [ex + 7, py + 30 + k], [ex - 7, py + 30 + k]], c); }, ramp('#b08a48'), (q) => { for (let y = py + 19; y < py + 30; y += 3) line(q, ex - 8, y + k, ex + 8, y + k, '#8a6a34'); for (let i = 0; i < 5; i++) { R(q, ex - 7 + i * 3, py + 13 + k, 3, 3, (D.goods || ['#5aa040', '#e84a3a', '#e8c040', '#8ad050', '#e84a3a'])[i]); px(q, ex - 7 + i * 3, py + 13 + k, '#ffffff'); } }); } }
  if (B === 'cane') { h = [CX + shw + 6 + Math.max(0, sw * 0.6), hipY + 1]; part(g, (q, c) => { thick(q, h[0] + 1, h[1] - 3, h[0] + 2, FY, 2, c); R(q, h[0] - 2, h[1] - 5, 6, 2, c); }, ramp('#8a6234'), null); }
  if (B === 'staff') { h = [CX + shw + 5, hipY - 4]; part(g, (q, c) => { thick(q, h[0] + 1, top - 10, h[0] + 1, FY, 2, c); }, ramp(D.propC || '#8a6234'), (q) => { if (D.rings) for (let i = 0; i < 3; i++) R(q, h[0] - 3 + i * 3, top - 12, 2, 3, '#ffe080'); R(q, h[0] - 1, top - 12, 5, 2, '#c8a040'); }); }
  if (B === 'spear') { h = [CX + shw + 5, hipY - 4]; part(g, (q, c) => { thick(q, h[0] + 1, top - 6, h[0] + 1, FY, 2, c); }, ramp('#6a4a24'), null); part(g, (q, c) => { poly(q, [[h[0] - 1, top - 6], [h[0] + 1, top - 18], [h[0] + 3, top - 6]], c); }, ramp('#d8dce4'), (q) => { for (let i = 0; i < 4; i++) px(q, h[0] - 1 - i, top - 4 + i, '#e02020'); }); }
  if (B === 'club') { h = [CX + shw + 3 - sw * 0.8, hipY + 2]; part(g, (q, c) => { thick(q, h[0], h[1], h[0] + 8, h[1] + 14, 3, c); thick(q, h[0] + 6, h[1] + 11, h[0] + 12, h[1] + 24, 7, c); }, ramp('#6a4428'), (q) => { for (let i = 0; i < 4; i++) { px(q, h[0] + 6 + i * 2, h[1] + 14 + i * 3, '#d8d0c0'); px(q, h[0] + 11 + (i % 2), h[1] + 13 + i * 3, '#d8d0c0'); } }); }
  if (B === 'hammer') { const p2 = (t * 1.2) % 1, up = p2 < 0.7 ? p2 / 0.7 : 1 - (p2 - 0.7) / 0.3, a = lerp(0.3, -2.0, up); h = [CX + shw + 2, shY + 9];
    const ex = h[0] + Math.cos(a) * 16, ey2 = h[1] + Math.sin(a) * 16; part(g, (q, c) => { thick(q, h[0], h[1], ex, ey2, 2, c); }, ramp('#6a4a24'), null); part(g, (q, c) => { ell(q, ex, ey2, 4, 3, c); }, ramp('#7a808a'), null); }
  if (B === 'sword') { h = handAt.hip; part(g, (q, c) => { thick(q, h[0] + 1, h[1], h[0] - 22, h[1] + 12, 3, c); }, ramp('#2a1a12'), (q) => { R(q, h[0] - 1, h[1] - 2, 3, 6, '#c8a040'); line(q, h[0] - 21, h[1] + 11, h[0] - 22, h[1] + 16, D.propC || '#c02020'); }); }
  if (B === 'scroll') { h = handAt.chest; part(g, (q, c) => { R(q, h[0] - 1, h[1] - 10, 5, 18, c); }, ramp('#f0e4c4'), (q) => { R(q, h[0] - 1, h[1] - 11, 5, 2, '#8a2a1a'); R(q, h[0] - 1, h[1] + 7, 5, 2, '#8a2a1a'); for (let y = h[1] - 7; y < h[1] + 5; y += 2) R(q, h[0], y, 3, 1, '#8a7a5a'); }); }
  if (B === 'abacus') { h = handAt.clasp; const ax = h[0] - 12, ay = h[1] - 6; part(g, (q, c) => { R(q, ax, ay, 16, 10, c); }, ramp('#6a3a1a'), (q) => { for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) R(q, ax + 2 + k * 2 + ((k === Math.floor(t * 3) % 6 && r === 0) ? 1 : 0), ay + 2 + r * 3, 1, 2, '#e8d8b0'); R(q, ax + 1, ay + 4, 14, 1, '#3a1a0a'); }); }
  if (B === 'basket') { h = [CX + shw + 5, hipY]; part(g, (q, c) => { poly(q, [[h[0] - 7, h[1] + 2], [h[0] + 9, h[1] + 2], [h[0] + 7, h[1] + 11], [h[0] - 5, h[1] + 11]], c); }, ramp('#c8a060'), (q) => { for (let y = h[1] + 4; y < h[1] + 11; y += 2) line(q, h[0] - 6, y, h[0] + 8, y, '#8a6a34'); for (let i = 0; i < 4; i++) { R(q, h[0] - 5 + i * 3, h[1], 3, 3, D.goods ? D.goods[i % D.goods.length] : ['#ff80b0', '#ffe080', '#ff5a7a', '#ffffff'][i]); } line(q, h[0] - 6, h[1] + 2, h[0], h[1] - 4, '#8a6a34'); line(q, h[0], h[1] - 4, h[0] + 8, h[1] + 2, '#8a6a34'); }); }
  if (B === 'ball') { const up = Math.abs(Math.sin(t * 3.2)); part(g, (q, c) => { ell(q, CX + 16, FY - 5 - Math.round(up * 12), 4, 4, c); }, ['#ffffff', '#f6f4ee', '#e8e4dc', '#b8b4a8'], (q) => { const by = FY - 5 - Math.round(up * 12); R(q, CX + 15, by - 1, 2, 2, '#16141a'); px(q, CX + 18, by + 1, '#16141a'); px(q, CX + 13, by + 2, '#16141a'); }); }
  if (B === 'fan') h = handAt.chest;
  if (stance === 'pray') h = handAt.chest;
  arm(h);
  if (B === 'fan') { const a = -0.8 + Math.sin(t * 3) * 0.25; part(g, (q, c) => { for (let i = -6; i <= 6; i++) { const an = a + i * 0.16; thick(q, h[0] + Math.cos(an) * 3, h[1] - 2 + Math.sin(an) * 3, h[0] + Math.cos(an) * 13, h[1] - 2 + Math.sin(an) * 13, 2, c); } }, ramp(D.propC || '#f0e8d0'), (q) => { for (let i = -6; i <= 6; i += 2) { const an = a + i * 0.16; line(q, h[0], h[1] - 2, h[0] + Math.cos(an) * 12, h[1] - 2 + Math.sin(an) * 12, '#8a6a3a'); } }); }
  if (stance === 'pray') part(g, (q, c) => { R(q, h[0] + 1, h[1] - 7, 3, 8, c); }, skn, null);
  if (D.heroSword) part(g, (q, c) => { thick(q, fs[0] + 4, shY + 6, fs[0] - 18, shY - 12, 2, c); }, ['#ffffff', '#f0f4f8', '#c8d0dc', '#8a96a4'], (q) => R(q, fs[0] + 3, shY + 4, 3, 4, '#c8a040'));
}
// ---- the people (numbers as in the 1x gallery), and the brothers
export const HD = [
  { n: 'yirui', role: '奕叡', h: 43, gown: '#24305a', coat: '#1a2240', cape: '#2a3a7a', trim: '#e8ecf4', sash: '#1a2a5a', legs: '#1a1e30', wrapsC: '#e8ecf4', outfit: 'short', hair: 'pony', hat: 'headband', hatC: '#2f6fd0', skin: 'fair', heroSword: true, stance: 'shoulder', shoe: '#e8ecf4' },
  { n: 'yishuo', role: '奕碩', h: 36, gown: '#c83a2a', coat: '#a02a1a', cape: '#e85a3a', trim: '#ffd060', sash: '#1a2a5a', legs: '#1a1a2a', wrapsC: '#ffd060', outfit: 'short', hair: 'spiky', hat: 'headband', hatC: '#d82a2a', skin: 'warm', prop: 'ball', shoe: '#ffd060', kid: false },
  { n: 1, role: '小童', h: 25, w: -3, gown: '#c8706a', outfit: 'short', legs: '#e8d8c0', hair: 'twin', band: '#ffd060', skin: 'fair', kid: true, blush: '#ff9a8a', mouth: 'smile' },
  { n: 3, role: '小丫頭', h: 28, w: -2, gown: '#c8848a', outfit: 'robe', trim: '#ffffff', hair: 'twin', skin: 'fair', kid: true, blush: '#ff9a8a', stance: 'clasp' },
  { n: 6, role: '頑皮少年', h: 36, w: -1, gown: '#5a7088', outfit: 'short', legs: '#c8c0b0', hair: 'spiky', skin: 'warm', bare: true, sandal: true, shoe: '#c8a868', mouth: 'smile' },
  { n: 7, role: '採茶少女', h: 38, w: -2, gown: '#d8ccb0', outfit: 'ruqun', skirt: '#6a8a6a', sash: '#e85a6a', trim: '#ffffff', hair: 'pony', skin: 'fair', prop: 'basket', goods: ['#5aa040', '#8ad050', '#5aa040', '#8ad050'], lips: '#d0505a' },
  { n: 10, role: '矮胖廚子', h: 35, w: 3, belly: 5, gown: '#d8d0bc', outfit: 'robe', sash: '#a83a2a', hair: 'knot', hat: 'kerchief', hatC: '#f4f0e8', skin: 'warm', apron: '#ffffff', bare: true, mouth: 'smile', blush: '#ff9a7a', stance: 'clasp' },
  { n: 11, role: '胖掌櫃', h: 41, w: 3, belly: 7, gown: '#8a5a2a', cape: '#6a4420', trim: '#e8c868', sash: '#c8a040', hair: 'knot', hat: 'wusha', skin: 'fair', beard: 'moustache', outfit: 'robe', prop: 'abacus' },
  { n: 15, role: '村夫', h: 43, gown: '#8a7a60', outfit: 'short', legs: '#a89878', hair: 'knot', hat: 'kerchief', hatC: '#c84a3a', skin: 'warm', bare: true, sandal: true, shoe: '#c8a868' },
  { n: 16, role: '挑夫', h: 43, gown: '#6a4428', outfit: 'short', legs: '#c8b090', hair: 'knot', hat: 'straw', skin: 'tan', bare: true, sandal: true, shoe: '#c8a868', prop: 'pole', beard: 'moustache' },
  { n: 18, role: '撐傘姑娘', h: 44, w: -2, gown: '#a86a7a', trim: '#fff4e8', outfit: 'robe', hair: 'bun', pin: '#ffd060', flower: '#ff80b0', skin: 'fair', prop: 'umbrella', propC: '#3a6aa0', lips: '#d0303a' },
  { n: 19, role: '書生', h: 45, w: -2, gown: '#e8e4d8', trim: '#2a2a34', sash: '#2a2a34', outfit: 'robe', hair: 'knot', hat: 'scholar', skin: 'fair', prop: 'fan' },
  { n: 28, role: '鐵匠', h: 45, w: 4, gown: '#6a5a48', outfit: 'short', legs: '#5a4a3a', hair: 'bald', skin: 'tan', bare: true, apron: '#3a2a1e', beard: 'full', prop: 'hammer', hat: 'headband', hatC: '#a02020' },
  { n: 34, role: '駝背老翁', h: 39, gown: '#6a5a4a', outfit: 'robe', hair: 'knot', hairC: HAIRC.grey, skin: 'warm', stoop: 2, beard: 'long', old: true, prop: 'cane', closed: true },
  { n: 35, role: '小老太', h: 33, w: -1, gown: '#5a4a6a', trim: '#c8b8e0', outfit: 'robe', hair: 'bun', hairC: HAIRC.white, pin: '#c8a040', skin: 'fair', stoop: 2, old: true, prop: 'cane', mouth: 'smile' },
  { n: 36, role: '白髮長老', h: 47, gown: '#d8d8d0', cape: '#8a8a94', trim: '#5a5a64', sash: '#5a5a64', outfit: 'robe', hair: 'long', hairC: HAIRC.white, hairLen: 18, skin: 'fair', beard: 'long', old: true, prop: 'staff' },
  { n: 39, role: '巨漢山賊', h: 55, w: 6, gown: '#4a3a2a', outfit: 'short', legs: '#2a2018', wrapsC: '#8a7a5a', hair: 'topknot', skin: 'tan', beard: 'full', scar: true, bare: true, prop: 'club', mouth: 'frown' },
  { n: 40, role: '魁梧武僧', h: 50, w: 5, belly: 3, gown: '#d8902a', trim: '#ffd060', sash: '#a8281e', outfit: 'robe', hair: 'bald', monk: true, skin: 'tan', kasaya: '#a8281e', cape: '#a8281e', prop: 'staff', rings: true, beard: 'full' },
  { n: 41, role: '婀娜舞姬', h: 49, w: -3, gown: '#f8e0e8', outfit: 'ruqun', skirt: '#d84a7a', trim: '#ffe080', sash: '#ffe080', hair: 'ladylong', pin: '#ffd060', flower: '#ff5a7a', skin: 'fair', prop: 'fan', propC: '#ff9ac0', lips: '#d0303a' },
  { n: 43, role: '官老爺', h: 44, w: 3, belly: 5, gown: '#8a1a2a', cape: '#6a1420', trim: '#ffe080', sash: '#e8d8a0', outfit: 'robe', hair: 'knot', hat: 'wusha', skin: 'fair', beard: 'goatee', badge: '#e8c050', stance: 'down' },
  { n: 48, role: '乞丐', h: 41, w: -1, gown: '#6a6050', outfit: 'short', legs: '#5a5040', wrapsC: '#8a7a5a', rags: '#8a7a5a', hair: 'bald', skin: 'tan', stoop: 2, bare: true, sandal: true, shoe: '#c8a868', prop: 'cane', closed: true },
  { n: 50, role: '俠女', h: 47, w: -2, gown: '#eef2f6', cape: '#4a6a8a', trim: '#4a6a8a', sash: '#4a6a8a', outfit: 'robe', hair: 'pony', skin: 'fair', prop: 'sword', propC: '#a8c4dc', lips: '#c84a5a' },
];
