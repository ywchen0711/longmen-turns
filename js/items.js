// 兵器譜: the loot system, after Moonshadow Castle II's Diablo II style one. Bases per slot and weapon class, five
// qualities (普通 / 精良 / 稀有 / 套裝 / 傳說), wuxia-named prefixes (「寒江的」) and suffixes (「斷魂之」) in three tiers each,
// sockets and 玉石, uniques themed on the 龍門 sects and people, sets, gambling (賭石) and the smith's work.
// This module is data and pure functions: it never touches the save or the screen.
import { UNIQUES, SETS } from './uniques.js';

// ---- slots
export const SLOTS = ['weapon', 'offhand', 'head', 'body', 'belt', 'boots', 'gloves', 'ring1', 'ring2', 'amulet'];
export const SLOT_NAME = { weapon: '兵器', offhand: '暗器', head: '頭冠', body: '衣甲', belt: '腰帶', boots: '靴履', gloves: '護手', ring1: '戒佩・左', ring2: '戒佩・右', amulet: '頸飾', ring: '戒佩' };
export const slotKind = (slot) => (slot === 'ring1' || slot === 'ring2' ? 'ring' : slot);
// what group a slot belongs to for gems and affixes: w (weapon), a (armour), j (jewellery), o (暗器)
const GROUP = { weapon: 'w', offhand: 'o', head: 'a', body: 'a', belt: 'a', boots: 'a', gloves: 'a', ring: 'j', amulet: 'j' };
export const groupOf = (kind) => GROUP[kind];

