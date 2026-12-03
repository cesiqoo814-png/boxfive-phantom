// The opera house as a map, and the five nights that move the story.
const b = (zh, en) => ({ zh, en });

// x/y: pin position on the cross-section map (with space around the building for labels); roam: scene played when you just walk in.
export const LOC = {
  roof:   { name: b('屋顶', 'The roof'), x: 675, y: 26, ax: 'start', ox: 16, oy: 5, roam: 'roof' },
  foyer:  { name: b('门厅 · 大楼梯', 'Grand Staircase'), x: 150, y: 262, ax: 'start', ox: 14, oy: 5, roam: 'masquerade' },
  box5:   { name: b('五号包厢', 'Box Five'), x: 521, y: 230, ax: 'end', ox: -14, oy: -12, roam: 'thinkofme' },
  stage:  { name: b('舞台 · 后台', 'Stage · wings'), x: 675, y: 270, ax: 'middle', ox: 0, oy: 26, roam: 'backstage' },
  office: { name: b('经理办公室', 'Managers’ office'), x: 875, y: 168, ax: 'middle', ox: 0, oy: -14, roam: 'office' },
  dress:  { name: b('化妆间', 'Dressing room'), x: 875, y: 252, ax: 'middle', ox: 0, oy: 26, roam: 'mirror' },
  stable: { name: b('马厩', 'The stables'), x: 250, y: 350, ax: 'start', ox: 14, oy: 5, roam: 'stable' },
  cell:   { name: b('镜子刑讯室', 'The mirror room'), x: 750, y: 470, ax: 'end', ox: -22, oy: 5, roam: null },
  lake:   { name: b('地下湖', 'The lake'), x: 600, y: 535, ax: 'middle', ox: 0, oy: 28, roam: 'lake' },
  lair:   { name: b('巢穴', 'The lair'), x: 905, y: 500, ax: 'end', ox: -30, oy: 46, roam: 'lair' },
};

export const NIGHTS = [null,
  { n: 1, k: b('第一夜', 'Night One'), t: b('首演之夜', 'Opening Night'), s: b('《浮士德》首演。首席女高音罢演，合唱团的克里斯汀被推上了台。', 'Faust opens. The prima donna walks out; Christine from the chorus is pushed onto the stage.'),
    main: 'box5', chain: ['thinkofme', 'mirror', 'lake', 'lair'], open: ['foyer', 'stage', 'office'],
    ev: [b('开演前可以先四处走走', 'Wander before the curtain rises'), b('准备好了，就去五号包厢看演出', 'When you are ready, take your seat in Box Five'), b('经理办公室刚收到一封奇怪的信', 'A strange letter has reached the managers')] },
  { n: 2, k: b('第二夜', 'Night Two'), t: b('屋顶之约', 'On the Roof'), s: b('克里斯汀失踪了两个星期，又回来了。今晚，她和劳尔会上屋顶。', 'Christine vanished for a fortnight and came back. Tonight she and Raoul will climb to the roof.'),
    main: 'roof', chain: ['roof'], open: ['foyer', 'box5', 'stage', 'dress', 'office', 'stable'],
    ev: [b('劳尔和克里斯汀要在屋顶说悄悄话', 'Raoul and Christine will talk in secret on the roof'), b('马厩里少了一匹马', 'A horse is missing from the stables'), b('幽灵的要求，经理们还没答应', 'The managers have not yet met the Ghost’s demands')] },
  { n: 3, k: b('第三夜', 'Night Three'), t: b('吊灯坠落', 'The Chandelier'), s: b('幽灵的要求被当成玩笑。今晚的演出照常进行。', 'The Ghost’s demands were laughed off. Tonight the show goes on.'),
    main: 'box5', chain: ['fall'], open: ['foyer', 'stage', 'dress', 'office', 'stable', 'roof'],
    ev: [b('演出开始后，去五号包厢', 'Once the show begins, go to Box Five'), b('吊灯上方，好像有人', 'Someone seems to be up above the chandelier'), b('吉里太太今晚心神不宁', 'Madame Giry is uneasy tonight')] },
  { n: 4, k: b('第四夜', 'Night Four'), t: b('新年假面舞会', 'The Masked Ball'), s: b('半年过去了。新年夜，歌剧院在大楼梯上举办假面舞会。', 'Six months on. On New Year’s Eve the Opéra holds a masked ball on the Grand Staircase.'),
    main: 'foyer', chain: ['masquerade'], open: ['box5', 'stage', 'dress', 'office', 'stable', 'roof', 'lake'],
    ev: [b('舞会在大楼梯上，记得戴面具', 'The ball is on the Grand Staircase — wear a mask'), b('有人看见红死神在楼上游荡', 'Someone saw the Red Death on the upper floors'), b('地下湖第一次对你敞开', 'The lake is open to you for the first time')] },
  { n: 5, k: b('第五夜', 'Night Five'), t: b('终章', 'Down Once More'), s: b('克里斯汀在台上被劫走了。所有人都在往地底下跑。', 'Christine has been snatched from the stage. Everyone is running down into the depths.'),
    main: 'lake', chain: ['lake', 'cell', 'finale'], open: ['foyer', 'box5', 'stage', 'dress', 'office', 'stable', 'roof'],
    ev: [b('劳尔已经先下去了', 'Raoul has already gone down'), b('地窖深处藏着火药', 'Gunpowder is hidden deep in the cellars'), b('前四夜做过的事，今晚都会算数', 'Everything you did on the first four nights counts tonight')] },
];

