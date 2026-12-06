// The world of 龍門: six settlements, five roads and five towers (上下爬塔). Each map is data: its look (a theme of recoloured
// pack backdrops and code-drawn scenery), its width, the ground line, buildings, props, folk, enemies and its boss.
import { GROUND } from './util.js';

// ---- looks. sky / layers: pack images recoloured onto ramps (dark -> light); par: parallax; y: top on screen
const ROOF = {
  grey: { tiles: ['#262a36', '#434a5c', '#69728a'], ridge: '#1c1f28', posts: '#8a2a20' },
  greyDay: { tiles: ['#30343e', '#545c6c', '#7e8698'], ridge: '#23262e', posts: '#a03024' },
  thatch: { tiles: ['#5a3e22', '#9a7238', '#c49a58'], thatch: true },
  warm: { tiles: ['#3a2a26', '#5e4640', '#86685c'], ridge: '#2a1c18', posts: '#9a2a1e' },
  night: { tiles: ['#0c0e16', '#181c28', '#2a3042'], ridge: '#08090e', posts: '#4a1a18' },
  snow: { tiles: ['#2a2e3a', '#454c5e', '#6a7286'], ridge: '#1e212a', posts: '#8a2a20', snow: '#e4ecf8' },
  jade: { tiles: ['#0e2a24', '#1c4a3c', '#3a7a5e'], ridge: '#0a1a16', posts: '#8a1c18', pearl: '#e8c040' },
  gold: { tiles: ['#6a4a10', '#a8801c', '#e0b840'], ridge: '#4a3008', posts: '#9a1c18', pearl: '#ffe070' },
  dusk: { tiles: ['#241c1e', '#3e3234', '#5e4c4a'], ridge: '#1a1214', posts: '#7a2a1e' },
  dark: { tiles: ['#0a0808', '#161214', '#262022'], ridge: '#050404', posts: '#3a1210' },
};
export const THEMES = {
  dawn: { // the fishing village at dawn
    sky: { img: 'skyClouds', stops: ['#2a1e3a', '#9a4a6a', '#f09a78', '#ffe6c0'], y: -36, gain: 1.15 },
    layers: [{ img: 'mdFar', stops: ['#4a3050', '#8a5a78', '#c88a98'], y: 18, par: 0.04, gain: 1.4 }],
    sea: { y: 128, cols: ['#3a3460', '#6a5a8a', '#d89a90', '#ffe0b0'], sun: [250, 112] },
    ground: ['sand', ['#7a5a4a', '#b8906c', '#e0c09a', '#f0d8b8']], walls: ['#24181e', '#6e4e46', '#c09078', '#f0d4bc'], roof: ROOF.thatch, roof2: ROOF.warm,
    props: ['#2a1a1c', '#6a4a40', '#b88870', '#f0d0b0'], tree: ['#1e1a24', '#4a4048', '#8a7468', '#d8b090'], weather: 'gulls', light: 'dawn', npcTint: null,
  },
  morning: { // the mountain village
    sky: { img: 'skyClouds', stops: ['#3a5a8a', '#7aa0cc', '#cfe2f4', '#ffffff'], y: -50, gain: 1.1 },
    layers: [
      { img: 'mdFar', stops: ['#4e6684', '#6e88a8', '#9ab2cc'], y: 10, par: 0.04, gain: 1.5 },
      { img: 'mdMtn', stops: ['#2e4a52', '#4a6a66', '#7a9a84'], y: 40, par: 0.12, gain: 1.5 },
      { img: 'mdTrees', stops: ['#163024', '#244a32', '#3e6e44'], y: 64, par: 0.3, gain: 1.5 },
    ],
    ground: ['grass', ['#4a3a28', '#7a6040', '#a08458', '#5a8a3a']], walls: ['#221e1c', '#665646', '#b4a084', '#e8dcc6'], roof: ROOF.greyDay, roof2: ROOF.thatch,
    props: ['#1e1814', '#5a4a3a', '#a08a6a', '#e0d4b8'], tree: ['#0e1a10', '#24402a', '#4a7a44', '#a8c87a'], weather: 'leaves', light: 'day',
  },
  market: { // the market town on a bright afternoon
    sky: { img: 'skyClouds', stops: ['#4a6aa0', '#94b4dc', '#f4ead4', '#ffffff'], y: -44, gain: 1.15 },
    layers: [{ img: 'mdMtn', stops: ['#6a7a8e', '#8a9aac', '#b4c0cc'], y: 46, par: 0.08, gain: 1.4 }, { pagodas: true, col: '#7a8494', y: 132, par: 0.15 }],
    ground: ['stone', ['#4a3e38', '#8a7868', '#b8a690', '#d8c8b0']], walls: ['#2a201c', '#765c48', '#c8a886', '#f4e4c8'], roof: ROOF.greyDay, roof2: ROOF.warm,
    props: ['#2a201a', '#6a5440', '#b09070', '#ecdcc0'], tree: ['#142014', '#2e4a2a', '#5a8a44', '#c0d88a'], weather: 'none', light: 'day',
  },
  rain: { // the canal town, a rainy night
    sky: { img: 'skyMoon', stops: ['#03050c', '#0e1628', '#2c3c5c', '#5a6c90'], y: -20, gain: 1.6 },
    layers: [{ img: 'crags', stops: ['#05080e', '#0c1220', '#1c2840'], y: 70, par: 0.06, gain: 1.6 }, { roofline: true, col: '#0a0f1a', lit: '#e0a050', y: 112, par: 0.2 }],
    canal: true, ground: ['stone', ['#0c111c', '#1e2838', '#34425a', '#55688a']], walls: ['#05070c', '#182030', '#36465e', '#7686a6'], roof: ROOF.night, roof2: ROOF.night,
    props: ['#04060a', '#141c2a', '#34445c', '#7a8aa8'], tree: ['#030508', '#0c141c', '#1c2c36', '#3a5462'], weather: 'rain', light: 'night', warm: [255, 190, 110], npcTint: ['#0a1428', 0.32],
  },
  dusk: { // the frontier town at dusk
    sky: { img: 'rpBack', stops: ['#3a1a2a', '#9a4a3c', '#f09a50', '#ffe0a0'], y: -24, gain: 1.15, scale: 1 },
    layers: [
      { img: 'rpMid', stops: ['#2a1418', '#5e3024', '#9a5a3a'], y: 0, par: 0.08, gain: 1.4 },
      { img: 'rpNear', stops: ['#1a0c10', '#381c18', '#683a2a'], y: 26, par: 0.2, gain: 1.4 },
    ],
    ground: ['sand', ['#5a3a2a', '#a07048', '#c89a6a', '#e4bc88']], walls: ['#24160e', '#6e4a30', '#c08a58', '#eac48e'], roof: ROOF.dusk, roof2: ROOF.dusk,
    props: ['#20140e', '#5e3e2a', '#a8784e', '#e8c08a'], tree: ['#1a100c', '#3a2418', '#6a4a2a', '#b08a52'], weather: 'dust', light: 'dusk', npcTint: ['#ff8040', 0.12],
  },
  snow: { // the snow village
    sky: { img: 'skyClouds', stops: ['#4a5a7a', '#8a9ab8', '#d4dcea', '#ffffff'], y: -40, gain: 1.1 },
    layers: [
      { img: 'mdFar', stops: ['#7a8aa6', '#a6b4ca', '#e4ecf6'], y: 14, par: 0.04, gain: 1.4 },
      { img: 'mdMtn', stops: ['#5a6a86', '#8a9ab4', '#dce6f2'], y: 46, par: 0.12, gain: 1.5 },
      { img: 'mdTrees', stops: ['#2a3444', '#4a5a6e', '#a8b8cc'], y: 70, par: 0.3, gain: 1.5 },
    ],
    ground: ['snow', ['#7a8cac', '#c4d0e4', '#eef4ff', '#ffffff']], walls: ['#1c202c', '#565e70', '#a4acbe', '#e4e8f2'], roof: ROOF.snow, roof2: ROOF.snow,
    props: ['#1c202c', '#545c6e', '#a0aabc', '#eef2f8'], tree: ['#141820', '#3a4454', '#8a9ab0', '#eef4ff'], weather: 'snow', light: 'snow', npcTint: ['#b8c8ff', 0.1],
  },
  festival: { // the capital on the night of the lantern festival
    sky: { img: 'skyMoon', stops: ['#04040e', '#16143a', '#3e3270', '#e8dcff'], y: -10, gain: 1.55 },
    layers: [{ palace: true, y: 64, par: 0.1 }],
    ground: ['stone', ['#161014', '#342a2c', '#54464a', '#7a6a6a']], walls: ['#0c080c', '#32242a', '#7e6050', '#e0c098'], roof: ROOF.jade, roof2: ROOF.night,
    props: ['#0c080c', '#30242a', '#7a5e50', '#dcc098'], tree: ['#06060c', '#141428', '#2a3048', '#5a6488'], weather: 'festival', light: 'night', warm: [255, 200, 120], npcTint: ['#301838', 0.22],
  },
  storm: { // the bandit stronghold under a storm
    sky: { img: 'skyMoon', stops: ['#020204', '#120c12', '#36262e', '#86687a'], y: -20, gain: 1.5 },
    layers: [{ img: 'crags', stops: ['#030204', '#0c080c', '#20161c'], y: 60, par: 0.06, gain: 1.6 }, { img: 'graves', stops: ['#040306', '#0e0a10', '#20181e'], y: 96, par: 0.2, gain: 1.4 }],
    ground: ['dirt', ['#0e0a0a', '#241a18', '#3e2e28', '#4a3a30']], walls: ['#060404', '#1e1614', '#4a3a32', '#8a7060'], roof: ROOF.dark, roof2: ROOF.dark,
    props: ['#060404', '#1e1614', '#4a3a32', '#8a7060'], tree: ['#030202', '#0c0808', '#1e1614', '#3a2c26'], weather: 'storm', light: 'night', warm: [255, 160, 80], npcTint: ['#200810', 0.25],
  },
  // roads
  coast: {
    sky: { img: 'skyClouds', stops: ['#3a3a6a', '#c07a7a', '#ffc890', '#fff2d8'], y: -40, gain: 1.15 },
    layers: [
      { img: 'mdFar', stops: ['#5a4a6a', '#8a6a80', '#c09aa0'], y: 18, par: 0.04, gain: 1.4 },
      { img: 'mdMtn', stops: ['#3a4a50', '#5a6a62', '#8a9a7e'], y: 44, par: 0.12, gain: 1.5 },
      { img: 'mdTrees', stops: ['#1a2e1e', '#2a4a2c', '#4a7442'], y: 66, par: 0.3, gain: 1.5 },
    ],
    ground: ['grass', ['#4a3a2a', '#7a6248', '#a0865e', '#6a9a44']], props: ['#2a201a', '#6a5440', '#b09070', '#ecdcc0'], tree: ['#142014', '#2e4a2a', '#5a8a44', '#c0d88a'], weather: 'leaves', light: 'dawn',
  },
  pass: {
    sky: { img: 'skyClouds', stops: ['#4a6a96', '#8aaed6', '#e0eef8', '#ffffff'], y: -50, gain: 1.1 },
    layers: [
      { img: 'mdFar', stops: ['#5a7290', '#7a94b2', '#a6bcd4'], y: 0, par: 0.04, gain: 1.5 },
      { img: 'crags', stops: ['#2a3a44', '#4a5e66', '#7a9090'], y: 40, par: 0.1, gain: 1.8 },
      { img: 'mdTrees', stops: ['#122a1e', '#20402c', '#3a6440'], y: 72, par: 0.3, gain: 1.5 },
    ],
    ground: ['dirt', ['#3a3028', '#6a5a48', '#94806a', '#5a7a3a']], props: ['#1e1814', '#5a4a3a', '#a08a6a', '#e0d4b8'], tree: ['#0e1a10', '#24402a', '#4a7a44', '#a8c87a'], weather: 'none', light: 'day',
  },
  river: {
    sky: { img: 'skyClouds', stops: ['#3a2a4a', '#b0605a', '#f4b070', '#fff0c8'], y: -40, gain: 1.15 },
    layers: [{ img: 'mdMtn', stops: ['#4a3a4e', '#7a5a62', '#b08a7a'], y: 40, par: 0.08, gain: 1.4 }],
    sea: { y: 140, cols: ['#2a2a44', '#5a4a62', '#c08a70', '#ffd8a0'], sun: [300, 120], river: true },
    ground: ['grass', ['#3e2e22', '#6e5438', '#94784e', '#7a8a3a']], props: ['#2a1a14', '#6a4a36', '#b08060', '#f0d0a8'], tree: ['#1a1a10', '#3a4020', '#6a7a34', '#c0c070'], weather: 'leaves', light: 'dusk',
  },
  desert: {
    sky: { img: 'rpBack', stops: ['#2a1a30', '#8a4a4a', '#e0905a', '#ffd8a0'], y: -24, gain: 1.15 },
    layers: [{ img: 'rpMid', stops: ['#2a1418', '#5e3024', '#9a5a3a'], y: 6, par: 0.08, gain: 1.4 }, { img: 'rpNear', stops: ['#1a0c10', '#381c18', '#683a2a'], y: 34, par: 0.22, gain: 1.4 }],
    ground: ['sand', ['#5a3a2a', '#9a6a46', '#c49668', '#e0b884']], props: ['#20140e', '#5e3e2a', '#a8784e', '#e8c08a'], tree: ['#1a100c', '#3a2418', '#6a4a2a', '#b08a52'], weather: 'dust', light: 'dusk',
  },
  snowpass: {
    sky: { img: 'skyClouds', stops: ['#3a4660', '#6a7a98', '#b4c0d4', '#eef2f8'], y: -40, gain: 1.05 },
    layers: [
      { img: 'mdFar', stops: ['#6a7a96', '#96a4bc', '#d8e2ee'], y: 6, par: 0.04, gain: 1.4 },
      { img: 'crags', stops: ['#4a5670', '#7a88a2', '#d4dcea'], y: 40, par: 0.1, gain: 1.8 },
      { img: 'mdTrees', stops: ['#222c3a', '#3e4a5c', '#94a4ba'], y: 74, par: 0.3, gain: 1.5 },
    ],
    ground: ['snow', ['#7082a2', '#bccae0', '#eaf0fa', '#ffffff']], props: ['#1c202c', '#545c6e', '#a0aabc', '#eef2f8'], tree: ['#141820', '#3a4454', '#8a9ab0', '#eef4ff'], weather: 'blizzard', light: 'snow',
  },
  highway: {
    sky: { img: 'skyMoon', stops: ['#04050e', '#141a36', '#38427a', '#c8d4ff'], y: -14, gain: 1.6 },
    layers: [{ img: 'mdMtn', stops: ['#060812', '#0e1426', '#1e2a46'], y: 44, par: 0.08, gain: 1.6 }, { img: 'mdTrees', stops: ['#03050a', '#080e18', '#142030'], y: 74, par: 0.25, gain: 1.6 }],
    ground: ['stone', ['#0c0e16', '#1e222e', '#323848', '#4a5266']], props: ['#04060a', '#141c2a', '#34445c', '#7a8aa8'], tree: ['#030508', '#0c141c', '#1c2c36', '#3a5462'], weather: 'fireflies', light: 'night', warm: [255, 200, 120], npcTint: ['#0a1428', 0.25],
  },
  ridge: {
    sky: { img: 'skyMoon', stops: ['#020305', '#081016', '#1a2a30', '#5a7a80'], y: -20, gain: 1.6 },
    layers: [
      { img: 'foBack', stops: ['#03080c', '#0b1c24', '#26464e'], y: 24, par: 0.12, gain: 1.3 },
      { img: 'foMid', stops: ['#020509', '#071219', '#173038'], y: 24, par: 0.28, gain: 1.3 },
      { img: 'foFront', stops: ['#000102', '#02060a', '#0c1a20'], y: 24, par: 0.5, gain: 1.3 },
    ],
    ground: ['dirt', ['#06080a', '#141a1c', '#24302e', '#2a3a30']], props: ['#04060a', '#101820', '#2a3a44', '#5a7078'], tree: ['#020304', '#081014', '#16262c', '#2c4a50'], weather: 'fog', light: 'night', npcTint: ['#061018', 0.3],
  },
};