// ---- weapon classes (each fighter wields one)
export const WCLASS = {
  blade: { name: '刀', icon: 'W_Sword' }, ball: { name: '鞠', icon: 'I_IronBall' }, sword: { name: '劍', icon: 'W_Sword' },
  staff: { name: '杖', icon: 'W_Staff' }, spear: { name: '槍', icon: 'W_Spear' },
};
// ---- bases: id -> { name, kind, cls (weapons), lv, atk / def, socks (max sockets), icon, blade (how it looks in hand) }
const B = {};
function base(id, o) { B[id] = { id, ...o }; }
const steel = (len, w, curve, edge, body, guard, extra = {}) => ({ len, w, curve, edge, body, guard, gw: 2, hilt: 5, grip: '#3a1c10', ...extra });
// weapons: six tiers per class
const WT = [1, 5, 10, 15, 21, 27], WATK = [7, 11, 17, 25, 35, 47], WSOCK = [1, 2, 2, 3, 3, 4];
const WEAPONS = {
  blade: [['柴刀', 'W_Sword001', steel(24, 2, 3, '#d8d0c0', '#7a7266', '#5a4a3a')], ['樸刀', 'W_Sword003', steel(28, 2, 3, '#e8eef6', '#8a96a8', '#8a6a3a')],
    ['雁翎刀', 'W_Sword005', steel(30, 2, 4, '#f0f6ff', '#9aa8c0', '#c8a040', { tassel: '#c02020' })], ['鬼頭刀', 'W_Sword008', steel(30, 3, 5, '#f4ece0', '#8a8a92', '#3a3a40', { back: '#5a5a62' })],
    ['斬馬刀', 'W_Sword012', steel(36, 3, 4, '#ffffff', '#a8b0c0', '#c8a040', { back: '#6a7080', tassel: '#e02020' })], ['玄鐵重刀', 'W_Sword016', steel(38, 3, 3, '#c8d0e0', '#3a3e4a', '#e8c040', { back: '#24262e', glow: '#6a8aff' })]],
  ball: [['皮鞠', 'I_IronBall', { ball: true, r: 3, c: ['#f4e8d0', '#c8a878', '#5a3a1a'] }], ['藤鞠', 'I_IronBall', { ball: true, r: 3, c: ['#e8d088', '#a87c30', '#5a3a10'] }],
    ['銅鈴鞠', 'I_IronBall', { ball: true, r: 3, c: ['#ffe8a0', '#d8a030', '#7a4a10'], bell: true }], ['金絲鞠', 'I_IronBall', { ball: true, r: 3, c: ['#fff4c0', '#f0c040', '#a06a10'] }],
    ['流星鞠', 'I_IronBall', { ball: true, r: 3, c: ['#ffffff', '#8ac8ff', '#2a5aa0'] }], ['天罡鞠', 'I_IronBall', { ball: true, r: 4, c: ['#fff0f0', '#ff6a5a', '#8a1a1a'], glow: '#ffb060' }]],
  sword: [['青鋼劍', 'W_Sword002', steel(30, 2, 0, '#e8f0f8', '#8a96a4', '#8a6a3a')], ['松紋劍', 'W_Sword004', steel(32, 2, 0, '#f0f4f8', '#7a9a8a', '#5a7a5a', { tassel: '#3a8a5a' })],
    ['秋水劍', 'W_Sword006', steel(34, 2, 0, '#ffffff', '#9ab8d8', '#c8d8e8', { tassel: '#8ac8ff' })], ['寒鐵劍', 'W_Sword010', steel(34, 2, 0, '#e8faff', '#7ab0c8', '#4a7a94', { glow: '#7ad0ff' })],
    ['龍泉劍', 'W_Sword013', steel(36, 2, 0, '#ffffff', '#c8d0e0', '#e8c040', { tassel: '#e02020' })], ['太阿劍', 'W_Sword018', steel(38, 2, 0, '#fffbe8', '#d8c890', '#ffd860', { glow: '#ffd060', tassel: '#ffd060' })]],
  staff: [['竹杖', 'W_Staff01', { len: 0, shaft: 34, w: 2, curve: 0, edge: '#c8b070', body: '#8a7a3a', guard: '#c8b070', gw: 1, hilt: 12, grip: '#8a7a3a', pommel: '#c8a040' }],
    ['鐵禪杖', 'W_Staff02', { len: 4, shaft: 34, w: 2, square: true, edge: '#b8b8c0', body: '#5a5a62', guard: '#8a8a92', gw: 2, hilt: 12, grip: '#4a3a2a', pommel: '#8a8a92' }],
    ['銅環杖', 'W_Staff03', { len: 6, shaft: 34, w: 2, square: true, edge: '#ffe0a0', body: '#c08a3a', guard: '#e0b050', gw: 3, hilt: 12, grip: '#5a3a1a', pommel: '#e0b050', rings: '#ffe080' }],
    ['降魔杖', 'W_Staff04', { len: 7, shaft: 34, w: 3, square: true, edge: '#fff0c0', body: '#b88a2a', guard: '#e8c050', gw: 3, hilt: 12, grip: '#6a3a1a', pommel: '#e8c050' }],
    ['九環錫杖', 'W_Staff05', { len: 8, shaft: 36, w: 3, square: true, edge: '#f4f4ff', body: '#a8b0c8', guard: '#ffe080', gw: 3, hilt: 12, grip: '#4a2a1a', pommel: '#ffe080', rings: '#ffffff' }],
    ['金剛杖', 'W_Staff06', { len: 8, shaft: 36, w: 3, square: true, edge: '#fff8d0', body: '#e8b830', guard: '#fff0a0', gw: 3, hilt: 12, grip: '#7a3a10', pommel: '#fff0a0', glow: '#ffd060' }]],
  spear: [['白蠟槍', 'W_Spear001', { len: 8, shaft: 28, w: 2, edge: '#e8eef4', body: '#9aa4b0', guard: '#c02020', gw: 2, hilt: 12, grip: '#c8a868', pommel: '#8a96a4' }],
    ['梨花槍', 'W_Spear003', { len: 9, shaft: 30, w: 2, edge: '#ffffff', body: '#b8c0d0', guard: '#ffffff', gw: 2, hilt: 12, grip: '#8a6a4a', pommel: '#c8c8d0' }],
    ['虎頭槍', 'W_Spear005', { len: 10, shaft: 30, w: 2, edge: '#fff0d0', body: '#c8a060', guard: '#e08020', gw: 3, hilt: 12, grip: '#6a4a2a', pommel: '#e0a040' }],
    ['丈八蛇矛', 'W_Spear007', { len: 12, shaft: 30, w: 2, wave: 0.8, edge: '#f0fff0', body: '#8aa88a', guard: '#2a6a3a', gw: 2, hilt: 12, grip: '#3a2a1a', pommel: '#5a8a5a' }],
    ['方天戟', 'W_Spear010', { len: 11, shaft: 32, w: 3, edge: '#ffffff', body: '#c0c8d8', guard: '#e8c040', gw: 4, hilt: 12, grip: '#7a1a1a', pommel: '#e8c040' }],
    ['霸王槍', 'W_Spear013', { len: 12, shaft: 32, w: 3, edge: '#fff4e0', body: '#d8a050', guard: '#ff4020', gw: 3, hilt: 12, grip: '#3a0a0a', pommel: '#ffd060', glow: '#ff8040' }]],
};
for (const [cls, list] of Object.entries(WEAPONS)) list.forEach(([name, icon, blade], i) => base(cls + i, { name, kind: 'weapon', cls, lv: WT[i], atk: WATK[i], socks: WSOCK[i], icon, blade, tier: i }));
// armour and accessories: six tiers each
const AT = [1, 5, 10, 15, 21, 27];
const ARMOUR = {
  body: [['布衣', 'A_Clothing01', 4], ['皮甲', 'A_Clothing02', 8], ['鎖子甲', 'A_Armour01', 13], ['魚鱗甲', 'A_Armour02', 19], ['烏金甲', 'A_Armor04', 26], ['天蠶寶衣', 'A_Armor05', 34]],
  head: [['布巾', 'C_Hat01', 2], ['皮帽', 'C_Hat02', 4], ['鐵盔', 'C_Elm01', 7], ['紫金冠', 'C_Elm03', 10], ['束髮金冠', 'C_Elm04', 14], ['天機冠', 'C_Elm03', 18]],
  belt: [['布帶', 'E_Wood01', 1], ['皮帶', 'E_Wood02', 3], ['銅扣帶', 'E_Metal01', 5], ['玉帶', 'E_Metal03', 7], ['金絲帶', 'E_Gold01', 10], ['蛟筋帶', 'E_Metal05', 13]],
  boots: [['草鞋', 'A_Shoes01', 1], ['布靴', 'A_Shoes02', 3], ['皮靴', 'A_Shoes03', 5], ['踏雲靴', 'A_Shoes04', 7], ['追風靴', 'A_Shoes05', 10], ['凌波靴', 'A_Shoes07', 13]],
  gloves: [['布纏手', 'W_Fist01', 1], ['皮護手', 'W_Fist02', 3], ['鐵護腕', 'W_Fist03', 5], ['銀絲手套', 'W_Fist04', 7], ['金剛護手', 'W_Fist05', 10], ['天蠶手套', 'W_Fist05', 13]],
  offhand: [['飛石', 'I_Rock01', 2], ['柳葉鏢', 'W_Throw01', 4], ['袖箭', 'W_Throw02', 6], ['鐵蓮子', 'W_Throw03', 9], ['梅花針', 'W_Throw04', 12], ['暴雨梨花針', 'W_Throw05', 16]],
};
const ASOCK = { body: [1, 2, 2, 3, 3, 4], head: [1, 1, 2, 2, 3, 3], belt: [0, 1, 1, 1, 2, 2], boots: [0, 1, 1, 1, 2, 2], gloves: [0, 1, 1, 1, 2, 2], offhand: [0, 1, 1, 2, 2, 2] };
for (const [kind, list] of Object.entries(ARMOUR)) list.forEach(([name, icon, v], i) => base(kind + i, { name, kind, lv: AT[i], [kind === 'offhand' ? 'atk' : 'def']: v, socks: ASOCK[kind][i], icon, tier: i }));
// jewellery: no base stat, only what is in it; rings or jade pendants, amulets
[['銅戒', 'Ac_Ring01', 1], ['玉佩', 'I_Jade', 6], ['銀戒', 'Ac_Ring02', 12], ['翡翠佩', 'I_Jade', 20]].forEach(([name, icon, lv], i) => base('ring' + i, { name, kind: 'ring', lv, socks: i >= 2 ? 1 : 0, icon, tier: i * 1.5 }));
[['護身符', 'Ac_Medal01', 1], ['長命鎖', 'Ac_Necklace02', 6], ['念珠', 'Ac_Necklace04', 12], ['瓔珞', 'Ac_Necklace06', 20]].forEach(([name, icon, lv], i) => base('amulet' + i, { name, kind: 'amulet', lv, socks: i >= 2 ? 1 : 0, icon, tier: i * 1.5 }));
export const BASES = B;
export const basesOf = (kind, cls) => Object.values(B).filter((b) => b.kind === kind && (!cls || b.cls === cls));