export const QUESTS = {
  salary: { t: b('两万法郎', 'Twenty Thousand Francs'), steps: [
    b('幽灵向经理要月薪两万法郎。去经理办公室看看', 'The Ghost wants a salary of 20,000 francs. Look in the managers’ office'),
    b('信封在保险箱里。把它放进五号包厢，还是交还经理？', 'The envelope is in the safe. Leave it in Box Five, or give it back to the managers?')] },
  cesar: { t: b('白马塞萨尔', 'César, the White Horse'), steps: [
    b('《先知》里的白马塞萨尔不见了。去马厩看看', 'César, the white horse from Le Prophète, is missing. Visit the stables'),
    b('马蹄印一直通到地底。也许在湖边能找到它', 'The hoofprints lead underground. Perhaps it is by the lake')] },
  score: { t: b('八音盒的曲子', 'The Music-Box Tune'), steps: [
    b('后台、化妆间、屋顶各藏着一页乐谱（{n}/3）', 'A page of music is hidden backstage, in the dressing room and on the roof ({n}/3)'),
    b('三页凑齐了。在巢穴的管风琴上把它弹出来', 'All three pages found. Play the tune on the organ in the lair')] },
  giry: { t: b('吉里太太的包厢', 'Madame Giry’s Box'), steps: [
    b('五号包厢的领座员吉里太太，好像知道些什么。去门厅找她', 'Madame Giry, keeper of Box Five, seems to know something. Find her in the foyer'),
    b('她托你把一封信放进五号包厢。送，还是交给经理？', 'She asks you to leave a letter in Box Five. Deliver it, or hand it to the managers?')] },
  persian: { t: b('波斯人的手稿', 'The Persian’s Manuscript'), steps: [
    b('一个戴羔皮帽的波斯人认识幽灵。集齐 8 封幽灵来信（{n}/8）', 'A Persian in an astrakhan cap knows the Ghost. Collect all 8 letters ({n}/8)'),
    b('信都齐了。经理办公室里多了一份手稿', 'You have every letter. A manuscript has turned up in the managers’ office')] },
};
export const QUEST_DONE = b('已完成', 'Done');

