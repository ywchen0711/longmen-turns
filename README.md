# 龍門雙奕・天機行 Longmen Twins: The Road to Tianji

A pixel wuxia **turn-based RPG** in the browser, built on the architecture of 天宇江湖路 Tianyu Roads (towns, roads, inns,
shops, smiths, side tasks, the 江湖圖, saves, touch and gamepad, the code-drawn cast, calligraphy move cards and the
源雲明體 font). The fighting is no longer action: **touch a foe on the field and the spot turns into a turn-based battle.**
The cast and story are the user's 龍門 world (《龍門雙奕》, 龍門江湖); the loot is as varied as Moonshadow Castle II's.
All text is in Traditional Chinese (Tianyu Roads has no English toggle, so neither does this game).

孤刀一柄出龍門，不問前程問本心；縱使天下皆疑我，一刀啟程萬里新。

Their father 奕長風 has been framed for the murder of the Alliance chief 司徒鎮岳. The brothers 奕叡 and 奕碩 run, and the
cracked football reveals the 青龍鑰, one of the four 天機鑰. They cross 龍門, 聽雨樓, 寒江閣, 暴龍崖, 黑風寨, 古戰場, 千佛寺 and
the 武林盟府, gather the keys and climb behind 天機瀑布 to 天機閣, where the answer is "always one layer more than you
guessed".

Play: serve the folder over HTTP and open `index.html` (ES modules do not load from `file://`).

## Controls

| | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Move, climb ladders / ropes / stairs | ← → ↑ ↓ / WASD | d-pad / stick | stick |
| Jump (↓ + jump drops through a ledge) | K / Space | A | 跳 |
| Strike on the field (hit a foe first: 先發制人) | J | X | 攻 |
| Talk, open a door or chest, ring a bell | E / ↑ | RB | 談 |
| Menu (隊伍 裝備 行囊 武學 任務 江湖圖 系統) | Esc / Tab · M opens the map | Start / Back | ☰ |
| In menus and battle: choose, confirm, back | arrows, J / Enter, Esc / Backspace | d-pad, A, B | tap (tap a fighter to target it) |

## Finding the way

The HUD objective says where to go and which way (「往村東出口走（→），穿過竹林前往聽雨樓」). A gold marker sits on the goal
(chevrons and a glow at an exit, a bobbing arrow over a person or a fight, a lit ladder in a tower) and an arrow at the
screen edge points to it when it is out of view. The first time you walk, meet someone, reach an exit, a tower door or a
ladder, a short hint names the key for the keyboard, the gamepad or touch. 大嬸, 小虎 and 阿蓮 tell you the way out of 龍門村,
lingering 45 seconds brings a reminder, and the 江湖圖 rings the next stop.

## Encounters and battles

- **Foes walk the field.** Touch one and the screen freezes, ink spreads from the spot and a sword flash splits it: the
  battle is fought on the same backdrop, the party lined up on the left, the foes on the right. Afterwards you are back
  exactly where you stood.
- **Strike first** with a field slash: 先發制人, the party acts first. **Caught from behind** by a chasing foe: 遭到偷襲, the
  foes act first. Some foes on the field glow: an **elite** (精英) leads that group.
- **Commands**: 攻擊 / 武學 (costs 內力) / 防禦 (half damage, regain 內力) / 物品 / 換人 (swap with a reserve fighter) / 逃跑.
  合擊 appear at the top of 武學 when both partners stand in the line. 自動 and 倍速 toggles sit in the corner.
- **Turn order** is CTB: an order bar shows the next nine turns; speed (身法), 速↑, 速↓ and 鎖鏈 move people along it,
  heavy moves push you back.
- **Elements and 異狀**: 物 寒 炎 毒 雷 with resistances and weaknesses; 點穴 (stun), 中毒, 流血, 冰封 (a physical blow
  shatters it for 1.5×), 灼燒 (also lowers defence), 破防, 內傷 (halves healing, drains 內力), 鎖鏈 (slows). Buffs: 攻↑ 防↑
  速↑ 護體 回春 and 挑釁.
