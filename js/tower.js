// 上下爬塔: the vertical maps. buildTower turns a tower's floor list (world.js) into platforms, ladders, ropes and stairs;
// paintTower draws each tower's own look once into a tall canvas (the red rock of 暴龍崖, the timber of 黑風寨's watchtower,
// the cave of 黑風洞, the inside of 千佛塔, the cliff beside 天機瀑布), and drawTowerLive adds what moves (water, torches,
// wind, glowing fungus, lanterns).
import { VW, VH, R, px, rnd, rng, shade, mix, canvas, clamp } from './util.js';
import { cached, IMG } from './art.js';

export const FH = 100;   // floor to floor
export function buildTower(M) {
  if (M.built) return M;
  const n = M.floors.length, H = 80 + (n - 1) * FH + 30;
  M.h = H; M.plats = []; M.ladders = []; M.floorY = []; M.chestsT = []; M.foesT = [];
  for (let i = 0; i < n; i++) {
    const F = M.floors[i], y = H - 30 - i * FH;
    M.floorY.push(y);
    for (const [x0, x1] of F.seg) M.plats.push({ x0, x1, y, floor: i, solid: i === 0 });
    if (F.ledge) for (const [x0, x1] of F.ledge) M.plats.push({ x0, x1, y: y - FH / 2, floor: i, ledge: true });
    if (F.up) M.ladders.push({ x: F.up[0], kind: F.up[1], top: y - FH, bot: y, floor: i });
    for (const [type, x] of F.foes || []) M.foesT.push([type, x, y]);
    if (F.chest != null) M.chestsT.push({ x: F.chest, y, id: M.id + '_' + i });
    if (F.boss) { M.bossT = { id: F.boss[0], x: F.boss[1], y }; }
    if (F.exit != null) M.exitT = { x: F.exit, y };
    if (F.entry != null) M.entryT = { x: F.entry, y };
  }
  if (!M.entryT) M.entryT = M.dir === 'down' ? { x: 360, y: M.floorY[n - 1] } : { x: 30, y: M.floorY[0] };
  M.built = true;
  return M;
}
// the surface under a falling body: the highest platform top crossed between yPrev and yNow
export function landOn(M, x, yPrev, yNow, drop) {
  let best = null;
  for (const p of M.plats) if (x > p.x0 && x < p.x1 && yPrev <= p.y + 1 && yNow >= p.y && (!drop || p.solid) && (best == null || p.y < best)) best = p.y;
  return best;
}
export function standing(M, x, y) { for (const p of M.plats) if (x > p.x0 && x < p.x1 && Math.abs(y - p.y) < 1.5) return p; return null; }
export function ladderAt(M, x, y, down) {
  for (const L of M.ladders) {
    if (Math.abs(x - L.x) > 9) continue;
    if (!down && y > L.top + 1 && y <= L.bot + 2) return L;
    if (down && Math.abs(y - L.top) < 4) return L;
  }
  return null;
}

