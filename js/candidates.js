// 50 candidate townsfolk for the user to pick from (gallery.html): every one on the party's own figure (the ansimuz hero
// sheet, re-dressed in render.js drawCivil) with its own proportions. geo: { t: torso rows, l: shin rows, w: breadth
// columns } added to or taken from the sheet by whole rows and columns; the head keeps the party's size, so the small
// ones read as children. Height (feet to crown) is 43 + t + l; 奕叡 is 43.
import { civ, HAIR, SKINS, HEAD, FANB, sh, BLADES } from './chars.js';
import { FOLK } from './folk.js';

const { SPEAR, STAFF, CLUB } = BLADES;
const HAMMER = { len: 5, shaft: 11, w: 5, curve: 0, square: true, edge: '#9aa0aa', body: '#5a606a', back: '#3a4048', guard: '#5a606a', gw: 0, hilt: 3, grip: '#6a4a24' };
const AXE = { len: 6, shaft: 16, w: 6, curve: 2, square: true, edge: '#d8dce4', body: '#7a808a', back: '#4a4e58', guard: '#5a3a1a', gw: 0, hilt: 4, grip: '#6a4a24' };
const WHISK = { len: 10, shaft: 6, w: 3, wave: 0.6, edge: '#ffffff', body: '#e8e4dc', guard: '#c8a040', gw: 1, hilt: 3, grip: '#8a6234' };
const SWORD = (t) => ({ len: 30, w: 2, curve: 0, edge: '#f0f4f8', body: '#8a96a4', guard: '#c8a040', gw: 2, hilt: 5, grip: '#3a2010', tassel: t || '#c02020' });
const ROD = { len: 0, shaft: 30, w: 1, curve: 0, edge: '#c8b070', body: '#8a7a3a', guard: '#c8b070', gw: 0, hilt: 6, grip: '#5a4a2a', pommel: '#8a7a3a' };
const RULER = { len: 20, w: 3, curve: 0, square: true, edge: '#9aa0aa', body: '#5a5e66', guard: '#2a2a30', gw: 1, hilt: 4, grip: '#1a1a1e' };
const FLUTE = { len: 0, shaft: 12, w: 1, curve: 0, edge: '#a8c870', body: '#6a8a3a', guard: '#6a8a3a', gw: 0, hilt: 2, grip: '#6a8a3a', pommel: '#a8c870' };
const IRON = ['#d8dce4', '#9aa0aa', '#5a606a', '#3a3e48'], GOLD = ['#ffe080', '#d8a838', '#9a7020', '#6a4a14'], BRONZE = ['#e8b878', '#b07a3a', '#7a4a1a', '#4a2a10'];
const GREYH = HAIR.grey, WHITEH = HAIR.white, BLK = HAIR.black;
const kid = (t, l, w) => ({ t, l, w });

