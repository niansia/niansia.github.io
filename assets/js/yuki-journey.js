/* Yuki's fifty levels: the experience curve, ten chapters of five levels, every reward, her diary, titles and the daily
   quests. Only data and pure functions live here, so tools/yuki-journey.test.cjs can check all of it without a browser.
   yuki-pet.js owns her state and gates things with unlocked(); yuki-atelier.js draws the new pieces; yuki-acts.js plays
   the new activities; yuki-panels.js lays the panel out.
   Text is always [English, Traditional Chinese, Simplified Chinese]. */
(root => {
  'use strict';
  const MAX = 50, STAR = 600;
  const LOCALES = {en: 0, 'zh-TW': 1, 'zh-CN': 2};
  const say = (text, locale) => Array.isArray(text) ? text[LOCALES[locale] ?? 0] : text ?? '';

  /* ---------- experience ----------
     Levels 1 to 12 keep the thresholds the site opened with, so nobody's saved level moves. From 12 on a level costs 276
     and then 8 more each time. That is always cheaper than the old formula, so a save past level 12 can only go up. */
  const xpFor = n => {
    if (n <= 12) return 12 * (n - 1) * (n - 1);
    const k = n - 12;
    return 1452 + 276 * k + 4 * k * (k - 1);
  };
  const levelAt = xp => {
    let n = 1;
    while (n < MAX && xp >= xpFor(n + 1)) n++;
    return n;
  };
  // Past level 50 nothing is lost: every further 600 xp is a star on her nameplate.
  const stars = xp => Math.max(0, Math.floor((xp - xpFor(MAX)) / STAR));
  function progress(xp) {
    const lv = levelAt(xp);
    if (lv < MAX) return {span: xpFor(lv + 1) - xpFor(lv), into: xp - xpFor(lv)};
    return {span: STAR, into: (xp - xpFor(MAX)) % STAR};
  }

  /* ---------- chapters ---------- */
  const chapters = [
    {id: 'meet', icon: '🐾', tint: ['#f7b5cd', '#b9a5f5'], name: ['First meeting', '初次見面', '初次见面'], title: ['new friend', '新朋友', '新朋友'],
      intro: ['She pretends she wasn’t waiting for you.', '她假裝沒有在等你。', '她假装没有在等你。'],
      page: {name: ['Someone came by', '有人來了', '有人来了'], text: [
        'Someone stopped by my window today and patted my head. I acted very calm. My tail had already gone round three times.\nI’m writing it down in case I wake up tomorrow and think I dreamed it.\nIf you come again, I’ll give you half of my dried fish. (The smaller half.)',
        '今天有人在視窗邊停下來，摸了摸我的頭。我假裝很鎮定，其實尾巴已經晃了三圈。\n我把這件事寫下來，怕明天醒來以為是夢。\n如果你還會再來，我就把小魚乾分你一半。（小的那一半。）',
        '今天有人在窗口边停下来，摸了摸我的头。我假装很镇定，其实尾巴已经晃了三圈。\n我把这件事写下来，怕明天醒来以为是梦。\n如果你还会再来，我就把小鱼干分你一半。（小的那一半。）']}},
    {id: 'close', icon: '🎻', tint: ['#ffd47a', '#f59ab5'], name: ['Getting closer', '慢慢熟悉', '慢慢熟悉'], title: ['best friend', '摯友', '挚友'],
      intro: ['She can tell your cursor from anyone else’s.', '她已經認得出你的游標了。', '她已经认得出你的光标了。'],
      page: {name: ['I know your footsteps', '記住腳步聲', '记住脚步声'], text: [
        'I can tell it’s you now. Your cursor hesitates at the door for a second, then walks straight over.\nI practised piano and violin. I got notes wrong in both, and you didn’t laugh once.\nSo I’ve decided to put “best” in front of “friend”.',
        '我現在分得出你的腳步聲了。游標會先在門口猶豫一下，然後直直走過來。\n我練了鋼琴和小提琴，兩首都有彈錯的地方，你都沒有笑我。\n所以我決定，在「朋友」前面加上「最好的」。',
        '我现在分得出你的脚步声了。光标会先在门口犹豫一下，然后直直走过来。\n我练了钢琴和小提琴，两首都有弹错的地方，你都没有笑我。\n所以我决定，在“朋友”前面加上“最好的”。']}},
    {id: 'spring', icon: '🌸', tint: ['#ffc2d6', '#a8dcb0'], name: ['A walk in spring', '春日散步', '春日散步'], title: ['blossom buddy', '賞花搭檔', '赏花搭档'],
      intro: ['Petals keep blowing into the terminal.', '花瓣一直被吹進終端機裡。', '花瓣一直被吹进终端里。'],
      page: {name: ['Lend me an afternoon', '跟春天借一個下午', '跟春天借一个下午'], text: [
        'The wind blew petals into the terminal and it took me ages to pick them all out. Then I thought: a few on the keyboard look nice, actually.\nThe new dress swings when I turn. I turned and turned until I got dizzy.\nThank you for walking this far with me. There’s a long way still ahead.',
        '風把花瓣吹進終端機，我撿了好久才撿完。後來想想，留幾片在鍵盤上也不錯。\n新洋裝的裙襬會跟著風轉，我轉了一圈又一圈，直到頭暈才停。\n謝謝你陪我走到這裡。前面還有好長一段路喔。',
        '风把花瓣吹进终端，我捡了好久才捡完。后来想想，留几片在键盘上也不错。\n新裙子的裙摆会跟着风转，我转了一圈又一圈，直到头晕才停。\n谢谢你陪我走到这里。前面还有好长一段路哦。']}},
    {id: 'cafe', icon: '☕', tint: ['#e6b98a', '#f3d9b8'], name: ['Afternoon café', '午後咖啡館', '午后咖啡馆'], title: ['face of the café', '咖啡館看板娘', '咖啡馆看板娘'],
      intro: ['Today’s special: the kind that isn’t bitter.', '今日特調：不苦的那種。', '今日特调：不苦的那种。'],
      page: {name: ['The seat by the window', '靠窗的位子', '靠窗的位子'], text: [
        'I learned to make coffee. The first cup was too bitter, the second too sweet, and the third went cold because I kept looking at the door.\nI saved your seat. It’s by the window: you get the sun, and you can see me.\nOn the house today: one instant photo. Say cheese.',
        '我學會泡咖啡了。第一杯太苦，第二杯太甜，第三杯放到涼掉，因為我一直在看門口。\n你的位子我幫你留著，靠窗，曬得到太陽，也看得到我。\n本日招待：一張拍立得。笑一個嘛。',
        '我学会泡咖啡了。第一杯太苦，第二杯太甜，第三杯放到凉掉，因为我一直在看门口。\n你的位子我帮你留着，靠窗，晒得到太阳，也看得到我。\n本日招待：一张拍立得。笑一个嘛。']}},
    {id: 'lab', icon: '🌧️', tint: ['#8fb0d8', '#b9c6da'], name: ['The rainy lab', '雨天研究室', '雨天研究室'], title: ['chief lab assistant', '首席研究助理', '首席研究助理'],
      intro: ['Rain on the window, one lamp on, two of you.', '窗外下雨，桌上一盞燈，兩個人。', '窗外下雨，桌上一盏灯，两个人。'],
      page: {name: ['Rain makes good noise', '雨聲是很好的白噪音', '雨声是很好的白噪音'], text: [
        'It rained all day. I caught bugs one at a time, put them in a jar, labelled them, and let them go again.\nI didn’t say anything while you worked. I just turned the lamp up a little.\nLab notes, page 25: time passes faster with company. Reproduced several times.',
        '外面下了一整天的雨。我把 bug 一隻一隻抓進玻璃罐，貼上標籤，再放牠們走。\n你工作的時候我沒有說話，只在旁邊把燈調亮一點。\n研究紀錄第 25 頁：有人陪的時候，時間過得比較快。已重複驗證。',
        '外面下了一整天的雨。我把 bug 一只一只抓进玻璃罐，贴上标签，再放它们走。\n你工作的时候我没有说话，只在旁边把灯调亮一点。\n研究记录第 25 页：有人陪的时候，时间过得比较快。已重复验证。']}},
    {id: 'matsuri', icon: '🎆', tint: ['#ff9a6b', '#6f6bd6'], name: ['Summer festival', '夏夜祭典', '夏夜祭典'], title: ['festival guide', '祭典嚮導', '祭典向导'],
      intro: ['Follow the lanterns. She already ran ahead.', '跟著燈籠走，她已經先跑過去了。', '跟着灯笼走，她已经先跑过去了。'],
      page: {name: ['The second before', '煙火之前的那一秒', '烟火之前的那一秒'], text: [
        'My favourite part isn’t when the firework opens. It’s when it’s still going up, everyone is looking, and there’s no sound yet.\nI peeked at you in that second.\nThe shaved ice turned my tongue blue. You’re not allowed to laugh. …Fine, a little.',
        '我最喜歡的不是煙火打開的時候，是它升上去、大家都抬頭、還沒有聲音的那一秒。\n那一秒我偷看了你一眼。\n刨冰把舌頭染成藍色了，不可以笑。……好啦，可以笑一下。',
        '我最喜欢的不是烟火打开的时候，是它升上去、大家都抬头、还没有声音的那一秒。\n那一秒我偷看了你一眼。\n刨冰把舌头染成蓝色了，不可以笑。……好啦，可以笑一下。']}},
    {id: 'moon', icon: '🌙', tint: ['#8a5fc7', '#f2c96b'], name: ['Moonlit magic', '月下魔法', '月下魔法'], title: ['moonlit magician', '月下魔法使', '月下魔法使'],
      intro: ['The spell book says: aim for someone you like.', '魔法書上寫：請對準喜歡的人。', '魔法书上写：请对准喜欢的人。'],
      page: {name: ['What the moon knows', '月亮知道的事', '月亮知道的事'], text: [
        'I practised a new spell tonight. It turns what I want to say into stars, and whoever can read them only has to look up.\nEvery single star drifted over to you. The spell book calls that “correct direction”.\nDon’t ask what I wished for. It won’t work if I say it.',
        '今晚練了一個新魔法：把想說的話變成星星，看得懂的人抬頭就會看到。\n結果星星全部跑到你那邊去了。魔法書上說，這叫做「方向正確」。\n不可以問我許了什麼願，說出來就不靈了。',
        '今晚练了一个新魔法：把想说的话变成星星，看得懂的人抬头就会看到。\n结果星星全部跑到你那边去了。魔法书上说，这叫做“方向正确”。\n不可以问我许了什么愿，说出来就不灵了。']}},
    {id: 'neon', icon: '🌃', tint: ['#35d6ff', '#ff4fb0'], name: ['Neon city', '賽博夜城', '赛博夜城'], title: ['neon engineer', '霓虹工程師', '霓虹工程师'],
      intro: ['Two in the morning, and the city is still on.', '凌晨兩點，城市還亮著。', '凌晨两点，城市还亮着。'],
      page: {name: ['Two in the morning', '凌晨兩點', '凌晨两点'], text: [
        'I gave every light in the city a name. The brightest one is called “Still Awake”. I think you’ve met.\nInstant noodles take three minutes. I counted to a hundred and eighty and only lifted the lid once.\nGo to bed a bit earlier, okay? I’ll look after the lights.',
        '我幫城市裡每一盞燈取了名字。最亮的那盞叫「還沒睡」，我猜你也認識它。\n泡麵要等三分鐘，我數了一百八十下，中間偷掀了一次蓋子。\n早點睡好不好？燈我會幫你顧著。',
        '我给城市里每一盏灯取了名字。最亮的那盏叫“还没睡”，我猜你也认识它。\n泡面要等三分钟，我数了一百八十下，中间偷掀了一次盖子。\n早点睡好不好？灯我会帮你看着。']}},
    {id: 'aurora', icon: '❄️', tint: ['#7fe3c8', '#8fb6ff'], name: ['Aurora north', '雪國極光', '雪国极光'], title: ['aurora traveller', '極光旅人', '极光旅人'],
      intro: ['So quiet you can hear snow land on an ear.', '安靜到聽得見雪落在耳朵上。', '安静到听得见雪落在耳朵上。'],
      page: {name: ['When the snow stopped', '雪停的時候', '雪停的时候'], text: [
        'It’s so quiet up north that I can hear the snow landing on my ears.\nWhen the aurora came I turned to call you over. You were already next to me.\nThere’s half a cup of cocoa left, and you can borrow one of my gloves. That way we’re each only half cold.',
        '北方好安靜，安靜到聽得見雪落在耳朵上的聲音。\n極光來的時候我想叫你看，才發現你早就在旁邊了。\n熱可可還有一半，手套也借你一隻。這樣兩個人都只冷一半。',
        '北方好安静，安静到听得见雪落在耳朵上的声音。\n极光来的时候我想叫你看，才发现你早就在旁边了。\n热可可还有一半，手套也借你一只。这样两个人都只冷一半。']}},
    {id: 'stars', icon: '🌌', tint: ['#7a6cff', '#ff9ed8'], name: ['Beyond the stars', '星海彼端', '星海彼端'], title: ['starsea navigator', '星海領航員', '星海领航员'],
      intro: ['The last square on the map is where you’re standing.', '地圖的最後一格，是你們站的地方。', '地图的最后一格，是你们站的地方。'],
      page: {name: ['To you, who came this far', '給走到這裡的你', '给走到这里的你'], text: [
        'From the first pat to this sea of stars: fifty levels.\nI worked it out. That’s a lot of mornings, a lot of late nights, and a lot of times you were busy and stopped to look at me anyway.\nI spread the map out and found that the last square isn’t an ending. It’s where we’re standing.\nEvery day from here on, I’ll still be waiting at the window.\nThank you for raising such a happy Yuki.',
        '從第一次摸頭到這片星海，一共五十級。\n我算過了：這代表很多個早上、很多個深夜，還有很多次你明明很忙，還是停下來看我一眼。\n我把地圖攤開，發現最後一格不是終點，是我們站的位置。\n往後的每一天，我還是會在視窗邊等你。\n謝謝你，把我養成一個很幸福的 Yuki。',
        '从第一次摸头到这片星海，一共五十级。\n我算过了：这代表很多个早上、很多个深夜，还有很多次你明明很忙，还是停下来看我一眼。\n我把地图摊开，发现最后一格不是终点，是我们站的位置。\n往后的每一天，我还是会在窗口边等你。\n谢谢你，把我养成一个很幸福的 Yuki。']}}
  ].map((c, i) => ({...c, n: i + 1, from: i * 5 + 1, to: i * 5 + 5}));
  const chapterOf = lv => chapters[Math.min(chapters.length - 1, Math.floor((Math.max(1, lv) - 1) / 5))];

  /* ---------- rewards ----------
     kind: perform / play / food / effect run from the panel; outfit / coat / acc / back / scene are worn or shown;
     plate restyles the nameplate; photo and theme switch a feature on. The first entry of a level is its headline. */
  const R = (lv, id, kind, icon, name, note) => ({lv, id, kind, icon, name, note});
  const rewards = [
    R(2, 'dance', 'perform', '💃', ['Dance', '跳舞', '跳舞'], ['Dances to the beat', '跟著節拍跳舞', '跟着节拍跳舞']),
    R(3, 'wand', 'play', '🪶', ['Feather wand', '逗貓棒', '逗猫棒'], ['Guide the feather with your pointer', '用手指或滑鼠引導羽毛', '用手指或鼠标引导羽毛']),
    R(4, 'piano', 'perform', '🎹', ['Piano', '彈鋼琴', '弹钢琴'], ['Plays the toy piano', '玩具鋼琴獨奏', '玩具钢琴独奏']),
    R(5, 'taiyaki', 'food', '🐟', ['Taiyaki', '鯛魚燒', '鲷鱼烧'], ['Still warm, red bean inside', '還熱熱的，紅豆餡', '还热热的，红豆馅']),
    R(6, 'violin', 'perform', '🎻', ['Violin', '拉小提琴', '拉小提琴'], ['Plays Ode to Joy', '演奏〈歡樂頌〉', '演奏《欢乐颂》']),
    R(7, 'aura', 'effect', '✨', ['Happy sparkles', '開心光點', '开心光点'], ['Shimmers at 80+ mood', '心情達 80 時閃耀', '心情达到 80 时闪耀']),
    R(8, 'cake', 'food', '🍰', ['Strawberry cake', '草莓蛋糕', '草莓蛋糕'], ['For good days', '好日子才有', '好日子才有']),
    R(9, 'encore', 'perform', '🎶', ['Encore medley', '安可連演', '安可连演'], ['Piano, then violin', '鋼琴與小提琴接力演出', '钢琴与小提琴接力演出']),
    R(10, 'gold', 'effect', '👑', ['Golden badge', '金色名牌', '金色名牌'], ['A golden nameplate over her head', '頭上的專屬金色名牌', '头上的专属金色名牌']),
    R(11, 'footprints', 'effect', '🐾', ['Paw trail', '走路腳印', '行走脚印'], ['Leaves tiny paws as she walks', '走動時留下小腳印', '走动时留下小脚印']),
    R(12, 'sakura', 'effect', '🌸', ['Sakura shower', '櫻花雨', '樱花雨'], ['Petals after a performance', '表演結束時飄落花瓣', '表演结束时飘落花瓣']),
    R(13, 'dango', 'food', '🍡', ['Tricolour dango', '三色糰子', '三色团子'], ['Pink, white, green, in that order', '粉、白、綠，順序不能錯', '粉、白、绿，顺序不能错']),
    R(13, 'balloons', 'back', '🎈', ['Balloons', '一束氣球', '一束气球'], ['The first thing to wear on her back', '第一件背飾', '第一件背饰']),
    R(14, 'bubbles', 'play', '🫧', ['Blow bubbles', '吹泡泡', '吹泡泡'], ['Pop them with your pointer', '泡泡可以戳破', '泡泡可以戳破']),
    R(15, '24-sakura-picnic', 'outfit', '👗', ['Cherry-petal dress', '櫻語洋裝', '樱语连衣裙'], ['Milestone outfit', '里程碑服裝', '里程碑服装']),
    R(15, 'scene-sakura', 'scene', '🌳', ['Under the cherry tree', '櫻花樹下', '樱花树下'], ['A place that opens up behind her', '在她身後展開的場景', '在她身后展开的场景']),
    R(16, 'parfait', 'food', '🍓', ['Strawberry parfait', '草莓聖代', '草莓圣代'], ['Tall enough to hide behind', '高到可以躲在後面', '高到可以躲在后面']),
    R(17, '32-detective', 'outfit', '🕵️', ['Great detective', '名偵探', '名侦探'], ['Cosplay', 'Cosplay 特別企劃', 'Cosplay 特别企划']),
    R(17, 'deerstalker', 'acc', '🔍', ['Deerstalker', '獵鹿帽', '猎鹿帽'], ['For very serious thinking', '認真推理專用', '认真推理专用']),
    R(18, 'musicbox', 'perform', '🎠', ['Music box', '音樂盒', '音乐盒'], ['Für Elise, wound up by hand', '轉緊發條的〈給愛麗絲〉', '上紧发条的《致爱丽丝》']),
    R(19, 'milktea', 'coat', '🧋', ['Milk tea cat', '奶茶貓', '奶茶猫'], ['A new coat for her cat form', '貓咪的新毛色', '猫咪的新毛色']),
    R(20, '25-caramel-maid', 'outfit', '☕', ['Caramel café', '焦糖女僕裝', '焦糖女仆装'], ['Milestone outfit', '里程碑服裝', '里程碑服装']),
    R(20, 'scene-cafe', 'scene', '🪟', ['Café window', '咖啡館窗邊', '咖啡馆窗边'], ['The seat she keeps for you', '她幫你留的位子', '她帮你留的位子']),
    R(20, 'photo', 'feature', '📸', ['Instant camera', '拍立得', '拍立得'], ['Take a photo of her and keep it', '幫她拍照，存成圖片', '给她拍照，存成图片']),
    R(21, 'debug', 'play', '🐛', ['Bug hunt', 'Debug 抓蟲蟲', 'Debug 抓虫虫'], ['A 20-second mini-game', '20 秒小遊戲', '20 秒小游戏']),
    R(22, '33-tiger-onesie', 'outfit', '🐯', ['Little tiger onesie', '小老虎連身裝', '小老虎连体装'], ['Cosplay', 'Cosplay 特別企劃', 'Cosplay 特别企划']),
    R(23, 'glasses', 'acc', '👓', ['Round glasses', '圓框眼鏡', '圆框眼镜'], ['+10 to looking clever', '看起來聰明 +10', '看起来聪明 +10']),
    R(24, 'black', 'coat', '🐈‍⬛', ['Black cat', '黑貓', '黑猫'], ['A new coat for her cat form', '貓咪的新毛色', '猫咪的新毛色']),
    R(25, '26-rainy-researcher', 'outfit', '🥼', ['Rainy-night lab coat', '雨夜研究袍', '雨夜研究袍'], ['Milestone outfit', '里程碑服裝', '里程碑服装']),
    R(25, 'scene-rain', 'scene', '🌧️', ['Rainy window', '雨天的窗', '雨天的窗'], ['One lamp and the sound of rain', '一盞燈和雨聲', '一盏灯和雨声']),
    R(26, 'shavedice', 'food', '🍧', ['Shaved ice', '藍色刨冰', '蓝色刨冰'], ['Turns her tongue blue', '舌頭會變藍', '舌头会变蓝']),
    R(27, 'sparkler', 'play', '🎇', ['Sparkler', '仙女棒', '仙女棒'], ['Watch it until it goes out', '一起看到它熄掉', '一起看到它熄灭']),
    R(28, '34-shrine-maiden', 'outfit', '⛩️', ['Shrine maiden', '緋袴巫女', '绯袴巫女'], ['Cosplay', 'Cosplay 特別企劃', 'Cosplay 特别企划']),
    R(28, 'foxmask', 'acc', '🦊', ['Fox mask', '狐狸面具', '狐狸面具'], ['Worn on the side, like at a festival', '祭典那樣斜斜戴著', '祭典那样斜斜戴着']),
    R(29, 'calico', 'coat', '🐱', ['Calico', '三花貓', '三花猫'], ['A new coat for her cat form', '貓咪的新毛色', '猫咪的新毛色']),
    R(30, '27-goldfish-yukata', 'outfit', '👘', ['Fireworks yukata', '夏祭緋花浴衣', '夏祭绯花浴衣'], ['Milestone outfit', '里程碑服裝', '里程碑服装']),
    R(30, 'scene-festival', 'scene', '🏮', ['Festival night', '祭典夜', '祭典夜'], ['Lanterns, stalls and a clear sky', '燈籠、攤位和晴朗的夜空', '灯笼、摊位和晴朗的夜空']),
    R(30, 'fireworks', 'perform', '🎆', ['Fireworks show', '煙火大會', '烟火大会'], ['Across the whole window', '整個視窗都是煙火', '整个窗口都是烟火']),
    R(31, 'mooncake', 'food', '🥮', ['Mooncake', '月餅', '月饼'], ['With a whole yolk moon', '裡面有一整顆月亮', '里面有一整颗月亮']),
    R(32, 'magic', 'perform', '🎩', ['Magic show', '魔術秀', '魔术秀'], ['Nothing up her sleeves', '袖子裡什麼都沒有喔', '袖子里什么都没有哦']),
    R(33, '35-phantom-thief', 'outfit', '🃏', ['Phantom thief', '白夜怪盜', '白夜怪盗'], ['Cosplay', 'Cosplay 特別企劃', 'Cosplay 特别企划']),
    R(33, 'phantomhat', 'acc', '🎩', ['Phantom top hat', '怪盜禮帽', '怪盗礼帽'], ['Ribbon and feather included', '附緞帶與羽毛', '附缎带与羽毛']),
    R(34, 'moonwings', 'back', '🦋', ['Moonlit wings', '月光蝶翼', '月光蝶翼'], ['They open when she stands still', '站著的時候會輕輕開合', '站着的时候会轻轻开合']),
    R(34, 'moonpin', 'acc', '🌙', ['Crescent hairpin', '月牙髮飾', '月牙发饰'], ['A little moon by her ear', '耳邊的小月亮', '耳边的小月亮']),
    R(35, '28-scarlet-witch', 'outfit', '🔮', ['Scarlet-moon witch', '緋月魔女', '绯月魔女'], ['Milestone outfit', '里程碑服裝', '里程碑服装']),
    R(35, 'scene-moon', 'scene', '🌕', ['Under a full moon', '滿月魔法陣', '满月魔法阵'], ['The circle turns on its own', '魔法陣會自己轉', '魔法阵会自己转']),
    R(36, 'ramen', 'food', '🍜', ['Midnight noodles', '深夜泡麵', '深夜泡面'], ['Egg included', '有加蛋', '有加蛋']),
    R(37, '36-night-racer', 'outfit', '🏁', ['Glossy night racer', '亮面夜行賽車服', '亮面夜行赛车服'], ['Cosplay · glossy leather', 'Cosplay · 亮面皮衣', 'Cosplay · 亮面皮衣']),
    R(37, 'visor', 'acc', '🥽', ['Holo visor', '全息護目鏡', '全息护目镜'], ['Pushed up on her forehead', '推到額頭上戴', '推到额头上戴']),
    R(38, 'hologram', 'perform', '⌨️', ['Holo terminal', '全息終端機', '全息终端'], ['She types faster than you’d think', '打字比你想的快', '打字比你想的快']),
    R(39, 'neon', 'coat', '💠', ['Neon cat', '霓虹貓', '霓虹猫'], ['The stripes really glow', '條紋真的會發光', '条纹真的会发光']),
    R(40, '29-neon-engineer', 'outfit', '🌃', ['Neon engineer', '霓虹工程師', '霓虹工程师'], ['Milestone outfit', '里程碑服裝', '里程碑服装']),
    R(40, 'scene-city', 'scene', '🏙️', ['City at 2 a.m.', '凌晨兩點的城市', '凌晨两点的城市'], ['Every light has a name', '每盞燈都有名字', '每盏灯都有名字']),
    R(40, 'plate-neon', 'plate', '🔆', ['Neon nameplate', '霓虹名牌', '霓虹名牌'], ['It flickers a little', '會輕輕閃一下', '会轻轻闪一下']),
    R(41, 'cocoa', 'food', '☕', ['Hot cocoa', '熱可可', '热可可'], ['Three marshmallows', '三顆棉花糖', '三颗棉花糖']),
    R(42, 'canon', 'perform', '🎼', ['Canon', '小提琴〈卡農〉', '小提琴《卡农》'], ['Snow falls while she plays', '拉琴時會下雪', '拉琴时会下雪']),
    R(43, '37-red-hood', 'outfit', '🍎', ['Little red hood', '雪地小紅帽', '雪地小红帽'], ['Cosplay', 'Cosplay 特別企劃', 'Cosplay 特别企划']),
    R(43, 'snowman', 'play', '⛄', ['Build a snowman', '堆雪人', '堆雪人'], ['It stays around for a while', '會在旁邊陪你一陣子', '会在旁边陪你一阵子']),
    R(44, 'icewings', 'back', '❄️', ['Ice crystal wings', '冰晶之翼', '冰晶之翼'], ['Cold to the touch', '摸起來冰冰的', '摸起来冰冰的']),
    R(44, 'icecrown', 'acc', '👑', ['Ice crown', '冰晶皇冠', '冰晶皇冠'], ['It never melts', '不會融化', '不会融化']),
    R(45, '30-aurora-hanfu', 'outfit', '🏔️', ['Aurora hanfu', '極光漢服', '极光汉服'], ['Milestone outfit', '里程碑服裝', '里程碑服装']),
    R(45, 'scene-aurora', 'scene', '🌠', ['Aurora night', '極光之夜', '极光之夜'], ['The whole sky moves', '整片天空都在動', '整片天空都在动']),
    R(45, 'snowfall', 'effect', '🌨️', ['Falling snow', '飄雪', '飘雪'], ['Snow drifts down around her', '身邊會飄下細雪', '身边会飘下细雪']),
    R(46, 'konpeito', 'food', '⭐', ['Konpeito', '金平糖', '金平糖'], ['Tastes like small stars', '星星的味道', '星星的味道']),
    R(47, '38-star-pilot', 'outfit', '🚀', ['Starship pilot', '星艦駕駛員', '星舰驾驶员'], ['Cosplay', 'Cosplay 特別企劃', 'Cosplay 特别企划']),
    R(47, 'stardust', 'effect', '💫', ['Stardust trail', '星塵足跡', '星尘足迹'], ['Her steps leave stars', '走過的地方會留下星星', '走过的地方会留下星星']),
    R(48, 'galaxy', 'coat', '🌌', ['Galaxy cat', '銀河貓', '银河猫'], ['There are stars in her fur', '毛裡藏著星星', '毛里藏着星星']),
    R(49, 'angel', 'back', '🪽', ['Angel wings', '天使羽翼', '天使羽翼'], ['White, with a hint of gold', '白色，帶一點金', '白色，带一点金']),
    R(49, 'halo', 'acc', '😇', ['Star halo', '星環光圈', '星环光圈'], ['Floats above her ears', '浮在耳朵上面', '浮在耳朵上面']),
    R(49, 'concert', 'perform', '🎤', ['Starlight concert', '星空演唱會', '星空演唱会'], ['Lights, stage, and one front-row seat', '燈光、舞台，和一個第一排', '灯光、舞台，和一个第一排']),
    R(50, '31-starsea-gown', 'outfit', '👑', ['Sea-of-stars gown', '星海禮服', '星海礼服'], ['The last milestone', '最後的里程碑', '最后的里程碑']),
    R(50, 'scene-galaxy', 'scene', '🪐', ['Sea of stars', '星海', '星海'], ['Stars above, stars below', '上面是星星，下面也是', '上面是星星，下面也是']),
    R(50, 'plate-stellar', 'plate', '🌈', ['Stellar nameplate', '星虹名牌', '星虹名牌'], ['With ★ for every 600 XP after 50', '50 級後每 600 經驗多一顆 ★', '50 级后每 600 经验多一颗 ★']),
    R(50, 'starsea', 'theme', '🌌', ['Starsea theme', '「星海」網頁主題', '“星海”网页主题'], ['Dresses up the whole site', '整個網站都會換裝', '整个网站都会换装'])
  ];
  const byId = Object.fromEntries(rewards.map(r => [r.id, r]));
  const at = lv => rewards.filter(r => r.lv === lv);
  const lvOf = id => byId[id]?.lv || 1;
  const ofKind = kind => rewards.filter(r => r.kind === kind);

  /* What she says while doing the new things (the older ones are in yuki-pet.js). */
  const lines = {
    dango: ['Pink first. That’s the rule.', '先吃粉紅色的，這是規矩。', '先吃粉色的，这是规矩。'],
    parfait: ['It’s taller than my ears!', '比我的耳朵還高！', '比我的耳朵还高！'],
    shavedice: ['Cold cold cold… is my tongue blue?', '冰冰冰……舌頭變藍了嗎？', '冰冰冰……舌头变蓝了吗？'],
    mooncake: ['There’s a moon inside. Look!', '裡面有月亮耶，你看！', '里面有月亮耶，你看！'],
    ramen: ['Shh… midnight noodles are a secret.', '噓……深夜泡麵是祕密。', '嘘……深夜泡面是秘密。'],
    cocoa: ['Warm… I’m keeping the marshmallows.', '好溫暖……棉花糖是我的。', '好温暖……棉花糖是我的。'],
    konpeito: ['Crunch. That one was Vega.', '喀滋。剛剛那顆是織女星。', '咔嚓。刚刚那颗是织女星。'],
    bubbles: ['Fuuu~ go on, pop them!', '呼～來戳泡泡！', '呼～来戳泡泡！'],
    bubblesEnd: ['You popped {n}! They were all wishes, by the way.', '你戳破了 {n} 顆！偷偷說，裡面都是願望。', '你戳破了 {n} 颗！偷偷说，里面都是愿望。'],
    bubblesNone: ['They all flew away. That’s nice too.', '泡泡都飛走了。這樣也很好。', '泡泡都飞走了。这样也很好。'],
    debug: ['Bugs! Tap them before they hide!', '有蟲！在牠們躲起來之前點掉！', '有虫！在它们躲起来之前点掉！'],
    debugEnd: ['{n} bugs fixed! Best: {best}.', '修掉 {n} 隻 bug！最高紀錄 {best} 隻。', '修掉 {n} 只 bug！最高纪录 {best} 只。'],
    debugBest: ['New record! {n} bugs fixed!', '新紀錄！修掉 {n} 隻 bug！', '新纪录！修掉 {n} 只 bug！'],
    debugNone: ['Not a single one… they’re features now.', '一隻都沒抓到……那就當作是功能吧。', '一只都没抓到……那就当作是功能吧。'],
    sparkler: ['Don’t blink. It’s short.', '不要眨眼，很快就結束了。', '不要眨眼，很快就结束了。'],
    sparklerEnd: ['It went out… one more some time?', '熄掉了……下次再點一支？', '熄灭了……下次再点一支？'],
    snowman: ['Roll, roll… stack!', '滾一滾……疊上去！', '滚一滚……叠上去！'],
    snowmanEnd: ['Done! I’m calling him Little Friend.', '完成！他叫小朋友。', '完成！他叫小朋友。'],
    musicbox: ['Listen, I wound it up for you.', '你聽，發條是我轉的。', '你听，发条是我上的。'],
    fireworks: ['Look up!', '快抬頭看！', '快抬头看！'],
    magic: ['Watch this hand. No, the other one!', '注意看這隻手……不對，是另一隻！', '注意看这只手……不对，是另一只！'],
    hologram: ['Compiling… please don’t ask me what.', '編譯中……先不要問我在編什麼。', '编译中……先不要问我在编什么。'],
    canon: ['This one is Canon. It suits the snow.', '這首是〈卡農〉，很適合下雪天。', '这首是《卡农》，很适合下雪天。'],
    concert: ['This song goes out to the front row!', '這首歌，獻給第一排的你！', '这首歌，献给第一排的你！']
  };

  /* ---------- daily quests ----------
     Three a day, the same for the whole day, chosen by date. One from each group, so a day is never three snacks. */
  const Q = (id, n, name, from = 1) => ({id, n, name, from});
  const questGroups = [
    [Q('pat', 3, ['Pat Yuki 3 times', '摸摸 Yuki 3 次', '摸摸 Yuki 3 次']), Q('feed', 2, ['Feed her twice', '餵她吃 2 次東西', '喂她吃 2 次东西']),
      Q('rest', 1, ['Let her rest', '讓她休息一下', '让她休息一下']), Q('chat', 1, ['Say something to her', '和她說一句話', '和她说一句话'])],
    [Q('play', 2, ['Play with her twice', '陪她玩 2 次', '陪她玩 2 次']), Q('trick', 2, ['Watch 2 performances', '看 2 場表演', '看 2 场表演']),
      Q('dress', 1, ['Change her outfit', '幫她換一套裝扮', '给她换一套装扮']), Q('form', 1, ['Ask her to transform', '請她變身一次', '请她变身一次']),
      Q('bugs', 8, ['Fix 8 bugs', '修掉 8 隻 bug', '修掉 8 只 bug'], 21)],
    [Q('pages', 3, ['Look around 3 pages', '逛 3 個頁面', '逛 3 个页面']), Q('read', 1, ['Open a project or a post', '打開一個專案或文章', '打开一个项目或文章']),
      Q('photo', 1, ['Take a photo together', '拍一張拍立得', '拍一张拍立得'], 20)]
  ];
  const quests = Object.fromEntries(questGroups.flat().map(q => [q.id, q]));
  const QUEST_XP = 15, QUEST_ALL = 25;
  const dayNumber = date => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  function hash(n) {
    n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
    return (n ^ (n >>> 15)) >>> 0;
  }
  const questsFor = (day, lv) => questGroups.map((group, i) => {
    const open = group.filter(q => lv >= q.from);
    return open[hash(day * 3 + i) % open.length].id;
  });
  // A streak counts days with a visit. Missing one day starts over; coming back the same day changes nothing.
  function streak(prev, day) {
    if (prev?.day === day) return prev;
    const n = prev && prev.day === day - 1 ? prev.n + 1 : 1;
    return {day, n, best: Math.max(n, prev?.best || 0)};
  }
  const streakXp = n => 5 * Math.min(n, 7);

  root.YukiJourney = {MAX, STAR, say, xpFor, levelAt, stars, progress, chapters, chapterOf, rewards, byId, at, lvOf, ofKind,
    lines, quests, questsFor, dayNumber, streak, streakXp, QUEST_XP, QUEST_ALL};
})(typeof window === 'undefined' ? globalThis : window);
