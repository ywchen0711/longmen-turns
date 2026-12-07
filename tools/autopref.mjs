// 自動 is remembered: switched on in one battle, the next battle starts on auto; switched off, it starts manual.
//   node tools/autopref.mjs
import { launch } from './lib.mjs';
const T = await launch({ w: 960, h: 540 });
const { ev } = T;
let ok = true;
const check = (what, got, want) => { console.log(`${got === want ? 'ok  ' : 'FAIL'} ${what}: ${got}`); if (got !== want) ok = false; };
await ev(() => { localStorage.clear(); const J = window.__jh; J.seed(7); J.newGame(); J.talkThrough(); });
let s = await ev(() => window.__jh.encounterNow());
check('first battle starts manual', s.battle.auto, false);
// the 自動 button: what its click does (bui.js) — turn on auto in this battle
await ev(() => window.__jh.toggleAuto());
s = await ev(() => window.__jh.state());
check('auto switched on', s.battle.auto, true);
await ev(() => window.__jh.fightOut());
await ev(() => { for (let i = 0; i < 300 && window.__jh.state().mode !== 'play'; i++) window.__jh.step(1); });
s = await ev(() => window.__jh.encounterNow());
check('next battle starts on auto', s.battle.auto, true);
await ev(() => window.__jh.toggleAuto());
await ev(() => window.__jh.fightOut());
s = await ev(() => window.__jh.encounterNow());
check('after switching off, next battle starts manual', s.battle.auto, false);
console.log('errors:', T.errors.length ? T.errors : 'none');
await T.browser.close();
process.exit(ok && !T.errors.length ? 0 : 1);
