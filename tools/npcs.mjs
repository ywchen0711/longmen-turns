// All townsfolk on one sheet (shots/npcs.png) against a height ruler, plus close-ups: node tools/npcs.mjs [key ...]
import { launch } from './lib.mjs';
import fs from 'fs';
const T = await launch({ w: 800, h: 600 });
await T.wait(500);
const save = (n, url) => fs.writeFileSync('shots/' + n + '.png', Buffer.from(url.split(',')[1], 'base64'));
save('npcs', await T.ev(() => window.__jhFolkSheet(3)));
for (const k of process.argv.slice(2)) save('closeup_' + k, await T.ev((k) => window.__jhCloseup(k), k));
console.log('errors:', T.errors.length ? T.errors : 'none');
await T.browser.close();
