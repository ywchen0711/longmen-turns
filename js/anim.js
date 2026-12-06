// The gothic hero sheet's rows (as Moonshadow Castle II cut them): frame size, count, speed, the foot anchor and the eye
// pixel of each frame (the anchor for hats, hair and masks, as in Sword Qi). An eye with a third value 1 hides the face.
import { RUN_EYE, ATK_EYE } from './cast.js';
export const A = {
  run: { y: 43, w: 48, h: 45, n: 12, fps: 16, ax: 24.8, ay: [44, 45, 45, 45, 44, 36, 44, 45, 45, 45, 44, 38], eye: RUN_EYE },
  jump: { y: 88, w: 52, h: 74, n: 5, fps: 10, ax: 24.5, ay: [74, 65, 46, 40, 56], eye: [[37, 41], [37, 30], [36, 20], [36, 19], [38, 24]] },
  attack: { y: 162, w: 81, h: 41, n: 6, fps: 22, ax: 30.2, ay: [41, 41, 41, 41, 41, 41], eye: ATK_EYE },
  crouch: { y: 203, w: 33, h: 39, n: 3, fps: 12, ax: 14.5, ay: [39, 39, 39], eye: [[24, 8], [24, 15], [25, 18]] },
  cslash: { y: 242, w: 68, h: 29, n: 4, fps: 20, ax: 20.5, ay: [29, 29, 29, 29], eye: [[25, 8], [29, 8], [29, 8], [29, 8]] },
  hurt: { y: 271, w: 37, h: 41, n: 3, fps: 10, ax: 19.5, ay: [41, 39, 41], eye: [[28, 8], [19, 20, 1], [5, 13, 1]] },
  jatk: { y: 312, w: 72, h: 81, n: 6, fps: 22, ax: 25.8, ay: [81, 72, 53, 47, 46, 51], eye: [[37, 48], [37, 37], [37, 27], [37, 26], [37, 26, 1], [38, 25]] },
};
// the beasts' sheets
export const BEAST = {
  wolf: { run: { y: 0, w: 46, h: 21, n: 4, fps: 10, ax: 22.5, ay: [20, 21, 21, 21] }, faceLeft: false },
  wolfGrey: { run: { y: 0, w: 46, h: 21, n: 4, fps: 10, ax: 22.5, ay: [20, 21, 21, 21] }, faceLeft: false },
  hound: { idle: { y: 0, w: 42, h: 24, n: 6, fps: 8, ax: 19, ay: [24, 24, 24, 24, 24, 24] }, run: { y: 50, w: 45, h: 29, n: 5, fps: 12, ax: 21.5, ay: [29, 29, 29, 29, 29] },
    walk: { y: 24, w: 45, h: 26, n: 12, fps: 14, ax: 24.8, ay: [26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26] }, jump: { y: 79, w: 48, h: 43, n: 6, fps: 10, ax: 22, ay: [43, 43, 39, 28, 39, 43] }, faceLeft: true },
};