// ---- stats: what every number means, how it is written
export const STAT = {
  atk: ['攻擊', '+'], atkP: ['攻擊', '%'], def: ['防禦', '+'], defP: ['防禦', '%'], hp: ['氣血', '+'], hpP: ['氣血', '%'], qi: ['內力', '+'], spd: ['身法', '+'],
  crit: ['會心率', '%'], cdmg: ['會心傷害', '%'], acc: ['命中', '+'], eva: ['閃避', '%'],
  ice: ['寒勁傷害', '+'], fire: ['炎勁傷害', '+'], psn: ['毒勁傷害', '+'], thu: ['雷勁傷害', '+'],
  rIce: ['抗寒', '%'], rFire: ['抗炎', '%'], rPsn: ['抗毒', '%'], rThu: ['抗雷', '%'], rAll: ['四抗', '%'],
  ls: ['吸取氣血', '%'], qs: ['吸取內力', '%'], regen: ['每回合回復氣血', '+'], qregen: ['每回合回復內力', '+'],
  mf: ['尋寶機率', '%'], gf: ['銀兩掉落', '%'], xp: ['經驗獲得', '%'], skill: ['全武學', '重'], cost: ['內力消耗', '-%'],
  counter: ['反擊機率', '%'], thorns: ['反震傷害', '+'], sres: ['異狀抗性', '%'], heal: ['療效', '%'],
  stun: ['擊中點穴', '%'], bleed: ['擊中流血', '%'], brk: ['擊中破防', '%'], inner: ['擊中內傷', '%'], freeze: ['擊中冰封', '%'], burn: ['擊中灼燒', '%'], poison: ['擊中中毒', '%'],
  allStat: ['全屬性', '+'], dmgBoss: ['對首領傷害', '%'], firstAct: ['開戰身法', '+'],
};
export function statLine(k, v) {
  const S = STAT[k]; if (!S) return k + ' ' + v;
  if (S[1] === '%') return S[0] + ' +' + v + '%';
  if (S[1] === '-%') return S[0] + ' -' + v + '%';
  if (S[1] === '重') return S[0] + ' +' + v + ' 重';
  return S[0] + ' +' + v;
}

