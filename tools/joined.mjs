// A member who has joined the party no longer stands on the street as an NPC.
//   node tools/joined.mjs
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
await p.evaluate(() => __jh.newGame());
const r = await p.evaluate(() => { const G = __jh.G, S = __jh.S, out = {};
  __jh.tp('hanjiang'); out.before = G.npcs.some((n) => n.id === 'liu');
  S.party.liu = JSON.parse(JSON.stringify(S.party[S.roster[0]])); S.roster.push('liu');
  G.events.push({ type: 'joined', id: 'liu' }); __jh.step(2); out.sameMap = G.npcs.some((n) => n.id === 'liu');
  __jh.tp('tingyu'); __jh.tp('hanjiang'); out.reenter = G.npcs.some((n) => n.id === 'liu'); return out; });
console.log(JSON.stringify(r));
const ok = r.before && !r.sameMap && !r.reenter && !errs.length;
console.log(ok ? 'PASS' : 'FAIL', 'errors', errs); await b.close(); process.exit(ok ? 0 : 1);
