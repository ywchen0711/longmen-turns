// 傳說 (uniques) and 套裝 (sets): fixed items themed on the 龍門 sects and people. Names and flavour are this game's own,
// drawn from the 龍門 world (WulinBricks / WulinWorld / SectsOfLongmen / LongmenWulin): its places, sects, people and moves.
// U(name, base, level, stats, flavour, extra). Bases are items.js ids: blade0-5 ball0-5 sword0-5 staff0-5 spear0-5,
// body/head/belt/boots/gloves/offhand 0-5, ring0-3, amulet0-3.
const L = [];
let n = 0;
const U = (name, b, lv, s, f, x = {}) => L.push({ id: 'u' + (++n), name, b, lv, s, f, ...x });

// ---- 刀 (奕叡's blades)
U('龍門舊刀', 'blade0', 2, { atk: 6, crit: 4, xp: 6 }, '背著它離開家門。刀舊，路新。');
U('啟程', 'blade1', 5, { atkP: 25, spd: 2, crit: 5 }, '一刀啟程萬里新。', { glow: '#5ad8ff' });
U('斷水', 'blade2', 9, { atkP: 35, ice: 8, freeze: 8 }, '二式斷水：刀過處，江水一時不流。', { glow: '#7ae4ff' });
U('環首孤刀', 'blade2', 11, { atk: 10, cdmg: 30, counter: 10 }, '孤刀一柄出龍門。');
U('刀疤的缺口刀', 'blade3', 14, { atkP: 30, bleed: 22, ls: 4 }, '刃口崩了三處，每一處都沾過血。', { glow: '#ff4a3a' });
U('血刀', 'blade3', 16, { atkP: 45, fire: 12, burn: 12, hp: -20 }, '血刀門的刀，出鞘必見紅。厲寒山說：我最恨一個「輸」字。', { glow: '#ff2a2a' });
U('九斬不留', 'blade4', 20, { atkP: 50, crit: 10, bleed: 18 }, '九斬之後，不留活口。', { glow: '#c81a1a' });
U('盟主府斬馬刀', 'blade4', 22, { atkP: 40, def: 15, brk: 20, stun: 6 }, '武林盟的儀刀，今日真的開了鋒。');
U('長風', 'blade5', 26, { atkP: 70, spd: 4, ice: 18, skill: 1 }, '半生磨刀未染塵。奕長風的刀，傳給了兒子。', { glow: '#9ae8ff' });
U('龍門', 'blade5', 29, { atkP: 90, crit: 12, cdmg: 40, dmgBoss: 25 }, '天下皆疑我，一刀啟程。', { glow: '#5ad8ff' });
// ---- 鞠 (奕碩's balls)
U('爹縫的球', 'ball0', 2, { atk: 5, hp: 15, mf: 15 }, '「這顆球，比你的命還要緊。」', { tint: { c: ['#f6f4ee', '#c8c4b8', '#16141a'] } });
U('旋風', 'ball1', 5, { atkP: 25, spd: 3, eva: 4 }, '一球踢散滿天雲。', { glow: '#9affd8' });
U('落葉回旋', 'ball2', 9, { atkP: 30, acc: 20, crit: 6 }, '繞過柱子，落葉一樣轉回來。', { glow: '#c8ffa0' });
U('小蓮的新球', 'ball2', 11, { atk: 8, regen: 6, xp: 12, mf: 20 }, '兩個人一起踢的球，越踢越輕。', { tint: { c: ['#ffe8f0', '#ff8ab0', '#8a2a4a'] } });
U('銅鈴響', 'ball3', 14, { atkP: 35, stun: 10, thu: 10 }, '鈴一響，人就定住了。', { glow: '#ffe080' });
U('十字街的蹴鞠', 'ball3', 16, { atkP: 30, gf: 60, spd: 3 }, '聽雨樓前的孩子，踢的都是這種。');
U('風起處', 'ball4', 20, { atkP: 50, spd: 5, eva: 8 }, '旋風起處見真心。', { glow: '#9affd8' });
U('流星趕月', 'ball4', 22, { atkP: 45, crit: 10, ice: 14 }, '一腳出去，夜空多了一道光。', { glow: '#8ac8ff' });
U('天罡旋風', 'ball5', 26, { atkP: 70, thu: 22, stun: 12, skill: 1 }, '風刀合璧，缺一不可。', { glow: '#ffb060' });
U('青龍鞠', 'ball5', 29, { atkP: 85, cdmg: 40, rAll: 15, qregen: 4 }, '球裡藏過一片刻著青龍的玉。', { glow: '#3ab08a', tint: { c: ['#e8fff4', '#3ab08a', '#1a5a3a'] } });
// ---- 劍 (柳寒煙's swords)
U('寒江細劍', 'sword0', 2, { atk: 5, ice: 4, eva: 3 }, '一柄細劍，比人還冷。');
U('霜飛', 'sword1', 6, { atkP: 25, ice: 7, freeze: 6 }, '劍出霜飛雪滿天。', { glow: '#bff0ff' });
U('水上飄', 'sword2', 10, { atkP: 25, spd: 4, eva: 8 }, '心若浮萍，腳下便是路。');
U('寒江三疊', 'sword2', 12, { atkP: 35, crit: 8, ice: 10 }, '一劍三疊，浪浪相催。', { glow: '#7ad0ff' });
U('聽雪', 'sword3', 15, { atkP: 40, qi: 20, qregen: 3 }, '寒江閣聽雪亭的鎮亭之劍。');
U('劍冢遺鋒', 'sword3', 17, { atkP: 45, cdmg: 35, acc: 25 }, '寒江劍冢裡，唯一沒有生鏽的一把。');
U('一劍光寒', 'sword4', 21, { atkP: 55, ice: 18, crit: 10 }, '一劍光寒十四州。', { glow: '#e8faff' });
U('素衣', 'sword4', 23, { atkP: 40, heal: 25, regen: 10, rAll: 10 }, '慈雲庵素衣劍尼的劍，刀劍無眼，人心有情。');
U('萬劍歸宗', 'sword5', 27, { atkP: 75, ice: 24, skill: 1, spd: 3 }, '落雪劍陣的最後一式。', { glow: '#9ae8ff' });
U('冰封千里', 'sword5', 29, { atkP: 80, freeze: 15, rIce: 30, cdmg: 35 }, '水能載舟，亦能覆船。', { glow: '#ffffff' });
// ---- 杖 (苦禪's staves)
U('芒鞋竹杖', 'staff0', 2, { atk: 4, hp: 25, regen: 3 }, '一杖芒鞋踏破塵。');
U('千佛木杖', 'staff1', 6, { atkP: 20, heal: 15, rAll: 6 }, '千佛寺掃地僧用了三十年的杖。');
U('四方鐘杵', 'staff2', 10, { atkP: 25, stun: 10, def: 10 }, '寺外四方的鐘，就是用它敲響的。');
U('羅漢', 'staff2', 12, { atkP: 30, hpP: 10, counter: 10 }, '十八羅漢，一杖當先。');
U('降魔', 'staff3', 15, { atkP: 40, fire: 12, brk: 15 }, '降魔杵，打的是心魔。', { glow: '#ffd060' });
U('龜息', 'staff3', 17, { atkP: 30, regen: 14, sres: 30 }, '一口氣，能憋三天三夜。');
U('拈花', 'staff4', 21, { atkP: 45, crit: 10, qs: 4 }, '拈花一笑，杖已到了。');
U('獅子吼', 'staff4', 23, { atkP: 50, stun: 14, thu: 15 }, '一吼之下，山鳥盡驚。', { glow: '#ffe080' });
U('如來', 'staff5', 27, { atkP: 70, heal: 35, skill: 1, hp: 60 }, '世間生死皆是相。', { glow: '#ffd060' });
U('不壞金身', 'staff5', 29, { atkP: 60, defP: 40, rAll: 20, thorns: 25 }, '何必執著假與真。', { glow: '#fff0a0' });
// ---- 槍 (冷笑天's spears)
U('突刺', 'spear0', 3, { atk: 6, acc: 15, crit: 4 }, '暴龍崖第一課：直刺。');
U('橫掃千軍', 'spear1', 7, { atkP: 25, brk: 12, def: 6 }, '一掃，前面就空了。');
U('炎龍勁', 'spear2', 11, { atkP: 30, fire: 12, burn: 10 }, '槍尖上燒著一條小龍。', { glow: '#ff6a3a' });
U('冷笑三聲', 'spear2', 13, { atkP: 35, crit: 8, stun: 6 }, '聽過他笑聲的人，多半已經躺在地上了。', { glow: '#ff3a4a' });
U('龍捲槍', 'spear3', 16, { atkP: 45, spd: 3, bleed: 15 }, '槍影如龍捲。');
U('暴龍擂台', 'spear3', 18, { atkP: 40, counter: 15, thorns: 12 }, '擂台上打過的人，數不清了。');
U('焚天', 'spear4', 22, { atkP: 55, fire: 20, burn: 15 }, '暴龍一怒海波翻。', { glow: '#ff4020' });
U('不動如山', 'spear4', 24, { atkP: 40, defP: 25, hp: 50, sres: 25 }, '站在崖頂十年，沒人推得動。');
U('暴龍出海', 'spear5', 28, { atkP: 80, fire: 24, crit: 10, skill: 1 }, '我笑世人看不穿。', { glow: '#ff3020' });
U('笑盡天下', 'spear5', 30, { atkP: 90, cdmg: 50, dmgBoss: 30 }, '冷笑三聲天下寒。', { glow: '#ff2a3a' });
// ---- 衣甲
U('龍門靛衣', 'body0', 2, { def: 4, hp: 20, rAll: 5 }, '刀莊的少年都穿這種靛藍長衫。');
U('熊皮', 'body1', 6, { defP: 30, hp: 30, thorns: 4 }, '黑熊自己獵來的熊皮，還帶著味道。');
U('執法黑袍', 'body2', 10, { defP: 35, sres: 20, counter: 6 }, '鐵面一張不認親。');
U('白衣淡藍', 'body2', 12, { defP: 30, eva: 8, rIce: 25 }, '寒江閣的衣裳，雪落不沾。');
U('易容刺客的夜行衣', 'body3', 15, { defP: 25, eva: 12, spd: 3 }, '別人的臉，自己的衣。');
U('紅袈裟', 'body3', 17, { defP: 40, regen: 10, heal: 20 }, '千佛座下了凡心。');
U('暴龍金鱗袍', 'body4', 21, { defP: 45, fire: 10, rFire: 30, hp: 40 }, '黑袍上印著金色龍鱗。');
U('天牢囚衣', 'body4', 23, { defP: 35, hp: 80, sres: 30 }, '鎖不住龍門一片心。');
U('盟主錦袍', 'body5', 27, { defP: 55, rAll: 20, mf: 30 }, '酒紫色的錦袍，袖子特別長。');
U('天蠶不壞衣', 'body5', 29, { defP: 70, hpP: 15, thorns: 20 }, '刀劍不入，水火不侵。');
// ---- 頭冠
U('藍頭帶', 'head0', 2, { def: 3, spd: 1, xp: 8 }, '兩條帶子在身後飛。');
U('紅頭帶', 'head0', 3, { def: 3, atk: 4, crit: 3 }, '旋風少俠的頭帶。');
U('瓜皮帽', 'head1', 6, { def: 5, gf: 50, mf: 15 }, '錢家商號的帽子，帽頂一顆紅珠。');
U('烏紗', 'head2', 10, { defP: 30, sres: 20, acc: 12 }, '執法堂的官帽，兩邊翅子一動不動。');
U('龍角金箍', 'head3', 15, { defP: 30, atk: 10, fire: 8 }, '金箍上兩隻往後掃的龍角。');
U('鬼面', 'head3', 17, { defP: 25, eva: 8, psn: 10, inner: 10 }, '畫著獠牙的白色鬼面，眼洞裡透著紅光。');
U('銀簪高髻', 'head4', 21, { defP: 35, qi: 25, rIce: 25, eva: 6 }, '高髻銀簪，一絲不亂。');
U('天機冠', 'head5', 27, { defP: 40, skill: 1, qregen: 4, mf: 25 }, '戴上它，彷彿能看見下一步。');
// ---- 腰帶
U('奕家靛帶', 'belt0', 2, { def: 2, hp: 25, regen: 2 }, '弟弟繫著哥哥的腰帶。');
U('聚義腰帶', 'belt1', 6, { def: 4, hp: 40, atk: 4 }, '吃肉喝酒，有難同當！');
U('鐵鍊', 'belt2', 10, { def: 6, stun: 6, thorns: 6 }, '鐵鎖連環，一環扣一環。');
U('金算盤帶', 'belt3', 15, { def: 8, gf: 80, mf: 20 }, '一文一釐，都要算得清清楚楚。');
U('蛟筋', 'belt4', 21, { defP: 30, hp: 70, rAll: 10 }, '寒江裡的老蛟，筋比鐵韌。');
U('不死', 'belt5', 27, { defP: 30, hpP: 20, regen: 18 }, '死而復生的人，腰上繫的就是它。');
// ---- 靴履
U('踢球鞋', 'boots0', 2, { def: 2, spd: 2, eva: 3 }, '白布鞋，鞋頭都踢破了。');
U('梯雲縱', 'boots1', 6, { def: 3, spd: 3, eva: 6 }, '心輕則身輕。');
U('瘦猴的快腿', 'boots2', 10, { def: 4, spd: 4, gf: 30 }, '打架不行，跑得最快。');
U('踏雪無痕', 'boots3', 15, { def: 6, spd: 4, rIce: 20, eva: 8 }, '雪地上不留腳印。');
U('壁虎遊牆', 'boots3', 17, { def: 6, spd: 3, acc: 20, crit: 6 }, '黑熊箱子裡的那本秘笈，原來是一雙鞋的做法。');
U('鬼影步', 'boots4', 22, { defP: 25, spd: 5, eva: 12 }, '幽冥教的步法，一步三影。');
U('凌波', 'boots5', 27, { defP: 30, spd: 6, eva: 14, mf: 20 }, '天機瀑布的水上，也走得過去。');
// ---- 護手
U('磨刀手', 'gloves0', 2, { def: 2, atk: 4, acc: 8 }, '半生磨刀，磨出一手繭。');
U('大悲掌', 'gloves1', 6, { def: 3, heal: 15, regen: 4 }, '掌中無刀，只有慈悲。');
U('赤紅真氣', 'gloves2', 10, { def: 4, fire: 10, crit: 5 }, '雙掌收於腰間，蓄起赤紅真氣。');
U('五毒掌', 'gloves3', 15, { def: 6, psn: 14, poison: 15 }, '掌中有毒，殺人於無形。');
U('紫光掌', 'gloves3', 17, { def: 6, thu: 12, inner: 12 }, '出手時，掌心泛起紫光。');
U('金剛護手', 'gloves4', 21, { defP: 25, atk: 12, counter: 12 }, '大力金剛掌。');
U('天機掌', 'gloves5', 27, { defP: 30, atkP: 0, crit: 12, eva: 10, cdmg: 30 }, '預知對手每一招。');
// ---- 暗器
U('飛石子', 'offhand0', 2, { atk: 3, stun: 5, acc: 10 }, '村裡孩子打鳥用的石子。');
U('黑風鏢', 'offhand1', 6, { atk: 5, bleed: 12, crit: 4 }, '黑風寨鏢手的鏢。');
U('醒木', 'offhand2', 10, { atk: 4, stun: 12, xp: 10 }, '醒木一聲說古今。握的是左手。');
U('透骨釘', 'offhand3', 15, { atk: 10, brk: 18, inner: 10 }, '釘進骨頭裡，拔都拔不出來。');
U('幽冥毒鏢', 'offhand3', 17, { atk: 9, psn: 15, poison: 20 }, '幽冥教的毒鏢，見血封喉。');
U('天女散花', 'offhand4', 21, { atk: 14, crit: 8, acc: 20 }, '一把撒出去，滿天都是。');
U('閻王帖', 'offhand4', 23, { atk: 12, cdmg: 30, dmgBoss: 15 }, '帖到之日，閻王收人。');
U('暴雨梨花', 'offhand5', 27, { atk: 20, bleed: 20, crit: 10 }, '一筒二十七針，避無可避。');
// ---- 戒佩
U('銅錢戒', 'ring0', 2, { gf: 30, atk: 2 }, '顧客多給的一枚銅錢，打成了戒指。');
U('包子之恩', 'ring0', 3, { hp: 20, regen: 3, mf: 10 }, '一個包子，瘦猴記一輩子。');
U('青龍玉', 'ring1', 7, { atk: 6, ice: 6, rAll: 8 }, '刻著青龍的玉。', { icon: 'I_Jade' });
U('朱雀假鑰', 'ring1', 9, { fire: 8, crit: 5, mf: 25 }, '柳寒煙先給的那一片，是假的。可也是好玉。', { icon: 'I_Ruby' });
U('白虎玉', 'ring1', 12, { atk: 10, cdmg: 20, thu: 6 }, '刻著白虎的玉。', { icon: 'I_Diamond' });
U('玄武玉', 'ring1', 14, { def: 12, hp: 40, sres: 15 }, '刻著玄武的玉。', { icon: 'I_Sapphire' });
U('左手戒', 'ring2', 15, { atk: 12, eva: 6, inner: 8 }, '戴在左手上。龍門刀，是右手出的。');
U('天牢鑰匙環', 'ring2', 17, { spd: 3, eva: 6, gf: 40 }, '劫獄那夜，從獄卒腰上摘下來的。');
U('白骨戒', 'ring2', 19, { psn: 12, ls: 5, poison: 10 }, '屠千秋的戒指，是一截指骨。');
U('寒星', 'ring3', 21, { ice: 14, crit: 8, qi: 20 }, '寒江上空最冷的一顆星。');
U('烈陽', 'ring3', 22, { fire: 14, atk: 14, hp: 30 }, '明教聖火，燒了一千年。');
U('雷音', 'ring3', 23, { thu: 18, spd: 3, stun: 6 }, '一點雷音，萬里聽見。');
U('天機環', 'ring3', 26, { skill: 1, rAll: 15, mf: 30 }, '四片鑰匙拼成的圓盤，邊上的一圈。');
U('母留', 'ring3', 29, { atkP: 0, hpP: 15, qi: 30, xp: 20, rAll: 12 }, '「雙奕出，天機變。——母留」');
// ---- 頸飾
U('青玉穗', 'amulet0', 2, { hp: 15, qi: 8, rAll: 5 }, '奕家的人，刀柄上都繫著一串青玉穗。');
U('平安符', 'amulet0', 3, { def: 5, sres: 15, regen: 2 }, '娘在廟裡求的。');
U('長命鎖', 'amulet1', 7, { hp: 40, regen: 4, rAll: 6 }, '鎖住一條小命。');
U('金珠算盤', 'amulet1', 9, { gf: 70, mf: 30 }, '錢萬里的算盤，從不離手。');
U('千佛念珠', 'amulet2', 13, { heal: 25, qregen: 3, sres: 20 }, '一百零八顆，顆顆都是佛。');
U('白骨念珠', 'amulet2', 16, { psn: 12, ls: 4, inner: 10 }, '頸上一串白骨念珠。');
U('萬妖鈴', 'amulet2', 18, { spd: 3, stun: 8, xp: 12 }, '馭妖宗的鈴，妖物一聽就乖。');
U('天機策殘頁', 'amulet3', 21, { skill: 1, crit: 8, qi: 25 }, '「天機在手萬象收」——字跡被火燒去一半。');
U('天機錄殘頁', 'amulet3', 23, { xp: 20, mf: 35, rAll: 12 }, '記著江湖上每一樁暗地裡的罪。');
U('龍門飛瀑', 'amulet3', 25, { hp: 60, qi: 30, regen: 10, qregen: 3 }, '水簾後面，藏著一道玉門。');
U('醒木聲', 'amulet3', 27, { atkP: 0, atk: 16, stun: 10, crit: 8 }, '醒木一拍，萬籟俱寂。');
U('雙奕', 'amulet3', 29, { skill: 2, atk: 12, def: 12, spd: 3 }, '風刀合璧。', { glow: '#ffd060' });
export const UNIQUES = L;