// ---- affixes: [name, stat, [lv, min, max], allowed groups]. Three tiers per family; prefixes 「…的」, suffixes 「…之」.
const fam = (names, stat, tiers, groups) => names.map((n, i) => ({ name: n, stat, lv: tiers[i][0], min: tiers[i][1], max: tiers[i][2], groups, tier: i }));
export const PREFIXES = [
  ...fam(['鋒利的', '銳金的', '開山的'], 'atk', [[1, 2, 4], [9, 5, 9], [19, 10, 16]], 'wojg'),
  ...fam(['剛猛的', '霸道的', '無雙的'], 'atkP', [[3, 8, 15], [12, 16, 28], [22, 30, 45]], 'w'),
  ...fam(['結實的', '鐵壁的', '金鐘的'], 'def', [[1, 2, 5], [9, 6, 11], [19, 12, 20]], 'ao'),
  ...fam(['堅韌的', '磐石的', '金剛的'], 'defP', [[3, 10, 18], [12, 20, 32], [22, 34, 50]], 'a'),
  ...fam(['霜降的', '寒江的', '冰魄的'], 'ice', [[2, 2, 5], [10, 6, 12], [20, 13, 22]], 'wjg'),
  ...fam(['熾熱的', '烈焰的', '焚天的'], 'fire', [[2, 2, 5], [10, 6, 12], [20, 13, 22]], 'wjg'),
  ...fam(['腥毒的', '蝕骨的', '五毒的'], 'psn', [[2, 3, 6], [10, 7, 14], [20, 15, 25]], 'wjo'),
  ...fam(['雷鳴的', '霹靂的', '天雷的'], 'thu', [[2, 1, 7], [10, 3, 15], [20, 5, 28]], 'wjg'),
  ...fam(['強健的', '長生的', '不老的'], 'hp', [[1, 8, 16], [9, 18, 34], [19, 36, 60]], 'aj'),
  ...fam(['凝神的', '聚氣的', '歸元的'], 'qi', [[1, 4, 8], [9, 9, 16], [19, 17, 28]], 'wja'),
  ...fam(['精準的', '百步的', '穿楊的'], 'acc', [[1, 4, 8], [8, 9, 16], [17, 17, 28]], 'wgjo'),
  ...fam(['辟邪的', '萬法的', '不侵的'], 'rAll', [[4, 4, 7], [13, 8, 13], [23, 14, 22]], 'ja'),
  ...fam(['好運的', '福星的', '天賜的'], 'mf', [[2, 8, 15], [11, 16, 28], [21, 30, 45]], 'ja'),
  ...fam(['嗜血的', '飲血的', '噬魂的'], 'ls', [[4, 2, 4], [13, 5, 7], [23, 8, 11]], 'wj'),
  ...fam(['悟道的', '通玄的', '宗師的'], 'skill', [[8, 1, 1], [18, 1, 1], [26, 2, 2]], 'wj'),
];
export const SUFFIXES = [
  ...fam(['會心之', '破綻之', '斷魂之'], 'crit', [[1, 2, 4], [10, 5, 8], [20, 9, 13]], 'wgjo'),
  ...fam(['重創之', '碎骨之', '絕命之'], 'cdmg', [[4, 10, 20], [13, 22, 36], [23, 38, 55]], 'wj'),
  ...fam(['迅捷之', '追風之', '逐電之'], 'spd', [[2, 1, 2], [11, 2, 3], [21, 3, 5]], 'ajw'),
  ...fam(['輕靈之', '飄渺之', '凌波之'], 'eva', [[3, 2, 4], [12, 5, 7], [22, 8, 11]], 'a'),
  ...fam(['回春之', '生生之', '不死之'], 'regen', [[2, 2, 4], [11, 5, 9], [21, 10, 16]], 'aj'),
  ...fam(['吐納之', '周天之', '太極之'], 'qregen', [[2, 1, 2], [11, 2, 4], [21, 4, 6]], 'ajw'),
  ...fam(['禦寒之', '傲雪之', '冰心之'], 'rIce', [[1, 8, 15], [10, 16, 28], [20, 30, 45]], 'aj'),
  ...fam(['避火之', '鎮炎之', '火浣之'], 'rFire', [[1, 8, 15], [10, 16, 28], [20, 30, 45]], 'aj'),
  ...fam(['解毒之', '辟毒之', '清心之'], 'rPsn', [[1, 8, 15], [10, 16, 28], [20, 30, 45]], 'aj'),
  ...fam(['點穴之', '封脈之', '定身之'], 'stun', [[5, 3, 5], [14, 6, 9], [24, 10, 14]], 'wo'),
  ...fam(['見血之', '裂膚之', '血雨之'], 'bleed', [[2, 6, 10], [11, 11, 17], [21, 18, 26]], 'wog'),
  ...fam(['破甲之', '碎盾之', '摧城之'], 'brk', [[3, 6, 10], [12, 11, 17], [22, 18, 26]], 'wo'),
  ...fam(['招財之', '進寶之', '富甲之'], 'gf', [[1, 10, 20], [10, 22, 40], [20, 42, 70]], 'ja'),
  ...fam(['刺蝟之', '反震之', '罡氣之'], 'thorns', [[2, 2, 5], [11, 6, 12], [21, 13, 22]], 'a'),
  ...fam(['還擊之', '借力之', '以彼之'], 'counter', [[4, 4, 7], [13, 8, 12], [23, 13, 18]], 'aw'),
  ...fam(['內傷之', '震脈之', '摧心之'], 'inner', [[4, 5, 9], [13, 10, 15], [23, 16, 24]], 'wg'),
  ...fam(['定神之', '不動之', '無垢之'], 'sres', [[3, 8, 15], [12, 16, 28], [22, 30, 45]], 'aj'),
  ...fam(['求知之', '悟性之', '頓悟之'], 'xp', [[1, 4, 7], [10, 8, 12], [20, 13, 20]], 'j'),
];
PREFIXES.forEach((a, i) => { a.id = 'p' + i; a.pre = true; });
SUFFIXES.forEach((a, i) => { a.id = 's' + i; a.pre = false; });
export const AFFIX = Object.fromEntries([...PREFIXES, ...SUFFIXES].map((a) => [a.id, a]));
const okGroup = (a, kind) => a.groups.includes(kind === 'gloves' ? (a.groups.includes('g') ? 'g' : 'a') : GROUP[kind]);

