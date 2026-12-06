// The art: Moonshadow Castle II's open-licence sheets and backdrops (see CREDITS.md), loaded and recoloured per place.
// Backdrops are recoloured the way Moonshadow's env.js does it (each pixel's brightness mapped onto a ramp of colours,
// here with any number of stops), the houses are the gothicvania-town houses' walls under a Chinese roof drawn in code.
import { canvas, hex, rgb, clamp, rnd, rng, R, px, shade, mix } from './util.js';
import { cleanHeroSheet } from './cast.js';

const FILES = {
  icons: 'sprites/icons.png', hero: 'sprites/hero.png', shoulder: 'sprites/hero_shoulder.png', wolf: 'sprites/wolf.png', hound: 'sprites/hound.png',
  npcBearded: 'sprites/npc-bearded.png', npcHat: 'sprites/npc-hat-man.png', npcOld: 'sprites/npc-oldman.png', npcWoman: 'sprites/npc-woman.png',
  skyClouds: 'env/sky-clouds.png', skyMoon: 'env/sky-moon.png', crags: 'env/crags.png', clouds: 'env/clouds.png', graves: 'env/graves.png',
  houses: 'env/houses.png', props: 'env/props.png', tree: 'env/tree.png', cem: 'env/cem-objects.png',
  mdBg: 'env/md-bg.png', mdFar: 'env/md-montain-far.png', mdMtn: 'env/md-mountains.png', mdTrees: 'env/md-trees.png', mdFg: 'env/md-foreground-trees.png',
  foBack: 'env/fo-back-trees.png', foMid: 'env/fo-middle-trees.png', foFront: 'env/fo-front-trees.png', foLights: 'env/fo-lights.png',
  rpBack: 'env/rp-back.png', rpMid: 'env/rp-middle.png', rpNear: 'env/rp-near.png',
};
// MoikMellah's MV Platformer layers (CC0), for the passers-by and the masked foes (mv.js)
for (const n of ["f_base_light", "f_base_medium", "f_base_pale", "f_hair_bob_black", "f_hair_buns_black", "f_hair_buns_brown", "f_hair_long_black", "f_hat_bandanna_gray", "f_hat_bandanna_red", "f_hat_floppy_brown", "f_outfit_robe_blue", "f_outfit_robe_brown", "f_outfit_robe_gray", "f_outfit_robe_red", "f_outfit_thief_brown", "m_base_dark", "m_base_light", "m_head_hair_dark00", "m_head_hair_dark01", "m_head_hair_light00", "m_head_hair_light01", "m_head_ninja_gray", "m_head_ninja_red", "m_outfit_lightarmor", "m_outfit_ninja_gray", "m_outfit_ninja_red"]) FILES['mv_' + n] = 'sprites/mv/' + n + '.png';
export const IMG = {};
export const ART = {};

export function loadArt(onProgress) {
  const list = Object.entries(FILES); let done = 0;
  return Promise.all(list.map(([k, src]) => new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => { IMG[k] = im; done++; if (onProgress) onProgress(done / list.length); res(); };
    im.onerror = () => rej(new Error('missing ' + src));
    im.src = 'assets/' + src;
  }))).then(() => {
    ART.heroClean = cleanHeroSheet(IMG.hero);
    ART.hound = recolour(IMG.hound, ['#120a06', '#3e2814', '#7a5430', '#c09868'], 1.5);
    ART.wolfGrey = recolour(IMG.wolf, ['#1a1c22', '#4a4e5a', '#8a909e', '#d4d8e0'], 1.1);
  });
}

// ---- colour
const cache = new Map();
// brightness mapped onto the stops (dark to light); warm: keep strongly warm pixels (lit windows, lamps) as a glow
export function recolour(im, stops, gain = 1.25, sub = null, warm = null) {
  const [sx, sy, w, h] = sub || [0, 0, im.width, im.height];
  const c = canvas(w, h), x = c.getContext('2d');
  x.drawImage(im, sx, sy, w, h, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h), p = d.data, S = stops.map(hex), n = S.length - 1;
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    if (warm && p[i] > 150 && p[i] - p[i + 2] > 70 && p[i + 1] > 90) { const k = p[i] / 255; p[i] = warm[0] * k; p[i + 1] = warm[1] * k; p[i + 2] = warm[2] * k; continue; }
    const l = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 255, t = Math.min(1, l * gain) * n, j = Math.min(n - 1, Math.floor(t)), k = t - j;
    const u = S[j], v = S[j + 1];
    p[i] = u[0] + (v[0] - u[0]) * k; p[i + 1] = u[1] + (v[1] - u[1]) * k; p[i + 2] = u[2] + (v[2] - u[2]) * k;
  }
  x.putImageData(d, 0, 0);
  return c;
}
export function cached(key, make) { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); }
// exact colour swaps (for the town folk's clothes)
export function remapExact(im, map) {
  const c = canvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data, M = new Map(Object.entries(map).map(([a, b]) => [parseInt(a, 16), hex(b)]));
  for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const v = M.get((p[i] << 16) | (p[i + 1] << 8) | p[i + 2]); if (v) { p[i] = v[0]; p[i + 1] = v[1]; p[i + 2] = v[2]; } }
  x.putImageData(d, 0, 0);
  return c;
}
// a tint over everything (night, dusk): multiply-ish towards a colour, keeping alpha
export function tint(im, col, k) {
  const c = canvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.globalAlpha = k; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
  return c;
}

