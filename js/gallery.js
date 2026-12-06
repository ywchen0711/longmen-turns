// gallery.html: the 50 candidate townsfolk (js/candidates.js) animated beside 奕叡 and 奕碩, at whole-pixel scale, with a
// height ruler; click to pick, 「複製選擇」 copies the numbers. Picks are kept in localStorage.
import { canvas } from './util.js';
import { loadArt } from './art.js';
import { charOf, drawHuman, memberC } from './render.js';
import { CANDIDATES } from './candidates.js';

const KEY = 'longmen-turns-gallery-picks', CW = 72, CH = 84, FEET = 76;
let picks = new Set();
try { picks = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { /* private mode */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...picks].sort((a, b) => a - b))); } catch (e) { /* ignore */ } };
let walking = false;
const scale = () => (innerWidth < 520 ? 2 : 3);

function ruler(g) {
  g.fillStyle = '#323b4a'; for (let h = 5; h < CH - 4; h += 5) g.fillRect(0, FEET - h, CW, 1);
  g.fillStyle = '#5a6474'; g.fillRect(0, FEET, CW, 1);
  g.fillStyle = '#a83a3a'; g.fillRect(0, FEET - 43, CW, 1);
}
function drawCard(cv, who, t) {
  const g = cv.buf.getContext('2d');
  g.clearRect(0, 0, CW, CH); ruler(g);
  const f = Math.floor(t * 5) % 4;
  if (who.hero) drawHuman(g, memberC(who.hero), 'idle', f, CW / 2 - 2, FEET, 1, { hero: true, t });
  else drawHuman(g, charOf(who.spec, 'cand:' + who.n), 'idle', f, CW / 2 - 2, FEET, 1, { t: t + who.n * 0.37, walk: walking ? (t * 1.25 + who.n * 0.13) % 1 : null });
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
    el.insertAdjacentHTML('beforeend', `<div class="t">${who.hero ? '' : `<b>${who.n}</b>`}${label}</div><div class="b">${sub}</div>${who.hero ? '' : '<div class="chk"></div>'}`);
    if (!who.hero) el.onclick = () => { picks.has(who.n) ? picks.delete(who.n) : picks.add(who.n); el.classList.toggle('sel', picks.has(who.n)); save(); show(); };
    grid.appendChild(el); cards.push({ cv, who });
  };
  add({ hero: 'yirui' }, '奕叡', '參照・身高 43');
  add({ hero: 'yishuo' }, '奕碩', '參照');
  for (const c of CANDIDATES) add(c, c.role, `${c.build}・高 ${c.h}`);
}
function show() { const a = [...picks].sort((x, y) => x - y); document.getElementById('picked').textContent = a.length ? '已選 ' + a.length + '：' + a.join(', ') : '尚未選取'; }
async function copyText(s) {
  try { await navigator.clipboard.writeText(s); return true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = s; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { /* */ } ta.remove(); return ok;
  }
}
document.getElementById('walk').onclick = (e) => { walking = !walking; e.target.classList.toggle('on', walking); e.target.textContent = walking ? '站立' : '走路'; };
document.getElementById('clear').onclick = () => { picks.clear(); save(); document.querySelectorAll('.card.sel').forEach((el) => el.classList.remove('sel')); show(); };
document.getElementById('copy').onclick = async (e) => { const s = [...picks].sort((a, b) => a - b).join(', '); const ok = s && await copyText(s); e.target.textContent = !s ? '尚未選取' : ok ? '已複製！' : '請手動複製'; setTimeout(() => (e.target.textContent = '複製選擇'), 1500); };
let lastS = 0;
addEventListener('resize', () => { if (scale() !== lastS) { lastS = scale(); build(); } });

// a static contact sheet of all 50 (for review): window.__galleryContact(scale)
window.__galleryContact = (sc = 3) => {
  const cols = 13, all = [{ hero: 'yirui' }, { hero: 'yishuo' }, ...CANDIDATES], rows = Math.ceil(all.length / cols), c = canvas(cols * CW, rows * (CH + 10)), g = c.getContext('2d');
  g.fillStyle = '#1e2430'; g.fillRect(0, 0, c.width, c.height);
  all.forEach((w, i) => { const cv = { buf: canvas(CW, CH), getContext: () => ({ drawImage() {}, clearRect() {} }) }; const x = (i % cols) * CW, y = Math.floor(i / cols) * (CH + 10);
    const b = cv.buf.getContext('2d'); ruler(b); if (w.hero) drawHuman(b, memberC(w.hero), 'idle', 0, CW / 2 - 2, FEET, 1, { hero: true, t: 0.3 }); else drawHuman(b, charOf(w.spec, 'cand:' + w.n), 'idle', 0, CW / 2 - 2, FEET, 1, { t: 0.4 });
    g.drawImage(cv.buf, x, y); g.fillStyle = '#f4e8c8'; g.font = '8px serif'; g.fillText(w.hero ? (w.hero === 'yirui' ? '奕叡' : '奕碩') : w.n + ' ' + w.role, x + 3, y + CH + 6); });
  const big = canvas(c.width * sc, c.height * sc), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, big.width, big.height);
  return big.toDataURL();
};
window.__galleryWalkSheet = (sc = 3) => {   // every candidate at two points of the walk
  const all = CANDIDATES, cols = 13, rows = Math.ceil(all.length / cols), c = canvas(cols * CW, rows * CH), g = c.getContext('2d');
  g.fillStyle = '#1e2430'; g.fillRect(0, 0, c.width, c.height);
  all.forEach((w, i) => { const x = (i % cols) * CW, y = Math.floor(i / cols) * CH, b = canvas(CW, CH), bg2 = b.getContext('2d'); ruler(bg2);
    drawHuman(bg2, charOf(w.spec, 'cand:' + w.n), 'idle', 0, CW / 2 - 2, FEET, 1, { t: 0.4, walk: 0.25 }); g.drawImage(b, x, y); });
  const big = canvas(c.width * sc, c.height * sc), bg = big.getContext('2d'); bg.imageSmoothingEnabled = false; bg.drawImage(c, 0, 0, big.width, big.height);
  return big.toDataURL();
};

loadArt().then(() => {
  lastS = scale(); build(); show(); window.__galleryReady = true;
  const tick = (ms) => { const t = ms / 1000; for (const c of cards) drawCard(c.cv, c.who, t); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}).catch((e) => { document.getElementById('grid').textContent = '載入失敗：' + e.message; });
