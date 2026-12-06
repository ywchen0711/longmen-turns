// The cast: 天宇布袋戲's heroes and villains (plus the original skeleton soldier), all built on Moonshadow's hero sheet.
// Each one is a palette remap of the hero's exact sprite colours, pixel accessories drawn in code that follow the head
// in every frame (the eye pixel is the anchor: x, y below are offsets from it, facing right), a blade of his own and,
// for the heroes, a colour of sword-qi. The figures are mirrored by the caller when they face left.

// ---- pixel helpers
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const px = (g, x, y, c) => R(g, x, y, 1, 1, c);
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// rows of [dy, dx0, dx1] filled relative to (x, y)
function rows(g, x, y, list, c) { for (const [dy, a, b] of list) R(g, x + a, y + dy, b - a + 1, 1, c); }
function dots(g, x, y, list, c) { for (const [dx, dy] of list) px(g, x + dx, y + dy, c); }

// ---- the head geometry, per frame (from the sheet: the red eye pixel next to the cheek)
export const HEADO = [[0, 0], [1, -1], [0, 0], [1, 1]];                // shoulder / idle frames: the head bobs with his breathing
export const IDLE_EYE = HEADO.map(([x, y]) => [16 + x, 9 + y]);
export const ATK_EYE = [[39, 8], [28, 13, 1], [39, 8], [39, 8], [39, 8], [39, 8]];   // attack row (frame 1: mid-spin, face hidden)
export const RUN_EYE = [[36, 11], [36, 13], [36, 11], [36, 10], [36, 8], [35, 8], [36, 11], [36, 13], [36, 11], [36, 10], [36, 8], [35, 8]];
export const RUN = { y: 43, w: 48, h: 45, n: 12, ax: 24.8, ay: [44, 45, 45, 45, 44, 36, 44, 45, 45, 45, 44, 38] };
// the head in a shoulder frame (frame 0 coordinates; shifted by HEADO): what flies off when it is cut
export const HEAD_ROWS = [[0, 11, 21], [1, 11, 21], [2, 11, 21], [3, 11, 21], [4, 11, 21], [5, 11, 21], [6, 11, 21], [7, 11, 19], [8, 11, 18], [9, 11, 18], [10, 12, 18], [11, 13, 18], [12, 14, 18]];

// ---- the blades. len: blade length; w: 1-3 pixels broad; curve: how far the tip bends (刀); wave: a snaking blade;
// shaft/hilt: pole forward / grip behind the fist; gw: guard half-width; glow: a soft light round it
const STEEL = { len: 34, w: 2, curve: 0, edge: '#e2eaf6', body: '#76839e', guard: '#ffcc61', gw: 2, hilt: 4, grip: '#3a1410', pommel: '#ffcc61' };
export function drawBlade(g, fx, fy, ang, B, alpha = 1, shine = -1, flat = null, o = {}) {
  if (B.fan) return drawFan(g, fx, fy, ang, B, o.open ?? (o.noHilt ? 1 : 0), alpha, flat, o);         // a folding fan
  if (B.scroll) return drawScroll(g, fx, fy, ang, B, o.open ?? (o.noHilt ? 1 : 0), alpha, flat, o);   // a book scroll
  if (B.ball) return drawBall(g, fx, fy + 2, B, alpha, flat, o);   // 奕碩's football
  const dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx, sh = B.shaft || 0, L = B.len + sh, s0 = 3 + sh;
  const off = (s) => { const u = clamp((s - s0) / Math.max(1, L - s0)); return (B.curve || 0) * u * u + (B.wave ? Math.sin(s * 0.75) * B.wave : 0); };
  g.globalAlpha = alpha;
  if (B.glow && !flat && alpha > 0.5) { // a soft glow round the blade
    g.globalCompositeOperation = 'lighter';
    for (let s = s0; s <= L; s += 1) {
      const c = off(s), x = fx + dx * s + nx * c, y = fy + dy * s + ny * c, f = 0.35 * (o.glowK ?? 1);
      for (let k = -2; k <= B.w + 1; k++) { g.globalAlpha = alpha * f * (k < 0 || k >= B.w ? 0.55 : 0.25); px(g, x + nx * k, y + ny * k, B.glow); }
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = alpha;
  }
  if (sh) for (let s = 2; s < s0; s += 0.5) px(g, fx + dx * s, fy + dy * s, flat || B.grip);       // the pole up to the blade
  for (let s = s0; s <= L; s += 0.5) {
    const c = off(s), x = fx + dx * s + nx * c, y = fy + dy * s + ny * c, lit = shine >= 0 && Math.abs(s - lerp(s0, L, shine)) < 2.5;
    px(g, x, y, flat || (lit ? '#ffffff' : B.edge));
    for (let k = 1; k < B.w; k++) if (B.square || s < L - 2 - 2 * k) px(g, x + nx * k, y + ny * k, flat || (lit ? '#dff0ff' : k === 1 ? B.body : B.back || B.body));
    if (B.rings && k3(s - s0) && s < L - 6) px(g, x + nx * B.w, y + ny * B.w, flat || B.rings);
  }
  const gs = sh ? s0 - 1 : 2;
  for (let k = -B.gw; k <= B.gw; k += 0.5) px(g, fx + dx * gs + nx * k, fy + dy * gs + ny * k, flat || B.guard);
  if (!o.noHilt) {
    const H = B.hilt || 4;
    for (let s = -H; s <= 1; s += 0.5) px(g, fx + dx * s, fy + dy * s, flat || (s < -H + 1 ? B.pommel || B.guard : B.wrap && Math.round(s) % 2 ? B.wrap : B.grip));
    if (B.tassel && !flat) { // a tassel hanging from the pommel
      const tx = fx - dx * (H + 0.5), ty = fy - dy * (H + 0.5);
      for (let i = 1; i <= 5; i++) px(g, tx + Math.sin((o.a || 0) * 3 + i * 0.7) * i * 0.18, ty + i, i < 2 ? B.guard : B.tassel);
    }
  }
  if (B.spark && !flat && alpha > 0.5) { // crackling lightning along the blade
    const ph = Math.floor((o.a || 0) * 14);
    for (let i = 0; i < 4; i++) {
      const r = rr(ph * 7 + i), s = lerp(s0, L, r), c = off(s), side = rr(ph * 3 + i * 5) < 0.5 ? -2 : B.w + 1;
      g.globalCompositeOperation = 'lighter'; px(g, fx + dx * s + nx * (c + side), fy + dy * s + ny * (c + side), B.spark); px(g, fx + dx * (s + 1) + nx * (c + side * 0.5), fy + dy * (s + 1) + ny * (c + side * 0.5), B.spark);
      g.globalCompositeOperation = 'source-over';
    }
  }
  g.globalAlpha = 1;
}
// ---- a folding fan (摺扇) in place of a blade: B.fan, len (rib length), spread (radians when fully open), rib / ribL
// (bamboo sticks), silk [two pleat shades], rim, motif (the painted clouds), pin. open 0 = shut (a stick along ang),
// 1 = a full arc centred on ang. Whole pixels, like the blades.
export function drawFan(g, fx, fy, ang, F, open = 0, alpha = 1, flat = null, o = {}) {
  const L = F.len || 13, k = clamp(open), c = (x) => flat || x;
  g.globalAlpha = alpha;
  if (F.glow && !flat && alpha > 0.5 && k > 0.5) { // a faint light round the open face
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha * 0.18 * (o.glowK ?? 1);
    const sp = k * (F.spread || 2.7);
    for (let r = L * 0.4; r <= L + 2; r += 1) for (let j = 0, n = Math.ceil(sp * r * 1.4); j <= n; j++) { const an = ang - sp / 2 - 0.12 + (sp + 0.24) * j / n; px(g, fx + Math.cos(an) * r, fy + Math.sin(an) * r, F.glow); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = alpha;
  }
  if (k < 0.1) { // shut: a slim stick of folded silk between two outer guards
    const nx = -Math.sin(ang), ny = Math.cos(ang);
    for (let s = -2; s <= L; s += 0.5) {
      const x = fx + Math.cos(ang) * s, y = fy + Math.sin(ang) * s;
      px(g, x, y, c(s < 0.5 ? F.rib : s > L - 1.2 ? F.rim : F.silk[1]));
      if (s > 0.5 && s < L - 0.5) px(g, x + nx, y + ny, c(s > L * 0.4 ? F.silk[0] : F.rib));
      if (L > 15 && s > L * 0.3 && s < L - 1) px(g, x - nx, y - ny, c(F.rib));
    }
    px(g, fx - Math.cos(ang) * 2, fy - Math.sin(ang) * 2, c(F.pin || F.rim));
    g.globalAlpha = 1; return;
  }
  const sp = k * (F.spread || 2.7), a0 = ang - sp / 2, n = Math.max(3, Math.round(k * 11)), rIn = L * 0.4;
  for (let i = 0; i <= n; i++) { const an = a0 + sp * i / n; for (let s = 1; s < rIn + 0.6; s += 0.5) px(g, fx + Math.cos(an) * s, fy + Math.sin(an) * s, c(i % 2 ? F.rib : F.ribL || F.rib)); }
  const mid = (rIn + L) / 2;
  for (let r = rIn; r <= L; r += 0.5) {
    const m = Math.ceil(sp * r * 1.7);
    for (let j = 0; j <= m; j++) {
      const u = j / m, an = a0 + sp * u, seg = Math.min(n - 1, Math.floor(u * n));
      let col = r > L - 1 ? F.rim : seg % 2 ? F.silk[0] : F.silk[1];
      if (F.motif && k > 0.6) { // a band of cloud scrolls across the middle of the face, a few drops of light near the rim
        const d = r - mid, wave = Math.sin(u * 18) * 1.1;
        if (Math.abs(d - wave) < 0.5 && u > 0.12 && u < 0.88) col = F.motif;
        else if (r > L - 2.2 && r <= L - 1 && (Math.round(u * 40) % 9 === 0)) col = F.motif;
      }
      px(g, fx + Math.cos(an) * r, fy + Math.sin(an) * r, c(col));
    }
  }
  for (const an of [a0, a0 + sp]) for (let s = 1; s <= L; s += 0.5) px(g, fx + Math.cos(an) * s, fy + Math.sin(an) * s, c(F.rib));   // the two guard sticks
  px(g, fx, fy, c(F.pin || F.rim));
  g.globalAlpha = 1;
}
// ---- a book scroll (書捲) in place of a blade: B.scroll. Shut: a rolled scroll held like a baton (paper wound on a
// rod, two knobs). Open (0..1): the paper unrolls along ang into a long strip with red borders and columns of ink,
// the far roller at its tip. len: the strip when fully open; w: its breadth; rod: the rolled length.
export function drawScroll(g, fx, fy, ang, B, open = 0, alpha = 1, flat = null, o = {}) {
  const k = clamp(open), c = (x) => flat || x, dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
  g.globalAlpha = alpha;
  if (k < 0.1) { // shut: the roll across the fist, knobs at both ends
    const L = B.rod || 9;
    for (let s = -3; s <= L; s += 0.5) {
      const x = fx + dx * s, y = fy + dy * s, end = s < -2 || s > L - 1, band = Math.abs(s - L * 0.5) < 1;
      for (let w = -1; w <= 2; w++) px(g, x + nx * w, y + ny * w, c(end ? B.knob : band ? B.edge : w === -1 ? B.paperL : w === 2 ? B.edge : B.paper));
    }
    px(g, fx - dx * 4, fy - dy * 4, c(B.knob)); px(g, fx + dx * (L + 1), fy + dy * (L + 1), c(B.knob));
    g.globalAlpha = 1; return;
  }
  const L = (B.len || 30) * k, W = B.w || 5, h0 = -Math.floor(W / 2);
  if (B.glow && !flat && alpha > 0.5) { // a faint light round the open paper
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha * 0.22 * (o.glowK ?? 1);
    for (let s = 0; s <= L + 2; s += 1) for (let w = h0 - 2; w <= h0 + W + 1; w++) px(g, fx + dx * s + nx * w, fy + dy * s + ny * w, B.glow);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = alpha;
  }
  for (let s = 0; s <= L; s += 0.5) {
    const wave = Math.sin(s * 0.35 + (o.a || 0) * 8) * 0.6 * (s / Math.max(1, L));
    for (let w = h0; w < h0 + W; w++) {
      const edge = w === h0 || w === h0 + W - 1;
      let col = edge ? B.edge : B.paper;
      // columns of ink: a short stroke every few pixels along the strip
      const cs = Math.round(s);
      if (!edge && s > 3 && s < L - 2 && cs % 3 !== 0 && rr(Math.floor(cs / 3) * 13 + w * 5 + (cs % 3) * 3) > 0.45) col = B.ink;
      px(g, fx + dx * s + nx * (w + wave), fy + dy * s + ny * (w + wave), c(col));
    }
  }
  // the roll still in his hand and the far roller at the tip
  for (const s of [0, L]) for (let w = h0 - 1; w <= h0 + W; w++) { px(g, fx + dx * s + nx * w, fy + dy * s + ny * w, c(w === h0 - 1 || w === h0 + W ? B.knob : B.roll || B.paperL)); px(g, fx + dx * (s + (s ? 1 : -1)) + nx * w, fy + dy * (s + (s ? 1 : -1)) + ny * w, c(B.knob)); }
  g.globalAlpha = 1;
}
// ---- the football (white with dark pentagons); B.c [white, seam, patch], r radius; o.spin turns the patches
export function drawBall(g, cx, cy, B, alpha = 1, flat = null, o = {}) {
  const r = B.r || 3, [W, S, P] = B.c || ['#f6f4ee', '#c8c4b8', '#16141a'], sp = ((Math.floor((o.spin || 0) * 4) % 4) + 4) % 4;
  g.globalAlpha = alpha;
  if (B.glow && !flat && o.glowOn) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35; for (let y = -r - 2; y <= r + 2; y++) for (let x = -r - 2; x <= r + 2; x++) if (x * x + y * y <= (r + 2) * (r + 2)) px(g, cx + x, cy + y, B.glow); g.globalCompositeOperation = 'source-over'; g.globalAlpha = alpha; }
  for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) { const d = x * x + y * y; if (d <= (r + 1) * (r + 1) && d > r * r) px(g, cx + x, cy + y, flat || '#1a1418'); }
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) px(g, cx + x, cy + y, flat || (x + y > r * 0.6 ? S : W));
  if (!flat) { const k = [[0, 0], [1, 0], [0, 1], [-1, 0]][sp]; for (const [x, y] of [[0, 0], [-2, -1], [2, -1], [-1, 2], [2, 2]]) if ((x + k[0]) ** 2 + (y + k[1]) ** 2 <= r * r) px(g, cx + x + k[0], cy + y + k[1], P); if (B.bell) px(g, cx, cy - r, '#ffe080'); }
  g.globalAlpha = 1;
}
const k3 = (s) => Math.abs(s % 5) < 0.25;
const rr = (i) => { const s = Math.sin(i * 91.7 + 17.3) * 43758.5453; return s - Math.floor(s); };