// [label, build note, spec]
const L = [
  // ---- children
  ['小童', '幼童・最矮', civ({ gown: '#c8706a', coat: '#a85a54', short: true, legs: ['#fff0e0', '#e8d8c0', '#b8a890'], head: HEAD.child(BLK, '#ffd060'), skin: SKINS.fair, geo: kid(-9, -9, -4), stance: 'fidget', seed: 1 })],
  ['牧童', '孩童・吹笛', civ({ gown: '#a89a78', coat: '#8a7c5e', short: true, legs: ['#e8d8b0', '#c8b890', '#8a7a5a'], head: HEAD.straw(BLK), skin: SKINS.tan, geo: kid(-8, -8, -4), blade: FLUTE, stance: 'hold' })],
  ['小丫頭', '孩童・雙丫髻', civ({ gown: '#c8848a', coat: '#a86a70', trim: '#ffffff', head: HEAD.child(BLK, '#e02a2a'), acc: [['blush', { c: '#ff8a8a' }]], skin: SKINS.fair, geo: kid(-8, -7, -3), stance: 'clasp' })],
  ['書僮', '孩童・捧書', civ({ gown: '#5a7090', coat: '#4a5a74', trim: '#e8f0ff', head: [['cap', { c: BLK }], ['topknot', { c: [BLK[0], BLK[1]] }]], skin: SKINS.fair, geo: kid(-7, -6, -3), stance: 'scroll' })],
  ['小沙彌', '孩童・小和尚', civ({ gown: '#d8902a', coat: '#c87a20', trim: '#ffd060', sash: '#a8281e', head: HEAD.monk(), skin: ['#ecc4a0', '#b8846a', '#7e5444'], geo: kid(-7, -7, -3), stance: 'pray', kasaya: '#a8281e' })],
  // ---- teens
  ['頑皮少年', '少年・精瘦', civ({ gown: '#5a7088', coat: '#4a5a6e', short: true, legs: ['#e8e0d0', '#c8c0b0', '#8a8478'], head: [['cap', { c: BLK }], ['spiky', { c: BLK }]], skin: SKINS.warm, geo: kid(-4, -3, -2), stance: 'fidget', seed: 3 })],
  ['採茶少女', '少女・襦裙', civ({ gown: '#d8ccb0', coat: '#b8ac90', ruqun: true, skirt: '#6a8a6a', trim: '#ffffff', sash: '#e85a6a', head: [['cap', { c: BLK }], ['ponytail', { c: BLK, len: 9, ribbon: '#e85a6a' }]], skin: SKINS.fair, geo: kid(-3, -2, -2), stance: 'basket' })],
  ['鐵匠學徒', '少年・短打', civ({ gown: '#6a5038', coat: '#5a4030', short: true, legs: ['#a89878', '#8a7a5a', '#5a4a3a'], head: HEAD.wrap(BLK, ['#8a6a3a', '#5a4020']), skin: SKINS.tan, geo: kid(-3, -3, -1), apron: '#3a2a1e', blade: { ...HAMMER, shaft: 9 }, stance: 'hold' })],
  ['採藥少年', '少年・背簍', civ({ gown: '#7a8a5a', coat: '#5a6a3a', short: true, legs: ['#d8c8a8', '#b8a888', '#7a6a50'], head: HEAD.wrap(BLK, ['#e8d8b0', '#a89878']), acc: [['basket', { c: ['#c8a868', '#8a6a3a', '#6ac040'] }]], skin: SKINS.warm, geo: kid(-3, -2, -2), gourd: '#d8a848' })],
  // ---- short and stout, fat
  ['矮胖廚子', '矮壯・大肚', civ({ gown: '#d8d0bc', coat: '#b8b09c', trim: '#c8c0b0', sash: '#a83a2a', head: HEAD.wrap(BLK, ['#ffffff', '#c8c8c0']), acc: [['smile', { c: '#6a2a1a' }], ['blush', { c: '#ff9a7a' }]], skin: SKINS.warm, geo: kid(-3, -5, 3), belly: 5, apron: '#ffffff', stance: 'wipe' })],
  ['胖掌櫃', '大腹便便', civ({ gown: '#8a5a2a', coat: '#6a4420', trim: '#e8c868', sash: '#c8a040', head: [['cap', { c: BLK }], ['wusha', { c: ['#2a1a10', '#c8a040'] }]], acc: [['moustache', { c: '#2a1a14' }]], skin: SKINS.fair, geo: kid(0, -2, 3), belly: 7, stance: 'abacus' })],
  ['富商', '肥胖・皮裘', civ({ gown: '#c8a028', coat: '#7a2a1a', trim: '#fff0b0', sash: '#7a2a1a', head: HEAD.knot(BLK, '#ffd060'), acc: [['furcollar', { c: ['#f0e8d8', '#c8b898', '#8a7a5a'] }], ['goatee', { c: ['#2a2420', '#141210'] }]], skin: SKINS.fair, geo: kid(1, -1, 5), belly: 8, blade: FANB('#fff0c0'), stance: 'fan' })],
  ['胖大嬸', '矮胖・婦人', civ({ gown: '#a8747a', coat: '#8a5e64', trim: '#ffe8ec', head: HEAD.lady(BLK, '#ffd060'), skin: SKINS.fair, geo: kid(-2, -4, 3), belly: 5, apron: '#f8f0e8', stance: 'basket' })],
  ['包子鋪老闆', '矮壯・挑擔', civ({ gown: '#e8dcc0', coat: '#a89878', short: true, legs: ['#8a9ab0', '#5a6a80', '#3a4a5a'], head: HEAD.wrap(BLK, ['#ffffff', '#c8c8c0']), skin: SKINS.warm, geo: kid(-2, -4, 2), belly: 4, stance: 'carrypole', walk: 'carrypole', goods: ['#ffffff', '#f0e8d8', '#ffffff', '#f0e8d8'] })],
  // ---- average
  ['村夫', '中等・短打', civ({ gown: '#8a7a60', coat: '#6e6048', short: true, legs: ['#a89878', '#8a7a5a', '#5a4a3a'], head: HEAD.wrap(BLK, ['#c84a3a', '#8a2a1a']), skin: SKINS.warm })],
  ['挑夫', '中等・扁擔', civ({ gown: '#6a4428', coat: '#8a7a5a', short: true, legs: ['#c8b090', '#9a8468', '#5a4a3a'], head: HEAD.straw(BLK), acc: [['moustache', { c: '#2a2018' }]], skin: SKINS.tan, stance: 'carrypole', walk: 'carrypole' })],
  ['店小二', '中等偏瘦', civ({ gown: '#5a6a7a', coat: '#4a5866', short: true, legs: ['#3a3a44', '#2a2a34', '#1a1a24'], head: HEAD.wrap(BLK, ['#e8e4d8', '#a8a498']), skin: SKINS.warm, geo: kid(0, 1, -1), apron: '#f4f0e4', stance: 'wipe' })],
  ['撐傘姑娘', '中等・纖細', civ({ gown: '#a86a7a', coat: '#8a5664', trim: '#fff4e8', head: HEAD.lady(BLK, '#e8f0ff', ['#ff80b0', '#ffffff']), skin: SKINS.fair, geo: kid(0, 1, -2), stance: 'umbrella', walk: 'umbrella', umbrella: '#3a6aa0' })],
  ['書生', '清瘦・方巾', civ({ gown: '#e8e4d8', coat: '#b8b4a8', trim: '#2a2a34', sash: '#2a2a34', head: HEAD.scholar(BLK, ['#3a3a4a', '#1a1a24', '#0a0a10']), skin: SKINS.fair, geo: kid(1, 1, -2), blade: { ...FANB('#f0e8d0'), len: 8 }, stance: 'fan', walk: 'fan' })],
  ['算命先生', '清瘦・道冠', civ({ gown: '#2a3050', coat: '#3a4060', trim: '#e8d8a0', hair: GREYH, head: [['cap', { c: GREYH }], ['topknot', { c: [GREYH[0], GREYH[1]] }], ['taoguan', { c: ['#e8d8a0', '#8a7a4a'] }]], acc: [['goatee', { c: ['#c8c8d0', '#8a8a92'] }]], skin: SKINS.warm, geo: kid(0, 0, -1), blade: WHISK, stance: 'hold' })],
  ['郎中', '中等・藥箱', civ({ gown: '#5a7a6a', coat: '#4a5a4a', trim: '#e8f0e0', head: HEAD.scholar(BLK, ['#2a3a2a', '#1a2a1a', '#0a140a']), acc: [['greybeard', { c: ['#3a3430', '#1a1410'] }], ['basket', { c: ['#8a5a2a', '#5a3a1a', '#c08a4a'], box: '#e04040' }]], skin: SKINS.fair, gourd: '#c89a48', stance: 'clasp' })],
  ['樵夫', '中等・扛斧', civ({ gown: '#7a5a3a', coat: '#5a4a30', short: true, legs: ['#a89878', '#7a6a50', '#4a3a2a'], head: HEAD.wrap(BLK, ['#5a6a3a', '#3a4a24']), acc: [['beard', { c: ['#2a2420', '#141210'] }]], skin: SKINS.tan, blade: AXE, stance: 'shoulder', walk: 'shoulder' })],
  ['漁夫', '中等・釣竿', civ({ gown: '#4a6a7a', coat: '#6a7a6a', short: true, legs: ['#c8c0a8', '#a89878', '#6a5a48'], head: HEAD.straw(BLK), skin: SKINS.tan, stance: 'pole', walk: 'pole' })],
  ['獵戶', '精壯・皮裘', civ({ gown: '#6a4a2a', coat: '#8a6a4a', short: true, legs: ['#5a4a3a', '#3a2a1e', '#24180e'], head: [['cap', { c: BLK }], ['topknot', { c: [BLK[0], BLK[1]] }]], acc: [['furcollar', { c: ['#c8a878', '#8a6a4a', '#5a3a24'] }], ['moustache', { c: '#2a2018' }]], skin: SKINS.tan, geo: kid(1, 1, 1), blade: SPEAR, stance: 'hold', walk: 'swing' })],
  // ---- tall and lean
  ['瘦高賬房', '瘦高・竹竿', civ({ gown: '#5a5a6a', coat: '#4a4a58', trim: '#c8c8d0', head: HEAD.scholar(BLK, ['#2a2a30', '#141418', '#0a0a0e']), acc: [['moustache', { c: '#1a1414' }]], skin: SKINS.fair, geo: kid(4, 6, -3), stance: 'scroll' })],
  ['高個道士', '高瘦・拂塵', civ({ gown: '#e8e8e0', coat: '#5a6a8a', trim: '#2a3a5a', sash: '#2a3a5a', hair: GREYH, head: [['cap', { c: GREYH }], ['topknot', { c: [GREYH[0], GREYH[1]] }], ['taoguan', { c: ['#e8d8a0', '#8a7a4a'] }]], acc: [['longbeard', { c: ['#e8e8ec', '#a8a8b0'] }]], skin: SKINS.fair, geo: kid(3, 5, -2), blade: WHISK, stance: 'hold' })],
  ['長腿遊俠', '高瘦・佩劍', civ({ gown: '#2a2a3a', coat: '#3a3a4e', trim: '#c8ccd4', sash: '#8a2a2a', head: [['cap', { c: BLK }], ['ponytail', { c: BLK, len: 12, ribbon: '#8a2a2a' }]], skin: SKINS.fair, geo: kid(3, 5, -1), blade: SWORD('#8a2a2a'), stance: 'hilt' })],
  // ---- broad and muscular
  ['鐵匠', '魁梧・寬肩', civ({ gown: '#6a5a48', coat: '#5a4a3a', short: true, legs: ['#8a7a6a', '#5a4a3a', '#3a2a1e'], head: HEAD.wrap(BLK, ['#a02020', '#6a1010']), acc: [['beard', { c: ['#2a2420', '#141210'] }]], skin: SKINS.tan, geo: kid(1, 1, 4), apron: '#3a2a1e', blade: HAMMER, stance: 'hammer' })],
  ['鏢師', '魁梧・長槍', civ({ gown: '#8a2a2a', coat: '#5a4a3a', short: true, legs: ['#3a3a44', '#2a2a34', '#1a1a24'], head: [['cap', { c: BLK }], ['headband', { c: ['#d8a838', '#8a6a20'], len: 6 }]], acc: [['moustache', { c: '#2a2018' }]], skin: SKINS.warm, geo: kid(2, 2, 3), blade: SPEAR, stance: 'hold', walk: 'swing' })],
  ['衙役', '中等・官差', civ({ gown: '#1a1a24', coat: '#a02a2a', trim: '#e8c868', sash: '#e8c868', short: true, legs: ['#3a3a44', '#2a2a34', '#1a1a24'], head: [['cap', { c: BLK }], ['butou', { c: ['#141418', '#c02020'] }]], skin: SKINS.warm, geo: kid(1, 1, 1), blade: RULER, stance: 'hold' })],
  ['城門守衛', '高壯・鐵甲', civ({ gown: '#2a2a34', coat: '#7a2a2a', armour: true, metal: IRON, legs: ['#5a606a', '#3a3e48', '#24262e'], wraps: '#9aa0aa', head: [['cap', { c: BLK }], ['zhouhelm', { c: ['#d8dce4', '#9aa0aa', '#5a606a', '#c02020'] }]], skin: SKINS.warm, geo: kid(2, 2, 2), blade: SPEAR, stance: 'hold', walk: 'swing' })],
  ['將軍', '高大・金甲', civ({ gown: '#3a1a1a', coat: '#a01a1a', armour: true, metal: GOLD, legs: ['#9a7020', '#6a4a14', '#3a2a0a'], wraps: '#ffe080', head: [['cap', { c: BLK }], ['zhouhelm', { c: ['#ffe080', '#d8a838', '#8a6a20', '#e02020'] }]], acc: [['beard', { c: ['#2a2420', '#141210'] }]], skin: SKINS.warm, geo: kid(3, 3, 4), blade: SWORD('#e02020'), stance: 'hilt' })],
  ['搬運力士', '粗壯・抱臂', civ({ gown: '#8a6a4a', coat: '#6a5038', short: true, legs: ['#4a4a5a', '#34344a', '#1a1a2a'], head: HEAD.monk(), acc: [['beard', { c: ['#2a2420', '#141210'] }]], skin: SKINS.tan, geo: kid(1, 0, 5), stance: 'fold' })],
  // ---- elders
  ['駝背老翁', '駝背・拄杖', civ({ hair: GREYH, gown: '#6a5a4a', coat: '#8a7a6a', head: HEAD.knot(GREYH), acc: [['longbeard', { c: ['#e8e8ec', '#a8a8b0'] }]], geo: kid(-2, -2, 0), stoop: 2, stance: 'cane', walk: 'cane' })],
  ['小老太', '矮小・老婆婆', civ({ hair: WHITEH, gown: '#5a4a6a', coat: '#4a3a5a', trim: '#c8b8e0', head: [['cap', { c: WHITEH }], ['bun', { c: WHITEH }], ['hairpin', { c: ['#c8a040', '#40a080'] }]], skin: SKINS.fair, geo: kid(-5, -5, -1), stoop: 2, stance: 'cane', walk: 'cane' })],
  ['白髮長老', '高・長髮白鬚', civ({ hair: WHITEH, gown: '#d8d8d0', coat: '#8a8a94', trim: '#5a5a64', sash: '#5a5a64', head: [['longhair', { c: WHITEH, len: 16 }], ['cap', { c: WHITEH }]], acc: [['longbeard', { c: ['#ffffff', '#c8c8d0'] }]], skin: SKINS.fair, geo: kid(2, 2, 0), blade: STAFF, stance: 'hold' })],
  ['老學究', '微駝・書卷', civ({ hair: GREYH, gown: '#4a5a6a', coat: '#3a4a5a', trim: '#e8e4d8', head: HEAD.scholar(GREYH, ['#2a2a30', '#141418', '#0a0a0e']), acc: [['greybeard', { c: ['#c8c8d0', '#8a8a92'] }]], skin: SKINS.fair, geo: kid(0, -1, -1), stoop: 1, stance: 'scroll' })],
  ['賣花婆婆', '矮・挎籃', civ({ hair: GREYH, gown: '#7a5a4a', coat: '#5a4a3a', trim: '#e8d8c0', head: HEAD.wrap(GREYH, ['#4a6a8a', '#2a4a6a']), skin: SKINS.warm, geo: kid(-3, -3, 0), stoop: 1, stance: 'basket' })],
  // ---- striking silhouettes
  ['巨漢山賊', '巨人・最高', civ({ gown: '#4a3a2a', coat: '#6a5040', short: true, legs: ['#4a3a2a', '#2a2018', '#1a120a'], head: [['cap', { c: BLK }], ['topknot', { c: [BLK[0], BLK[1]] }]], acc: [['furcollar', { c: ['#8a6a4a', '#5a3a24', '#2a1a10'] }], ['beard', { c: ['#1a1210', '#0a0806'] }], ['scar', { c: '#c04848' }]], skin: SKINS.tan, geo: kid(5, 7, 6), blade: CLUB, stance: 'shoulder', walk: 'shoulder' })],
  ['魁梧武僧', '巨碩・禪杖', civ({ gown: '#d8902a', coat: '#a8281e', trim: '#ffd060', sash: '#a8281e', head: HEAD.monk(), acc: [['beads', { c: ['#3a1a10', '#6a3a1a', '#e0c060'] }], ['beard', { c: ['#2a2420', '#141210'] }]], skin: SKINS.tan, geo: kid(4, 3, 5), belly: 3, kasaya: '#a8281e', blade: { len: 7, shaft: 34, w: 3, square: true, edge: '#fff0c0', body: '#6a4a2a', guard: '#d8a838', gw: 3, hilt: 12, grip: '#6a4a2a', rings: '#ffe080' }, stance: 'hold' })],
  ['婀娜舞姬', '修長・襦裙', civ({ gown: '#f8e0e8', coat: '#e87aa0', ruqun: true, skirt: '#d84a7a', trim: '#ffe080', sash: '#ffe080', head: HEAD.lady(BLK, '#ffd060', ['#ff5a7a', '#ffffff']), skin: SKINS.fair, geo: kid(2, 4, -3), blade: FANB('#ff9ac0'), stance: 'fan', walk: 'fan' })],
  ['貴婦', '高挑・華服', civ({ gown: '#6a3a8a', coat: '#4a2a6a', ruqun: true, skirt: '#8a4ab0', trim: '#ffe080', sash: '#ffe080', head: [['longhair', { c: BLK, len: 12 }], ['cap', { c: BLK }], ['bun', { c: BLK }], ['crown', { c: ['#ffe080', '#d8a838', '#8a6a20'] }], ['lips', { c: '#d0303a' }]], skin: SKINS.fair, geo: kid(1, 2, -1), stance: 'clasp' })],
  ['官老爺', '肥・官服', civ({ gown: '#8a1a2a', coat: '#6a1420', trim: '#ffe080', sash: '#e8d8a0', head: [['cap', { c: BLK }], ['wusha', { c: ['#141418', '#3a3a48'] }]], acc: [['moustache', { c: '#1a1414' }], ['goatee', { c: ['#2a2420', '#141210'] }]], skin: SKINS.fair, geo: kid(1, 0, 3), belly: 5, badge: '#e8c050', stance: 'behind' })],
  ['師爺', '瘦・八字鬍', civ({ gown: '#3a4a3a', coat: '#2a3a2a', trim: '#c8d0b8', head: HEAD.scholar(BLK, ['#141418', '#0a0a0e', '#050508']), acc: [['moustache', { c: '#1a1414' }], ['goatee', { c: ['#2a2420', '#141210'] }]], skin: SKINS.warm, geo: kid(1, 2, -3), blade: { ...FANB('#e8e4d8'), len: 8 }, stance: 'fan' })],
  ['尼姑', '中等・頭巾', civ({ gown: '#9a9aa4', coat: '#7a7a84', trim: '#ffffff', head: [['cap', { c: ['#f4f4f8', '#d8d8e0', '#b8b8c0'] }], ['kerchief', { c: ['#f4f4f8', '#c8c8d0'] }]], acc: [['beads', { c: ['#a02020', '#c83030', '#ffd060'] }]], skin: SKINS.fair, geo: kid(0, 0, -1), stance: 'pray' })],
  ['胡商', '壯碩・纏頭', civ({ gown: '#3a7a8a', coat: '#c8a028', trim: '#ffe080', sash: '#a02a2a', head: [['cap', { c: HAIR.brown }], ['turban', { c: ['#ffffff', '#e8e4d8', '#a8a498', '#e02a2a'] }]], acc: [['beard', { c: ['#4a3a2a', '#2a1a10'] }]], skin: SKINS.tan, geo: kid(1, 0, 2), belly: 3, bundle: '#8a2a5a', stance: 'clasp' })],
  ['說書人', '中等・醒木摺扇', civ({ gown: '#8a9aac', coat: '#6a7a8c', trim: '#4a5a6c', sash: '#4a5a6c', head: HEAD.scholar(BLK, ['#2a2a30', '#141418', '#0a0a0e']), acc: [['goatee', { c: ['#2a2220', '#141210'] }], ['moustache', { c: '#2a2220' }]], skin: SKINS.fair, geo: kid(0, 0, 1), belly: 2, blade: { ...FANB('#f2ead6'), rim: '#d8a838' }, stance: 'fan' })],
  ['乞丐', '佝僂・破衣', civ({ gown: '#6a6050', coat: '#5a5040', short: true, legs: ['#7a7060', '#5a5040', '#3a3428'], wraps: '#8a7a5a', head: [['bald', { c: ['#e0a878', '#b07448', '#7a4628'] }], ['wisps', { c: ['#4a4a4a', '#2a2a2a'] }]], acc: [['moustache', { c: '#3a3028' }]], skin: SKINS.tan, geo: kid(-1, -1, -1), stoop: 2, stance: 'cane', walk: 'cane' })],
  ['醉漢', '微胖・酒葫蘆', civ({ gown: '#7a3a3a', coat: '#5a3a2a', trim: '#e8c8a8', head: [['cap', { c: BLK }], ['topknot', { c: [BLK[0], BLK[1]] }]], acc: [['blush', { c: '#ff5a4a' }], ['moustache', { c: '#2a2018' }]], skin: SKINS.warm, geo: kid(0, -1, 2), belly: 3, gourd: '#d8a848', stance: 'fidget', seed: 5 })],
  ['俠女', '修長・佩劍', civ({ gown: '#eef2f6', coat: '#4a6a8a', trim: '#4a6a8a', sash: '#4a6a8a', head: [['cap', { c: BLK }], ['ponytail', { c: BLK, len: 13, ribbon: '#a8c4dc' }]], acc: [['lips', { c: '#c84a5a' }]], skin: SKINS.fair, geo: kid(1, 3, -2), blade: SWORD('#a8c4dc'), stance: 'hilt' })],
];
// common folk wear no cape: plain cloth, sleeves rolled up on the workers, straw sandals; capes and coats only on the
// rich, officials, the noblewoman, the general, wandering 俠客, the elder master and the foreign merchant
const NOCAPE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 28, 29, 30, 33, 34, 35, 37, 38, 39, 41, 44, 45, 47, 48, 49];
const BARE = [2, 6, 8, 10, 14, 15, 16, 22, 23, 24, 28, 29, 33, 39, 48], SANDAL = [2, 6, 9, 14, 15, 16, 22, 23, 48];
L.forEach(([, , sp], i) => { const n = i + 1, V = sp.civil; if (NOCAPE.includes(n)) V.nocape = true; if (BARE.includes(n)) V.bare = true; if (SANDAL.includes(n)) { V.sandal = true; V.shoe = '#c8a868'; } });
L[47][2].civil.rags = '#8a7a5a';
// every one is drawn from a hand-drawn sheet (folk.js: ansimuz's Gothicvania Town NPCs re-dressed, CC0; the looks in
// tools/folk_npcs.py); the code-drawn spec above stays as the fallback and for the gallery's numbers and gait labels
const LOOK = [null, 'boy2', 'cowherd', 'girl', 'pageboy', 'novice2', 'rogue', 'teapicker', 'apprentice', 'herbboy', 'cook',
  'shopkeep', 'merchant', 'villager', 'bunseller', 'farmer', 'porter', 'waiter', 'umbrella', 'scholar', 'seer',
  'herbalist', 'woodcutter', 'fisher', 'hunter', 'clerk', 'taoist', 'xia', 'smith', 'escort', 'yayi',
  'guard', 'general', 'strongman', 'oldman', 'oldwoman', 'elderm', 'oldscholar', 'flowerwoman', 'bandit', 'monk',
  'dancer', 'noble', 'official', 'advisor', 'nun', 'hushang', 'storyteller', 'beggar', 'drunk', 'xianv'];
