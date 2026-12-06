// The story: who says what, side tasks, shops and what each victory opens. Steps are run by ui.js:
//   { who, text }  a line (who: 'me' = 奕叡, 'bro' = 奕碩, 'npc', or { name, hero | boss })     { narr }  narration
//   { card }  a title card     { choice: [[label, steps], ...] }     { do: fn }     { shop: kind }     { fight: { boss } }
// It follows 《龍門雙奕》 第一季 (WulinBricks docs/season1.html) and the WulinWorld game's lines (js/story.js), quoted where
// the sources give the words; the rest is written for this game in their voice.
import { G, S, toast, join, healAll } from './game.js';
import { MAPS } from './world.js';
import { makeItem, rollDrop, UNI } from './items.js';
import { MEMBERS } from './party.js';

const RUI = (text) => ({ who: { name: '奕叡', party: 'yirui' }, text });
const SHUO = (text) => ({ who: { name: '奕碩', party: 'yishuo' }, text });
const LIU = (text) => ({ who: { name: '柳寒煙', party: 'liu' }, text });
const KU = (text) => ({ who: { name: '苦禪', party: 'kuchan' }, text });
const LENG = (text) => ({ who: { name: '冷笑天', party: 'leng' }, text });
const npc = (text) => ({ who: 'npc', text });
const narr = (text) => ({ narr: text });
const H = (name, hero) => (text) => ({ who: { name, hero }, text });
const BOSS = (name, boss) => (text) => ({ who: { name, boss }, text });
const BAI = H('白先生', 'f_bai_npc'), TIE = H('鐵無私', 'f_tie_npc'), FATHER = H('奕長風', 'f_changfeng'), MONKEY = H('瘦猴', 'f_shouhou');
const act = (fn) => ({ do: fn });
const flag = (f) => act(() => { S.flags[f] = true; });
const money = (n) => act(() => { S.gold += n; toast('獲得 ' + n + ' 兩銀子'); });
const give = (id, n = 1) => act(() => { S.items[id] = (S.items[id] || 0) + n; toast('獲得 ' + ITEMS[id].name + ' ×' + n); });
const key = (id, on = true) => act(() => { if (on) { S.keyItems[id] = true; toast('得到 ' + KEY_ITEMS[id][0], 3); } else delete S.keyItems[id]; });
const startQ = (id) => act(() => { if (!S.quests[id]) { S.quests[id] = 'active'; S.qStart = S.qStart || {}; S.qStart[id] = { ...S.kills }; toast('接下任務：' + QUESTS[id].title, 3); } });
const doneQ = (id) => act(() => { S.quests[id] = 'done'; toast('完成任務：' + QUESTS[id].title, 3); });
const gear = (uniqueName) => act(() => { const U = Object.values(UNI).find((u) => u.name === uniqueName); if (!U) return; const it = makeItem(U.b, U.q, U.lv, { u: U.id }); S.bag.push(it); toast('得到 ' + U.name, 3); });
const loot = (lvl, q) => act(() => { const it = rollDrop({ lvl, q, gemChance: 0 }, S.roster.map((id) => MEMBERS[id].cls)); S.bag.push(it); toast('得到一件兵器譜上的東西', 2.5); });
const joins = (id) => act(() => { join(id); G.events.push({ type: 'joined', id }); });
const fight = (boss, o = {}) => ({ fight: { boss, ...o } });