// themes added for 龍門
THEMES.bamboo = { ...THEMES.coast, tree: ['#0e1a10', '#24402a', '#4a7a44', '#a8c87a'], weather: 'leaves', light: 'day',
  sky: { img: 'skyClouds', stops: ['#3a5a6a', '#7aa0a8', '#cfe2dc', '#ffffff'], y: -50, gain: 1.1 } };
THEMES.lake = { ...THEMES.river, walls: THEMES.market.walls, roof: ROOF.greyDay, roof2: ROOF.warm, sea: { y: 120, cols: ['#2a3a5a', '#4a6a8a', '#9ab8d0', '#e8f4ff'], sun: [260, 100] }, light: 'day', weather: 'none',
  sky: { img: 'skyClouds', stops: ['#4a6a8a', '#8aaac8', '#dce8f4', '#ffffff'], y: -44, gain: 1.1 } };

// ---- the maps
// building kinds: hut, hall, shop, cottage. use: inn | shop | smith | gamble. Towers are kind 'tower' (tower.js builds them).
const T = (id, o) => ({ id, kind: 'town', ...o });
const RD = (id, o) => ({ id, kind: 'road', ...o });
const TW = (id, o) => ({ id, kind: 'tower', ...o });
export const MAPS = {
  longmen: T('longmen', { name: '龍門村', sub: '龍門刀莊・秋夜過後', ch: 1, lv: 2, theme: 'morning', music: 'mountain', w: 1900, left: null, right: 'r_bamboo', start: 300, rest: 560,
    props: [
      { t: 'gateTower', x: 20, text: '龍門刀莊' }, { t: 'flag', x: 250, col: '#24262e', text: '封' },
      { t: 'paifang', x: 420, text: '龍門村' }, { t: 'house', kind: 'hall', x: 500, roof: 'roof', sign: '悅來客棧', use: 'inn' }, { t: 'well', x: 760 },
      { t: 'house', kind: 'cottage', x: 830, roof: 'roof2', sign: '雜貨', use: 'shop' }, { t: 'tree', x: 1080 },
      { t: 'house', kind: 'shop', x: 1150, roof: 'roof', sign: '龍門刀坊', use: 'smith' }, { t: 'cart', x: 1420 }, { t: 'house', kind: 'hut', x: 1480, roof: 'roof2' },
      { t: 'flag', x: 1700, col: '#e8dcc0', text: '鞠' }, { t: 'sign', x: 1800, text: '往聽雨樓' },
    ],
    npcs: [{ id: 'innkeeper', hero: 'f_zhanggui', name: '掌櫃', door: true }, { id: 'shopkeeper', hero: 'f_xiaofan', name: '小販', door: true }, { id: 'smith', hero: 'f_abo', name: '阿伯', door: true },
      { id: 'xiaohu', hero: 'f_xiaohu', name: '小虎', x: 1640 }, { id: 'alian', hero: 'f_alian', name: '阿蓮', x: 1760, face: -1 }, { id: 'dashen', hero: 'f_dashen', name: '大嬸', x: 720 }],
    pool: ['louluo', 'biaoshou'], foes: [],
    event: { boss: 'heixiong1', x: 1300, flag: 'boss1' } }),
  r_bamboo: RD('r_bamboo', { name: '竹林', sub: '竹影搖風', ch: 2, lv: 3, theme: 'bamboo', music: 'road1', w: 2400, left: 'longmen', right: 'tingyu',
    props: [{ t: 'bamboo', x: 200 }, { t: 'bamboo', x: 240, seed: 2, h: 150 }, { t: 'bamboo', x: 520, seed: 3 }, { t: 'bamboo', x: 560, seed: 4, h: 140 }, { t: 'stele', x: 900, text: '竹影搖風一步一影' },
      { t: 'bamboo', x: 1100, seed: 5 }, { t: 'bamboo', x: 1150, seed: 6, h: 160 }, { t: 'crate', x: 1400, plat: true }, { t: 'bamboo', x: 1650, seed: 7 }, { t: 'bamboo', x: 1700, seed: 8, h: 130 }, { t: 'bamboo', x: 2050, seed: 9 }, { t: 'sign', x: 2300, text: '聽雨樓' }],
    ground: [[0, GROUND], [700, GROUND], [780, GROUND - 12], [1000, GROUND - 12], [1080, GROUND], [2400, GROUND]],
    pool: ['louluo', 'dog', 'wolf', 'biaoshou'], foes: [['dog', 480], ['louluo', 800], ['wolf', 1250], ['biaoshou', 1600], ['louluo', 1950], ['wolf', 2200]], chests: [[1400, 0]] }),
  tingyu: T('tingyu', { name: '聽雨樓', sub: '十字街・茶香說書', ch: 2, lv: 5, theme: 'market', music: 'market', w: 2000, left: 'r_bamboo', right: 'r_river', start: 60, rest: 520,
    props: [
      { t: 'paifang', x: 120, text: '十字街' }, { t: 'stall', x: 280, cloth: '#b02a2a', goods: 'veg' }, { t: 'stall', x: 380, cloth: '#3a6aa0', goods: 'pots' },
      { t: 'house', kind: 'hall', x: 460, roof: 'roof2', sign: '聽雨樓', use: 'inn' }, { t: 'banner', x: 700, text: '茶' },
      { t: 'house', kind: 'cottage', x: 760, roof: 'roof', sign: '賈八方', use: 'shop' }, { t: 'well', x: 980 },
      { t: 'house', kind: 'shop', x: 1060, roof: 'roof2', sign: '錢家商號', use: 'gamble' }, { t: 'stall', x: 1360, cloth: '#2a8a5a', goods: 'cloth' },
      { t: 'banner', x: 1440, text: '卦' }, { t: 'tree', x: 1600 }, { t: 'sign', x: 1900, text: '寒江' },
    ],
    npcs: [{ id: 'innkeeper', hero: 'f_wen', name: '溫如玉', door: true }, { id: 'shopkeeper', hero: 'f_jia', name: '賈八方', door: true }, { id: 'gambler', hero: 'f_qian', name: '錢萬里', door: true },
      { id: 'bai', hero: 'f_bai_npc', name: '白先生', x: 640 }, { id: 'shouhou', hero: 'f_shouhou', name: '瘦猴', x: 300 }, { id: 'hu', hero: 'f_hu', name: '胡半仙', x: 1480, face: -1 }],
    pool: ['zhifa'], foes: [], event: { boss: 'tie1', x: 900, flag: 'boss2', need: 'bai_told', needSay: '先找說書的白先生談一談（←往回走，聽雨樓門口）' } }),
  r_river: RD('r_river', { name: '寒江岸', sub: '江霧', ch: 3, lv: 7, theme: 'river', music: 'road2', w: 2400, left: 'tingyu', right: 'hanjiang',
    props: [{ t: 'willow', x: 260 }, { t: 'willow', x: 700, seed: 2 }, { t: 'boat', x: 900, len: 70 }, { t: 'willow', x: 1250, seed: 3 }, { t: 'stele', x: 1500, text: '斷橋' }, { t: 'willow', x: 1800, seed: 4 }, { t: 'sign', x: 2300, text: '寒江閣' }],
    ground: [[0, GROUND], [1000, GROUND], [1100, GROUND - 12], [1400, GROUND - 12], [1500, GROUND], [2400, GROUND]],
    pool: ['cike', 'biaoshou', 'wolf', 'louluo'], foes: [['wolf', 450], ['cike', 800], ['biaoshou', 1180], ['cike', 1600], ['louluo', 1950], ['cike', 2200]], chests: [[1250, 0]] }),
  hanjiang: T('hanjiang', { name: '寒江閣', sub: '湖心亭・煙雨', ch: 3, lv: 8, theme: 'lake', music: 'canal', w: 1800, left: 'r_river', right: 'r_red', start: 60, rest: 420,
    groundAlt: [[900, 1800, 'planks', ['#2a2418', '#5a4a30', '#8a7450', '#b09a6a']]],
    props: [
      { t: 'paifang', x: 120, text: '寒江' }, { t: 'house', kind: 'hut', x: 280, roof: 'roof', sign: '漁翁船屋', use: 'inn' }, { t: 'willow', x: 520 },
      { t: 'house', kind: 'cottage', x: 600, roof: 'roof2', sign: '對聯鋪', use: 'shop' }, { t: 'boat', x: 1000, len: 70 }, { t: 'temple', x: 1350, text: '寒江閣' }, { t: 'boat', x: 1700, len: 60 },
    ],
    npcs: [{ id: 'innkeeper', hero: 'f_yuweng', name: '獨臂漁翁', door: true }, { id: 'shopkeeper', hero: 'f_wendui', name: '文對仗', door: true },
      { id: 'liu', hero: 'f_liu_folk', name: '柳寒煙', x: 1260, face: -1 }, { id: 'xiaolian', hero: 'f_xiaolian', name: '小蓮', x: 860 }],
    pool: ['cike'], foes: [], event: { boss: 'yirong', x: 1100, flag: 'boss3', need: 'liu_refused', needSay: '先見寒江閣主柳寒煙（湖心亭前）' } }),
  r_red: RD('r_red', { name: '赤岩荒道', sub: '暴龍崖下', ch: 4, lv: 10, theme: 'desert', music: 'road2', w: 2300, left: 'hanjiang', right: 'shoupo',
    ground: [[0, GROUND], [600, GROUND], [700, GROUND - 16], [1000, GROUND - 16], [1100, GROUND], [2300, GROUND]],
    props: [{ t: 'tomb', name: 'deadTree', x: 300 }, { t: 'crates', x: 1250, plat: true }, { t: 'tomb', name: 'deadTree2', x: 1500 }, { t: 'stele', x: 1820, text: '凡人止步懂輕功者上' }, { t: 'towerDoor', x: 2000, to: 't_baolong', label: '登崖', style: 'redrock' }, { t: 'sign', x: 2230, text: '黑風寨' }],
    pool: ['xuedao', 'wolf', 'louluo', 'biaoshou'], foes: [['wolf', 500], ['xuedao', 850], ['louluo', 1200], ['xuedao', 1550], ['biaoshou', 1750]], chests: [[1250, 0]], block: 'boss_leng', blockSay: '先登上暴龍崖頂（←崖口在前面的紅岩下，按 ↑/E 進去）' }),
  shoupo: T('shoupo', { name: '瘦猴坡', sub: '黑風寨山腳', ch: 5, lv: 13, theme: 'dusk', music: 'frontier', w: 2000, left: 'r_red', right: 'r_battle', start: 60, rest: 420,
    props: [
      { t: 'palisade', x: 40, w: 120 }, { t: 'house', kind: 'hall', x: 300, roof: 'roof', sign: '包子客棧', use: 'inn' }, { t: 'flag', x: 260, col: '#5a4632', text: '黑' },
      { t: 'house', kind: 'cottage', x: 600, roof: 'roof', sign: '藥鋪', use: 'shop' }, { t: 'house', kind: 'shop', x: 860, roof: 'roof', sign: '鏢局兵器', use: 'smith' },
      { t: 'banner', x: 1120, text: '卦' }, { t: 'towerDoor', x: 1300, to: 't_watch', label: '上寨樓', style: 'watch' }, { t: 'torch', x: 1380 },
      { t: 'towerDoor', x: 1620, to: 't_cave', label: '下黑風洞', style: 'cave' }, { t: 'torch', x: 1700 }, { t: 'sign', x: 1900, text: '古戰場' },
    ],
    npcs: [{ id: 'innkeeper', hero: 'f_niubao', name: '牛飽飽', door: true }, { id: 'shopkeeper', hero: 'f_mojide', name: '莫記得', door: true }, { id: 'smith', hero: 'f_wudadan', name: '武大膽', door: true },
      { id: 'gambler2', hero: 'f_hu', name: '胡半仙', x: 1160, face: -1 }, { id: 'aman', hero: 'f_aman', name: '阿蠻', x: 520 }],
    pool: ['louluo'], foes: [], block: 'boss_tu', blockSay: '先上黑風寨寨樓、再下黑風洞（←入口都在坡上，按 ↑/E 進去）' }),
  r_battle: RD('r_battle', { name: '古戰場', sub: '二十年前正邪一戰', ch: 6, lv: 18, theme: 'ridge', music: 'road3', w: 2500, left: 'shoupo', right: 'qianfo',
    ground: [[0, GROUND], [500, GROUND], [600, GROUND - 14], [900, GROUND - 14], [1000, GROUND], [2500, GROUND]],
    props: [{ t: 'tomb', name: 'deadTree', x: 280 }, { t: 'tomb', name: 'grave2', x: 700 }, { t: 'stele', x: 1000, text: '古戰場血流成河' }, { t: 'tomb', name: 'bigDead', x: 1350 }, { t: 'tomb', name: 'crossGrass', x: 1750 }, { t: 'tomb', name: 'grave4', x: 2050 }, { t: 'sign', x: 2400, text: '千佛寺' }],
    pool: ['wanghun', 'xuedao', 'wolf'], foes: [['wanghun', 450], ['xuedao', 800], ['wanghun', 1150], ['wanghun', 1500], ['xuedao', 1850], ['wanghun', 2150]], chests: [[1350, 0], [2050, 0]] }),
  qianfo: T('qianfo', { name: '千佛寺', sub: '西北山寺・鐘聲不響', ch: 6, lv: 19, theme: 'snow', music: 'snow', w: 1900, left: 'r_battle', right: 'mengfu', start: 60, rest: 420,
    props: [
      { t: 'paifang', x: 130, text: '千佛寺' }, { t: 'house', kind: 'hall', x: 260, roof: 'roof', sign: '客堂', use: 'inn' }, { t: 'plum', x: 560, seed: 2, snow: true },
      { t: 'house', kind: 'cottage', x: 620, roof: 'roof', sign: '藥師堂', use: 'shop' }, { t: 'bell', x: 900 }, { t: 'temple', x: 1150, text: '千佛殿' },
      { t: 'towerDoor', x: 1500, to: 't_pagoda', label: '登塔', style: 'pagoda' }, { t: 'bell', x: 1660 }, { t: 'sign', x: 1820, text: '盟府' },
    ],
    npcs: [{ id: 'innkeeper', hero: 'f_liaokong', name: '了空', door: true }, { id: 'shopkeeper', hero: 'f_jingci', name: '靜慈師太', door: true }, { id: 'chu', hero: 'f_chu', name: '楚天闊', x: 820 }],
    pool: ['jiaseng'], foes: [], block: 'boss_daoba', blockSay: '先登千佛塔（←塔門在寺裡，按 ↑/E 進去）' }),
  mengfu: T('mengfu', { name: '武林盟府', sub: '天牢・燈夜', ch: 7, lv: 22, theme: 'festival', music: 'capital', w: 2100, left: 'qianfo', right: 'r_falls', start: 70, rest: 420,
    props: [
      { t: 'gateTower', x: 30, text: '武林盟' }, { t: 'lanterns', x0: 200, x1: 420, y: 70, n: 6 }, { t: 'house', kind: 'hall', x: 360, roof: 'roof', sign: '天下客棧', use: 'inn' },
      { t: 'house', kind: 'cottage', x: 700, roof: 'roof', sign: '錢家錢莊', use: 'gamble' }, { t: 'house', kind: 'shop', x: 960, roof: 'roof', sign: '苗刀鋪', use: 'smith' },
      { t: 'lanterns', x0: 1080, x1: 1330, y: 66, n: 6 }, { t: 'house', kind: 'hall', x: 1400, roof: 'roof', sign: '天牢', dark: true }, { t: 'sign', x: 2000, text: '天機瀑布' },
    ],
    npcs: [{ id: 'innkeeper', hero: 'f_huo', name: '霍天下', door: true }, { id: 'gambler', hero: 'f_qian', name: '錢萬里', door: true }, { id: 'smith', hero: 'f_aman', name: '阿蠻', door: true },
      { id: 'changfeng', hero: 'f_changfeng', name: '奕長風', x: 1560, face: -1 }],
    pool: ['hufu'], foes: [], event: { boss: 'tie2', x: 1250, flag: 'boss_tie2' } }),
  r_falls: RD('r_falls', { name: '龍門後山', sub: '水聲漸近', ch: 8, lv: 24, theme: 'pass', music: 'road1', w: 2300, left: 'mengfu', right: null,
    ground: [[0, GROUND], [500, GROUND], [620, GROUND - 20], [900, GROUND - 20], [1000, GROUND - 6], [1700, GROUND - 6], [1800, GROUND], [2300, GROUND]],
    props: [{ t: 'tree', x: 300 }, { t: 'crates', x: 1250, plat: true }, { t: 'tree', x: 1500 }, { t: 'stele', x: 1900, text: '天機瀑布' }, { t: 'towerDoor', x: 2150, to: 't_falls', label: '攀崖', style: 'falls' }],
    pool: ['hufu', 'cike', 'puppet'], foes: [['hufu', 500], ['cike', 850], ['puppet', 1200], ['hufu', 1550], ['puppet', 1900]], chests: [[1250, 0]] }),
  // ---- towers (tower.js turns floors into platforms, ladders, ropes and stairs). Floors are listed bottom first.
  // seg: walkable stretches of a floor; up: [x, kind] the way to the next floor; ledge: stepping stones between floors
  t_baolong: TW('t_baolong', { name: '暴龍崖', sub: '紅岩之塔・螺旋崖道', ch: 4, lv: 11, style: 'redrock', music: 'fortress', w: 400, dir: 'up', out: 'r_red', outX: 2000, pool: ['xuedao', 'wolf', 'youming'],
    floors: [
      { seg: [[8, 392]], up: [350, 'rope'], foes: [['wolf', 200]] },
      { seg: [[8, 150], [210, 392]], up: [40, 'rope'], foes: [['xuedao', 290]], chest: 360 },
      { seg: [[8, 270], [320, 392]], up: [360, 'ladder'], ledge: [[140, 200]], foes: [['xuedao', 150]] },
      { seg: [[8, 392]], up: [50, 'rope'], foes: [['youming', 220]] },
      { seg: [[8, 120], [180, 300], [340, 392]], up: [370, 'rope'], foes: [['xuedao', 240]], chest: 30 },
      { seg: [[8, 392]], boss: ['leng', 260], exit: 370 },
    ] }),
  t_watch: TW('t_watch', { name: '黑風寨寨樓', sub: '木架高樓・風雨', ch: 5, lv: 14, style: 'watch', music: 'fortress', w: 400, dir: 'up', out: 'shoupo', outX: 1300, pool: ['louluo', 'biaoshou', 'langya'],
    floors: [
      { seg: [[8, 392]], up: [360, 'ladder'], foes: [['louluo', 220]] },
      { seg: [[8, 392]], up: [40, 'ladder'], foes: [['biaoshou', 200]], chest: 330 },
      { seg: [[8, 180], [240, 392]], up: [360, 'ladder'], foes: [['langya', 300]] },
      { seg: [[8, 392]], up: [40, 'ladder'], foes: [['louluo', 260], ['biaoshou', 160]] },
      { seg: [[8, 392]], boss: ['heixiong2', 270], exit: 370, chest: 120 },
    ] }),
  t_cave: TW('t_cave', { name: '黑風洞', sub: '生人勿近・往下', ch: 5, lv: 16, style: 'cave', music: 'cave', w: 400, dir: 'down', out: 'shoupo', outX: 1620, pool: ['youming', 'wolf', 'dog'],
    floors: [
      { seg: [[8, 392]], up: [360, 'rope'], boss: ['tu', 220], exit: 30, chest: 110 },
      { seg: [[8, 220], [270, 392]], up: [40, 'rope'], foes: [['youming', 300]] },
      { seg: [[8, 392]], up: [320, 'rope'], foes: [['wolf', 180]], chest: 120 },
      { seg: [[8, 140], [190, 392]], up: [50, 'rope'], ledge: [[230, 290]], foes: [['youming', 260]] },
      { seg: [[8, 392]], up: [320, 'rope'], foes: [['dog', 200]] },
      { seg: [[8, 392]], entry: 372 },
    ] }),
  t_pagoda: TW('t_pagoda', { name: '千佛塔', sub: '七層寶塔', ch: 6, lv: 20, style: 'pagoda', music: 'boss2', w: 400, dir: 'up', out: 'qianfo', outX: 1500, pool: ['jiaseng', 'louluo', 'langya'],
    floors: [
      { seg: [[8, 392]], up: [330, 'stair'], foes: [['jiaseng', 200]] },
      { seg: [[8, 392]], up: [70, 'stair'], foes: [['louluo', 230]], chest: 360 },
      { seg: [[8, 392]], up: [330, 'stair'], foes: [['jiaseng', 160]] },
      { seg: [[8, 392]], up: [70, 'stair'], foes: [['langya', 250]] },
      { seg: [[8, 392]], up: [330, 'stair'], foes: [['jiaseng', 200]], chest: 40 },
      { seg: [[8, 392]], up: [70, 'stair'], foes: [['louluo', 280]] },
      { seg: [[8, 392]], boss: ['daoba', 270], exit: 370 },
    ] }),
  t_falls: TW('t_falls', { name: '天機瀑布', sub: '水簾後的崖道', ch: 8, lv: 26, style: 'falls', music: 'final', w: 400, dir: 'up', out: 'r_falls', outX: 2150, pool: ['puppet', 'hufu', 'cike'],
    floors: [
      { seg: [[8, 392]], up: [350, 'ladder'], foes: [['puppet', 220]] },
      { seg: [[8, 160], [220, 392]], up: [40, 'rope'], foes: [['hufu', 300]], chest: 370 },
      { seg: [[8, 260], [320, 392]], up: [360, 'ladder'], ledge: [[150, 210]], foes: [['puppet', 120]] },
      { seg: [[8, 392]], up: [40, 'rope'], foes: [['cike', 240]] },
      { seg: [[8, 120], [170, 300], [340, 392]], up: [370, 'ladder'], foes: [['puppet', 230]], chest: 30 },
      { seg: [[8, 392]], up: [40, 'rope'], foes: [['hufu', 200], ['puppet', 300]] },
      { seg: [[8, 392]], boss: ['bai', 260], exit: 370, gate: true },
    ] }),
};
export const TOWNS = ['longmen', 'tingyu', 'hanjiang', 'shoupo', 'qianfo', 'mengfu'];
export const TOWERS = ['t_baolong', 't_watch', 't_cave', 't_pagoda', 't_falls'];
// where each place sits on the 江湖圖 (0..1)
export const MAP_POS = { longmen: [0.5, 0.62], tingyu: [0.62, 0.42], hanjiang: [0.78, 0.7], shoupo: [0.24, 0.78], qianfo: [0.24, 0.22], mengfu: [0.5, 0.34], t_baolong: [0.86, 0.22], t_falls: [0.5, 0.06] };
export { ROOF };
