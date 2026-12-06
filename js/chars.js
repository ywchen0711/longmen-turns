// Everyone drawn on the gothic hero sheet who is not in the party: the 龍門 villains as bosses (looks in cast.js), the rank
// and file of 黑風寨, 執法堂 and 幽冥教 (the same sheet in other colours with other hats and weapons), and the townsfolk.
// Also the battle numbers of every foe and every boss's moves, phases and telegraphed ultimates.
import { VILLAINS, HEROES } from './cast.js';

const hair = (a, b, c) => [a, b, c];
const DAO = { len: 26, w: 2, curve: 3, edge: '#e8eef6', body: '#8a96a8', guard: '#6a5a3a', gw: 2, hilt: 5, grip: '#3a2414' };
const SPEAR = { len: 9, shaft: 30, w: 2, curve: 0, edge: '#c8ccd4', body: '#9aa4b0', guard: '#a02a2a', gw: 2, hilt: 12, grip: '#5a3a24', pommel: '#8a96a4' };
const STAFF = { len: 0, shaft: 34, w: 2, curve: 0, edge: '#c89a5a', body: '#8a6234', guard: '#c89a5a', gw: 1, hilt: 12, grip: '#8a6234', pommel: '#c8a040' };
const CLUB = { len: 15, w: 4, curve: 0, square: true, edge: '#8a6a44', body: '#6a4428', back: '#4a2e1a', guard: '#4a2e1a', gw: 1, hilt: 5, grip: '#3a2414', rings: '#d8d0c0' };
const SHORT = { len: 16, w: 2, curve: 3, edge: '#e0e4f0', body: '#3a3e4c', guard: '#1a1a22', gw: 1.5, hilt: 3, grip: '#14141a' };
const REDDAO = { len: 30, w: 2, curve: 6, edge: '#ffb0a0', body: '#a01818', guard: '#3a0808', gw: 2, hilt: 5, grip: '#1a0808', glow: '#ff2a2a' };
const PUPPET = { len: 20, w: 3, curve: 0, square: true, edge: '#d8b880', body: '#a07840', guard: '#6a4a24', gw: 1.5, hilt: 4, grip: '#4a2a14' };
const SKIN = ['#f0b88a', '#c88454', '#8a5430'], SKIN2 = ['#e0a878', '#b07448', '#7a4628'], PALE = ['#e8e4f0', '#b8b0c8', '#7a7090'];
export const BLADES = { DAO, SPEAR, STAFF, CLUB, SHORT, REDDAO };

