// Climbing a ladder, rope or cliff: the party member seen from behind, hands over hands and feet stepping up in turn.
// Drawn in code from the member's palette (cast.js HEROES): the hair from behind (ponytail, spikes, bun and long hair,
// a shaved head, silver hair with the horn band), the robe, the sleeves reaching up, the weapon slung across the back.
// Four frames: left hand high and right foot up, both moving, right hand high and left foot up, both moving.
import { canvas } from './util.js';

const W = 40, H = 64, OX = 20, OY = 60;   // the sprite canvas and its anchor (between the feet, on the rung)
const INK = '#0a0806';
const cache = new Map();
const beltY0 = (top) => top + 11;

// per member: what the back shows
const LOOK = {
  yirui: { hair: 'ponytail', band: ['#2f6fd0', '#1a4a9a'], ring: '#c8ccd4', tassel: '#3ab08a', weapon: 'blade' },
  yishuo: { hair: 'spiky', band: ['#d82a2a', '#8a1a1a'], weapon: 'ball', short: 3 },
  liu: { hair: 'long', bun: true, pin: ['#d8dce4', '#a8c4dc'], hairLen: 18, skirt: true, weapon: 'sword' },
  kuchan: { hair: 'bald', robe: 'monk', weapon: 'staff' },
  leng: { hair: 'long', horns: ['#ffe080', '#d8a838', '#c81030'], hairLen: 20, robeLong: true, weapon: 'spear' },
};

function pxs(g, c, pts) { g.fillStyle = c; for (const [x, y] of pts) g.fillRect(OX + x, OY + y, 1, 1); }
function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(OX + x, OY + y, w, h); }
// a thick pixel line (brush w x w), for sleeves, legs, weapon shafts
function line(g, x0, y0, x1, y1, w, c) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); g.fillStyle = c;
  for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); g.fillRect(OX + x - (w >> 1), OY + y - (w >> 1), w, w); }
}
// a dark outline round everything drawn, like the other sprites
function outline(c) {
  const g = c.getContext('2d'), d = g.getImageData(0, 0, W, H), p = d.data, o = new Uint8ClampedArray(p);
  const a = (x, y) => x >= 0 && y >= 0 && x < W && y < H && p[(y * W + x) * 4 + 3] > 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (a(x, y)) continue;
    if (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1)) { const i = (y * W + x) * 4; o[i] = 10; o[i + 1] = 8; o[i + 2] = 6; o[i + 3] = 255; }
  }
  d.data.set(o); g.putImageData(d, 0, 0);
}

