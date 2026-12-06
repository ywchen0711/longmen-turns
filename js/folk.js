// Townsfolk drawn from hand-drawn sheets: ansimuz's Gothicvania Town NPCs (CC0), re-dressed pixel by pixel as wuxia
// folk by tools/trial_npcs.py (assets/sprites/folk/*.png; row 0 idle, row 1 walk, facing right). A look in
// candidates.js or chars.js with sprite: '<key>' is drawn from its sheet instead of the code-drawn hero-sheet figure.
// ax, ay: the feet's middle and the ground row in a cell; cycle: ground one walk cycle covers (so feet never slide);
// loop: the idle frames played (the 漁翁 just stands under his basket: his sheet's put-it-down sequence is not looped);
// h: feet to crown for name tags; speed: walking pace in px/s.
import { IMG } from './art.js';

export const FOLK = {
  fisher: { img: 'folkFisher', w: 34, h: 48, walk: 12, ax: 15, ay: 47, cycle: 30, loop: [0], fps: 4, tall: 34, speed: 18 },
  monk: { img: 'folkMonk', w: 40, h: 53, walk: 6, ax: 21, ay: 52, cycle: 37, loop: [0, 1, 2, 3, 4], fps: 5, tall: 40, speed: 24 },
  woman: { img: 'folkWoman', w: 37, h: 52, walk: 6, ax: 15, ay: 51, cycle: 24, loop: [0, 1, 2, 3, 4, 5, 6], fps: 6, tall: 39, speed: 20 },
  merchant: { img: 'folkMerchant', w: 39, h: 58, walk: 6, ax: 21, ay: 57, cycle: 36, loop: [0, 1, 2, 3], fps: 5, tall: 43, speed: 26 },
};

// draw one frame with the feet on (AX, AY - 1), the row the code-drawn figures stand on; walk: the cycle phase 0..1 or null
export function drawFolk(g, key, t, walk, AX, AY) {
  const S = FOLK[key], im = IMG[S.img];
  if (!im) return;
  const walking = walk != null, f = walking ? Math.floor(((walk % 1) + 1) % 1 * S.walk) % S.walk : S.loop[Math.floor(t * S.fps) % S.loop.length];
  g.drawImage(im, f * S.w, walking ? S.h : 0, S.w, S.h, AX - S.ax, AY - 1 - S.ay, S.w, S.h);
}
