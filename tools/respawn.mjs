// Field foes: beaten ones stay down on the map, and are back after leaving and returning.
//   node tools/respawn.mjs
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const require = createRequire('C:/WulinBricks/package.json'); const puppeteer = require('puppeteer-core');
const ROOT = 'C:/LongmenTurns';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.jpg': 'image/jpeg' };
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio'] });
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 }); const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.setRequestInterception(true);
p.on('request', req => { const u = new URL(req.url()); if (u.hostname !== 'game.local') return req.continue(); let f = decodeURIComponent(u.pathname); if (f === '/') f = '/index.html'; f = path.join(ROOT, f);
  if (fs.existsSync(f)) req.respond({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); else req.respond({ status: 404, body: 'nf' }); });
await p.goto('http://game.local/?t=' + Date.now()); await p.waitForFunction(() => window.__jh && window.__jh.ready(), { timeout: 60000 });
const w = ms => new Promise(r => setTimeout(r, ms));
await p.evaluate(() => { __jh.newGame(); __jh.talkThrough && __jh.talkThrough(); });
const r = await p.evaluate(async () => { const out = []; const G = __jh.G, S = __jh.S;
  const maps = Object.keys(window.__jh.G.map ? {} : {});
  __jh.tp('r_bamboo'); out.push(['enter r_bamboo', G.map.id, G.foes.length]);
  __jh.tp('tingyu'); __jh.tp('r_bamboo'); out.push(['re-enter', G.map.id, G.foes.length]);
  // fight the first foe to a win
  const f = G.foes[0]; if (f) { G.p.x = f.x - 10; }
  return out; });
console.log(JSON.stringify(r));
for (let i = 0; i < 60; i++) { await p.evaluate(() => __jh.step(30)); const st = await p.evaluate(() => ({ b: !!__jh.B, n: __jh.G.foes.length })); if (st.b) break; }
await p.evaluate(() => __jh.fightOut ? __jh.fightOut() : null); await w(300);
console.log(JSON.stringify(await p.evaluate(() => { const G = __jh.G; const a = ['after fight', G.map.id, G.foes.length, Object.keys(G.beaten || {})]; __jh.tp('tingyu'); __jh.tp('r_bamboo'); return [a, ['re-enter after fight', G.map.id, G.foes.length]]; })));
console.log('errors', errs); await b.close();
