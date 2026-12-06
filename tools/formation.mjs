// The party at rest: a new game, entering from the right, after a battle and after loading a save. Prints the gaps.
//   node tools/formation.mjs [WxH]
import { launch } from './lib.mjs';
const [w, h] = (process.argv[2] || '1280x720').split('x').map(Number);
const tag = process.argv[2] ? '_' + process.argv[2] : '';
const T = await launch({ w, h, touch: w < 900 });
const { ev } = T;
const gaps = () => ev(() => { const J = window.__jh, p = J.G.p, xs = [p.x]; for (let i = 1; i < J.S.active.length; i++) { const t = window.__jhTrailAt(i * 36); xs.push(t.x); } return xs.map((x) => Math.round(x)); });
await ev(() => { localStorage.clear(); const J = window.__jh; J.newGame(); J.talkThrough(); J.step(30); });
console.log('new game', await gaps()); await T.shot('form_newgame' + tag);
await ev(() => { const J = window.__jh; J.join('liu'); J.tp('r_bamboo', null, 'right'); J.talkThrough(); J.step(30); });
console.log('entered from the right', await gaps()); await T.shot('form_enter_right' + tag);
await ev(() => { const J = window.__jh; J.G.foes.length = 0; J.encounterNow('dog'); J.fightOut(); J.step(30); });
console.log('after a battle', await gaps()); await T.shot('form_after_battle' + tag);
await ev(() => { const J = window.__jh; J.S.flags.prologue_done = true; J.tp('longmen', 900); J.talkThrough(); J.G.events.push({ type: 'rest' }); J.step(2); J.G.events.push({ type: 'continue' }); J.step(40); J.talkThrough(); J.step(20); });
console.log('after loading', await gaps()); await T.shot('form_after_load' + tag);
console.log('errors:', T.errors.length ? T.errors : 'none');
await T.browser.close();