// spec: the member's HEROES entry; blade: what they carry now (an equipped weapon's look); f: frame 0..3
export function climber(id, spec, blade, f) {
  const key = id + ':' + f + ':' + (blade ? (blade.len || 0) + '/' + (blade.shaft || 0) + (blade.body || '') : '');
  if (cache.has(key)) return cache.get(key);
  const c = canvas(W, H), g = c.getContext('2d');
  const P = spec.pal, L = LOOK[id] || { hair: 'cap' }, s = L.short || 0;
  const skin = P.skin, hair = P.hair, cloak = P.cloak, cloth = P.cloth, shoe = P.leather[0];
  // the phase: which hand is high, which foot is up
  const side = f < 2 ? -1 : 1, mid = f % 2 === 1;   // side: the high hand (-1 left); mid: hands passing
  const hiY = mid ? -42 + s : -46 + s, loY = mid ? -38 + s : -34 + s;
  const footUp = mid ? -3 : -7;
  const top = -30 + s;   // the shoulders

  // ---- legs: the foot opposite the high hand is up, knee out
  for (const lr of [-1, 1]) {
    const up = lr === -side, fy = up ? footUp : 0, kx = lr * (up ? 5 : 3), hx = lr * 2;
    const pant = cloth[1], pantD = cloth[0];
    line(g, hx, -13 + s, kx, up ? fy - 5 : -7, 3, pant);
    line(g, kx, up ? fy - 5 : -7, kx - lr, fy - 2, 3, pant);
    rect(g, kx - lr - 1, fy - 2, 3, 1, pantD);
    rect(g, kx - lr - 2 + (lr > 0 ? 1 : 0), fy - 1, 4, 2, shoe);
    if (up) rect(g, kx - lr - 1, fy, 3, 1, '#5a4a40');   // the sole, seen from behind as the foot lifts
  }
  // ---- the robe
  const hem = L.skirt ? -6 : L.robeLong ? -9 : -13 + s;
  const robeC = L.robe === 'monk' ? [cloth[2], cloth[1], cloth[0]] : cloak;
  // ---- arms: sleeves up to the hands on the rung (drawn first: behind the head and the back, the high hand shows over the head)
  for (const lr of [-1, 1]) {
    const high = lr === side, hx = lr * 2, hyy = high ? hiY : loY, sx = lr * 5, sy = top + 2;
    const ex = high ? lr * 7 : lr * 9, ey = high ? top - 6 : top + 1;   // the elbow
    line(g, sx, sy, ex, ey, 3, robeC[1]);
    line(g, ex, ey, hx + lr, hyy + 2, 3, robeC[lr < 0 ? 0 : 2]);
    rect(g, ex - 1, ey - 1, 1, 1, robeC[0]);
    rect(g, hx - 1, hyy, 3, 3, skin[1]); rect(g, hx - 1, hyy, 3, 1, skin[0]); rect(g, hx - lr, hyy + 2, 1, 1, skin[2]);
  }
  for (let y = top + 1; y <= hem; y++) {
    const t = (y - top) / (hem - top), half = Math.round(5 + t * (L.skirt || L.robeLong ? 3 : 1.5));
    rect(g, -half, y, half * 2, 1, robeC[1]);
    rect(g, -half, y, 2, 1, robeC[0]);
    rect(g, half - 2, y, 2, 1, robeC[2]);
  }
  rect(g, -5, top, 10, 2, robeC[1]); rect(g, -5, top, 2, 1, robeC[0]);
  // the seam down the back
  for (let y = top + 3; y <= beltY0(top) - 1; y += 3) rect(g, 0, y, 1, 2, robeC[2]);   // the back seam
  if (L.robe === 'monk') { // the red kasaya over the left shoulder, crossing to the right hip
    line(g, -5, top + 1, 5, top + 13, 3, cloak[1]); line(g, -5, top, 5, top + 12, 1, cloak[0]);
  }
  // the sash
  const beltY = top + 11;
  rect(g, -6, beltY, 12, 2, L.robe === 'monk' ? cloak[2] : P.leather[0] === P.leather[1] && L.weapon === 'ball' ? P.leather[0] : cloth[0]);
  if (L.weapon === 'blade') rect(g, -6, beltY, 12, 1, P.metal[2]);
  if (L.tassel) rect(g, 3, beltY + 2, 1, 4, L.tassel);

  // ---- the weapon across the back
  const B = blade || spec.blade || {};
  if (L.weapon === 'blade' || L.weapon === 'sword') {
    line(g, -5, beltY + 3, 6, top - 8, 1, B.body || '#9aa8b8');
    line(g, -4, beltY + 3, 6, top - 7, 1, B.edge || '#dfe6ee');
    rect(g, 4, top - 6, 3, 1, B.guard || '#c8a040');
    line(g, 6, top - 8, 8, top - 12, 1, B.grip || '#2a1a16');
    rect(g, 8, top - 13, 1, 1, B.pommel || '#c8ccd4');
  } else if (L.weapon === 'staff' || L.weapon === 'spear') {
    line(g, -8, -4, 9, top - 18, 2, B.grip || B.body || '#6a4a2a');
    if (L.weapon === 'staff') { pxs(g, B.rings || '#ffe080', [[9, top - 22], [11, top - 20], [7, top - 20], [10, top - 23], [8, top - 23], [9, top - 19]]); rect(g, 8, top - 21, 2, 2, B.pommel || '#d8a838'); }
    else { line(g, 9, top - 18, 12, top - 25, 1, B.edge || '#fff0e0'); line(g, 10, top - 18, 12, top - 24, 1, B.body || '#c8a060'); rect(g, 8, top - 18, 3, 2, B.guard || '#c81030'); }
  } else if (L.weapon === 'ball') {
    const bc = B.c || ['#f6f4ee', '#c8c4b8', '#16141a'];
    rect(g, 4, beltY + 1, 4, 4, bc[0]); rect(g, 6, beltY + 3, 2, 2, bc[1]); pxs(g, bc[2], [[5, beltY + 2], [7, beltY + 1], [4, beltY + 4]]);
  }

  // ---- the head from behind
  const hy = top - 12;   // the crown
  const hairC = L.hair === 'bald' ? skin : hair;
  if (L.hair === 'long') { // long hair down the back, over the robe
    const n = L.hairLen;
    for (let y = hy + 6; y < hy + 6 + n; y++) { const w = y < hy + 9 ? 10 : 8 - Math.max(0, (y - (hy + n)) + 4); rect(g, -(w >> 1), y, w, 1, hair[1]); rect(g, -(w >> 1), y, 1, 1, hair[0]); rect(g, (w >> 1) - 1, y, 1, 1, hair[2]); }
    for (let y = hy + 8; y < hy + 4 + n; y += 2) rect(g, 1, y, 1, 1, hair[2]);
  }
  // neck and ears
  if (L.hair !== 'long') rect(g, -2, top - 2, 4, 2, skin[2]);   // long hair covers it
  rect(g, -6, hy + 5, 1, 3, skin[1]); rect(g, 5, hy + 5, 1, 3, skin[2]);
  // the skull, rounded
  const rows = [6, 9, 10, 10, 10, 10, 10, 10, 9, 8];
  rows.forEach((w, i) => { const x = -(w >> 1) - (w & 1 ? 0 : 0); rect(g, x, hy + i, w, 1, hairC[1]); rect(g, x, hy + i, 1, 1, hairC[0]); rect(g, x + w - 1, hy + i, 1, 1, hairC[2]); });
  rect(g, -2, hy + 1, 3, 1, hairC[0]);   // the light on the crown
  if (L.hair === 'bald') { rect(g, -1, hy + 2, 2, 1, '#fff0d8'); pxs(g, skin[2], [[-3, hy + 8], [2, hy + 8], [-1, hy + 9]]); }
  if (L.hair === 'spiky') pxs(g, hair[1], [[-4, hy - 1], [-3, hy - 2], [-1, hy - 1], [0, hy - 3], [2, hy - 1], [3, hy - 2], [4, hy], [-5, hy + 1], [5, hy + 1], [0, hy - 2], [-3, hy - 1], [3, hy - 1]]);
  if (L.hair === 'ponytail') { // tied high, hanging to the shoulders, a silver ring
    rect(g, -1, hy, 3, 2, hair[1]); rect(g, -1, hy - 1, 2, 1, hair[0]);
    line(g, 0, hy + 2, 1, hy + 13, 2, hair[1]); line(g, 1, hy + 13, 0, hy + 16, 1, hair[2]);
    rect(g, -1, hy + 2, 3, 1, L.ring);
  }
  if (L.band) { // the headband and its two tails
    rect(g, -5, hy + 3, 10, 2, L.band[0]); rect(g, -5, hy + 4, 10, 1, L.band[1]);
    const sw = f & 1 ? 1 : 0;
    line(g, -1, hy + 5, -4 - sw, hy + 11, 1, L.band[0]); line(g, 0, hy + 5, -2 - sw, hy + 12, 1, L.band[1]);
  }
  if (L.bun) { rect(g, -2, hy - 3, 5, 3, hair[1]); rect(g, -2, hy - 3, 2, 1, hair[0]); if (L.pin) { line(g, -5, hy - 1, 5, hy - 3, 1, L.pin[0]); rect(g, 5, hy - 4, 1, 1, L.pin[1]); } }
  if (L.horns) { // the gold band and its two dragon horns
    rect(g, -5, hy + 2, 10, 1, L.horns[1]); rect(g, -1, hy + 2, 2, 1, L.horns[2]);
    pxs(g, L.horns[0], [[-5, hy + 1], [-6, hy], [-6, hy - 1], [-7, hy - 2], [4, hy + 1], [5, hy], [5, hy - 1], [6, hy - 2]]);
  }

  outline(c);
  cache.set(key, c);
  return c;
}
export const CLIMB_ANCHOR = { x: OX, y: OY };