export const ITEMS = {
  musicbox: b('猴子八音盒', 'The monkey music box'),
  envelope: b('装着两万法郎的信封', 'An envelope of 20,000 francs'),
  girynote: b('吉里太太托付的信', 'Madame Giry’s letter'),
  page1: b('乐谱 · 第一页', 'Score, page one'), page2: b('乐谱 · 第二页', 'Score, page two'), page3: b('乐谱 · 第三页', 'Score, page three'),
  fan: b('一把落下的扇子', 'A dropped fan'),
  coin: b('一枚二十生丁', 'A twenty-centime coin'),
  manuscript: b('波斯人的手稿', 'The Persian’s manuscript'),
  mask_white: b('白色半脸面具', 'A white half mask'), mask_sun: b('金色太阳面具', 'A gold sun mask'), mask_skull: b('红色骷髅面具', 'A red skull mask'),
};

// fuzzy relationship hints (decision: no numbers on screen)
export const REL = {
  E: { name: b('埃里克', 'Erik'), lv: (v) => v <= -1 ? b('他在提防你', 'He is wary of you') : v <= 1 ? b('他还在观察你', 'He is still watching you') : v <= 3 ? b('他开始信任你了', 'He is beginning to trust you') : b('他把你当成了自己人', 'He counts you as one of his own'),
    up: b('埃里克对你多了一分信任', 'Erik trusts you a little more'), down: b('一阵寒意：他不喜欢这样', 'A sudden chill: he did not like that') },
  C: { name: b('克里斯汀', 'Christine'), lv: (v) => v <= -2 ? b('她的心偏向劳尔', 'Her heart leans toward Raoul') : v >= 2 ? b('她被那个声音吸引', 'She is drawn to the voice') : b('她还在犹豫', 'She has not decided'),
    up: b('克里斯汀望向了镜子的方向', 'Christine glances toward the mirror'), down: b('克里斯汀握紧了劳尔的手', 'Christine holds Raoul’s hand tighter') },
  R: { name: b('劳尔', 'Raoul'), lv: (v) => v <= 0 ? b('他还不认识你', 'He does not know you yet') : v === 1 ? b('他记住了你', 'He remembers you') : b('他把你当成朋友', 'He thinks of you as a friend'),
    up: b('劳尔向你点了点头', 'Raoul gives you a nod'), down: b('劳尔皱起了眉', 'Raoul frowns') },
};

// cross-section of the Palais Garnier, used as the map
export const MAP_SVG = `
<svg viewBox="0 -12 1000 650" xmlns="http://www.w3.org/2000/svg">
<defs>
  <linearGradient id="msky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14110c"/><stop offset="1" stop-color="#0b0907"/></linearGradient>
  <radialGradient id="mglw"><stop offset="0" stop-color="#ffd98a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
</defs>
<rect y="-12" width="1000" height="650" fill="url(#msky)"/>
<g fill="#1a160f" stroke="#6d5b3a" stroke-width="1.5">
  <path d="M40 310 V205 Q155 150 270 205 V310 Z"/>
  <path d="M270 310 V175 Q415 70 560 175 V310 Z"/>
  <path d="M560 310 V80 L675 40 L790 80 V310 Z"/>
  <path d="M790 310 V140 H960 V310 Z"/>
  <path d="M40 310 H450 V385 H40 Z" fill="#14110c"/>
  <path d="M450 310 H960 V500 H450 Z" fill="#14110c"/>
</g>
<path d="M90 300 h20 v-10 h20 v-10 h20 v-10 h20 v-10 h20 v-10 h20 v-10" fill="none" stroke="#8a744a" stroke-width="1.5"/>
<g stroke="#4f4230" stroke-width="1"><path d="M300 200 H360 M300 230 H360 M300 260 H360 M480 200 H540 M480 230 H540 M480 260 H540"/></g>
<rect x="510" y="222" width="22" height="16" fill="#3a2f1d" stroke="#e7bd62" stroke-width="1"/>
<line x1="415" y1="112" x2="415" y2="150" stroke="#8a744a"/>
<circle cx="415" cy="160" r="26" fill="url(#mglw)"/>
<path d="M398 156 h34 l-6 10 h-22 z" fill="#e7bd62"/>
<path d="M560 300 H790" stroke="#8a744a" stroke-width="2"/>
<path d="M566 130 V300 M784 130 V300" stroke="#7a2a22" stroke-width="6"/>
<g stroke="#3d3324"><path d="M600 110 H750 M600 125 H750"/></g>
<path d="M669 40 v-18 h12 v18 M675 22 v-10 M665 14 q10 -10 20 0" fill="none" stroke="#e7bd62" stroke-width="2"/>
<g stroke="#3d3324"><path d="M790 190 H960 M790 230 H960 M790 270 H960"/></g>
<path d="M10 310 H990" stroke="#8a744a" stroke-width="1.5"/>
<g stroke="#2e271c" stroke-dasharray="4 4"><path d="M450 345 H960 M450 380 H960 M450 415 H960 M450 450 H960"/></g>
<path d="M450 500 H960 V570 H450 Z" fill="#0c1520" stroke="#2c4157"/>
<g stroke="#2c4157" fill="none"><path d="M470 525 q10 -5 20 0 t20 0 M620 545 q10 -5 20 0 t20 0 M760 520 q10 -5 20 0 t20 0"/></g>
<path d="M880 520 V490 L905 470 L930 490 V520 Z" fill="#241d12" stroke="#8a744a"/>
<path d="M735 462 l15 -9 l15 9 v17 l-15 9 l-15 -9 z" fill="#1f1a12" stroke="#6d5b3a"/>
<path id="mpass" d="M521 236 C 560 330, 760 360, 905 492" fill="none" stroke="#e7bd62" stroke-width="1.5" stroke-dasharray="3 6" opacity="0"/>
<g id="mpins"></g>
</svg>`;