// ---- things in the pack
export const ITEMS = {
  med: { name: '金創藥', desc: '回復一人四成氣血', price: 30, hp: 0.4 },
  qiPill: { name: '回氣散', desc: '回復一人五成內力', price: 26, qi: 0.5 },
  bigPill: { name: '大還丹', desc: '一人氣血內力全滿', price: 160, hp: 1, qi: 1 },
  antidote: { name: '解毒丹', desc: '解除一人所有異狀', price: 22, cleanse: true },
  revive: { name: '還魂丹', desc: '救起倒下的同伴（五成氣血）', price: 120, revive: 0.5, ko: true },
  bun: { name: '牛肉包子', desc: '熱騰騰的包子，全隊回復二成氣血', price: 16, hp: 0.2, all: true },
  lotus: { name: '天山雪蓮', desc: '全隊回復五成氣血並解除異狀', price: 220, hp: 0.5, all: true, cleanse: true },
};
export const KEY_ITEMS = {
  qinglong: ['青龍鑰', '刻著青龍的玉，縫在弟弟的球裡。四片天機鑰之一。'], zhuque_fake: ['朱雀鑰', '柳寒煙給的朱雀玉。……真的是這一片嗎？'], zhuque: ['朱雀鑰（真）', '寒江閣的朱雀鑰。這回是真的。'],
  baihu: ['白虎鑰', '冷笑天扔過來的白虎玉。'], xuanwu: ['玄武鑰', '苦禪大師交付的玄武玉。'], token: ['盟主府令牌', '黑風寨掉下的令牌，刻著「武林盟・執法」。'],
  crane: ['紙鶴', '刀疤身上的紙鶴，折法跟聽雨樓的戲單一模一樣。'], vial: ['龜息散空瓶', '黑風洞裡找到的空瓶。吃了它，人會像死了一樣。'], disc: ['天機圓盤', '四片鑰匙拼成的圓盤，盤上的圖指著龍門刀莊後山的瀑布。'],
};
export const TECHS = {};
export const QUESTS = {
  hairpin: { title: '大嬸的玉簪', where: '龍門村', desc: '黑風寨的嘍囉搶了大嬸的玉簪，逃進竹林。打退三個嘍囉。', count: ['louluo', 3] },
  haws: { title: '糖葫蘆', where: '龍門村', desc: '把小販的糖葫蘆送給小虎和阿蓮。' },
  bun: { title: '一個包子', where: '聽雨樓', desc: '瘦猴餓了三天。給他一個牛肉包子。' },
  ball: { title: '小蓮的新球', where: '寒江閣', desc: '小蓮的球被刺客踢進了寒江。送她一顆球（任何一顆鞠）。' },
  wolves: { title: '武大膽的鏢', where: '瘦猴坡', desc: '武大膽的鏢車被狼群衝散了。打退五頭山狼。', count: ['wolf', 5] },
  stones: { title: '胡半仙的卦', where: '瘦猴坡', desc: '胡半仙算你「三石必有一寶」。去賭三次石。' },
  bells: { title: '四方鐘鳴', where: '千佛寺', desc: '寺外的鐘多年無人敲響。去敲響它們。', bells: 2 },
  chu: { title: '楚天闊的挑戰', where: '千佛寺', desc: '楚天闊說：先打退古戰場六個亡魂，再來跟我比。', count: ['wanghun', 6] },
};
export function questProgress(id) {
  const Q = QUESTS[id];
  if (Q.count) { const [t, n] = Q.count, base = (S.qStart && S.qStart[id] && S.qStart[id][t]) || 0; return [Math.min(n, (S.kills[t] || 0) - base), n]; }
  if (id === 'stones') return [Math.min(3, S.flags.stones || 0), 3];
  if (id === 'bells') return [Math.min(2, S.flags.bells || 0), 2];
  return null;
}
// what to do next (under the HUD)
export function objective() {
  const f = S.flags;
  if (f.cleared) return '天機已變，江湖任你行';
  if (!f.boss1) return '往村東走（→），黑風寨的人闖進村裡了';
  if (!S.visited.tingyu) return G.mapId === 'longmen' ? '往村東出口走（→），穿過竹林前往聽雨樓' : '一路往東（→），穿過竹林就是聽雨樓';
  if (!f.bai_told) return '在聽雨樓找說書的白先生（金色箭頭處），走近交談';
  if (!f.boss2) return '往聽雨樓東邊走（→）';
  if (!S.visited.hanjiang) return '出十字街往東（→），沿寒江岸去寒江閣';
  if (!f.liu_refused) return '到湖心見寒江閣主柳寒煙（→）';
  if (!f.boss3) return '小蓮出事了，往湖心走（→）';
  if (!f.boss_leng) return S.visited.t_baolong ? '登上暴龍崖頂（梯子・繩索前按 ↑ 攀爬）' : '往東（→）到赤岩荒道盡頭，登暴龍崖';
  if (!f.boss_heixiong2) return S.visited.shoupo ? '上黑風寨寨樓（→），奪回青龍鑰' : '往東（→）去黑風寨山腳的瘦猴坡';
  if (!f.boss_tu) return '下黑風洞（→），找放毒鏢的人';
  if (!S.visited.qianfo) return '往東（→）穿過古戰場，前往千佛寺';
  if (!f.boss_daoba) return '登千佛塔（→）';
  if (!f.boss_tie2) return S.visited.mengfu ? '天牢在盟府東邊（→）' : '往東（→）前往武林盟府';
  if (!f.boss_bai) return S.visited.t_falls ? '攀上天機瀑布' : '往東（→）到龍門後山的天機瀑布';
  return '';
}

