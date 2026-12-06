// Layered open-licence people: MoikMellah's "MV Platformer Male / Female 32x64" (CC0, OpenGameArt). Each recipe stacks a
// body, an outfit, a head or hair and a hat on the same 32x64 grid, recoloured in the page (robes in 江湖 colours, a
// floppy hat turned into a straw 斗笠), and draws it at whole pixels like everyone else. Used for the passers-by (路人)
// and for the masked assassins among the foes; code adds 江湖 things on top (a carrying pole with baskets, a cane).
import { canvas, R, px } from './util.js';
import { IMG, recolour, cached } from './art.js';

export const MV_FILES = ['f_base_light', 'f_base_medium', 'f_base_pale', 'f_hair_bob_black', 'f_hair_buns_black', 'f_hair_buns_brown', 'f_hair_long_black', 'f_hat_bandanna_gray', 'f_hat_bandanna_red',
  'f_hat_floppy_brown', 'f_outfit_robe_blue', 'f_outfit_robe_brown', 'f_outfit_robe_gray', 'f_outfit_robe_red', 'f_outfit_thief_brown', 'm_base_dark', 'm_base_light', 'm_head_hair_dark00', 'm_head_hair_dark01',
  'm_head_hair_light00', 'm_head_hair_light01', 'm_head_ninja_gray', 'm_head_ninja_red', 'm_outfit_lightarmor', 'm_outfit_ninja_gray', 'm_outfit_ninja_red'];
// a recipe: [layer, stops (a colour ramp dark→light, or null), dy (pixels up, for a female hat on a male head)]
export function mvSheet(rec) {
  return cached('mv:' + JSON.stringify(rec), () => {
    const c = canvas(320, 640), g = c.getContext('2d');
    for (const [key, stops, dy] of rec) {
      const im = IMG['mv_' + key]; if (!im) continue;
      const src = stops ? recolour(im, ['#120a0c', ...stops], 1.2) : im;
      g.drawImage(src, 0, -(dy || 0));
    }
    // one outline colour for everyone: the pack's dark red-brown edge becomes the game's own outline
    const d = g.getImageData(0, 0, 320, 640), p = d.data;
    for (let i = 0; i < p.length; i += 4) if (p[i + 3] && p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11 < 60 && p[i] > p[i + 2]) { p[i] = 0x14; p[i + 1] = 0x0c; p[i + 2] = 0x10; }
    g.putImageData(d, 0, 0);
    return c;
  });
}
// frames on the grid: [col, row]
const F = { idle: [[0, 0]], walk: [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0]], crouch: [[7, 0], [8, 0], [9, 0]], stand: [[0, 1]], hurt: [[1, 1], [2, 1]],
  jump: [[7, 1], [8, 1], [9, 1]], strike: [[4, 2], [5, 2], [6, 2], [6, 2], [8, 2], [0, 1]], guard: [[9, 2]] };
export function mvFrame(anim, frame) {
  if (anim === 'run' || anim === 'walk') return F.walk[((frame % 6) + 6) % 6];
  if (anim === 'attack') return F.strike[Math.max(0, Math.min(5, frame))];
  if (anim === 'hurt') return F.hurt[frame % 2];
  if (anim === 'crouch') return F.crouch[Math.min(2, frame)];
  if (anim === 'jump') return F.jump[Math.min(2, Math.max(0, frame - 2))];
  if (anim === 'stand') return F.stand[0];
  return F.idle[0];
}
const OFF = canvas(64, 64), OG = OFF.getContext('2d');
// feet at (x, y), facing right unless face < 0. o: { alpha, tint: [col, k], flash, ko, prop }
export function drawMV(g, rec, anim, frame, x, y, face, o = {}) {
  const sh = mvSheet(rec);
  OG.clearRect(0, 0, 64, 64);
  if (o.ko) OG.drawImage(sh, 4 * 32, 5 * 64, 64, 64, 0, 0, 64, 64);   // lying down (two cells wide)
  else { const [c, r] = mvFrame(anim, frame); OG.drawImage(sh, c * 32, r * 64, 32, 64, 16, 0, 32, 64); }
  if (o.tint || o.flash) {
    OG.globalCompositeOperation = 'source-atop';
    if (o.tint) { OG.globalAlpha = o.tint[1]; OG.fillStyle = o.tint[0]; OG.fillRect(0, 0, 64, 64); }
    if (o.flash) { OG.globalAlpha = 0.85; OG.fillStyle = '#ffffff'; OG.fillRect(0, 0, 64, 64); }
    OG.globalAlpha = 1; OG.globalCompositeOperation = 'source-over';
  }
  g.save(); g.translate(Math.round(x), Math.round(y)); if (face < 0) g.scale(-1, 1);
  if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.prop === 'pole' && !o.ko) drawPole(g, anim, frame);
  g.drawImage(OFF, o.ko ? -26 : -31, -64);
  if (o.prop === 'basket' && !o.ko) drawBasket(g);
  if (o.prop === 'cane' && !o.ko) { for (let i = 0; i < 20; i++) px(g, 7, -20 + i, '#6a4a24'); R(g, 6, -21, 3, 1, '#8a6234'); }
  if (o.prop === 'fan' && !o.ko) { for (let i = 0; i < 5; i++) { R(g, 6 + i, -33 - i, 1, 1 + i, i % 2 ? '#f0e8d0' : '#d8ccb0'); } }
  g.restore();
}
// 扁擔: a pole across the shoulder, a basket of goods swinging at each end
function drawPole(g, anim, frame) {
  const bob = anim === 'walk' || anim === 'run' ? (frame % 3 === 0 ? 1 : 0) : 0, y = -40 + bob;
  for (let i = -15; i <= 15; i++) px(g, i, y + Math.round(Math.abs(i) * 0.06), '#7a5428');
  for (const sx of [-14, 14]) {
    for (let i = 1; i < 9; i++) px(g, sx, y + i, '#c8a868');
    R(g, sx - 5, y + 9, 11, 7, '#120a0c'); R(g, sx - 4, y + 9, 9, 6, '#b08a48'); R(g, sx - 4, y + 9, 9, 1, '#d8b870');
    for (let k = 0; k < 3; k++) R(g, sx - 3 + k * 3, y + 7, 2, 2, ['#5aa040', '#e84a3a', '#e8c040'][k]);
  }
}
function drawBasket(g) { R(g, -10, -42, 7, 12, '#120a0c'); R(g, -9, -41, 5, 10, '#b08a48'); for (let r = 0; r < 4; r++) R(g, -9, -40 + r * 3, 5, 1, '#8a6a30'); }
// the head and shoulders for the order bar and dialogue
export function mvPortrait(rec, size = 40) {
  return cached('mvp:' + JSON.stringify(rec) + size, () => {
    const c = canvas(size, size), g = c.getContext('2d');
    g.drawImage(mvSheet(rec), 0, 14, 32, 28, Math.round(size / 2 - 12), 2, 32, 28);
    return c;
  });
}
