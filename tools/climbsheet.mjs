// The climbing sprites (js/climb.js), every member and frame, 6x, into shots/climb_sheet.png.
//   node tools/climbsheet.mjs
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
const data = await p.evaluate(async () => {
  const { climber } = await import('./js/climb.js'); const { HEROES } = await import('./js/cast.js');
  const ids = ['yirui', 'yishuo', 'liu', 'kuchan', 'leng'], Z = 6, c = document.createElement('canvas'); c.width = 4 * 44 * Z; c.height = 5 * 66 * Z;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#8a5a3a'; g.fillRect(0, 0, c.width, c.height);
  ids.forEach((id, r) => { const h = HEROES.find((x) => x.id === id); for (let f = 0; f < 4; f++) { g.fillStyle = '#c8a868'; g.fillRect((f * 44 + 20) * Z, r * 66 * Z, Z, 66 * Z); g.drawImage(climber(id, h, null, f), (f * 44 + 2) * Z, (r * 66 + 2) * Z, 40 * Z, 64 * Z); } });
  return c.toDataURL(); });
fs.writeFileSync('shots/climb_sheet.png', Buffer.from(data.split(',')[1], 'base64')); console.log('errors', errs); await b.close();
