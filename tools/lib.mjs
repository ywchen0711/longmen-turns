// Headless Chrome for screenshots and scripted runs: the game's files are served from disk by request interception.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire('C:/WulinBricks/package.json');
const puppeteer = require('puppeteer-core');
export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.json': 'application/json' };
export async function launch({ w = 1280, h = 720, touch = false, dpr = 1, query = '', offline = false } = {}) {
  // LM_PX=fine (or classic; unset = the game's default, fine): the pixel mode for this run (util.js PXM); LM_PX=fine runs tag their screenshots _fine
  const PXQ = process.env.LM_PX ? 'px=' + process.env.LM_PX : ''; query = [query, PXQ].filter(Boolean).join('&');
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const u = new URL(req.url());
    if (u.hostname === 'game.local') {
      let p = decodeURIComponent(u.pathname); if (p === '/') p = '/index.html';
      const f = path.join(ROOT, p);
      if (fs.existsSync(f)) req.respond({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
      else req.respond({ status: 404, body: 'nf' });
    } else if (offline) req.abort(); else req.continue();
  });
  await page.goto('http://game.local/' + (query ? '?' + query : ''), { waitUntil: 'load' });
  try { await page.waitForFunction(() => window.__jh && window.__jh.ready(), { timeout: 30000 }); } catch (e) { console.log('not ready; errors:', errors); await browser.close(); process.exit(1); }
  await page.evaluate(() => { window.__jhFreeze = true; });
  const shotDir = path.join(ROOT, 'shots');
  return {
    browser, page, errors,
    ev: (fn, ...a) => page.evaluate(fn, ...a),
    async shot(name) { if (process.env.LM_PX === 'fine') name += '_fine'; await page.evaluate(() => window.__jh.render()); await page.screenshot({ path: path.join(shotDir, name + '.png') }); return path.join(shotDir, name + '.png'); },
    wait: (ms) => new Promise((r) => setTimeout(r, ms)),
  };
}
