// 同行者: the fighters who travel with the brothers, their 武學 (skills), growth, levels and 合擊 (combination moves),
// and the numbers that come out of a fighter's level and equipment. Names of moves marked canon come from the 龍門
// sources (WulinBricks / WulinWorld js/cast and js/moves, WulinBricks docs/season1.html, SectsOfLongmen js/data.js,
// LongmenWulin js/data/classes.js); names in 〔〕 are this game's descriptive filler.
import { itemStats, UNI, SET, SLOTS } from './items.js';

// elements: 物 physical, 寒 ice, 炎 fire, 毒 poison, 雷 thunder (风 wind counts as physical)
export const ELEM = { phys: '物', ice: '寒', fire: '炎', psn: '毒', thu: '雷' };
// statuses (異狀) and their looks
export const STATUS = {
  stun: { name: '點穴', col: '#ffe060', bad: true, desc: '穴道被封，無法行動' },
  poison: { name: '中毒', col: '#7aff5a', bad: true, desc: '每回合損失氣血' },
  bleed: { name: '流血', col: '#ff4a4a', bad: true, desc: '出手時損失氣血' },
  freeze: { name: '冰封', col: '#9ae8ff', bad: true, desc: '凍住無法行動；受擊會碎冰，傷害加成' },
  burn: { name: '灼燒', col: '#ff8a30', bad: true, desc: '每回合灼傷，防禦降低' },
  brk: { name: '破防', col: '#c8a0ff', bad: true, desc: '防禦大減' },
  inner: { name: '內傷', col: '#c06a9a', bad: true, desc: '療效減半，每回合損失內力' },
  bind: { name: '鎖鏈', col: '#b8c0d0', bad: true, desc: '身法大減' },
  atkUp: { name: '攻↑', col: '#ff9a6a' }, defUp: { name: '防↑', col: '#8ab0ff' }, spdUp: { name: '速↑', col: '#9affd8' },
  shield: { name: '護體', col: '#e8f0ff' }, regen: { name: '回春', col: '#7aff9a' }, taunt: { name: '挑釁', col: '#ffb040' },
  atkDn: { name: '攻↓', col: '#a06a6a' }, spdDn: { name: '速↓', col: '#6a8a8a' },
};

