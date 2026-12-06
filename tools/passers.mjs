// The passers-by: a sheet of every kind (idle and walking, both ways) and town shots.   node tools/passers.mjs [WxH]
import { launch } from './lib.mjs';
import fs from 'fs';
const [w, h] = (process.argv[2] || '1280x720').split('x').map(Number);
const tag = process.argv[2] ? '_' + process.argv[2] : '';
const T = await launch({ w, h, touch: w < 900 });
const { ev } = T;
await ev(() => { localStorage.clear(); const J = window.__jh; J.newGame(); J.talkThrough(); J.S.flags.boss1 = true; });
for (const [m, x] of [['longmen', 900], ['tingyu', 700], ['hanjiang', 700], ['shoupo', 700], ['qianfo', 900], ['mengfu', 1100]]) {
  await ev((m, x) => { const J = window.__jh; J.tp(m, x); J.talkThrough(); J.step(240); J.G.toasts.length = 0; }, m, x);
  await T.shot('town_' + m + '_passers' + tag);
}
const towns = await ev(() => { const out = {}; for (const m of ['longmen', 'tingyu', 'hanjiang', 'shoupo', 'qianfo', 'mengfu']) { window.__jh.tp(m, 300); out[m] = window.__jh.G.walkers.map((w) => w.n); } return out; });
const seen = new Set(Object.values(towns).flat()); for (const m in towns) console.log(m.padEnd(9), towns[m].length, towns[m].join(' '));
console.log('candidates placed:', seen.size, '/ 50', [...Array(50).keys()].map((i) => i + 1).filter((n) => !seen.has(n)).length ? 'missing ' + [...Array(50).keys()].map((i) => i + 1).filter((n) => !seen.has(n)).join(' ') : 'all');
console.log('errors:', T.errors.length ? T.errors : 'none');
await T.browser.close();