// ---- shops: consumables per town, gear stock rolled per town level; smiths and 賭石
export const SHOPS = {
  longmen: { items: ['med', 'qiPill', 'antidote', 'bun'] }, tingyu: { items: ['med', 'qiPill', 'antidote', 'revive', 'bun'] }, hanjiang: { items: ['med', 'qiPill', 'antidote', 'revive'] },
  shoupo: { items: ['med', 'qiPill', 'antidote', 'revive', 'bun', 'bigPill'] }, qianfo: { items: ['med', 'qiPill', 'antidote', 'revive', 'bigPill', 'lotus'] }, mengfu: { items: ['med', 'qiPill', 'antidote', 'revive', 'bigPill', 'lotus'] },
};
const INNKEEP = {
  longmen: '客官裡邊請！包子熱騰騰，好酒一壺，喝了內力滿滿。', tingyu: '失禮了。聽雨樓樓上有房，白先生說書的時候，樓板會震。',
  hanjiang: '船屋小，睡得香。老漢一隻手撐船，兩隻腳一樣穩。', shoupo: '包子！包子管飽！住店送三個！', qianfo: '阿彌陀佛，客堂清靜，施主好好歇息。', mengfu: '天下客棧，天下第一！我霍天下開的店，當然天下第一！',
};
const GOSSIP = {
  longmen: '昨兒夜裡刀莊鬧了一宿，今早執法堂的人就貼了封條。奕莊主……唉。', tingyu: '江湖大小消息，沒有白先生不知道的。怪的是，他每回都比我們早知道。',
  hanjiang: '閣主不輕易信人。可她欠下的人情，一定會還。', shoupo: '寨主那根狼牙棒，十個人近不了身。黑風洞裡最近常有紫光，誰也不敢下去。',
  qianfo: '大師圓寂那天，鐘一聲也沒響。說也奇怪，聽雨樓的白先生倒先來弔唁了。', mengfu: '盟主死了，盟府裡反倒熱鬧。錢司庫天天算帳，算得眉頭都打結。',
};
function innSteps() {
  const cost = 8 + 5 * (MAPS[G.mapId].ch - 1);
  return [npc(INNKEEP[G.mapId] || '客官，打尖還是住店？'), { choice: [
    ['住店歇息（' + cost + ' 兩，回滿並存檔）', [act(() => { if (S.gold < cost) { G.events.push({ type: 'say', text: '銀子不夠……' }); return; } S.gold -= cost; healAll(); G.events.push({ type: 'rest' }); })]],
    ['打開倉庫', [{ shop: 'stash' }]],
    ['調整同行（出戰三人）', [{ shop: 'party' }]],
    ['打聽消息', [npc(GOSSIP[G.mapId] || '這年頭不太平，客官小心。')]],
    ['不用了', []],
  ] }];
}

// ---- the prologue and the ending
export function prologue() {
  return [
    { card: { title: '龍門雙奕', sub: '天機行・第一回　龍門血案' } },
    narr('龍門刀莊。秋夜，燈籠一盞盞亮著。'),
    FATHER('叡兒，刀要先穩，心要更穩。再來一次。'),
    RUI('一刀——啟程！'),
    SHUO('哥！我們來比一比，看是你的刀快，還是我的球快！'),
    narr('球飛過院子，燈籠應聲而落。'),
    SHUO('爹，是燈籠自己長在球飛過去的地方嘛……'),
    FATHER('記住——這顆球，比你的命還要緊。'),
    narr('那一夜，武林盟主司徒鎮岳宿在刀莊客房。'),
    narr('天亮之前，客房裡多了一具屍首，身上是龍門刀法的刀痕。'),
    TIE('傷口左低右高，深可見骨……是龍門刀法。'),
    TIE('奕長風，今夜進過這間客房的，只有你。拿下！'),
    RUI('住手！我爹不會殺人！'),
    FATHER('帶弟弟走——別回頭！'),
    narr('兄弟倆翻過後牆，一路跑到天亮，跑回了龍門村。'),
    RUI('不管是誰陷害爹，我們一定要把他揪出來。'),
    flag('prologue_done'),
    { card: { title: '龍門村', sub: '第一回・龍門血案' } },
  ];
}
export function ending() {
  return [
    { card: { title: '天機變', sub: '終回　風刀合璧' } },
    narr('《天機策》散成一頁一頁，落進瀑布的水霧裡。'),
    narr('三日後，武林大會在龍門刀莊召開。'),
    TIE('奕長風在牢裡刻下「盟主腕上有疤」。棺裡那具屍首，腕上沒有疤。'),
    TIE('司徒鎮岳二十年前毒殺師父，奪得盟主之位，《天機錄》上一筆一筆，記得清清楚楚。'),
    TIE('鐵某只認證據，不認人。奕長風，無罪。'),
    FATHER('一身清白託兒孫……你們，長大了。'),
    { who: { name: '冷笑天', party: 'leng' }, text: '哈、哈、哈。世人笑我狂且傲——我笑世人看不穿。' },
    { who: { name: '柳寒煙', party: 'liu' }, text: '人情欠下了，總是要還的。這回，算兩清。' },
    { who: { name: '苦禪', party: 'kuchan' }, text: '阿彌陀佛。世間生死皆是相，何必執著假與真。' },
    narr('聽雨樓換了一位說書先生。瘦得像根竹竿，一笑就露出兩顆大門牙。'),
    MONKEY('各位客官，今兒個不說三國，也不說水滸——說一段龍門雙奕！'),
    narr('《天機策》的最後一頁，沒有被水打濕。上面只有一行字：'),
    narr('「雙奕出，天機變。——母留」'),
    SHUO('哥……娘她……還活著？'),
    RUI('一刀啟程萬里新。弟，路還長。'),
  ];
}