- **Move cards**: big moves show their name in calligraphy over a sweep of ink, with the user's seal; 合擊 in gold;
  bosses' in blue. Names from the sources are plain; names in 〔〕 are this game's filler.
- **Bosses** change at thresholds (marked on their bar): new moves, men called in, an **unmasking** (易容刺客 → 刀疤,
  白先生 → 司徒鎮岳). Their **ultimates are telegraphed**: the boss gathers power for one or two of his turns, a card
  says what is coming and how to answer it (全體・可防禦・可破招), and enough damage before it lands **breaks** it
  (破招, a yellow gauge under his bar) and leaves him stunned.
- **After a win**: EXP, levels with the stats before and after, new 武學, 熟練 (each skill grows from 第一重 to 第五重 with
  use, +12% power a tier; items with 「全武學」 add tiers), silver and loot. Reserve fighters get 60% of the EXP.

## Party and bosses

Looks are each character's minifig colours from the source cast files, redrawn on the gothic hero sheet; moves are their
named moves (canon) plus 〔descriptive〕 filler.

| Fighter | Weapon | Joins | Moves (canon unless in 〔〕) | Look and moves from |
|---|---|---|---|---|
| 奕叡 啟程刀客 | 刀 (ring-pommel saber) | start | 一刀啟程, 二式斷水, 〔刀穩心穩〕, 〔破陣刀〕, 〔孤刀萬里〕 | `WulinWorld/js/cast/yirui.js`, `js/moves/yidao.js`, `WulinBricks/docs/season1.html` |
| 奕碩 旋風少俠 | 鞠 (football) | start | 踢球, 旋風球, 落葉回旋踢, 〔腳下生風〕, 〔一球散雲〕 | `WulinWorld/js/cast/yishuo.js`, `js/moves/xuanfeng.js`, `season1.html` |
| 柳寒煙 寒江閣主 | 劍 | 寒江閣 | 寒江雪劍, 寒江三疊, 寒霜護體, 冰心, 霜飛雪落, 一劍光寒, 冰封千里 | `WulinWorld/js/cast/jianghu.js`, `LongmenWulin/js/data/classes.js` (寒江閣) |
| 苦禪 千佛寺住持 | 杖 (禪杖) | 千佛塔 | 大悲掌, 羅漢拳, 療傷, 金鐘罩, 獅子吼, 慈悲為懷, 龜息功, 如來神掌 | `WulinWorld/js/cast/jianghu.js`, `LongmenWulin/js/data/classes.js` (千佛寺), `SectsOfLongmen/js/data.js` |
| 冷笑天 暴龍 | 槍 | 天牢 | 突刺, 笑盡天下, 橫掃千軍, 炎龍勁, 龍捲槍, 焚天, 暴龍吞天 | `WulinWorld/js/cast/xiaotian.js`, `js/moves/xiaojin.js`, `LongmenWulin/js/data/classes.js` (暴龍崖) |

合擊: **風刀合璧** (奕叡+奕碩, canon, `season1.html`), 〔寒刀雪舞〕, 〔禪心旋風〕, 〔刀槍並舉〕, 〔暴龍旋風〕, 〔寒江禪定〕, 〔笑傲寒江〕.
冷笑天 fights with bare palms in WulinBricks but a spear in LongmenWulin; he holds a spear here (his 笑盡天下 is still a palm).

