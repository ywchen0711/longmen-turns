// Small shared helpers.
export const VW = 384, VH = 216, GROUND = 184;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const ease = (k) => 1 - Math.pow(1 - clamp(k), 3);
export const easeIO = (k) => { k = clamp(k); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
export const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; }
export function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
export function rgb(a) { return '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
export function mix(c1, c2, k) { const a = hex(c1), b = hex(c2); return rgb([lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]); }
export function shade(c, k) { const a = hex(c); return rgb(k < 0 ? a.map((v) => v * (1 + k)) : a.map((v) => v + (255 - v) * k)); }
// a seeded random stream
export function rng(seed) { let s = (seed * 9301 + 49297) % 233280 || 1; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
export const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export const px = (g, x, y, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
export function pline(g, x0, y0, x1, y1, c) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  g.fillStyle = c;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (let n = 0; n < 900; n++) { g.fillRect(x0, y0, 1, 1); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
// a crescent of whole pixels (Sword Qi): the part of a circle of radius R not covered by the same circle moved back by th
export function crescent(g, cx, cy, Rr, th, ang, color, alpha, squash = 0.8) {
  const ca = Math.cos(ang), sa = Math.sin(ang), B = Math.ceil(Rr + 2), X = Math.round(cx), Y = Math.round(cy);
  g.fillStyle = color; const a0 = g.globalAlpha; g.globalAlpha = a0 * alpha;
  for (let y = -B; y <= B; y++) {
    let run = null;
    for (let x = -B; x <= B + 1; x++) {
      const u = x * ca + y * sa, v = (-x * sa + y * ca) * squash;
      const inside = x <= B && u * u + v * v <= Rr * Rr && (u + th) * (u + th) + v * v > Rr * Rr;
      if (inside && run === null) run = x;
      if (!inside && run !== null) { g.fillRect(X + run, Y + y, x - run, 1); run = null; }
    }
  }
  g.globalAlpha = a0;
}
export const KAI = '"JianghuMing","DFKai-SB","BiauKai","Kaiti TC","STKaiti","KaiTi","TW-Kai","Noto Serif TC","Noto Serif CJK TC","Songti TC","PMingLiU",serif';
// the words painted on the scenery (plaques, banners, signs): 霞鶩文楷 TC, a brush-written 楷書
export const SIGN = '"JianghuKai",' + KAI;
export const SANS = '"JianghuMing","Noto Sans TC","Microsoft JhengHei","PingFang TC","Heiti TC",sans-serif';
// The pixel mode. classic (?px=classic, or the 系統 menu; kept in localStorage): the world on one 384x216 grid. fine (the
// default, also ?px=fine): the world's buffers get a 4x backing store (everything drawn as before under a scale(4), each scenery pixel 4x4) and the
// people are drawn at 3/4, so each of their pixels is exactly 3x3 — smaller and finer than the scenery, still crisp.
// R: the buffers' backing scale; k: a person's size (every length measured on a person — a head's height, a reach, a
// name tag over him — goes through ck()).
export const PXM = { fine: true, R: 4, k: 0.75 };
export const PX_KEY = 'longmen-turns-px';
export function setPxMode(fine, keep = false) {
  PXM.fine = !!fine; PXM.R = fine ? 4 : 1; PXM.k = fine ? 0.75 : 1;
  if (keep) try { localStorage.setItem(PX_KEY, fine ? 'fine' : 'classic'); } catch (e) { /* ignore */ }
}
export const ck = (v) => v * PXM.k;
// 自動 (auto battle) and 倍速 (double speed) are remembered: each battle starts the way the last one was left.
export const AUTO_KEY = 'longmen-turns-auto', FAST_KEY = 'longmen-turns-fast';
const getFlag = (k) => { try { return localStorage.getItem(k) === '1'; } catch (e) { return false; } };
const setFlag = (k, on) => { try { localStorage.setItem(k, on ? '1' : '0'); } catch (e) { /* storage blocked */ } };
export const autoPref = () => getFlag(AUTO_KEY), setAutoPref = (on) => setFlag(AUTO_KEY, on);
export const fastPref = () => getFlag(FAST_KEY), setFastPref = (on) => setFlag(FAST_KEY, on);
export const snapR = (v) => Math.round(v * PXM.R) / PXM.R;   // onto the backing store's own pixels
{
  let m = null;
  try { m = new URLSearchParams(location.search).get('px') || localStorage.getItem(PX_KEY); } catch (e) { /* no page */ }
  setPxMode(m !== 'classic');
}