// ---- entering a place for the first time
export const NEXT_DEST = () => { const f = S.flags; return !f.boss1 ? 'longmen' : !f.boss2 ? 'tingyu' : !f.boss3 ? 'hanjiang' : !f.boss_leng ? 't_baolong' : !f.boss_tu ? 'shoupo' : !f.boss_daoba ? 'qianfo' : !f.boss_tie2 ? 'mengfu' : 't_falls'; };
export function onEnter(id) {
  const f = S.flags, seen = f['seen_' + id]; f['seen_' + id] = true;
  if (seen) return null;
  const M = MAPS[id];
  const card = M.kind === 'town' ? [{ card: { title: M.name, sub: '第' + '一二三四五六七八'[M.ch - 1] + '回・' + M.sub } }] : [];
  if (id === 'r_river') return [...card, narr('月下的斷橋上站著一個人。銀髮，黑袍，金箍上兩隻龍角。'), narr('他冷笑了三聲。'),
    LENG('你們的爹，殺不了盟主。因為——盟主是我殺的。'), LENG('想知道真相，到暴龍崖來。'), narr('一掌下去，橋斷了一截。人也不見了。'), SHUO('哥！他、他說盟主是他殺的！'), RUI('……那他為什麼要告訴我們？')];
  if (id === 'shoupo') return [...card, narr('夜裡，黑熊帶人摸進了包子客棧。'), narr('等奕碩醒來，懷裡空了——那顆球不見了，連同球裡的青龍鑰。'), key('qinglong', false), SHUO('我的球！哥，是黑熊！'), RUI('寨樓。他跑不遠。'), flag('ball_lost')];
  if (id === 'qianfo') return [...card, { who: { name: '了空', hero: 'f_liaokong' }, text: '施主……苦禪師父，三天前圓寂了。' }, { who: { name: '了空', hero: 'f_liaokong' }, text: '說也奇怪，寺裡還沒發喪，聽雨樓的白先生就先來弔唁了。' },
    { who: { name: '了空', hero: 'f_liaokong' }, text: '如今塔上全是黑風寨的人，說要翻出什麼玄武鑰。師父的身子……還在塔頂。' }, SHUO('還沒發喪，他怎麼就知道了？'), RUI('……上塔。')];
  if (id === 'mengfu') return [...card, narr('武林盟府。燈火通明，天牢就在府東。'), SHUO('爹就關在裡面。'), RUI('先去看爹。'), flag('mengfu_seen')];
  if (id === 't_baolong') return [narr('紅岩直插天際，一條螺旋崖道貼著岩壁往上繞。'), narr('「暴龍崖：凡人止步，懂輕功者上。」'), SHUO('哥，抓緊繩子！')];
  if (id === 't_cave') return [narr('黑風洞：生人勿近。'), narr('洞底有紫光一閃一閃，像一隻隻眼睛。')];
  if (id === 't_falls') return [narr('水簾後面，一條濕滑的崖道往上通去。'), narr('崖頂之上，傳說就是天機閣。')];
  if (id === 't_watch') return [narr('寨樓木架搭了五層，風雨裡吱吱作響。'), SHUO('黑熊！把球還來！')];
  if (id === 't_pagoda') return [narr('七層寶塔，每一層都供著一尊小佛。'), narr('黑風寨的人在佛前翻箱倒櫃。')];
  return card.length ? card : null;
}