| Boss | Where | Phases and ultimates | Look from |
|---|---|---|---|
| 黑風寨寨主 黑熊 | 龍門村 | 掄棍, 重拳; calls 嘍囉; 〔黑熊撼山〕; flees at 30% | `WulinWorld/js/cast/bandits.js`, `WulinBricks/js/films/ep1.js` |
| 副盟主 鐵無私 | 聽雨樓 | 鐵鎖連環, 〔鐵尺斷案〕; 〔律條千鈞〕; 白先生 stops it at 40% | `WulinWorld/js/cast/longmen.js` |
| 易容刺客 → 刀疤 | 寒江閣 | 〔假寒江劍〕 → unmasked at 55%: 狠刀; 〔缺口連斬〕 | `bandits.js`, `season1.html` Ep 3 |
| 暴龍 冷笑天 | 暴龍崖 top | 突刺, 橫掃千軍, 炎龍勁; **笑盡天下** (2-turn charge), 暴龍吞天 (phase 2); stops at 22% | `xiaotian.js`, `xiaojin.js` |
| 鬼面護法 | 暴龍崖 top | 幽冥掌, 毒鏢; calls 幽冥刺客; **幽冥鬼爪** | `SectsOfLongmen/js/data.js`, CharacterGallery bio |
| 黑熊 (rematch) | 黑風寨寨樓 top | 綠林好漢 (buffs his men); calls 狼牙棒手, 鏢手; 〔熊撼寨樓〕 | `bandits.js` |
| 幽冥教主 屠千秋 | 黑風洞 bottom | 五毒掌, 透骨釘, 毒霧, 鬼影步; **暴雨梨花**, **萬毒噬心** (phase 2) | `SectsOfLongmen/js/data.js`, `LongmenWulin/js/data/classes.js` |
| 黑風寨二當家 刀疤 | 千佛塔 top | 狠刀, 血刀; calls men; 〔亡命一刀〕, 〔缺口連斬〕 | `bandits.js` |
| 鐵無私 (天牢) | 武林盟府 | 鐵鎖連環; **鐵面無私**; stops at 40% when he sees the carving | `longmen.js`, `season1.html` Ep 7 |
| 白先生 → 武林盟主 司徒鎮岳 | 天機瀑布 top | 〔醒木驚堂〕, 〔三分真話〕 → unmasked at 50% (life to 4600): **天機掌**, **萬象歸一**, 〔盟主公道〕; at 25% **風刀合璧** costs nothing and hits 2.5× | `longmen.js`, `season1.html` (the secret) |

## Towers (上下爬塔)

Five vertical maps with floors, ladders, ropes, stairs, gaps to jump and ledges, a foe group on every floor, chests and a
boss at the end; the camera follows up and down.

| Tower | Direction | Floors | Look |
|---|---|---|---|
| 暴龍崖 | up | 6 | a spire of red rock strata, ropes and a spiral ledge path, wind streaks, dusk sky |
| 黑風寨寨樓 | up | 5 | timber scaffolding, cross braces and plank floors, torches, a storm with lightning |
| 黑風洞 | **down** | 6 | a dark cave, stalactites, rope ladders, glowing 幽冥 fungus, a light round the party |
| 千佛塔 | up | 7 | inside the pagoda: red pillars, painted friezes, a gilt Buddha on every floor, lanterns, steep stairs |
| 天機瀑布 | up | 7 | a wet mossy cliff beside a pouring waterfall, mist, a jade gate at the top |

## Loot (兵器譜)

- **Slots**: 兵器 (each fighter's own class: 刀, 鞠, 劍, 杖, 槍), 暗器, 頭冠, 衣甲, 腰帶, 靴履, 護手, two 戒佩 (rings or jade
  pendants) and a 頸飾. 74 bases in six tiers.
- **Qualities**: 普通 (white) / 精良 (blue, 1–2 affixes) / 稀有 (yellow, 3–6 affixes, a two-word name) / 套裝 (green) /
  傳說 (gold). The drop roll is Moonshadow Castle II's: unique, then set, then rare, then magic, with magic find on
  diminishing returns; elites roll 2.6×, bosses 6×, chests 2×.
- **Affixes**: **45 prefixes** (「…的」: 寒江的 frost, 烈焰的, 蝕骨的, 霹靂的, 剛猛的 …) and **54 suffixes** (「…之」: 斷魂之 crit,
  追風之 speed, 點穴之 stun on hit, 見血之 bleed, 破甲之 armour break, 還擊之 counter …), three tiers per family. Names read
  prefix + suffix + base, e.g. 「寒江的斷魂之雁翎刀」.