// ---- skills. tgt: one / all / rand (hits random foes) / self / ally / allies / ko (a fallen ally).
// anim: wave (a crescent along the ground) / slash (run in and cut) / ball (kicked, flies and comes back) / multi /
// palm (a palm print of qi) / spin / rain (falls on all) / heal / buff / shout
const SK = (o) => o;
export const SKILLS = {
  // 奕叡
  yidao: SK({ name: '一刀啟程', canon: true, who: 'yirui', lv: 1, cost: 8, tgt: 'one', pow: 1.9, elem: 'phys', anim: 'wave', card: true, desc: '收刀蓄氣，舉刀過頂，一道直立的半月刀氣貼地飛出。' }),
  wenxin: SK({ name: '〔刀穩心穩〕', who: 'yirui', lv: 4, cost: 6, tgt: 'self', anim: 'buff', buff: [['atkUp', 3], ['defUp', 3]], rank: 0.7, desc: '「刀要先穩，心要更穩。」攻防俱升三回合。' }),
  duanshui: SK({ name: '二式斷水', canon: true, who: 'yirui', lv: 8, cost: 16, tgt: 'all', pow: 1.3, elem: 'ice', st: ['freeze', 25, 1], anim: 'rain', style: 'ice', card: true, desc: '刀過之處，江水一時不流；全體寒勁，或可冰封。' }),
  pozhen: SK({ name: '〔破陣刀〕', who: 'yirui', lv: 12, cost: 12, tgt: 'one', pow: 2.5, elem: 'phys', st: ['brk', 70, 3], anim: 'slash', desc: '刀勢剛猛，專破鐵壁。' }),
  gudao: SK({ name: '〔孤刀萬里〕', who: 'yirui', lv: 18, cost: 26, tgt: 'one', pow: 3.8, elem: 'phys', crit: 25, anim: 'wave', card: true, desc: '孤刀一柄出龍門，縱使天下皆疑我。' }),
  // 奕碩
  tiqiu: SK({ name: '踢球', canon: true, who: 'yishuo', lv: 1, cost: 3, tgt: 'one', pow: 1.3, elem: 'phys', anim: 'ball', desc: '一腳把球踢出去，再彈回腳下。' }),
  xuanfeng: SK({ name: '旋風球', canon: true, who: 'yishuo', lv: 2, cost: 10, tgt: 'one', pow: 2.1, elem: 'phys', st: ['stun', 20, 1], anim: 'ball', big: true, card: true, desc: '挑球上空，風繞著球捲成小旋風，轉身一腳大力踢出。' }),
  shengfeng: SK({ name: '〔腳下生風〕', who: 'yishuo', lv: 4, cost: 8, tgt: 'allies', anim: 'buff', buff: [['spdUp', 3]], rank: 0.7, desc: '腳下的氣分給大家，全隊身法提升。' }),
  luoye: SK({ name: '落葉回旋踢', canon: true, who: 'yishuo', lv: 7, cost: 14, tgt: 'rand', hits: 3, pow: 1.0, elem: 'phys', anim: 'ball', card: true, desc: '球像落葉一樣繞過柱子，連中三下。' }),
  sanyun: SK({ name: '〔一球散雲〕', who: 'yishuo', lv: 14, cost: 20, tgt: 'all', pow: 1.4, elem: 'thu', dispel: true, anim: 'ball', big: true, card: true, desc: '一球踢散滿天雲：全體雷勁，並驅散敵人的增益。' }),
  // 柳寒煙 (LongmenWulin 寒江閣: 寒江三疊, 霜飛雪落, 寒霜護體, 冰心, 冰封千里, 一劍光寒; WulinBricks: 寒江雪劍)
  xuejian: SK({ name: '寒江雪劍', canon: true, who: 'liu', lv: 1, cost: 9, tgt: 'one', pow: 2.0, elem: 'ice', st: ['freeze', 20, 1], anim: 'slash', card: true, desc: '劍出霜飛，一劍削下易容的假臉。' }),
  sandie: SK({ name: '寒江三疊', canon: true, who: 'liu', lv: 1, cost: 10, tgt: 'one', hits: 3, pow: 0.85, elem: 'ice', anim: 'slash', desc: '一劍三疊，浪浪相催。' }),
  hushen: SK({ name: '寒霜護體', canon: true, who: 'liu', lv: 6, cost: 10, tgt: 'ally', anim: 'buff', buff: [['shield', 3], ['defUp', 3]], rank: 0.8, desc: '寒霜凝在身外，擋下傷害。' }),
  bingxin: SK({ name: '冰心', canon: true, who: 'liu', lv: 9, cost: 12, tgt: 'ally', heal: 0.32, cleanse: true, anim: 'heal', desc: '心若止水，回復氣血並解除異狀。' }),
  shuangfei: SK({ name: '霜飛雪落', canon: true, who: 'liu', lv: 11, cost: 18, tgt: 'all', pow: 1.35, elem: 'ice', st: ['freeze', 18, 1], anim: 'rain', style: 'ice', card: true, desc: '劍出霜飛雪滿天。' }),
  guanghan: SK({ name: '一劍光寒', canon: true, who: 'liu', lv: 16, cost: 22, tgt: 'one', pow: 3.6, elem: 'ice', crit: 30, anim: 'slash', card: true, desc: '一劍出，光寒十四州。' }),
  bingfeng: SK({ name: '冰封千里', canon: true, who: 'liu', lv: 21, cost: 32, tgt: 'all', pow: 2.1, elem: 'ice', st: ['freeze', 35, 1], anim: 'rain', style: 'ice', card: true, desc: '寒江冰封，千里不流。' }),
  // 苦禪 (WulinBricks: 大悲掌, 龜息功; SectsOfLongmen: 慈悲為懷; LongmenWulin 千佛寺: 羅漢拳, 金鐘罩, 療傷, 獅子吼, 如來神掌)
  dabei: SK({ name: '大悲掌', canon: true, who: 'kuchan', lv: 1, cost: 8, tgt: 'one', pow: 1.8, elem: 'phys', drain: 0.3, anim: 'palm', card: true, desc: '一掌推出，掌中慈悲；所傷化為己身氣血。' }),
  luohan: SK({ name: '羅漢拳', canon: true, who: 'kuchan', lv: 1, cost: 6, tgt: 'one', hits: 2, pow: 0.95, elem: 'phys', anim: 'slash', desc: '十八羅漢，拳拳到肉。' }),
  liaoshang: SK({ name: '療傷', canon: true, who: 'kuchan', lv: 1, cost: 9, tgt: 'ally', heal: 0.42, anim: 'heal', desc: '以真氣替同伴療傷。' }),
  jinzhong: SK({ name: '金鐘罩', canon: true, who: 'kuchan', lv: 5, cost: 12, tgt: 'allies', anim: 'buff', buff: [['defUp', 3]], rank: 0.8, desc: '金鐘罩下，刀槍難入；全隊防禦提升。' }),
  shizi: SK({ name: '獅子吼', canon: true, who: 'kuchan', lv: 9, cost: 15, tgt: 'all', pow: 0.8, elem: 'phys', st: ['stun', 30, 1], anim: 'shout', card: true, desc: '一吼之下，敵人穴道震閉。' }),
  cibei: SK({ name: '慈悲為懷', canon: true, who: 'kuchan', lv: 13, cost: 20, tgt: 'allies', heal: 0.28, cleanse: true, anim: 'heal', card: true, desc: '慈悲為懷，全隊回復並解除異狀。' }),
  guixi: SK({ name: '龜息功', canon: true, who: 'kuchan', lv: 15, cost: 24, tgt: 'ko', revive: 0.45, anim: 'heal', card: true, desc: '一口真氣渡過去，倒下的同伴重新站起。' }),
  rulai: SK({ name: '如來神掌', canon: true, who: 'kuchan', lv: 20, cost: 30, tgt: 'all', pow: 2.2, elem: 'fire', anim: 'palm', big: true, card: true, desc: '佛光一掌，鎮壓八方。' }),
  // 冷笑天 (WulinBricks: 笑盡天下, planned 暴龍吞天; LongmenWulin 暴龍崖: 突刺, 橫掃千軍, 炎龍勁, 龍捲槍, 焚天)
  tuci: SK({ name: '突刺', canon: true, who: 'leng', lv: 1, cost: 6, tgt: 'one', pow: 1.7, elem: 'phys', crit: 10, anim: 'slash', desc: '暴龍崖第一課：直刺。' }),
  xiaojin: SK({ name: '笑盡天下', canon: true, who: 'leng', lv: 1, cost: 18, tgt: 'all', pow: 1.7, elem: 'fire', anim: 'palm', big: true, card: true, desc: '冷笑三聲，雙掌蓄起赤紅真氣齊推，巨大的掌印橫掃一片。' }),
  hengsao: SK({ name: '橫掃千軍', canon: true, who: 'leng', lv: 1, cost: 12, tgt: 'all', pow: 1.1, elem: 'phys', st: ['brk', 40, 2], anim: 'spin', desc: '一槍橫掃，前面就空了。' }),
  yanlong: SK({ name: '炎龍勁', canon: true, who: 'leng', lv: 1, cost: 8, tgt: 'self', anim: 'buff', buff: [['atkUp', 3]], imbue: 'fire', rank: 0.7, desc: '槍上燒起一條火龍，攻擊提升並帶炎勁。' }),
  longjuan: SK({ name: '龍捲槍', canon: true, who: 'leng', lv: 22, cost: 16, tgt: 'one', hits: 3, pow: 1.0, elem: 'phys', anim: 'slash', desc: '槍影如龍捲，連刺三下。' }),
  fentian: SK({ name: '焚天', canon: true, who: 'leng', lv: 24, cost: 24, tgt: 'all', pow: 1.8, elem: 'fire', st: ['burn', 45, 3], anim: 'rain', style: 'fire', card: true, desc: '暴龍一怒，天也燒起來。' }),
  tuntian: SK({ name: '暴龍吞天', canon: true, who: 'leng', lv: 26, cost: 30, tgt: 'one', pow: 4.0, elem: 'fire', anim: 'palm', big: true, card: true, desc: '暴龍張口，吞的是天。' }),
};
for (const [id, s] of Object.entries(SKILLS)) s.id = id;
// 合擊: two fighters together. The one whose turn it is starts it; the partner's next turn comes later.
export const COMBOS = {
  fengdao: { name: '風刀合璧', canon: true, a: 'yirui', b: 'yishuo', cost: 18, tgt: 'all', pow: 3.2, elem: 'phys', st: ['stun', 30, 1], desc: '刀氣乘著旋風而去：弟弟虛晃一球，再踢出真正的旋風球，哥哥一刀啟程。' },
  handao: { name: '〔寒刀雪舞〕', a: 'yirui', b: 'liu', cost: 16, tgt: 'one', pow: 3.6, elem: 'ice', st: ['freeze', 60, 1], desc: '刀與劍，一前一後，霜雪隨刀。' },
  chanfeng: { name: '〔禪心旋風〕', a: 'yishuo', b: 'kuchan', cost: 16, tgt: 'allies', heal: 0.35, buff: [['spdUp', 3]], desc: '旋風帶著佛光繞過全隊。' },
  daoqiang: { name: '〔刀槍並舉〕', a: 'yirui', b: 'leng', cost: 18, tgt: 'one', pow: 4.0, elem: 'fire', st: ['brk', 80, 3], desc: '龍門刀右手出，暴龍槍左邊來。' },
  longfeng: { name: '〔暴龍旋風〕', a: 'yishuo', b: 'leng', cost: 18, tgt: 'all', pow: 2.6, elem: 'fire', st: ['burn', 40, 3], desc: '赤紅掌風捲進了旋風球。' },
  hanchan: { name: '〔寒江禪定〕', a: 'liu', b: 'kuchan', cost: 14, tgt: 'allies', heal: 0.25, cleanse: true, buff: [['shield', 3]], desc: '冰心與禪心，一同護住大家。' },
  xiaohan: { name: '〔笑傲寒江〕', a: 'liu', b: 'leng', cost: 18, tgt: 'all', pow: 2.4, elem: 'ice', st: ['freeze', 25, 1], desc: '一個冷笑，一個冷劍。' },
};
for (const [id, c] of Object.entries(COMBOS)) c.id = id;