// ---- the rank and file (looks). Sources: 黑風寨嘍囉 / 鏢手 (LongmenWulin enemies.js), 狼牙棒手 (SectsOfLongmen u_hf_club),
// 執法堂弟子 (WulinWorld js/cast/longmen.js: black, red sash, dark cap with a red band, spear), 易容刺客 (WulinWorld: 刀疤's
// look), 幽冥刺客 (SectsOfLongmen), 血刀客 (血刀門: dark red, a blood-red curved blade). The others are this game's.
export const GRUNTS = {
  louluo: { name: '黑風寨嘍囉', pal: { hair: hair('#3a3028', '#241e18', '#16120e'), skin: SKIN2, cloak: ['#7a5a3e', '#5a4030', '#3a2a1e'], metal: ['#8a6a4a', '#5a4030', '#3a2a1e', '#2a1e14'], leather: ['#a02a1a', '#a02a1a'], cloth: ['#1a1410', '#3a2e24', '#5a4a3a'], eye: '#ffd040' },
    acc: [['cap', { c: hair('#3a3028', '#241e18', '#16120e') }], ['kerchief', { c: ['#3a2a1e', '#1a120c'] }], ['stubble', { c: '#1a1410' }]], blade: DAO, pose: 'shoulder' },
  biaoshou: { name: '黑風寨鏢手', pal: { hair: hair('#2a2420', '#1a1614', '#0e0c0a'), skin: SKIN, cloak: ['#5a4632', '#3e3022', '#2a2016'], metal: ['#8a7a5a', '#5a4e3a', '#3a3226', '#2a241a'], leather: ['#2a1c10', '#2a1c10'], cloth: ['#14100c', '#2e261c', '#4e4232'], eye: '#ffe080' },
    acc: [['cap', { c: hair('#2a2420', '#1a1614', '#0e0c0a') }], ['headband', { c: ['#5a4632', '#2a2016'], len: 5 }], ['mask', { c: ['#3a2e22', '#5a4a38'] }]], blade: SHORT, pose: 'reverse' },
  langya: { name: '狼牙棒手', pal: { hair: SKIN2, skin: SKIN2, cloak: ['#6a4a2a', '#4a3018', '#341f10'], metal: ['#9a8a7a', '#6a5a4a', '#4a3e32', '#342c24'], leather: ['#2a1c10', '#2a1c10'], cloth: ['#1a1410', '#3e3024', '#5e4a38'], eye: '#ffd040' },
    acc: [['bald', { c: ['#f0b88a', '#b07448', '#7a4628'] }], ['beard', { c: ['#2a2018', '#14100c'] }]], blade: CLUB, pose: 'shoulder' },
  zhifa: { name: '執法堂弟子', pal: { hair: hair('#2a2420', '#1a1614', '#0e0c0a'), skin: SKIN, cloak: ['#3a3c44', '#22242a', '#1a1a20'], metal: ['#5a5a66', '#3a3a44', '#2a2a32', '#1a1a20'], leather: ['#a02a2a', '#a02a2a'], cloth: ['#101014', '#22242a', '#3a3a44'], eye: '#ffe0a0' },
    acc: [['cap', { c: hair('#2a2420', '#1a1614', '#0e0c0a') }], ['butou', { c: ['#1a1a20', '#a02a2a'] }], ['collar', { c: ['#a02a2a', '#a02a2a'] }]], blade: SPEAR, pose: 'pole' },
  cike: { name: '易容刺客', pal: { hair: hair('#4a4040', '#2a2220', '#1a1414'), skin: SKIN, cloak: ['#7a7e86', '#5a5e66', '#3a3e46'], metal: ['#6a6e76', '#4a4e56', '#2a2a2e', '#1a1a1e'], leather: ['#2a2c32', '#2a2c32'], cloth: ['#14161c', '#2a2c32', '#4a4e56'], eye: '#ff4030' },
    acc: [['topknot', { c: ['#4a4040', '#2a2220'] }], ['mask', { c: ['#2a2c32', '#4a4e56'], tails: true }]], blade: SHORT, pose: 'reverse' },
  youming: { name: '幽冥刺客', pal: { hair: hair('#2a2230', '#141018', '#0a080e'), skin: PALE, cloak: ['#6b3d8f', '#4a2a6a', '#341e4c'], metal: ['#5a4a6a', '#3a2e4a', '#2a2036', '#1e1828'], leather: ['#14101a', '#14101a'], cloth: ['#0a080e', '#1e1828', '#3a2e4a'], eye: '#c080ff' },
    acc: [['hood', { c: ['#7a4aa0', '#4a2a6a', '#24143a'] }], ['mask', { c: ['#1a1424', '#3a2e4a'], tails: false }], ['glow', { c: '#c060ff' }]], blade: SHORT, pose: 'reverse' },
  xuedao: { name: '血刀客', pal: { hair: hair('#e8e4e0', '#b8b0a8', '#7a7470'), skin: SKIN2, cloak: ['#b02a2a', '#8e1b1b', '#5a1010'], metal: ['#a83030', '#7a1a1a', '#4a0e0e', '#3a0a0a'], leather: ['#1a0808', '#1a0808'], cloth: ['#140606', '#3a0e0e', '#6a1818'], eye: '#ff6040' },
    acc: [['cap', { c: hair('#e8e4e0', '#b8b0a8', '#7a7470') }], ['ponytail', { c: hair('#e8e4e0', '#b8b0a8', '#7a7470'), len: 9 }], ['stubble', { c: '#3a2a20' }]], blade: REDDAO, pose: 'low' },
  wanghun: { name: '古戰場亡魂', ghost: true, pal: { hair: hair('#8a9a8a', '#5a6a5a', '#3a4a3a'), skin: ['#c8d8c8', '#98a898', '#687868'], cloak: ['#5a6a5a', '#3a4a3a', '#2a342a'], metal: ['#8a9a8a', '#5a6a5a', '#3a4a3a', '#2a342a'], leather: ['#2a342a', '#2a342a'], cloth: ['#1a221a', '#3a4a3a', '#5a6a5a'], eye: '#9affc0' },
    acc: [['zhouhelm', { c: ['#a8b8a8', '#6a7a6a', '#3a4a3a', '#5a8a6a'] }], ['glow', { c: '#7affb0' }]], blade: { ...DAO, edge: '#c8e8d0', body: '#6a8a7a' }, pose: 'shoulder' },
  jiaseng: { name: '假和尚', pal: { hair: SKIN, skin: SKIN, cloak: ['#9a7a4a', '#7a5a2a', '#5a401a'], metal: ['#c8a868', '#9a7a3a', '#6a5020', '#4a3814'], leather: ['#3a2814', '#3a2814'], cloth: ['#2a1c0e', '#5a401a', '#9a7a4a'], eye: '#ff6040' },
    acc: [['bald', { c: ['#f8c89a', '#c88454', '#8a5430'] }], ['stubble', { c: '#2a2018' }], ['beads', { c: ['#3a1a10', '#5a2a14', '#a08040'] }]], blade: STAFF, pose: 'pole' },
  puppet: { name: '天機傀儡', pal: { hair: hair('#c8a060', '#9a7038', '#6a4a20'), skin: ['#e0c088', '#b8945a', '#8a6a38'], cloak: ['#3a8a6a', '#2a6a4e', '#1a4a36'], metal: ['#d8b860', '#a88838', '#785a20', '#584010'], leather: ['#4a3010', '#4a3010'], cloth: ['#2a1c0a', '#5a4020', '#8a6a3a'], eye: '#5affd0' },
    acc: [['helmet', { c: ['#e8c870', '#a88838', '#584010'] }], ['glow', { c: '#3ab08a' }]], blade: PUPPET, pose: 'guard' },
  hufu: { name: '盟主府護衛', pal: { hair: hair('#2a2420', '#1a1614', '#0e0c0a'), skin: SKIN2, cloak: ['#7a2a52', '#5a1a3a', '#3a1028'], metal: ['#e8c870', '#c8a040', '#8a6420', '#5a4010'], leather: ['#2a1020', '#2a1020'], cloth: ['#1a0810', '#3a1028', '#5a1a3a'], eye: '#ffd060' },
    acc: [['zhouhelm', { c: ['#e8c870', '#a88838', '#584010', '#8a1a3a'] }], ['beard', { c: ['#2a2420', '#141210'] }]], blade: { ...DAO, len: 28, w: 3, body: '#8a6a3a', edge: '#f0e8c8' }, pose: 'shoulder' },
};
// ---- foes in battle. Numbers are for level 1; battle.js scales them by the map's level. res: resistances (-50 = weak);
// skills: what the AI picks from. kind beast uses the wolf / hound sheets.
export const ETYPES = {
  louluo: { hp: 30, atk: 9, def: 3, spd: 9, exp: 9, gold: 7, skills: ['hit', 'hit', 'heavy'] },
  biaoshou: { hp: 24, atk: 8, def: 2, spd: 12, exp: 10, gold: 8, skills: ['dart', 'dart', 'hit'] },
  langya: { hp: 46, atk: 11, def: 4, spd: 7, exp: 13, gold: 9, skills: ['smash', 'hit', 'heavy'] },
  wolf: { kind: 'beast', sprite: 'wolfGrey', name: '山狼', hp: 26, atk: 9, def: 2, spd: 14, exp: 8, gold: 0, skills: ['bite', 'bite', 'howl'] },
  dog: { kind: 'beast', sprite: 'hound', name: '野狗', hp: 20, atk: 7, def: 1, spd: 13, exp: 6, gold: 0, skills: ['bite'] },
  zhifa: { hp: 40, atk: 10, def: 6, spd: 10, exp: 13, gold: 10, skills: ['thrust', 'thrust', 'chain'] },
  cike: { hp: 32, atk: 11, def: 3, spd: 15, exp: 14, gold: 11, skills: ['stab', 'stab', 'smoke'] },
  youming: { hp: 36, atk: 12, def: 4, spd: 14, exp: 16, gold: 12, res: { psn: 50 }, skills: ['pdart', 'stab', 'pfog'] },
  xuedao: { hp: 48, atk: 14, def: 5, spd: 11, exp: 18, gold: 13, skills: ['rend', 'hit', 'rend'] },
  wanghun: { hp: 40, atk: 11, def: 3, spd: 10, exp: 15, gold: 6, res: { phys: 30, psn: 80, fire: -50 }, skills: ['wail', 'hit', 'hit'] },
  jiaseng: { hp: 44, atk: 10, def: 7, spd: 9, exp: 14, gold: 10, skills: ['thrust', 'heal', 'smash'] },
  puppet: { hp: 56, atk: 13, def: 9, spd: 8, exp: 18, gold: 8, res: { psn: 100, thu: -40 }, skills: ['heavy', 'hit', 'guard'] },
  hufu: { hp: 54, atk: 14, def: 8, spd: 10, exp: 18, gold: 14, skills: ['hit', 'heavy', 'thrust'] },
};
// what foes do. tgt one / all / self / allyAll / summon; anim slash / dart / bite / palm / shout / heal / buff
export const ESK = {
  hit: { name: '', tgt: 'one', pow: 1, anim: 'slash' }, heavy: { name: '重擊', tgt: 'one', pow: 1.55, anim: 'slash', rank: 1.25 },
  dart: { name: '飛鏢', tgt: 'one', pow: 0.9, anim: 'dart', st: ['bleed', 30, 3] }, smash: { name: '掄棍', canon: true, tgt: 'one', pow: 1.45, anim: 'slash', st: ['stun', 20, 1] },
  bite: { name: '撕咬', tgt: 'one', pow: 1.05, anim: 'bite', st: ['bleed', 25, 2] },
  howl: { name: '狼嚎', tgt: 'self', anim: 'shout', buff: [['atkUp', 2]] }, thrust: { name: '直刺', tgt: 'one', pow: 1.2, anim: 'slash', st: ['brk', 25, 2] },
  chain: { name: '鐵鎖', tgt: 'one', pow: 0.6, anim: 'dart', st: ['bind', 60, 2] }, stab: { name: '暗刺', tgt: 'one', pow: 1.1, anim: 'slash', st: ['poison', 35, 3] },
  smoke: { name: '煙遁', canon: true, tgt: 'self', anim: 'buff', buff: [['spdUp', 2]] }, pdart: { name: '毒鏢', canon: true, tgt: 'one', pow: 1.0, elem: 'psn', anim: 'dart', st: ['poison', 50, 3] },
  pfog: { name: '毒霧', canon: true, tgt: 'all', pow: 0.55, elem: 'psn', anim: 'shout', st: ['poison', 35, 3] }, rend: { name: '血刀', tgt: 'one', pow: 1.3, anim: 'slash', st: ['bleed', 45, 3] },
  wail: { name: '鬼哭', tgt: 'all', pow: 0.55, anim: 'shout', st: ['inner', 30, 3] }, heal: { name: '療傷', tgt: 'self', heal: 0.25, anim: 'heal' },
  guard: { name: '守勢', tgt: 'self', anim: 'buff', buff: [['defUp', 2]] },
  // bosses' moves (names: canon where marked, else 〔descriptive〕)
  lungun: { name: '掄棍', canon: true, tgt: 'one', pow: 1.5, anim: 'slash', st: ['stun', 18, 1] }, zhongquan: { name: '重拳', canon: true, tgt: 'one', pow: 1.2, anim: 'slash' },
  lulin: { name: '綠林好漢', canon: true, tgt: 'allyAll', anim: 'shout', buff: [['atkUp', 3]] },
  tiesuo: { name: '鐵鎖連環', canon: true, tgt: 'all', pow: 0.7, anim: 'dart', st: ['bind', 55, 2], card: true }, tiechi: { name: '〔鐵尺斷案〕', tgt: 'one', pow: 1.6, anim: 'slash', st: ['brk', 50, 2] },
  jiajian: { name: '〔假寒江劍〕', tgt: 'one', pow: 1.4, elem: 'ice', anim: 'slash', st: ['freeze', 15, 1] }, yirong: { name: '〔易容換影〕', tgt: 'self', anim: 'buff', buff: [['spdUp', 2], ['shield', 2]] },
  hendao: { name: '狠刀', canon: true, tgt: 'one', pow: 1.8, anim: 'slash', st: ['bleed', 45, 3], card: true },
  tuci: { name: '突刺', canon: true, tgt: 'one', pow: 1.5, anim: 'slash' }, hengsao: { name: '橫掃千軍', canon: true, tgt: 'all', pow: 0.95, anim: 'slash', st: ['brk', 35, 2], card: true },
  yanlong: { name: '炎龍勁', canon: true, tgt: 'self', anim: 'buff', buff: [['atkUp', 3]] },
  youmingzhang: { name: '幽冥掌', canon: true, tgt: 'one', pow: 1.5, elem: 'psn', anim: 'palm', st: ['inner', 40, 3] },
  wuduzhang: { name: '五毒掌', canon: true, tgt: 'one', pow: 1.5, elem: 'psn', anim: 'palm', st: ['poison', 60, 3] }, tougu: { name: '透骨釘', canon: true, tgt: 'one', pow: 1.3, anim: 'dart', st: ['brk', 60, 3] },
  guiying: { name: '鬼影步', canon: true, tgt: 'self', anim: 'buff', buff: [['spdUp', 3], ['shield', 2]] },
  xingmu: { name: '〔醒木驚堂〕', tgt: 'all', pow: 0.6, anim: 'shout', st: ['stun', 30, 1], card: true }, sanfen: { name: '〔三分真話〕', tgt: 'one', pow: 1.2, anim: 'dart', st: ['inner', 50, 3] },
  tianjizhang: { name: '天機掌', canon: true, tgt: 'one', pow: 1.9, anim: 'palm', st: ['stun', 25, 1], card: true }, gongdao: { name: '〔盟主公道〕', tgt: 'allyAll', anim: 'shout', buff: [['atkUp', 3], ['defUp', 3]] },
};
// ---- bosses. ults are telegraphed: the boss gathers power for `tele` of his turns (a card says what is coming and how
// to answer it), and enough damage while he gathers (brk, a fraction of his life) breaks it 「破招」. phases: at a fraction
// of his life he changes (unmask: becomes another), says something, may call men. end: the fight stops at that
// fraction (the story goes on).
const VIL = Object.fromEntries([...HEROES, ...VILLAINS].map((v) => [v.id, v]));
export const BOSSES = {
  heixiong1: { v: 'heixiong', lv: 3, hp: 340, atk: 10, def: 3, spd: 8, moves: ['lungun', 'zhongquan', 'lungun'], music: 'boss2', exp: 90, gold: 80,
    ults: [{ name: '〔黑熊撼山〕', tgt: 'all', pow: 1.4, st: ['stun', 30, 1], tele: 1, brk: 0.12, tag: '全體・可防禦' }],
    phases: [{ at: 0.6, summon: ['louluo', 'louluo'], say: '臭小子！一起上！' }], end: { at: 0.3 }, line: ['小鬼，這顆球不錯嘛——', '交出來！'] },
  tie1: { v: 'tie', lv: 6, hp: 640, atk: 14, def: 8, spd: 10, moves: ['tiechi', 'tiesuo', 'zhongquan'], music: 'boss', exp: 150, gold: 120,
    ults: [{ name: '〔律條千鈞〕', tgt: 'one', pow: 2.8, tele: 1, brk: 0.12, tag: '單體・可防禦' }],
    phases: [{ at: 0.7, summon: ['zhifa', 'zhifa'], say: '一個都別放走！' }], end: { at: 0.4 }, line: ['律條兩字重千鈞，', '跟我回執法堂。'] },
  yirong: { v: 'yirong', lv: 9, hp: 760, atk: 16, def: 6, spd: 14, moves: ['jiajian', 'stab', 'yirong'], music: 'boss2', exp: 220, gold: 160,
    ults: [{ name: '〔缺口連斬〕', tgt: 'one', pow: 2.6, st: ['bleed', 80, 3], tele: 1, brk: 0.1, tag: '單體・可防禦' }],
    phases: [{ at: 0.55, unmask: 'daoba', moves: ['hendao', 'stab', 'rend'], say: '……嘿，被看穿了。' }], line: ['寒江閣的鑰匙，', '我替閣主保管。'] },
  leng: { v: 'leng', lv: 12, hp: 1150, atk: 18, def: 9, spd: 12, res: { fire: 40 }, moves: ['tuci', 'hengsao', 'yanlong', 'tuci'], music: 'boss', exp: 360, gold: 220,
    ults: [{ name: '笑盡天下', canon: true, tgt: 'all', pow: 2.0, elem: 'fire', tele: 2, brk: 0.12, tag: '全體・可防禦・可破招' }, { name: '暴龍吞天', canon: true, tgt: 'one', pow: 3.4, elem: 'fire', tele: 1, brk: 0.08, tag: '單體・可防禦', phase2: true }],
    phases: [{ at: 0.5, say: '哈、哈、哈……有點意思。' }], end: { at: 0.22 }, line: ['冷笑三聲天下寒，', '十年來你們是第一對。'] },
  guimian: { v: 'guimian', lv: 13, hp: 900, atk: 17, def: 8, spd: 12, res: { psn: 60 }, moves: ['youmingzhang', 'pdart', 'youmingzhang'], music: 'boss2', exp: 280, gold: 180,
    ults: [{ name: '幽冥鬼爪', canon: true, tgt: 'one', pow: 2.7, elem: 'psn', st: ['inner', 80, 3], tele: 1, brk: 0.1, tag: '單體・可防禦' }],
    phases: [{ at: 0.6, summon: ['youming', 'youming'] }], line: ['……', '……'] },
  heixiong2: { v: 'heixiong', lv: 15, hp: 1600, atk: 20, def: 10, spd: 9, moves: ['lungun', 'zhongquan', 'lulin', 'lungun'], music: 'boss2', exp: 460, gold: 300,
    ults: [{ name: '〔熊撼寨樓〕', tgt: 'all', pow: 1.9, st: ['stun', 35, 1], tele: 2, brk: 0.12, tag: '全體・可防禦・可破招' }],
    phases: [{ at: 0.65, summon: ['langya', 'biaoshou'], say: '吃肉喝酒，有難同當！上！' }], line: ['又來一個送死的！', '這回寨樓上沒有退路。'] },
  tu: { v: 'tuqianqiu', lv: 18, hp: 2100, atk: 22, def: 10, spd: 14, res: { psn: 80 }, moves: ['wuduzhang', 'tougu', 'pfog', 'guiying'], music: 'boss', exp: 620, gold: 380,
    ults: [{ name: '暴雨梨花', canon: true, tgt: 'all', pow: 1.6, st: ['bleed', 60, 3], tele: 1, brk: 0.1, tag: '全體・可防禦' }, { name: '萬毒噬心', canon: true, tgt: 'all', pow: 1.8, elem: 'psn', st: ['poison', 90, 4], tele: 2, brk: 0.12, tag: '全體・宜解毒', phase2: true }],
    phases: [{ at: 0.5, summon: ['youming', 'youming'], say: '不急，不急。客客氣氣，才好說話。' }], line: ['不急，不急。', '客客氣氣，才好說話。'] },
  daoba: { v: 'daoba', lv: 21, hp: 2300, atk: 25, def: 11, spd: 13, moves: ['hendao', 'rend', 'stab', 'hendao'], music: 'boss2', exp: 720, gold: 420,
    ults: [{ name: '〔亡命一刀〕', tgt: 'one', pow: 3.6, tele: 1, brk: 0.08, tag: '單體・可防禦' }, { name: '〔缺口連斬〕', tgt: 'all', pow: 1.7, st: ['bleed', 70, 3], tele: 2, brk: 0.12, tag: '全體・可防禦・可破招' }],
    phases: [{ at: 0.6, summon: ['louluo', 'langya'], say: '不給？那就讓你嚐嚐黑風寨的厲害。' }], line: ['刀疤出手，', '不留情。'] },
  tie2: { v: 'tie', lv: 24, hp: 2700, atk: 26, def: 14, spd: 12, moves: ['tiechi', 'tiesuo', 'tiechi', 'zhongquan'], music: 'boss', exp: 820, gold: 460,
    ults: [{ name: '鐵面無私', canon: true, tgt: 'all', pow: 2.0, st: ['bind', 70, 2], tele: 2, brk: 0.12, tag: '全體・可防禦・可破招' }],
    phases: [{ at: 0.7, summon: ['hufu', 'zhifa'], say: '劫獄？罪加一等！' }], end: { at: 0.4 }, line: ['是非黑白憑真證，', '天下無人敢欺心。'] },
  bai: { v: 'baixs', lv: 28, hp: 2600, atk: 27, def: 12, spd: 14, moves: ['xingmu', 'sanfen', 'sanfen'], music: 'final', exp: 0, gold: 0,
    ults: [{ name: '〔醒木驚堂〕', tgt: 'all', pow: 1.6, st: ['stun', 50, 1], tele: 1, brk: 0.1, tag: '全體・可防禦' }],
    phases: [{ at: 0.5, unmask: 'situ', hpTo: 4600, moves: ['tianjizhang', 'gongdao', 'tianjizhang', 'sanfen'], say: '天機在手萬象收——兩位小龍，辛苦了。',
      ults: [{ name: '天機掌', canon: true, tgt: 'one', pow: 3.2, st: ['stun', 60, 1], tele: 1, brk: 0.07, tag: '單體・預知你的出手' }, { name: '萬象歸一', canon: true, tgt: 'all', pow: 2.4, tele: 2, brk: 0.1, tag: '全體・可防禦・可破招' }] }],
    final: true, line: ['答案嘛……', '總比你們猜的多一層。'] },
};
export function bossSpec(id) { const B = BOSSES[id]; return { ...VIL[B.v], ...B, id }; }
export const villainSpec = (id) => VIL[id];