// ---- 套裝: pieces and bonuses that grow with the pieces worn (2 / 3 / full)
export const SETS = [
  { id: 'yi', name: '奕家傳承', sect: '龍門刀莊', lv: 5, bonus: { 2: { hp: 30 }, 3: { atk: 8, crit: 5 }, full: { atkP: 20, spd: 2, skill: 1 } },
    pieces: [{ id: 'yi1', name: '奕長風的佩刀', b: 'blade2', lv: 6, s: { atkP: 30, crit: 6 }, f: '刀要先穩，心要更穩。' }, { id: 'yi2', name: '磨刀石佩', b: 'ring1', lv: 5, s: { atk: 5, acc: 10 } },
      { id: 'yi3', name: '龍門靛帶', b: 'belt1', lv: 5, s: { def: 4, hp: 20 } }, { id: 'yi4', name: '奕家青玉穗', b: 'amulet1', lv: 6, s: { qi: 12, rAll: 6 } }] },
  { id: 'heifeng', name: '綠林好漢', sect: '黑風寨', lv: 7, bonus: { 2: { def: 10 }, 3: { hp: 50 }, full: { atkP: 15, thorns: 12, gf: 50 } },
    pieces: [{ id: 'hf1', name: '黑熊的熊皮襖', b: 'body1', lv: 7, s: { defP: 25, hp: 25 } }, { id: 'hf2', name: '黑風頭巾', b: 'head1', lv: 7, s: { def: 4, atk: 4 } },
      { id: 'hf3', name: '狼牙護腕', b: 'gloves2', lv: 8, s: { def: 4, bleed: 10 } }, { id: 'hf4', name: '聚義大帶', b: 'belt2', lv: 8, s: { def: 5, hp: 30 } }] },
  { id: 'hanjiang', name: '寒江煙雨', sect: '寒江閣', lv: 10, bonus: { 2: { rIce: 20 }, 3: { ice: 10, eva: 6 }, full: { freeze: 12, spd: 3, qi: 30 } },
    pieces: [{ id: 'hj1', name: '寒江閣主的細劍', b: 'sword2', lv: 11, s: { atkP: 30, ice: 8 } }, { id: 'hj2', name: '寒江銀簪', b: 'head2', lv: 10, s: { def: 5, qi: 15 } },
      { id: 'hj3', name: '淡藍水袖衣', b: 'body2', lv: 10, s: { defP: 25, eva: 5 } }, { id: 'hj4', name: '踏雪靴', b: 'boots2', lv: 11, s: { spd: 3, rIce: 15 } }] },
  { id: 'zhifa', name: '鐵面無私', sect: '執法堂', lv: 12, bonus: { 2: { sres: 20 }, 3: { def: 15, counter: 8 }, full: { stun: 10, brk: 15, defP: 20 } },
    pieces: [{ id: 'zf1', name: '鐵無私的烏紗', b: 'head3', lv: 12, s: { defP: 25, acc: 10 } }, { id: 'zf2', name: '執法鐵鍊', b: 'belt3', lv: 12, s: { def: 6, stun: 5 } },
      { id: 'zf3', name: '鐵面護手', b: 'gloves3', lv: 13, s: { def: 6, atk: 8 } }, { id: 'zf4', name: '盟主府令牌', b: 'amulet2', lv: 13, s: { sres: 15, hp: 30 } }] },
  { id: 'qianfo', name: '千佛袈裟', sect: '千佛寺', lv: 14, bonus: { 2: { regen: 6 }, 3: { heal: 20, rAll: 10 }, full: { hpP: 15, defP: 25, qregen: 4 } },
    pieces: [{ id: 'qf1', name: '苦禪的金環杖', b: 'staff3', lv: 15, s: { atkP: 35, heal: 10 } }, { id: 'qf2', name: '芒鞋', b: 'boots3', lv: 14, s: { spd: 2, hp: 30 } },
      { id: 'qf3', name: '紅袈裟衣', b: 'body3', lv: 14, s: { defP: 30, regen: 5 } }, { id: 'qf4', name: '佛前念珠', b: 'amulet2', lv: 15, s: { qi: 20, sres: 15 } }] },
  { id: 'tingyu', name: '說書人', sect: '聽雨樓', lv: 16, bonus: { 2: { xp: 15 }, 3: { mf: 40, gf: 40 }, full: { skill: 1, crit: 10, eva: 8 } },
    pieces: [{ id: 'ty1', name: '說書醒木', b: 'offhand3', lv: 16, s: { atk: 8, stun: 10 }, f: '握在左手。' }, { id: 'ty2', name: '說書方巾', b: 'head3', lv: 16, s: { defP: 20, qi: 15 } },
      { id: 'ty3', name: '說書長衫', b: 'body3', lv: 17, s: { defP: 25, eva: 6 }, f: '袖子很長，長得遮住了手腕。' }, { id: 'ty4', name: '青玉扇墜', b: 'ring2', lv: 17, s: { crit: 5, mf: 15 } }] },
  { id: 'baolong', name: '暴龍鱗', sect: '暴龍崖', lv: 19, bonus: { 2: { fire: 10 }, 3: { rFire: 30, atk: 15 }, full: { atkP: 30, cdmg: 30, burn: 12 } },
    pieces: [{ id: 'bl1', name: '暴龍金槍', b: 'spear4', lv: 20, s: { atkP: 40, fire: 12 } }, { id: 'bl2', name: '雙龍角箍', b: 'head4', lv: 19, s: { defP: 25, crit: 5 } },
      { id: 'bl3', name: '暴龍鱗衣', b: 'body4', lv: 19, s: { defP: 30, hp: 40 } }, { id: 'bl4', name: '赤焰護手', b: 'gloves4', lv: 20, s: { def: 8, fire: 8 } }] },
  { id: 'youming', name: '白骨幽冥', sect: '幽冥教', lv: 21, bonus: { 2: { psn: 12 }, 3: { poison: 15, eva: 8 }, full: { ls: 8, inner: 15, spd: 3 } },
    pieces: [{ id: 'ym1', name: '屠千秋的銀鬼面', b: 'head4', lv: 21, s: { defP: 25, psn: 10 } }, { id: 'ym2', name: '幽冥紫袍', b: 'body4', lv: 22, s: { defP: 30, eva: 6 } },
      { id: 'ym3', name: '幽冥透骨釘', b: 'offhand4', lv: 21, s: { atk: 12, brk: 12 } }, { id: 'ym4', name: '頸上白骨', b: 'amulet3', lv: 22, s: { qs: 3, rPsn: 30 } }] },
  { id: 'tianji', name: '天機遺珍', sect: '天機閣', lv: 26, bonus: { 2: { rAll: 15 }, 3: { skill: 1 }, '4': { mf: 50, qregen: 4 }, full: { atkP: 30, defP: 30, spd: 4 } },
    pieces: [{ id: 'tj1', name: '天機寶冠', b: 'head5', lv: 26, s: { defP: 35, qi: 25 } }, { id: 'tj2', name: '天機寶衣', b: 'body5', lv: 27, s: { defP: 40, hp: 60 } },
      { id: 'tj3', name: '天機鑰環', b: 'ring3', lv: 26, s: { crit: 8, rAll: 10 } }, { id: 'tj4', name: '天機凌波靴', b: 'boots5', lv: 27, s: { spd: 4, eva: 10 } }, { id: 'tj5', name: '天機策', b: 'amulet3', lv: 28, s: { skill: 1, xp: 15 }, f: '懂得它的人，可以預知江湖上每一步。' }] },
];
