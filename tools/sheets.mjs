// Before/after style sheets: party close-ups, enemies and bosses in their battle poses (idle, attack, hurt), on one image.
//   node tools/sheets.mjs <name>
import { launch } from './lib.mjs';
import fs from 'fs';
const name = process.argv[2] || 'cast';
const T = await launch({ w: 800, h: 600 });
const url = await T.ev(() => window.__jhCastSheet(4));
fs.writeFileSync('shots/' + name + '.png', Buffer.from(url.split(',')[1], 'base64'));
console.log('errors:', T.errors.length ? T.errors : 'none');
await T.browser.close();