// ---- the front arm and fist (the shoulder sprite has its forearm erased): colours through the character's palette
export function drawArm(g, C, bx, by, fx, fy, sil) {
  const p = (c) => (sil ? '#000' : C.pc(c));
  const D = p('#130a1b'), B = p('#983e1d'), S = p('#671915'), O = p('#bc6c17'), E = p('#3b2a4e');
  const sx = bx + 21, sy = by + 15, bend = clamp((by + 18 - fy) / 6);
  const ex = lerp((sx + fx) / 2 + 1, bx + 25 + (fx - bx - 24) * 0.5, bend), ey = lerp((sy + fy) / 2 + 1, Math.min(by + 21, fy + 8), bend);
  for (let k = 0; k <= 1; k += 0.1) { const x = lerp(sx, ex, k), y = lerp(sy, ey, k); px(g, x, y, D); px(g, x + 1, y, D); px(g, x - 1, y + 1, D); px(g, x + 2, y, E); }
  for (let k = 0; k <= 1; k += 0.1) { const x = lerp(ex, fx + 1, k), y = lerp(ey, fy + 2, k); px(g, x, y, S); px(g, x + 1, y, B); px(g, x + 2, y, S); }
  px(g, ex + 1, ey - 1, O);
}
export function drawFist(g, C, fx, fy, sil) {
  const p = (c) => (sil ? '#000' : C.pc(c)), x = Math.round(fx), y = Math.round(fy);
  R(g, x - 2, y - 2, 5, 5, p('#671915')); R(g, x - 1, y - 1, 3, 3, p('#983e1d')); R(g, x - 1, y - 1, 3, 1, p('#e1924d')); R(g, x - 1, y, 1, 1, p('#bc6c17'));
}

