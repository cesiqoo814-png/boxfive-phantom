// Copy for the open-house version: five nights, new places, people, quests and seven endings.
// New characters and events come from Leroux's 1910 novel (public domain).
import { T } from './content.js';
const b = (zh, en) => ({ zh, en });

Object.assign(T.ui, {
  map: b('地图', 'Map'),
  back: b('返回', 'Back'),
  programme: b('节目单', 'Programme'),
  progNight: b('从这一夜重来', 'Replay from this night'),
  progLocked: b('通关一次后，可以从任意一夜重来。', 'Finish once to replay any night.'),
  hints: { ...T.ui.hints, move: b('拖动视角 · 点击地面行走 · WASD 移动 · M 打开地图', 'Drag to look · click the floor to walk · WASD · M for the map'), moveTouch: b('拖动环顾 · 点地面行走 · 双指缩放', 'Drag to look · tap the floor to walk · pinch to zoom') },
  again: b('从头再来', 'Start again'),
});

T.warn = { title: b('第二天早上，信就在你枕边', 'By your pillow the next morning'), body: b('昨晚你坐了我的位子，还坐得很安稳。别忘了，吊灯很重。', 'Last night you sat in my seat, and sat there comfortably. Do remember: the chandelier is very heavy.'), sig: 'O.G.' };
T.letters.l8 = { title: b('别在吊杆的绳子上', 'Pinned to a fly rope'), body: b('布景工们说我住在地窖第五层。他们说得不对，也不全错。', 'The stagehands say I live on the fifth cellar level. They are not right, and not entirely wrong.'), sig: 'O.G.' };

// ---------- endings ----------
T.endings = {
  mask: { num: 'I', title: b('只剩面具', 'Only the Mask'), hint: b('终章里，吻他', 'In the last scene, kiss him'),
    text: b('她吻了他。他放他们走了。后来人们掀开那件斗篷，下面什么也没有，只有那张白色的半脸面具。这是音乐剧的结局。', 'She kissed him, and he let them go. When the cloak was lifted there was nothing beneath it but the white half mask. This is how the musical ends.') },
  ring: { num: 'II', title: b('埃里克死了', 'Erik Is Dead'), hint: b('终章里，把戒指还给他', 'In the last scene, give back the ring'),
    text: b('她把戒指还给了他。几个星期后，报上登出一行字：“埃里克死了。”多年以后，人们在歌剧院地窖里挖出一具骸骨，手上戴着一枚金戒指。这是勒鲁原著的结局。', 'She gave him back the ring. Weeks later a newspaper printed a single line: “Erik is dead.” Years on, a skeleton wearing a gold ring was dug up in the cellars of the Opéra. This is how Leroux’s novel ends.') },
  box: { num: 'III', title: b('五号包厢', 'Box Five'), hint: b('他足够信任你，而你第一次就把他的座位空了出来', 'He trusts you enough, and you left his seat empty the first time'),
    text: b('她和劳尔走了，你留了下来。从那以后，每晚开演前，五号包厢都为你空着。这个结局只属于你。', 'She left with Raoul. You stayed. Ever since, Box Five has been kept empty for you before every performance. This ending is yours alone.') },
  bride: { num: 'IV', title: b('湖底的新娘', 'The Bride Beneath the Lake'), hint: b('劳尔被困在镜子刑讯室，而她的心偏向那个声音', 'Raoul is trapped in the mirror room, and her heart leans toward the voice'),
    text: b('她转动了蝎子。水从地底涌上来，淹没了火药，也差点淹没了劳尔。你把他从水里拖了出来。克里斯汀没有跟上来，她留在了湖的另一边。从此，歌剧院地底偶尔传来两个人的歌声。', 'She turned the scorpion. Water rose from the depths, drowned the gunpowder and almost drowned Raoul. You dragged him out. Christine did not follow; she stayed on the far side of the lake. Now and then, two voices are heard singing beneath the Opéra.') },
  ruin: { num: 'V', title: b('歌剧院的最后一夜', 'The Opéra’s Last Night'), hint: b('劳尔被困，他不信任你，你也没找到火药', 'Raoul is trapped, Erik does not trust you, and the gunpowder was never found'),
    text: b('蚂蚱被转动了。没有人知道是谁的手。地窖里的火药被点燃，那天夜里，整个巴黎都听见了。第二天，加尼叶歌剧院只剩下大楼梯还立着。', 'The grasshopper turned. No one knows whose hand it was. The gunpowder in the cellars caught, and all of Paris heard it that night. By morning only the Grand Staircase of the Palais Garnier was still standing.') },
  truth: { num: 'VI', title: b('波斯人的手稿', 'The Persian’s Manuscript'), hint: b('集齐 8 封信，拿到波斯人的手稿，在终章交给他', 'Gather all 8 letters, find the Persian’s manuscript, and give it to him at the end'),
    text: b('你把手稿递给他。那是他的一生：集市上的“活死人”，波斯宫廷的建筑师，歌剧院地窖的设计者。他读完，沉默了很久，让你们都走了。多年以后，你把这一切写成了书。书的第一句是：“歌剧院的幽灵确实存在过。”', 'You hand him the manuscript. It is his life: the “living corpse” of the fairgrounds, architect to the Persian court, designer of the Opéra’s cellars. He reads it in a long silence, then lets you all go. Years later you write it all down. The book begins: “The Opera ghost really existed.”') },
  ghost: { num: 'VII', title: b('他还在', 'He Is Still Here'), hint: b('序幕买下八音盒，赢得所有人的心，完成全部支线', 'Buy the music box in the prologue, win everyone over, finish every quest'),
    text: b('你打开八音盒。猴子敲起铜钹，那支圆舞曲在湖底响起。他笑了，第一次。……1911 年，拍卖会上，吊灯重新亮起。所有人都抬头去看，只有你望向五号包厢：那里坐着一个人，冲你点了点头。', 'You open the music box. The monkey strikes its cymbals and the waltz rings out beneath the lake. He smiles, for the first time. … 1911. At the auction the chandelier blazes back to life. Everyone looks up. Only you look toward Box Five, where someone sits, and nods to you.') },
};

