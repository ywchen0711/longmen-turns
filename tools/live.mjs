// Load the published game from GitHub Pages and check it starts with zero console errors: the title, a new game, a walk,
// a battle fought to its end, the equipment menu. Prints the main.js version served.
//   node tools/live.mjs [url]
import { createRequire } from 'module';
const require = createRequire('C:/WulinBricks/package.json');
const puppeteer = require('puppeteer-core');
const url = process.argv[2] || 'https://ywchen0711.github.io/longmen-turns/';
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 720 });
const errors = [], failed = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('requestfailed', (r) => failed.push(r.url()));
page.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()); });
await page.goto(url + '?t=' + Date.now(), { waitUntil: 'load' });
await page.waitForFunction(() => window.__jh && window.__jh.ready(), { timeout: 60000 });
const ver = await page.evaluate(() => [...document.scripts].map((s) => s.src).join(' '));
const r = await page.evaluate(() => { window.__jhFreeze = true; const J = window.__jh; J.newGame(); J.talkThrough(); J.autoStep(900); J.encounterNow('louluo', 'party'); J.fightOut(); J.menu(1); J.render(); return { ...J.state(), counts: J.counts() }; });
await page.screenshot({ path: 'shots/live.png' });
console.log('served:', ver);
// the published page must carry the same module versions as the code here (tools/stamp.mjs)
const fsm = await import('fs'); const localMain = (fsm.readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/js\/main\.js\?v=[0-9a-f]+/) || [''])[0];
console.log('stamp:', ver.includes(localMain) ? 'matches local (' + localMain + ')' : 'MISMATCH, local ' + localMain); if (!ver.includes(localMain)) errors.push('stamp mismatch');
console.log('state:', JSON.stringify({ map: r.map, mode: r.mode, party: r.party, counts: r.counts }));
console.log('failed requests:', failed.length ? failed : 'none');
console.log('errors:', errors.length ? errors : 'none');
await browser.close();
process.exit(errors.length || failed.length ? 1 : 0);
