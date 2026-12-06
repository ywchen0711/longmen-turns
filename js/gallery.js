// gallery.html: the 50 candidate townsfolk (js/candidates.js) animated beside 奕叡 and 奕碩, at whole-pixel scale, with a
// height ruler; click to pick, 「複製選擇」 copies the numbers. 「眼睛：原本 / 縮小」 switches every face to the smaller eye
// (cast.js OPT.smallEyes). Picks and the eye choice are kept in localStorage.
import { canvas } from './util.js';
import { loadArt } from './art.js';
import { charOf, drawHuman, memberC } from './render.js';
import { OPT } from './cast.js';
import { CANDIDATES } from './candidates.js';

window.__booted = true;   // every module linked (the page's load guard stands down)
const KEY = 'longmen-turns-gallery-picks', EYEKEY = 'longmen-turns-gallery-eyes', GAITKEY = 'longmen-turns-gallery-gait', CW = 72, CH = 84, FEET = 76;
const load = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } };
let picks = new Set(load(KEY, []));
OPT.smallEyes = !!load(EYEKEY, true);
OPT.walkVariety = !!load(GAITKEY, true);
const save = () => store(KEY, [...picks].sort((a, b) => a - b));
let walking = false;
const scale = () => (innerWidth < 520 ? 2 : 3);

function ruler(g) {
  g.fillStyle = '#323b4a'; for (let h = 5; h < CH - 4; h += 5) g.fillRect(0, FEET - h, CW, 1);
  g.fillStyle = '#5a6474'; g.fillRect(0, FEET, CW, 1);
  g.fillStyle = '#a83a3a'; g.fillRect(0, FEET - 43, CW, 1);
}
function drawWho(g, who, t, walk) {
  const f = Math.floor(t * 5) % 4;
  if (who.hero) drawHuman(g, memberC(who.hero), 'idle', f, CW / 2 - 2, FEET, 1, { hero: true, t });
  else drawHuman(g, charOf(who.spec, 'cand:' + who.n), 'idle', f, CW / 2 - 2, FEET, 1, { t: t + who.n * 0.37, walk });
}
function drawCard(cv, who, t) {
  const g = cv.buf.getContext('2d');
  g.clearRect(0, 0, CW, CH); ruler(g);
  const gt = !who.hero && OPT.walkVariety && who.spec.civil.gait;
  drawWho(g, who, t, walking && !who.hero ? (gt ? t * gt.speed / gt.period + who.n * 0.13 : t * 1.25 + who.n * 0.13) % 1 : null);
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, cv.width, cv.height); x.drawImage(cv.buf, 0, 0, cv.width, cv.height);
}
const cards = [];
function build() {
  const grid = document.getElementById('grid'), S = scale();
  document.documentElement.style.setProperty('--cw', CW * S + 12 + 'px');
  grid.innerHTML = ''; cards.length = 0;
  const add = (who, label, sub) => {
    const el = document.createElement('div'); el.className = 'card' + (who.hero ? ' ref' : '') + (picks.has(who.n) ? ' sel' : '');
    const cv = document.createElement('canvas'); cv.width = CW * S; cv.height = CH * S; cv.style.width = CW * S + 'px'; cv.style.height = CH * S + 'px'; cv.buf = canvas(CW, CH);
    el.appendChild(cv);
    el.insertAdjacentHTML('beforeend', `<div class="t">${who.hero ? '' : `<b>${who.n}</b>`}${label}</div><div class="b">${sub}</div>${who.hero ? '' : `<div class="g">${who.spec.civil.gait.label}</div><div class="chk"></div>`}`);
    if (!who.hero) el.onclick = () => { picks.has(who.n) ? picks.delete(who.n) : picks.add(who.n); el.classList.toggle('sel', picks.has(who.n)); save(); show(); };
    grid.appendChild(el); cards.push({ cv, who });
  };
  add({ hero: 'yirui' }, '奕叡', '參照・身高 43');
  add({ hero: 'yishuo' }, '奕碩', '參照・身高 36');
  for (const c of CANDIDATES) add(c, c.role, `${c.build}・高 ${c.h}`);
}
function show() { const a = [...picks].sort((x, y) => x - y); document.getElementById('picked').textContent = a.length ? '已選 ' + a.length + '：' + a.join(', ') : '尚未選取'; }
async function copyText(s) {
  try { await navigator.clipboard.writeText(s); return true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = s; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { /* */ } ta.remove(); return ok;
  }
}
const gaitBtn = document.getElementById('gait');
const showGait = () => { gaitBtn.textContent = '步態：' + (OPT.walkVariety ? '多樣' : '統一'); gaitBtn.classList.toggle('on', OPT.walkVariety); document.body.classList.toggle('varied', OPT.walkVariety); };
gaitBtn.onclick = () => { OPT.walkVariety = !OPT.walkVariety; store(GAITKEY, OPT.walkVariety); showGait(); };
const eyeBtn = document.getElementById('eyes');
const showEyes = () => { eyeBtn.textContent = '眼睛：' + (OPT.smallEyes ? '縮小' : '原本'); eyeBtn.classList.toggle('on', OPT.smallEyes); };
eyeBtn.onclick = () => { OPT.smallEyes = !OPT.smallEyes; store(EYEKEY, OPT.smallEyes); showEyes(); };
document.getElementById('walk').onclick = (e) => { walking = !walking; e.target.classList.toggle('on', walking); e.target.textContent = walking ? '站立' : '走路'; };
document.getElementById('clear').onclick = () => { picks.clear(); save(); document.querySelectorAll('.card.sel').forEach((el) => el.classList.remove('sel')); show(); };
document.getElementById('copy').onclick = async (e) => { const s = [...picks].sort((a, b) => a - b).join(', '); const ok = s && await copyText(s); e.target.textContent = !s ? '尚未選取' : ok ? '已複製！' : '請手動複製'; setTimeout(() => (e.target.textContent = '複製選擇'), 1500); };
let lastS = 0;
addEventListener('resize', () => { if (scale() !== lastS) { lastS = scale(); build(); } });