const sc = (o) => o;
Object.assign(T.scenes, {
  backstage: sc({ act: b('后台', 'Backstage'), title: b('舞台 · 后台', 'The Stage and the Wings'), where: b('幕布后面', 'Behind the curtain'),
    sub: {
      r1: b('幕布后面是另一个歌剧院：绳索、滑轮、几百盏煤气灯。', 'Behind the curtain is another opera house: ropes, pulleys, hundreds of gas jets.'),
      rope: b('你拉动吊杆的绳子。远处的布景缓缓降了下来。', 'You haul on a fly rope. Far above, a backdrop sinks into place.'),
      foot: b('脚灯亮了。空空的观众厅像一口黑色的井。', 'The footlights flare. The empty house is a black well.'),
      footoff: b('脚灯熄了。', 'The footlights go out.'),
      hat: b('你戴上梅菲斯特的帽子。镜子里的人看起来不太像好人。', 'You try on Mephistopheles’ hat. The man in the mirror does not look entirely trustworthy.'),
      bq1: b('布凯：“我见过他。没有鼻子，眼睛是两个黑窟窿，皮肤黄得像旧羊皮纸。”', 'Buquet: “I’ve seen him. No nose, two black holes for eyes, skin like old yellow parchment.”'),
      bq2: b('布凯：“他住在地窖底下。第三层以下，我们谁也不去。”', 'Buquet: “He lives down in the cellars. Below the third level, none of us go.”'),
      bq3: b('布凯：“别跟经理们说是我讲的。”', 'Buquet: “Don’t tell the managers you heard it from me.”'),
      bqgone: b('布凯的帽子还挂在钩子上。今晚没人见过他。', 'Buquet’s cap still hangs on its hook. No one has seen him tonight.'),
      page: b('提词箱里压着一页手抄的乐谱。', 'A page of handwritten music is tucked into the prompter’s box.'),
    } }),
  office: sc({ act: b('经理办公室', 'The office'), title: b('经理办公室', 'The Managers’ Office'), where: b('行政楼 · 二层', 'The administration wing'),
    sub: {
      r1: b('两位新经理，理查和蒙夏曼，接手这座剧院才几个星期。', 'The two new managers, Richard and Moncharmin, have run the house for only a few weeks.'),
      m1: b('理查：“月薪两万法郎？还要五号包厢永远空着？荒唐！”', 'Richard: “Twenty thousand francs a month? And Box Five kept empty for ever? Absurd!”'),
      m2: b('蒙夏曼：“前任经理可是乖乖照付了。”', 'Moncharmin: “Our predecessors paid without a murmur.”'),
      m3: b('理查：“那是因为他们怕鬼。我不怕。”', 'Richard: “Because they were afraid of ghosts. I am not.”'),
      m4: b('蒙夏曼：“信封又不见了。保险箱明明锁着。”', 'Moncharmin: “The envelope has gone again. And the safe was locked.”'),
      m5: b('两位经理都不在。桌上摊着一份报纸：《吊灯坠落，一人死亡》。', 'The managers are out. A newspaper lies open on the desk: CHANDELIER FALLS, ONE DEAD.'),
      safe: b('保险箱没锁。里面是一个信封，上面写着：“O.G. 先生收。”', 'The safe is unlocked. Inside, an envelope addressed: “To Monsieur O.G.”'),
      safe0: b('保险箱锁着。', 'The safe is locked.'),
      gave: b('你把信封放回经理的桌上。蒙夏曼松了一口气。', 'You put the envelope back on the managers’ desk. Moncharmin breathes again.'),
      ms: b('桌上多了一叠用波斯文写满批注的手稿。', 'A sheaf of manuscript has appeared on the desk, annotated in Persian.'),
      girygave: b('你把吉里太太的信交给了经理。理查冷笑：“我就知道是她。”', 'You hand Madame Giry’s letter to the managers. Richard sneers: “I knew it was her.”'),
    } }),
  stable: sc({ act: b('马厩', 'The stables'), title: b('马厩', 'The Stables'), where: b('地窖第一层', 'The first cellar level'),
    sub: {
      r1: b('歌剧院的地底养着马。演《先知》和《犹太女》的时候，它们要上台。', 'The Opéra keeps horses below ground. They go on stage in Le Prophète and La Juive.'),
      feed: b('你递过去一把燕麦。它用鼻子拱了拱你的手。', 'You hold out a handful of oats. It noses at your palm.'),
      empty: b('最里面的马栏空着。牌子上写着：塞萨尔。', 'The last stall is empty. The plaque reads: CÉSAR.'),
      prints: b('马蹄印穿过稻草，一直延伸到通往下层的斜坡。没有人牵着它。', 'Hoofprints cross the straw and run down the ramp to the lower levels. No one was leading it.'),
      groom: b('马夫：“塞萨尔是自己走的。马不会自己开门，先生。”', 'The groom: “César walked off on his own. Horses don’t open doors by themselves, monsieur.”'),
    } }),
  cell: sc({ act: b('终章', 'Down Once More'), title: b('镜子刑讯室', 'The Mirror Room'), where: b('湖底的家，另一侧', 'The other side of the house beneath the lake'),
    sub: {
      l1: b('六面墙全是镜子。一棵铁树在镜子里长成了一整片森林。', 'Six walls of mirror. One iron tree becomes a whole forest in the glass.'),
      l2: b('劳尔被困在这里。越来越热了。', 'Raoul is trapped in here. It is getting hotter.'),
      l3: b('隔着墙，克里斯汀在哭：“蝎子，还是蚂蚱？”', 'Through the wall, Christine is sobbing: “The scorpion, or the grasshopper?”'),
      raoul: b('劳尔：“地板下面有东西。我听见了沙沙声。”', 'Raoul: “There is something under the floor. I heard it rustle.”'),
      hatch: b('你撬开地板上的暗门。下面是一桶一桶的火药，引信一直通向墙后面。', 'You prise up a trapdoor. Below: barrel after barrel of gunpowder, a fuse running off behind the wall.'),
      fuse: b('你把引信从桶里拔了出来。', 'You pull the fuse out of the barrels.'),
      hot: b('镜子烫得没法碰。', 'The mirrors are too hot to touch.'),
      grassOk: b('蚂蚱被转动了。什么也没有发生。墙后面，他发出一声可怕的吼叫。', 'The grasshopper turns. Nothing happens. Behind the wall he lets out a terrible cry.'),
      scorp: b('蝎子被转动了。地底传来水声，越来越近。', 'The scorpion turns. Water is rushing up from below, closer and closer.'),
      saved: b('水漫过了火药。你拽着劳尔爬上了暗门。墙开了。', 'The water drowns the powder. You haul Raoul up through the trapdoor. The wall swings open.'),
    } }),
});

