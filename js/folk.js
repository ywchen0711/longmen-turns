// Townsfolk drawn from hand-drawn sheets: ansimuz's Gothicvania Town NPCs (CC0), re-dressed pixel by pixel as wuxia
// folk by tools/folk_npcs.py (assets/sprites/folk/<look>.png; row 0 idle, row 1 walk, facing right; sizes, anchors
// and walk cycles in folk_looks.js). A spec with sprite: '<look>' (every passer-by in candidates.js, the named folk in
// chars.js) is drawn from its sheet; the code-drawn hero-sheet figure (render.js drawCivil) stays only as a fallback.
import { IMG } from './art.js';
import { FOLK_LOOKS } from './folk_looks.js';

// per look: img (the IMG key), w, h, idle / walk frame counts, ax, ay (feet middle, ground row), tall (feet to crown,
// for name tags), cycle (ground one walk cycle covers, so the feet never slide), speed (px/s), fps (idle)
export const FOLK = {};
for (const k in FOLK_LOOKS) FOLK[k] = { ...FOLK_LOOKS[k], img: 'folk_' + k };

// one frame with the feet on (AX, AY - 1), the row every figure stands on; walk: the cycle phase 0..1 or null
export function drawFolk(g, key, t, walk, AX, AY) {
  const S = FOLK[key], im = IMG[S.img];
  if (!im) return;
  const walking = walk != null, f = walking ? Math.floor((((walk % 1) + 1) % 1) * S.walk) % S.walk : Math.floor(t * S.fps) % S.idle;
  g.drawImage(im, f * S.w, walking ? S.h : 0, S.w, S.h, AX - S.ax, AY - 1 - S.ay, S.w, S.h);
}
