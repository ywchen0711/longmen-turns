// The 960x540 thumbnail: the brothers and 柳寒煙 on 暴龍崖 against 冷笑天 as 風刀合璧 lands, the title.
import { launch, ROOT } from './lib.mjs';
import { execFileSync } from 'child_process';
const T = await launch({ w: 1920, h: 1080 });
const { ev, page } = T;
const until = (cond, max = 3000) => ev((c, m) => { const J = window.__jh, f = new Function('J', 'return ' + c); for (let i = 0; i < m && !f(J); i++) J.step(1); return f(J); }, cond, max);
await ev(() => { localStorage.clear(); const J = window.__jh; J.seed(31); J.newGame(); J.talkThrough(); J.join('liu'); J.level(14); for (const n of ['斷水', '天罡旋風']) J.give(n); J.autoEquip();
  J.tp('r_bamboo', 1180); J.talkThrough(); J.G.foes.length = 0; J.G.autoBattle = false; J.bossNow('leng'); for (let i = 0; i < 90; i++) J.step(1); J.UI.cols = null; });
await until('J.B && J.B.menu', 2000);
await ev(() => { const J = window.__jh, B = J.B; for (const p of B.party) p.qi = 99; const u = B.party.find((p) => p.id === 'yirui' || p.id === 'yishuo'); B.menu.u = u; J.choose({ cmd: 'combo', id: 'fengdao', u, tgt: B.boss }); });
await until('J.B && J.B.fx.some((f) => f.k === "combo") ', 900);
await ev(() => { const J = window.__jh; J.step(2); J.UI.thumb = true; J.B.dark = 0.2; J.G.toasts.length = 0; J.UI.cols = null; J.G.flash = 0; J.render(); });
await page.screenshot({ path: ROOT + '/shots/thumb_full.png' });
execFileSync('python', ['-c', `from PIL import Image; im=Image.open(r'${ROOT}/shots/thumb_full.png').convert('RGB').resize((960,540), Image.LANCZOS); im.save(r'${ROOT}/thumb.jpg', quality=90)`]);
console.log('errors:', T.errors.length ? T.errors : 'none');
await T.browser.close();