// roam / variant lines for the existing places
const add = (id, o) => { T.scenes[id].sub = { ...T.scenes[id].sub, ...o }; };
add('thinkofme', {
  r1: b('演出还没开始。观众厅里只开了一半的灯。', 'The show has not begun. The house lights are only half up.'),
  r1b: b('散场后的观众厅空荡荡的，只有工作灯还亮着。', 'After the show the house is empty, lit only by the work light.'),
  faust: b('台上在排《浮士德》的花园那一场。玛格丽特唱起了《珠宝之歌》。', 'On stage they rehearse the garden scene from Faust. Marguerite sings the Jewel Song.'),
  knock: b('你敲了敲包厢的柱子。声音是空的。', 'You knock on the column of the box. It sounds hollow.'),
  pass: b('柱子转开了。后面是一道往下的楼梯，湿冷的风吹了上来。', 'The column swings aside. Behind it a stair winds down; a cold, wet draught rises.'),
  passno: b('柱子转开了。下面黑得什么也看不见。今晚还是别下去了。', 'The column swings aside. Below is pitch dark. Not tonight.'),
  fan: b('座位底下有一把扇子，象牙扇骨，描着金边。', 'Under a seat lies a fan, ivory sticks, edged in gold.'),
  env: b('你把信封放在了他的椅子上。转身再看时，它已经不见了。', 'You leave the envelope on his chair. When you look back, it has gone.'),
  girynote: b('你把吉里太太的信放在扶手上。灯光闪了一下。', 'You leave Madame Giry’s letter on the armrest. The lamp flickers.'),
});
add('mirror', {
  r1: b('化妆间里还留着紫罗兰的香味。镜子上蒙着一层雾。', 'The dressing room still smells of violets. Mist clings to the mirror.'),
  card: b('花束上的卡片写着：“给小洛特。还记得海边那条红围巾吗？——劳尔”', 'The card on the bouquet: “For Little Lotte. Do you remember the red scarf by the sea? — Raoul”'),
  candle: b('你点亮了化妆台上的蜡烛。镜子里的光多了一倍。', 'You light the candles on the dressing table. The mirror doubles them.'),
  scent: b('你按了一下香水瓶。紫罗兰。和那天晚上一样。', 'You press the scent bottle. Violets. Just like that night.'),
  page: b('小提琴盒的衬里下面，夹着一页乐谱。', 'Under the lining of the violin case: a page of music.'),
  write: b('你在雾气上写了个字。它慢慢地，又被雾盖住了。', 'You write a word in the mist. Slowly the mist closes over it.'),
});
add('lake', {
  siren: b('湖面上传来歌声，很近，很甜。好像就在船边的水里。', 'A voice is singing on the water, very near, very sweet, as if just under the side of the boat.'),
  sirenGo: b('你俯身去听。一双冰冷的手抓住了你，把你往水里拖……', 'You lean over to listen. Cold hands seize you and drag you under…'),
  sirenSaved: b('有人把你拽回了船上。是个戴羔皮帽的外国人：“别听湖上的歌。那是他。”', 'Someone hauls you back into the boat: a foreigner in an astrakhan cap. “Never listen to songs on the lake. That is him.”'),
  sirenNo: b('你捂住耳朵。歌声停了，水面上冒起一串气泡。', 'You cover your ears. The singing stops; a string of bubbles breaks the surface.'),
  n5a: b('火把的光在水面上乱晃。上面的人在喊：“找到他！”', 'Torchlight lurches across the water. Voices above: “Find him!”'),
  n5b: b('劳尔比你先下来了。湖对岸，有一扇门开着。', 'Raoul came down before you. On the far shore, a door stands open.'),
  n5c: b('水面上漂着一顶礼帽。是劳尔的。他一个人往更深的地方去了。', 'A top hat floats on the water. Raoul’s. He has gone on alone, deeper in.'),
  n5d: b('前面那条船上，劳尔回过头，朝你点了点头。他记得你给他指过的路。', 'In the boat ahead, Raoul turns and nods to you. He remembers the way you showed him.'),
  n5e: b('铁栅门升起来了。门后，是湖底的家。', 'The portcullis rises. Beyond it lies the house beneath the lake.'),
  r1: b('湖面很静。你把船停在了半路上。', 'The lake is still. You let the boat drift to a halt.'),
  coin: b('硬币沉了下去，很久很久，才听见轻轻的一声。', 'The coin sinks. A long, long time later, a faint click.'),
  rat: b('一个提着灯的人从岸上走过，身后跟着成百只老鼠。“别怕，”他说，“我是捕鼠人。”', 'A man with a lantern walks along the shore, hundreds of rats at his heels. “Don’t be afraid,” he says. “I’m the rat-catcher.”'),
  cesar: b('岸边站着一匹白马，正低头喝水。是塞萨尔。', 'A white horse stands on the shore, drinking. It is César.'),
  cesarBack: b('你牵着塞萨尔往回走。它很乖，好像早就等着有人来接它。', 'You lead César back. He comes quietly, as if he had been waiting for someone.'),
  cesarStay: b('你摸了摸它的脖子，没有牵它。湖对岸，有人轻轻吹了一声口哨。', 'You stroke his neck and leave him. Across the water, someone whistles softly.'),
});
add('lair', {
  r1: b('他不在。管风琴的盖子开着，蜡烛还没灭。', 'He is not here. The organ lid is open; the candles are still burning.'),
  pass: b('他朝你点点头，拉开墙上的一块挂毯：“走这边。这条路通到五号包厢。”', 'He nods and draws back a tapestry: “This way. It comes out in Box Five.”'),
  tune: b('你把三页乐谱摆上琴架，按下第一个和弦。是那只八音盒的圆舞曲。', 'You set the three pages on the stand and play the first chord. It is the music box waltz.'),
  tuneDone: b('最后一个音落下，墙里传来咔嗒一声，一个暗格弹开了。里面是一张泛黄的照片：一个戴面具的孩子。', 'On the last note something clicks in the wall and a hidden drawer springs open. Inside, a yellowed photograph: a masked child.'),
  mirror: b('你掀开盖着的布。镜子里只有你，和你身后满屋的烛光。', 'You pull the cloth away. In the mirror there is only you, and the candlelight filling the room behind you.'),
});
add('roof', {
  r1: b('雪停了。屋顶上只剩下你的脚印。', 'The snow has stopped. Only your footprints cross the roof.'),
  scope: b('望远镜里是 1881 年的巴黎：屋顶、烟囱、塞纳河。还没有埃菲尔铁塔，它要到 1889 年才建成。点一下画面退出。', 'Paris in 1881: roofs, chimneys, the Seine. No Eiffel Tower yet; it goes up in 1889. Tap to step back.'),
  lyre: b('你拨了一下阿波罗的竖琴。铜弦没有声音，风替它唱了一句。', 'You pluck Apollo’s lyre. The bronze strings are silent; the wind sings for them.'),
  page: b('雕像底座的缝里塞着一页乐谱，边上结了一层霜。', 'A page of music is stuffed into a crack in the plinth, rimed with frost.'),
});
add('fall', {
  call: b('“埃里克！”你喊了出来。吊灯上方，那个影子停住了。', '“Erik!” you shout. Above the chandelier, the shadow stops.'),
  spared: b('吊灯还是落了下来，却砸在了空着的过道上。没有人受伤。', 'The chandelier still falls, but onto an empty aisle. No one is hurt.'),
  hurt: b('一块碎水晶划破了你的手臂。吉里太太把你扶到了门厅。', 'A shard of crystal cuts your arm. Madame Giry helps you out to the foyer.'),
});
add('masquerade', {
  r1: b('大楼梯空着。白天看，它像一座大理石的瀑布。', 'The Grand Staircase stands empty. By day it is a waterfall of marble.'),
  giry1: b('吉里太太：“五号包厢？我在那儿当了二十年领座员。他的声音，我天天都听得见。”', 'Madame Giry: “Box Five? I have kept it for twenty years. I hear his voice every night.”'),
  giry2: b('吉里太太：“他给我小费，还答应让我的梅格当上皇后。……您能替我把这封信放进五号包厢吗？”', 'Madame Giry: “He tips me, and he promised my Meg will be an empress one day. … Would you leave this letter in Box Five for me?”'),
  giry3: b('吉里太太：“谢谢您。他会知道的。”', 'Madame Giry: “Thank you. He will know.”'),
  giryHurt: b('吉里太太替你包扎好伤口：“我早就劝过他们，别惹他。”', 'Madame Giry binds your arm: “I told them not to cross him.”'),
  prog: b('你买了一份今晚的节目单。纸还是温的，刚印出来。', 'You buy tonight’s programme. The paper is still warm from the press.'),
  slide: b('你坐上扶手滑了下去。大理石冰凉，速度比你想的快。', 'You slide down the banister. The marble is cold, and faster than you expected.'),
  maskPick: b('你挑了一张面具戴上。', 'You choose a mask and put it on.'),
  persian1: b('波斯人：“我叫他埃里克。很多年前，我在波斯宫廷见过他。”', 'The Persian: “I call him Erik. Years ago I knew him at the Persian court.”'),
  persian2: b('波斯人：“他寄出的每一封信，我都想读一读。如果你找到了，记得告诉我。”', 'The Persian: “I should like to read every letter he has sent. If you find them, tell me.”'),
  persian3: b('波斯人：“你把信都找齐了？去经理办公室看看。我把手稿留在那儿了。”', 'The Persian: “You have found them all? Look in the managers’ office. I left my manuscript there.”'),
  rdYou: b('红死神径直朝你走来：“你见过我的脸。你还敢来？”', 'The Red Death walks straight up to you: “You have seen my face. And still you come?”'),
  persTop1: b('柱子后面走出一个戴羔皮帽的人：“你也跟上来了。他往地底下去了，走的是地窖第五层那条路。”', 'A man in an astrakhan cap steps from behind a column: “So you followed too. He has gone down — by the way through the fifth cellar.”'),
  persTop2: b('波斯人：“一路往下，到了湖边，别听水里的歌。他的门在湖的另一边。”', 'The Persian: “Go all the way down. At the lake, do not listen to the song in the water. His door is on the far side.”'),
  persTop3: b('波斯人：“他下一次动手，就在他那部《唐璜的胜利》首演的晚上。到时候，你得赶在劳尔前面。”', 'The Persian: “He will strike again on the night his Don Juan Triumphant opens. When it comes, you must be there before Raoul.”'),
  persTop4: b('三个月后，《唐璜的胜利》首演。', 'Three months later, Don Juan Triumphant opens.'),
  stayRing: b('克里斯汀悄悄把链子上的戒指给你看：“劳尔和我订婚了。别告诉任何人。”', 'Christine quietly shows you the ring on its chain: “Raoul and I are engaged. Tell no one.”'),
  stayEnd: b('三个月后，《唐璜的胜利》首演。', 'Three months later, Don Juan Triumphant opens.'),
  maskQ: b('舞会开始前，先挑一张面具。', 'Before the ball, choose a mask.'),
});
add('finale', {
  tune: b('你把乐谱摆上琴架。圆舞曲响起时，他转过了身。', 'You set the score on the stand. As the waltz begins, he turns round.'),
  ms: b('你把手稿递给他。他认出了自己的一生。', 'You hold out the manuscript. He recognises his own life.'),
  box7: b('你打开八音盒。猴子敲响了铜钹。', 'You open the music box. The monkey strikes its cymbals.'),
});