// ---- 玉石: seven stones in four grades; what each gives depends on where it is set (D2's gems)
export const GEM_GRADES = ['碎', '完整', '無瑕', '完美'];
export const GEMS = {
  ruby: { name: '赤玉', icon: 'I_Ruby', col: '#ff4a3a', w: ['fire', [3, 6, 10, 16]], a: ['hp', [10, 18, 28, 40]], j: ['rFire', [8, 12, 18, 25]] },
  sapph: { name: '藍玉', icon: 'I_Sapphire', col: '#4a8aff', w: ['ice', [3, 6, 10, 16]], a: ['qi', [5, 8, 12, 18]], j: ['rIce', [8, 12, 18, 25]] },
  jade: { name: '翡翠', icon: 'I_Jade', col: '#3ad87a', w: ['psn', [4, 8, 13, 20]], a: ['eva', [1, 2, 3, 5]], j: ['rPsn', [8, 12, 18, 25]] },
  amethyst: { name: '紫晶', icon: 'I_Amethist', col: '#c070ff', w: ['thu', [3, 7, 11, 18]], a: ['def', [3, 6, 10, 15]], j: ['rThu', [8, 12, 18, 25]] },
  topaz: { name: '黃玉', icon: 'I_Agate', col: '#ffd040', w: ['crit', [1, 2, 3, 5]], a: ['mf', [6, 10, 15, 22]], j: ['gf', [10, 18, 28, 40]] },
  white: { name: '白玉', icon: 'I_Diamond', col: '#f0f4ff', w: ['acc', [5, 9, 14, 20]], a: ['rAll', [3, 5, 8, 12]], j: ['sres', [6, 10, 15, 22]] },
  obsid: { name: '墨玉', icon: 'I_Opal', col: '#7a6a9a', w: ['ls', [1, 2, 3, 5]], a: ['regen', [2, 4, 6, 9]], j: ['qs', [1, 2, 3, 4]] },
};
export const gemName = (g) => GEM_GRADES[g.grade] + GEMS[g.gem].name;
export function gemStat(g, kind) { const G = GEMS[g.gem], grp = kind === 'offhand' ? 'w' : GROUP[kind] === 'w' ? 'w' : GROUP[kind] === 'j' ? 'j' : 'a'; const [st, vals] = G[grp]; return [st, vals[g.grade]]; }

