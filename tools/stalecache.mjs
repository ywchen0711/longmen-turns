// The stale-cache scenario, for real: a local server with GitHub Pages' caching (modules max-age=600, the page itself
// refetched), a persistent Chrome profile, a visit on the old version, then a deploy and a normal (not hard) reload.
//   node tools/stalecache.mjs <old-rev> [new-rev|.]     (. = the working tree)
import { createRequire } from 'module';
import { execSync } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';
import os from 'os';
import { ROOT } from './lib.mjs';
const require = createRequire('C:/WulinBricks/package.json');
const puppeteer = require('puppeteer-core');
const [oldRev, newRev = '.'] = process.argv.slice(2);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stale-'));
const tree = (rev) => { if (rev === '.') return ROOT; const d = path.join(tmp, rev); fs.mkdirSync(d); execSync('git archive ' + rev + ' | tar -x -C "' + d.split(path.sep).join('/') + '"', { cwd: ROOT, shell: 'bash' }); return d; };
const OLD = tree(oldRev), NEW = tree(newRev);
let root = OLD;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), f = path.join(root, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  const ext = path.extname(f);
  res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-cache' : 'max-age=600' });
  res.end(fs.readFileSync(f));
}).listen(0);
const port = server.address().port, base = `http://127.0.0.1:${port}/`;
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', userDataDir: path.join(tmp, 'profile'), args: ['--mute-audio'] });
async function visit(file, ready) {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(base + file, { waitUntil: 'load' });
  let ok = true; try { await page.waitForFunction(ready, { timeout: 20000 }); } catch (e) { ok = false; }
  const guard = await page.evaluate(() => !!document.getElementById('bootfail'));
  await page.close();
  return { ok, guard, errors: errors.slice(0, 2) };
}
const GAL = () => window.__galleryReady, GAME = () => window.__jh && window.__jh.ready();
console.log('old', oldRev, '| gallery', JSON.stringify(await visit('gallery.html', GAL)), '| game', JSON.stringify(await visit('index.html', GAME)));
root = NEW;   // the deploy
console.log('new', newRev, '| gallery', JSON.stringify(await visit('gallery.html', GAL)), '| game', JSON.stringify(await visit('index.html', GAME)));
await browser.close(); server.close();
