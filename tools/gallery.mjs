// The candidate gallery (gallery.html): the contact sheet shots/candidates50.png, a walk sheet, and page shots at desktop
// and phone size.   node tools/gallery.mjs [url]   (default: served from disk)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { ROOT } from './lib.mjs';
const require = createRequire('C:/WulinBricks/package.json');
const puppeteer = require('puppeteer-core');
const live = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.css': 'text/css', '.woff2': 'font/woff2' };
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new' });
const errors = [];
async function open(w, h, mobile, file = 'gallery.html') {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  if (!live) {
    await page.setRequestInterception(true);
    page.on('request', (req) => { const u = new URL(req.url()); if (u.hostname !== 'game.local') return req.continue(); const f = path.join(ROOT, decodeURIComponent(u.pathname));
      if (fs.existsSync(f)) req.respond({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); else req.respond({ status: 404, body: 'nf' }); });
  }
  await page.goto((live || 'http://game.local/') + file + '?t=' + Date.now(), { waitUntil: 'load' });
  await page.waitForFunction(() => window.__galleryReady, { timeout: 60000 });
  await new Promise((r) => setTimeout(r, 400));
  return page;
}
const p = await open(1280, 900, false);
const tag = live ? '_live' : '';
if (!live) {
  fs.writeFileSync('shots/candidates50.png', Buffer.from((await p.evaluate(() => window.__galleryContact(3))).split(',')[1], 'base64'));
  fs.writeFileSync('shots/candidates50_walk.png', Buffer.from((await p.evaluate(() => window.__galleryWalkSheet(3))).split(',')[1], 'base64'));
}
await p.screenshot({ path: 'shots/gallery' + tag + '.png' });
await p.click('.card:not(.ref)'); await p.click('#walk'); await new Promise((r) => setTimeout(r, 300));
await p.screenshot({ path: 'shots/gallery_walk' + tag + '.png' });
const picked = await p.evaluate(() => document.getElementById('picked').textContent);
const m = await open(390, 844, true);
await m.screenshot({ path: 'shots/gallery_phone' + tag + '.png' });
const hd = await open(1280, 900, false, 'gallery_hd.html');
if (!live) { fs.writeFileSync('shots/candidates_hd.png', Buffer.from((await hd.evaluate(() => window.__galleryContact(2))).split(',')[1], 'base64'));
  fs.writeFileSync('shots/candidates_hd_walk.png', Buffer.from((await hd.evaluate(() => window.__galleryWalkSheet(2))).split(',')[1], 'base64')); }
await hd.screenshot({ path: 'shots/gallery_hd' + tag + '.png' });
const hm = await open(390, 844, true, 'gallery_hd.html');
await hm.screenshot({ path: 'shots/gallery_hd_phone' + tag + '.png' });
console.log('picked after one click:', picked);
console.log('errors:', errors.length ? errors : 'none');
await browser.close();