// ---- accessories. layer: 'back' (behind the head, flies with it), 'head', 'body' (stays with the body when cut).
// noface: the face is hidden in this frame (mid-spin) so masks, beards and patches are skipped.
const ACC = {
  cap: { layer: 'head', draw(g, x, y, o) { // a neat dome of hair over the hero's spiky crown
    const [L, M, D] = o.c;
    rows(g, x, y, [[-8, -1, 2], [-7, -3, 3], [-6, -5, 4], [-5, -6, 4], [-4, -6, 4], [-3, -6, 3]], M);
    rows(g, x, y, [[-7, -2, 0], [-6, -4, -2], [-5, -5, -4]], L);
    dots(g, x, y, [[3, -7], [4, -6], [4, -5], [4, -4], [3, -3], [-6, -3], [-6, -4]], D);
  } },
  topknot: { layer: 'head', draw(g, x, y, o) {
    const [L, M] = o.c;
    rows(g, x, y, [[-11, -2, 0], [-10, -3, 1], [-9, -3, 1]], M); dots(g, x, y, [[-2, -11], [-3, -10]], L);
    if (o.pin) { R(g, x - 6, y - 10, 10, 1, o.pin); px(g, x + 4, y - 10, o.pin2 || o.pin); px(g, x - 7, y - 10, o.pin2 || o.pin); }
  } },
  crown: { layer: 'head', draw(g, x, y, o) { // a small gold guan on the crown of the head, a pin through it
    const [L, M, D] = o.c;
    rows(g, x, y, [[-10, -2, 0], [-9, -3, 1]], M); dots(g, x, y, [[-3, -10], [1, -10], [-1, -11]], L); px(g, x - 2, y - 10, L);
    R(g, x - 6, y - 9, 10, 1, L); px(g, x + 4, y - 9, D); px(g, x - 7, y - 9, D);
  } },
  ponytail: { layer: 'back', draw(g, x, y, o, a) {
    const [L, M, D] = o.c, N = o.len || 12;
    // tied high at the back of the crown, streaming back in the wind
    for (let i = 0; i < N; i++) { const k = i / N, sx = -6 - i * 0.85, sy = -8 + i * 0.5 + Math.sin(a * 3 + i * 0.55) * k * 1.6; R(g, x + sx, y + sy, 1, k < 0.65 ? 2 : 1, i % 3 === 0 ? L : i % 3 === 2 ? D : M); }
    if (o.ribbon) { R(g, x - 7, y - 9, 2, 2, o.ribbon); for (let k = 0; k < 2; k++) for (let i = 1; i <= 5; i++) px(g, x - 7 - i * 0.9, y - 8 + k * 1.5 + i * 0.7 + Math.sin(a * 5 + i * 0.8 + k) * 0.6, o.ribbon); }
  } },
  longhair: { layer: 'back', draw(g, x, y, o, a) {
    const [L, M, D] = o.c, N = o.len || 13;
    for (let i = 0; i < N; i++) { const k = i / N, sx = -7 - i * 0.12 + Math.sin(a * 2 + i * 0.4) * k * 1.2; R(g, x + sx, y - 4 + i, k < 0.75 ? 3 : 2, 1, M); px(g, x + sx, y - 4 + i, D); if (i % 3 === 0) px(g, x + sx + 1, y - 4 + i, L); }
  } },
  sidelock: { layer: 'head', draw(g, x, y, o) { const [L, M] = o.c; R(g, x - 3, y - 2, 1, 7, M); px(g, x - 3, y - 2, L); } },
  spiky: { layer: 'head', draw(g, x, y, o) {
    const [L, M, D] = o.c;
    dots(g, x, y, [[-5, -7], [-6, -6], [-7, -5], [-8, -4], [-3, -9], [-4, -8], [-2, -9], [0, -9], [1, -10], [1, -9], [3, -9], [4, -8], [5, -7], [5, -6], [-6, -4]], M);
    dots(g, x, y, [[-3, -10], [1, -11], [4, -9], [6, -7], [-8, -5], [-9, -4]], L);
    dots(g, x, y, [[-7, -4], [-5, -6], [2, -9], [5, -5]], D);
  } },
  strands: { layer: 'head', draw(g, x, y, o, a) { // messy loose strands
    const [L, M] = o.c, w = Math.round(Math.sin(a * 3) * 0.6);
    dots(g, x, y, [[-7, -5], [-8, -4 + w], [-6, -8], [-7, -9], [5, -6], [6, -5 + w], [1, -9], [2, -10], [-3, -9], [-9, -3 + w]], M);
    dots(g, x, y, [[-7, -8], [2, -11], [-2, -10]], L);
  } },
  bald: { layer: 'head', draw(g, x, y, o) { // a shaved head (the hair is already remapped to skin)
    const [L, M, D] = o.c;
    rows(g, x, y, [[-8, -2, 1], [-7, -4, 2], [-6, -5, 3], [-5, -6, 3], [-4, -6, 3], [-3, -6, 3]], M);
    rows(g, x, y, [[-7, -3, -1], [-6, -4, -3]], L); dots(g, x, y, [[3, -5], [3, -4], [2, -7], [-6, -3]], D);
  } },
  monkdots: { layer: 'head', draw(g, x, y, o) { dots(g, x, y, [[-3, -6], [-1, -6], [1, -6]], o.c); } },
  headband: { layer: 'head', draw(g, x, y, o, a) {
    const [c0, c1] = o.c, N = o.len || 7;
    R(g, x - 6, y - 3, 10, 1, c0); R(g, x - 7, y - 3, 1, 2, c1);
    for (let k = 0; k < 2; k++) for (let i = 1; i <= N - k * 2; i++) px(g, x - 7 - i, y - 3 + k * 1.2 + i * 0.35 + Math.sin(a * 6 + i * 0.8 + k * 1.7) * Math.min(i, 5) * 0.3, i % 2 ? c0 : c1);
  } },
  circlet: { layer: 'head', draw(g, x, y, o, a, sil) {
    const [c0, gem] = o.c; R(g, x - 5, y - 3, 9, 1, c0); R(g, x + 1, y - 4, 1, 2, gem);
    if (!sil) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45 + 0.3 * Math.sin(a * 5); px(g, x, y - 4, gem); px(g, x + 2, y - 4, gem); px(g, x + 1, y - 5, gem); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  } },
  strawhat: { layer: 'head', draw(g, x, y, o) { // 斗笠: a wide cone of woven straw
    const [L, M, D] = o.c, hw = [0.5, 1.5, 2.5, 4, 5.5, 7, 8.5];
    for (let i = 0; i < hw.length; i++) {
      const y0 = y - 12 + i, a0 = Math.round(x - 1 - hw[i]), a1 = Math.round(x - 1 + hw[i]);
      R(g, a0, y0, a1 - a0 + 1, 1, i % 2 ? M : L);
      px(g, a1, y0, D); if (i > 2) px(g, a1 - 1, y0, i % 2 ? D : M);
      if (i > 1 && i % 2 === 0) for (let xx = a0 + 1; xx < a1 - 1; xx += 3) px(g, xx, y0, M);
    }
    R(g, x - 11, y - 5, 21, 1, D); R(g, x - 10, y - 5, 8, 1, M);
    px(g, x - 1, y - 13, D);
  } },
  helmet: { layer: 'head', draw(g, x, y, o, a) {
    const [L, M, D] = o.c;
    rows(g, x, y, [[-9, -2, 1], [-8, -4, 2], [-7, -5, 3], [-6, -6, 3], [-5, -6, 4], [-4, -6, 4]], M);
    rows(g, x, y, [[-8, -3, -1], [-7, -4, -3], [-6, -5, -5]], L); dots(g, x, y, [[3, -7], [3, -6], [4, -5]], D);
    R(g, x - 7, y - 3, 12, 1, D); px(g, x - 4, y - 3, L); px(g, x, y - 3, L);
    rows(g, x, y, [[-2, -6, -4], [-1, -6, -4], [0, -6, -4], [1, -5, -4]], M); dots(g, x, y, [[-4, -2], [-4, 0]], L);
    if (o.plume) { // 紅纓: a tassel blowing back off the crown
      px(g, x - 1, y - 10, L);
      for (let i = 0; i < 9; i++) { const sx = -1 - i * 0.85, sy = -11 - (i < 3 ? i * 0.7 : 2.1 - (i - 3) * 0.55) + Math.sin(a * 4 + i * 0.6) * i * 0.12; R(g, x + sx, y + sy, 2, i < 6 ? 2 : 1, i % 3 === 2 ? o.plume[1] : o.plume[0]); }
    }
    if (o.horns) {
      const [h0, h1] = o.horns;
      dots(g, x, y, [[-7, -6], [-8, -7], [-9, -8], [-9, -9], [-9, -10], [3, -8], [4, -9], [5, -10], [5, -11]], h0);
      dots(g, x, y, [[-8, -11], [-9, -11], [4, -12], [5, -12], [-7, -5], [2, -8]], h1);
    }
  } },
  eunuchhat: { layer: 'head', draw(g, x, y, o, a) {
    const [K, band, orn] = o.c;
    rows(g, x, y, [[-11, -3, 0], [-10, -4, 1], [-9, -5, 2], [-8, -5, 3], [-7, -5, 3], [-6, -6, 3], [-5, -6, 3], [-4, -6, 4]], K);
    rows(g, x, y, [[-10, -3, -2], [-9, -4, -4]], '#3a3448');
    R(g, x - 7, y - 3, 12, 1, band); px(g, x + 3, y - 7, orn); px(g, x + 3, y - 6, orn); px(g, x - 2, y - 12, orn);
    for (let i = 0; i < 7; i++) px(g, x - 8 - Math.sin(a * 2.4 + i * 0.6) * i * 0.15, y - 3 + i, K); // the hat's ribbon down his back
  } },
  hood: { layer: 'head', draw(g, x, y, o) {
    const [L, M, D] = o.c;
    rows(g, x, y, [[-10, -3, 1], [-9, -5, 2], [-8, -6, 3], [-7, -7, 4], [-6, -7, 4], [-5, -7, 4], [-4, -7, 4], [-3, -7, 4]], M);
    for (let r = -2; r <= 4; r++) R(g, x - 7, y + r, 5, 1, M);
    rows(g, x, y, [[5, -8, -3], [6, -8, -4], [7, -7, -5]], D);
    R(g, x - 3, y - 3, 8, 1, L); R(g, x - 3, y - 2, 1, 6, L); dots(g, x, y, [[-7, -6], [-7, -5], [-7, -4], [-8, 5]], D);
  } },
  mask: { layer: 'head', face: true, draw(g, x, y, o, a) { // a cloth over the lower face, tied at the back
    const [M, L] = o.c;
    rows(g, x, y, [[1, -2, 3], [2, -2, 3], [3, -2, 3], [4, -1, 2]], M); R(g, x - 2, y + 1, 5, 1, L);
    R(g, x - 5, y + 1, 3, 1, M);
    if (o.tails !== false) for (let i = 1; i <= 3; i++) px(g, x - 5 - i, y + 1 + i * 0.5 + Math.sin(a * 6 + i) * 0.4, M);
  } },
  eyepatch: { layer: 'head', face: true, draw(g, x, y, o) {
    R(g, x - 1, y - 1, 3, 2, o.c); px(g, x, y - 1, '#3a3438');
    dots(g, x, y, [[-2, -2], [-3, -2], [-4, -3], [-5, -3], [2, -2]], o.c);
  } },
  beard: { layer: 'head', face: true, draw(g, x, y, o) {
    const [M, D] = o.c;
    rows(g, x, y, [[1, 1, 2], [2, -2, 2], [3, -2, 2], [4, -1, 2], [5, 0, 2], [6, 1, 1]], M);
    dots(g, x, y, [[-2, 3], [-1, 4], [0, 5], [1, 6], [2, 4]], D);
  } },
  stubble: { layer: 'head', face: true, draw(g, x, y, o) { g.globalAlpha = 0.85; dots(g, x, y, [[-1, 2], [1, 2], [2, 2], [-2, 3], [0, 3], [2, 3], [1, 1]], o.c); g.globalAlpha = 1; } },
  goatee: { layer: 'head', face: true, draw(g, x, y, o) {
    const [M, D] = o.c; rows(g, x, y, [[1, 1, 2], [3, -1, 2], [4, 0, 2], [5, 1, 2], [6, 1, 2], [7, 1, 1], [8, 1, 1]], M); dots(g, x, y, [[0, 4], [1, 6], [1, 8]], D);
  } },
  lips: { layer: 'head', face: true, draw(g, x, y, o) { px(g, x + 2, y + 2, o.c); } },
  blush: { layer: 'head', face: true, draw(g, x, y, o) { g.globalAlpha = 0.7; px(g, x + 1, y + 1, o.c); px(g, x - 1, y + 1, o.c); g.globalAlpha = 1; } },
  warpaint: { layer: 'head', face: true, draw(g, x, y, o) { R(g, x - 2, y + 1, 4, 1, o.c); px(g, x - 3, y, o.c); } },
  glow: { layer: 'head', face: true, draw(g, x, y, o, a, sil) { // eyes burning in the dark
    if (sil) return;
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 + 0.25 * Math.sin(a * 4);
    R(g, x - 1, y, 3, 1, o.c); R(g, x, y - 1, 1, 3, o.c); g.globalAlpha *= 0.5; R(g, x - 3, y, 7, 1, o.c);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  } },
  oni: { layer: 'head', draw(g, x, y, o, a, sil, noface) { // 鬼面: a white demon mask with red lines and horns
    const [W, S, Rd, H] = o.c;
    dots(g, x, y, [[-2, -9], [-2, -10], [-1, -11], [2, -9], [3, -10], [3, -11]], H); dots(g, x, y, [[-1, -12], [4, -12]], Rd);
    if (noface) return;
    rows(g, x, y, [[-3, -2, 2], [-2, -2, 3], [-1, -2, 3], [0, -2, 3], [1, -2, 3], [2, -2, 3], [3, -1, 3], [4, 0, 2]], W);
    R(g, x - 2, y - 3, 1, 7, S);
    R(g, x - 1, y - 2, 4, 1, Rd); px(g, x + 3, y - 3, Rd); dots(g, x, y, [[1, 1], [2, 2], [-1, 1]], Rd);
    R(g, x, y, 1, 1, '#000'); R(g, x + 2, y, 1, 1, '#000');
    R(g, x, y + 3, 4, 1, '#100608'); dots(g, x, y, [[1, 3], [3, 3]], W);
    if (!sil) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.8; px(g, x, y, '#ff3020'); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  } },
  wolf: { layer: 'head', draw(g, x, y, o) { // a wolf's pelt worn as a hood, the snout over his brow
    const [L, M, D] = o.c;
    rows(g, x, y, [[-10, -5, 2], [-9, -6, 3], [-8, -7, 4], [-7, -7, 5], [-6, -7, 6], [-5, -7, 7], [-4, -7, 7], [-3, -7, 3]], M);
    rows(g, x, y, [[-10, -4, 0], [-9, -5, -2], [-6, 5, 6]], L);
    dots(g, x, y, [[-5, -12], [-5, -11], [-4, -11], [0, -12], [0, -11], [1, -11]], D); px(g, x - 4, y - 12, D);
    px(g, x + 8, y - 5, '#0a0808'); dots(g, x, y, [[5, -3], [7, -3]], '#f4f0e4'); px(g, x + 3, y - 7, '#ffd040');
    for (let r = -2; r <= 6; r++) R(g, x - 8, y + r, r > 4 ? 2 : 3, 1, r % 2 ? D : M);
  } },
  turban: { layer: 'head', draw(g, x, y, o, a) {
    const [L, M, D, gem] = o.c;
    rows(g, x, y, [[-9, -3, 1], [-8, -5, 3], [-7, -6, 4], [-6, -6, 4], [-5, -6, 4], [-4, -6, 4], [-3, -6, 3]], M);
    rows(g, x, y, [[-8, -4, 0], [-6, -5, 2], [-4, -4, 3]], L); dots(g, x, y, [[4, -7], [4, -5], [-6, -6], [3, -3]], D);
    px(g, x + 1, y - 6, gem); px(g, x + 1, y - 5, '#ffd060');
    for (let i = 0; i < 8; i++) R(g, x - 7 - i * 0.25 - Math.sin(a * 2.8 + i * 0.6) * i * 0.15, y - 4 + i, 2, 1, i % 3 ? M : D);
  } },
  furcollar: { layer: 'body', draw(g, x, y, o) {
    const [L, M, D] = o.c;
    rows(g, x, y, [[4, -7, 3], [5, -8, 4], [6, -9, 4], [7, -9, 3], [8, -8, 1]], M);
    dots(g, x, y, [[-6, 4], [-3, 4], [0, 4], [2, 5], [-7, 5], [-5, 6], [-1, 6]], L); dots(g, x, y, [[-9, 7], [-4, 8], [-1, 8], [3, 7], [4, 6], [-8, 8]], D);
  } },
  beads: { layer: 'body', draw(g, x, y, o) {
    const [b0, b1, big] = o.c;
    for (let i = 0; i <= 10; i++) { const u = i / 10; px(g, x - 5 + u * 8, y + 4 + Math.sin(u * Math.PI) * 6, i % 2 ? b1 : b0); }
    R(g, x - 2, y + 10, 2, 2, big);
  } },
  scarf: { layer: 'body', draw(g, x, y, o, a) { // wrapped round the neck, the tail streaming back
    const [M, L] = o.c;
    R(g, x - 3, y + 4, 6, 2, M); R(g, x - 3, y + 4, 6, 1, L);
    for (let i = 1; i <= (o.len || 8); i++) R(g, x - 3 - i, y + 5 + i * 0.4 + Math.sin(a * 5 + i * 0.7) * Math.min(i, 5) * 0.3, 1, i < 6 ? 2 : 1, i % 3 ? M : L);
  } },
  gourd: { layer: 'back', draw(g, x, y, o) { // a wine gourd slung at his hip
    const [L, M, D, cord] = o.c;
    R(g, x - 10, y + 13, 2, 2, M); px(g, x - 10, y + 13, L);
    rows(g, x, y, [[15, -10, -9], [16, -11, -8], [17, -12, -7], [18, -12, -7], [19, -11, -8]], M);
    dots(g, x, y, [[-11, 16], [-12, 17], [-11, 17]], L); dots(g, x, y, [[-7, 17], [-7, 18], [-8, 19]], D);
    R(g, x - 11, y + 15, 4, 1, cord); px(g, x - 8, y + 12, cord); px(g, x - 7, y + 11, cord);
  } },
  blindfold: { layer: 'head', face: true, draw(g, x, y, o, a) { // a band of cloth over the eyes, its ends lifting in the wind
    const [M, L] = o.c;
    R(g, x - 6, y - 1, 10, 2, M); R(g, x - 2, y - 1, 6, 1, L);
    for (let k = 0; k < 2; k++) for (let i = 1; i <= 6; i++) px(g, x - 6 - i, y - 1 + k + i * 0.3 + Math.sin(a * 4 + i * 0.7 + k * 1.3) * Math.min(i, 4) * 0.3, k ? M : L);
  } },
  longbeard: { layer: 'head', face: true, draw(g, x, y, o, a) { // an old man's long beard, stirring
    const [M, D] = o.c, s = Math.round(Math.sin(a * 1.5) * 0.6);
    rows(g, x, y, [[1, 0, 2], [2, -2, 3], [3, -2, 3], [4, -1, 3], [5, -1, 2], [6, 0, 2], [7, 0, 2]], M);
    R(g, x + s, y + 8, 2, 1, M); R(g, x + s, y + 9, 1, 1, M); dots(g, x, y, [[-1, 4], [0, 6], [1, 7], [3, 2], [1, 3]], D);
    rows(g, x, y, [[-1, 3, 4]], M);   // the white brow
  } },
  sleepy: { layer: 'head', face: true, draw(g, x, y, o) { R(g, x - 1, y, 3, 1, o.c); } },   // eyes half shut
  pipe: { layer: 'head', face: true, draw(g, x, y, o, a, sil) { // a long pipe, flower smoke curling up
    const [wood, smoke] = o.c; for (let i = 0; i < 6; i++) px(g, x + 2 + i, y + 3 + Math.floor(i / 3), wood); R(g, x + 7, y + 2, 2, 2, wood);
    if (!sil) for (let i = 0; i < 4; i++) { const k = ((a * 0.8 + i / 4) % 1); g.globalAlpha = 0.7 * (1 - k); px(g, x + 8 + Math.sin(a * 2 + i) * 2, y + 1 - k * 10, i % 2 ? smoke : '#ffffff'); } g.globalAlpha = 1;
  } },
  zhouhelm: { layer: 'head', draw(g, x, y, o, a) { // 兜鍪: a Chinese helmet, a spike with a red tassel, a flap over the neck
    const [L, M, D, T] = o.c;
    rows(g, x, y, [[-9, -3, 1], [-8, -5, 3], [-7, -6, 3], [-6, -6, 4], [-5, -6, 4], [-4, -7, 4]], M); R(g, x - 4, y - 8, 4, 1, L); R(g, x - 7, y - 4, 12, 1, D);
    R(g, x - 1, y - 12, 1, 3, L); for (let i = 0; i < 5; i++) px(g, x - 1 - i * 0.6 + Math.sin(a * 4 + i) * 0.4, y - 12 + i * 0.6, T); px(g, x, y - 12, T);
    for (let r = -3; r <= 2; r++) R(g, x - 8, y + r, 3, 1, r % 2 ? M : D);
  } },
  // ---- townsfolk of the 天宇 edition: hats, hair, robes and things they carry
  wusha: { layer: 'head', draw(g, x, y, o) { // 烏紗帽: the official's black gauze hat, its two wings sticking out behind
    const [K, L] = o.c; rows(g, x, y, [[-11, -4, 2], [-10, -5, 3], [-9, -5, 3], [-8, -6, 3], [-7, -6, 4], [-6, -6, 4], [-5, -6, 4], [-4, -6, 4]], K);
    R(g, x - 13, y - 8, 8, 2, K); R(g, x - 13, y - 8, 8, 1, L); R(g, x - 6, y - 4, 11, 1, L);
  } },
  butou: { layer: 'head', draw(g, x, y, o) { // a constable's black hat with a red tassel on top
    const [K, Rd] = o.c; rows(g, x, y, [[-9, -4, 2], [-8, -5, 3], [-7, -6, 3], [-6, -6, 4], [-5, -6, 4], [-4, -6, 4]], K);
    R(g, x - 7, y - 4, 12, 1, Rd); dots(g, x, y, [[-1, -10], [-2, -11], [0, -11], [-1, -12], [-3, -12], [1, -12]], Rd);
  } },
  kerchief: { layer: 'head', draw(g, x, y, o, a) { // 頭巾: a cloth wrapped over the head, its knot hanging behind
    const [M, D] = o.c; rows(g, x, y, [[-9, -3, 2], [-8, -5, 3], [-7, -6, 4], [-6, -6, 4], [-5, -6, 4], [-4, -6, 3]], M);
    dots(g, x, y, [[-6, -5], [-6, -4], [3, -8], [4, -6]], D);
    for (let i = 1; i <= 5; i++) px(g, x - 7 - i * 0.6, y - 5 + i + Math.sin(a * 4 + i) * 0.5, i % 2 ? M : D);
  } },
  twinbuns: { layer: 'head', draw(g, x, y, o) { // 雙丫髻: a child's two knots of hair
    const [L, M] = o.c; for (const bx of [-6, 1]) { rows(g, x + bx, y, [[-11, 0, 2], [-10, -1, 3], [-9, -1, 3]], M); px(g, x + bx, y - 11, L); }
    if (o.ribbon) { px(g, x - 5, y - 8, o.ribbon); px(g, x + 2, y - 8, o.ribbon); }
  } },
  flower: { layer: 'head', draw(g, x, y, o) { const [P, C] = o.c; dots(g, x, y, [[-6, -8], [-5, -9], [-4, -8], [-5, -7]], P); px(g, x - 5, y - 8, C); } },
  collar: { layer: 'body', draw(g, x, y, o) { // 交領: the crossed collar of a robe, left over right, a sash at the waist
    const [L, S] = o.c; for (let i = 0; i < 6; i++) { px(g, x - 4 + i, y + 6 + i, L); px(g, x - 3 + i, y + 6 + i, L); }
    for (let i = 0; i < 3; i++) px(g, x + 2 - i, y + 6 + i, L);
    if (S) { R(g, x - 6, y + 17, 11, 2, S); px(g, x - 6, y + 19, S); px(g, x - 6, y + 20, S); }
  } },
  apron: { layer: 'body', draw(g, x, y, o) { const [M, D] = o.c; R(g, x - 3, y + 13, 7, 11, M); R(g, x - 3, y + 13, 7, 1, D); R(g, x - 5, y + 13, 11, 1, D); } },
  abacus: { layer: 'body', draw(g, x, y, o) { // an abacus held at the waist
    const [F, B] = o.c; R(g, x + 2, y + 13, 9, 6, F); for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) px(g, x + 3 + k * 2, y + 14 + r * 2 - (r === 0 ? 0 : 0), B); R(g, x + 3, y + 15, 7, 1, F);
  } },
  basket: { layer: 'back', draw(g, x, y, o) { // a bamboo basket (or a medicine box) on the back
    const [M, D, L] = o.c; if (o.box) { R(g, x - 13, y + 3, 6, 10, M); R(g, x - 13, y + 3, 6, 1, L); R(g, x - 13, y + 7, 6, 1, D); px(g, x - 10, y + 5, o.box); return; }
    rows(g, x, y, [[4, -13, -7], [5, -13, -7], [6, -13, -7], [7, -12, -7], [8, -12, -7], [9, -12, -8], [10, -11, -8]], M);
    for (let r = 4; r <= 10; r += 2) R(g, x - 13, y + r, 6, 1, D); R(g, x - 14, y + 3, 8, 1, L);
  } },
  veil: { layer: 'head', face: true, draw(g, x, y, o, a) { // a gauze veil hanging from the hood over the face
    g.globalAlpha = 0.75; for (let c = -2; c <= 4; c += 2) for (let r = -2; r <= 5; r++) px(g, x + c + (r > 2 ? Math.round(Math.sin(a * 2 + c) * 0.5) : 0), y + r, o.c); g.globalAlpha = 1;
  } },
  taoguan: { layer: 'head', draw(g, x, y, o) { // 道冠: a small Daoist crown on the topknot, a pin through it
    const [L, M] = o.c; rows(g, x, y, [[-12, -3, 0], [-11, -3, 0], [-10, -4, 1]], M); px(g, x - 2, y - 13, L); R(g, x - 6, y - 11, 9, 1, L);
  } },
  // ---- for the 天宇 cast
  scrollback: { layer: 'back', draw(g, x, y, o) { // 天地二書卷: two scrolls crossed on his back, their knobs over the shoulders
    const [P, E, K, L] = o.c;
    for (const [sx, sy, dx2] of [[-9, -2, 0.55], [-11, 1, 0.3]]) for (let i = 0; i < 14; i++) { const xx = x + sx + i * dx2, yy = y + sy + i; px(g, xx, yy, i < 1 || i > 12 ? K : P); px(g, xx + 1, yy, i < 1 || i > 12 ? K : i % 4 ? L : E); }
  } },
  fivetail: { layer: 'back', draw(g, x, y, o, a) { // 束髮五彩: hair tied high, falling in five coloured locks
    const C5 = ['#ff4a4a', '#ffd040', '#4ad86a', '#4a8aff', '#f4f4f4'];
    R(g, x - 4, y - 11, 4, 2, '#2a2a3a'); px(g, x - 3, y - 12, '#ffd040');
    for (let k = 0; k < 5; k++) for (let i = 0; i < 11; i++) { const kk = i / 11; px(g, x - 5 - i * 0.8 + (k - 2) * 0.3, y - 10 + i * 0.75 + k * 0.6 + Math.sin(a * 3 + i * 0.5 + k) * kk * 1.4, C5[k]); }
  } },
  dial: { layer: 'body', draw(g, x, y, o, a, sil) { // 梵天命盤: a bronze dial floating at his side, its rings turning
    const [L, D, glow] = o.c, cx = x - 12, cy = y + 8 + Math.round(Math.sin(a * 2) * 1.2);
    for (let i = 0; i < 24; i++) { const an = i / 24 * Math.PI * 2; px(g, cx + Math.cos(an) * 5, cy + Math.sin(an) * 5, i % 3 ? L : D); }
    for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2 + a * 1.5; px(g, cx + Math.cos(an) * 3, cy + Math.sin(an) * 3, D); }
    if (!sil) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6 + 0.3 * Math.sin(a * 4); px(g, cx, cy, glow); px(g, cx + Math.round(Math.cos(a * 3) * 4), cy + Math.round(Math.sin(a * 3) * 4), glow); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  } },
  // ---- from Sword Qi (masks, beards, caps for the masters)
  hairpin: { layer: 'head', draw(g, x, y, o, a) { // a slender pin through the knot, a bead swinging from it
    const [pin, bead] = o.c; R(g, x - 7, y - 10, 7, 1, pin); px(g, x - 8, y - 11, pin);
    const s = Math.round(Math.sin(a * 3) * 0.6); px(g, x - 7 + s, y - 9, pin); px(g, x - 7 + s, y - 8, bead); px(g, x - 7 + s, y - 7, bead);
  } },
  bun: { layer: 'head', draw(g, x, y, o) { // a high knot of hair at the back of the crown
    const [L, M, D] = o.c; rows(g, x, y, [[-12, -5, -2], [-11, -6, -1], [-10, -6, -1], [-9, -5, -2]], M); dots(g, x, y, [[-5, -12], [-6, -11]], L); dots(g, x, y, [[-2, -10], [-3, -9]], D);
  } },
  fringe: { layer: 'head', face: true, draw(g, x, y, o) { const [L, M] = o.c; rows(g, x, y, [[-3, -1, 3], [-2, 2, 3]], M); px(g, x, y - 3, L); px(g, x + 3, y - 1, M); } },
  silvermask: { layer: 'head', face: true, draw(g, x, y, o, a, sil) { // a smooth silver mask over the whole face, two dark slits
    const [L, M, D] = o.c;
    rows(g, x, y, [[-4, -1, 3], [-3, -2, 4], [-2, -2, 4], [-1, -2, 4], [0, -2, 4], [1, -2, 4], [2, -1, 4], [3, -1, 3], [4, 0, 2]], M);
    rows(g, x, y, [[-4, 0, 2], [-3, 0, 1]], L); dots(g, x, y, [[4, -1], [4, 0], [4, 1], [3, 2], [2, 4]], D);
    R(g, x - 1, y, 2, 1, '#0a0a12'); R(g, x + 2, y, 2, 1, '#0a0a12'); R(g, x, y + 3, 2, 1, D);
    if (!sil) { g.globalAlpha = 0.6 + 0.3 * Math.sin(a * 3); px(g, x + 1, y - 3, '#ffffff'); g.globalAlpha = 1; }
  } },
  oddeye: { layer: 'head', face: true, draw(g, x, y, o, a, sil) { // one eye sunk and hollow, the other pale and staring
    R(g, x - 1, y - 1, 3, 3, o.c[0]); px(g, x, y, o.c[1]);
    if (!sil) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 + 0.3 * Math.sin(a * 2); px(g, x, y, o.c[1]); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    px(g, x + 3, y, o.c[2] || '#e8f0e0');
  } },
  sabreback: { layer: 'back', draw(g, x, y, o) { // a sabre slung across the back, its hilt over the shoulder
    const [hilt, guard, sheath] = o.c;
    for (let i = 0; i < 9; i++) px(g, x - 10 + i * 0.5, y + 10 - i * 1.2, sheath);
    R(g, x - 7, y - 1, 3, 1, guard); for (let i = 1; i <= 4; i++) px(g, x - 5 + i * 0.4, y - 1 - i, hilt);
  } },
  scholarcap: { layer: 'head', draw(g, x, y, o, a) { // 方巾: a soft square scholar's cap, its two ribbons down the back
    const [L, M, D] = o.c;
    rows(g, x, y, [[-11, -4, 2], [-10, -5, 3], [-9, -5, 3], [-8, -6, 3], [-7, -6, 4], [-6, -6, 4], [-5, -6, 4], [-4, -6, 3]], M);
    R(g, x - 4, y - 11, 7, 1, L); R(g, x - 6, y - 4, 10, 1, D); px(g, x - 1, y - 8, D); px(g, x - 1, y - 7, D);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 7; i++) px(g, x - 7 - k - Math.sin(a * 2 + i * 0.6 + k) * i * 0.12, y - 6 + i * 1.1, k ? D : M);
  } },
  greybeard: { layer: 'head', face: true, draw(g, x, y, o) { // a thin scholar's beard and moustache
    const [M, D] = o.c; rows(g, x, y, [[2, 1, 3], [3, 1, 2], [4, 1, 2], [5, 1, 1], [6, 1, 1], [7, 1, 1]], M); px(g, x + 3, y + 3, D); px(g, x, y + 2, D);
  } },
  hump: { layer: 'body', draw(g, x, y, o) { // the hunched back: a hump high between the shoulders, the head pushed forward
    const [L, M, D] = o.c;
    rows(g, x, y, [[-2, -9, -6], [-1, -11, -5], [0, -12, -5], [1, -13, -5], [2, -14, -5], [3, -14, -5], [4, -14, -6], [5, -13, -6], [6, -12, -7], [7, -11, -8]], M);
    dots(g, x, y, [[-9, -2], [-8, -2], [-10, -1], [-11, 0], [-12, 1], [-13, 2]], L); dots(g, x, y, [[-14, 4], [-13, 5], [-12, 6], [-11, 7], [-8, 7], [-7, 6]], D);
  } },
  fangs: { layer: 'head', face: true, draw(g, x, y, o) { R(g, x, y + 3, 4, 1, '#140808'); px(g, x + 1, y + 3, o.c); px(g, x + 3, y + 3, o.c); px(g, x + 1, y + 4, o.c); } },
  wisps: { layer: 'head', draw(g, x, y, o, a) { // thin lank hair hanging from a bald crown
    const [M, D] = o.c; for (let k = 0; k < 4; k++) for (let i = 0; i < 5 + k; i++) px(g, x - 7 + k * 0.6 + Math.sin(a * 2 + i * 0.5 + k) * 0.4, y - 5 + i, k % 2 ? D : M);
  } },
  snakecrest: { layer: 'head', draw(g, x, y, o, a, sil) { // a silver circlet that rises into a coiled snake's head at the brow
    const [c0, c1, eye] = o.c;
    R(g, x - 6, y - 4, 10, 1, c0); dots(g, x, y, [[3, -5], [4, -6], [3, -7], [2, -7], [1, -6], [2, -8], [3, -9]], c0); dots(g, x, y, [[4, -9], [4, -8], [-5, -5]], c1);
    if (!sil) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6 + 0.3 * Math.sin(a * 4); px(g, x + 4, y - 9, eye); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  } },
  mole: { layer: 'head', face: true, draw(g, x, y, o) { px(g, x + 3, y + 3, o.c); } },
  tassel: { layer: 'body', draw(g, x, y, o, a) { for (let i = 0; i < 4; i++) px(g, x - 6 + Math.sin(a * 3 + i) * 0.4, y + 18 + i, o.c); } },
  scar: { layer: 'head', face: true, draw(g, x, y, o) { for (let i = 0; i < 8; i++) px(g, x - 2 + i * 0.6, y - 3 + i, o.c); } },
  smile: { layer: 'head', face: true, draw(g, x, y, o) { R(g, x, y + 3, 2, 1, o.c); px(g, x - 1, y + 2, o.c); } },   // a cheerful mouth
  moustache: { layer: 'head', face: true, draw(g, x, y, o) { R(g, x, y + 2, 4, 1, o.c); px(g, x - 1, y + 3, o.c); px(g, x + 4, y + 3, o.c); } },
  whitelock: { layer: 'head', draw(g, x, y, o) { for (let i = 0; i < 12; i++) px(g, x - 3 - (i > 6 ? 1 : 0), y - 8 + i, o.c); } },
  halfmask: { layer: 'head', face: true, draw(g, x, y, o, a, sil) { const [L, M, D] = o.c;
    rows(g, x, y, [[-4, -1, 3], [-3, -2, 4], [-2, -2, 4], [-1, -2, 4], [0, -2, 4]], M); rows(g, x, y, [[-4, 0, 2]], L); dots(g, x, y, [[4, -1], [4, 0]], D);
    R(g, x - 1, y - 1, 2, 1, '#0a0a12'); R(g, x + 2, y - 1, 2, 1, '#0a0a12'); if (!sil) { g.globalAlpha = 0.7; px(g, x, y - 1, '#c080ff'); g.globalAlpha = 1; } } },
  hornband: { layer: 'head', draw(g, x, y, o, a, sil) { const [L, M, G] = o.c;
    R(g, x - 6, y - 4, 10, 1, M); px(g, x + 1, y - 4, G); px(g, x + 1, y - 5, L);
    dots(g, x, y, [[-5, -5], [-6, -6], [-7, -7], [-8, -7], [-9, -8], [-10, -8]], M); dots(g, x, y, [[-2, -5], [-3, -6], [-4, -7], [-5, -8], [-6, -9], [-7, -10]], L);
    if (!sil) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 + 0.3 * Math.sin(a * 4); px(g, x + 1, y - 4, G); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } } },
};
export const ACCS = ACC;
export function drawAcc(g, C, layer, x, y, a, sil = false, noface = false) {
  for (const [id, o] of C.acc || []) {
    const A = ACC[id]; if (!A || A.layer !== layer) continue;
    if (noface && A.face) continue;
    A.draw(g, Math.round(x), Math.round(y), o, a, sil, noface);
  }
}