const ALL = () => [{ hero: 'yirui' }, { hero: 'yishuo' }, ...CANDIDATES];
const nameOf = (w) => (w.hero ? (w.hero === 'yirui' ? '奕叡' : '奕碩') : w.n + ' ' + w.role);
function sheet(sc, list, cols, eyes, label = true) {
  const keep = OPT.smallEyes; OPT.smallEyes = eyes;
  const rows = Math.ceil(list.length / cols), c = canvas(cols * CW, rows * (CH + (label ? 10 : 0))), g = c.getContext('2d');
  g.fillStyle = '#1e2430'; g.fillRect(0, 0, c.width, c.height);
  list.forEach((w, i) => { const x = (i % cols) * CW, y = Math.floor(i / cols) * (CH + (label ? 10 : 0)), b = canvas(CW, CH), bg = b.getContext('2d'); ruler(bg); drawWho(bg, w, 0.4, null); g.drawImage(b, x, y);
    if (label) { g.fillStyle = '#f4e8c8'; g.font = '8px serif'; g.fillText(nameOf(w), x + 3, y + CH + 6); } });
  OPT.smallEyes = keep;
  const big = canvas(c.width * sc, c.height * sc), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, big.width, big.height);
  return big;
}
// a static contact sheet of all 50 (for review), with the current eye choice
window.__galleryContact = (sc = 3) => sheet(sc, ALL(), 13, OPT.smallEyes).toDataURL();
window.__galleryWalkSheet = (sc = 3) => {   // every candidate at one point of the walk
  const all = CANDIDATES, cols = 13, rows = Math.ceil(all.length / cols), c = canvas(cols * CW, rows * CH), g = c.getContext('2d');
  g.fillStyle = '#1e2430'; g.fillRect(0, 0, c.width, c.height);
  all.forEach((w, i) => { const b = canvas(CW, CH), bg2 = b.getContext('2d'); ruler(bg2); drawWho(bg2, w, 0.4, 0.25); g.drawImage(b, (i % cols) * CW, Math.floor(i / cols) * CH); });
  const big = canvas(c.width * sc, c.height * sc), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, big.width, big.height);
  return big.toDataURL();
};
// every candidate's walk, 8 frames each (two blocks of 25 rows), for checking the arms
window.__galleryWalkCycles = (sc = 2) => {
  const keepG = OPT.walkVariety; OPT.walkVariety = false;
  const N = 8, half = 25, c = canvas(CW * N * 2 + 40, half * CH), g = c.getContext('2d');
  g.fillStyle = '#1e2430'; g.fillRect(0, 0, c.width, c.height);
  CANDIDATES.forEach((w, i) => { const col = Math.floor(i / half), row = i % half, x0 = col * (CW * N + 40);
    for (let f = 0; f < N; f++) { const b = canvas(CW, CH), bg2 = b.getContext('2d'); ruler(bg2); drawWho(bg2, w, 0.4 + f * 0.1, f / N); g.drawImage(b, x0 + f * CW, row * CH); }
    g.fillStyle = '#f4e8c8'; g.font = '8px serif'; g.fillText(w.n + ' ' + w.role, x0 + 2, row * CH + 9); });
  OPT.walkVariety = keepG;
  const big = canvas(c.width * sc, c.height * sc), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, big.width, big.height);
  return big.toDataURL();
};
// every candidate's walk in the varied gait over one cycle (8 frames), with its style label, for review
window.__galleryWalkVariety = (sc = 2) => {
  const keep = OPT.walkVariety; OPT.walkVariety = true;
  const N = 8, half = 25, c = canvas(CW * N * 2 + 40, half * CH), g = c.getContext('2d');
  g.fillStyle = '#1e2430'; g.fillRect(0, 0, c.width, c.height);
  CANDIDATES.forEach((w, i) => { const col = Math.floor(i / half), row = i % half, x0 = col * (CW * N + 40);
    for (let f = 0; f < N; f++) { const b = canvas(CW, CH), bg2 = b.getContext('2d'); ruler(bg2); drawWho(bg2, w, 0.4 + f * 0.1, f / N); g.drawImage(b, x0 + f * CW, row * CH); }
    g.fillStyle = '#f4e8c8'; g.font = '8px serif'; g.fillText(w.n + ' ' + w.role + '  ' + w.spec.civil.gait.label, x0 + 2, row * CH + 9); });
  OPT.walkVariety = keep;
  const big = canvas(c.width * sc, c.height * sc), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, big.width, big.height);
  return big.toDataURL();
};
// both eyes side by side: every figure in each version, and close-ups of five faces (original left, smaller right)
window.__galleryEyes = (sc = 3) => {
  const a = sheet(sc, ALL(), 13, false), b = sheet(sc, ALL(), 13, true);
  const faces = [{ hero: 'yirui' }, { hero: 'yishuo' }, CANDIDATES[17], CANDIDATES[33], CANDIDATES[2]], Z = 8, fw = 26, fh = 22;
  const crop = (w, eyes) => { const keep = OPT.smallEyes; OPT.smallEyes = eyes; const b2 = canvas(CW, CH), g2 = b2.getContext('2d'); drawWho(g2, w, 0.4, null); OPT.smallEyes = keep;
    const hy = w.hero ? FEET - (w.hero === 'yishuo' ? 36 : 43) : FEET - w.h, c = canvas(fw, fh); c.getContext('2d').drawImage(b2, CW / 2 - 2 - 8, hy - 2, fw, fh, 0, 0, fw, fh); return c; };
  const head = 34, W = Math.max(a.width, faces.length * 2 * (fw * Z + 8) + 16), H = head + a.height + 30 + b.height + 30 + fh * Z + 40;
  const c = canvas(W, H), g = c.getContext('2d'); g.fillStyle = '#161b24'; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = false;
  g.fillStyle = '#f4e8c8'; g.font = '22px serif'; g.fillText('眼睛：原本', 12, 26); g.drawImage(a, 0, head);
  let y = head + a.height + 30; g.fillText('眼睛：縮小', 12, y - 6); g.drawImage(b, 0, y); y += b.height + 30;
  g.fillText('臉部特寫（左：原本　右：縮小）', 12, y - 6);
  faces.forEach((w, i) => { const x = 12 + i * 2 * (fw * Z + 8); g.drawImage(crop(w, false), x, y, fw * Z, fh * Z); g.drawImage(crop(w, true), x + fw * Z + 4, y, fw * Z, fh * Z); g.fillText(nameOf(w), x, y + fh * Z + 26); });
  return c.toDataURL();
};

loadArt().then(() => {
  lastS = scale(); build(); show(); showEyes(); showGait(); window.__galleryReady = true;
  const tick = (ms) => { const t = ms / 1000; for (const c of cards) drawCard(c.cv, c.who, t); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}).catch((e) => { document.getElementById('grid').textContent = '載入失敗：' + e.message; });