// ---- townsfolk on the hero sheet, dressed as people of the 江湖 (the 天宇 edition's folk() and builds).
// Who they are: the 龍門 minor cast (WulinWorld js/cast/longmen.js, jianghu.js, bandits.js; SectsOfLongmen heroes and
// great people; CharacterGallery bios). Looks are this game's unless the README says sourced.
const sh = (c, k) => { const n = parseInt(c.slice(1), 16), a = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)); return '#' + a.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join(''); };
const HAIR = { black: ['#4a4652', '#2a2630', '#16141a'], grey: ['#b8b8c0', '#8a8a92', '#5a5a62'], white: ['#ffffff', '#c8c8d0', '#8a8a94'], brown: ['#6a5442', '#4a3a2c', '#2e241a'] };
const SKINS = { fair: ['#ffe4cc', '#ebb496', '#b07c64'], warm: ['#f0b88a', '#c88454', '#8a5430'], tan: ['#e0a878', '#b07448', '#7a4628'] };
const HEAD = {
  knot: (h, pin) => [['cap', { c: h }], ['topknot', { c: [h[0], h[1]], pin }]],
  lady: (h, pin, fl) => [['longhair', { c: h, len: 14 }], ['cap', { c: h }], ['bun', { c: h }], ['hairpin', { c: [pin || '#ffd060', '#ff5a7a'] }], ...(fl ? [['flower', { c: fl }]] : []), ['lips', { c: '#d0303a' }]],
  scholar: (h, cap) => [['cap', { c: h }], ['scholarcap', { c: cap }]],
  monk: () => [['bald', { c: ['#fcdcbc', '#b8846a', '#7e5444'] }], ['monkdots', { c: '#a8664c' }]],
  wrap: (h, cl) => [['cap', { c: h }], ['kerchief', { c: cl }]],
  straw: (h) => [['cap', { c: h }], ['strawhat', { c: ['#e6c47a', '#b48a42', '#6e4c22'] }]],
  child: (h, rb) => [['cap', { c: h }], ['twinbuns', { c: [h[0], h[1]], ribbon: rb }]],
};
function folk(name, o) {
  const hr = o.hair || HAIR.black, trim = o.trim || sh(o.robe, 0.45), under = o.under || sh(o.robe, -0.35);
  return { name, noseFix: true, pose: o.pose || 'down', unarmed: !o.blade, blade: o.blade, build: o.build,
    pal: { hair: hr, skin: o.skin || SKINS.warm, cloak: [sh(o.robe, 0.22), o.robe, sh(o.robe, -0.28)], metal: [sh(o.robe, 0.3), sh(o.robe, 0.08), sh(o.robe, -0.2), sh(o.robe, -0.38)],
      leather: [o.belt || '#2a1c14', o.belt || '#2a1c14'], cloth: [sh(under, -0.5), under, sh(under, 0.3)], eye: o.eye || '#2a1a14' },
    acc: [...o.head, ...(o.robeCollar === false ? [] : [['collar', { c: [trim, o.sash === undefined ? sh(o.robe, -0.45) : o.sash] }]]), ...(o.acc || [])] };
}
const HAMMER = { len: 5, shaft: 11, w: 5, curve: 0, square: true, edge: '#9aa0aa', body: '#5a606a', back: '#3a4048', guard: '#5a606a', gw: 0, hilt: 3, grip: '#6a4a24' };
const WHISK = { len: 10, shaft: 6, w: 3, wave: 0.6, edge: '#ffffff', body: '#e8e4dc', guard: '#c8a040', gw: 1, hilt: 3, grip: '#8a6234' };
const SWORD = (t) => ({ len: 32, w: 2, curve: 0, edge: '#f0f4f8', body: '#8a96a4', guard: '#c8a040', gw: 2, hilt: 5, grip: '#3a2010', tassel: t || '#c02020' });
const FANB = (c) => ({ fan: true, len: 10, spread: 2.4, rib: '#6a4a24', ribL: '#8a6a3a', silk: [c, sh(c, 0.3)], rim: '#ffffff', motif: '#2a2a3a', pin: '#ffd060' });
const BALL = { ball: true, r: 3, c: ['#f6f4ee', '#c8c4b8', '#16141a'] };
const ROD = { len: 0, shaft: 30, w: 1, curve: 0, edge: '#c8b070', body: '#8a7a3a', guard: '#c8b070', gw: 0, hilt: 6, grip: '#5a4a2a', pommel: '#8a7a3a' };
const RULER = { len: 22, w: 3, curve: 0, square: true, edge: '#9aa0aa', body: '#5a5e66', guard: '#2a2a30', gw: 1, hilt: 4, grip: '#1a1a1e' };