// ---------- new cards ----------
Object.assign(T.cards, {
  buquet: { kicker: b('人物 · 原著', 'Character · the novel'), title: b('约瑟夫·布凯', 'Joseph Buquet'),
    body: b('布凯是歌剧院的布景工头，原著里第一个说自己亲眼见过幽灵的人。小说开头不久，他被发现吊死在地窖第三层的布景之间，脖子上的绳子却不见了。', 'Buquet is the Opéra’s chief scene-shifter, and in the novel the first man to claim he has seen the Ghost with his own eyes. Early in the book he is found hanged between the flats on the third cellar level; the rope round his neck has vanished.') },
  flies: { kicker: b('剧场', 'Stagecraft'), title: b('吊杆与布景', 'Flies and Backdrops'),
    body: b('加尼叶歌剧院的舞台塔高六十米，上百根吊杆挂着成片的布景，全靠人力拉绳升降。布景工大多是从海军退役的水手：他们会打绳结，也习惯在高处干活，还忌讳在后台吹口哨。', 'The Palais Garnier’s fly tower rises sixty metres; more than a hundred battens of scenery hang there, raised and lowered by hand. Many stagehands were old navy sailors: they knew their knots, were at home aloft, and would not tolerate whistling backstage.') },
  managers: { kicker: b('人物 · 原著', 'Character · the novel'), title: b('理查与蒙夏曼', 'Richard and Moncharmin'),
    body: b('原著里，新经理理查和蒙夏曼接手时，前任经理交给他们一份“备忘录”：幽灵要求每月两万法郎的薪水，五号包厢永远留给他。两人当成玩笑，于是怪事接连发生。', 'In the novel, when Richard and Moncharmin take over, the outgoing managers hand them a memorandum: the Ghost requires a salary of 20,000 francs a month, and Box Five kept for him for ever. They take it as a joke, and strange things begin to happen.') },
  ledger: { kicker: b('账本', 'The ledger'), title: b('五号包厢的售票记录', 'Box Five’s Ticket Sales'),
    body: b('账本里，五号包厢这一栏每晚都写着同一个字：空。没有一张票卖出去，可领座员每晚都在包厢里找到小费。', 'Night after night, the column for Box Five carries the same word: empty. Not one ticket sold, yet each night the box keeper finds a tip inside.') },
  cesar: { kicker: b('原著细节', 'From the novel'), title: b('白马塞萨尔', 'César'),
    body: b('原著里，梅耶贝尔歌剧《先知》中骑的白马塞萨尔，从歌剧院的马厩里失踪了。后来人们才知道，是幽灵把它牵到了地底，用来在地窖迷宫里代步。', 'In the novel César, the white horse ridden in Meyerbeer’s Le Prophète, disappears from the Opéra’s stables. Only later is it learned that the Ghost led him underground, to carry him through the labyrinth of cellars.') },
  persian: { kicker: b('人物 · 原著', 'Character · the novel'), title: b('波斯人', 'The Persian'),
    body: b('原著里的“波斯人”，戴着羔皮帽，人称“达洛加”，曾是波斯的警察长官。他年轻时在波斯宫廷认识埃里克，是小说里最了解他的人。最后一部分故事，就是他的手稿。', 'The novel’s “Persian” wears an astrakhan cap and is known as the Daroga, once a chief of police in Persia. He knew Erik at the Persian court and understands him better than anyone; the last part of the novel is his manuscript.') },
  torture: { kicker: b('原著细节', 'From the novel'), title: b('镜子刑讯室', 'The Torture Chamber'),
    body: b('埃里克在波斯宫廷设计过一种刑讯室：六面墙都是镜子，中间一棵铁树，在镜子里映成无边的森林，热气让人产生幻觉。他在歌剧院地底也造了一间。', 'At the Persian court Erik designed a torture chamber: six mirrored walls and one iron tree, reflected into an endless forest, and heat to bring on hallucinations. He built another beneath the Opéra.') },
  scorpion: { kicker: b('原著细节', 'From the novel'), title: b('蝎子与蚂蚱', 'The Scorpion and the Grasshopper'),
    body: b('原著的高潮：埃里克给克里斯汀两个铜铸的小盒子。转动蝎子，表示她答应嫁给他；转动蚂蚱，地窖里的火药就会把整座歌剧院炸上天。', 'The novel’s climax: Erik gives Christine two little bronze boxes. Turn the scorpion and she agrees to marry him; turn the grasshopper, and the gunpowder in the cellars will blow the whole Opéra sky-high.') },
  ratcatcher: { kicker: b('原著细节', 'From the novel'), title: b('捕鼠人', 'The Rat-Catcher'),
    body: b('原著里，劳尔和波斯人在地窖里看见一颗“着火的头”朝他们飘来，后面跟着窸窸窣窣的声音。原来是歌剧院雇的捕鼠人，提着灯，赶着成群的老鼠。', 'In the novel Raoul and the Persian see a “head of fire” floating toward them through the cellars, followed by a rustling. It is only the Opéra’s rat-catcher, lantern in hand, driving his rats.') },
  siren: { kicker: b('原著细节', 'From the novel'), title: b('湖上的海妖', 'The Siren of the Lake'),
    body: b('原著里，劳尔独自划船过湖时，听见水下传来勾魂的歌声，俯身去听，差点被拖进水里。那是埃里克守湖的把戏。', 'In the novel, rowing alone across the lake, Raoul hears an enchanting voice rising from the water, leans down to listen, and is nearly dragged under. It is one of Erik’s tricks for guarding the lake.') },
  giry: { kicker: b('人物 · 原著', 'Character · the novel'), title: b('吉里太太', 'Madame Giry'),
    body: b('原著里，吉里太太是五号包厢的领座员，替幽灵传信、收小费。她相信幽灵答应过的事：她的女儿梅格，将来会当上皇后。', 'In the novel Madame Giry is the keeper of Box Five; she carries the Ghost’s letters and collects his tips. She believes his promise that her daughter Meg will one day be an empress.') },
});