// ---- the bosses: what is said before and after, and the fight between
export function bossScene(id) {
  const HX = BOSS('黑熊', 'heixiong1');
  switch (id) {
    case 'heixiong1': return [
      HX('喲，小鬼，這顆球不錯嘛——交出來！'), SHUO('才不要！這是我的球！'), HX('哼，看你還踢不踢！'), RUI('欺負我弟弟——問過我的刀沒有？'), HX('又來一個送死的！上！'),
      fight('heixiong1'),
      HX('你……你們給我記住！'), narr('黑熊帶著手下逃了，地上掉了一塊令牌。'), key('token'), RUI('「武林盟・執法」……雇這些山賊的人——就在盟主府裡。'),
      narr('奕碩的球裂開了一道縫。縫裡，露出一片刻著青龍的玉。'), key('qinglong'), SHUO('哥，球裡那片刻著青龍的玉……一定跟爹有關。'), SHUO('爹早就知道……會出事。'),
      flag('boss1'), RUI('往西過竹林，是十字街的聽雨樓。聽說那裡什麼消息都有。'),
    ];
    case 'tie1': return [
      { who: { name: '執法堂弟子', hero: 'f_tie_npc' }, text: '有刺客！在聽雨樓！' }, TIE('奕長風的兩個兒子。鐵某只認證據——跟我回執法堂。'), RUI('我爹沒有殺人！'), TIE('那就讓證據說話。拿下！'),
      fight('tie1'),
      BAI('鐵大人，鐵大人。聽雨樓是喝茶的地方，不是公堂。'), TIE('……白先生。'), BAI('今日這兩位小龍，是在下的客人。'), TIE('……哼。走。'),
      narr('執法堂的人退了。白先生拍了拍袖子，連一根頭髮都沒亂。'), SHUO('先生好厲害！'), BAI('哪裡哪裡，說書的，靠的是一張嘴。'),
      BAI('西北千佛寺，苦禪大師最愛聽鐘聲。寒江閣的柳寒煙，不輕易信人。天機閣門前，四鑰缺一不可。'), BAI('先去寒江閣吧。我等著聽你們的故事。'),
      flag('boss2'),
    ];
    case 'yirong': return [
      { who: { name: '小蓮', hero: 'f_xiaolian' }, text: '奕碩哥哥！救我——' }, narr('「柳寒煙」挾著小蓮，站在湖心的棧橋上。'), BOSS('柳寒煙？', 'yirong')('寒江閣的鑰匙，我替閣主保管。'),
      RUI('……閣主不會用左手拿劍。'), fight('yirong'),
      narr('一道劍光從身後掠過，削下了那張假臉——是刀疤。'), LIU('寒江雪劍。'), BOSS('刀疤', 'daoba')('嘿……後會有期。'), narr('刀疤丟下一隻紙鶴，跳進了寒江。'), key('crane'),
      LIU('他們戴著別人的臉……是易容刺客。你們替我擋下了他們。'), LIU('我欠你們一命。'), LIU('朱雀鑰，給你們。'), key('zhuque_fake'), joins('liu'),
      { card: { title: '柳寒煙', sub: '寒江閣主・加入同行' } },
      SHUO('這隻紙鶴……折得跟聽雨樓的戲單一樣。'), RUI('東邊的赤岩荒道，盡頭就是暴龍崖。'),
      flag('boss3'),
    ];
    case 'leng': return [
      LENG('哈、哈、哈……能爬上暴龍崖的人，十年來你們是第一對。'), RUI('盟主，真是你殺的？'), LENG('白虎鑰？拿得走，就是你們的。'), SHUO('看招——旋風球！'),
      fight('leng'),
      LENG('……好。龍門的刀，果然不是左手刀。'), LENG('龍門刀右手出，刀痕左低右高。盟主身上的刀痕——是左手偽造的。'), RUI('你是在試我們？'),
      narr('話音未落，崖邊竄出幾個蒙面人，一身執法堂的黑衣，鏢上泛著紫光。'), LENG('執法堂？……不，這是幽冥教的毒鏢。'),
      fight('guimian'),
      LENG('……我欠你們一次。'), LENG('白虎鑰，還不到給的時候。你們要找的人，比你們想的還近。'), narr('冷笑天轉身，消失在紅岩之間。'),
      SHUO('這些毒鏢……跟黑風寨的鏢手用的一樣！'), RUI('往西，黑風寨。'),
      flag('boss_leng'),
    ];
    case 'heixiong2': return [
      BOSS('黑熊', 'heixiong2')('又來一個送死的！'), SHUO('把我的球還來！'), BOSS('黑熊', 'heixiong2')('吃肉喝酒，有難同當！兄弟們，上！'),
      fight('heixiong2'),
      BOSS('黑熊', 'heixiong2')('不、不打了！黑風寨……不幹了！球還你！'), key('qinglong'), SHUO('青龍鑰還在！'),
      RUI('誰雇你們的？'), BOSS('黑熊', 'heixiong2')('銀子是刀疤拿來的……誰給他的，我真不知道。只知道那人愛聽書。'), BOSS('黑熊', 'heixiong2')('毒鏢？那是黑風洞裡那位的東西，咱們只是借來用！'),
      narr('黑熊的箱子裡有一雙鞋，鞋墊上寫著「壁虎遊牆」。'), gear('壁虎遊牆'),
      flag('boss_heixiong2'),
    ];
    case 'tu': return [
      BOSS('屠千秋', 'tu')('不急，不急。客客氣氣，才好說話。'), RUI('暴龍崖上的毒鏢，是你的？'), BOSS('屠千秋', 'tu')('鏢是我的。人，是別人的。'),
      fight('tu'),
      BOSS('屠千秋', 'tu')('……出錢的人，連我都不知道是誰。只知道他要一瓶龜息散。'), BOSS('屠千秋', 'tu')('客客氣氣，後會有期。'), narr('一陣紫煙，屠千秋不見了。地上留下一只空瓶。'), key('vial'),
      LIU('龜息散……吃了它，人會像死了一樣。'), RUI('像死了一樣……'), SHUO('哥，盟主會不會——'), RUI('先去千佛寺。玄武鑰在苦禪大師那裡。'),
      flag('boss_tu'),
    ];
    case 'daoba': return [
      BOSS('刀疤', 'daoba')('又是你們。'), RUI('師父的身子在哪裡？'), BOSS('刀疤', 'daoba')('不給？那就讓你嚐嚐黑風寨的厲害。'),
      fight('daoba'),
      narr('刀疤跪倒。黑暗裡飛來一支鏢，正中他的咽喉。'), SHUO('誰！'), narr('塔外只有風聲。'),
      narr('塔頂的佛前，苦禪大師的身子動了一動。'), KU('阿彌陀佛……龜息功，一口氣憋了三天三夜，老衲餓壞了。'), SHUO('大師沒死！'),
      KU('盟主腕上有一道舊燒疤。棺裡那具，沒有。'), RUI('盟主……還活著。'), KU('牆上那四個字，你們看見了麼？「球不離心」。'), KU('玄武鑰，交給你們。老衲陪你們走一趟。'), key('xuanwu'), joins('kuchan'),
      { card: { title: '苦禪', sub: '千佛寺住持・加入同行' } },
      flag('boss_daoba'),
    ];
    case 'tie2': return [
      FATHER('逃了就真成兇手了。你們走吧。'), RUI('爹！'), TIE('劫獄？罪加一等！'),
      fight('tie2'),
      narr('鐵無私的鐵尺停在半空。他看見了牢房牆上刻的字：「盟主腕上有疤」。'), TIE('……這字，是奕長風刻的？'), TIE('鐵某只認證據。這證據，鐵某要親自去查。'), narr('鐵無私收起鐵尺，轉身走了。'),
      narr('牢頂瓦片一響，一個銀髮的身影落下。'), LENG('哈、哈、哈。說過了，欠你們的，要還。'), LENG('白虎鑰，拿去。'), key('baihu'), joins('leng'),
      { card: { title: '冷笑天', sub: '暴龍・加入同行' } },
      LIU('……朱雀鑰，我先給你們的那片，是假的。'), LIU('真的那片，還不能交出去。……現在可以了。'), key('zhuque_fake', false), key('zhuque'),
      SHUO('四片……一起插進去！'), narr('四片玉拼成一個圓盤。盤上的圖，指著龍門刀莊後山的瀑布。'), key('disc'),
      BAI('那地方，我知道怎麼走。'), narr('白先生不知何時站在了牢門外。他伸手引路，長袖滑下一截——手腕上，一道舊燒疤。'), RUI('……'),
      flag('boss_tie2'),
    ];
    case 'bai': return [
      narr('崖頂。一道玉門嵌在水簾後面，門上金光流轉。'), BAI('喲，兩位小龍來了。醒木一拍——天機閣的故事，今兒說給你們聽。'), RUI('先生的手腕上，為什麼有疤？'), BAI('答案嘛……總比你們猜的多一層。'),
      fight('bai'),
      { who: { name: '司徒鎮岳', boss: 'bai' }, text: '江湖本是一盤棋。棋子，不必知道下棋的人是誰。' }, narr('司徒鎮岳退到玉門前，手裡的《天機策》散成一頁一頁。'),
      flag('boss_bai'), act(() => G.events.push({ type: 'theEnd' })),
    ];
  }
  return [fight(id)];
}
// lines a boss says when his fight changes (main.js shows them as calligraphy columns)
export function finaleLines() { return ['雙奕出，', '天機變！']; }