// every choice that branches the story, for the story tree on the ending screen
export const CHOICES = [
  { n: 0, key: 'auction', q: b('665 号拍品', 'Lot 665'), o: { bid: b('买下八音盒', 'Buy the music box'), let: b('让给老人', 'Let the old man have it') } },
  { n: 1, key: 'box5', q: b('他的座位', 'His seat'), o: { leave: b('空出座位', 'Leave it empty'), stay: b('坐着不动', 'Stay put') } },
  { n: 1, key: 'mirror', q: b('镜中的手', 'The hand in the mirror'), o: { take: b('握住他的手', 'Take his hand'), raoul: b('喊劳尔', 'Call Raoul') } },
  { n: 1, key: 'siren', q: b('湖上的歌声', 'The song on the lake'), o: { go: b('俯身去听', 'Listen'), ears: b('捂住耳朵', 'Cover your ears') } },
  { n: 1, key: 'unmask', q: b('他的面具', 'His mask'), o: { leave: b('不碰它', 'Leave it'), take: b('摘下来', 'Take it off') } },
  { n: 2, key: 'roof', q: b('雪中的他', 'Him in the snow'), o: { stay: b('陪他站着', 'Stand with him'), go: b('假装没看见', 'Look away') } },
  { n: 3, key: 'called', q: b('吊灯上方', 'Above the chandelier'), o: { call: b('喊他的名字', 'Call his name'), quiet: b('不出声', 'Stay silent') } },
  { n: 4, key: 'mask', q: b('舞会面具', 'Your mask'), o: { white: b('白色半脸', 'White half mask'), sun: b('金色太阳', 'Gold sun'), skull: b('红色骷髅', 'Red skull') } },
  { n: 4, key: 'redDeath', q: b('红死神', 'The Red Death'), o: { follow: b('跟上去', 'Follow him'), stay: b('留在灯下', 'Stay in the light') } },
  { n: 5, key: 'cell', q: b('蝎子还是蚂蚱', 'Scorpion or grasshopper'), o: { scorpion: b('转蝎子', 'The scorpion'), grass: b('转蚂蚱', 'The grasshopper') } },
];
export const STORY_ITEMS = ['musicbox', 'envelope', 'girynote', 'fan', 'page1', 'page2', 'page3', 'manuscript', 'mask'];