// ---- the roster
// palettes: hair [light, mid, dark], skin [light, mid, dark], cloak [edge, mid, dark], metal [light, mid, dark, deep],
// leather [2], cloth [dark, mid, light] (his body suit), eye
const H = (o) => ({ side: 'hero', ...o });
const V = (o) => ({ side: 'villain', ...o });
const SK1 = ['#ffe4cc', '#ebb496', '#b07c64'], SK2 = ['#f0c8a0', '#c8946a', '#8a5a40'], PALE = ['#f4ece4', '#d0c4bc', '#9a8c84'];
const BLK = ['#3a3030', '#15100d', '#0a0806'];
// the party, keyed by party.js member id. Looks from the 龍門 sources' minifig colours (README lists the files).
export const HEROES = [
  H({ id: 'yirui', pose: 'shoulder', name: '奕叡', title: '啟程刀客', look: '靛藍長衫內襯白衣、銀邊黑腰帶、青玉穗；黑髮高馬尾繫銀環，藍頭帶兩條帶子在身後飛；環首刀',
    pal: { hair: BLK, skin: SK1, cloak: ['#3a4a80', '#26335e', '#1a2444'], metal: ['#ffffff', '#eef0f4', '#c8d4ea', '#9aa4b8'], leather: ['#18181f', '#18181f'], cloth: ['#10141e', '#1c2444', '#3a4a6a'], eye: '#1a1420' },
    acc: [['ponytail', { c: BLK, len: 13, ribbon: '#c8ccd4' }], ['cap', { c: BLK }], ['headband', { c: ['#2f6fd0', '#1a4a9a'], len: 9 }], ['tassel', { c: '#3ab08a' }]],
    blade: { len: 30, w: 2, curve: 4, edge: '#dfe6ee', body: '#9aa8b8', guard: '#c8a040', gw: 2, hilt: 5, grip: '#2a1a16', wrap: '#a8302a', pommel: '#c8ccd4', glow: '#5ad8ff' },
    qi: { dark: '#0a3a6a', mid: '#3ab8ff', outer: '#1a6aff', light: '#e8fbff', spark: '#ffffff', flash: '#6ad0ff' }, seal: '叡', noseFix: true }),
  H({ id: 'yishuo', pose: 'ball', shrink: [4, 3], name: '奕碩', title: '旋風少俠', look: '朱紅短衫交領白衣金邊，繫哥哥的靛藍腰帶；刺蝟黑髮、紅頭帶，嘴角一顆痣；腳下一顆足球', scale: 0.86,
    pal: { hair: BLK, skin: SK1, cloak: ['#ff7a5a', '#d8462a', '#a8301a'], metal: ['#ffffff', '#f4f0e6', '#f2c23a', '#c89a20'], leather: ['#26335e', '#26335e'], cloth: ['#141a30', '#26335e', '#f2eee4'], eye: '#1a1420' },
    acc: [['spiky', { c: BLK }], ['headband', { c: ['#d82a2a', '#8a1a1a'], len: 8 }], ['mole', { c: '#3a2420' }], ['blush', { c: '#f0a090' }]],
    blade: { ball: true, r: 3, c: ['#f6f4ee', '#c8c4b8', '#16141a'] }, unarmedPose: true,
    qi: { dark: '#1a6a4a', mid: '#4ad8a0', outer: '#2ab880', light: '#e8fff4', spark: '#ffffff', flash: '#9affd8', style: 'wind' }, seal: '碩', noseFix: true }),
  H({ id: 'liu', pose: 'guard', name: '柳寒煙', title: '寒江閣主', look: '白衣淡藍長裙，高髻銀簪，一柄細劍；待人冷淡，疑心很重',
    pal: { hair: ['#3a3040', '#141018', '#0a080c'], skin: ['#fff0e8', '#ecc8b4', '#b8907c'], cloak: ['#ffffff', '#eef2f6', '#c8d4e0'], metal: ['#e8f0f8', '#a8c4dc', '#6a8aa8', '#4a6a8a'], leather: ['#4a6a8a', '#4a6a8a'], cloth: ['#2a3a4a', '#a8c4dc', '#e8f0f8'], eye: '#1a1a2a' },
    acc: [['longhair', { c: ['#3a3040', '#141018', '#0a080c'], len: 15 }], ['cap', { c: ['#3a3040', '#141018', '#0a080c'] }], ['bun', { c: ['#3a3040', '#141018', '#0a080c'] }], ['hairpin', { c: ['#d8dce4', '#a8c4dc'] }], ['lips', { c: '#c84a5a' }]],
    blade: { len: 33, w: 1, curve: 0, edge: '#ffffff', body: '#eef4fa', guard: '#e8f0f8', gw: 2, hilt: 5, grip: '#4a6a8a', pommel: '#d8dce4', tassel: '#e8f0f8', glow: '#bff0ff' },
    qi: { dark: '#2a5a7a', mid: '#9ae8ff', outer: '#5ac0e8', light: '#f0ffff', spark: '#ffffff', flash: '#bff0ff', style: 'ice' }, seal: '寒江', noseFix: true }),
  H({ id: 'kuchan', pose: 'pole', name: '苦禪', title: '千佛寺住持', look: '光頭、白長眉白長鬚，杏黃僧袍紅袈裟，念珠，金環禪杖；總是笑瞇瞇的',
    pal: { hair: SK2, skin: SK2, cloak: ['#d84a3a', '#a8281e', '#801a14'], metal: ['#f8c060', '#e8a83a', '#d8902a', '#b8701a'], leather: ['#5a3a1a', '#5a3a1a'], cloth: ['#5a3a10', '#b8701a', '#e8a83a'], eye: '#2a1a10' },
    acc: [['bald', { c: ['#f8d8b0', '#c8946a', '#8a5a40'] }], ['longbeard', { c: ['#f2f2ee', '#c8c8c0'] }], ['beads', { c: ['#4a2a14', '#6a3a1a', '#d8a838'] }]],
    blade: { len: 7, shaft: 34, w: 3, square: true, edge: '#fff0c0', body: '#6a4a2a', guard: '#d8a838', gw: 3, hilt: 12, grip: '#6a4a2a', pommel: '#d8a838', rings: '#ffe080' },
    qi: { dark: '#6a4a00', mid: '#ffc040', outer: '#e8a020', light: '#fff4c8', spark: '#ffffff', flash: '#ffd060', style: 'palm' }, seal: '禪', noseFix: true }),
  H({ id: 'leng', pose: 'pole', name: '冷笑天', title: '暴龍', look: '黑袍印金色龍鱗、赤紅內襯與披風，銀色長髮，金箍雙龍角嵌紅寶石；出手前冷笑三聲',
    pal: { hair: ['#ffffff', '#d8dce4', '#9aa0aa'], skin: PALE, cloak: ['#c82a3a', '#8a1020', '#5a0a14'], metal: ['#f0c860', '#d8a838', '#2a2228', '#1a1418'], leather: ['#d8a838', '#d8a838'], cloth: ['#0a0808', '#1a1418', '#3a2a2a'], eye: '#8a1028' },
    acc: [['longhair', { c: ['#ffffff', '#d8dce4', '#9aa0aa'], len: 17 }], ['cap', { c: ['#ffffff', '#d8dce4', '#9aa0aa'] }], ['sidelock', { c: ['#ffffff', '#c8ccd4'] }], ['hornband', { c: ['#ffe080', '#d8a838', '#c81030'] }]],
    blade: { len: 11, shaft: 30, w: 2, edge: '#fff0e0', body: '#c8a060', guard: '#c81030', gw: 3, hilt: 12, grip: '#1a1418', pommel: '#d8a838', glow: '#ff3a4a' },
    qi: { dark: '#6a0010', mid: '#ff3a4a', outer: '#e8203a', light: '#ffd890', spark: '#fff0c8', flash: '#ff5a3a', style: 'palm' }, seal: '暴龍', noseFix: true }),
];
// villains: pose is how he holds his weapon while he waits (fist position on the sprite, blade angle)
export const POSES = {
  shoulder: { fist: [24, 11], ang: -Math.PI + 0.3 }, point: { fist: [27, 14], ang: -0.18 }, low: { fist: [25, 20], ang: 0.55 },
  drag: { fist: [23, 21], ang: 2.3 }, pole: { fist: [26, 17], ang: -Math.PI / 2 }, guard: { fist: [26, 13], ang: -1.0 },
  high: { fist: [22, 5], ang: -2.45 }, reverse: { fist: [26, 17], ang: Math.PI / 2 + 0.35 }, down: { fist: [24, 21], ang: Math.PI / 2 - 0.22 },
  side: { fist: [22, 20], ang: Math.PI - 0.3 }, ball: { fist: [25, 22], ang: 0 },
};
const NONE = { len: 0, w: 1, edge: '#fff', body: '#fff', guard: '#fff', gw: 0, hilt: 0, grip: '#fff' };
export const VILLAINS = [
  V({ id: 'heixiong', name: '黑熊', title: '黑風寨寨主', look: '虎背熊腰、濃密黑鬍，肩披自己獵來的熊皮，手提狼牙棒',
    pal: { hair: BLK, skin: SK2, cloak: ['#6a5040', '#3a2a22', '#2a1e18'], metal: ['#7a5a3a', '#5a3a24', '#3a2414', '#2a1a10'], leather: ['#a02a1a', '#a02a1a'], cloth: ['#1a1410', '#2a2420', '#5a4030'], eye: '#ffd040' },
    acc: [['wolf', { c: ['#8a6a4a', '#5a3a24', '#2a1a10'] }], ['beard', { c: ['#1a1210', '#0a0806'] }]],
    pose: 'shoulder', blade: { len: 16, w: 4, curve: 0, square: true, edge: '#8a6a44', body: '#6a4428', back: '#4a2e1a', guard: '#4a2e1a', gw: 1, hilt: 6, grip: '#3a2414', rings: '#d8d0c0' }, noseFix: true }),
  V({ id: 'daoba', name: '刀疤', title: '黑風寨二當家', look: '兩鬢剃光、頭頂紮髻，一道長疤從眉梢斜劈到下巴；灰衣，一把缺口大刀',
    pal: { hair: ['#4a4040', '#2a2220', '#1a1414'], skin: SK2, cloak: ['#7a7e86', '#5a5e66', '#3a3e46'], metal: ['#8a8e96', '#6a6e76', '#2a2a2e', '#1a1a1e'], leather: ['#2a2c32', '#2a2c32'], cloth: ['#1a1c22', '#2a2c32', '#5a5e66'], eye: '#ff4030' },
    acc: [['topknot', { c: ['#4a4040', '#2a2220'] }], ['scar', { c: '#c04848' }], ['stubble', { c: '#1a1414' }]],
    pose: 'low', blade: { len: 30, w: 3, curve: 4, edge: '#c8ced4', body: '#a8aeb4', back: '#6a6e74', guard: '#3a3a40', gw: 2, hilt: 5, grip: '#2a1a10', chip: true }, noseFix: true }),
  V({ id: 'yirong', name: '柳寒煙？', title: '易容刺客', look: '戴著柳寒煙的臉；眼裡卻透著紅光',
    pal: { hair: ['#3a3040', '#141018', '#0a080c'], skin: ['#fff0e8', '#ecc8b4', '#b8907c'], cloak: ['#ffffff', '#e2e8ee', '#b8c4d0'], metal: ['#d8e0e8', '#98b0c8', '#5a7a98', '#3a5a7a'], leather: ['#3a5a7a', '#3a5a7a'], cloth: ['#1a2a3a', '#98b0c8', '#d8e4f0'], eye: '#ff3030' },
    acc: [['longhair', { c: ['#3a3040', '#141018', '#0a080c'], len: 15 }], ['cap', { c: ['#3a3040', '#141018', '#0a080c'] }], ['bun', { c: ['#3a3040', '#141018', '#0a080c'] }], ['hairpin', { c: ['#a8acb4', '#98b0c8'] }], ['glow', { c: '#ff2a2a' }]],
    pose: 'reverse', blade: { len: 18, w: 2, curve: 3, edge: '#e0e4f0', body: '#3a3e4c', guard: '#1a1a22', gw: 1.5, hilt: 3, grip: '#14141a' }, noseFix: true }),
  V({ id: 'tie', name: '鐵無私', title: '副盟主・執法堂主', look: '黑鐵長袍暗紅內襯，頭戴烏紗，兩撇濃黑八字鬍；手中鐵尺，腰間鐵鍊',
    pal: { hair: BLK, skin: SK2, cloak: ['#3a3c46', '#24262e', '#18191e'], metal: ['#c8ccd4', '#9aa0aa', '#6a707a', '#4a505a'], leather: ['#9aa0aa', '#9aa0aa'], cloth: ['#2a0e0e', '#5a1a1a', '#8a3a3a'], eye: '#ffe0a0' },
    acc: [['cap', { c: BLK }], ['wusha', { c: ['#141418', '#3a3a48'] }], ['moustache', { c: '#1a1414' }]],
    pose: 'guard', blade: { len: 24, w: 3, curve: 0, square: true, edge: '#9aa0aa', body: '#5a5e66', back: '#3a3e46', guard: '#2a2a30', gw: 1, hilt: 4, grip: '#1a1a1e', rings: '#c8ccd4' }, noseFix: true }),
  V({ id: 'tuqianqiu', name: '屠千秋', title: '幽冥教教主', look: '臉色蒼白，長髮黑如墨只有一綹雪白，半張臉藏在銀色鬼面下；深紫長袍、白骨念珠、白骨扇',
    pal: { hair: ['#3a3040', '#141018', '#0a080c'], skin: PALE, cloak: ['#8a5ab0', '#6b3d8f', '#4a2a6a'], metal: ['#e6d0ff', '#a080c8', '#5a3a7a', '#3a2450'], leather: ['#2a1a3a', '#2a1a3a'], cloth: ['#140a1e', '#3a2450', '#6b3d8f'], eye: '#c080ff' },
    acc: [['longhair', { c: ['#3a3040', '#141018', '#0a080c'], len: 16 }], ['cap', { c: ['#3a3040', '#141018', '#0a080c'] }], ['whitelock', { c: '#ffffff' }], ['halfmask', { c: ['#ffffff', '#c8ccd8', '#7a8090'] }], ['beads', { c: ['#f0ece0', '#c8c0b0', '#ffffff'] }]],
    pose: 'guard', blade: { fan: true, len: 15, spread: 2.5, rib: '#e8e0d0', ribL: '#ffffff', silk: ['#f0ece0', '#d8d0c0'], rim: '#ffffff', motif: '#6b3d8f', pin: '#c080ff', glow: '#c080ff' },
    qi: { dark: '#2a0a4a', mid: '#a060ff', outer: '#7a30d0', light: '#e6d0ff', spark: '#ffffff', flash: '#c080ff' }, seal: '幽冥', noseFix: true }),
  V({ id: 'guimian', name: '鬼面護法', title: '幽冥教', look: '血紅尖帽斗篷，白色獠牙鬼面，眼洞透著紅光；一言不發，幽冥掌',
    pal: { hair: ['#e03a3a', '#a01a1a', '#6a0e0e'], skin: PALE, cloak: ['#e03a3a', '#a01a1a', '#6a0e0e'], metal: ['#a01a1a', '#6a0e0e', '#3a0808', '#2a0606'], leather: ['#1a0808', '#1a0808'], cloth: ['#0a0404', '#2a0a0a', '#5a1414'], eye: '#ff2020' },
    acc: [['hood', { c: ['#ff5a5a', '#a01a1a', '#5a0a0a'] }], ['oni', { c: ['#f2f0ea', '#b8b4a8', '#c02020', '#f2f0ea'] }]],
    pose: 'down', unarmed: true, blade: NONE, qi: { dark: '#4a0000', mid: '#ff3030', outer: '#c01010', light: '#ffc0c0', flash: '#ff3030' }, noseFix: true }),
  V({ id: 'baixs', name: '白先生', title: '聽雨樓說書人', look: '方巾長袖、山羊鬍，淡藍灰長衫；右手摺扇，左手握著醒木',
    pal: { hair: ['#4a4040', '#2a2220', '#1a1414'], skin: SK1, cloak: ['#aab8c8', '#8a9aac', '#6a7a8c'], metal: ['#eef0f4', '#c8d0d8', '#4a5a6c', '#3a4a5c'], leather: ['#4a5a6c', '#4a5a6c'], cloth: ['#2a3240', '#4a5260', '#8a9aac'], eye: '#1a1414' },
    acc: [['cap', { c: ['#4a4040', '#2a2220', '#1a1414'] }], ['scholarcap', { c: ['#2a2a30', '#141418', '#0a0a0e'] }], ['goatee', { c: ['#2a2220', '#141210'] }], ['moustache', { c: '#2a2220' }]],
    pose: 'guard', blade: { fan: true, len: 13, spread: 2.4, rib: '#6a4a24', ribL: '#8a6a3a', silk: ['#f2ead6', '#ffffff'], rim: '#d8a838', motif: '#4a5a6c', pin: '#d8a838' },
    qi: { dark: '#2a2a3a', mid: '#8a9aac', outer: '#4a5a6c', light: '#eef0f4', flash: '#c8d0d8' }, seal: '聽雨', noseFix: true }),
  V({ id: 'situ', name: '司徒鎮岳', title: '武林盟主', look: '酒紫錦袍金邊，灰白長鬚長髮，金冠嵌綠寶石；袖下手腕一道舊燒疤；雙掌泛起紫光（天機掌）',
    pal: { hair: ['#c8c8c4', '#8a8a88', '#5a5a58'], skin: SK1, cloak: ['#7a2a52', '#5a1a3a', '#3a1028'], metal: ['#ffe08a', '#d8a838', '#8e6418', '#644410'], leather: ['#d8a838', '#d8a838'], cloth: ['#1a0810', '#2a1020', '#5a1a3a'], eye: '#d080ff' },
    acc: [['longhair', { c: ['#c8c8c4', '#8a8a88', '#5a5a58'], len: 16 }], ['cap', { c: ['#c8c8c4', '#8a8a88', '#5a5a58'] }], ['crown', { c: ['#ffe08a', '#d8a838', '#2a8a6a'] }], ['longbeard', { c: ['#d8d8d4', '#8a8a88'] }]],
    pose: 'guard', unarmed: true, blade: NONE, qi: { dark: '#3a0a5a', mid: '#b04aff', outer: '#8a2ad0', light: '#f0d8ff', spark: '#ffffff', flash: '#b04aff' }, seal: '天機', noseFix: true }),
];