- **122 uniques** and **9 sets (37 pieces)** themed on 龍門刀莊 (奕家傳承), 黑風寨 (綠林好漢), 寒江閣 (寒江煙雨), 執法堂 (鐵面無私),
  千佛寺 (千佛袈裟), 聽雨樓 (說書人, with the left-handed 醒木), 暴龍崖 (暴龍鱗), 幽冥教 (白骨幽冥) and 天機閣 (天機遺珍).
  Set bonuses grow at 2, 3 and full.
- **Sockets and 玉石**: seven stones (赤玉 藍玉 翡翠 紫晶 黃玉 白玉 墨玉) in four grades (28 gems), with a different effect in a
  weapon, armour or jewellery.
- **Smith**: 精煉 +1…+10, 開孔, 重鑄 (reroll affixes), 鑲嵌, 取玉, 合玉 (three stones into the next grade).
- **賭石**: buy an uncut stone of a kind; it opens into magic 74% / rare 18% / set 4% / unique 3%.
- **Shops** buy and sell (stock rerolls every few levels), **倉庫** at every inn (100 places), **elites** drop more and
  each kind of elite carries a unique of its own.
- **Tooltips** show base, numbers, sockets, the set and which bonuses are active, the flavour, and a comparison with what
  that fighter wears (▲▼ for attack, defence, life, 內力, speed, crit, evasion, elements, magic find, skill tiers). The
  weapon you equip is the one drawn in the fighter's hand (blade, ball colours, glow for rare / set / unique).

## Places, folk and side tasks

龍門村 (掌櫃, 小販, 阿伯, 小虎, 阿蓮, 大嬸), 聽雨樓・十字街 (白先生, 瘦猴, 錢萬里, 溫如玉, 賈八方, 胡半仙), 寒江閣 (柳寒煙, 小蓮,
獨臂漁翁, 文對仗), 瘦猴坡 (牛飽飽, 莫記得, 武大膽, 阿蠻, 胡半仙), 千佛寺 (了空, 靜慈師太, 楚天闊) and 武林盟府 (霍天下, 錢萬里, 阿蠻,
奕長風). Side tasks: 大嬸的玉簪, 糖葫蘆, 一個包子 (瘦猴, won over by one bun), 小蓮的新球, 武大膽的鏢, 胡半仙的卦, 四方鐘鳴
(WulinWorld's bells), 楚天闊的挑戰. Minor cast from `WulinWorld/js/cast/longmen.js`, `jianghu.js`, `bandits.js` and
SectsOfLongmen's heroes; their builds and robes are this game's.

## Passers-by

Every town has 路人 walking the street, stopping and looking about, and a pair chatting. They are the 50 candidates the
user chose (`js/candidates.js`), placed where they fit (`TOWN_PASSERS` in `js/game.js`): farmers, a woodcutter, a cowherd
and children in 龍門村; merchants, a 胡商, a storyteller, a drunk and a beggar on 聽雨樓's street; fishermen by 寒江閣;
monks and a nun at 千佛寺; officials, guards and the general at 武林盟府. Passers-by are drawn behind the named folk so
they never cover a talk prompt. All sprites draw at whole pixels. (The older code-drawn figure on the party's hero sheet,
`js/render.js` `drawCivil` with the builds in `js/candidates.js` and `NGEO` in `js/chars.js`, remains as a fallback.)

All of them are drawn from hand-drawn sheets: ansimuz's Gothicvania Town townsfolk (CC0, four bodies: slim man, stout
man, old man, woman, each with its own idle and walk frames), re-dressed pixel by pixel into 64 looks (`LOOKS` in
`tools/folk_npcs.py`): 斗笠, 方巾, 瓜皮帽, 頭巾, 髮髻, 烏紗帽, buns, hoods; cross-collar robes, 馬褂-like jackets, 短打,
襦裙, 袈裟, 札甲 with helmets and plumes; sashes, swords, baskets, firewood, bundles; props held in the near hand and
following it frame by frame (oil-paper umbrella, folding fans, abacuses, a whisk, a fortune-teller's banner, a staff,
spears, a club); children made by taking whole rows out of the torso and shins, guards and the general made taller by
repeating whole leg rows, the bandit giant taller and broader (whole rows and columns repeated, never scaled).
`js/folk.js` draws them (the walk frame from the ground covered, so the feet never slide); each candidate's look is
`LOOK` in `js/candidates.js`, each named townsperson's `NPC_LOOK` in `js/chars.js`, and no look walks in a town where a
named townsperson wears it. 鐵無私, 白先生, 柳寒煙, 苦禪 and 冷笑天 keep the hero-sheet figure (they fight on it).
`python -P tools/folk_npcs.py <gothicvania-town PNG/sprites> [--review hero.png]` rebuilds the sheets and
`js/folk_looks.js` (`--review`: `shots/folk_all.png`, `shots/folk_walk.png`).