// ---- the townsfolk
export function npcTalk(n) {
  const f = S.flags, q = S.quests;
  switch (n.id) {
    case 'innkeeper': return innSteps();
    case 'shopkeeper': return [npc({ longmen: '糖葫蘆！刀傷藥！要什麼有什麼。', tingyu: '賈八方賣東西，連自己的衣服都賣！客官看看？', hanjiang: '上聯：客來買藥；下聯：藥到病除。橫批：請。', shoupo: '老夫莫記得……記得什麼來著？哦，抓藥。', qianfo: '刀劍無眼，人心有情。施主買些藥吧。' }[G.mapId] || '看看吧。'), { shop: 'shop' }];
    case 'smith': return [npc({ longmen: '奕莊主的刀，都是我阿伯磨的。精煉、開孔、重鑄，來吧。', shoupo: '武大膽打鐵，膽子不大，鐵打得好。', mengfu: '阿蠻的苗刀鋪。狼教我的打法，鐵也聽話。' }[G.mapId] || '打鐵嗎？'), { shop: 'smith' }];
    case 'gambler': return [npc(G.mapId === 'mengfu' ? '一文一釐，都要算得清清楚楚。司庫的錢莊，石頭也算錢。' : '一文一釐，都要算得清清楚楚。賭石？原石開出什麼，各憑天命。'), { shop: 'gamble' }];
    case 'gambler2': {
      if (!q.stones) return [npc('胡半仙鐵口直斷：你三石必有一寶！……我算得從來沒準過，可這回說不定。'), startQ('stones'), { shop: 'gamble' }];
      if (q.stones === 'active' && (f.stones || 0) >= 3) return [npc('看吧！我就說……什麼？沒開出寶？那是你命硬！拿去，算我送的。'), loot(MAPS[G.mapId].lv + 2, 'r'), doneQ('stones')];
      return [npc('來，再開一塊！'), { shop: 'gamble' }];
    }
    // 龍門村
    case 'dashen':
      if (f.boss1 && !S.visited.tingyu && !f.dashen_hint) return [npc('孩子，要去聽雨樓？出了村東頭——一直往右走到底——穿過竹林就是。'), npc('路上小心黑風寨的人。'), flag('dashen_hint')];
      if (!q.hairpin) return [npc('我那支玉簪，被黑風寨的嘍囉搶了，往竹林那邊跑了……'), { choice: [['我們替你拿回來', [startQ('hairpin')]], ['……', []]] }];
      if (q.hairpin === 'active') { const [k, nn] = questProgress('hairpin'); if (k >= nn) return [npc('是我的簪子！好孩子……這副護身符，是我在廟裡求的，給你們。'), gear('平安符'), money(40), doneQ('hairpin')]; return [npc('竹林裡的嘍囉，打退 ' + k + ' / ' + nn + ' 個了。')]; }
      return [npc('奕莊主是好人。你們要好好的。')];
    case 'xiaohu':
      if (q.haws === 'active' && !f.haws_hu) return [npc('糖葫蘆！謝謝哥哥！'), flag('haws_hu'), ...hawsDone()];
      return [npc(f.boss1 ? (S.visited.tingyu ? '奕碩哥哥，等你回來，我們再比一場！' : '聽雨樓？村子東頭那塊木牌後面就是竹林，穿過去就到了！') : '奕碩哥哥，來踢球！')];
    case 'alian':
      if (q.haws === 'active' && !f.haws_lian) return [npc('給我的？……酸酸甜甜的。'), flag('haws_lian'), ...hawsDone()];
      return [npc(S.visited.tingyu ? '我也要學旋風球！' : '往右走到底就出村了！竹林後面是十字街。')];
    // 聽雨樓
    case 'shouhou':
      if (!q.bun) return [MONKEY('嘿嘿……兩位少俠，有、有沒有吃的？我瘦猴三天沒吃東西了。'), { choice: [['給他一個牛肉包子', [act(() => {}), ...bunSteps()]], ['沒有', [MONKEY('……那、那算了。')]]] }];
      if (q.bun === 'active') return [MONKEY('包子……'), { choice: [['給他一個牛肉包子', bunSteps()], ['等等', []]] }];
      return [MONKEY(f.boss2 ? '兩位少俠！上回你們給我包子吃，我瘦猴記一輩子。' : '刻青龍的玉？那是天機鑰啊！江湖上什麼都知道的，只有聽雨樓的白先生。')];
    case 'bai':
      if (!f.bai_told) return [BAI('各位客官，今兒個不說三國，也不說水滸，說一段新鮮的。'), BAI('喲，兩位小龍來了。醒木一拍——天機閣的故事，今兒說給你們聽。'),
        BAI('天機閣，是百年前天機老人所建的密閣。閣裡兩本書：《天機策》，懂得它的人，能預知江湖每一步；《天機錄》，記著江湖上每一樁暗地裡的罪。'),
        BAI('閣門要四片天機鑰：青龍、朱雀、白虎、玄武。'), RUI('誰殺了盟主，閣裡會有答案？'), BAI('答案嘛……總比你們猜的多一層。去吧，我等著聽你們的故事。'), flag('bai_told')];
      return [BAI(['西北千佛寺，苦禪大師最愛聽鐘聲。', '寒江閣的柳寒煙，不輕易信人。', '天機閣門前，四鑰缺一不可。'][Math.floor(G.time) % 3])];
    case 'hu': return [npc('胡半仙算命，不準不要錢——所以我從來沒收過錢。')];
    // 寒江閣
    case 'liu':
      if (!f.liu_refused) return [{ who: { name: '柳寒煙', hero: 'f_liu_folk' }, text: '奕長風的兒子？……朱雀鑰，不是誰來要，我就會給。' }, { who: { name: '柳寒煙', hero: 'f_liu_folk' }, text: '回去吧。寒江閣不留客。' }, flag('liu_refused')];
      return [{ who: { name: '柳寒煙', hero: 'f_liu_folk' }, text: '……還不走？' }];
    case 'xiaolian':
      if (f.boss3) {
        if (!q.ball) return [npc('奕碩哥哥……我的球被那個假閣主踢進寒江了。'), startQ('ball')];
        if (q.ball === 'active') return [npc('奕碩哥哥，你有多的球嗎？'), { choice: [['送她一顆鞠', [act(() => { const i = S.bag.findIndex((it) => it.q !== 'gem' && it.b.startsWith('ball') && !Object.values(S.party).some((m) => m.eq.weapon === it)); if (i < 0) { G.events.push({ type: 'say', text: '行囊裡沒有多的鞠。' }); return; } S.bag.splice(i, 1); S.flags.ball_given = true; }), act(() => { if (S.flags.ball_given) G.events.push({ type: 'script', steps: [npc('新的球！我們一起踢！……這顆舊的給你，我縫過的，可輕了。'), gear('小蓮的新球'), doneQ('ball')] }); })]], ['下次吧', []]] }];
        return [npc('兩個人一起踢的球，越踢越輕！')];
      }
      return [npc('你也踢球？我們來比一比！師父說我偷學最快。')];
    // 瘦猴坡
    case 'aman':
      if (!q.wolves) return [npc('武大膽的鏢車讓狼群衝散了，他躲在酒缸裡不肯出來。狼，我懂。可我一個人打不完。'), { choice: [['我們去打狼', [startQ('wolves')]], ['改天', []]] }];
      if (q.wolves === 'active') { const [k, nn] = questProgress('wolves'); if (k >= nn) return [npc('狼散了。這是我們青竹寨的玉，給你。'), loot(MAPS[G.mapId].lv + 1, 'r'), money(150), doneQ('wolves')]; return [npc('山狼，打退 ' + k + ' / ' + nn + ' 頭。赤岩荒道上最多。')]; }
      return [npc('我是狼養大的。你們，比狼可靠。')];
    // 千佛寺
    case 'chu':
      if (!q.chu) return [npc('奕叡！我楚天闊每到一處就要跟你比一場——不過這回，先打退古戰場六個亡魂，再來跟我比。'), startQ('chu')];
      if (q.chu === 'active') { const [k, nn] = questProgress('chu'); if (k >= nn) return [npc('好！……我認輸。這把劍冢裡帶出來的劍，你們用得上。'), gear('劍冢遺鋒'), doneQ('chu')]; return [npc('亡魂，' + k + ' / ' + nn + '。')]; }
      return [npc('我不知道我爹是誰。可我知道，你們的爹是好人。')];
    // 武林盟府
    case 'changfeng':
      if (!f.boss_tie2) return [FATHER('叡兒，碩兒……你們不該來。'), FATHER('逃了就真成兇手了。'), FATHER('有些話，在說出口之前，最危險。我在牆上刻了字，看懂的人，自然會明白。'), RUI('爹，我們一定洗清你的冤屈。')];
      return [FATHER('半生磨刀未染塵。去吧，龍門的刀，從來不回頭。')];
  }
  return [npc('……')];
}
function hawsDone() { return [act(() => { if (S.flags.haws_hu && S.flags.haws_lian && S.quests.haws === 'active') G.events.push({ type: 'script', steps: [narr('糖葫蘆送完了。小販遠遠地朝你們揮手。'), money(30), give('bun', 2), doneQ('haws')] }); })]; }
function bunSteps() {
  return [act(() => { if (!(S.items.bun > 0)) { S.quests.bun = S.quests.bun || 'active'; G.events.push({ type: 'say', text: '沒有包子了……（雜貨鋪有賣）' }); return; } S.items.bun--; S.flags.bun_given = true; }),
    act(() => { if (S.flags.bun_given && S.quests.bun !== 'done') G.events.push({ type: 'script', steps: [MONKEY('包子！……兩位少俠，是我，瘦猴！這一個包子，我瘦猴記一輩子。'), MONKEY('我跑得最快，往後有什麼消息，我第一個告訴你們。'), MONKEY('這雙鞋你們拿去——我跑路用的，可快了。'), gear('瘦猴的快腿'), act(() => { S.quests.bun = 'done'; toast('完成任務：一個包子', 3); })] }); })];
}
// the shop list for 小販's candied haws (the quest starts there)
export function shopGreeting() {
  if (G.mapId === 'longmen' && !S.quests.haws) return [npc('小虎和阿蓮最愛我的糖葫蘆，你們替我帶兩串給他們？'), startQ('haws')];
  return [];
}
export function ringBell() {
  const n = (S.flags.bells || 0);
  return [narr('噹——鐘聲在山谷裡迴盪。'), act(() => { S.flags.bells = n + 1; if (!S.quests.bells) { S.quests.bells = 'active'; } }),
    act(() => { if ((S.flags.bells || 0) >= 2 && S.quests.bells !== 'done') G.events.push({ type: 'script', steps: [{ who: { name: '了空', hero: 'f_liaokong' }, text: '四方鐘鳴，心誠則靈！師父要是聽見了，一定高興。' }, gear('千佛念珠'), doneQ('bells')] }); })];
}
