// The passers-by: a sheet of every kind (idle and walking, both ways) and town shots.   node tools/passers.mjs [WxH]
import { launch } from './lib.mjs';
import fs from 'fs';
const [w, h] = (process.argv[2] || '1280x720').split('x').map(Number);
const tag = process.argv[2] ? '_' + process.argv[2] : '';
const T = await launch({ w, h, touch: w < 900 });
const { ev } = T;
if (!tag) fs.writeFileSync('shots/passers.png', Buffer.from((await ev(() => window.__jhPasserSheet(4))).split(',')[1], 'base64'));
await ev(() => { localStorage.clear(); const J = window.__jh; J.newGame(); J.talkThrough(); J.S.flags.boss1 = true; });
for (const [m, x] of [['tingyu', 700], ['longmen', 900], ['mengfu', 1100], ['qianfo', 900]]) {
  await ev((m, x) => { const J = window.__jh; J.tp(m, x); J.talkThrough(); J.step(240); J.G.toasts.length = 0; }, m, x);
  await T.shot('town_' + m + '_passers' + tag);
}
console.log('errors:', T.errors.length ? T.errors : 'none');
await T.browser.close();
