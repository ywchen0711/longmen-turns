// Real key input: stand still 2 s, then walk; log each follower's sprite anim/frame every few frames. Then the same after a
// battle and up a ladder.   node tools/walkframes.mjs
import { launch } from './lib.mjs';
const T = await launch({ w: 1280, h: 720 });
const { ev } = T;
await ev(() => { window.__jhFreeze = false; });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const page = T.page;
const st = () => ev(() => window.__jh.state());
const fol = () => ev(() => 'L@' + Math.round(window.__jh.G.p.x) + ' ' + (window.__jh.G.fol || []).filter(Boolean).map((f) => f.anim[0] + f.frame + '@' + Math.round(f.x) + (f.yo ? '^' + -f.yo : '')).join(' '));
async function log(label, ms, every = 120) { const out = []; const t0 = Date.now(); while (Date.now() - t0 < ms) { out.push(await fol()); await wait(every); } console.log(label + ':\n   ' + out.join('\n   ')); return out; }
// a new game from the title, through the prologue with Enter
await ev(() => localStorage.clear()); await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.__jh && window.__jh.ready());
await page.keyboard.press('Enter'); await wait(900);
for (let i = 0; i < 300; i++) { const s = await st(); if (!s.dlg && !s.card && s.fade === 0 && s.mode === 'play') break; await page.keyboard.press('Enter'); await wait(100); }
await wait(600);
await log('standing 2 s', 2000, 400);
await page.keyboard.down('ArrowRight'); const walk = await log('then walking right', 1500); await page.keyboard.up('ArrowRight');
await log('stopping', 700);
await page.keyboard.down('ArrowLeft'); await log('turning round, walking left', 1200); await page.keyboard.up('ArrowLeft'); await wait(800);
// walk into the 黑熊 fight, press Enter through it
await page.keyboard.down('ArrowRight');
for (let i = 0; i < 1500; i++) { const s = await st(); if (s.flags.boss1 && !s.dlg && !s.battle) break; if (s.dlg || s.battle || s.card) { await page.keyboard.press('Enter'); } await wait(100); }
await page.keyboard.up('ArrowRight'); await wait(800);
await log('after the battle, standing', 800, 400);
await page.keyboard.down('ArrowRight'); await log('after the battle, walking', 1500); await page.keyboard.up('ArrowRight');
await ev(() => { window.__jhFreeze = true; const J = window.__jh; J.tp('t_watch'); J.talkThrough(); J.G.foes.length = 0; J.G.safeT = 999; window.__jhFreeze = false; });
await page.keyboard.down('ArrowRight'); for (let i = 0; i < 100; i++) { const x = await ev(() => window.__jh.G.p.x); if (x > 352) break; await wait(40); } await page.keyboard.up('ArrowRight'); await wait(300);
await page.keyboard.down('ArrowUp'); await log('climbing the ladder', 2400, 150); await page.keyboard.up('ArrowUp');
const cyc = (arr) => new Set(arr.slice(2).map((l) => l.split(' ')[1].split('@')[0])).size;
console.log('distinct follower frames while walking:', cyc(walk));
console.log('errors:', T.errors.length ? T.errors : 'none');
await T.browser.close();
