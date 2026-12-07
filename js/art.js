// The art: the PixelLab backdrops, houses, roof and ground strips and tower panels (assets/env_pl, see CREDITS.md and
// tools/pixellab/bg_manifest.json), drawn in their own colours; and Moonshadow Castle II's open-licence sheets (props,
// trees, graves, the backdrops of the themes no map uses), recoloured per place the way Moonshadow's env.js does it
// (each pixel's brightness mapped onto a ramp of colours, here with any number of stops). The PixelLab houses are
// painted in neutral greys and recoloured per theme (walls and roof on their own ramps).
import { canvas, hex, rgb, clamp, rnd, rng, R, px, shade, mix } from './util.js';
import { cleanHeroSheet } from './cast.js';
import { FOLK_LOOKS } from './folk_looks.js';
import { PL, plFile, plImgKey } from './pl.js';

const FILES = {
  icons: 'sprites/icons.png', hero: 'sprites/hero.png', shoulder: 'sprites/hero_shoulder.png', wolf: 'sprites/wolf.png', hound: 'sprites/hound.png',
  skyClouds: 'env/sky-clouds.png', skyMoon: 'env/sky-moon.png', crags: 'env/crags.png', clouds: 'env/clouds.png', graves: 'env/graves.png',
  props: 'env/props.png', tree: 'env/tree.png', cem: 'env/cem-objects.png',
  mdFar: 'env/md-montain-far.png', mdMtn: 'env/md-mountains.png', mdTrees: 'env/md-trees.png',
};
// the PixelLab backgrounds: IMG['env_' + id]
export const ENV_PL = ['sky_morning', 'sky_bamboo', 'sky_market', 'sky_river', 'sky_lake', 'sky_snow', 'sky_pass', 'sky_dusk', 'sky_desert', 'sky_ridge', 'sky_festival',
  'mtn_far_morning', 'mtn_far_coast', 'mtn_far_snow', 'mtn_far_pass', 'mtn_mid_morning', 'mtn_mid_coast', 'mtn_mid_market', 'mtn_mid_river', 'mtn_mid_snow', 'crags_pass',
  'trees_morning', 'trees_bamboo', 'trees_snow', 'trees_pass', 'redrock_mid_dusk', 'redrock_near_dusk', 'redrock_mid_desert', 'redrock_near_desert',
  'forest_back_ridge', 'forest_mid_ridge', 'forest_front_ridge', 'pagodas_market', 'palace_festival',
  'house_hall', 'house_shop', 'house_hut', 'house_cottage', 'tower_redrock', 'tower_watch', 'tower_cave', 'tower_pagoda', 'tower_falls',
  'tiles_stone', 'tiles_grass', 'tiles_dirt', 'tiles_sand', 'tiles_snow', 'tiles_planks', 'tiles_wood',
  'roof_grey', 'roof_thatch', 'roof_snow', 'roof_jade', 'roof_gold', 'roof_night'];