## Candidate gallery

`gallery.html` shows 50 candidate townsfolk (`js/candidates.js`), animated standing or walking, beside 奕叡 and 奕碩 with a
height ruler. Each is the party's figure with its own proportions (`geo`: torso rows, shin rows and breadth columns
added or taken away by whole rows and columns; the head keeps its size). Click cards to pick, then 「複製選擇」 copies the
numbers. Picks are kept in `localStorage`. Common folk wear no cape: the cape and back plate are erased from the sheet
and the back arm and jacket drawn in code. 「眼睛：原本 / 縮小」 compares the eyes; the smaller one (`OPT.smallEyes` in
`js/cast.js`) is on in the game. `node tools/gallery.mjs` writes `shots/candidates50.png`
and `shots/eyes_compare.png`.

奕碩, the younger brother, stands 36 pixels to 奕叡's 43: whole rows are taken from the torso and shins of every
frame of his sheet (`shrink` in `js/cast.js`, `shrinkChar` in `js/render.js`).

## Releasing

Run `node tools/stamp.mjs` before every commit that touches code: it versions each module by content hash in an import
map in `index.html` and `gallery.html`, so a deploy never mixes fresh pages with cached modules (Pages caches files for
10 minutes). The smoke test refuses to run on a stale stamp, and `live.mjs` checks the published stamp. If code still
fails to load, the page shows a reload message instead of going blank. `node tools/stalecache.mjs <old-rev> .` replays
a deploy against a browser holding the old version in its cache.

## Saves, layouts

Saves go to `localStorage` under `longmen-turns-v1` (entering a place, resting at an inn). Layouts are checked at 1280×720
and at 844×390 landscape; in portrait the scene sits at the top and the battle menus and inventory fill the space below.

## Development

Plain HTML, canvas and ES modules, no build step.

- `js/battle.js` the battle engine (CTB, statuses, coroutines); `js/bui.js` its menus; `js/party.js` fighters, skills and
  合擊; `js/items.js` + `js/uniques.js` the loot; `js/inv.js` equipment, bag, shop, smith, 賭石, stash; `js/tower.js` towers;
  `js/game.js` the field; `js/story.js` every line; `js/cast.js` / `js/chars.js` the cast; `js/render.js` drawing.
- `node tools/smoke.mjs` plays the whole game to the ending (battles with skills, items, 合擊 and equipment, all five
  towers, shops, inn, smith, 賭石, stash) and fails on any console error. `node tools/smoke.mjs god` keeps the party alive.
- `node tools/npcs.mjs [key ...]` draws every townsperson against a height ruler (`shots/npcs.png`) and close-ups;
  `node tools/guide.mjs [WxH]` shoots the opening, the village exit, the party formation and a ladder climb.
- `node tools/shots.mjs [WxH]` takes every screenshot worth checking into `shots/`; `tools/thumb.mjs` makes `thumb.jpg`.
- `python tools/fonts.py <folder with GenWanMin2TW-R.otf and -SB.otf>` re-subsets the font after text changes.

Credits and licences: [CREDITS.md](CREDITS.md).