// ---- qualities
export const QUALITY = {
  n: { name: '普通', col: '#e8e0d0' }, m: { name: '精良', col: '#7a9aff' }, r: { name: '稀有', col: '#ffe24a' },
  s: { name: '套裝', col: '#3ad83a' }, u: { name: '傳說', col: '#d8b060' }, gem: { name: '玉石', col: '#c8f0ff' },
};
const RARE_A = ['血月', '孤鴻', '驚雷', '寒星', '殘陽', '玄冥', '青冥', '赤霄', '龍吟', '虎嘯', '鬼哭', '天罡', '地煞', '斷腸', '落霞', '流雲', '碧落', '黃泉', '霜天', '烈日', '蒼狼', '夜雨', '飛雪', '狂沙'];
const RARE_B = ['悲歌', '長嘯', '孤影', '殘夢', '驚鴻', '斷水', '裂石', '封喉', '鎮魂', '歸墟', '無痕', '絕塵', '問天', '照影', '秋霜', '煙雨', '摧心', '破軍', '凌霄', '伏魔'];

// ---- a seeded random (so tests and screenshots can reproduce a drop)
let seed = Date.now() % 2147483647;
export function seedLoot(s) { seed = (s % 2147483646) + 1; }
export function rand() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
const ri = (a, b) => a + Math.floor(rand() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
let uidN = 1;
export function setUid(n) { uidN = Math.max(uidN, n); }
export const curUid = () => uidN;
const newUid = () => 'i' + (uidN++) + '_' + Math.floor(rand() * 1e6).toString(36);

// ---- making items
function rollAffix(list, kind, ilvl, taken) {
  const pool = list.filter((a) => a.lv <= ilvl && okGroup(a, kind) && !taken.has(a.stat));
  if (!pool.length) return null;
  // the higher tiers are rarer
  const w = pool.map((a) => 1 + (a.tier === 0 ? 3 : a.tier === 1 ? 2 : 1));
  let r = rand() * w.reduce((s, x) => s + x, 0), a = pool[0];
  for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) { a = pool[i]; break; } }
  taken.add(a.stat);
  return { id: a.id, v: ri(a.min, a.max) };
}
function pickBase(kind, ilvl, cls) {
  const list = basesOf(kind, cls).filter((b) => b.lv <= ilvl);
  if (!list.length) return basesOf(kind, cls)[0];
  // favour the newest bases the level allows
  list.sort((a, b) => b.lv - a.lv);
  return rand() < 0.55 ? list[0] : rand() < 0.6 && list[1] ? list[1] : pick(list);
}
export function makeItem(baseId, q, ilvl, o = {}) {
  const b = B[baseId];
  const it = { uid: newUid(), b: baseId, q, ilvl, up: 0, affs: [], gems: [], socks: 0 };
  if (q === 'm') {
    const taken = new Set(), np = rand() < 0.5 ? 1 : 0, ns = np && rand() < 0.5 ? 1 : 1 - np || (rand() < 0.4 ? 1 : 0);
    if (np) { const a = rollAffix(PREFIXES, b.kind, ilvl, taken); if (a) it.affs.push(a); }
    if (ns || !it.affs.length) { const a = rollAffix(SUFFIXES, b.kind, ilvl, taken); if (a) it.affs.push(a); }
    if (!it.affs.length) { const a = rollAffix(PREFIXES, b.kind, ilvl, taken); if (a) it.affs.push(a); }
  } else if (q === 'r') {
    const taken = new Set(), n = ri(3, ilvl >= 18 ? 6 : 5);
    let p = 0, s = 0;
    for (let i = 0; i < n * 3 && p + s < n; i++) {
      const pre = (p < 3 && rand() < 0.5) || s >= 3;
      const a = rollAffix(pre ? PREFIXES : SUFFIXES, b.kind, ilvl, taken);
      if (a) { it.affs.push(a); if (pre) p++; else s++; }
    }
    it.rname = pick(RARE_A) + pick(RARE_B);
  } else if (q === 'u' || q === 's') {
    it.u = o.u;
  }
  // sockets: normal items roll the most (as D2), magic fewer, rares one at most; uniques and sets keep their own
  const mx = b.socks || 0;
  if (q === 'n' && mx) it.socks = rand() < 0.35 ? ri(1, mx) : 0;
  if (q === 'm' && mx) it.socks = rand() < 0.2 ? ri(1, Math.min(2, mx)) : 0;
  if (q === 'r' && mx) it.socks = rand() < 0.12 ? 1 : 0;
  if ((q === 'u' || q === 's') && o.u) { const U = UNI[o.u]; it.socks = U.socks || 0; it.b = U.b; }
  it.req = reqOf(it);
  return it;
}
export function makeGem(gem, grade) { return { uid: newUid(), gem, grade, q: 'gem' }; }
export const reqOf = (it) => {
  if (it.q === 'gem') return 1;
  const b = B[it.b]; let r = b.lv;
  if (it.u) r = Math.max(r, UNI[it.u].lv);
  for (const a of it.affs) r = Math.max(r, Math.max(1, AFFIX[a.id].lv - 2));
  return r;
};
// uniques and set pieces by id
export const UNI = {};
for (const U of UNIQUES) UNI[U.id] = { ...U, q: 'u' };
for (const S of SETS) for (const P of S.pieces) UNI[P.id] = { ...P, q: 's', set: S.id };
export const SET = Object.fromEntries(SETS.map((S) => [S.id, S]));