export const NPC_CHARS = {
  // 龍門村 / 龍門刀莊
  f_changfeng: folk('奕長風', { robe: '#2a4a52', under: '#e8e4d8', trim: '#c8a040', sash: '#26335e', hair: ['#5a5450', '#3a3430', '#2a2420'], head: [['cap', { c: ['#5a5450', '#3a3430', '#2a2420'] }], ['crown', { c: ['#ffe080', '#d8a838', '#8a6a20'] }]], acc: [['beard', { c: ['#4a4440', '#2a2420'] }]], blade: { len: 30, w: 2, curve: 4, edge: '#dfe6ee', body: '#9aa8b8', guard: '#c8a040', gw: 2, hilt: 5, grip: '#2a1a16', wrap: '#a8302a' }, skin: SKINS.fair }),
  f_zhanggui: folk('掌櫃', { robe: '#8a6a3a', under: '#e8dcc0', head: HEAD.wrap(HAIR.black, ['#c8a040', '#8a6a20']), acc: [['apron', { c: ['#f0ece0', '#c8c0b0'] }], ['abacus', { c: ['#6a3a1a', '#e8d8b0'] }]] }),
  f_xiaohu: folk('小虎', { robe: '#3a8ad8', under: '#e8f0ff', head: [['cap', { c: HAIR.black }], ['spiky', { c: HAIR.black }]], blade: BALL, skin: SKINS.warm }),
  f_alian: folk('阿蓮', { robe: '#e85a8a', under: '#fff0f4', head: [['cap', { c: HAIR.black }], ['ponytail', { c: HAIR.black, len: 6 }]], acc: [['flower', { c: ['#ff5a7a', '#ffe0e8'] }]], skin: SKINS.fair }),
  f_abo: folk('阿伯', { robe: '#6a5038', under: '#c8b090', head: HEAD.monk(), acc: [['stubble', { c: '#6a6a70' }], ['apron', { c: ['#4a3a2a', '#2a2018'] }]], blade: HAMMER, skin: SKINS.tan, robeCollar: false }),
  f_dashen: folk('大嬸', { robe: '#c86a7a', under: '#ffe8ec', head: HEAD.lady(HAIR.black, '#ffd060'), acc: [['apron', { c: ['#f8f0e8', '#d8c8c0'] }]], skin: SKINS.fair }),
  f_xiaofan: folk('小販', { robe: '#4a6a3a', under: '#c8d0b0', head: [['cap', { c: HAIR.black }], ['kerchief', { c: ['#8a6a3a', '#5a4020'] }]], acc: [['basket', { c: ['#c8a868', '#8a6a3a', '#e84a3a'] }]] }),
  // 聽雨樓・十字街
  f_shouhou: folk('瘦猴', { robe: '#8a6a4a', under: '#c8b08a', head: [['cap', { c: ['#4a3a2a', '#2a1a12', '#1a100a'] }], ['spiky', { c: ['#4a3a2a', '#2a1a12', '#1a100a'] }]], acc: [['stubble', { c: '#2a1a12' }]], skin: SKINS.tan, robeCollar: false }),
  f_qian: folk('錢萬里', { robe: '#c9a227', under: '#7a2a1a', trim: '#fff3c0', sash: '#7a2a1a', head: [['cap', { c: HAIR.black }], ['wusha', { c: ['#2a1a10', '#c02020'] }]], acc: [['abacus', { c: ['#3a1a0a', '#ffd060'] }]], skin: SKINS.fair }),
  f_wen: folk('溫如玉', { robe: '#3a7a5a', under: '#e8f0e0', head: HEAD.scholar(HAIR.black, ['#2a4a3a', '#1a2a20', '#0a140e']), acc: [['abacus', { c: ['#2a1a0a', '#e8d8b0'] }]], skin: SKINS.fair }),
  f_jia: folk('賈八方', { robe: '#a05a2a', under: '#e8d0a8', head: HEAD.wrap(HAIR.black, ['#3a6a8a', '#24485a']), acc: [['basket', { c: ['#c8a868', '#8a6a3a', '#ffd060'] }], ['goatee', { c: ['#2a2420', '#141210'] }]] }),
  f_hu: folk('胡半仙', { robe: '#2a3050', under: '#c8c0a0', trim: '#e8d8a0', hair: HAIR.grey, head: [['cap', { c: HAIR.grey }], ['topknot', { c: [HAIR.grey[0], HAIR.grey[1]] }], ['taoguan', { c: ['#e8d8a0', '#8a7a4a'] }]], acc: [['goatee', { c: ['#c8c8d0', '#8a8a92'] }]], blade: WHISK }),
  // 寒江閣
  f_xiaolian: folk('小蓮', { robe: '#f08aa8', under: '#ffffff', trim: '#ffffff', head: HEAD.child(HAIR.black, '#e02a2a'), acc: [['lips', { c: '#d0303a' }]], blade: BALL, skin: SKINS.fair }),
  f_yuweng: folk('獨臂漁翁', { robe: '#5a6a5a', under: '#c8c8b0', hair: HAIR.white, head: HEAD.straw(HAIR.white), acc: [['longbeard', { c: ['#ffffff', '#c8c8d0'] }]], blade: ROD }),
  f_wendui: folk('文對仗', { robe: '#e8e0d0', under: '#3a3a44', trim: '#3a3a44', head: HEAD.scholar(HAIR.black, ['#3a3a4a', '#1a1a24', '#0a0a10']), blade: FANB('#e8f0ff'), skin: SKINS.fair }),
  // 瘦猴坡 (by 黑風寨)
  f_wudadan: folk('武大膽', { robe: '#5a4a3a', under: '#b89878', head: HEAD.wrap(HAIR.black, ['#a02020', '#6a1010']), acc: [['beard', { c: ['#2a2420', '#141210'] }], ['apron', { c: ['#4a3a2a', '#2a2018'] }]], blade: HAMMER, skin: SKINS.tan, robeCollar: false }),
  f_niubao: folk('牛飽飽', { robe: '#c87a3a', under: '#f0e0c0', head: HEAD.wrap(HAIR.black, ['#f0ece0', '#c8c0b0']), acc: [['apron', { c: ['#f0ece0', '#c8c0b0'] }]] }),
  f_mojide: folk('莫記得', { hair: HAIR.grey, robe: '#5a4a6a', trim: '#c8b8e0', blade: { len: 0, shaft: 26, w: 2, curve: 0, edge: '#8a6234', body: '#6a4a24', guard: '#8a6234', gw: 1, hilt: 3, grip: '#6a4a24', pommel: '#c8a040' }, head: HEAD.wrap(HAIR.grey, ['#2a2a3a', '#14141e']), acc: [['goatee', { c: ['#c8c8d0', '#8a8a92'] }], ['basket', { c: ['#8a5a2a', '#5a3a1a', '#c08a4a'], box: '#40c060' }]] }),
  f_aman: folk('阿蠻', { robe: '#3a7a4a', under: '#e8c868', trim: '#e8c868', head: [['longhair', { c: HAIR.black, len: 12 }], ['cap', { c: HAIR.black }], ['headband', { c: ['#e8c868', '#a02020'], len: 5 }]], acc: [['warpaint', { c: '#c02020' }]], blade: { len: 14, w: 2, curve: 5, edge: '#f0f0e0', body: '#a0a090', guard: '#5a3a1a', gw: 1, hilt: 4, grip: '#3a2a1a' }, skin: SKINS.tan }),
  // 千佛寺
  f_liaokong: folk('了空', { robe: '#d8902a', under: '#a8281e', trim: '#ffd060', sash: '#a8281e', head: HEAD.monk(), acc: [['beads', { c: ['#3a1a10', '#6a3a1a', '#e0c060'] }]], skin: ['#ecc4a0', '#b8846a', '#7e5444'] }),
  f_jingci: folk('靜慈師太', { robe: '#9a9aa4', under: '#e8e8ec', trim: '#ffffff', head: [['cap', { c: ['#f4f4f8', '#d8d8e0', '#b8b8c0'] }], ['kerchief', { c: ['#f4f4f8', '#c8c8d0'] }]], acc: [['beads', { c: ['#a02020', '#c83030', '#ffd060'] }]], blade: WHISK, skin: SKINS.fair }),
  f_chu: folk('楚天闊', { robe: '#3a6ac8', under: '#e8f0ff', trim: '#ffffff', head: [['ponytail', { c: HAIR.black, len: 11, ribbon: '#e8f0ff' }], ['cap', { c: HAIR.black }]], blade: SWORD('#3a6ac8'), skin: SKINS.fair }),
  // 武林盟府
  f_huo: folk('霍天下', { robe: '#c82a2a', under: '#ffd8a0', trim: '#ffd060', sash: '#ffd060', head: HEAD.knot(HAIR.black, '#ffd060'), acc: [['beard', { c: ['#2a2420', '#141210'] }]], blade: SWORD('#ffd060') }),
  f_tie_npc: folk('鐵無私', { robe: '#24262e', under: '#5a1a1a', trim: '#9aa0aa', sash: '#9aa0aa', head: [['cap', { c: HAIR.black }], ['wusha', { c: ['#141418', '#3a3a48'] }]], acc: [['moustache', { c: '#1a1414' }]], blade: RULER }),
  // the party and the storyteller as townsfolk (before they join, and in scenes)
  f_bai_npc: folk('白先生', { robe: '#8a9aac', under: '#eef0f4', trim: '#4a5a6c', sash: '#4a5a6c', head: HEAD.scholar(HAIR.black, ['#2a2a30', '#141418', '#0a0a0e']), acc: [['goatee', { c: ['#2a2220', '#141210'] }], ['moustache', { c: '#2a2220' }]], blade: { ...FANB('#f2ead6'), rim: '#d8a838' }, skin: SKINS.fair }),
  f_liu_folk: folk('柳寒煙', { robe: '#eef2f6', under: '#a8c4dc', trim: '#6a8aa8', sash: '#4a6a8a', head: HEAD.lady(['#3a3040', '#141018', '#0a080c'], '#d8dce4'), blade: { len: 33, w: 1, curve: 0, edge: '#ffffff', body: '#eef4fa', guard: '#e8f0f8', gw: 2, hilt: 5, grip: '#4a6a8a', tassel: '#e8f0f8' }, skin: SKINS.fair }),
  f_kuchan_folk: folk('苦禪', { robe: '#d8902a', under: '#a8281e', trim: '#a8281e', sash: '#a8281e', head: HEAD.monk(), acc: [['longbeard', { c: ['#f2f2ee', '#c8c8c0'] }], ['beads', { c: ['#4a2a14', '#6a3a1a', '#d8a838'] }]], blade: { len: 7, shaft: 34, w: 3, square: true, edge: '#fff0c0', body: '#6a4a2a', guard: '#d8a838', gw: 3, hilt: 12, grip: '#6a4a2a', rings: '#ffe080' }, skin: SKINS.tan }),
  f_leng_folk: folk('冷笑天', { robe: '#1a1418', under: '#8a1020', trim: '#d8a838', sash: '#d8a838', hair: ['#ffffff', '#d8dce4', '#9aa0aa'], head: [['longhair', { c: ['#ffffff', '#d8dce4', '#9aa0aa'], len: 16 }], ['cap', { c: ['#ffffff', '#d8dce4', '#9aa0aa'] }], ['hornband', { c: ['#ffe080', '#d8a838', '#c81030'] }]], skin: ['#f4ece4', '#d0c4bc', '#9a8c84'] }),
};
// builds and stances (render.js drawFolk). h: feet to chin (the heroes' is 30), sw: half the shoulders, belly, stoop,
// short (短打), stance, salute (抱拳 when the hero is near)
const BODIES = {
  f_changfeng: { h: 31, sw: 6, stance: 'hilt', salute: true },
  f_zhanggui: { h: 26, sw: 7, belly: 5, stance: 'abacus' },
  f_xiaohu: { h: 18, sw: 3, stance: 'fidget', short: true, seed: 2 }, f_alian: { h: 17, sw: 3, stance: 'fidget', short: true, seed: 5 },
  f_abo: { h: 27, sw: 7, stoop: 2, stance: 'hammer', short: true }, f_dashen: { h: 27, sw: 5, belly: 2, stance: 'wipe' }, f_xiaofan: { h: 29, sw: 5, stance: 'clasp', short: true },
  f_shouhou: { h: 30, sw: 3, stance: 'fidget', short: true, seed: 7 }, f_qian: { h: 28, sw: 8, belly: 5, stance: 'abacus' }, f_wen: { h: 30, sw: 4, stance: 'abacus' },
  f_jia: { h: 29, sw: 5, stance: 'clasp' }, f_hu: { h: 27, sw: 4, stoop: 2, stance: 'hold' },
  f_xiaolian: { h: 17, sw: 3, stance: 'fidget', short: true, seed: 3 }, f_yuweng: { h: 28, sw: 4, stoop: 2, stance: 'pole' }, f_wendui: { h: 32, sw: 3, stance: 'fan' },
  f_wudadan: { h: 33, sw: 8, belly: 2, stance: 'hammer', short: true }, f_niubao: { h: 29, sw: 8, belly: 6, stance: 'wipe' }, f_mojide: { h: 25, sw: 4, stoop: 3, stance: 'cane' }, f_aman: { h: 27, sw: 4, stance: 'fold', short: true },
  f_liaokong: { h: 22, sw: 4, stance: 'pray' }, f_jingci: { h: 28, sw: 4, stance: 'pray' }, f_chu: { h: 32, sw: 5, stance: 'hilt', salute: true },
  f_huo: { h: 32, sw: 6, stance: 'fold', salute: true }, f_tie_npc: { h: 31, sw: 6, stance: 'behind' }, f_bai_npc: { h: 30, sw: 4, stance: 'fan' },
  f_liu_folk: { h: 30, sw: 4, stance: 'hilt' }, f_kuchan_folk: { h: 30, sw: 6, belly: 2, stance: 'pray' }, f_leng_folk: { h: 32, sw: 6, stance: 'behind' },
};
for (const k in BODIES) NPC_CHARS[k].build = BODIES[k];
// the grown-ups among them stand on the party's own figure too (render.js drawCivil), keeping their colours, stance,
// belly and stoop; the children (h < 22) keep the small drawFolk body
const civOf = (sp) => {
  const b = sp.build, P = sp.pal, robe = P.cloak[1], col = (sp.acc.find((a) => a[0] === 'collar') || [0, { c: [sh(robe, 0.45), sh(robe, -0.45)] }])[1].c;
  const under = P.cloth[1], g = robe, c = sh(robe, -0.25), out = mixc('#140c10', g, 0.12), sash = col[1] || P.leather[0], trim = col[0];
  sp.pal = { ...P, cloak: [sh(c, 0.3), c, sh(c, -0.12)], metal: [sh(c, 0.5), sh(c, 0.22), c, sh(c, -0.3)], leather: [sash, sash], cloth: [out, g, sh(g, 0.3)] };
  sp.acc = sp.acc.map((a) => (a[0] === 'collar' ? ['collar', { c: [trim, null] }] : a));
  if (!sp.acc.some((a) => a[0] === 'collar')) sp.acc.push(['collar', { c: [trim, null] }]);
  sp.civil = { gown: [sh(g, 0.42), sh(g, 0.2), g, sh(g, -0.28)], out, trim, sash, coat: c, short: !!b.short, legs: [sh(under, 0.2), under, sh(under, -0.35)], wraps: sh(under, 0.5),
    stance: b.stance, salute: b.salute, belly: b.belly || 0, stoop: b.stoop || 0, seed: b.seed || 0, h: 30, sw: b.sw };
};
for (const k in BODIES) if (BODIES[k].h >= 24) civOf(NPC_CHARS[k]);