// ---- the fighters
export const MEMBERS = {
  yirui: { name: '奕叡', title: '啟程刀客', cls: 'blade', base: { hp: 112, qi: 30, atk: 12, def: 7, spd: 11, crit: 6 }, grow: { hp: 16, qi: 3, atk: 2.6, def: 1.5, spd: 0.16 },
    attack: 'slash', src: 'WulinWorld/js/cast/yirui.js; js/moves/yidao.js; WulinBricks/docs/season1.html' },
  yishuo: { name: '奕碩', title: '旋風少俠', cls: 'ball', base: { hp: 92, qi: 34, atk: 11, def: 6, spd: 14, crit: 8, eva: 6 }, grow: { hp: 13, qi: 3.5, atk: 2.3, def: 1.2, spd: 0.2 },
    attack: 'ball', src: 'WulinWorld/js/cast/yishuo.js; js/moves/xuanfeng.js; WulinBricks/docs/season1.html' },
  liu: { name: '柳寒煙', title: '寒江閣主', cls: 'sword', base: { hp: 96, qi: 40, atk: 13, def: 6, spd: 13, crit: 10 }, grow: { hp: 13, qi: 4, atk: 2.5, def: 1.3, spd: 0.18 },
    attack: 'slash', src: 'WulinWorld/js/cast/jianghu.js; LongmenWulin/js/data/classes.js (寒江閣)' },
  kuchan: { name: '苦禪', title: '千佛寺住持', cls: 'staff', base: { hp: 132, qi: 46, atk: 10, def: 10, spd: 9, crit: 4 }, grow: { hp: 18, qi: 4.5, atk: 2.1, def: 1.8, spd: 0.12 },
    attack: 'slash', src: 'WulinWorld/js/cast/jianghu.js; LongmenWulin/js/data/classes.js (千佛寺)' },
  leng: { name: '冷笑天', title: '暴龍', cls: 'spear', base: { hp: 126, qi: 36, atk: 15, def: 9, spd: 11, crit: 8 }, grow: { hp: 17, qi: 3.5, atk: 2.9, def: 1.6, spd: 0.15 },
    attack: 'slash', src: 'WulinWorld/js/cast/xiaotian.js; js/moves/xiaojin.js; LongmenWulin/js/data/classes.js (暴龍崖)' },
};
export const ORDER = ['yirui', 'yishuo', 'liu', 'kuchan', 'leng'];