// ---- the quality roll (D2 style: unique, then set, then rare, then magic, each against a chance that magic find raises
// with diminishing returns). src: { lvl, elite, boss, mf, chest, gamble }
export function rollQuality(src) {
  const mf = src.mf || 0, eff = (k) => (mf * k) / (mf + k);
  const mul = src.boss ? 6 : src.elite ? 2.6 : src.chest ? 2 : 1;
  const U = 0.012 * mul * (1 + eff(250) / 100), Ss = 0.02 * mul * (1 + eff(500) / 100), Rr = 0.08 * mul * (1 + eff(600) / 100), M = Math.min(0.85, 0.32 * Math.sqrt(mul) * (1 + mf / 100));
  const r = rand();
  if (r < U) return 'u';
  if (r < U + Ss) return 's';
  if (r < U + Ss + Rr) return 'r';
  if (r < U + Ss + Rr + M) return 'm';
  return 'n';
}
// a whole drop: what kind of thing, which base, which quality. classes: the weapon classes the party can use (weapons
// mostly drop for them)
export function rollDrop(src, classes = ['blade']) {
  if (rand() < (src.gemChance ?? 0.12)) return makeGem(pick(Object.keys(GEMS)), Math.min(3, Math.max(0, Math.floor(rand() * 2 + (src.lvl - 1) / 9))));
  const kinds = ['weapon', 'weapon', 'weapon', 'body', 'head', 'belt', 'boots', 'gloves', 'offhand', 'ring', 'ring', 'amulet'];
  const kind = src.kind || pick(kinds);
  const cls = kind === 'weapon' ? pick(rand() < 0.85 ? classes : Object.keys(WCLASS)) : null;
  let q = src.q || rollQuality(src);
  const ilvl = Math.max(1, src.lvl + (src.boss ? 2 : src.elite ? 1 : 0));
  if (q === 'u' || q === 's') {
    const pool = Object.values(UNI).filter((U) => U.q === q && U.lv <= ilvl + 2 && B[U.b].kind === kind && (kind !== 'weapon' || B[U.b].cls === cls));
    const any = Object.values(UNI).filter((U) => U.q === q && U.lv <= ilvl + 2 && (U.q === 's' || B[U.b].kind !== 'weapon' || classes.includes(B[U.b].cls)));
    const list = pool.length ? pool : any;
    if (list.length) { const U = pick(list); return makeItem(U.b, q, ilvl, { u: U.id }); }
    q = 'r';
  }
  if (kind === 'ring' || kind === 'amulet') { if (q === 'n') q = 'm'; }
  const b = pickBase(kind, ilvl, cls);
  return makeItem(b.id, q, ilvl);
}