// ---- building a character's sheets: the hero sheet and the shoulder sheet, palette-remapped, the eye repainted,
// and the shoulder frames split into body (head cut away) and head
const ORIG = { hair: ['#ffd9b9', '#c69985', '#af9785'], skin: ['#ffc98b', '#e1924d', '#a86032'], cloak: ['#ed053e', '#810936', '#800735'],
  metal: ['#ffcc61', '#bc6c17', '#983e1d', '#8d470f'], leather: ['#671915', '#691a17'], cloth: ['#130a1b', '#573b60', '#966495'] };
const hexN = (c) => parseInt(c.slice(1), 16);
function paletteMap(pal) {
  const m = new Map();
  if (pal) for (const role in ORIG) if (pal[role]) ORIG[role].forEach((c, i) => m.set(hexN(c), hexN(pal[role][Math.min(i, pal[role].length - 1)])));
  if (pal && pal.hair) m.set(hexN('#ffdbb9'), hexN(pal.hair[0]));
  if (pal && pal.cloth) m.set(hexN('#3b2a4e'), hexN(pal.cloth[1]));
  return m;
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function remap(src, m, eye) {
  const c = canvas(src.width, src.height), x = c.getContext('2d');
  x.drawImage(src, 0, 0);
  if (!m.size && !eye) return c;
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, W = c.width;
  const at = (i) => (p[i + 3] ? (p[i] << 16) | (p[i + 1] << 8) | p[i + 2] : -1);
  const EYE = 0xed053e, G = 0x130a1b, SKL = 0xffc98b, SKD = 0x983e1d;
  const eyes = [];
  if (eye) for (let i = 4; i < p.length - 4; i += 4) if (at(i) === EYE && at(i - 4) === G && (at(i + 4) === SKL || at(i + 4) === SKD) && (i / 4) % W > 0) eyes.push(i);
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const v = m.get((p[i] << 16) | (p[i + 1] << 8) | p[i + 2]);
    if (v !== undefined) { p[i] = v >> 16; p[i + 1] = (v >> 8) & 255; p[i + 2] = v & 255; }
  }
  if (eye) { const e = hexN(eye); for (const i of eyes) { p[i] = e >> 16; p[i + 1] = (e >> 8) & 255; p[i + 2] = e & 255; } }
  x.putImageData(d, 0, 0);
  return c;
}
function splitHead(sh) { // shoulder sheet -> { body, head } with the head rows cut out of each frame
  const body = canvas(sh.width, sh.height), head = canvas(sh.width, sh.height), b = body.getContext('2d'), h = head.getContext('2d');
  b.drawImage(sh, 0, 0);
  for (let f = 0; f < 4; f++) {
    const [ox, oy] = HEADO[f];
    for (const [y, x0, x1] of HEAD_ROWS) {
      const X = f * 30 + x0 + ox, Y = y + oy, w = x1 - x0 + 1;
      if (Y < 0) continue;
      h.drawImage(sh, X, Y, w, 1, X, Y, w, 1); b.clearRect(X, Y, w, 1);
    }
  }
  return { body, head };
}
// The sheet shades the face with one of the armour's colours (#983e1d, the dark metal): under a palette where the
// armour is blue, silver or gold the nose and cheek would turn that colour. spec.noseFix repaints those face pixels in
// the character's own skin shadow (the shoulder frames, the attack row and the run row, around the eye).
function fixNose(c, src, boxes, col) {
  const x = c.getContext('2d'), s = src.getContext ? src.getContext('2d') : (() => { const t = canvas(src.width, src.height); t.getContext('2d').drawImage(src, 0, 0); return t.getContext('2d'); })();
  const v = hexN(col), r = v >> 16, g = (v >> 8) & 255, b = v & 255;
  for (const [x0, y0, w, h] of boxes) {
    const sd = s.getImageData(x0, y0, w, h).data, d = x.getImageData(x0, y0, w, h);
    for (let i = 0; i < sd.length; i += 4) if (sd[i + 3] && ((sd[i] << 16) | (sd[i + 1] << 8) | sd[i + 2]) === 0x983e1d) { d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = b; }
    x.putImageData(d, x0, y0);
  }
}
// render options: smallEyes draws every hero-sheet face with a smaller eye (the dark pixel beside the eye and the back end
// of the brow become skin) — the user's choice, on everywhere
export const OPT = { smallEyes: true, walkVariety: true };   // walkVariety: each passer-by walks his own way (candidates.js gait); false = everyone the same
function smallEyes(dst, src) {
  const W = src.width, H = src.height, sg = (() => { const c = canvas(W, H), x = c.getContext('2d'); x.drawImage(src, 0, 0); return x.getImageData(0, 0, W, H).data; })();
  const x = dst.getContext('2d'), d = x.getImageData(0, 0, W, H), p = d.data;
  const at = (X, Y) => { const i = (Y * W + X) * 4; return sg[i + 3] ? (sg[i] << 16) | (sg[i + 1] << 8) | sg[i + 2] : -1; };
  const copy = (X, Y, fx, fy) => { const i = (Y * W + X) * 4, j = (fy * W + fx) * 4; if (!p[j + 3]) return; p[i] = p[j]; p[i + 1] = p[j + 1]; p[i + 2] = p[j + 2]; p[i + 3] = 255; };
  const SKIN = new Set([0xffc98b, 0xe1924d, 0x983e1d]);
  for (let Y = 2; Y < H - 1; Y++) for (let X = 3; X < W - 1; X++) {
    if (at(X, Y) !== 0xed053e || at(X - 1, Y) !== 0x130a1b || !SKIN.has(at(X + 1, Y))) continue;
    copy(X - 1, Y, X + 1, Y);                                         // the dark pixel beside the eye becomes cheek
    if (at(X - 2, Y - 1) === 0x130a1b && SKIN.has(at(X - 2, Y - 2))) copy(X - 2, Y - 1, X - 2, Y - 2);   // a shorter brow
  }
  x.putImageData(d, 0, 0);
}
export function buildChar(spec, IMG, heroClean) {
  if (spec.skel) return { ...spec, pc: (c) => c };
  const m = paletteMap(spec.pal), eye = spec.pal ? spec.pal.eye : null;
  const shoulder = remap(IMG.shoulder, m, eye);
  const nose = spec.noseFix && spec.pal && spec.pal.skin ? spec.pal.skin[2] : null;
  if (nose) fixNose(shoulder, IMG.shoulder, IDLE_EYE.map(([ex, ey], f) => [f * 30 + ex - 3, ey - 1, 6, 5]), nose);
  if (OPT.smallEyes) smallEyes(shoulder, IMG.shoulder);
  const C = { ...spec, shoulder, ...splitHead(shoulder), pc: (c) => { const v = m.get(hexN(c)); return v === undefined ? c : '#' + v.toString(16).padStart(6, '0'); } };
  if (heroClean) {
    C.sheet = spec.original ? IMG.hero : remap(heroClean, m, eye);
    if (nose && !spec.original) fixNose(C.sheet, heroClean, [...ATK_EYE.map((e, i) => (e[2] ? null : [i * 81 + e[0] - 3, 162 + e[1] - 1, 6, 5])).filter(Boolean), ...RUN_EYE.map(([ex, ey], f) => [f * RUN.w + ex - 3, RUN.y + ey - 1, 6, 5])], nose);
    // the crouch-slash and jump-attack rows keep their smear: painted in the character's own sword-qi colours
    const sm = spec.qi ? [spec.qi.light, spec.qi.mid, spec.qi.spark || '#ffffff'] : (spec.smear || ['#c8d0dc', '#8a94a6', '#eef2f8']);
    if (!spec.original) paintSmear(C.sheet, IMG.hero, sm);
    if (OPT.smallEyes && !spec.original) smallEyes(C.sheet, heroClean);
  }
  return C;
}
// the pale blade and smear pixels of the crouch-slash (y 242, 68 wide) and jump-attack (y 312, 72 wide) rows, away from
// the head, repainted from the original sheet into the given colours [light, mid, edge]
const PALE_ALL = new Set([0xffd9b9, 0xaf9785, 0xffdbb9, 0xc69985]);
function paintSmear(sheet, orig, [L, M, E]) {
  const x = sheet.getContext('2d'), o = document.createElement('canvas'); o.width = orig.width; o.height = orig.height;
  const ox = o.getContext('2d'); ox.drawImage(orig, 0, 0);
  const rows = [{ y: 242, h: 29, w: 68, n: 4 }, { y: 312, h: 81, w: 72, n: 6, hair: [40, 29, 19, 18, 18, 18] }];
  const cl = [hexN(L), hexN(M), hexN(E)];
  for (const r of rows) {
    const src = ox.getImageData(0, r.y, r.w * r.n, r.h).data, d = x.getImageData(0, r.y, r.w * r.n, r.h), p = d.data, W = r.w * r.n;
    for (let f = 0; f < r.n; f++) {
      // the eye of this frame (the red pixel between the dark outline and the skin)
      let ex = -1, ey = -1;
      for (let y = 0; y < r.h && ex < 0; y++) for (let X = f * r.w + 1; X < (f + 1) * r.w - 1; X++) {
        const i = (y * W + X) * 4, c = (src[i] << 16) | (src[i + 1] << 8) | src[i + 2];
        if (src[i + 3] && c === 0xed053e) { const l = ((src[i - 4] << 16) | (src[i - 3] << 8) | src[i - 2]), rr = ((src[i + 4] << 16) | (src[i + 5] << 8) | src[i + 6]); if (l === 0x130a1b && (rr === 0xffc98b || rr === 0x983e1d)) { ex = X; ey = y; break; } }
      }
      for (let y = 0; y < r.h; y++) for (let X = f * r.w; X < (f + 1) * r.w; X++) {
        const i = (y * W + X) * 4; if (!src[i + 3]) continue;
        const c = (src[i] << 16) | (src[i + 1] << 8) | src[i + 2];
        if (!PALE_ALL.has(c)) continue;
        const fx = X - f * r.w;
        if (r.hair) { if (fx >= 31 && fx <= 42 && y >= r.hair[f] && y <= r.hair[f] + 11) continue; }   // his hair
        else if (ex >= 0 && Math.abs(X - ex) <= 9 && y >= ey - 12 && y <= ey + 4) continue;
        const v = c === 0xffd9b9 || c === 0xffdbb9 ? cl[0] : c === 0xc69985 ? cl[1] : cl[1];
        p[i] = v >> 16; p[i + 1] = (v >> 8) & 255; p[i + 2] = v & 255; p[i + 3] = 255;
      }
    }
    x.putImageData(d, 0, r.y);
  }
}
// the hero sheet with the attack row's blade and smear taken out (they are drawn in code, in each hero's colours)
export function cleanHeroSheet(img) {
  const c = canvas(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 162, img.width, 41), p = d.data, W = img.width;
  const PALE = new Set([0xffd9b9, 0xaf9785, 0xffdbb9, 0xc69985]);
  const cut = [null, null, (fx) => fx >= 45, (fx) => fx >= 46, (fx, y) => fx >= 42 && y >= 7, null];
  for (let y = 0; y < 41; y++) for (let X = 0; X < W; X++) {
    const f = Math.floor(X / 81), fx = X % 81, i = (y * W + X) * 4;
    if (f > 5 || !cut[f] || !p[i + 3]) continue;
    if (PALE.has((p[i] << 16) | (p[i + 1] << 8) | p[i + 2]) && cut[f](fx, y)) p[i + 3] = 0;
  }
  x.putImageData(d, 0, 162);
  return c;
}