// ---- 路人: passers-by on the party's own figure (the ansimuz CC0 hero sheet, render.js drawCivil): the sheet's body and
// head in the person's colours, the armour turned into a gown (torso and skirt), the cape into an outer coat, with hats,
// hair and what each kind carries drawn on in code. Children keep the small drawFolk body. makePasser picks the colours
// from a seeded stream.
const PC = { gown: ['#c85a7a', '#3a8a7a', '#6a3a8a', '#b8862a', '#34407a', '#9a2a3a', '#4a7a3a', '#d87a5a'], short: ['#6a4428', '#34407a', '#4a5a3a', '#5a4a3a', '#7a3a2a'], scholar: ['#e8e4d8', '#7a9ab8', '#3a5a4a', '#a8b8c8'], elder: ['#6a5a4a', '#5a5a64', '#4a3a2a', '#3a4a5a'], umbrella: ['#c84a3a', '#3a6aa0', '#d8a838', '#4a8a5a'] };
const pickOf = (r, a) => a[Math.floor(r() * a.length)];
// gown: torso and skirt; coat: the cape and shoulder (an outer robe / 披風); sash; trim: collar, cuffs and hem
export function civ(o) {
  const g = o.gown, c = o.coat || sh(o.gown, -0.25), out = mixc('#140c10', g, 0.12), sash = o.sash || sh(g, -0.5), trim = o.trim || sh(g, 0.55);
  return { name: '路人', noseFix: true, pose: 'down', unarmed: true, blade: o.blade,
    pal: { hair: o.hair || HAIR.black, skin: o.skin || SKINS.warm, cloak: [sh(c, 0.3), c, sh(c, -0.12)], metal: o.metal || [sh(c, 0.5), sh(c, 0.22), c, sh(c, -0.3)],
      leather: [sash, sash], cloth: [out, g, sh(g, 0.3)], eye: o.eye || '#2a1a14' },
    acc: [...o.head, ['collar', { c: [trim, null] }], ...(o.acc || [])],
    civil: { gown: [sh(g, 0.42), sh(g, 0.2), g, sh(g, -0.28)], out, trim, sash, coat: c, short: !!o.short, legs: o.legs || [sh(g, 0.25), g, sh(g, -0.3)], wraps: o.wraps || '#e8dcc0',
      stance: o.stance || 'down', walk: o.walk || 'swing', stoop: o.stoop || 0, umbrella: o.umbrella, bundle: o.bundle, h: 30, sw: 6,
      geo: o.geo, belly: o.belly || 0, armour: !!o.armour, ruqun: !!o.ruqun, skirt: o.skirt ? [sh(o.skirt, 0.42), sh(o.skirt, 0.2), o.skirt, sh(o.skirt, -0.28)] : null, kasaya: o.kasaya, badge: o.badge, gourd: o.gourd, apron: o.apron, shoe: o.shoe, goods: o.goods, nocape: !!o.nocape, bare: !!o.bare, rags: o.rags, sandal: !!o.sandal } };
}
function mixc(a, b, k) { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); return '#' + [16, 8, 0].map((s) => Math.round(((A >> s) & 255) * (1 - k) + ((B >> s) & 255) * k).toString(16).padStart(2, '0')).join(''); }
export { HAIR, SKINS, HEAD, FANB, sh };
export const PASSER_KINDS = {
  porter: (r) => civ({ gown: pickOf(r, PC.short), coat: '#8a7a5a', short: true, legs: ['#c8b090', '#9a8468', '#5a4a3a'], head: HEAD.straw(HAIR.black), acc: [['stubble', { c: '#2a2018' }]], skin: SKINS.tan, walk: 'carrypole', stance: 'carrypole' }),
  lady: (r) => { const g = pickOf(r, PC.gown); return civ({ gown: g, coat: sh(g, -0.3), trim: '#fff4e8', sash: sh(g, -0.45), head: HEAD.lady(HAIR.black, pickOf(r, ['#ffd060', '#e8f0ff']), r() < 0.5 ? ['#ff80b0', '#ffffff'] : null), skin: SKINS.fair, ...(r() < 0.5 ? { walk: 'umbrella', stance: 'umbrella', umbrella: pickOf(r, PC.umbrella) } : { stance: 'clasp' }) }); },
  scholar: (r) => { const g = pickOf(r, PC.scholar); return civ({ gown: g, coat: sh(g, -0.22), trim: '#2a2a34', sash: '#2a2a34', head: HEAD.scholar(HAIR.black, ['#3a3a4a', '#1a1a24', '#0a0a10']), blade: { ...FANB('#f0e8d0'), len: 8 }, skin: SKINS.fair, walk: 'fan', stance: 'fan' }); },
  elder: (r) => civ({ hair: HAIR.grey, gown: pickOf(r, PC.elder), coat: '#8a7a6a', head: HEAD.knot(HAIR.grey), acc: [['longbeard', { c: ['#e8e8ec', '#a8a8b0'] }]], walk: 'cane', stance: 'cane', stoop: 1 }),
  villager: (r) => civ({ gown: pickOf(r, PC.short), coat: pickOf(r, ['#a89878', '#6a7a8a', '#8a6a4a']), short: true, legs: ['#5a6a8a', '#3a4a6a', '#24304a'], head: HEAD.wrap(HAIR.black, pickOf(r, [['#c84a3a', '#8a2a1a'], ['#3a6a8a', '#24485a'], ['#e8d8b0', '#a89878']])), acc: [['basket', { c: ['#c8a868', '#8a6a3a', '#6ac040'] }]], skin: SKINS.warm }),
  traveller: (r) => civ({ gown: pickOf(r, ['#6a6a5a', '#4a5a6a', '#7a5a3a']), coat: '#5a4a3a', head: HEAD.straw(HAIR.brown), skin: SKINS.warm, bundle: pickOf(r, ['#3a6aa0', '#a03a3a', '#4a8a5a']) }),
  monk: () => civ({ gown: '#d8902a', coat: '#a8281e', trim: '#ffd060', sash: '#a8281e', head: HEAD.monk(), acc: [['beads', { c: ['#3a1a10', '#6a3a1a', '#e0c060'] }]], skin: ['#ecc4a0', '#b8846a', '#7e5444'], stance: 'pray' }),
  child: (r) => folk('路人', { robe: pickOf(r, ['#3a8ad8', '#e85a8a', '#4aa04a', '#e8a030']), under: '#fff0e0', head: r() < 0.5 ? HEAD.child(HAIR.black, '#e02a2a') : [['cap', { c: HAIR.black }], ['topknot', { c: [HAIR.black[0], HAIR.black[1]] }]], skin: SKINS.fair, build: { h: 17 + Math.floor(r() * 2), sw: 3, short: true, walk: 'walkarm', stance: 'fidget', seed: Math.floor(r() * 9) } }),
};
export function makePasser(kind, r) { return PASSER_KINDS[kind](r); }