// ---- what an item gives: base stat (with the smith's upgrades), affixes, unique stats, gems. Set bonuses are added by
// the party code, which knows how many pieces one fighter wears.
export function itemStats(it) {
  const out = {};
  if (it.q === 'gem') return out;
  const b = B[it.b], add = (k, v) => { out[k] = (out[k] || 0) + v; };
  const upK = 1 + 0.1 * (it.up || 0);
  if (b.atk) add('atk', Math.round(b.atk * upK));
  if (b.def) add('def', Math.round(b.def * upK));
  for (const a of it.affs) add(AFFIX[a.id].stat, a.v);
  if (it.u) for (const [k, v] of Object.entries(UNI[it.u].s || {})) add(k, v);
  for (const g of it.gems) { const [k, v] = gemStat(g, b.kind); add(k, v); }
  return out;
}
export function itemName(it) {
  if (it.q === 'gem') return gemName(it);
  const b = B[it.b];
  const up = it.up ? ' +' + it.up : '';
  if (it.u) return UNI[it.u].name + up;
  if (it.q === 'r') return it.rname + up;
  if (it.q === 'm') {
    const p = it.affs.find((a) => AFFIX[a.id].pre), s = it.affs.find((a) => !AFFIX[a.id].pre);
    return (p ? AFFIX[p.id].name : '') + (s ? AFFIX[s.id].name : '') + b.name + up;
  }
  return (it.socks ? '鑲孔' : '') + b.name + up;
}
export const itemCol = (it) => QUALITY[it.q].col;
export function itemIcon(it) { if (it.q === 'gem') return GEMS[it.gem].icon; if (it.u && UNI[it.u].icon) return UNI[it.u].icon; return B[it.b].icon; }
export function itemKind(it) { return it.q === 'gem' ? 'gem' : B[it.b].kind; }
export function itemBlade(it) { if (!it || it.q === 'gem') return null; const b = B[it.b]; if (!b.blade) return null; const bl = { ...b.blade }; const glow = it.u ? (UNI[it.u].glow || '#ffc060') : it.q === 'r' ? '#ffe060' : it.q === 's' ? '#60ff60' : it.q === 'm' && it.up >= 5 ? '#7a9aff' : bl.glow; if (glow) bl.glow = glow; if (it.u && UNI[it.u].tint) Object.assign(bl, UNI[it.u].tint); return bl; }
// what it sells for, what it costs in a shop
export function itemValue(it) {
  if (it.q === 'gem') return [8, 30, 90, 240][it.grade];
  const b = B[it.b], qm = { n: 1, m: 2.2, r: 4.5, s: 7, u: 9 }[it.q];
  return Math.round((6 + b.lv * 4 + (b.atk || 0) * 1.5 + (b.def || 0) * 2) * qm * (1 + 0.25 * (it.up || 0)) + it.affs.length * 6 + it.socks * 10);
}

// ---- the smith: 精煉 (upgrade, +1 to +10), 開孔 (add a socket), 重鑄 (reroll the affixes of a magic or rare), 鑲嵌 / 取玉
export const upgradeCost = (it) => Math.round((40 + B[it.b].lv * 10) * Math.pow(1.45, it.up || 0));
export const socketCost = (it) => 120 + B[it.b].lv * 16 + it.socks * 140;
export const reforgeCost = (it) => (it.q === 'r' ? 260 : 120) + B[it.b].lv * 14;
export const unsocketCost = (it) => 60 + it.gems.length * 40;
export function canUpgrade(it) { return it.q !== 'gem' && (it.up || 0) < 10; }
export function canSocket(it) { return it.q !== 'gem' && it.socks < Math.max(1, B[it.b].socks || 0) && !(it.q === 'u' && it.socks >= (UNI[it.u].socks || 0) + 1); }
export function canReforge(it) { return it.q === 'm' || it.q === 'r'; }
export function reforge(it) {
  const fresh = makeItem(it.b, it.q, it.ilvl);
  it.affs = fresh.affs; if (fresh.rname) it.rname = fresh.rname; it.req = reqOf(it);
}
// 合玉: three stones of one kind and grade make one of the next grade (the Horadric cube's gem upgrade)
export function canCombine(bag, gem, grade) { return grade < 3 && bag.filter((g) => g.q === 'gem' && g.gem === gem && g.grade === grade).length >= 3; }

// ---- 賭石: pay for an uncut stone of a kind; it opens into an item with gambling odds (D2 gambling)
export const gambleCost = (kind, lvl) => Math.round((kind === 'ring' || kind === 'amulet' ? 160 : kind === 'weapon' ? 120 : 90) * (1 + lvl * 0.18));
export function gamble(kind, lvl, classes) {
  const r = rand();
  const q = r < 0.03 ? 'u' : r < 0.07 ? 's' : r < 0.25 ? 'r' : 'm';
  return rollDrop({ lvl: lvl + ri(0, 3), q, kind, gemChance: 0 }, classes);
}
// shop stock: a few normal and magic pieces of the town's level
export function shopStock(lvl, classes, n = 8) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(rollDrop({ lvl, q: rand() < 0.4 ? 'm' : 'n', gemChance: 0, kind: i < 3 ? 'weapon' : undefined }, classes));
  return out;
}
export const COUNTS = () => ({ prefixes: PREFIXES.length, suffixes: SUFFIXES.length, uniques: UNIQUES.length, sets: SETS.length, setPieces: SETS.reduce((s, S) => s + S.pieces.length, 0), bases: Object.keys(B).length, gems: Object.keys(GEMS).length * GEM_GRADES.length });