// skill mastery (熟練): uses needed for 第二重 .. 第五重; each 重 adds 12% power (and 1 to an item's 「全武學」)
export const MASTERY = [0, 4, 10, 18, 30];
export const skillTier = (m, id) => { const u = (m.uses && m.uses[id]) || 0; let t = 1; for (let i = 1; i < MASTERY.length; i++) if (u >= MASTERY[i]) t = i + 1; return t; };
export const TIER_NAME = ['', '第一重', '第二重', '第三重', '第四重', '第五重', '第六重', '第七重'];
export const expNext = (lv) => Math.round(24 * Math.pow(lv, 1.62));

export function newMember(id, lv = 1) { const m = { id, lv: 1, exp: 0, hp: 0, qi: 0, eq: {}, uses: {} }; while (m.lv < lv) m.lv++; const st = memberStats(m); m.hp = st.maxHp; m.qi = st.maxQi; return m; }
export function skillsOf(m) { return Object.values(SKILLS).filter((s) => s.who === m.id && s.lv <= m.lv); }
export function nextSkill(m) { return Object.values(SKILLS).filter((s) => s.who === m.id && s.lv > m.lv).sort((a, b) => a.lv - b.lv)[0] || null; }

// ---- the numbers: level, then every piece of equipment, then set bonuses
export function setCounts(m) { const c = {}; for (const sl of SLOTS) { const it = m.eq[sl]; if (it && it.u && UNI[it.u].set) c[UNI[it.u].set] = (c[UNI[it.u].set] || 0) + 1; } return c; }
export function gearStats(m) {
  const g = {};
  const add = (o) => { for (const [k, v] of Object.entries(o)) g[k] = (g[k] || 0) + v; };
  for (const sl of SLOTS) if (m.eq[sl]) add(itemStats(m.eq[sl]));
  for (const [sid, n] of Object.entries(setCounts(m))) {
    const S = SET[sid];
    for (const [k, b] of Object.entries(S.bonus)) { const need = k === 'full' ? S.pieces.length : Number(k); if (n >= need) add(b); }
  }
  return g;
}
export function memberStats(m, gOverride = null) {
  const M = MEMBERS[m.id], b = M.base, gr = M.grow, L = m.lv - 1, g = gOverride || gearStats(m);
  const v = (k) => g[k] || 0;
  const all = v('allStat');
  const maxHp = Math.round((b.hp + gr.hp * L + v('hp') + all * 3) * (1 + v('hpP') / 100));
  const maxQi = Math.round(b.qi + gr.qi * L + v('qi'));
  const atk = Math.round((b.atk + gr.atk * L + v('atk') + all) * (1 + v('atkP') / 100));
  const def = Math.round((b.def + gr.def * L + v('def') + all) * (1 + v('defP') / 100));
  const spd = Math.round((b.spd + gr.spd * L + v('spd')) * 10) / 10;
  const res = (k) => Math.min(75, v(k) + v('rAll'));
  return { maxHp, maxQi, atk, def, spd, crit: Math.min(75, (b.crit || 5) + v('crit')), cdmg: 50 + v('cdmg'), eva: Math.min(40, (b.eva || 3) + v('eva')), acc: 95 + v('acc') * 0.2,
    ice: v('ice'), fire: v('fire'), psn: v('psn'), thu: v('thu'), rIce: res('rIce'), rFire: res('rFire'), rPsn: res('rPsn'), rThu: res('rThu'),
    ls: v('ls'), qs: v('qs'), regen: v('regen'), qregen: v('qregen'), mf: v('mf'), gf: v('gf'), xp: v('xp'), skill: v('skill'), cost: v('cost'),
    counter: Math.min(40, v('counter')), thorns: v('thorns'), sres: Math.min(80, v('sres')), heal: v('heal'), dmgBoss: v('dmgBoss'),
    onHit: { stun: v('stun'), bleed: v('bleed'), brk: v('brk'), inner: v('inner'), freeze: v('freeze') + (v('ice') ? 4 : 0), burn: v('burn') + (v('fire') ? 4 : 0), poison: v('poison') + (v('psn') ? 6 : 0) } };
}
// the stats this fighter would have wearing `item` in `slot` (for the comparison in tooltips)
export function statsWith(m, slot, item) { const eq = { ...m.eq }; if (item) eq[slot] = item; else delete eq[slot]; return memberStats({ ...m, eq }); }
export const canWield = (m, it) => !it || it.q === 'gem' ? false : true;
