// Load the game headless, start a new game and report any console error.
import { launch } from './lib.mjs';
const T = await launch({ w: 1280, h: 720 });
const r = await T.ev(() => { const J = window.__jh; J.newGame(); J.talkThrough(); return J.state(); });
console.log(JSON.stringify(r).slice(0, 400));
await T.shot('check');
console.log('errors:', T.errors);
await T.browser.close();
