// The pause menu by keyboard: Enter on a slot opens its list (and must not pick from it with the same press), ↓ moves,
// Enter equips; Backspace leaves the list but not the menu, then shuts the menu; Esc shuts it from anywhere; ↑↓ on 隊伍
// and Q / R on 裝備 change the member shown.   node tools/menukeys.mjs [url]
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const require = createRequire('C:/WulinBricks/package.json'); const puppeteer = require('puppeteer-core');
const ROOT = 'C:/LongmenTurns', live = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.jpg': 'image/jpeg' };
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--mute-audio'] });
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 }); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', async m => { if (m.type() === 'error') { const a = await Promise.all(m.args().map(x => x.evaluate(v => v && v.stack ? v.stack : String(v)).catch(() => '?'))); errs.push(a.join(' ').slice(0, 300)); } });
if (!live) { await p.setRequestInterception(true);
p.on('request', req => { const u = new URL(req.url()); if (u.hostname !== 'game.local') return req.continue(); let f = decodeURIComponent(u.pathname); if (f === '/') f = '/index.html'; f = path.join(ROOT, f);
  if (fs.existsSync(f)) req.respond({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) }); else req.respond({ status: 404, body: 'nf' }); }); }
await p.goto((live || 'http://game.local/') + '?t=' + Date.now()); await p.waitForFunction(() => window.__jh && window.__jh.ready(), { timeout: 60000 });
const w = ms => new Promise(r => setTimeout(r, ms));
await p.evaluate(() => { __jh.newGame(); __jh.talkThrough && __jh.talkThrough(); });
await w(500);
const st = () => p.evaluate(() => { const S = __jh.S, m = __jh.UI.menu, M = S.party.yirui; return { tab: m && m.tab, inList: m && m.inList, sel: m && m.sel, listSel: m && m.listSel, slot: window.__slotKey, worn: M.eq[window.__slotKey] && M.eq[window.__slotKey].tag, bag: S.bag.length }; });
// give two weapons so the list has choices
await p.evaluate(() => { const S = __jh.S; __jh.autoEquip && __jh.autoEquip(); const M = S.party.yirui; const k = Object.keys(M.eq)[0]; const it = M.eq[k]; window.__slotKey = k; S.bag.push(Object.assign(JSON.parse(JSON.stringify(it)), { tag: 'A' })); S.bag.push(Object.assign(JSON.parse(JSON.stringify(it)), { tag: 'B' })); M.eq[k].tag = 'ORIG'; });
await p.evaluate(() => __jh.menu(1)); await w(300);
const show = (k) => p.evaluate((k) => { const m = __jh.UI.menu, S = __jh.S; return k + ' ' + JSON.stringify(m ? { tab: m.tab, member: S.roster[m.member || 0], inList: !!m.inList, sel: m.sel, worn: S.party.yirui.eq[window.__slotKey] && S.party.yirui.eq[window.__slotKey].tag } : 'menu closed'); }, k);
const key = async (k, label) => { await p.keyboard.press(k); await w(250); console.log(await show(label || k)); };
console.log(await show('open 裝備'));
await key('Enter', 'Enter (open list)'); await key('ArrowDown', 'Down'); await key('Enter', 'Enter (equip B)');
await key('Enter', 'Enter (open list again)'); await key('Backspace', 'Backspace (leave list)'); await key('Backspace', 'Backspace (shut menu)');
await p.evaluate(() => __jh.menu(1)); await w(250); await key('Enter', 'reopen, Enter'); await key('Escape', 'Esc (shut from list)');
await p.evaluate(() => __jh.menu(1)); await w(250); await key('KeyR', 'R (next member)'); await key('KeyQ', 'Q (prev member)');
await p.evaluate(() => __jh.menu(0)); await w(250); console.log(await show('隊伍')); await key('ArrowDown', 'Down (member)'); await key('ArrowUp', 'Up (member)');
await p.screenshot({ path: ROOT + '/shots/menu_party_keys.png' }); await p.evaluate(() => __jh.menu(1)); await w(250); await p.screenshot({ path: ROOT + '/shots/menu_equip_keys.png' });
console.log('errors', errs); await b.close();