// ---- the figure in the shoulder sheet: body part (sprite without the head, arm, blade, fist) and head part
// (accessories behind, the head pixels, accessories in front). bx, by: the frame's top-left. Facing right.
export function drawFigure(g, C, f, bx, by, fist, ang, o = {}) {
  const part = o.part || 'all', sil = !!o.sil, a = o.a || 0;
  const [fx0, fy0] = [[0, 0], [1, -1], [0, 0], [0, 0]][f], [ex, ey] = IDLE_EYE[f];
  const fx = bx + fist[0] + fx0, fy = by + fist[1] + fy0;
  if (part !== 'head') {
    g.drawImage(o.wholeFace ? C.shoulder : C.body, f * 30, 0, 30, 43, bx, by, 30, 43);
    drawAcc(g, C, 'body', bx + ex, by + ey, a, sil);
    drawArm(g, C, bx + fx0, by + fy0, fx, fy, sil);
    if (o.preBlade) o.preBlade(fx, fy);
    if (o.blade !== false) {
      g.save(); g.beginPath(); g.rect(-1000, -1000, 4000, 1000 + (o.ground ?? 1e4) + 1); g.clip();
      drawBlade(g, fx, fy, ang, C.blade, 1, o.shine ?? -1, sil ? '#000' : null, { a, open: o.open });
      g.restore();
    }
    drawFist(g, C, fx, fy, sil);
  }
  if (part !== 'body') {
    drawAcc(g, C, 'back', bx + ex, by + ey, a, sil);
    if (o.wholeFace) { const hy = HEADO[f][1]; g.drawImage(C.shoulder, f * 30 + 11, 0, 10, 12 + hy, bx + 11, by, 10, 12 + hy); }  // the swordsman's face over the blade, as the scene always drew it
    else g.drawImage(C.head, f * 30, 0, 30, 43, bx, by, 30, 43);
    drawAcc(g, C, 'head', bx + ex, by + ey, a, sil);
  }
  return { fx, fy, ex: bx + ex, ey: by + ey };
}
