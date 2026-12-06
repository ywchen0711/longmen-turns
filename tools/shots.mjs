// Screenshots of everything worth looking at: the encounter transition, a battle with its menu, a skill's move card, a
// 合擊, a boss ultimate (telegraph and release), each tower, the equipment screen with tooltips of several qualities, a
// unique and a set piece, the smith and 賭石, a town with its folk, and the phone layouts.
//   node tools/shots.mjs [WxH]
import { launch } from './lib.mjs';
const [w, h] = (process.argv[2] || '1280x720').split('x').map(Number);
const tag = process.argv[2] ? '_' + process.argv[2] : '';
const T = await launch({ w, h, touch: w < 900 });
const { ev } = T;
const shot = (n) => T.shot(n + tag);
const until = (cond, max = 3000) => ev((c, m) => { const J = window.__jh, f = new Function('J', 'return ' + c); for (let i = 0; i < m && !f(J); i++) J.step(1); return f(J); }, cond, max);
await ev(() => { localStorage.clear(); const J = window.__jh; J.seed(777); J.newGame(); J.talkThrough(); J.join('liu'); J.join('kuchan'); J.join('leng'); J.level(14); J.S.active = ['yirui', 'yishuo', 'liu']; J.gold(5000); });
// gear for everyone: rares, uniques, a set
await ev(() => { const J = window.__jh; for (const n of ['斷水', '旋風', '寒江三疊', '熊皮', '銀簪高髻', '踏雪無痕', '青龍玉', '長命鎖']) J.give(n); J.autoEquip(); for (const n of ['寒江閣主的細劍', '淡藍水袖衣', '寒江銀簪', '龍門', '天罡旋風', '奕長風的佩刀']) J.give(n); });
// ---- a town with its folk
await ev(() => { const J = window.__jh; J.tp('tingyu', 520); J.talkThrough(); J.step(30); });
await shot('town_tingyu');
await ev(() => { const J = window.__jh; J.tp('longmen', 760); J.talkThrough(); J.S.flags.prologue_done = false; J.step(30); });
await shot('town_longmen');
// ---- the encounter transition and a battle
await ev(() => { const J = window.__jh; J.tp('r_bamboo', 600); J.talkThrough(); J.step(20); J.encounterNow('louluo', 'party'); J.step(14); });
await shot('trans_ink');
await ev(() => { window.__jh.step(14); });
await shot('trans_flash');
await until('J.B && J.B.menu');
await shot('battle_menu');
await ev(() => { const J = window.__jh, B = J.B; B.menu.level = 'skill'; B.menu.lsel = 1; });
await shot('battle_skills');
// a skill and its move card
await ev(() => { const J = window.__jh, B = J.B, u = B.menu.u; u.qi = 99; const sk = u.id === 'yirui' ? 'yidao' : u.id === 'yishuo' ? 'xuanfeng' : 'xuejian'; J.choose({ cmd: 'skill', id: sk, u, tgt: B.foes.find((f) => !f.ko) }); });
await until('J.UI.mvHero && J.UI.mvHero.t > 0.25', 600);
await shot('skill_card');
await until('J.B && J.B.menu', 3000);
// a 合擊
await ev(() => { const J = window.__jh, B = J.B; for (const p of B.party) p.qi = 99; let u = B.menu.u; const c = u.id === 'liu' ? 'handao' : 'fengdao'; J.choose({ cmd: 'combo', id: c, u, tgt: B.foes.find((f) => !f.ko) }); });
await until('J.UI.mvHero && J.UI.mvHero.t > 0.5', 900);
await shot('combo_card');
await until('J.B && J.B.fx.some((f) => f.k === "combo")', 600);
await shot('combo_hit');
await ev(() => { window.__jh.fightOut(); });
await until('J.B && J.B.result', 10);
// the results screen (a fight without the autopilot's skip)
await ev(() => { const J = window.__jh; J.G.autoBattle = false; J.encounterNow('wolf', null); for (let i = 0; i < 60; i++) J.step(1); J.B.auto = (u) => ({ cmd: 'attack', tgt: J.B.foes.find((f) => !f.ko), u }); for (const f of J.B.foes) f.hp = 1; });
await until('J.B && J.B.result && J.B.resT > 1', 4000);
await shot('battle_results');
await ev(() => { const J = window.__jh; J.B.resultDone = true; J.step(3); });
// ---- a boss: the telegraph of an ultimate, then the release
await ev(() => { const J = window.__jh; J.tp('t_baolong'); J.talkThrough(); J.G.autoBattle = false; J.bossNow('leng'); for (let i = 0; i < 80; i++) J.step(1); });
await ev(() => { const J = window.__jh; J.B.boss.ultCd = 0; J.B.auto = (u) => ({ cmd: 'defend', u }); });
await until('J.B.boss.charge && J.UI.mvBoss && J.UI.mvBoss.t > 0.4', 4000);
await shot('boss_telegraph');
await until('J.UI.mvBoss && J.UI.mvBoss.ult && !J.UI.mvBoss.tele && J.UI.mvBoss.t > 0.3', 6000);
await shot('boss_ultimate');
await ev(() => { const J = window.__jh; J.B.boss.hp = Math.round(J.B.boss.maxHp * 0.52); J.B.auto = (u) => ({ cmd: 'attack', tgt: J.B.boss, u }); });
await until('J.B && J.B.boss.phase > 0', 3000);
await shot('boss_phase');
await ev(() => { const J = window.__jh; J.fightOut(); J.talkThrough(); });
// final boss unmasked
await ev(() => { const J = window.__jh; J.tp('t_falls'); J.talkThrough(); J.G.autoBattle = false; J.bossNow('bai'); for (let i = 0; i < 80; i++) J.step(1); J.B.boss.hp = Math.round(J.B.boss.maxHp * 0.49); J.B.auto = (u) => ({ cmd: 'attack', tgt: J.B.boss, u }); });
await until('J.B && J.B.boss.unmasked && J.B.boss.at > 1.2', 4000);
await shot('boss_unmasked');
await ev(() => { const J = window.__jh; J.fightOut(); J.talkThrough(); });
// ---- the towers
for (const [t, y] of [['t_baolong', 0.55], ['t_watch', 0.5], ['t_cave', 0.6], ['t_pagoda', 0.45], ['t_falls', 0.5]]) {
  await ev((t, y) => { const J = window.__jh; J.tp(t); J.talkThrough(); const M = J.G.map; const fi = Math.floor(M.floors.length * y); J.G.p.x = 180; J.G.p.y = M.floorY[fi]; J.G.safeT = 99; J.step(40); }, t, y);
  await shot('tower_' + t);
}
await ev(() => { const J = window.__jh; J.tp('t_baolong'); J.talkThrough(); const M = J.G.map; J.G.p.x = M.ladders[0].x; J.G.p.y = M.ladders[0].bot - 40; J.G.p.st = 'climb'; J.G.p.climb = M.ladders[0]; J.G.p.ground = false; J.G.safeT = 99; J.step(20, { up: true }); });
await shot('tower_climb');
// ---- the equipment screen with tooltips
await ev(() => { const J = window.__jh; J.tp('hanjiang', 300); J.talkThrough(); J.menu(1); const m = J.UI.menu; m.member = 0; m.sel = 0; m.inList = true; m.listSel = 0; J.render(); });
await shot('equip_weapon');
await ev(() => { const J = window.__jh, m = J.UI.menu; m.member = 2; m.sel = 0; m.inList = true; const cands = J.S.bag.filter((it) => it.b && /^(blade|ball|sword|staff|spear)/.test(it.b)); m.listSel = Math.max(0, cands.findIndex((it) => it.q === 's')); });
await shot('equip_set');
await ev(() => { const J = window.__jh, m = J.UI.menu; m.member = 0; m.sel = 0; m.inList = true; const cands = J.S.bag.filter((it) => it.b && /^(blade|ball|sword|staff|spear)/.test(it.b)); m.listSel = Math.max(0, cands.findIndex((it) => it.q === 'u' && it.b.startsWith('blade'))); });
await shot('equip_unique');
await ev(() => { const J = window.__jh, m = J.UI.menu; m.member = 2; m.sel = 3; m.inList = true; const c = J.S.bag.filter((it) => it.b && /^body/.test(it.b)); m.listSel = Math.max(0, c.findIndex((it) => it.q === 's')); });
await shot('equip_set_armour');
await ev(() => { const J = window.__jh, m = J.UI.menu; m.tab = 2; m.sel = 8; m.inList = false; });
await shot('bag');
await ev(() => { const J = window.__jh, m = J.UI.menu; m.tab = 0; m.member = 1; });
await shot('party_status');
await ev(() => { const J = window.__jh, m = J.UI.menu; m.tab = 3; m.member = 0; });
await shot('skills_tab');
await ev(() => { const J = window.__jh; J.UI.menu = null; });
// ---- smith, 賭石, shop, stash
await ev(() => { const J = window.__jh; J.tp('shoupo', 900); J.talkThrough(); J.panel('smith'); J.UI.shop.sel = 0; for (let i = 0; i < 3; i++) J.S.bag.push({ uid: 'g' + i, gem: 'ruby', grade: 1, q: 'gem' }); });
await shot('smith');
await ev(() => { const J = window.__jh; J.UI.shop = null; J.tp('tingyu', 1100); J.talkThrough(); J.panel('gamble'); for (let i = 0; i < 3; i++) J.gamble('weapon'); const sh = J.UI.shop; sh.last = J.S.bag[J.S.bag.length - 1]; sh.crack = 1; });
await shot('gamble');
await ev(() => { const J = window.__jh; J.UI.shop = null; J.panel('shop'); J.UI.shop.sel = 6; });
await shot('shop');
await ev(() => { const J = window.__jh; J.UI.shop = null; J.panel('stash'); J.S.stash.push(...J.S.bag.splice(0, 4)); });
await shot('stash');
await ev(() => { const J = window.__jh; J.UI.shop = null; });
// ---- the title
await ev(() => { const J = window.__jh; J.UI.mode = 'title'; J.G.demo = true; J.step(5); });
await shot('title');
console.log('errors:', T.errors.length ? T.errors : 'none');
await T.browser.close();