// ---- the town folk: four sheets from gothicvania-town, their clothes recoloured to robes
export const NPC_SHEETS = {
  bearded: { img: 'npcBearded', w: 40, h: 47, idle: 5, walk: 6, wy: 47 },
  hat: { img: 'npcHat', w: 39, h: 52, idle: 4, walk: 6, wy: 52 },
  old: { img: 'npcOld', w: 34, h: 42, idle: 8, walk: 12, wy: 42 },
  woman: { img: 'npcWoman', w: 37, h: 46, idle: 7, walk: 6, wy: 46 },
};
export const NPC_LOOKS = {
  // the innkeeper's apron stays white; sleeves and trousers to indigo
  keeper: ['bearded', { '421e2f': '#26304e', '572834': '#2e2a3a', '582935': '#2e2a3a' }],
  butcher: ['bearded', { '421e2f': '#4a2e1e', '572834': '#3a3030', '582935': '#3a3030' }],
  fisher: ['bearded', { '421e2f': '#2c4a5a', '572834': '#3a4450', '582935': '#3a4450', 'ffd9b9': '#d8cfb4', 'd1b59f': '#aea486' }],
  youth: ['hat', { '421e2f': '#1c1c26', '983e1d': '#3a5a8a', '7d2214': '#263c62', '572834': '#2e3040' }],
  youthG: ['hat', { '421e2f': '#1c1c26', '983e1d': '#4a7a4a', '7d2214': '#2e5432', '572834': '#3a3428' }],
  youthB: ['hat', { '421e2f': '#2a1c14', '983e1d': '#8a6034', '7d2214': '#5e3e1e', '572834': '#3a2e26' }],
  elder: ['old', { '810936': '#5a6478', '5a1236': '#3a4052' }],
  elderB: ['old', { '810936': '#7a5a3a', '5a1236': '#4e3824' }],
  elderR: ['old', { '810936': '#8a2a2a', '5a1236': '#5a1818' }],
  lady: ['woman', { '810936': '#2e8a72', '5a1236': '#1c5a4a' }],
  ladyB: ['woman', { '810936': '#3a5a9a', '5a1236': '#24386a' }],
  ladyP: ['woman', { '810936': '#c0587a', '5a1236': '#7e3050' }],
  ladyR: ['woman', { '810936': '#a01e2a', '5a1236': '#6a1018' }],
  ladyW: ['woman', { '810936': '#8a96aa', '5a1236': '#5a6478' }],
};
export function npcSheet(look) {
  return cached('npc:' + look, () => { const [s, map] = NPC_LOOKS[look]; return remapExact(IMG[NPC_SHEETS[s].img], map); });
}

