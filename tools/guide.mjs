// The opening as a new player sees it (objective, arrow, first hints), the village exit after the first fight, the party
// standing still facing both ways, and a ladder climb with the party trailing.   node tools/guide.mjs [WxH]
import { launch } from './lib.mjs';
const [w, h] = (process.argv[2] || '1280x720').split('x').map(Number);
const tag = process.argv[2] ? '_' + process.argv[2] : '';
const T = await launch({ w, h, touch: w < 900 });
const { ev } = T;
const shot = (n) => T.shot(n + tag);
await ev(() => { localStorage.clear(); const J = window.__jh; J.newGame(); J.talkThrough(); J.step(30); });
await shot('open_start');
await ev(() => { const J = window.__jh; J.step(80, { right: true }); J.step(30); });
await shot('open_walk');
// after the first fight: the exit on the far right
await ev(() => { const J = window.__jh; J.join('liu'); J.S.flags.boss1 = true; J.G.p.x = 1600; J.step(60, { right: true }); J.step(40); });
await shot('open_exit');
// standing still, both facings
await ev(() => { const J = window.__jh; J.tp('tingyu', 1300); J.talkThrough(); J.step(70, { right: true }); J.step(40); });
await shot('party_stand_right');
await ev(() => { const J = window.__jh; J.step(70, { left: true }); J.step(40); });
await shot('party_stand_left');
await ev(() => { const J = window.__jh; J.step(4, { right: true }); J.step(40); });
await shot('party_turn');
// a ladder in a tower
await ev(() => { const J = window.__jh; J.tp('t_watch'); J.talkThrough(); J.G.safeT = 999; J.G.foes.length = 0; const M = J.G.map, L = M.ladders[0]; J.G.p.x = L.x - 120; J.step(70, { right: true }); J.G.p.x = L.x; J.step(50, { up: true }); });
await shot('tower_ladder');
await ev(() => { const J = window.__jh; J.step(40, { up: true }); J.step(60, { left: true }); J.step(20); });
await shot('tower_after_ladder');
await ev(() => { const J = window.__jh; J.tp('longmen', 600); J.talkThrough(); J.menu(5); });
await shot('map_next');
console.log('errors:', T.errors.length ? T.errors : 'none');
await T.browser.close();
