// The whole journey played by an autopilot in headless Chrome: every town, road and tower, every battle (skills, items,
// 合擊 and equipment chosen automatically), every boss, to the ending. It also shops, rests, uses the smith, gambles,
// fills the stash and travels by the 江湖圖. Exits non-zero on a failure or any console error.
//   node tools/smoke.mjs [god]
import { launch } from './lib.mjs';
import { stamped } from './stamp.mjs';
// the release routine: module versions must match the code (node tools/stamp.mjs)
if (!stamped('index.html') || !stamped('gallery.html')) { console.log('FAIL: module versions are stale; run node tools/stamp.mjs'); process.exit(1); }
const god = process.argv[2] === 'god';
const T = await launch({ w: 960, h: 540 });
const { ev } = T;
const log = (...a) => console.log(...a);
let fail = null;
await ev((g) => { localStorage.clear(); const J = window.__jh; J.seed(12345); J.newGame(); J.talkThrough(); J.G.god = g; J.autoBattle(true); }, god);
const TALK = { tingyu: ['shouhou', 'bai'], hanjiang: ['liu', 'xiaolian'], longmen: ['dashen'], shoupo: ['aman'], qianfo: ['chu'], mengfu: ['changfeng'] };
const t0 = Date.now();
let lastMap = '', stuck = 0, visits = {};
for (let loop = 0; loop < 400; loop++) {
  let s = await ev(() => window.__jh.state());
  if (s.mode === 'ending') { log('reached the ending'); break; }
  if (s.mode === 'gameover') { log('  party fell in', s.map, '- retry from the save'); await ev(() => { const J = window.__jh; J.G.events.push({ type: 'retry' }); J.step(3); J.talkThrough(); }); continue; }
  const id = s.map;
  if (id !== lastMap) {
    visits[id] = (visits[id] || 0) + 1;
    const r = await ev((id, talk) => { const J = window.__jh, out = {};
      for (const n of talk || []) { if (J.talk(n)) J.talkThrough(0); }
      out.eq = J.autoEquip();
      if (J.G.map.kind === 'town') {
        // the inn: rest (and the stash), the shop, the smith, 賭石
        const inn = J.G.npcs.find((n) => n.id === 'innkeeper');
        if (inn) { J.talk('innkeeper'); J.talkThrough(0); J.panel('stash'); const it = J.S.bag.find((x) => x.q === 'n'); if (it) { J.S.bag.splice(J.S.bag.indexOf(it), 1); J.S.stash.push(it); } J.UI.shop = null; }
        const shop = J.G.npcs.find((n) => n.id === 'shopkeeper'); if (shop) { J.panel('shop'); const sh = J.UI.shop; const need = Math.max(0, 6 - (J.S.items.med || 0)); for (let i = 0; i < need && J.S.gold > 60; i++) { J.S.gold -= 30; J.S.items.med = (J.S.items.med || 0) + 1; } if ((J.S.items.revive || 0) < 2 && J.S.gold > 240) { J.S.gold -= 120; J.S.items.revive = (J.S.items.revive || 0) + 1; } J.UI.shop = null; out.shop = J.S.items.med; }
        if (J.G.npcs.find((n) => n.id === 'smith')) { J.panel('smith'); const m = J.S.party[J.S.active[0]]; const w = m.eq.weapon; if (w && J.S.gold > 300) { J.S.gold -= 100; w.up = (w.up || 0) + 1; out.smith = '+' + w.up; } J.UI.shop = null; }
        if (J.G.npcs.find((n) => n.id === 'gambler' || n.id === 'gambler2') && J.S.gold > 600) { out.gamble = J.gamble('ring'); }
        out.eq += J.autoEquip();
      }
      return out; }, id, visits[id] === 1 ? TALK[id] : null);
    log(`${id.padEnd(10)} lv=${s.party.map((p) => p[1]).join('/')} gold=${s.gold} bag=${s.bag} ${JSON.stringify(r)}`);
    lastMap = id; stuck = 0;
  }
  s = await ev(() => window.__jh.autoStep(2500));
  if (s.map === id && !s.battle) { stuck++; if (process.env.DBG) log("   stuck", JSON.stringify({ x: s.x, dlg: s.dlg, shop: s.shop, menu: s.menu, card: s.card, fade: s.fade, trans: s.trans }), await ev(() => JSON.stringify({ lock: window.__jh.G.lock, st: window.__jh.G.p.st, d: window.__jh.UI.dlg && window.__jh.UI.dlg.waiting }))); if (stuck > 12) { fail = 'stuck in ' + id + ' at ' + s.x + ',' + s.y + ' objective ' + s.objective; break; } }
}
const fin = await ev(() => window.__jh.state());
log('party:', JSON.stringify(fin.party), 'active:', fin.active.join(','));
log('quests:', JSON.stringify(fin.quests));
log('stats:', JSON.stringify(await ev(() => { const s = window.__jh.G.stats; return { battles: s.battleStart || 0, encounters: s.encounter || 0, combos: s.move || 0, ultTele: s.ultTele || 0, breaks: s.break || 0, finale: s.finale || 0, smith: s.smith || 0, gamble: s.gamble || 0 }; })));
log('bag', fin.bag, 'time', ((Date.now() - t0) / 1000).toFixed(1) + 's', 'errors:', T.errors.length ? T.errors.slice(0, 5) : 'none');
if (!fail && fin.mode !== 'ending') fail = 'did not reach the ending (mode ' + fin.mode + ', map ' + fin.map + ')';
if (T.errors.length && !fail) fail = 'console errors';
await T.browser.close();
if (fail) { console.log('FAIL:', fail); process.exit(1); }
console.log('PASS');