// ---- looks
const STY = {
  redrock: { sky: ['#3a1a2a', '#9a4a3c', '#f09a50', '#ffe0a0'], rock: ['#5a2418', '#8a4030', '#b0644a', '#d88a64'], plat: ['#6a2a1a', '#a85a3a', '#e09a70'], name: '暴龍崖' },
  watch: { sky: ['#020204', '#120c12', '#36262e', '#86687a'], wood: ['#2a1c12', '#4a3220', '#6a4a2e', '#9a7448'], plat: ['#2a1c12', '#5a4028', '#8a6a44'], name: '寨樓' },
  cave: { rock: ['#06060a', '#141420', '#24243a', '#3a3a5a'], plat: ['#24243a', '#4a4a6e', '#9a9ac8'], glow: '#b070ff', name: '黑風洞' },
  pagoda: { wall: ['#3a1410', '#6a2418', '#8a3a24', '#c86a3a'], wood: ['#3a2010', '#6a4020', '#9a6a3a'], plat: ['#4a2a14', '#8a5a2a', '#c89a5a'], name: '千佛塔' },
  falls: { sky: ['#1a3040', '#3a6a7a', '#8ac0c8', '#e8faff'], rock: ['#1a2420', '#2e3e36', '#4a5e52', '#7a9080'], plat: ['#2a3a32', '#4e6658', '#8aa898'], water: ['#3a7ab8', '#7ab8e8', '#e8f8ff'], name: '天機瀑布' },
};
function noiseRock(g, x0, y0, w, h, cols, seed, strata) {
  const r = rng(seed);
  for (let y = y0; y < y0 + h; y += 2) {
    const band = strata ? Math.floor((y + Math.sin(y * 0.05) * 6) / 9) % 3 : 0;
    for (let x = x0; x < x0 + w; x += 2) {
      const k = r(); let c = cols[1 + (band === 1 ? 1 : 0)];
      if (k < 0.12) c = cols[0]; else if (k > 0.9) c = cols[Math.min(cols.length - 1, 2 + (band === 2 ? 1 : 0))];
      R(g, x, y, 2, 2, c);
    }
  }
}
// tower_redrock.png has a thin sky slit down the middle with stray violet and pink pixels (it reads as a rope): closed
// into a dark crevice
function redrockPanel() {
  return cached('panel:redrock', () => {
    const im = IMG.env_tower_redrock, c = canvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let y = 0; y < c.height; y++) for (let x = 203; x < 218; x++) { const i = (y * c.width + x) * 4; if ((p[i + 2] > p[i + 1] + 40 && p[i + 2] > 90) || p[i + 1] > 75) { p[i] = 66; p[i + 1] = 15; p[i + 2] = 17; } }
    g.putImageData(d, 0, 0);
    return c;
  });
}
// the whole tower body painted once (everything that does not move)
export function paintTower(M) {
  return cached('tower:' + M.id, () => {
    const W = M.w, H = M.h, c = canvas(W, H), g = c.getContext('2d'), S = STY[M.style], r = rng(M.id.length * 31 + 7);
    // the PixelLab wall panel of the tower (tower_<style>.png, 400 wide, seamless top to bottom), stacked from the top
    const panel = M.style === 'redrock' ? redrockPanel() : IMG['env_tower_' + M.style];
    for (let y = 0; y < H; y += panel.height) g.drawImage(panel, 0, y);
    // the busy rock walls pushed back a little so the climbers, ropes and ladders read in front of them
    const dim = { redrock: ['#2a0a14', 0.28], falls: ['#06100c', 0.2] }[M.style];
    if (dim) { g.globalAlpha = dim[1]; R(g, 0, 0, W, H, dim[0]); g.globalAlpha = 1; }
    if (M.style === 'pagoda') { // one storey per floor: the eaves and frieze (with its Buddha niche) over the heads, plaster below
      M.floorY.forEach((y) => { g.drawImage(panel, 0, 0, W, 60, 0, y - FH, W, 60); g.drawImage(panel, 0, panel.height - (FH - 60), W, FH - 60, 0, y - FH + 60, W, FH - 60); });
    }
    void r; void noiseRock;
    // floors and ledges
    for (const p of M.plats) {
      const P = S.plat, w = p.x1 - p.x0;
      if (M.style === 'watch' || M.style === 'pagoda') { // boards cut from the PixelLab wood strip
        const wd = IMG.env_tiles_wood; for (let x = p.x0; x < p.x1; x += 64) g.drawImage(wd, 0, 0, Math.min(64, p.x1 - x), 6, x, p.y, Math.min(64, p.x1 - x), 6); R(g, p.x0, p.y + 6, w, 2, 'rgba(0,0,0,0.4)');
        if (M.style === 'pagoda' && !p.ledge) { // the eave of the floor below, seen from inside: a row of round tile ends
          for (let x = p.x0; x < p.x1; x += 4) R(g, x, p.y + 7, 3, 2, x % 8 ? '#2a3a4a' : '#4a5a6a'); }
      } else {
        R(g, p.x0, p.y, w, 6, P[1]); R(g, p.x0, p.y, w, 1, P[2]);
        for (let x = p.x0; x < p.x1; x++) { const d = 2 + Math.floor(rnd(x + p.y) * 4); R(g, x, p.y + 6, 1, d, P[0]); }
        if (M.style === 'falls') for (let x = p.x0; x < p.x1; x += 9) px(g, x + 3, p.y, '#bff0ff');
      }
    }
    // ladders, ropes, stairs
    for (const L of M.ladders) {
      if (L.kind === 'ladder') { const col = M.style === 'falls' ? '#7a6a4a' : '#8a6234'; R(g, L.x - 6, L.top - 2, 2, L.bot - L.top + 2, col); R(g, L.x + 5, L.top - 2, 2, L.bot - L.top + 2, col); for (let y = L.top + 2; y < L.bot; y += 7) R(g, L.x - 6, y, 13, 2, shade(col, 0.2)); }
      else if (L.kind === 'rope') { for (let y = L.top - 6; y < L.bot; y++) { px(g, L.x + Math.round(Math.sin(y * 0.3) * 0.6), y, y % 4 < 2 ? '#c8a868' : '#8a6a3a'); } R(g, L.x - 3, L.top - 8, 7, 3, '#5a4a3a'); for (let y = L.top + 10; y < L.bot - 6; y += 18) R(g, L.x - 2, y, 5, 2, '#a88a5a'); }
      else { // a steep wooden stair
        const n = Math.floor((L.bot - L.top) / 6), dir = L.x > M.w / 2 ? -1 : 1;
        for (let i = 0; i < n; i++) { const yy = L.bot - i * 6, xx = L.x - dir * 22 + dir * i * (44 / n); R(g, xx - 8, yy - 3, 16, 3, '#9a6a3a'); R(g, xx - 8, yy - 3, 16, 1, '#c89a5a'); R(g, xx - 8, yy, 16, 3, '#3a2010'); }
        R(g, L.x - 26, L.top - 20, 2, L.bot - L.top + 20, '#a01a14');
      }
    }
    // floor numbers on a plaque
    M.floorY.forEach((y, i) => { const k = M.dir === 'down' ? M.floors.length - i : i + 1; if (y - FH + 20 < 0) return; R(g, 4, y - 30, 2, 10, '#3a2a1a'); });
    void clamp; void mix;
    return c;
  });
}
// the sky / depth behind the tower, scrolled slowly with the camera
export function drawTowerBack(g, M, camX, camY, t) {
  const S = STY[M.style];
  if (M.style === 'cave') { g.fillStyle = '#05050a'; g.fillRect(0, 0, VW, VH); return; }
  if (M.style === 'pagoda') { g.fillStyle = '#1a0806'; g.fillRect(0, 0, VW, VH); return; }
  const k = camY / Math.max(1, M.h - VH), gr = g.createLinearGradient(0, 0, 0, VH);
  const sk = S.sky; gr.addColorStop(0, mix(sk[0], sk[1], 1 - k)); gr.addColorStop(1, mix(sk[2], sk[3], 1 - k * 0.6));
  g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
  // distant ranges falling away as one climbs
  const base = VH + 40 - camY * 0.15 + (M.h - VH) * 0.15;
  for (let L = 0; L < 3; L++) { g.fillStyle = mix(sk[1], sk[0], 0.3 + L * 0.2); for (let x = 0; x < VW; x += 2) { const h = 30 + L * 18 + Math.sin(x * 0.02 + L * 2) * 14 + Math.sin(x * 0.07 + L) * 5; g.fillRect(x, Math.round(base + L * 20 - h), 2, 200); } }
  if (M.style === 'watch') { // the storm
    if ((t % 6.1) < 0.1) { g.fillStyle = 'rgba(220,220,255,0.3)'; g.fillRect(0, 0, VW, VH); }
  }
  // clouds drifting past
  for (let i = 0; i < 6; i++) { const y = ((rnd(i) * 400 - camY * 0.4) % 260 + 260) % 260 - 30, x = ((rnd(i + 5) * 500 + t * (4 + i)) % 480) - 60; g.globalAlpha = 0.25; R(g, x, y, 50 + i * 8, 6, '#ffffff'); R(g, x + 10, y - 4, 30, 4, '#ffffff'); g.globalAlpha = 1; }
}
export function drawTowerLive(g, M, ox, oy, t, behind) {
  if (behind) return;   // the tower panels are opaque: the moving water goes over them
  if (M.style === 'falls') { g.globalAlpha = 0.5; drawFalls(g, M, ox, oy, t); g.globalAlpha = 1; for (let i = 0; i < 12; i++) { g.globalAlpha = 0.22; const x = FALLS[0] + ox - 20 + rnd(i) * 100, y = (rnd(i + 8) * VH + Math.sin(t + i) * 4); R(g, x, y, 14, 6, '#ffffff'); g.globalAlpha = 1; } }
  drawTowerFront(g, M, ox, oy, t);
}
// the painted falls in tower_falls.png run between these x
const FALLS = [234, 300];
function drawFalls(g, M, ox, oy, t) {
  { // the falls: streaks pouring down the right third, mist at every ledge
    const S = STY.falls, x0 = FALLS[0] + ox;
    for (let i = 0; i < 50; i++) { const x = x0 + rnd(i) * (FALLS[1] - FALLS[0]), y = ((rnd(i + 3) * VH + t * (160 + rnd(i) * 120) - oy) % (VH + 30)) - 20; R(g, x, y, 1, 10 + rnd(i) * 14, i % 3 ? S.water[1] : S.water[2]); }
  }
}
function drawTowerFront(g, M, ox, oy, t) {
  if (M.style === 'redrock') { // wind streaks
    for (let i = 0; i < 14; i++) { const y = rnd(i) * VH, x = ((rnd(i + 2) * 500 + t * (180 + i * 10)) % 520) - 80; g.globalAlpha = 0.3; R(g, x, y, 18 + rnd(i) * 20, 1, '#ffe8c8'); g.globalAlpha = 1; }
  }
  if (M.style === 'cave') { // glowing fungus of 幽冥教 on the floors, darkness round the light
    for (const y of M.floorY) for (let i = 0; i < 8; i++) { const x = rnd(i + y) * M.w + ox, yy = y + oy - 2; if (yy < -10 || yy > VH + 10) continue; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.4 + 0.3 * Math.sin(t * 2 + i); R(g, x - 2, yy - 3, 5, 3, STY.cave.glow); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; px(g, x, yy - 4, '#e8c8ff'); }
  }
  if (M.style === 'watch' || M.style === 'pagoda') { // torches or lanterns on every floor
    for (const y of M.floorY) for (const x of [36, M.w - 36]) {
      const X = x + ox, Y = y + oy - 40; if (Y < -20 || Y > VH + 20) continue;
      if (M.style === 'watch') { R(g, X - 1, Y, 2, 10, '#4a3220'); for (let i = 0; i < 6; i++) { const fx = X + Math.sin(t * 18 + i) * 1.5, fy = Y - i * 1.5; g.fillStyle = i < 2 ? '#ff4010' : i < 4 ? '#ff9020' : '#ffe060'; g.fillRect(Math.round(fx - 1), Math.round(fy - 1), 3 - Math.floor(i / 3), 2); } }
      else { R(g, X, Y - 6, 1, 6, '#3a2010'); R(g, X - 4, Y, 9, 11, '#d8282a'); R(g, X - 3, Y + 1, 7, 9, '#ff6a4a'); R(g, X - 4, Y, 9, 1, '#e8c040'); R(g, X - 4, Y + 10, 9, 1, '#e8c040'); }
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.18 + 0.06 * Math.sin(t * 7 + x); g.fillStyle = '#ff9a40'; g.fillRect(X - 14, Y - 12, 28, 30); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
  }
}
// the darkness of the cave: everything dim except round the party
export function caveDark(g, sx, sy) {
  const gr = g.createRadialGradient(sx, sy, 20, sx, sy, 150); gr.addColorStop(0, 'rgba(0,0,6,0)'); gr.addColorStop(1, 'rgba(0,0,6,0.78)');
  g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
}
export const towerStyleName = (M) => STY[M.style].name;