// ---- the houses: the walls of the three gothicvania-town houses, recoloured, under a Chinese roof drawn in code
const WALLS = {
  hut: { sx: 38, sy: 124, w: 154, h: 126, front: 40, door: 98, doorW: 30 },
  hall: { sx: 241, sy: 98, w: 202, h: 152, front: 43, door: 82, doorW: 36, tier: 80 },
  shop: { sx: 470, sy: 160, w: 213, h: 90, front: 40, door: 165, doorW: 30 },
  cottage: { sx: 38, sy: 170, w: 154, h: 80, front: 40, door: 98, doorW: 30 },
};
// roof styles: tiles [groove, mid, light], ridge colour, eave tips (how far the ends curl up)
export function paintRoof(g, x0, w, yBase, h, st, seed = 1, front = 0) {
  const T = st.tiles, ridge = st.ridge || shade(T[0], -0.3), up = st.thatch ? 0 : (st.curl ?? 6), ins = Math.min(w * 0.3, h * 0.9);
  const mid = x0 + w / 2, r = rng(seed);
  const top = yBase - h;
  const upAt = (x) => { const d = Math.abs(x - mid) / (w / 2); return Math.round(up * Math.pow(d, 5)); };
  const topAt = (x) => {
    const d = x < x0 + ins ? (x0 + ins - x) / ins : x > x0 + w - ins ? (x - (x0 + w - ins)) / ins : 0;
    return top + 3 + (h - 3) * (1 - (1 - d) * (1 - d)) * 0.98;
  };
  for (let x = Math.floor(x0); x < x0 + w; x++) {
    const yt = Math.round(topAt(x)) - upAt(x) * 0.6, yb = yBase - upAt(x);
    if (yb <= yt) continue;
    const side = front && x < x0 + front;   // over the house's dark side wall
    for (let y = Math.floor(yt); y < yb; y++) {
      let c;
      if (st.thatch) {
        const band = Math.floor((y - top + Math.sin(x * 0.7) * 1.5) / 3) % 2;
        c = (x * 7 + y * 3) % 11 === 0 ? T[0] : band ? T[1] : T[2];
        if (y >= yb - 2) c = T[0];
      } else {
        const k = (x - Math.floor(x0)) % 4;
        c = k === 0 ? T[0] : k === 1 ? T[2] : T[1];
        if ((y - top) % 6 === 5) c = shade(c, -0.25);
        if (y >= yb - 2) c = (x % 4 < 2) ? T[2] : T[0];   // the row of round tile ends
      }
      if (side) c = shade(c, -0.35);
      if (st.snow && y < yt + 2 + ((x * 13) % 5 > 2 ? 2 : 1) + (x % 9 === 0 ? 1 : 0)) c = y === Math.floor(yt) ? '#ffffff' : st.snow;
      g.fillStyle = c; g.fillRect(x, y, 1, 1);
    }
    if (st.snow && x % 7 === 3 && r() < 0.6) { const L = 1 + Math.floor(r() * 3); R(g, x, yb, 1, L, '#dfeaf8'); }   // icicles
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, yb, 1, 2);    // the shadow under the eave
  }
  if (!st.thatch) { // the ridge and its curled ends
    const a = x0 + ins - 4, b = x0 + w - ins + 4;
    R(g, a, top, b - a, 4, ridge); R(g, a, top, b - a, 1, shade(ridge, 0.35));
    if (st.snow) R(g, a, top - 1, b - a, 2, '#f4f8ff');
    for (const [ex, dir] of [[a, -1], [b, 1]]) {
      R(g, ex - (dir < 0 ? 3 : 0), top - 3, 3, 7, ridge);
      px(g, ex + dir * 3, top - 4, ridge); px(g, ex + dir * 3, top - 5, ridge); px(g, ex + dir * 2, top - 6, ridge); px(g, ex + dir * 1, top - 6, shade(ridge, 0.3));
    }
    if (st.pearl) { R(g, mid - 2, top - 5, 5, 5, st.pearl); px(g, mid, top - 6, st.pearl); }
  }
}
// a whole building: walls + roof (+ a middle eave on the hall); returns the canvas and where its door and eaves are
export function buildHouse(kind, wallStops, roofSt, seed = 1, warm = null) {
  const key = ['house', kind, wallStops.join(), JSON.stringify(roofSt), warm && warm.join()].join('|');
  return cached(key, () => {
    const W = WALLS[kind], ov = 10, roofH = kind === 'hall' ? 40 : kind === 'shop' ? 34 : 32;
    const c = canvas(W.w + 2 * ov, W.h + roofH + 8), g = c.getContext('2d');
    const wall = recolour(IMG.houses, wallStops, 1.3, [W.sx, W.sy, W.w, W.h], warm);
    const y0 = roofH + 8;
    g.drawImage(wall, ov, y0);
    // red posts at the corners of the front face
    if (roofSt.posts) { R(g, ov + W.front, y0, 4, W.h, roofSt.posts); R(g, ov + W.front + 1, y0, 1, W.h, shade(roofSt.posts, 0.25)); R(g, ov + W.w - 4, y0, 4, W.h, roofSt.posts); R(g, ov + W.w - 3, y0, 1, W.h, shade(roofSt.posts, 0.25)); }
    paintRoof(g, 0, c.width, y0 + 2, roofH, roofSt, seed, ov + W.front - 4);
    if (W.tier) paintRoof(g, ov + W.front - 8, W.w - W.front + 16, y0 + W.tier + 6, 11, { ...roofSt, curl: 3, snow: roofSt.snow }, seed + 3);
    return { cv: c, w: c.width, h: c.height, door: ov + W.door, doorW: W.doorW, eave: y0, front: ov + W.front, tier: W.tier ? y0 + W.tier + 6 : 0 };
  });
}

