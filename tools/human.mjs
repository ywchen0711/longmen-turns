// The opening played like a person: real key presses in real time (no teleports, no state edits), from the title.
// Scenarios: a fresh game; trying 逃跑 in the first fight; reloading the page at the start and continuing; and an old
// save from the earlier version (saved before the prologue ended, without its flag), continued.
//   node tools/human.mjs
import { createRequire } from 'module';
import path from 'path';
import fs from 'fs';
const require = createRequire('C:/WulinBricks/package.json');
const puppeteer = require('puppeteer-core');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 720 });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
await page.setRequestInterception(true);
page.on('request', (req) => { const u = new URL(req.url()); if (u.hostname !== 'game.local') return req.continue(); let p = decodeURIComponent(u.pathname); if (p === '/') p = '/index.html'; const f = path.join(ROOT, p); if (fs.existsSync(f)) req.respond({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); else req.respond({ status: 404, body: 'nf' }); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const st = () => page.evaluate(() => window.__jh.state());
async function load() { await page.goto('http://game.local/', { waitUntil: 'load' }); await page.waitForFunction(() => window.__jh && window.__jh.ready(), { timeout: 30000 }); await wait(400); }
const toasts = () => page.evaluate(() => window.__jh.G.toasts.map((t) => t.text));
// play until the scene changes to `goal`: walk right, press Enter through talk and battles; `menuPick` picks a battle command
async function playTo(goal, maxMs, o = {}) {
  const t0 = Date.now(); let held = false, seen = new Set(), fled = false;
  while (Date.now() - t0 < maxMs) {
    const s = await st();
    for (const t of await toasts()) if (!seen.has(t)) { seen.add(t); console.log('    toast:', t); }
    if (s.map === goal && !s.dlg && !s.battle) { if (held) await page.keyboard.up('ArrowRight'); return { ok: true, s, ms: Date.now() - t0 }; }
    if (s.mode === 'gameover') { if (held) { await page.keyboard.up('ArrowRight'); held = false; } console.log('    game over -> 從上次存檔再來'); o.lost = (o.lost || 0) + 1; if (o.lost > 2) return { ok: false, why: 'gameover x3', s }; await wait(1500); await page.keyboard.press('Enter'); await wait(1500); continue; }
    if (s.dlg || s.card || s.battle || s.trans || s.shop || s.menu) {
      if (held) { await page.keyboard.up('ArrowRight'); held = false; }
      if (s.battle && o.flee && !fled && s.battle.phase === 'command') { fled = true; for (const k of ['ArrowDown', 'ArrowDown', 'ArrowRight', 'Enter']) { await page.keyboard.press(k); await wait(90); } console.log('    pressed 逃跑'); }
      else { await page.keyboard.press(s.shop || s.menu ? 'Escape' : 'Enter'); }
      await wait(110); continue;
    }
    if (!held) { await page.keyboard.down('ArrowRight'); held = true; }
    await wait(120);
  }
  if (held) await page.keyboard.up('ArrowRight');
  return { ok: false, why: 'timeout', s: await st() };
}
let fail = 0;
const report = (name, r) => { console.log(name.padEnd(28), r.ok ? 'OK  reached ' + r.s.map + ' in ' + (r.ms / 1000).toFixed(1) + 's' : 'FAIL ' + r.why + ' at ' + r.s.map + ' x=' + r.s.x + ' obj=' + r.s.objective); if (!r.ok) fail++; };
// 1. a fresh game from the title
await load(); await page.evaluate(() => localStorage.clear()); await load();
await page.keyboard.press('Enter'); await wait(800);
report('fresh game', await playTo('r_bamboo', 240000));
await page.screenshot({ path: path.join(ROOT, 'shots', 'human_fresh.png') });
// 2. the same, trying to flee the first fight
await page.evaluate(() => localStorage.clear()); await load();
await page.keyboard.press('Enter'); await wait(800);
report('fresh game, try 逃跑', await playTo('r_bamboo', 240000, { flee: true }));
// 3. reload the page right after the prologue, continue
await page.evaluate(() => localStorage.clear()); await load();
await page.keyboard.press('Enter'); await wait(800);
for (let i = 0; i < 300; i++) { const s = await st(); if (!s.dlg && !s.card && s.mode === 'play' && s.fade === 0) break; await page.keyboard.press('Enter'); await wait(110); }
await wait(500); await load(); console.log('    reloaded; save:', await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('longmen-turns-v1')); return s && s.map + ' prologue_done=' + !!s.flags.prologue_done; }));
await page.keyboard.press('Enter'); await wait(1200);
report('reload, 繼續旅程', await playTo('r_bamboo', 240000));
// 4. an old save from the earlier version: written when the map loaded, before the prologue set its flag
await page.evaluate(() => localStorage.clear()); await load();
await page.keyboard.press('Enter'); await wait(1500);
const old = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('longmen-turns-v1')); delete s.flags.prologue_done; s.x = 1840; localStorage.setItem('longmen-turns-v1', JSON.stringify(s)); return s.map + ' x=' + s.x + ' flags=' + Object.keys(s.flags).join(','); });
console.log('    old-style save:', old);
await load(); await page.keyboard.press('Enter'); await wait(1200);
report('old save, 繼續旅程', await playTo('r_bamboo', 240000));
await page.screenshot({ path: path.join(ROOT, 'shots', 'human_oldsave.png') });
console.log('errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(fail || errors.length ? 1 : 0);