for (const k of ENV_PL) FILES['env_' + k] = 'env_pl/' + k + '.png';
for (const k in FOLK_LOOKS) FILES['folk_' + k] = 'sprites/folk/' + k + '.png';   // the townsfolk sheets (folk.js)
for (const k in PL) FILES[plImgKey(k)] = plFile(k);   // the PixelLab character sheets (pl.js)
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
// a tint over everything (night, dusk): multiply-ish towards a colour, keeping alpha
export function tint(im, col, k) {
  const c = canvas(im.width, im.height), x = c.getContext('2d'); x.drawImage(im, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.globalAlpha = k; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
  return c;
}

// ---- the houses: PixelLab flat front elevations with their roofs (house_<kind>.png), in neutral greys. In image pixels:
// roof: the rows of each roof band (recoloured onto the theme's roof, the rest onto its walls); door: the centre of the
// doorway and its width (where the keeper stands and the party enters); sign: the centre and top of the signboard
const WALLS = {
  hall: { roof: [[0, 57], [92, 127]], door: 108, doorW: 54, sign: [108, 129], lamp: 138 },
  shop: { roof: [[0, 56]], door: 165, doorW: 30, sign: [116, 59], lamp: 66 },
  hut: { roof: [[0, 70]], door: 111, doorW: 30, sign: [87, 72], lamp: 80 },
  cottage: { roof: [[33, 79]], door: 112, doorW: 24, sign: [112, 80], lamp: 86 },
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
      const strip = st.strip && stripPx(st.strip);
      if (strip) { // the PixelLab roof strip (64x32: ridge cap on top, tile rows below), running down the roof's slope
        const row = y - Math.floor(yt), sy = row < 32 ? row : 8 + ((row - 8) % 24), i = (sy * 64 + (((x - Math.floor(x0)) % 64) + 64) % 64) * 4;
        c = 'rgb(' + strip[i] + ',' + strip[i + 1] + ',' + strip[i + 2] + ')';
        if (y >= yb - 2) c = shade(st.tiles[0], -0.2);
      } else if (st.thatch) {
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
      if (st.snow && !strip && y < yt + 2 + ((x * 13) % 5 > 2 ? 2 : 1) + (x % 9 === 0 ? 1 : 0)) c = y === Math.floor(yt) ? '#ffffff' : st.snow;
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
// the pixels of a PixelLab roof strip (cached)
function stripPx(name) { return cached('strip:' + name, () => { const im = IMG['env_roof_' + name], c = canvas(64, 32), g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, 64, 32).data; }); }
// a whole building: the PixelLab house with its grey roof put on the theme's roof ramp and its grey plaster, stone and
// shadows on the theme's walls; coloured pixels (timber, posts, goods) are pulled part of the way onto the walls' ramp so
// they sit in the theme's light. Returns the canvas and where its door and signboard are.
const lum = (r, g, b) => (r * 0.3 + g * 0.59 + b * 0.11) / 255;
function onRamp(S, t) { const n = S.length - 1, u = Math.max(0, Math.min(1, t)) * n, j = Math.min(n - 1, Math.floor(u)), k = u - j, a = S[j], b = S[j + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
export function buildHouse(kind, wallStops, roofSt, seed = 1, warm = null) {
  const key = ['house', kind, wallStops.join(), JSON.stringify(roofSt), warm && warm.join()].join('|');
  return cached(key, () => {
    const W = WALLS[kind], im = IMG['env_house_' + kind], c = canvas(im.width, im.height), g = c.getContext('2d');
    g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data, w = c.width;
    const T = roofSt.tiles, ridge = roofSt.ridge || shade(T[0], -0.3);
    const roofRamp = [shade(ridge, -0.5), ridge, T[0], T[1], T[2], shade(T[2], roofSt.thatch ? 0.2 : 0.3)].map(hex), wallRamp = wallStops.map(hex);
    const dark = lum(...wallRamp[1]) < 0.2;   // a night theme: the timber goes most of the way into the dark
    const inRoof = (y) => W.roof.some(([a, b]) => y >= a && y < b);
    for (let y = 0; y < c.height; y++) {
      const rf = inRoof(y);
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4; if (!p[i + 3]) continue;
        const r0 = p[i], g0 = p[i + 1], b0 = p[i + 2], mx = Math.max(r0, g0, b0), mn = Math.min(r0, g0, b0), sat = mx ? (mx - mn) / mx : 0, l = lum(r0, g0, b0);
        if (warm && r0 > 150 && r0 - b0 > 70 && g0 > 90) continue;
        let o;
        if (sat < 0.22) o = rf ? onRamp(roofRamp, l / 0.62) : onRamp(wallRamp, l * 1.12);
        else { const k = dark ? 0.7 : 0.4, q = onRamp(wallRamp, l * 1.12); o = [r0 + (q[0] - r0) * k, g0 + (q[1] - g0) * k, b0 + (q[2] - b0) * k]; }
        p[i] = o[0]; p[i + 1] = o[1]; p[i + 2] = o[2];
      }
    }
    g.putImageData(d, 0, 0);
    if (roofSt.snow) { // snow lying on the top edge of every roof band
      const a = g.getImageData(0, 0, c.width, c.height).data;
      for (const [y0, y1] of W.roof) for (let x = 0; x < w; x++) for (let y = y0; y < y1; y++) if (a[(y * w + x) * 4 + 3]) { const L = 2 + ((x * 13) % 5 > 2 ? 1 : 0); R(g, x, y, 1, L, roofSt.snow); px(g, x, y, '#ffffff'); break; }
    }
    return { cv: c, w: c.width, h: c.height, door: W.door, doorW: W.doorW, sign: W.sign, lamp: W.lamp };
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

// ---- ground strips: the PixelLab tiles_<style>.png (64 x 40, surface row on top), tiled along the ground line
export function groundTile(style) { return IMG['env_tiles_' + style]; }
export { clamp, rnd };