// ---- pieces of the pack props (gothicvania-town props.png)
export const PROP_RECTS = {
  crates: [16, 12, 73, 68], crate: [16, 109, 40, 35], sign: [116, 16, 46, 48], barrel: [166, 28, 34, 38], cart: [109, 82, 93, 75],
  lamp: [223, 49, 35, 108], well: [269, 95, 65, 65],
};
export function prop(name, stops, gain = 1.3, warm = null) {
  return cached('prop:' + name + stops.join() + (warm || ''), () => recolour(IMG.props, stops, gain, PROP_RECTS[name], warm));
}
export function bigTree(stops) { return cached('tree:' + stops.join(), () => recolour(IMG.tree, stops, 1.25, [0, 0, 208, 230])); }
// cemetery objects: gravestones and dead trees
export const CEM_RECTS = { grave1: [19, 155, 21, 37], grave2: [59, 152, 27, 40], grave3: [109, 159, 27, 33], grave4: [157, 154, 19, 38], deadTree: [193, 75, 166, 117], crossGrass: [372, 127, 77, 65], bush: [480, 163, 34, 29], statue: [530, 117, 63, 75], deadTree2: [608, 75, 166, 117], bigDead: [784, 22, 176, 170] };
export function cem(name, stops) { return cached('cem:' + name + stops.join(), () => recolour(IMG.cem, stops, 1.3, CEM_RECTS[name])); }

// ---- ground strips (64 x 32), drawn in code per style
export function groundTile(style, cols, seed = 3) {
  return cached('ground:' + style + cols.join(), () => {
    const c = canvas(64, 40), g = c.getContext('2d'), r = rng(seed), [d, m, l, e] = cols;
    R(g, 0, 0, 64, 40, m);
    if (style === 'stone') {
      for (let row = 0; row < 5; row++) {
        const y = 2 + row * 8, off = row % 2 ? 0 : 10;
        for (let x = -20 + off; x < 64; x += 20) {
          const w = 18 + Math.floor(r() * 3);
          R(g, x + 1, y + 1, w, 6, row === 0 ? l : mix(m, l, r() * 0.5));
          R(g, x + 1, y + 6, w, 1, d); px(g, x + 2, y + 1, e || l);
        }
      }
      R(g, 0, 0, 64, 2, d); R(g, 0, 0, 64, 1, l);
    } else if (style === 'dirt' || style === 'grass') {
      for (let i = 0; i < 90; i++) px(g, r() * 64, 4 + r() * 36, r() < 0.5 ? d : l);
      for (let i = 0; i < 10; i++) R(g, r() * 64, 8 + r() * 30, 3 + r() * 4, 1, d);
      if (style === 'grass') { R(g, 0, 0, 64, 4, e); for (let x = 0; x < 64; x++) { const hh = 1 + Math.floor(r() * 4); R(g, x, 4, 1, hh, x % 3 ? e : shade(e, -0.3)); if (r() < 0.3) px(g, x, 0, shade(e, 0.3)); } }
      else { R(g, 0, 0, 64, 2, l); }
    } else if (style === 'sand') {
      for (let i = 0; i < 140; i++) px(g, r() * 64, 2 + r() * 38, r() < 0.5 ? d : l);
      R(g, 0, 0, 64, 2, l); for (let x = 0; x < 64; x += 8) R(g, x + r() * 4, 10 + r() * 20, 5, 1, d);
    } else if (style === 'planks') {
      for (let y = 0; y < 40; y += 6) { R(g, 0, y, 64, 1, d); for (let x = (y / 6) % 2 ? 0 : 16; x < 64; x += 32) R(g, x, y, 1, 6, d); }
      R(g, 0, 0, 64, 1, l); for (let i = 0; i < 30; i++) px(g, r() * 64, r() * 40, l);
      R(g, 0, 14, 64, 26, shade(m, -0.45)); for (let x = 6; x < 64; x += 16) R(g, x, 14, 4, 26, d);   // the posts under the boards
    } else if (style === 'snow') {
      for (let i = 0; i < 80; i++) px(g, r() * 64, 3 + r() * 37, r() < 0.6 ? d : l);
      R(g, 0, 0, 64, 3, l); R(g, 0, 0, 64, 1, '#ffffff'); for (let x = 0; x < 64; x += 5) R(g, x + r() * 3, 3, 3, 1, l);
    } else if (style === 'wood') {
      for (let y = 0; y < 40; y += 5) { R(g, 0, y, 64, 1, d); }
      for (let i = 0; i < 40; i++) px(g, r() * 64, r() * 40, l);
      R(g, 0, 0, 64, 2, l);
    }
    return c;
  });
}
export { clamp, rnd };