L.forEach(([, , sp], i) => { sp.sprite = LOOK[i + 1]; });
// each one's walk (render.js drawCivil with OPT.walkVariety): [speed px/s, stride, bob px, 's' a bob each step | 'h' every
// other step, style]. Styles: bob, sway (a waddle), stagger, nod (the head dips, the body stays), march (stiff, arms
// still), glide (no bob). The cycle covers stride*14/3 px of ground so the feet keep pace.
const GAIT = {
  1: [30, 2, 2, 's', 'bob'], 2: [27, 3, 1, 's', 'bob'], 3: [30, 2, 2, 's', 'bob'], 4: [28, 2, 1, 's', 'bob'], 5: [20, 2, 0, 's', 'glide'],
  6: [31, 3, 2, 's', 'bob'], 7: [22, 3, 1, 'h', 'bob'], 8: [28, 3, 1, 's', 'bob'], 9: [24, 3, 1, 's', 'bob'], 10: [14, 2, 1, 'h', 'sway'],
  11: [13, 2, 1, 'h', 'sway'], 12: [13, 2, 0, 'h', 'sway'], 13: [17, 2, 1, 'h', 'sway'], 14: [22, 3, 1, 's', 'bob'], 15: [23, 3, 1, 's', 'bob'],
  16: [29, 3, 1, 's', 'bob'], 17: [29, 3, 1, 's', 'bob'], 18: [17, 2, 0, 's', 'glide'], 19: [20, 3, 1, 'h', 'bob'], 20: [14, 2, 1, 's', 'nod'],
  21: [21, 3, 1, 's', 'bob'], 22: [22, 4, 1, 's', 'bob'], 23: [21, 3, 1, 'h', 'bob'], 24: [29, 4, 1, 's', 'bob'], 25: [22, 4, 1, 'h', 'bob'],
  26: [17, 3, 0, 's', 'glide'], 27: [29, 4, 0, 's', 'glide'], 28: [17, 3, 1, 'h', 'bob'], 29: [21, 3, 0, 's', 'march'], 30: [22, 3, 0, 's', 'march'],
  31: [20, 3, 0, 's', 'march'], 32: [16, 3, 0, 's', 'march'], 33: [15, 3, 2, 'h', 'bob'], 34: [11, 2, 1, 's', 'nod'], 35: [11, 2, 1, 's', 'nod'],
  36: [13, 3, 0, 's', 'glide'], 37: [13, 2, 1, 's', 'nod'], 38: [13, 2, 1, 'h', 'bob'], 39: [16, 4, 2, 'h', 'sway'], 40: [17, 3, 0, 's', 'glide'],
  41: [19, 3, 0, 's', 'glide'], 42: [14, 2, 0, 's', 'glide'], 43: [13, 2, 0, 'h', 'sway'], 44: [20, 3, 1, 'h', 'bob'], 45: [17, 2, 0, 's', 'glide'],
  46: [19, 3, 1, 'h', 'sway'], 47: [20, 3, 1, 's', 'bob'], 48: [11, 2, 1, 's', 'nod'], 49: [15, 3, 2, 's', 'stagger'], 50: [29, 4, 0, 's', 'glide'],
};
const STYLE = { sway: '搖擺', stagger: '踉蹌', nod: '點頭', march: '正步', glide: '飄然' };
L.forEach(([, , sp], i) => { const [speed, stride, amp, rate, style] = GAIT[i + 1];
  const label = (speed < 16 ? '慢' : speed < 26 ? '中' : '快') + '・' + (STYLE[style] || (amp === 0 ? '不晃' : amp === 1 ? (rate === 'h' ? '緩晃' : '小晃') : '大晃'));
  sp.civil.gait = { speed, stride, amp, rate, style, period: Math.round(stride * 14 / 3), label }; });
export const CANDIDATES = L.map(([role, build, spec], i) => ({ n: i + 1, role, build, spec, h: spec.sprite ? FOLK[spec.sprite].tall : 43 + ((spec.civil.geo || {}).t || 0) + ((spec.civil.geo || {}).l || 0) }));
