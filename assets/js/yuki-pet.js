/* Yuki, the desktop companion: a draggable pet that lives on the terminal's command line,
   keeps simple needs (fullness, mood, energy), nudges idle visitors, and answers questions
   through the on-device model in yuki-brain.js. Nothing leaves the browser. */
(() => {
  'use strict';
  const app = window.NIANSIA_APP, brain = window.YukiBrain, LINES = window.YUKI_LINES;
  if (!app || !LINES) return;
  const t = () => app.t();
  const esc = app.esc;
  const fill = (text, vars = {}) => String(text).replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const lines = key => LINES[app.locale()]?.[key] || LINES.en[key] || [''];
  const line = (key, vars) => fill(pick(lines(key)), vars);
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const now = () => Date.now();
  const motion = () => app.motion('yuki');
  const physics = window.YukiMotion;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const pref = (key, fallback = true) => app.store.get('yuki-' + key, fallback ? '1' : '0') === '1';
  const setPref = (key, on) => app.store.set('yuki-' + key, on ? '1' : '0');
  const tr = (en, tw, cn) => ({en, 'zh-TW': tw, 'zh-CN': cn})[app.locale()] || en;
  const effectsOn = id => unlocked(id) && pref(id);
  const quiet = () => !pref('reminders') || tucked;
  const coarse = matchMedia('(pointer: coarse)');
  const ICON = {
    heart:'M12 20 3 11C-2 3 8-1 12 6c4-7 14-3 9 5z', pin:'M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11zM12 10.5h.01', fish:'M3 12q6-7 13-2l4-3v10l-4-3q-7 5-13-2zM13 11h.01',
    yarn:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM5 8q7 1 11 10M4 13q8-2 13-9M9 4q5 5 5 16',
    bed:'M3 17v-4q0-3 3-3h12q3 0 3 3v4M3 17h18M7 10V8q0-2 2-2h6q2 0 2 2v2', moon:'M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z',
    sun:'M12 4v2m0 12v2M4 12h2m12 0h2M7 7l1 1m8 8 1 1M7 17l1-1m8-8 1-1M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    star:'m12 3 2.6 5.8 6.4.6-4.8 4.2 1.4 6.3L12 16.7 6.4 19.9l1.4-6.3L3 9.4l6.4-.6z', chat:'M4 4h16v13H9l-5 4z',
    hide:'M3 3l18 18M10.6 6.1Q11.3 6 12 6c5 0 9 6 9 6a15 15 0 0 1-3 3.4M6.5 7.6C4.3 9.1 3 12 3 12s4 6 9 6q2 0 3.6-.8',
    close:'m6 6 12 12M6 18 18 6', send:'M4 12h15m-6-6 6 6-6 6', note:'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z', brain:'M6 6h12v12H6zM9.5 9.5h5v5h-5zM9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3'
  };
  const svg = (name, cls = '') => `<svg class="yicon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[name]}"/></svg>`;
  const LANG_NAMES = {en: 'English', 'zh-TW': '繁體中文', 'zh-CN': '简体中文'};

  /* ---------- persistent needs ---------- */
  const initial = {food: 80, mood: 75, energy: 85, xp: 0, visits: 0, seen: [], t: now()};
  let S = {...initial};
  try { S = {...initial, ...JSON.parse(app.store.get('yuki', '{}'))}; } catch {}
  for (const key of ['food','mood','energy','xp','visits','t']) {
    if (!Number.isFinite(S[key])) S[key] = initial[key];
    S[key] = clamp(S[key], 0, ['food','mood','energy'].includes(key) ? 100 : Number.MAX_SAFE_INTEGER);
  }
  S.xp = Math.floor(S.xp);
  if (!Array.isArray(S.seen)) S.seen = [];
  S.visits++;
  const dateKey = () => new Date().toDateString();
  function daily() {
    if (S.day !== dateKey() || !Array.isArray(S.cared)) { S.day = dateKey(); S.cared = []; }
    return S.cared;
  }
  let lastCare = S.t, patAt = 0, levelTimer;
  // One elapsed-time clock for reloads, suspended tabs, sleep and normal play.
  // Neglect is capped at half an hour. Hiding the companion pauses care.
  function advance(stamp, away = false) {
    const minutes = clamp((stamp - lastCare) / 60000, 0, 30);
    lastCare = stamp;
    if (tucked || !minutes) return;
    const resting = asleep || S.out.exhausted;
    // A regular fish (+35) covers just under five waking hours.
    S.food = clamp(S.food - minutes * (resting ? .06 : .12), 0, 100);
    const rest = S.out.exhausted ? 15 : 9;
    S.energy = clamp(S.energy + minutes * (resting ? rest : busy === 'lie' ? 4 : away ? 1.5 : -.6), 0, 100);
    const lonely = away ? minutes : clamp((stamp - lastInteract - 120000) / 60000, 0, minutes);
    S.mood = clamp(S.mood - (resting ? 0 : lonely * .08) - (S.out.starving ? minutes * .12 : 0), 0, 100);
  }
  /* A need at 0 is a state, not just a number (see "empty needs" below). The flags persist with the needs and each one
     ends only after the need has climbed back a little, so a state cannot flicker on and off. */
  S.out = {starving: false, exhausted: false, sulky: false, ...(S.out || {})};
  const OUT = {starving: ['food', 15], exhausted: ['energy', 30], sulky: ['mood', 20]};
  function save() {
    S.t = lastCare;
    S.sleeping = asleep;
    app.store.set('yuki', JSON.stringify({...S, seen: S.seen.slice(-20)}));
  }
  /* ---------- fifty levels (assets/js/yuki-journey.js) ----------
     The save holds only experience, so a save from before level 12 stopped being the last one simply carries on. On a
     local preview the settings page can show any level without touching the save. */
  const J = window.YukiJourney;
  const localPreview = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  let previewLv = localPreview ? clamp(Math.floor(Number(app.store.get('yuki-preview-level', '0'))) || 0, 0, J.MAX) : 0;
  const level = () => previewLv || J.levelAt(S.xp);
  const xpNow = () => previewLv ? J.xpFor(previewLv) + Math.round(J.progress(J.xpFor(previewLv)).span * .4) : S.xp;
  const today = () => J.dayNumber(new Date());
  function questState() {
    const day = today(), q = S.quest;
    if (q?.day !== day || !Array.isArray(q.ids) || !Array.isArray(q.done) || typeof q.n !== 'object' || q.ids.some(id => !J.quests[id])) {
      S.quest = {day, ids: J.questsFor(day, level()), n: {}, done: [], pages: []};
      const before = S.streak?.day;
      S.streak = J.streak(S.streak, day);
      if (before !== day) S.xp += J.streakXp(S.streak.n);
    }
    return S.quest;
  }
  function track(id, count = 1) {
    const q = questState();
    if (!q.ids.includes(id) || q.done.includes(id)) return;
    q.n[id] = (q.n[id] || 0) + count;
    if (q.n[id] >= J.quests[id].n) {
      q.done.push(id);
      const all = q.done.length === q.ids.length, xp = J.QUEST_XP + (all ? J.QUEST_ALL : 0);
      // Told a moment later, after her own reaction to whatever finished it.
      setTimeout(() => {
        award(xp);
        if (!tucked && !quiet() && !asleep) say(all ? tr(`Today’s wishes are all done! +${xp} XP ♡`, `今天的小願望全部完成！+${xp} XP ♡`, `今天的小愿望全部完成！+${xp} XP ♡`)
          : tr(`A wish came true: ${J.say(J.quests[id].name, 'en')}. +${xp} XP`, `小願望達成：${J.say(J.quests[id].name, 'zh-TW')}。+${xp} XP`, `小愿望达成：${J.say(J.quests[id].name, 'zh-CN')}。+${xp} XP`), {ms: 3200});
      }, 2400);
    }
    save();
    if (!menu.hidden && menuTab === 'lv') refreshMenu();
  }
  function award(xp) {
    const before = level();
    S.xp += xp; earned(xp); save(); paintState(); levelled(before);
  }
  function earned(xp) {
    if (!xp || tucked || !motion()) return;
    const el = document.createElement('b');
    el.textContent = '+' + xp + ' XP'; el.className = 'y-earned';
    fxLayer.querySelector('.y-earned')?.remove(); fxLayer.append(el);
    setTimeout(() => el.remove(), 1600);
  }
  function gain(food = 0, mood = 0, energy = 0, xp = 0, care = '') {
    advance(now());
    const before = level(), o = S.out;
    // While a need is empty, only the care that refills it earns experience.
    if ((o.starving || o.sulky || o.exhausted) && !((o.starving && food > 0) || (o.sulky && mood > 0) || (o.exhausted && energy > 0))) xp = 0;
    if (xp > 0 && care && !daily().includes(care)) { daily().push(care); xp += 8; }
    S.food = clamp(S.food + food, 0, 100); S.mood = clamp(S.mood + mood, 0, 100); S.energy = clamp(S.energy + energy, 0, 100); S.xp += xp;
    earned(xp);
    if (xp > 0 && care) track(care);
    onNeeds(checkNeeds());
    save(); paintState();
    if (!menu.hidden && (level() !== before || menuTab === 'lv' || picker)) refreshMenu();
    levelled(before);
  }
  // Someone who already knew her hears once that the road goes on, the first time she is out and has a moment.
  if (S.visits <= 1 || !S.xp) S.road = 1;
  const hasNews = () => !S.road;
  function catchUp() {
    if (tucked || quiet() || !menu.hidden || busy || asleep || !grounded || layer) return;
    if (!hasNews()) { announce(); return; }
    S.road = 1; save();
    const text = tr(`Guess what: the journey goes to level 50 now! You’re at ${level()}, and it all still counts.`, `跟你說喔，現在可以一起走到 Lv 50 了！你在 Lv ${level()}，之前的都有算。`, `跟你说哦，现在可以一起走到 Lv 50 了！你在 Lv ${level()}，之前的都有算。`);
    say(text, {ms: 9000, actions: [{label: tr('See the journey', '看看旅程', '看看旅程'), run: () => openPanel('lv')}]});
    pushMessage({who: 'yuki', text});
  }
  function levelled(before) { if (level() > before) announce(); }
  /* Tells about every level since the last one she mentioned (S.lv), so a level reached while she was tucked away, or
     by the first visit of the day, is celebrated the next time she is out. */
  if (!Number.isFinite(S.lv)) S.lv = J.levelAt(S.xp);
  function announce() {
    const before = S.lv, lv = level();
    if (previewLv || tucked || lv <= before) return;
    const got = J.rewards.filter(r => r.lv > before && r.lv <= lv);
    const mile = Math.floor(lv / 5) * 5;
    clearTimeout(levelTimer);
    levelTimer = setTimeout(() => {
      if (tucked) return;
      S.lv = lv; save();
      const text = got.length ? rc().up(lv, got.map(r => r.icon + ' ' + rewardName(r)).join('、')) : line('levelUp', {level: lv});
      notify(text, {actions: [{label: tr('See the journey', '看看旅程', '看看旅程'), run: () => openPanel('lv')}]});
      if (motion()) acts?.celebrate(mile > before);
      puff('star', 5, 1.2); puff('heart', 2);
      if (mile > before) setTimeout(() => openCard(mile), 900);
    }, 700);
  }
  function moodKey() {
    if (asleep) return S.out.exhausted ? 'exhausted' : 'asleep';
    if (S.out.starving) return 'starving';
    if (S.out.sulky) return 'sulky';
    if (S.food < 30) return 'hungry';
    if (S.energy < 25) return 'sleepy';
    if (S.mood < 40) return 'lonely';
    return S.mood > 70 ? 'happy' : 'ok';
  }

  /* ---------- levels: selectable activities and cosmetic unlocks ---------- */
  const REWARDS = J.rewards;
  const RC = {
    en: {title: 'Level rewards', next: 'Next', all: 'Everything unlocked!', at: n => `Lv ${n}`, xp: (a, b) => `${a} / ${b} xp`, sound: 'Performance music', up: (n, list) => `Level ${n}! Unlocked: ${list}`},
    'zh-TW': {title: '等級獎勵', next: '下一個', all: '全部解鎖了！', at: n => `Lv ${n}`, xp: (a, b) => `${a} / ${b} 經驗`, sound: '表演音樂', up: (n, list) => `升到 Lv ${n} 了！解鎖：${list}`},
    'zh-CN': {title: '等级奖励', next: '下一个', all: '全部解锁了！', at: n => `Lv ${n}`, xp: (a, b) => `${a} / ${b} 经验`, sound: '表演音乐', up: (n, list) => `升到 Lv ${n} 了！解锁：${list}`}};
  const rc = () => RC[app.locale()] || RC.en;
  const unlocked = id => { const r = J.byId[id]; return !r || level() >= r.lv; };
  const soundOn = () => pref('sound', false);
  const rewardName = r => J.say(r.name, app.locale());
  /* Lines for the new actions (the trained dialogue lives in yuki-lines.js; these are only for props). */
  const AL = {
    en: {fish: 'A fish snack! Nom nom…', taiyaki: 'Taiyaki! Still warm, with red bean inside ♡', cake: 'Strawberry cake?! Today is a good day.', yarn: 'Up, up… and catch!', wand: 'The feather! I’ll get it this time!', wandHint: 'Move your pointer and I’ll chase the feather. It’s yours until you put it away!', wandTouch: 'Slide a finger anywhere and I’ll chase the feather!', wandWait: 'I’m watching it… wave it again?', wandTired: 'A little tired, but I still want to play.', wandEnd: 'Caught it ×{n}! Again next time?', wandBye: 'Next time I’ll catch it!', wandStop: 'Put away', desk: 'Just resting my head on the desk for a bit…', spin: 'Ta-da! A little spin.', dance: 'Music on! Let’s dance ♪', piano: 'A little tune on my toy piano ♪', violin: 'Listen… this one is Ode to Joy.', encore: 'Encore? Okay, one more!', caught: 'Got it! Hehe.', locked: (n, lv) => `${n} unlocks at Lv ${lv}. Keep me company a little longer!`},
    'zh-TW': {fish: '小魚乾！嚼嚼嚼……', taiyaki: '鯛魚燒！還熱熱的，紅豆餡的 ♡', cake: '草莓蛋糕？！今天是好日子。', yarn: '拋高高……接住！', wand: '羽毛！這次一定抓到！', wandHint: '移動滑鼠揮羽毛，我會追！想玩多久都可以。', wandTouch: '手指在畫面上滑動，我就會追羽毛！', wandWait: '我盯著呢……再揮一下嘛？', wandTired: '有點累了，可是還想玩。', wandEnd: '今天抓到 {n} 次！下次再玩喔。', wandBye: '下次一定抓到！', wandStop: '收起逗貓棒', desk: '在課桌上趴一下下……', spin: '噹噹～轉個圈！', dance: '音樂下！一起跳舞 ♪', piano: '用玩具鋼琴彈一首小曲 ♪', violin: '聽好喔……這首是〈歡樂頌〉。', encore: '安可？好，再一首！', caught: '抓到了！嘿嘿。', locked: (n, lv) => `${n}要到 Lv ${lv} 才會喔！再多陪我一下吧～`},
    'zh-CN': {fish: '小鱼干！嚼嚼嚼……', taiyaki: '鲷鱼烧！还热热的，红豆馅的 ♡', cake: '草莓蛋糕？！今天是好日子。', yarn: '抛高高……接住！', wand: '羽毛！这次一定抓到！', wandHint: '移动鼠标挥羽毛，我会追！想玩多久都可以。', wandTouch: '手指在屏幕上滑动，我就会追羽毛！', wandWait: '我盯着呢……再挥一下嘛？', wandTired: '有点累了，可是还想玩。', wandEnd: '今天抓到 {n} 次！下次再玩哦。', wandBye: '下次一定抓到！', wandStop: '收起逗猫棒', desk: '在课桌上趴一下下……', spin: '当当～转个圈！', dance: '音乐起！一起跳舞 ♪', piano: '用玩具钢琴弹一首小曲 ♪', violin: '听好哦……这首是《欢乐颂》。', encore: '安可？好，再一首！', caught: '抓到了！嘿嘿。', locked: (n, lv) => `${n}要到 Lv ${lv} 才会哦！再多陪我一下吧～`}};
  const al = key => J.lines[key] ? J.say(J.lines[key], app.locale()) : key === 'guitar' ? tr('A little guitar serenade ♪','聽我彈一段吉他吧 ♪','听我弹一段吉他吧 ♪') : (AL[app.locale()] || AL.en)[key];
  // Asked for something still locked: say which level unlocks it instead of silently doing something else.
  const lockedLine = id => { const r = J.byId[id]; return r && !unlocked(id) ? (AL[app.locale()] || AL.en).locked(`${r.icon} ${rewardName(r)}`, r.lv) : ''; };
  // Titles: the newest one she has earned, or an earlier one picked in the wardrobe.
  let titlePick = Number(app.store.get('yuki-title', '0')) || 0;
  const titleOf = () => { const best = Math.floor(level() / 5); return titlePick && titlePick <= best ? titlePick : best; };
  const titleName = () => titleOf() ? J.say(J.chapters[titleOf() - 1].title, app.locale()) : tr('just met', '剛認識', '刚认识');
  let plate = app.store.get('yuki-plate', 'gold');
  const plateNow = () => plate !== 'gold' && unlocked('plate-' + plate) ? plate : 'gold';

  /* ---------- empty needs ----------
     Starving (fullness 0): she has no strength to play or perform, sits about yawning, her tummy growls, her mood drains
     faster, and she asks to be fed; feeding her brings her back with a thank-you and a care bonus.
     Exhausted (energy 0): she drops off to sleep wherever she is and cannot be woken, fed or played with until she has
     30 energy back (she recovers twice as fast while passed out).
     Sulking (mood 0): she turns her back, lashes her tail and refuses to play or perform until she is coaxed: three pats
     (the first is swatted away), a snack, or a kind word in the chat.
     While a need is empty only the care that refills it earns experience (see gain). The same rule, blocked(), gates the
     menu, double-clicks, the small model's intents and the 1.5B model's @pet commands, so a reply can never promise
     something she will not do; the 1.5B model is also told her condition so its tone follows. */
  const NL = {
    en: {hungryIn: 'Grrrumble… my tummy is completely empty. I can’t move. Could I have something to eat?', hungryNo: 'Too hungry… no strength to play. Feed me first, please?',
      hungryTip: 'Starving: feed her first. She has no strength to play or perform.', hungryOut: 'I’m alive again! Thank you for feeding me ♡', hungryMurmur: 'Grrrumble…',
      tiredIn: 'Out of battery… I need a little nap…', tiredNo: 'zzz… (fast asleep, she won’t wake up)', tiredPat: 'zzz… mm… five more minutes…',
      tiredWake: 'zzz… (worn out: she can be woken once her energy is back to 30, now {n})', tiredPoke: 'Mm… don’t poke… zzz', tiredTip: 'Exhausted: let her sleep until her energy reaches 30 (now {n}).',
      sulkyIn: 'Hmph… nobody plays with me. I’m not talking to you.', sulkyNo: 'No. I’m sulking.', sulkyPat1: 'Don’t touch me! …Hmph.', sulkyPat2: '…One more pat and I might forgive you.',
      sulkyOut: 'Fine… I forgive you. Spend more time with me next time ♡', sulkyFood: '…That’s tasty. Okay, I’m not mad anymore.', sulkyNudge: '…(peeks at you, then turns away again)',
      sulkyTip: 'Sulking: pat her three times, or coax her with a snack or a kind word ({n}/3).', feelStarving: 'My tummy is empty… I really want something to eat.', feelSulky: 'Hmph. I’m sulking.',
      leadSulky: '(pouting) ', tailHungry: ' (tummy rumbling…)', leadTired: '(half asleep) '},
    'zh-TW': {hungryIn: '咕嚕嚕……肚子餓扁了，沒力氣動了。可以給我一點吃的嗎？', hungryNo: '肚子好餓……沒力氣玩了。先餵我一點東西嘛。',
      hungryTip: '餓扁了：先餵她，才有力氣玩和表演。', hungryOut: '活過來了！謝謝你餵我～現在又有力氣了 ♡', hungryMurmur: '咕嚕嚕……',
      tiredIn: '沒電了……我要睡一下下……', tiredNo: 'zzz……（睡得很熟，叫不醒）', tiredPat: 'zzz……嗯……再五分鐘……',
      tiredWake: 'zzz……（累癱了，體力回到 30 才叫得醒，現在 {n}）', tiredPoke: '唔……不要戳……zzz', tiredTip: '累癱了：讓她睡到體力 30 才叫得醒（現在 {n}）。',
      sulkyIn: '哼……都沒人陪我玩。我不想理你了。', sulkyNo: '不要。我在生氣。', sulkyPat1: '不要摸！……哼。', sulkyPat2: '……再摸一下，我才考慮原諒你。',
      sulkyOut: '好啦……原諒你了。下次要多陪我喔 ♡', sulkyFood: '……好吃。好啦，不生氣了。', sulkyNudge: '……（偷看你一眼，又轉回去）',
      sulkyTip: '鬧脾氣中：摸摸她三次，或餵點心、說句好話哄她（{n}/3）。', feelStarving: '肚子餓扁了，好想吃東西……', feelSulky: '哼，我在鬧脾氣。',
      leadSulky: '（嘟嘴）', tailHungry: '（肚子咕嚕咕嚕叫……）', leadTired: '（迷迷糊糊）'},
    'zh-CN': {hungryIn: '咕噜噜……肚子饿扁了，没力气动了。可以给我一点吃的吗？', hungryNo: '肚子好饿……没力气玩了。先喂我一点东西嘛。',
      hungryTip: '饿扁了：先喂她，才有力气玩和表演。', hungryOut: '活过来了！谢谢你喂我～现在又有力气了 ♡', hungryMurmur: '咕噜噜……',
      tiredIn: '没电了……我要睡一下下……', tiredNo: 'zzz……（睡得很熟，叫不醒）', tiredPat: 'zzz……嗯……再五分钟……',
      tiredWake: 'zzz……（累瘫了，体力回到 30 才叫得醒，现在 {n}）', tiredPoke: '唔……不要戳……zzz', tiredTip: '累瘫了：让她睡到体力 30 才叫得醒（现在 {n}）。',
      sulkyIn: '哼……都没人陪我玩。我不想理你了。', sulkyNo: '不要。我在生气。', sulkyPat1: '不要摸！……哼。', sulkyPat2: '……再摸一下，我才考虑原谅你。',
      sulkyOut: '好啦……原谅你了。下次要多陪我哦 ♡', sulkyFood: '……好吃。好啦，不生气了。', sulkyNudge: '……（偷看你一眼，又转回去）',
      sulkyTip: '闹脾气中：摸摸她三次，或喂点心、说句好话哄她（{n}/3）。', feelStarving: '肚子饿扁了，好想吃东西……', feelSulky: '哼，我在闹脾气。',
      leadSulky: '（嘟嘴）', tailHungry: '（肚子咕噜咕噜叫……）', leadTired: '（迷迷糊糊）'}};
  const nl = (key, vars) => fill((NL[app.locale()] || NL.en)[key] ?? NL.en[key], vars);
  // Told to the 1.5B model with the needs. It follows them for tone; what she actually does is enforced by blocked().
  const LLM_CONDITION = {
    starving: "CONDITION: starving. Yuki's tummy is completely empty (fullness 0). She feels weak and her tummy growls. She asks the visitor for food first and has no strength to play or perform: never write @pet play or @pet trick now; offer @pet feed instead. She still answers questions about Niansia and the projects, briefly.",
    exhausted: 'CONDITION: exhausted. Yuki has no energy left (energy 0) and is fast asleep. She answers sleepily and very briefly and cannot play, perform or be woken: never write @pet play, @pet trick or @pet wake now. She still answers questions about Niansia, briefly.',
    sulky: "CONDITION: sulking. Yuki's mood is at 0 because nobody played with her for a long time. She is a little grumpy and short, pouts, and refuses to perform or play (never write @pet play or @pet trick now) until the visitor pats her, says something kind, or gives her a snack. She still answers questions about Niansia, but curtly."};
  let coax = 0, coaxAt = 0;
  function checkNeeds() {
    let change = '';
    for (const [k, [need, back]] of Object.entries(OUT)) {
      if (!S.out[k] && S[need] <= .5) { S.out[k] = true; change = k; }
      else if (S.out[k] && S[need] >= back) { S.out[k] = false; change = change || `-${k}`; }
    }
    return change;
  }
  // What she refuses right now, as the line she says instead ('' when she is willing).
  function blocked(action) {
    if (S.out.exhausted && ['play', 'trick', 'wake', 'feed', 'lie'].includes(action)) return action === 'wake' ? nl('tiredWake', {n: Math.round(S.energy)}) : nl('tiredNo');
    if (action === 'feed' && S.food > 92) return line('full');
    if (!['play', 'trick'].includes(action)) return '';
    if (S.out.exhausted) return nl('tiredNo');
    if (S.out.starving) return nl('hungryNo');
    if (S.out.sulky) return nl('sulkyNo');
    if (action === 'play' && S.energy < 15) return line('tooSleepy');
    return '';
  }
  function refuse(text) {
    if (busy) return text;
    if (asleep && (form==='cat' || pet.dataset.sleepPhase==='rest')) puff('zzz', 1);
    else if (S.out.sulky) { setPose('annoyed', 0, 1300); retrigger('is-shaking'); puff('anger', 1, .2); turnAway(); }
    else { setPose('yawn', 3, 1200); puff('sweat', 1); }
    return text;
  }
  function turnAway() {
    const cx = pointer.t && now() - pointer.t < 8000 ? pointer.x : innerWidth / 2;
    const away = cx > x ? -1 : 1;
    if (dir !== away) { dir = away; place(); }
  }
  function needAlert() {
    if (S.out.exhausted) return nl('tiredTip', {n: Math.round(S.energy)});
    if (S.out.starving) return nl('hungryTip');
    if (S.out.sulky) return nl('sulkyTip', {n: coax});
    return '';
  }
  const suggestedAct = () => S.out.exhausted ? '' : S.food < 30 ? 'feed' : S.mood < 40 ? 'pat' : S.energy < 25 && !asleep ? 'sleep' : '';
  function onNeeds(change) {
    if (!change) return;
    if (S.out.exhausted && !asleep) {
      coax = 0; sleep(true);
      if (!tucked) notify(nl('tiredIn'), {pose: 'yawn'});
    } else if (change === 'starving') {
      notify(nl('hungryIn'), {pose: 'yawn', actions: [{label: t().petActions.feed, run: () => say(feed())}]});
      puff('sweat', 1);
    } else if (change === 'sulky') {
      coax = 0;
      if (!asleep) { turnAway(); puff('anger', 1, .2); notify(nl('sulkyIn'), {pose: 'annoyed'}); }
    } else if (change === '-sulky') coax = 0;
    if (!menu.hidden) refreshMenu();
  }

  /* ---------- DOM ---------- */
  const pet = document.createElement('div');
  pet.className = 'yuki';
  pet.innerHTML = `<div class="yuki-scene" aria-hidden="true"></div><div class="yuki-lights" aria-hidden="true"><i></i><i></i><i></i></div><div class="yuki-shadow"></div><div class="yuki-bed" aria-hidden="true">
      <svg class="bed-back" viewBox="0 0 200 62" preserveAspectRatio="none"><ellipse class="bed-rim" cx="100" cy="27" rx="98" ry="25"/><ellipse class="bed-hole" cx="100" cy="27" rx="84" ry="15"/></svg>
      <svg class="bed-front" viewBox="0 0 200 62" preserveAspectRatio="none"><defs><linearGradient id="yuki-bed-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="bed-front-top"/><stop offset="1" class="bed-front-bottom"/></linearGradient></defs><path fill="url(#yuki-bed-front)" d="M2 27A98 34 0 0 0 198 27L186 27A86 16 0 0 1 14 27Z"/><path class="bed-stitch" d="M22 40Q100 64 178 40"/></svg></div>
    <div class="yuki-nap" aria-hidden="true"></div>
    <div class="yuki-tailbox" aria-hidden="true"><i class="yuki-tail"></i></div>
    <button type="button" class="yuki-hit" aria-haspopup="true" aria-expanded="false"><span class="yuki-figure"><span class="yuki-back" aria-hidden="true"></span><span class="yuki-crop"><span class="yuki-sprite"><i class="ys-body"></i><i class="ys-head"></i></span></span><span class="yuki-catback" aria-hidden="true" hidden></span><span class="yuki-cat" aria-hidden="true"><span class="yuki-catwear"></span></span><span class="yuki-headbox"><span class="yuki-acc" aria-hidden="true" hidden></span><span class="yuki-headprops" aria-hidden="true"></span></span><span class="yuki-props" aria-hidden="true"></span></span></button>
    <div class="yuki-blanket" aria-hidden="true"></div><div class="yuki-bowl" aria-hidden="true"><i class="bowl-fish"></i><i class="bowl-dish"></i></div>
    <div class="yuki-snow" aria-hidden="true">${[...Array(12)].map((_, i) => `<i style="--i:${i}"></i>`).join('')}</div><div class="yuki-fx" aria-hidden="true"></div><svg class="yuki-wand" aria-hidden="true" hidden><path class="wand-rod"/><path class="wand-string"/><g class="wand-tip"></g></svg>
    <div class="yuki-bubble" role="status" aria-live="polite" hidden><p></p><div class="bubble-actions"></div></div>
    <span class="yuki-nameplate" aria-hidden="true" hidden>♛ Yuki</span>
    <span class="yuki-badge" aria-hidden="true" hidden></span>`;
  const menu = document.createElement('div');
  menu.className = 'yuki-menu'; menu.hidden = true; menu.id = 'yuki-controls';
  menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', 'Yuki');
  const chat = document.createElement('section');
  chat.className = 'yuki-chat'; chat.hidden = true; chat.setAttribute('role', 'dialog'); chat.setAttribute('aria-labelledby', 'yuki-chat-title');
  const ball = document.createElement('div');
  ball.className = 'yuki-ball'; ball.hidden = true; ball.setAttribute('aria-hidden', 'true');
  const fly = document.createElement('div');
  fly.className = 'yuki-butterfly'; fly.hidden = true; fly.setAttribute('aria-hidden', 'true'); fly.innerHTML = '<i></i><i></i>';
  document.body.append(pet, menu, chat, ball, fly);
  const $ = (sel, scope = pet) => scope.querySelector(sel);
  const hit = $('.yuki-hit'), bubble = $('.yuki-bubble'), fxLayer = $('.yuki-fx'), badge = $('.yuki-badge');
  hit.setAttribute('aria-controls', menu.id);
  hit.setAttribute('aria-haspopup', 'dialog');

  /* ---------- wardrobe: outfit sheets, head-anchored accessories, festivals ---------- */
  const accEl = $('.yuki-acc');
  const cloth = window.YukiDrape.create($('.ys-body'));
  let spinTime = 0, hopTime = 0, deferredOutfit = null;
  let artSheet = {width:191, url:'/assets/lab/yuki/pet.webp'};
  let outfitToken = 0, cellRatio = 191 / 444, stride = 160;
  let anchors = [], outfitChoice = app.store.get('yuki-outfit', 'auto'), outfit = 'hoodie', accChoice = app.store.get('yuki-acc', 'auto'), wardrobeOpen = false;
  let stay = pref('stay', false), menuTab = 'act', picker = '', menuLine = '';
  /* Cat form (assets/js/yuki-cat.js): a button in her menu, or `meow`, turns her into a cat in a puff of smoke; the
     choice is remembered. The catgirl stays the default; the cat has her own frames and a few cat-only moves. */
  const Cat = () => window.YukiCat;
  let form = Cat() && app.store.get('yuki-form', 'girl') === 'cat' ? 'cat' : 'girl', morphing = false, girlHeads = "url('/assets/lab/yuki/heads.webp')";
  // The cat keeps a wardrobe of her own (head + neck pieces, yuki-wardrobe.js `cat`); the catgirl's choices stay as they are.
  let catHead = app.store.get('yuki-cat-head', 'auto'), catNeck = app.store.get('yuki-cat-neck', 'auto'), wearView = '';
  const CAT_LINES = {
    en: {toCat: 'Poof! Nya~ Now I’m a real cat.', toGirl: 'Poof! Back to my usual self~', roll: 'Roll, roll… belly rubs, please!', sit: 'Lying down. Pats?',
      missing: 'My cat form isn’t ready yet… soon!', toCatBtn: 'Turn into a cat', toGirlBtn: 'Back to catgirl',
      girlWear: 'Catgirl', catWear: 'Cat', wearToCat: 'Pick something and I’ll turn into a cat to wear it.', wearToGirl: 'Pick something and I’ll turn back into a catgirl to wear it.',
      looksLabel: 'Themed looks', lookNone: 'Bare', headLabel: 'On my head', neckLabel: 'Round my neck', wearLine: 'Nya~ do I look good?'},
    'zh-TW': {toCat: '砰！喵～我變成真正的貓咪了。', toGirl: '砰！變回平常的樣子了～', roll: '滾來滾去……摸摸肚子嘛！', sit: '趴下來了，要摸摸嗎？',
      missing: '貓咪的樣子還沒準備好……快了！', toCatBtn: '變成貓咪', toGirlBtn: '變回貓娘',
      girlWear: '貓娘衣櫃', catWear: '貓咪衣櫃', wearToCat: '挑一件喜歡的，我會變成貓咪穿上。', wearToGirl: '挑一件喜歡的，我會變回貓娘穿上。',
      looksLabel: '主題裝扮', lookNone: '素顏', headLabel: '頭飾', neckLabel: '頸飾', wearLine: '喵～這樣好看嗎？'},
    'zh-CN': {toCat: '砰！喵～我变成真正的猫咪了。', toGirl: '砰！变回平常的样子了～', roll: '滚来滚去……摸摸肚子嘛！', sit: '趴下来了，要摸摸吗？',
      missing: '猫咪的样子还没准备好……快了！', toCatBtn: '变成猫咪', toGirlBtn: '变回猫娘',
      girlWear: '猫娘衣柜', catWear: '猫咪衣柜', wearToCat: '挑一件喜欢的，我会变成猫咪穿上。', wearToGirl: '挑一件喜欢的，我会变回猫娘穿上。',
      looksLabel: '主题装扮', lookNone: '素颜', headLabel: '头饰', neckLabel: '颈饰', wearLine: '喵～这样好看吗？'}};
  const cl = key => (CAT_LINES[app.locale()] || CAT_LINES.en)[key];
  const festival = () => window.NIANSIA_FESTIVAL?.active() || null;
  const wardrobe = () => window.YukiWardrobe;
  function loadOutfit(choice) {
    const list = wardrobe()?.outfits() || [];
    let id = unlocked(choice) ? choice : 'auto';   // a locked look (an older save, a lower preview level) falls back
    if (id === 'auto') {  // festival outfit when its art exists, otherwise the hoodie
      const fest = festival();
      id = (fest && fest.ids.map(fid => list.find(o => (o.festival || []).includes(fid))).find(Boolean)?.id) || 'hoodie';
    }
    const o = list.find(x => x.id === id) || list[0] || {id: 'hoodie', sheet: '/assets/lab/yuki/'};
    deferredOutfit = null;
    const token = ++outfitToken, first = !pet.style.getPropertyValue('--sheet');
    // Preload the sheet and its layout, then swap everything in one go (no half-drawn frame).
    const sheet = new Image();
    sheet.src = `${o.sheet}pet.webp`;
    Promise.all([fetch(o.sheet + 'layout.json').then(r => r.json()), sheet.decode().catch(() => {})]).then(([l]) => {
      function dress() {
        if (token !== outfitToken) return;
        // A re-dyed look moves like the outfit it was dyed from: same cut, same frames, its own cloth.
        outfit = o.base || o.id;
        const drawn = {url:sheet.src, width:l.cell?.[0] || 191, fabric:o.fabric || '', id:o.id};
        const face=pet.querySelector('.ys-head');
        face.replaceChildren();
        if (outfit==='14-halloween-witch') {
          const lid = '<ellipse rx="8.4" ry="6.6" fill="#ffe3d2"/><path d="M-6 0Q0 4 6 0" fill="none" stroke="#59425f" stroke-width="1.8" stroke-linecap="round"/>';
          face.innerHTML = `<svg class="ys-eyes" aria-hidden="true" viewBox="-111 0 222 444">
            <g transform="translate(-9.8 64) rotate(-8)">${lid}</g>
            <g transform="translate(10.6 58) rotate(-13)">${lid}</g></svg>`;
        }
        cloth.change(outfit,sheet);
        artSheet = drawn;
        anchors = l.anchors || [];
        cellRatio = l.cell ? l.cell[0] / l.cell[1] : 191 / 444;
        stride = l.tail === null ? 120 : 160;
        pet.dataset.tail = l.tail === null ? '0' : '1';
        pet.style.setProperty('--sheet', `url('${o.sheet}pet.webp')`);
        pet.style.setProperty('--tail-img', `url('${o.sheet}tail.webp')`);
        girlHeads = `url('${o.sheet}heads.webp')`;
        if (form !== 'cat') document.documentElement.style.setProperty('--yuki-heads', girlHeads);
        reground(); setFrame(frame); showWhenReady(); nap.refresh();
        if (!first && motion() && !busy && !asleep) { pet.classList.remove('is-changing'); void pet.offsetWidth; pet.classList.add('is-changing'); puff('star', 4, .8); spinTime=.75; kick(); }
      }
      // An outfit that finished loading during a performance must not replace
      // the torso underneath the previous costume's moving arms.
      if (token !== outfitToken) return;
      if (stopStage || busy==='play' || busy==='lie') deferredOutfit=dress;
      else dress();
    }).catch(() => {});
  }
  function accessoryId() {
    if (accChoice === 'auto' || !unlocked(accChoice)) return festival()?.primary.accessory || '';
    return accChoice === 'none' ? '' : accChoice;
  }
  /* What levels add to her look: something on her back, a place behind her, and the coat of her cat form. */
  let backChoice = app.store.get('yuki-back', 'none'), sceneChoice = app.store.get('yuki-scene', 'none'), coatChoice = app.store.get('yuki-coat', 'white');
  const Art = window.YukiAtelier, sceneEl = $('.yuki-scene'), backEl = $('.yuki-back'), catBackEl = $('.yuki-catback');
  const backId = () => Art.backs[backChoice] && unlocked(backChoice) ? backChoice : 'none';
  const sceneId = () => J.byId[sceneChoice]?.kind === 'scene' && unlocked(sceneChoice) ? sceneChoice : 'none';
  const coatId = () => J.byId[coatChoice]?.kind === 'coat' && unlocked(coatChoice) ? coatChoice : 'white';
  function paintBack() {
    const id = backId();
    if (pet.dataset.back !== id || backEl.dataset.on !== form) {
      pet.dataset.back = id; backEl.dataset.on = form;
      backEl.innerHTML = catBackEl.innerHTML = '';
      if (id !== 'none') (form === 'cat' ? catBackEl : backEl).innerHTML = Art.backs[id].svg;
    }
    const at = form === 'cat' && catShown ? Cat().backAt?.(catShown) : null;
    catBackEl.hidden = !at;
    if (at) for (const [k, v] of Object.entries({x: at.x * 100 + '%', y: at.y * 100 + '%', s: at.size, r: at.rot + 'deg'})) catBackEl.style.setProperty('--b' + k, v);
  }
  function paintScene() {
    const id = sceneId();
    if (pet.dataset.scene === id) return;
    pet.dataset.scene = id;
    sceneEl.innerHTML = id === 'none' ? '' : Art.scene(id);
  }
  function paintCoat() {
    if (!Cat()?.setCoat) return Promise.resolve();
    return Cat().setCoat(coatId()).then(() => {
      pet.style.setProperty('--cat-sheet', `url('${Cat().sheet()}')`);
      if (form === 'cat') document.documentElement.style.setProperty('--yuki-heads', `url('${Cat().heads()}')`);
    }).catch(() => {});
  }
  const headbox = $('.yuki-headbox');
  let accessory = null;
  function fitAccessory() {
    if (form==='cat' || !anchors[frame]) return;
    const vars = window.YukiHeadwear.fit(pet.dataset.headwear, outfit, accessory, frame, anchors[frame], artSheet.width);
    Object.entries(vars).forEach(([k,v]) => headbox.style.setProperty(k,v));
  }
  function paintAccessory() {
    const id = accessoryId();
    accessory = wardrobe()?.render(id);
    if (form!=='cat') pet.dataset.headwear = accessory ? id : '';
    accEl.hidden = !accessory;
    accEl.innerHTML = accessory ? accessory.html : '';
    fitAccessory(); nap.refresh();
  }
  function festivalLine(f = festival()) {
    if (!f) return '';
    const L = app.locale();
    const names = f.festivals.map(x => x.name[L]).join(L === 'en' ? ' & ' : '・');
    const range = `${f.start.slice(5).replace('-', '/')}–${f.end.slice(5).replace('-', '/')}`;
    return `${names}! ${f.primary.line[L]} (${range})`.replace('! ', L === 'en' ? '! ' : '！');
  }

  /* ---------- geometry & motion state ---------- */
  let W = 67, H = 156, x = -999, y = 0, dir = -1, floorKind = 'command', grounded = true, vx = 0, vy = 0, dropFrom = 0;
  let floor, ceiling = 0, speed = 0, slide = 0, accumulator = 0, swing = 0, stepDistance = 0;
  let actionEpoch = 0, pendingSleep = 0;
  const delayAction = (ms, fn) => {
    const epoch = actionEpoch;
    return setTimeout(() => { if (epoch === actionEpoch) fn(); }, ms);
  };
  let pose = 'idle', frame = 0, asleep = false, tucked = false, dragging = false, busy = '', walkTo = null, raf = 0, last = 0;
  let behaviourTimer, blinkTimer, poseTimer, bubbleTimer, rubTimer, lieTimer;
  let down = null, rub = 0, rubHearts = 0, pokes = [], unread = 0, messages = [], lastInteract = now(), lastActive = now(), nudges = 0, hiddenAt = 0, titleBackup = '';
  let ballState = null, sleptAt = 0, walkPhase = 0;
  let gait = 'walk', look = 0, leaping = false, afterLand = null, bf = null, lastChatter = 0, danceTimer;
  const NECK = .195; // chin below the crown, as a fraction of the cell: the head layer pivots here
  let baseH = 156;
  function measure() {
    const win = document.querySelector('.terminal-window');
    const bar = win?.querySelector('.command-area')?.getBoundingClientRect();
    const wr = win?.getBoundingClientRect();
    const nav = document.querySelector('.phone-tabs')?.getBoundingClientRect();
    const bottom = Math.min(innerHeight, nav?.height ? nav.top : innerHeight) - 4;
    const command = bar?.height && bar.top > 90 && !win.classList.contains('is-minimized');
    floor = command ? {kind: 'command', y: Math.min(bar.top - 2, bottom), left: Math.max(0, wr.left), right: Math.min(innerWidth, wr.right)}
      : {kind: 'bottom', y: bottom, left: 0, right: innerWidth};
    ceiling = Math.min(64, Math.max(4, floor.y - 140));
    const size = innerWidth < 720 ? 108 : (innerHeight < 760 || innerWidth < 1100) ? 134 : 156;
    H = baseH = Math.round(Math.max(42, Math.min(size, (floor.y - ceiling) * .78, innerWidth * .6)));
    W = Math.round(H * cellRatio);
    const L = form === 'cat' && Cat()?.layout();
    if (L) { H = Math.round(baseH * .5 / L.stand[1]); W = Math.round(H * L.cell[0] / L.cell[1]); }
    pet.style.setProperty('--h', `${H}px`); pet.style.setProperty('--w', `${W}px`); pet.style.setProperty('--base', `${baseH}px`);
  }
  const floorOf = () => floor;
  function bounds(f) {
    const pad = Math.min((f.right - f.left) * .5, W * (form === 'cat' ? .68 : 1) + 4);
    return [f.left + pad, f.right - pad];
  }
  function world(radius = 0) {
    const [a,b] = bounds(floor);
    return radius ? {left: floor.left + radius + 2, right: floor.right - radius - 2, top: ceiling + radius, bottom: floor.y - radius}
      : {left: a, right: b, top: Math.min(floor.y, ceiling + H * 1.16), bottom: floor.y};
  }
  function place() {
    if (!floor) return;
    pet.style.transform = `translate3d(${(x - W / 2).toFixed(2)}px,${(y - H).toFixed(2)}px,0)`;
    if (pose === 'sleep') {
      const half = Math.min(H * 260/444, innerWidth/2 - 6);
      pet.style.setProperty('--sleep-offset', (clamp(x,half+4,innerWidth-half-4)-x)+'px');
    }
    pet.style.setProperty('--dir', dir);
    pet.style.setProperty('--look', `${(look * dir).toFixed(1)}deg`);
    pet.style.setProperty('--swing', `${(swing * dir).toFixed(1)}deg`);
    const height = Math.max(0, floor.y - y);
    pet.style.setProperty('--lift', `${height.toFixed(2)}px`);
    pet.style.setProperty('--shade', 1 / (1 + height / H));
    if (!menu.hidden) placeMenu();
    if (!bubble.hidden) placeBubble();
  }
  function reground() {
    measure();
    const f = floor, [a, b] = bounds(f);
    floorKind = f.kind;
    pet.style.setProperty('--bed-width', Math.min(H * 520/444, innerWidth - 12) + 'px');
    if (x < -900) x = b - W * .35;
    x = clamp(x, a, b);
    if (dragging && down?.moved) {
      down.tx = clamp(down.tx ?? x, a, b);
      down.ty = clamp(down.ty ?? y, world().top, f.y);
    }
    if (walkTo !== null) walkTo = clamp(walkTo, a, b);
    y = grounded ? f.y : clamp(y, world().top, f.y);
    if (ballState) {
      const z = world(ballState.r);
      ballState.x = clamp(ballState.x,z.left,z.right); ballState.y = clamp(ballState.y,z.top,z.bottom);
    }
    if (wandState) { wandState.home = clamp(wandState.home, a, b); wandState.rest = false; kick(); }
    if (ballState) ballState.range = kickRange();
    place(); acts?.layout();
    if (!chat.hidden) placeChat();
  }
  /* ---------- poses ---------- */
  function artworkFrame(f) {
    return outfit==='14-halloween-witch' && f>=2 && f<=4 ? 0 : f;
  }
  function setFrame(f) {
    frame = f; pet.dataset.frame = String(f); pet.style.setProperty('--f', artworkFrame(f));
    const a = form === 'cat' ? null : anchors[f];
    if (a) { pet.style.setProperty('--ax', a[0]); pet.style.setProperty('--ay', a[1]); pet.style.setProperty('--aw', a[2]); pet.style.setProperty('--acy', a[3] ?? a[1]); pet.style.setProperty('--neck', `${((a[1] + NECK) * 100).toFixed(1)}%`); }
    if (a) fitAccessory();
    paintCat();
  }
  // Rolling onto her back (or back onto her paws) is a quick squash-and-flip, with the frame swapped halfway.
  let catShown = '', catTimer = 0;
  function paintCat() {
    if (form !== 'cat' || !Cat()?.layout()) return;
    const catRest=pose==='lie' && ['idle','sit','crouch','lie'][pet.dataset.catRest];
    const name = Cat().frameFor(catRest || (pose==='eat'?'crouch':pose),frame), el = $('.yuki-cat');
    const [ax, ay, aw] = Cat().anchor(name);
    pet.style.setProperty('--ax', ax); pet.style.setProperty('--ay', ay); pet.style.setProperty('--aw', aw);
    if (name === catShown) return;
    clearTimeout(catTimer);
    const flip = motion() && catShown && (name === 'belly') !== (catShown === 'belly');
    catShown = name;
    if (flip) { retrigger('is-flipping'); catTimer = setTimeout(() => { Cat().paint(el, catShown); paintCatWear(); }, 200); }
    else { Cat().paint(el, name); paintCatWear(); }
  }
  // auto = what the festival dresses her in (none on ordinary days); none = bare.
  function catWearIds() {
    const fest = festival(), auto = fest && wardrobe()?.cat?.festival(fest.primary.accessory);
    const pick = (choice, slot) => choice === 'auto' || !unlocked(choice) ? auto?.[slot] || '' : choice === 'none' ? '' : choice;
    return {head: pick(catHead, 'head'), neck: pick(catNeck, 'neck')};
  }
  function paintCatWear() {
    const W = wardrobe()?.cat, box = $('.yuki-catwear');
    if (!W || !box || !catShown || !Cat()?.dress) return;
    const ids = catWearIds(), piece = (table, id) => table[id] ? {id, ...table[id]} : null;
    if (form==='cat') pet.dataset.headwear = ids.head;
    Cat().dress(box, catShown, {head: piece(W.head, ids.head), neck: piece(W.neck, ids.neck)});
    paintBack();
  }
  function setPose(next, f, ms, after = 'idle') {
    clearTimeout(poseTimer);
    if (touch.active && pose!==next) touch.stop();
    const catHat = form==='cat' && motion() && !tucked && (pose==='sleep')!==(next==='sleep')
      ? $('.ycw-head:not([hidden])') : null;
    const from = catHat?.getBoundingClientRect();
    pose = next; pet.dataset.pose = next;
    if (deferredOutfit && !stopStage && !busy) {
      const dress=deferredOutfit; deferredOutfit=null; dress();
    }
    if (next==='sleep' || next==='lie') cloth.reset();
    if (next==='trick' || next==='happy') {
      if (next==='trick') spinTime=.9;
      else hopTime=.5;
      if (form!=='cat') kick();
    }
    setFrame(f ?? ({idle: 0, walk: 5, happy: 2, yawn: 3, pet: 4, lie: 0, sleep: 3, eat: 0, drag: 1, fall: 1, dizzy: 3, annoyed: 0, trick: 2, crouch: 0, jump: 2, cute: 2, dance: 0}[next] ?? 0));
    if (next === 'sleep') place();
    // The cat curls up in her own smaller bed. Let the head piece slide
    // to the cushion rim, without touching her saved hat or collar.
    if (from?.width) {
      const to=catHat.getBoundingClientRect();
      const dx=(from.left+from.width/2-to.left-to.width/2)*dir;
      const dy=from.top+from.height/2-to.top-to.height/2;
      catHat.animate([{translate:`${dx}px ${dy}px`},
        {translate:`${dx*.48+6}px ${dy*.6-8}px`},{translate:'0px 0px'}],
        {duration:next==='sleep'?540:230,easing:'ease-in-out'});
    }
    if (ms) poseTimer = setTimeout(() => { if (pose === next) setPose(asleep ? 'sleep' : after); }, ms);
    paintState();
  }
  function restPose() { setPose(asleep ? 'sleep' : busy === 'lie' ? 'lie' : 'idle'); }
  function blink() {
    clearTimeout(blinkTimer);
    blinkTimer = setTimeout(() => {
      if (motion() && !tucked && !document.hidden && !busy && pose === 'idle' && frame === 0) {
        setFrame(4);
        setTimeout(() => { if (frame === 4 && pose === 'idle' && !busy) setFrame(0); }, 140);
        if (Math.random() < .25) setTimeout(() => { if (frame === 0 && pose === 'idle') { setFrame(4); setTimeout(() => pose === 'idle' && setFrame(0), 120); } }, 300);
      }
      blink();
    }, rand(2200, 5200));
  }

  /* ---------- particles ---------- */
  function puff(kind, count = 1, spread = 1) {
    if (!motion() || tucked || document.hidden) return;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = `pfx pfx-${kind}`;
      el.textContent = {note: pick(['♪', '♫']), zzz: 'z', anger: '', star: '', heart: '', crumb: '', sweat: '', dust: '', question: '?'}[kind] ?? '';
      const ox = kind === 'note' ? (i % 2 ? -1 : dir) * W * rand(.63,.81) : kind === 'zzz' ? (form === 'cat' ? W * .21 * dir : (parseFloat(pet.style.getPropertyValue('--sleep-offset')) || 0) - H * .32 * dir)
        : kind === 'crumb' && form === 'cat' ? W * .32 * dir : rand(-W * .45, W * .45) * spread;
      const oy = kind === 'zzz' ? -H * .36 : kind === 'crumb' ? -H * (form === 'cat' ? .18 : .8) : kind === 'dust' ? -rand(2, 7) : -H * rand(.62, .9);
      el.style.left = `calc(50% + ${ox}px)`; el.style.top = `calc(100% + ${oy}px)`;
      fxLayer.append(el);
      const dy = kind === 'crumb' ? rand(8, 16) : kind === 'dust' ? -rand(4, 12) : -rand(28, 56), dx = kind === 'zzz' ? rand(10, 26) : kind === 'dust' ? -dir * rand(8, 22) : rand(-16, 16);
      el.animate([
        {opacity: 0, transform: 'translate(-50%,-50%) scale(.3)'},
        {opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .2},
        {opacity: 0, transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(${kind === 'zzz' ? 1.4 : .7}) rotate(${rand(-30, 30)}deg)`}
      ], {duration: rand(900, 1400), delay: i * 120, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards'}).onfinish = () => el.remove();
    }
  }

  /* ---------- props (assets/js/yuki-props.js): hand, snacks, desk, instruments, toys ---------- */
  const Props = window.YukiProps;
  const propsEl = $('.yuki-props'), headProps = $('.yuki-headprops'), wandSvg = $('.yuki-wand');
  const touch=window.YukiComfort.touch(pet,headProps,motion);
  let propTimers = [], song = null, wandState = null, restingPose=null;
  const PROP_CLASSES = ['is-swipe', 'is-disco'];
  const later = (ms, fn) => { const id = setTimeout(fn, motion() ? ms : 0); propTimers.push(id); return id; };
  let stopStage = null, stageSway = 0;
  function stage(kind, score, snack, cues) {
    stopStage?.();
    // The eye line and lips are painted independently of hairstyle width.
    const mouth = outfit === 'hoodie' ? 81 : outfit.startsWith('15-') ? 70 : 73;
    stopStage = window.YukiStage.start(pet, propsEl, kind, outfit, artSheet, score, snack, mouth, {
      start: song?.startedAt,
      bite() {
        setFrame(4); puff('crumb',2,.3);
        later(210, () => { if (busy === 'eat') setFrame(0); });
      },
      toss() { puff('note',1); },
      sway(value) { stageSway = value; }, ...cues
    });
    if (form!=='cat') kick();
  }
  function clearProps() {
    stopStage?.(); stopStage = null; stageSway = 0;
    propTimers.forEach(clearTimeout); propTimers = []; song?.stop(); song = null;
    if (propsEl) propsEl.innerHTML = '';
    acts?.stop();
    pet.classList.remove(...PROP_CLASSES);
    if (wandState) endWand(false);
  }
  /* The later activities live in yuki-acts.js; she lends it her hands, her timers and her place on the floor. */
  const copyOf = {debugLabel: ['Bug hunt', 'Debug 抓蟲蟲', 'Debug 抓虫虫'], stop: ['Stop', '結束', '结束'], bug: ['A bug', '一隻蟲', '一只虫']};
  const acts = window.YukiActs?.({
    pet, motion, sound: soundOn, form: () => form, busy: () => busy, later, puff,
    at: () => ({x, y, W, H, base: baseH, dir, floor, ceiling}),
    line: key => J.say(J.lines[key], app.locale()), copy: key => J.say(copyOf[key], app.locale()),
    stage: (kind, score, cues) => stage(kind, score, '', cues),
    song: (kind, onNote) => { song?.stop(); return song = Props.sound.play(kind, {sound: soundOn(), onNote: (m, i) => { if (busy === 'perform') onNote(m, i); }}); },
    props: html => { propsEl.innerHTML = html; },
    catPose: p => { if (form === 'cat' && busy) setPose(p, 0); },
    pose: p => { if (busy) setPose(p); },
    face: side => { dir = side; place(); },
    cheer: px => { if (busy !== 'play') return; dir = px > x ? 1 : -1; place(); setPose('happy', 2, 420); },
    release: p => { stopStage?.(); stopStage = null; stageSway = 0; propsEl.innerHTML = ''; setPose(p, 2, 1300); }
  });
  const retrigger = cls => { pet.classList.remove(cls); void pet.offsetWidth; pet.classList.add(cls); };
  // A new explicit action owns the pose and all delayed effects. In particular
  // a cancelled yawn must never put her to sleep in the middle of another act.
  function interrupt() {
    ++actionEpoch;
    spinTime = hopTime = 0;
    if (busy === 'rise') nap.stop();
    clearTimeout(pendingSleep); pendingSleep = 0;
    clearTimeout(lieTimer); clearInterval(danceTimer);
    clearTimeout(poseTimer); touch.stop();
    if (down) clearTimeout(down.hold);
    if (busy==='lie') advance(now());
    restingPose?.stop(); restingPose=null;
    stopPlay(); endButterfly(); clearProps();
    walkTo = onArrive = afterLand = null;
    busy = ''; leaping = false; slide = speed = look = 0;
    setGait('walk');
    pet.classList.remove('is-wiggling','is-landing','is-spinning','is-hop','is-shaking','is-calling','is-stretching','is-changing','is-swipe');
    if (!grounded && !dragging) { grounded = true; y = floor.y; vx = vy = swing = 0; }
    restPose(); place();
  }
  pet.addEventListener('animationend', event => {
    const cls = {'squash':'is-landing','hop':'is-hop','shake-x':'is-shaking','call-hop':'is-calling','swipe':'is-swipe',
      'spin-flip':'is-spinning is-changing','stretch':'is-stretching','cat-flip':'is-flipping'}[event.animationName];
    if (cls) pet.classList.remove(...cls.split(' '));
  });

  /* ---------- speech bubble ---------- */
  function placeBubble() {
    const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
    const sleeping = pose === 'sleep' && form !== 'cat';
    const occupied = sleeping ? Number(pet.style.getPropertyValue('--nap-height')) || 1 : pose === 'sleep' ? .62 : pose === 'lie' ? .7 : 1;
    const clearance = touch.active ? 22 : 12;
    const top = y - H*(busy==='lie' ? 1 : occupied) - clearance;
    const left = clamp(x - bw / 2, 8, innerWidth - bw - 8);
    const below = top - bh < 6 && y + bh + 14 < floor.y;
    const by = below ? y + 10 : clamp(top - bh, 6, innerHeight - bh - 6);
    bubble.classList.toggle('below', below);
    bubble.style.setProperty('--bx', `${left - x + W / 2}px`);
    bubble.style.setProperty('--by', `${by - y + H}px`);
    bubble.style.setProperty('--tail', `${clamp(x - left, 16, bw - 16)}px`);
  }
  function say(text, {ms, actions = []} = {}) {
    if (!text || tucked) return;
    if (!menu.hidden) {
      menuLine = text;
      const said = menu.querySelector('.menu-say');
      if (said) { said.textContent = text; said.hidden = false; }
      return;
    }
    const p = bubble.querySelector('p');
    p.textContent = text.length > 150 ? text.slice(0, 146).replace(/\s+\S*$/, '') + '…' : text;
    const box = bubble.querySelector('.bubble-actions');
    box.innerHTML = actions.map((a, i) => `<button type="button" data-bubble="${i}">${esc(a.label)}</button>`).join('');
    box.hidden = !actions.length;
    bubble._actions = actions;
    bubble.hidden = false;
    bubble.classList.remove('is-in'); void bubble.offsetWidth; bubble.classList.add('is-in');
    placeBubble();
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => { bubble.hidden = true; }, ms ?? clamp(2600 + text.length * 55, 3200, 9000));
  }
  bubble.addEventListener('click', event => {
    const b = event.target.closest('[data-bubble]');
    if (b) { bubble._actions?.[Number(b.dataset.bubble)]?.run(); bubble.hidden = true; }
  });

  /* ---------- behaviour loop ---------- */
  function loop(ts) {
    raf = 0;
    if (document.hidden || tucked || !motion()) { last = accumulator = 0; return; }
    const elapsed = last ? clamp((ts - last) / 1000, 0, .1) : 0;
    last = ts;
    accumulator += elapsed;
    while (accumulator >= physics.tick) {
      const px=x, py=y;
      simulate(physics.tick);
      if (form!=='cat' && pose!=='lie' && pose!=='sleep') {
        const stride = pose==='walk' ? Math.sin(walkPhase*Math.PI/4)*Math.min(1,Math.abs(speed)/H) : 0;
        spinTime = Math.max(0,spinTime-physics.tick);
        hopTime = Math.max(0,hopTime-physics.tick);
        const hop = hopTime>0 ? 1.45*Math.sin(4*Math.PI*hopTime) : 0;
        cloth.step(physics.tick,{
          vx:(x-px)/(physics.tick*H), vy:(y-py)/(physics.tick*H)+hop, dir,stride,
          lean:stageSway+(wandState?.reach?.weight || 0)*.36,
          spin:Math.sin(Math.PI*spinTime/.9),
          kick:ballState?.swing ? physics.strike(ballState.swing.time)/29 : 0
        });
      }
      accumulator -= physics.tick;
    }
    if (ballState) {
      const s = ballState;
      ball.style.transform = `translate3d(${s.x - s.r}px,${s.y - s.r}px,0) rotate(${s.spin}rad)`;
    }
    if (wandState) drawWand(wandState);
    const dressed = form!=='cat' && pose!=='lie' && pose!=='sleep';
    if (dressed) cloth.paint(artworkFrame(frame),dir,!!stopStage,ballState?.swing ? window.YukiStage.legShape(outfit).knee:444);
    if (bf) fly.style.transform = `translate3d(${bf.x-9}px,${bf.y-7}px,0) rotate(${Math.sin(bf.t*5)*12}deg)`;
    place();
    if (dragging || !grounded || slide || walkTo !== null || ballState || (wandState && !wandState.rest) || bf || Math.abs(swing) > .1 ||
      (dressed && (cloth.active || spinTime || hopTime || stopStage))) kick();
    else last = accumulator = 0;
  }
  function simulate(dt) {
    const [a, b] = bounds(floor);
    if (dragging) {
      const d = down;
      if (!d) return;
      const blend = 1 - Math.exp(-44 * dt);
      if (!Number.isFinite(d.tx) || !Number.isFinite(d.ty)) return;
      x += (d.tx - x) * blend; y += (d.ty - y) * blend;
      const room = Math.max(0, Math.min(x - floor.left, floor.right - x) - W / 2 - 2);
      const angle = Math.min(20, room / H * 55, Math.max(0, (floor.y - y) / W * 95));
      swing = clamp(swing + (clamp((x - d.tx) * .65, -20, 20) - swing) * (1 - Math.exp(-15 * dt)), -angle, angle);
      return;
    }
    swing *= Math.exp(-18 * dt);
    if (Math.abs(swing) < .1) swing = 0;
    if (!grounded) {
      const step = physics.integrate({x, y, vx, vy}, world(), dt);
      ({x,y,vx,vy} = step);
      if (step.landed) land();
    } else if (walkTo !== null) {
      const run = gait === 'run';
      const pace = (run ? wandState?.held ? 1.62 : 1.08 : .51) * baseH * (S.energy < 25 ? .78 : 1);
      const next = physics.steer(x, speed, clamp(walkTo, a, b), pace, dt);
      const delta = clamp(next.x, a, b) - x;
      x += delta; speed = next.v; slide = 0;
      if (next.done) {
        const then = onArrive;
        walkTo = onArrive = null; speed = 0; setGait('walk');
        if (pose === 'walk') restPose();
        then?.();
      } else if (delta) {
        dir = Math.sign(delta);
        if (pose !== 'walk') { setPose('walk'); walkPhase = 0; }
        const cycle = form === 'cat' ? W * .62 : stride * baseH / 444;
        walkPhase += Math.abs(delta) * 8 / cycle;
        const step = 5 + Math.floor(walkPhase) % 8;
        if (step !== frame) setFrame(step);
        stepDistance += Math.abs(delta);
        if (stepDistance >= cycle / 2) {
          stepDistance %= cycle / 2;
          if (run) puff('dust', 1);
          if (effectsOn('footprints') || effectsOn('stardust')) footprint();
        }
      }
    } else if (slide) {
      x = clamp(x + slide * dt, a, b);
      slide *= Math.exp(-10 * dt);
      if (Math.abs(slide) < 2 || x <= a || x >= b) slide = 0;
    }
    if (ballState) stepBall(dt);
    if (wandState) stepWand(dt);
    if (bf) stepButterfly(dt);
  }
  function footprint() {
    const mark = document.createElement('span'), stars = effectsOn('stardust');
    mark.className = 'yuki-print' + (stars ? ' is-star' : ''); mark.textContent = stars ? '✦' : '🐾';
    mark.style.left = `${x - dir * W * .25 - 8}px`; mark.style.top = `${y - 13}px`;
    document.body.append(mark);
    setTimeout(() => mark.remove(), 950);
  }
  const kick = () => { if (!raf && !tucked && !document.hidden && motion()) raf = requestAnimationFrame(loop); };
  let onArrive = null;
  function walk(target, then) {
    if (!motion() || tucked || dragging || !grounded || !Number.isFinite(target)) return;
    walkTo = clamp(target, ...bounds(floor)); onArrive = then; kick();
  }
  function schedule() {
    clearTimeout(behaviourTimer);
    behaviourTimer = setTimeout(() => {
      if (!down && !touch.active && !morphing && !slide && !busy && walkTo === null && !asleep && !tucked && !dragging && grounded && !leaping && menu.hidden && chat.hidden && motion() && !document.hidden) {
        const r = Math.random(), f = floorOf(floorKind), [a, b] = bounds(f);
        const near = pointer.t && now() - pointer.t < 8000 && pointer.y > f.y - H * 2.2;
        const late = daypart() === 'night', drowsy = S.energy < 35 || late;   // after 23:00 she is sleepy whatever her energy
        const lively = S.energy > 40 && !late, lonely = S.mood < 55;
        // An empty need replaces her usual wandering: sulking she keeps her back turned, starving she flops about.
        if (S.out.sulky) {
          if (r < .35) { turnAway(); puff('anger', 1, .2); setPose('annoyed', 0, 1600); }
          else if (r < .5) lookAround();
          else if (form === 'cat' && r < .8) setPose('sit', 0, rand(6000, 10000));
        }
        else if (S.out.starving) {
          if (r < .3) { setPose('yawn', 3, 1300); puff('sweat', 1); }
          else if (r < .45) lieDown(14000);
          else if (r < .55) say(nl('hungryMurmur'), {ms: 2200});
          else if (r < .65) lookAround();
        }
        else if (stay) {
          if (drowsy && r < .25) { setPose('yawn', 3, 1300); puff('zzz', 1); }
          else if (r < .3) lookAround();
          else if (r < .42) stretch();
          else if (r < .5 && (S.energy < 55 || late)) lieDown(14000);
          else if (form === 'cat' && r < .7) setPose('sit', 0, rand(6000, 11000));
        }
        else if (drowsy && r < .25) { setPose('yawn', 3, 1300); puff('zzz', 1); }
        else if (near && r < (lonely ? .35 : .18)) beCute();
        else if (near && lively && r < .3 && Math.abs(pointer.x - x) < 360 && Math.abs(pointer.y - f.y) < H * 1.4) pounce();
        else if (near && r < .38) { walk(clamp(pointer.x, a, b), () => { dir = pointer.x > x ? 1 : -1; setPose('happy', 2, 900); puff('heart', 1); }); }
        else if (r < .5) walk(clamp(x + rand(-260, 260), a, b));
        else if (r < .55 && lively) dash(x < (a + b) / 2 ? b - rand(0, 80) : a + rand(0, 80));
        else if (r < .6) walk(x < (a + b) / 2 ? b - rand(0, 80) : a + rand(0, 80));
        else if (r < .66) lookAround();
        else if (r < .7) stretch();
        else if (r < .76 && lively) hopHop(Math.random() < .5 ? 1 : 2);
        else if (r < .8 && unlocked('dance') && lively) dance();
        else if (r < .84 && lively && innerWidth > 720) chaseButterfly();
        else if (r < .87 && S.mood > 70) stretch();
        else if (r < .92 && S.energy < 55) lieDown(14000);
        else if (form === 'cat' && r < .94) setPose('sit', 0, rand(5000, 9000));
        else if (form === 'cat' && r < .97 && Cat().has('groom')) setPose('groom', 0, rand(2500, 4000));
        else if (form === 'cat' && lively && S.mood > 60) setPose('belly', 0, 3000);
      }
      schedule();
    }, rand(4500, 9500));
  }

  /* ---------- small behaviours ---------- */
  const pointer = {x: 0, y: 0, t: 0};
  let lastWave = 0;
  function stretch() {
    setPose('yawn', 3, 1500);
    pet.classList.remove('is-stretching'); void pet.offsetWidth; pet.classList.add('is-stretching');
  }
  const restart = cls => { pet.classList.remove(cls); void pet.offsetWidth; pet.classList.add(cls); };
  // Spontaneous lines stay rare: at most one every two minutes, and never while the chat or menu is open.
  function chatter(key, chance = .4) {
    if (quiet() || Math.random() > chance || now() - lastChatter < 120000 || !chat.hidden || !menu.hidden) return;
    lastChatter = now(); say(line(key), {ms: 2600});
  }
  function setGait(g) { gait = g; pet.dataset.gait = g; }
  function setLook(deg) { look = clamp(deg, -10, 10); if (!bf && !wandState) place(); }
  function dash(target, done) { setGait('run'); walk(target, () => { setGait('walk'); setPose('happy', 2, 700); done?.(); }); }
  /* A real jump: crouch, launch under gravity (the same physics as a drop), land with a squash. */
  function jump(toX, power = rand(560, 680), then) {
    if (!grounded || dragging || leaping) return;
    if (!motion()) { then?.(); return; }
    walkTo = null; onArrive = null; leaping = true; slide = speed = 0;
    const target = toX == null ? x : clamp(toX, ...bounds(floor));
    power = Math.min(power, Math.sqrt(2 * physics.gravity * Math.max(0, y - world().top)));
    setPose('crouch', 0);
    delayAction(210, () => {
      if (dragging || !grounded || !leaping || !motion()) { leaping = false; return; }
      const flight = Math.max(.1, 2 * power / physics.gravity);
      vx = clamp((target - x) / flight, -560, 560);
      if (Math.abs(vx) > 5) dir = vx > 0 ? 1 : -1;
      vy = -power; grounded = false; dropFrom = y; afterLand = then;
      setPose('jump', 2); kick();
    }, 230);
  }
  function hopHop(n, done) {
    jump(null, rand(380, 460), () => { puff('note', 1); if (n > 1) delayAction(260, () => hopHop(n - 1, done)); else done?.(); });
  }
  /* Cat pounce: crouch low, wiggle, then leap at the pointer. */
  function pounce() {
    const target = clamp(pointer.x, ...bounds(floorOf(floorKind)));
    dir = target > x ? 1 : -1; place();
    busy = 'pounce'; setPose('crouch', 0); restart('is-wiggling');
    delayAction(620, () => {
      pet.classList.remove('is-wiggling');
      if (busy !== 'pounce') return;
      busy = '';
      jump(target, rand(520, 620), () => { puff('star', 2, .5); chatter('pounce', .35); });
    });
  }
  /* Acting cute: come over, look up at you and rock side to side with a tilted head. */
  function beCute() {
    const f = floorOf(floorKind), [a, b] = bounds(f);
    const side = pointer.x > x ? -1 : 1;
    const spot = clamp(pointer.x + side * W * .9, a, b);
    if (Math.abs(spot - x) > 220) setGait('run');
    walk(spot, () => {
      setGait('walk');
      if (busy || asleep || dragging) return;
      dir = pointer.x > x ? 1 : -1;
      busy = 'cute'; setPose('cute', 2); setLook(dir * 9);
      puff('heart', 2);
      chatter('cute', .5);
      setTimeout(() => { if (busy === 'cute') { busy = ''; setLook(0); restPose(); } }, 2800);
    });
  }
  function dance() {
    if (!unlocked('dance')) return;
    busy = 'dance'; setPose('dance', 0);
    if (form !== 'cat') {
      stage('dance');
      for (let t=.5; t<stopStage.duration-.5; t+=.8) later(t*1000, () => puff('note',1));
      later(stopStage.duration*1000, () => { clearProps(); busy = ''; restPose(); });
      return;
    }
    let n = 0;
    clearInterval(danceTimer);
    danceTimer = setInterval(() => {
      if (busy !== 'dance') { clearInterval(danceTimer); return; }
      n++;
      if (form === 'cat') setFrame(n % 2 ? 2 : 0);
      if (n % 2) puff('note', 1);
      if (n > 9) { clearInterval(danceTimer); clearProps(); busy = ''; restPose(); }
    }, 380);
  }
  function lookAround() {
    [[-9, 0], [9, 900], [0, 1900]].forEach(([deg, ms]) => setTimeout(() => { if (pose === 'idle' && !busy) setLook(deg); }, ms));
    if (Math.random() < .5) setTimeout(() => pose === 'idle' && puff('question', 1, .3), 500);
  }
  /* A butterfly drifts by; she runs after it and jumps to catch it (it always gets away). */
  function chaseButterfly(done) {
    const f = floorOf(floorKind), [a, b] = bounds(f);
    const fromLeft = x > (a + b) / 2;
    bf = {done, x: fromLeft ? a - 40 : b + 40, y: 0, base: f.y - H * rand(1, 1.25), t: 0, vx: (fromLeft ? 1 : -1) * rand(55, 80), tries: 0, cool: 0, flee: false};
    fly.hidden = false; fly.style.transform = `translate(${bf.x}px,${bf.base}px)`; fly.classList.remove('is-out');
    busy = 'butterfly'; kick();
  }
  function stepButterfly(dt) {
    const s = bf, [a, b] = bounds(floorOf(floorKind));
    s.t += dt; s.cool -= dt;
    if (s.flee) { s.vx *= 1 + dt; s.base -= 90 * dt; }
    s.x += s.vx * dt + Math.sin(s.t * 1.3) * 26 * dt;
    s.y = s.base + Math.sin(s.t * 2.6) * 16;
    if (!grounded && leaping && !s.flee && !s.dodged) {
      const palmX = x + dir*W*(form === 'cat' ? .45 : -.21);
      const palmY = y - H*(form === 'cat' ? .20 : .77);
      if (Math.hypot(s.x-palmX,s.y-palmY)<H*.34) {
        // Dodge the reaching hand at the apex, not after landing.
        s.dodged = true;
        s.vx = (s.x>(a+b)/2 ? -1:1) * (85+18*s.tries);
        s.base -= 14;
        puff('star',1,.55);
        if (s.tries>=2) { s.flee = true; chatter('butterfly',.5); }
      }
    }
    if (busy === 'butterfly' && !dragging && grounded && !leaping) {
      setLook(clamp((s.x - x) / 30, -10, 10));
      const gap = s.x - x;
      if (s.tries < 3 && !s.flee && Math.abs(gap) < W * .5 && s.cool <= 0) {
        s.tries++; s.cool = 1.35; s.dodged = false;
        const rise = Math.max(24, y - H*(form === 'cat' ? .20 : .77) - s.y);
        const power = clamp(Math.sqrt(2*physics.gravity*rise),310,810);
        const lead = .21+power/physics.gravity;
        const palm = W*(form === 'cat' ? .45 : -.21);
        jump(s.x + s.vx*lead - Math.sign(s.vx)*palm,power);
      } else if (!s.flee && s.tries>=3) { s.flee=true; }
      else if (!s.flee) {
        setGait(Math.abs(gap) > 140 ? 'run' : 'walk');
        walkTo = clamp(s.x, a, b); onArrive = null;
      }
    }
    if (s.x < -60 || s.x > innerWidth + 60 || s.y < -40 || s.t > 22) endButterfly(true);
    return !!bf;
  }
  function endButterfly(finished = false) {
    if (!bf) return;
    const done = finished && bf.tries && bf.done;
    bf = null; fly.classList.add('is-out'); setTimeout(() => { if (!bf) fly.hidden = true; }, 400);
    if (busy === 'butterfly') { busy = ''; walkTo = null; setGait('walk'); setLook(0); if (grounded) restPose(); }
    if (done) done();
  }
  let lookFrame = 0;
  function followPointer() {
    lookFrame = 0;
    if (!motion() || down || !menu.hidden || !chat.hidden || busy || asleep || tucked || dragging || !(pose === 'idle' || pose === 'walk' || pose === 'happy')) return;
    const dx = pointer.x - x, dist = Math.hypot(dx, pointer.y - (y - H * .85));
    setLook(clamp(dx / 18, -1, 1) * 8 * clamp(1 - dist / 520, 0, 1));
  }
  document.addEventListener('pointermove', event => {
    pointer.x = event.clientX; pointer.y = event.clientY; pointer.t = now();
    if (!lookFrame && motion()) lookFrame = requestAnimationFrame(followPointer);
    // Wave when the pointer comes close (not while busy, asleep or being dragged).
    if (down || !menu.hidden || dragging || busy || asleep || tucked || pose !== 'idle' || now() - lastWave < 25000 || !motion()) return;
    const box = pet.getBoundingClientRect();
    if (Math.hypot(event.clientX - (box.left + box.width / 2), event.clientY - (box.top + box.height * .3)) < 150 && !pet.contains(event.target)) {
      lastWave = now(); dir = event.clientX > box.left + box.width / 2 ? 1 : -1; place();
      setPose('happy', 2, 1000); puff('heart', 1);
    }
  }, {passive: true});
  // Typing in the terminal: she turns to watch the command line.
  document.addEventListener('input', event => {
    if (!event.target.matches?.('[data-command-input]') || busy || asleep || dragging || tucked || pose !== 'idle') return;
    const box = event.target.getBoundingClientRect();
    const face = box.left + box.width / 2 > x ? 1 : -1;
    if (face !== dir) { dir = face; place(); }
  });

  /* ---------- actions ---------- */
  function interact() { lastInteract = now(); nudges = 0; }
  function land() {
    grounded = true; slide = leaping ? 0 : clamp(vx * .55, -230, 230); vx = vy = swing = 0;
    const fell = y - dropFrom, leapt = leaping, then = afterLand;
    leaping = false; afterLand = null;
    if (fell > 10 || leapt) puff('dust', 2, .5);
    if (fell > 220 && motion()) { setPose('dizzy', 3, 1600); puff('star', 3, .6); say(line('dropHigh')); gain(0, -3); }
    else { setPose('idle'); if (fell > 60 && !leapt) say(line('land'), {ms: 1800}); }
    if (fell > 10 || leapt) retrigger('is-landing');
    then?.();
  }
  function patReact(fromRub, localX) {
    interact();
    if (asleep && S.out.exhausted) { puff('heart', 1); puff('zzz', 1); return nl('tiredPat'); }
    if (asleep || pendingSleep) { wake(true); return line('pet_wake'); }
    const resting = busy==='lie';
    const free = !busy && grounded && !leaping;
    if (free && walkTo!==null) plant();
    let reply=line(fromRub ? 'patRub' : 'pet_pat');
    let shy=false;
    if (S.out.sulky) {
      if (fromRub && now()-coaxAt<900) return '';
      coaxAt=now(); coax++;
      if (coax===1) { if (free) refuse(''); else puff('anger',1,.2); return nl('sulkyPat1'); }
      if (coax===2) { shy=true; gain(0,4); reply=nl('sulkyPat2'); }
      else { coax=0; gain(0,22,0,4,'pat'); reply=nl('sulkyOut'); }
    } else {
      const credit=now()-patAt>1200;
      if (credit) patAt=now();
      gain(0,fromRub?2:6,0,credit?(fromRub?1:2):0,'pat');
    }
    // Keep the hands free for the current instrument or toy. Resting at the
    // desk, in contrast, leaves her head available for a nuzzle.
    if (!free && !resting) { puff('heart',1); return reply; }
    if (free && !touch.active) {
      clearTimeout(poseTimer);
      setPose(shy?'annoyed':'pet',0);
    }
    const contact = pressed => {
      if (pressed) {
        if (resting || pose==='pet' || pose==='annoyed') setFrame(4);
        puff('heart',shy||fromRub?1:3);
        window.NIANSIA_FX?.react('happy');
      } else if (busy==='lie') setFrame(pet.dataset.rest==='resting'?4:0);
      else if (!busy && (pose==='pet' || pose==='annoyed')) restPose();
    };
    touch.start(contact,localX);
    if (!bubble.hidden) placeBubble();
    return reply;
  }
  function finishRest() {
    if (busy!=='lie') return;
    advance(now()); clearTimeout(lieTimer); touch.stop();
    restingPose?.stop(); restingPose=null;
    busy=''; restPose(); save();
    if (!menu.hidden) refreshMenu();
    if (!bubble.hidden) placeBubble();
  }
  function standUp() {
    if (busy!=='lie') return '';
    clearTimeout(lieTimer); touch.stop();
    if (restingPose) restingPose.rise(); else finishRest();
    return tr('All stretched out. Ready to go!','伸個懶腰，起來囉！','伸个懒腰，起来咯！');
  }
  function lieDown(ms = 26000) {
    if (busy==='lie') return standUp();
    if (asleep || pendingSleep) wake(true);
    interrupt(); advance(now());
    busy='lie'; setPose('lie'); track('rest');
    restingPose=window.YukiComfort.rest(pet,propsEl,outfit,artSheet,form==='cat',motion,setFrame,finishRest);
    lieTimer=setTimeout(standUp,ms);
    return form==='cat' ? cl('sit'):al('desk');
  }
  const nap = window.YukiNap.create(pet,
    () => motion() && !tucked && !document.hidden && form !== 'cat',
    () => app.store.get('yuki-nap','auto') === 'auto',
    next => { pet.dataset.nap = S.nap = next; save(); },
    () => { if (!bubble.hidden) placeBubble(); },
    () => !tucked && !document.hidden && form !== 'cat',
    () => ({outfit,sheet:artSheet,anchors,id:accessoryId(),accessory,
      eyelids:pet.querySelector('.ys-eyes')?.innerHTML || ''}));
  function chooseNap(alternate) {
    const setting = app.store.get('yuki-nap','auto');
    if (alternate) S.nap = S.nap === 'side' ? 'hug' : 'side';
    pet.dataset.nap = setting === 'auto' ? (S.nap || 'side') : setting;
    if (asleep && !alternate) nap.turn(pet.dataset.nap);
  }
  chooseNap(false);
  function sleep(forced = false) {
    interact();
    if (asleep || pendingSleep) return line('pet_sleep');
    interrupt(); busy = 'sleep'; setPose('yawn', 3);
    const settle = () => {
      chooseNap(true); pendingSleep = 0; busy = ''; asleep = true; sleptAt = now();
      setPose('sleep'); track('rest'); save(); zzz(); nap.enter(pet.dataset.nap, true);
    };
    if (motion() && !tucked && !forced) {
      if (form === 'cat') {
        delayAction(370, () => { if (pendingSleep) setPose('crouch',0); });
        delayAction(630, () => { if (pendingSleep) setPose('lie',0); });
      }
      pendingSleep = delayAction(form === 'cat' ? 930 : 520, settle);
    }
    else settle();
    if (!menu.hidden) refreshMenu();
    return line('pet_sleep');
  }
  let zzzTimer;
  function zzz() {
    clearInterval(zzzTimer);
    if (motion() && asleep && !tucked) zzzTimer = setInterval(() => { if (asleep && (form==='cat' || pet.dataset.sleepPhase==='rest')) puff('zzz', 1); }, 2200);
  }
  function wake(quietly) {
    if (!asleep && !pendingSleep) return;
    advance(now()); clearTimeout(pendingSleep); pendingSleep = 0;
    asleep = false; clearInterval(zzzTimer); busy = 'rise';
    paintState();
    nap.wake(() => {
      busy = '';
      if (motion() && !tucked && form === 'cat') { setPose('lie',0); delayAction(240,stretch); }
      else setPose('idle', 0);
    });
    save();
    if (!quietly && !quiet()) say(line('pet_wake'));
  }
  // A meal for a starving Yuki brings her back (with a care bonus); one for a sulking Yuki wins her over.
  function eaten(big) {
    const starving = S.out.starving, sulky = S.out.sulky;
    gain(35 * big, 4 * big + (sulky ? 18 : 0), 2, 8 + (starving ? 4 : 0), 'feed');
    return starving && !S.out.starving ? nl('hungryOut') : sulky && !S.out.sulky ? nl('sulkyFood') : '';
  }
  const FEED = {fish: 1, taiyaki: 1.2, cake: 1.4, dango: 1.3, parfait: 1.5, shavedice: 1.3, mooncake: 1.6, ramen: 1.8, cocoa: 1.4, konpeito: 1.2};
  function feed(want) {
    interact();
    if (lockedLine(want)) { setPose('annoyed', 0, 900); return lockedLine(want); }
    const no = blocked('feed'); if (no) return refuse(no);
    if (asleep || pendingSleep) wake(true);
    interrupt();
    const menu_ = choices.feed.filter(unlocked);
    const kind = menu_.includes(want) ? want : pick(menu_);
    busy = 'eat'; setPose('eat', 0);
    const big = FEED[kind] || 1;
    if (!motion() || tucked || !propsEl) { busy = ''; const after = eaten(big); setPose('happy', 2, 900); return after ? `${al(kind)} ${after}` : al(kind); }
    stage('eat', [], kind);
    later(stopStage.duration*1000, () => {
      clearProps(); busy = '';
      const after = eaten(big); settleHands(1300); puff('heart', kind === 'fish' ? 2 : 4);
      if (after) { puff('star', 3, .8); say(after); }
    });
    return al(kind);
  }
  function trick(want) {
    interact();
    if (lockedLine(want)) { setPose('annoyed', 0, 900); return lockedLine(want); }
    const no = blocked('trick'); if (no) return refuse(no);
    if (form === 'cat' && STRINGS.includes(want)) return girlOnly();
    if (asleep || pendingSleep) wake(true);
    interrupt();
    const list = choices.trick.filter(id => id !== 'encore' && unlocked(id) && !available(id));
    const encore = want === 'encore' && unlocked('encore');
    const kind = encore ? 'piano' : list.includes(want) ? want : pick(list);
    performAct(kind, encore ? () => {
      if (S.out.exhausted) return;
      say(al('encore')); busy = 'perform'; later(500, () => performAct('violin'));
    } : null);
    return al(encore ? 'encore' : kind);
  }
  // The hoodie's happy frame has a hand raised by the ear. End a gesture
  // with the closed-eye smile and folded hands instead of snapping into a wave.
  function settleHands(ms) {
    if (form!=='cat' && outfit==='hoodie') setPose('pet',4,ms);
    else setPose('happy',2,ms);
  }
  function performAct(kind, then) {
    const done = () => {
      clearProps(); busy = ''; settleHands(1100); puff('heart', 2);
      petals(); gain(0, 6, -3, 6, 'trick');
      then?.();
    };
    busy = 'perform';
    if (!motion() || tucked || !propsEl) { done(); return; }
    if (kind === 'spin') {
      setPose('trick', 2); retrigger('is-spinning'); puff('note', 3);
      later(950, done);
      return;
    }
    if (acts?.performs.includes(kind)) { setPose('idle', 0); acts.perform(kind, done); return; }
    const dancing = kind === 'dance';
    setPose(dancing ? 'dance' : 'idle', 0);
    if (dancing) pet.classList.add('is-disco');
    song = Props.sound.play(kind, {sound: soundOn(), onNote: (_, i) => {
      if (busy !== 'perform') return;
      if (form === 'cat') setFrame(i%2 ? 2 : 0);
      else if (i % 5 === 3) { setFrame(4); later(160, () => setFrame(0)); }
      if (i % 2 === 0) puff('note', 1);
      if (dancing && i % 4 === 0) puff('star', 1, 1.2);
    }});
    if (form !== 'cat') stage(kind, song.score);
    later((stopStage?.duration || song.duration+.62)*1000,done);
  }
  function poke() {
    interact();
    if (asleep && S.out.exhausted) { puff('zzz', 1); gain(0, -2); return nl('tiredPoke'); }
    if (asleep) wake(true);
    interrupt(); setPose('annoyed', 0, 1400);
    pet.classList.remove('is-shaking'); void pet.offsetWidth; pet.classList.add('is-shaking');
    puff('anger', 1, .2); gain(0, -4);
    const text = line('poked'); say(text); return text;
  }
  function tuck(force) {
    interact();
    const next = force ?? !tucked;
    if (next === tucked) return line(next ? 'hide' : 'show');
    advance(now()); releasePet(null, true); interrupt();
    tucked = next; setPref('tucked', tucked); save();
    pet.classList.toggle('is-tucked', tucked);
    closeMenu(); bubble.hidden = true; clearTimeout(levelTimer);
    if (tucked) {
      fxLayer.replaceChildren(); document.querySelectorAll('.yuki-print').forEach(el => el.remove());
      cloth.reset(); acts?.hide(); closeLayer();
      cancelAnimationFrame(raf); raf = last = accumulator = 0;
    } else if (!asleep) setPose('happy', 2, 900);
    if (tucked) nap.stop();
    else if (asleep) nap.enter(pet.dataset.nap, false);
    zzz(); reground(); paintState();
    if (!tucked) setTimeout(catchUp, 2600);
    return line(tucked ? 'hide' : 'show');
  }

  // Cat only: crouch, roll onto her back and kick her paws in the air, then roll back with a happy face.
  function catRoll(withYarn) {
    stopPlay(); clearProps();
    busy = 'play'; walkTo = null; setPose('crouch', 0);
    later(320, () => {
      if (busy !== 'play') return;
      setPose('belly', 0); puff('heart', 1);
      if (withYarn) later(215, () => {
        propsEl.innerHTML = `<span class="yp-juggle yp-bat">${Props.yarn()}</span>`;
        const toy = propsEl.firstElementChild;
        const begin = performance.now();
        let frameId;
        const bat = stamp => {
          const u = clamp((stamp-begin)/800,0,4);
          const turn = Math.min(3,Math.floor(u)), t = u-turn;
          const drift = turn%2 ? 1-t : t;
          // Paw pads on the belly cel are at (142,120) and (215,150).
          const left = W*(.406+.208*drift);
          const top = H*(.39+.10*drift-1.36*t*(1-t))-.065*W;
          toy.style.transform = `translate(${left-W*.075}px,${top-W*.075}px) rotate(${u*300}deg)`;
          if (u<4) frameId=requestAnimationFrame(bat);
        };
        frameId=requestAnimationFrame(bat);
        stopStage=()=>{ cancelAnimationFrame(frameId); toy.remove(); };
      });
    });
    later(3900, () => {
      if (busy !== 'play') return;
      releaseRig();
      busy = ''; gain(-4, 12, -8, 8, 'play'); setPose('happy', 2, 1300); puff('heart', 3); say(al('caught'), {ms: 1800});

    });
    return withYarn ? al('yarn') : cl('roll');
  }
  function showWhenReady() { if (form !== 'cat' || Cat()?.layout()) pet.classList.add('is-ready'); }
  function applyForm(next) {
    cloth.reset(); spinTime=hopTime=0;
    form = next; pet.dataset.form = next; catShown = '';
    const L = next === 'cat' && Cat().layout();
    if (L) pet.style.setProperty('--cn', L.frames.length);
    document.documentElement.style.setProperty('--yuki-heads', L ? `url('${Cat().heads()}')` : girlHeads);
    measure(); reground(); setFrame(frame); paintAccessory(); paintState(); showWhenReady();
  }
  // A puff of smoke, and at its thickest she changes; the smoke drifts off and she hops out as the other one.
  function setForm(next, line) {
    next = next === 'cat' ? 'cat' : 'girl';
    if (!Cat() || morphing || next === form || dragging) return '';
    if (S.out.exhausted) { say(refuse(nl('tiredNo'))); return ''; }
    morphing = true; interact(); closeMenu();
    if (asleep) wake(true);
    interrupt(); const epoch = actionEpoch;
    (next === 'cat' ? Cat().load().then(paintCoat) : Promise.resolve()).then(() =>
      (epoch === actionEpoch && motion() && !tucked ? Cat().smoke(pet) : null)).then(() => {
      if (epoch !== actionEpoch) return;
      applyForm(next); app.store.set('yuki-form', next); paintBack(); track('form');
      setPose('happy', 2, 1200);
      puff('star', 3, .8); say(line || cl(next === 'cat' ? 'toCat' : 'toGirl'));
    }).catch(() => say(cl('missing'))).finally(() => { morphing = false; });
    return '';
  }

  /* play: juggling a yarn ball in place, a feather wand (Lv 3), or, when she may wander, chasing a ball across the floor */
  function startPlay(want) {
    interact();
    if (lockedLine(want)) { setPose('annoyed', 0, 900); return lockedLine(want); }
    const no = blocked('play'); if (no) return refuse(no);
    const canMove = !stay && motion() && !tucked;
    if (want === 'roll' && form !== 'cat') return cl('toCatBtn');
    if (['chase','butterfly','run','jump'].includes(want) && !canMove) return movementHint();
    if (asleep || pendingSleep) wake(true);
    interrupt();
    const modes = ['yarn', ...['wand', 'bubbles', 'sparkler', 'snowman'].filter(unlocked), ...(canMove ? ['chase'] : [])];
    const kind = want || pick(modes);
    if (kind === 'chase') return startChase();
    if (['butterfly','jump','run'].includes(kind)) {
      const finish = () => gain(-3, 8, -5, 6, 'play');
      if (kind === 'butterfly') chaseButterfly(finish);
      else if (kind === 'jump') hopHop(2, finish);
      else {
        const [a,b] = bounds(floor);
        dash(x < (a+b)/2 ? b : a, finish);
      }
      return choiceName(kind);
    }
    if (!motion() || tucked || !propsEl) {
      gain(-4, 12, -8, 8, 'play'); setPose('happy', 2, 900); return al(kind) || choiceName(kind);
    }
    if (acts?.plays.includes(kind)) return newPlay(kind);
    if (kind === 'roll' || (form === 'cat' && kind === 'yarn')) return catRoll(kind === 'yarn');
    return kind === 'wand' ? startWand() : juggle();
  }
  function newPlay(kind) {
    busy = 'play'; walkTo = null; setPose('idle', 0);
    acts.play(kind, score => {
      if (busy !== 'play') return;
      clearProps(); busy = '';
      let text = al(kind + 'End');
      if (kind === 'bubbles' && !score) text = al('bubblesNone');
      if (kind === 'debug') {
        const best = S.bugs || 0;
        S.bugs = Math.max(best, score);
        text = al(!score ? 'debugNone' : score > best ? 'debugBest' : 'debugEnd');
        if (score) track('bugs', score);
      }
      gain(-3, 12, -6, 8 + (kind === 'debug' ? Math.min(12, Math.floor(score / 2)) : 0), 'play');
      settleHands(1300); puff('heart', 3);
      say(fill(text, {n: score, best: S.bugs}), {ms: 3000});
    });
    return al(kind);
  }
  function juggle() {
    busy = 'play'; walkTo = null; setPose('idle', 0);
    stage('juggle');
    later(stopStage.duration*1000, () => {
      clearProps(); busy = ''; setPose('pet', 4, 1200); puff('heart', 3); say(al('caught'), {ms: 1800});
      gain(-4, 12, -8, 8, 'play');
    });
    return al('yarn');
  }
  /* The feather wand. The visitor holds it: the feather follows the pointer anywhere, stays where it is left, and no timer
     ever takes it back. She watches it, creeps low and pounces, runs after it, swats what is within reach, jumps at what is
     above her, and lets go again after a catch. After the first catch, tapping Yuki goes back to the menu.
     Until somebody takes it an unseen hand waves it a few times, and then it hangs there and both of them wait.
     Everything is in page coordinates so she can chase it along the floor; the rod is drawn in her own box. */
  let wandField = null, wandHome = null;
  const touchOnly = matchMedia('(hover: none)');
  function startWand() {
    busy = 'play'; walkTo = null; onArrive = null; setPose('idle', 0);
    wandSvg.removeAttribute('hidden'); wandSvg.querySelector('.wand-tip').innerHTML = Props.feather();
    const f = floorOf(floorKind), [a, b] = bounds(f), side = x > (a + b) / 2 ? -1 : 1;
    const home = clamp(x + side * Math.min(240, (b - a) / 4), a, b);
    wandState = {t: 0, swipes: 0, cool: .5, caught: 0, side, home, range: Math.min(230, (b - a) / 3),
      held: false, aim: null, moved: 0, score: 0, calm: 0, wait: 0, tries: 0, bored: false, stalk: 0, rest: false,
      tip: {x: x + side * W * 1.2, y: f.y - H * .5}, hand: {x: x + side * W * 3, y: f.y - H * 1.8}};
    wandHome ??= x;
    wandState.horizontal = {x:wandState.tip.x,v:0};
    wandState.vertical = {x:wandState.tip.y,v:0};
    wandField?.remove();
    wandField = document.createElement('div');
    // On a touch screen the whole page becomes the play area, or a finger would scroll it instead of leading the feather.
    wandField.className = 'yuki-wandfield' + (touchOnly.matches ? ' is-touch' : '');
    wandField.innerHTML = `<div class="yk-hud" role="group" aria-label="${esc(rewardName(J.byId.wand))}"><span aria-hidden="true">🪶</span><b class="hud-score">0</b><button type="button" class="hud-stop">${esc(al('wandStop'))}</button></div>`;
    const bar = document.querySelector('.window-bar')?.getBoundingClientRect().bottom || ceiling;
    wandField.firstElementChild.style.top = `${f.y < 420 ? 8 : Math.max(10, bar + 10)}px`;
    wandField.querySelector('.hud-stop').addEventListener('click', putWandAway);
    document.body.append(wandField);
    drawWand(wandState); kick();
    const current = wandState;
    delayAction(2500, () => { if (wandState === current && !current.held) say(al(touchOnly.matches ? 'wandTouch' : 'wandHint'), {ms: 4200}); });
    return al('wand');
  }
  // The pointer is the hand. A finger would hide the feather, so there it floats just above the fingertip.
  function takeWand(e) {
    const s = wandState;
    if (!s || !e.isPrimary) return;
    // The touch playfield covers Yuki. Check underneath it only when a tap starts.
    if (e.type === 'pointerdown' && s.score > 0 && e.button === 0 &&
        (hit.contains(e.target) || (e.target === wandField && document.elementsFromPoint(e.clientX, e.clientY).includes(hit)))) {
      s.tap = {id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp};
      return;
    }
    const tap = s.tap;
    if (tap?.id === e.pointerId) {
      const moved = Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 7;
      if (e.type === 'pointermove' && !moved) return;
      s.tap = null;
      if (e.type === 'pointerup' && !moved && e.timeStamp - tap.t < 420) openPanel();
    }
    if (e.type === 'pointerup' || e.type === 'pointercancel' || e.target.closest?.('.yk-hud')) return;
    const at = {x: e.clientX, y: e.clientY - (e.pointerType === 'touch' ? 46 : 0)};
    if (s.held) s.moved += Math.hypot(at.x - s.aim.x, at.y - s.aim.y);
    else { s.swipes = 0; s.moved = 99; }   // taking it over
    s.aim = at; s.held = true; s.rest = false;
    // A press is a flick of the wrist: the feather hops up.
    if (e.type === 'pointerdown' && e.pointerType !== 'touch' && !s.caught) { s.vertical.v -= H * 9; s.moved += 40; }
    if (s.moved >= 40) { s.bored = false; s.tries = s.wait = 0; }
    kick();
  }
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) document.addEventListener(type, takeWand, {passive: true});
  function putWandAway() {
    const s = wandState; if (!s) return;
    const n = s.score;
    interrupt(); interact(); if (grounded) restPose();
    say(n ? fill(al('wandEnd'), {n}) : al('wandBye'), {ms: 2600});
  }
  // With "stay in place" on she only leaves her spot for the wand, and walks back to it afterwards.
  function returnHome() {
    if (wandHome === null || wandState) return;
    if (!stay || tucked) { wandHome = null; return; }
    if (busy || asleep || dragging || !grounded || leaping || walkTo !== null || !menu.hidden || !chat.hidden || document.hidden) { setTimeout(returnHome, 2500); return; }
    const to = wandHome; wandHome = null;
    if (Math.abs(to - x) > 8) walk(to);
  }
  const headAt = () => ({x: x + dir * W * (form === 'cat' ? .26 : 0), y: y - H * (form === 'cat' ? .72 : .86)});
  function stepWand(dt) {
    const s = wandState;
    const f = floor, head = headAt(), cat = form === 'cat';
    s.t += dt; s.cool -= dt;
    const invite = stay || s.t>9 || s.swipes>=2;
    const side = x<(f.left+f.right)/2 ? 1 : -1;
    let tx,ty;
    if (s.caught) { tx = s.grip.x; ty = s.grip.y; }
    else if (s.snatched) { tx = cat ? head.x : x-dir*W*.2; ty = y-H*(cat ? .62 : .8); }   // caught in the air: it comes down with her
    else if (s.held) { tx = s.aim.x; ty = s.aim.y; }
    else if (invite) {
      // Nobody has taken it: offer the feather within reach. The catch still needs a real touch.
      tx = x+side*(cat ? W*.30 : H*.196);
      ty = y-H*(cat ? .93 : .69)-12+(s.bored ? 0 : Math.sin(s.t*3)*H*.045);
    } else {
      tx = s.home + Math.sin(s.t*.85)*s.range + Math.sin(s.t*2.3)*35;
      ty = f.y-H*(.59+.12*Math.sin(s.t*3.2)+.68*Math.max(0,Math.sin(s.t*1.8))**6)-12;
    }
    const rate = s.caught || s.snatched ? 24 : s.held ? 21 : 11;
    // At the edge of the window the feather stops where she can still get at it.
    const [wall0,wall1] = bounds(f), arm = cat ? W*.34 : H*.25;
    physics.follow(s.horizontal,tx,rate,dt,Math.max(f.left+16,wall0-arm),Math.min(f.right-16,wall1+arm));
    physics.follow(s.vertical,ty,rate,dt,ceiling+8,f.y-27);
    s.tip.x = s.horizontal.x; s.tip.y = s.vertical.x;
    s.hand.x += (clamp(s.tip.x+s.side*W*1.8,f.left,f.right)-s.hand.x)*(1-Math.exp(-dt*3.7));
    s.hand.y = Math.max(ceiling,Math.min(f.y-H*1.8,s.tip.y-H*.7));
    s.tilt = clamp((s.tip.x-s.hand.x)*.12+s.horizontal.v*.052,-44,44);
    const pace = Math.hypot(s.horizontal.v,s.vertical.v);
    s.calm = pace>H*.4 ? 0 : s.calm+dt;
    if (s.snatched && !s.caught) return;
    if (s.caught) {
      if (!cat && s.reach) {
        // Let the feather settle into the palm, then draw it in with her arm.
        const h = s.reach, u = physics.smooth((s.t-s.caughtAt)/.65);
        const release = physics.smooth((s.t-s.caughtAt-1.02)/.43);
        const palm = stopStage.point(h.x+(53-h.x)*u,h.y+(148-h.y)*u,(h.weight+(1-h.weight)*u)*(1-release));
        s.grip.x = x+dir*palm.x*H/444+Math.sin(s.tilt*Math.PI/180)*13;
        s.grip.y = y-H+palm.y*H/444-Math.cos(s.tilt*Math.PI/180)*13;
      } else if (cat && s.pinned) {
        // Both front paws press it to the floor.
        const hold = 1-Math.exp(-15*dt);
        s.grip.x += (x+dir*W*.3-s.grip.x)*hold; s.grip.y += (f.y-24-s.grip.y)*hold;
      }
      return;
    }
    const dx = s.tip.x-x-Math.sin(s.tilt*Math.PI/180)*13;
    const tyContact = s.tip.y+Math.cos(s.tilt*Math.PI/180)*13;
    const height = (tyContact-y+H)/H;
    const distance = Math.abs(dx), sign = Math.sign(dx) || dir;
    if (!s.reach && grounded && !leaping) {
      look = dir*clamp((tyContact-head.y)*.12,-10,10);
      if (s.stalk>0) {
        // Low to the ground, hips wiggling, eyes on the feather.
        faceToy(dx); s.stalk -= dt;
        if (s.stalk<=0) { pet.classList.remove('is-wiggling'); pounceAt(dx,height); }
        return;
      }
      if (s.bored) {
        // Nothing moves: she sits and waits for the next wave, for as long as it takes.
        plant(); faceToy(dx); s.wait += dt;
        if (cat && s.wait>1.2 && pose==='idle') setPose('sit',0);
        if (s.wait>7 && !s.asked) { s.asked = true; say(al('wandWait'),{ms:3000}); }
        s.rest = s.wait>7.5 && pace<2;
        return;
      }
      const roam = s.held || !stay;
      const far = distance>(cat ? W*.41 : H*.29);
      const low = height>(cat ? .17 : .565), above = height<(cat ? -.035 : .04);
      if (s.held && s.cool<=0 && s.calm>.16 && !above && (low || far) && distance<H*(cat ? 1.5 : 1.75)) {
        plant(); faceToy(dx); setPose('crouch',0); restart('is-wiggling');
        s.stalk = rand(.38,.62); return;
      }
      if (roam && far) {
        walkTo = clamp(x+dx-sign*(cat ? W*.23 : H*.17),...bounds(f));
        onArrive = null; setGait(distance>H*.65 ? 'run':'walk');
        if (Math.abs(walkTo-x)>3) return;
      }
      plant(); faceToy(dx);
      if (pose==='sit') restPose();
      if (s.cool>0 || (far && !(s.held && above))) return;
      if (above && roam) {
        s.cool = .85; s.airHit = false;
        if (s.held && ++s.tries>3) { giveUp(s); return; }
        jump(cat ? x+dx-dir*W*.26 : x+dx*.45,clamp(Math.sqrt(2*physics.gravity*H*(.18-height)),310,710), landed);
        return;
      }
      if (height<-.035 || low) return;
      if (cat && distance<W*.2) {
        // Right under her chin: a paw cannot get there, so she backs up a step first.
        const back = s.tip.x-dir*W*.32, [l,r] = bounds(f);
        walkTo = back>=l && back<=r ? back : clamp(s.tip.x+dir*W*.32,l,r);
        onArrive = null; setGait('walk'); s.cool = .05;
        if (Math.abs(walkTo-x)>3) return;
        plant();
      }
      if (s.held && ++s.tries>9) { giveUp(s); return; }
      s.reach = {time:0}; setPose(cat ? 'swipe':'idle',0);
      if (!cat) stage('reach');
    }
    let touched = false;
    if (s.reach) {
      const hand = s.reach;
      hand.time += dt;
      // A swat leads the feather, then follows through along the original
      // arc instead of tracking a tip that has already bounced away.
      const weight = cat ? 1 : physics.smooth(hand.time/.31)*(1-physics.smooth((hand.time-.38)/.34));
      const tx = dx*dir*444/H, ty = height*444;
      const length = Math.max(1,Math.hypot(tx-28,ty-108));
      const factor = Math.min(1,128/length);
      const localX = 28+(tx-28)*factor, localY = 108+(ty-108)*factor;
      if (!hand.hit) {
        const follow = 1-Math.exp(-23*dt);
        hand.x ??= localX; hand.y ??= localY;
        hand.x += (localX-hand.x)*follow;
        hand.y += (localY-hand.y)*follow;
      }
      hand.weight = weight;
      const palm = cat ? null : stopStage.point(hand.x,hand.y,weight);
      const actualX = cat ? W*.3 : palm.x*H/444;
      const actualY = cat ? H*.07 : palm.y*H/444;
      const offset = {x:dx*dir-actualX,y:height*H-actualY};
      touched = !hand.hit && hand.time>=(cat ? .12:.20) && hand.time<=(cat ? .25:.41) &&
        physics.touches(hand.previous || offset,offset,cat ? W*.155 : 7);
      hand.previous = offset;
      if (touched) hand.hit = true;
      if (hand.time>(cat ? .45:.72)) {
        s.reach = null; releaseRig(); restPose(); s.cool = s.held ? rand(.12,.4) : .18;
      }
    } else if (!grounded && leaping && s.cool<.62 && !s.airHit) {
      // The cat reaches with her muzzle and front paws, the catgirl with the hand she throws up.
      touched = Math.hypot(cat ? s.tip.x-head.x : dx+dir*W*.2,tyContact-head.y)<H*(cat ? .3 : s.held ? .21 : .155);
      if (touched) s.airHit = true;
    } else if (grounded) s.airHit = false;
    if (touched) hitWand(s);
  }
  // Leap so that she comes down on the feather. How high depends on where it hangs.
  function pounceAt(dx, height) {
    const s = wandState, reach = form === 'cat' ? W*.2 : H*.12;
    s.cool = .85; s.airHit = false; setPose('idle',0);
    if (++s.tries>6) { giveUp(s); return; }
    jump(x+dx-(Math.sign(dx) || dir)*reach, clamp(Math.sqrt(2*physics.gravity*H*clamp(.62-height*.5,.16,.62)),330,650), landed);
  }
  function landed() {
    const s = wandState; if (!s || s.caught) return;
    const lands = s.snatched || Math.abs(s.tip.x-x)<(form === 'cat' ? W*.42 : H*.34) && s.tip.y>y-H*(form === 'cat' ? .95 : .6);
    s.cool = lands ? 0 : rand(.15,.45);
    // Paws (or hands) down on it: a feather near the floor is pinned at once.
    if (lands && s.held) { s.pinned = true; hitWand(s); }
  }
  function giveUp(s) { Object.assign(s,{bored:true,moved:0,wait:0,tries:0,cool:.4}); }
  function hitWand(s) {
    s.swipes++;
    const enough = s.held ? s.pinned || s.swipes>=3 || (s.swipes===2 && Math.random()<.5) : s.swipes>=3;
    if (enough && grounded && !leaping) {
      s.caughtAt=s.t; s.grip = {...s.tip}; catchWand(); return;
    }
    if (s.held && !grounded && s.swipes>=2) { s.snatched = true; puff('star',2,.6); return; }
    // A physical hit deflects the feather before tension pulls it back.
    s.horizontal.v += dir*H*(s.held ? 6.5 : 3.1); s.vertical.v -= H*(s.held ? 7.5 : 4.4);
    puff('star',1,.6);
  }
  function drawWand(s) {
    const left=x-W/2, top=y-H;
    const bx=s.hand.x-left, by=s.hand.y-top, tx=s.tip.x-left, ty=s.tip.y-top;
    const rx=(bx+tx)/2, ry=by+(ty-by)*.45-H*.08;
    wandSvg.querySelector('.wand-rod').setAttribute('d',`M${bx},${by}L${rx},${ry}`);
    wandSvg.querySelector('.wand-string').setAttribute('d',`M${rx},${ry}Q${(rx+tx)/2},${Math.max(ry,ty)+14} ${tx},${ty}`);
    wandSvg.querySelector('.wand-tip').setAttribute('transform',`translate(${tx},${ty}) rotate(${s.tilt || 0})`);
  }
  function catchWand() {
    const s = wandState; if (!s || s.caught || leaping || !grounded) return;
    walkTo = onArrive = null; speed = 0; setGait('walk');
    s.caught = now(); setLook(0);
    if (s.pinned && form !== 'cat') {
      // She scoops it off the floor and holds it up.
      stage('reach'); s.reach = {time:0,x:64,y:226,weight:0};
    } else if (s.pinned) setPose('crouch',0);
    setFrame(4);
    puff('heart', s.score ? 2 : 3);
    s.score++; s.moved = s.wait = s.tries = 0;
    const count = wandField?.querySelector('.hud-score');
    if (count) { count.textContent = s.score; count.classList.remove('is-up'); void count.offsetWidth; count.classList.add('is-up'); }
    // The first catch counts like any other game. Later ones add a little while she has the energy, and she may go on without.
    if (s.score === 1) { say(al('caught'), {ms: 1800}); gain(-5, 14, -8, 10, 'play'); }
    else if (!s.held) gain(0, 1);
    else if (S.energy >= 15) gain(-1, 3, -2.5, 3);
    else if (!s.tired) { s.tired = true; say(al('wandTired'), {ms: 2600}); }
    if (wandState === s) later(1400, letGo);
  }
  // She opens her hands and the feather springs back to the pointer. If that has not moved, she waits for the next wave.
  function letGo() {
    const s = wandState; if (!s?.caught) return;
    releaseRig(); setLook(0); restPose();
    Object.assign(s,{caught:0,reach:null,pinned:false,snatched:false,swipes:0,cool:rand(.3,.7),calm:0,wait:0,bored:s.held ? s.moved<40 : s.score>2,
      horizontal:{x:s.tip.x,v:0},vertical:{x:s.tip.y,v:0}});
  }
  function endWand() {
    if (!wandState) return;
    wandField?.remove(); wandField = null;
    pet.classList.remove('is-wiggling');
    releaseRig(); wandState = null; wandSvg.setAttribute('hidden', ''); walkTo = null; speed = 0; setGait('walk');
    if (busy === 'play') { busy = ''; setLook(0); restPose(); }
    if (stay) setTimeout(returnHome, 1400); else wandHome = null;
  }
  function kickRange() {
    return form === 'cat' ? W*.365 : H * window.YukiStage.legShape(outfit).reach;
  }
  function startChase() {
    const f = floorOf(floorKind), [a, b] = bounds(f);
    busy = 'play';
    ballState = {range:kickRange(), x: clamp(x + (x > (a + b) / 2 ? -1 : 1) * rand(120, 200), a, b), y: Math.max(ceiling + 12, f.y - 200), vx: 0, vy: 0, r: 11, kicks: 0, spin: 0, t: 0, cool: 0};
    ball.style.transform = `translate3d(${ballState.x-11}px,${ballState.y-11}px,0)`;
    ball.hidden = false; ball.classList.remove('is-out');
    chase(); kick();
    return line('pet_play');
  }
  function releaseRig() {
    stopStage?.(); stopStage = null; stageSway = 0;
  }
  function faceToy(dx) {
    if (Math.abs(dx) > W*.14) dir = Math.sign(dx);
  }
  function plant() {
    walkTo = onArrive = null; speed = 0; setGait('walk');
    if (pose === 'walk') restPose();
  }
  function chase() {
    const s = ballState;
    if (!s || s.held || s.swing || busy !== 'play') return;
    // Aim ahead while it rolls, then slow down to one foot's reach.
    const predict = clamp(s.vx*.12,-H*.33,H*.33);
    const side = Math.sign(s.x-x) || dir;
    const goal = clamp(s.x+predict-side*(s.range+s.r*.8), ...bounds(floor));
    if (Math.abs(goal-x) < 2) {
      plant(); faceToy(s.x-x); return;
    }
    walkTo = goal; onArrive = null;
    setGait(Math.abs(goal-x)>W*.68 ? 'run' : 'walk');
  }
  function stepBall(dt) {
    const s = ballState;
    if (s.held) {
      faceToy(s.x-x);
      look = clamp((s.y-headAt().y)*.09,-10,10)*dir;
      return;
    }
    s.cool -= dt; s.t += dt;
    const step = physics.integrate(s, world(s.r), dt, true);
    s.x = step.x; s.y = step.y; s.vx = step.vx; s.vy = step.vy;
    s.spin += s.vx * dt / s.r;
    if (s.t > 24 && !s.swing) { endPlay(false); return; }
    if (busy !== 'play' || !grounded) return;
    const gap = s.x-x, cat = form === 'cat';
    const [a,b] = bounds(floor);
    if (!s.swing) {
      // Keep the resting ball accessible in the corners. A held ball is
      // always free to reach the edges, including on a viewport resize.
      const pad = s.range + s.r;
      if ((s.x < a-pad || s.x > b+pad) && Math.abs(s.vx)<95 && s.y>y-2*s.r) {
        s.vx = (s.x<a ? 1 : -1)*105;
      }
      chase();
      look = dir*clamp(5+9*(s.y-y+H)/H,0,10);
      if (s.cool>0 || s.y<y-s.r-12 || Math.abs(s.vx)>90 ||
          Math.abs(Math.abs(gap)-s.range-s.r*.8)>Math.max(3,H*.018)) return;
      plant(); faceToy(gap);
      s.swing = {time:0, hit:false};
      setPose(cat ? 'crouch' : 'idle',0);
      if (!cat) stopStage = window.YukiStage.kick(pet,propsEl,artSheet,outfit);
    }
    const swing = s.swing;
    swing.time += dt;
    const angle = physics.strike(swing.time);
    const point = cat
      ? {x: x+dir*W*(.31+angle*.004), y:y-H*.08}
      : stopStage.point(angle,swing.time);
    const delta = cat ? {x:s.x-point.x,y:s.y-point.y} :
      {x:s.x-(x+dir*H*point.x/444),y:s.y-(y-H+H*point.y/444)};
    // Relative segment against a disc, so a fast ball cannot tunnel
    // through the foot between two simulation ticks.
    if (!swing.hit && swing.time>=.12 && swing.time<=.30 &&
        physics.touches(swing.previous || delta,delta,s.r+H*(cat ? .055 : .027))) {
      swing.hit = true; s.kicks++;
      s.vx = dir*(clamp(innerWidth*.44,205,355)+angle*1.5);
      s.vy = -clamp(H*2.65+angle*3,295,520);
      s.cool = .63;
      puff('dust',2,.6); puff('note',1);
      if (cat) setPose('jump',1);
    }
    swing.previous = delta;
    if (swing.time >= (cat ? .52 : .64)) {
      if (!swing.hit) s.cool = .22;
      releaseRig(); s.swing = null; restPose();
      if (s.kicks >= 4) { endPlay(true); return; }
      chase();
    }
  }
  function endPlay(won) {
    if (!ballState) return;
    releaseRig(); look = 0;
    ballState = null; walkTo = null; busy = ''; speed = 0; setGait('walk');
    ball.classList.add('is-out'); setTimeout(() => { if (!ballState) ball.hidden = true; }, 360);
    if (won) { gain(-6, 15, -12, 10, 'play'); settleHands(1300); puff('heart', 3); say(line('caught')); }
    else restPose();
  }
  function stopPlay() { if (ballState) endPlay(false); if (wandState) endWand(); }
  ball.addEventListener('pointerdown', e => {
    const s = ballState; if (!s || s.held || e.button !== 0) return;
    e.preventDefault(); ball.setPointerCapture(e.pointerId);
    releaseRig(); s.swing = null;
    s.held = true; s.id = e.pointerId; s.track = physics.tracker(e.clientX, e.clientY, e.timeStamp);
    walkTo = null; speed = 0; restPose();
  });
  ball.addEventListener('pointermove', e => {
    const s = ballState; if (!s?.held || s.id !== e.pointerId) return;
    const z = world(s.r);
    const next = clamp(e.clientX,z.left,z.right);
    s.spin += (next-s.x)/s.r;
    s.x = next; s.y = clamp(e.clientY,z.top,z.bottom);
    s.track(s.x, s.y, e.timeStamp);
  });
  function releaseBall(e) {
    const s = ballState; if (!s?.held || s.id !== e.pointerId) return;
    const v = s.track(s.x, s.y, e.timeStamp);
    s.held = false; s.vx = e.type === 'pointerup' ? v.x * .6 : 0;
    s.vy = e.type === 'pointerup' ? v.y * .6 : 0;
    chase(); kick();
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) ball.addEventListener(type, releaseBall);

  /* ---------- pointer: click, drag, rub ---------- */
  // Test the crown in the current pose, including a lowered head and
  // a mirrored cat. A quick pull still drags; holding or brushing pets.
  function crown(e) {
    const cat = form==='cat', a=cat ? Cat()?.anchor(catShown) : anchors[frame];
    const px=x+dir*((a?.[0]??.5)-.5)*W;
    const py=y-H+H*((restingPose?.drop||0)+(a?.[1]??.02)+(cat ? .14:.10));
    const radius=Math.max(18,(a?.[2]??.37)*W*.88);
    return {over:Math.abs(e.clientX-px)<=radius && Math.abs(e.clientY-py)<Math.max(15,H*(cat ? .24:.135)),
      x:clamp(dir*(e.clientX-px)/radius,-1,1)};
  }
  function holdPat(d) {
    if (down!==d || d.moved || d.patting || tucked) return;
    d.patting=true; closeMenu();
    say(patReact(false,d.local),{ms:2300});
  }
  let lastRub=null;
  hit.addEventListener('pointerdown', e => {
    if (e.button !== 0 || down || morphing || wandState) return;   // takeWand handles both taps and flicks during play
    // A roaming head must stay within reach during the long-press window.
    if (!busy && grounded && !leaping && walkTo!==null) plant();
    const zone=crown(e);
    down = {id: e.pointerId, x: e.clientX, y: e.clientY, ox: e.clientX - x, oy: e.clientY - y,
      head:zone.over,local:zone.x,t: e.timeStamp, moved: false, track: physics.tracker(x, y, e.timeStamp)};
    const d=down;
    d.hold=setTimeout(()=>holdPat(d),420);
    hit.setPointerCapture(e.pointerId);
  });
  hit.addEventListener('pointermove', event => {
    lastActive = now();
    if (down) {
      if (down.id !== event.pointerId) return;
      const zone=crown(event), dx=Math.abs(event.clientX-down.x), dy=Math.abs(event.clientY-down.y);
      if (!down.moved && down.head && zone.over && dx>=7 && dx>dy*1.8) holdPat(down);
      if (down.patting) { touch.move(zone.x,true); return; }
      if (!down.moved && Math.hypot(dx,dy)>7 && !tucked && !S.out.exhausted) {
        clearTimeout(down.hold);
        down.moved = true; dragging = true; wandHome = null;
        if (asleep || pendingSleep) wake(true);
        interrupt(); grounded = false;
        closeMenu(); setPose('drag'); pet.classList.add('is-dragging');
        bubble.hidden = true; interact();
      }
      if (dragging) {
        const z = world();
        down.tx = clamp(event.clientX - down.ox, z.left, z.right);
        down.ty = clamp(event.clientY - down.oy, z.top, z.bottom);
        down.track(down.tx, down.ty, event.timeStamp);
        if (motion()) kick();
        else { x = down.tx; y = down.ty; place(); }
      }
      return;
    }
    if (event.pointerType==='mouse' && !tucked && !asleep && !pendingSleep && !wandState) {
      const zone=crown(event);
      if (!zone.over) { lastRub=null; rub=0; return; }
      touch.move(zone.x);
      if (lastRub!==null) rub+=Math.abs(zone.x-lastRub);
      lastRub=zone.x;
      if (rub>2.2) {
        rub=0; rubHearts++;
        const text=patReact(true,zone.x);
        if (text && rubHearts%3===1) say(text,{ms:1800});
      }
      clearTimeout(rubTimer); rubTimer=setTimeout(()=>{rub=0;lastRub=null;},650);
    }
  });
  hit.addEventListener('pointerleave',()=>{lastRub=null;rub=0;});
  function releasePet(e, cancelled = false) {
    if (!down || (e && e.pointerId !== down.id)) return;
    const d = down; down = null; clearTimeout(d.hold);
    if (d.patting) return;
    if (d.moved) {
      dragging = false;
      pet.classList.remove('is-dragging');
      const v = cancelled ? {x:0,y:0} : d.track(d.tx,d.ty,e.timeStamp);
      const z = world();
      x = clamp(d.tx, z.left, z.right); y = dropFrom = clamp(d.ty, z.top, z.bottom);
      vx = v.x * .48; vy = v.y * .36;
      if (!motion() || cancelled) {
        y = floor.y; grounded = true; vx = vy = swing = 0; restPose(); place();
      } else { setPose('fall'); kick(); }
      if (e?.cancelable) e.preventDefault();
      return;
    }
    if (cancelled || !e) return;
    if (e.timeStamp - d.t >= 420) say(patReact(false,d.local), {ms: 2200});
    else toggleMenu();
  }
  hit.addEventListener('pointerup', e => releasePet(e));
  for (const type of ['pointercancel','lostpointercapture']) hit.addEventListener(type, e => releasePet(e, true));
  hit.addEventListener('dblclick', event => { event.preventDefault(); if (wandState) return; closeMenu(); say(act('trick')); });
  hit.addEventListener('contextmenu', event => { event.preventDefault(); if (!dragging && !down) toggleMenu(true); });
  hit.addEventListener('click', event => { if (event.detail === 0) toggleMenu(); });

  /* ---------- action menu ---------- */
  /* The bars start from what the menu showed last and glide to the current needs: gains that land after an
     animation (eating, playing, a performance) show up at once instead of on the next click. */
  const NEEDS = ['food', 'mood', 'energy', 'xp'];
  let shown = null, glide = 0;
  const shownOf = key => (shown || S)[key];
  const xpParts = xp => J.progress(previewLv ? xpNow() : xp);
  function statBar(key, cls) {
    const v = shownOf(key), empty = S[key] <= .5 ? ' is-empty' : '';
    return `<div class="stat ${cls}${empty}" data-need="${key}"><span>${t().stats[key]}</span><i><b style="width:${v}%"></b></i><em>${Math.round(v)}</em></div>`;
  }
  function drawNeeds() {
    menu.querySelectorAll('[data-need]').forEach(el => { const v = shown[el.dataset.need]; el.querySelector('b').style.width = `${v}%`; el.querySelector('em').textContent = Math.round(v); el.classList.toggle('is-empty', S[el.dataset.need] <= .5); });
    const {into, span} = xpParts(shown.xp);
    menu.querySelectorAll('.menu-xp').forEach(el => { el.querySelector('.xp-bar b').style.width = `${into / span * 100}%`; el.querySelector('.xp-text').textContent = rc().xp(Math.round(into), span); });
  }
  function paintMenu() {
    if (menu.dataset.state !== menuState()) { refreshMenu(); return; }
    const head = menu.querySelector('.menu-head small');
    if (head) head.textContent = t().moodWords[moodKey()];
    const alert = menu.querySelector('.menu-alert');
    if (alert) alert.textContent = careTips();
    menu.querySelector('.menu-avatar')?.setAttribute('data-face', asleep ? 2 : S.mood > 70 ? 1 : 0);
    if (!menu.querySelector('[data-need], .menu-xp')) return;   // outfit / settings tabs keep `shown`, so the bars glide on the way back
    const from = {...(shown || S)}, ms = app.motion('ui') ? 700 : 0, t0 = performance.now();
    cancelAnimationFrame(glide);
    const step = stamp => {
      const k = ms ? clamp((stamp - t0) / ms, 0, 1) : 1, e = 1 - (1 - k) ** 3;
      shown = {}; NEEDS.forEach(n => { shown[n] = from[n] + (S[n] - from[n]) * e; });
      drawNeeds();
      if (k < 1) glide = requestAnimationFrame(step);
    };
    glide = requestAnimationFrame(step);
  }
  /* The menu keeps one compact height: four tabs instead of sections that expand downwards. */
  const TABS = {en: {act: 'Play', lv: 'Levels', wear: 'Outfits', set: 'Settings'}, 'zh-TW': {act: '互動', lv: '等級', wear: '換裝', set: '設定'}, 'zh-CN': {act: '互动', lv: '等级', wear: '换装', set: '设置'}};
  const choices = {
    feed: ['fish', ...J.ofKind('food').map(r => r.id)],
    play: ['yarn','chase','jump','run','butterfly','roll', ...J.ofKind('play').map(r => r.id)],
    trick: ['spin','guitar', ...J.ofKind('perform').map(r => r.id)]
  };
  const STRINGS = ['piano','violin','guitar','encore','canon'];
  const girlOnly = () => tr('Switch to catgirl for instruments.', '切換成貓娘就能演奏樂器。','切换成猫娘就能演奏乐器。');
  const movementHint = () => tr('Enable motion and turn off Stay in settings.','請開啟角色動作，並關閉「待在原地」。','请开启动作，并关闭「待在原地」。');
  function choiceName(id) {
    const r = J.byId[id];
    if (r) return rewardName(r);
    const names = {fish: ['Dried fish','小魚乾','小鱼干'], yarn: ['Yarn ball','毛線球','毛线球'], chase: ['Kick a ball','踢球','踢球'],
      guitar: ['Guitar','彈吉他','弹吉他'], spin: ['Spin','轉圈','转圈'], jump: ['Double hop','連跳','连跳'], run: ['Sprint','短跑','短跑'], butterfly: ['Chase a butterfly','追蝴蝶','追蝴蝶'], roll: ['Roll over','翻肚肚','翻肚肚']};
    return tr(...names[id]);
  }
  function available(id) {
    if (STRINGS.includes(id) && form === 'cat') return girlOnly();
    if (id === 'roll' && form !== 'cat') return cl('toCatBtn');
    if (acts?.plays.includes(id) && !motion()) return tr('Turn on character motion in settings first.', '請先在設定開啟角色動作。', '请先在设置开启角色动作。');
    if (['chase','butterfly','jump','run'].includes(id) && (stay || !motion())) return movementHint();
    return '';
  }
  function favorite(group) {
    const id = app.store.get('yuki-fav-' + group, '');
    return choices[group]?.includes(id) && unlocked(id) && !available(id) ? id : '';
  }
  function careTips() {
    const a = t().petActions;
    if (needAlert()) return needAlert();
    if (asleep) return tr('Resting · energy +9/min','睡眠中，每分鐘恢復 9 點體力','睡眠中，每分钟恢复 9 点体力');
    if (busy === 'lie') return tr('Resting · energy +4/min','趴著休息，每分鐘恢復 4 點體力','趴着休息，每分钟恢复 4 点体力');
    if (suggestedAct()) return tr('Try ','現在可以','现在可以') + a[suggestedAct()];
    return '';
  }
  function menuState() {
    return [!!(asleep || pendingSleep), level(), moodKey(), S.food > 92, S.energy < 15, busy,!!asleep, form, motion(), stay].join('/');
  }
  function refreshMenu(focus) {
    if (menu.hidden) return;
    const body = $('.menu-body',menu), scroll = body?.scrollTop || 0;
    const i = [...menu.querySelectorAll('button')].indexOf(document.activeElement);
    renderMenu(); placeMenu();
    $('.menu-body',menu).scrollTop = scroll;
    const current = focus ? menu.querySelector(focus) : menu.querySelectorAll('button')[i];
    current?.focus({preventScroll:true});
  }
  function settings() {
    const sw = (id, on, ic, text, locked = false) =>
      `<button type="button" class="menu-wardrobe menu-stay" data-setting="${id}" aria-pressed="${on}" ${locked ? 'disabled' : ''}>${svg(ic)}<span>${esc(text)}</span><b class="stay-switch" aria-hidden="true"><i></i></b></button>`;
    return `<div class="menu-settings">
      ${sw('visible', !tucked, 'heart', tr('Show Yuki','顯示 Yuki','显示 Yuki'))}
      ${sw('motion', motion(), 'yarn', tr('Character motion','角色動作','角色动作'), reduce.matches)}
      ${reduce.matches ? `<small>${tr('Reduced motion is on in your system.','系統已開啟減少動態效果。','系统已开启减少动态效果。')}</small>` : ''}
      ${sw('stay', stay, 'pin', t().petActions.stay)}
      ${sw('reminders', pref('reminders'), 'chat', tr('Care reminders','照顧提醒','照顾提醒'))}
      ${sw('sound', soundOn(), 'note', rc().sound)}
      <label class="y-nap-choice">${tr('Sleeping pose','睡姿','睡姿')}
        <select data-nap>${[['auto',tr('Alternate','輪流切換','轮流切换')],['side',tr('Side sleeper','側躺','侧躺')],['hug',tr('Hug a plushie','抱玩偶','抱玩偶')]].map(([id,name]) => `<option value="${id}" ${id===app.store.get('yuki-nap','auto') ? 'selected' : ''}>${name}</option>`).join('')}</select>
      </label>
      <label class="y-color">${tr('Color saturation','色彩飽和度','色彩饱和度')} <output>${saturation}%</output>
      <input type="range" min="0" max="150" step="5" value="${saturation}" data-saturation></label>
      ${localPreview ? `<label class="y-color y-preview">${tr('Preview a level (local only, your save stays as it is)','預覽等級（只在本機出現，不會動到存檔）','预览等级（只在本机出现，不会动到存档）')} <output data-level-out>${previewLv || tr('off','關','关')}</output>
      <input type="range" min="0" max="${J.MAX}" step="1" value="${previewLv}" data-preview-level></label>` : ''}
      <button class="y-reset" type="button" data-reset>${tr('Reset display and controls','還原顯示與操作設定','还原显示与操作设置')}</button>
    </div>`;
  }
  let saturation = clamp(Number(app.store.get('yuki-saturation','100')) || 0, 0, 150);
  // Everything she has on follows the level, so a preview level dresses and undresses her too.
  function relook() { loadOutfit(outfitChoice); paintAccessory(); paintCatWear(); paintBack(); paintScene(); paintCoat(); paintState(); }
  const colorize = () => pet.style.setProperty('--y-color', saturation / 100);
  colorize();
  function dailyPanel() {
    const a = t().petActions;
    return `<section class="y-daily"><b>${tr('Daily care','每日陪伴','每日陪伴')}</b> · ${tr('First of each +8 XP','每項首次 +8 XP','每项首次 +8 XP')}
      <div>${['pat','feed','play','trick'].map(key => `<span class="${daily().includes(key)?'earned':''}">${daily().includes(key) ? '✓' : '○'} ${a[key]}</span>`).join('')}</div></section>`;
  }
  const panels = window.YukiPanels({
    tr, esc, locale: app.locale, level, xp: xpNow, unlocked, effectsOn, choices, choiceName, available, favorite, cl,
    catBase: Cat()?.base || '', hasCat: () => !!(Cat() && wardrobe()?.cat), form: () => form, wearView: () => Cat() && wardrobe()?.cat ? wearView || form : 'girl',
    copy: t, actName: group => t().petActions[group], care: dailyPanel, title: titleName, titleOf,
    outfits: () => wardrobe()?.outfits() || [], accessories: () => wardrobe()?.accessories || {}, catWardrobe: () => wardrobe().cat,
    autoIcon: () => { const f = festival(); return f ? window.NIANSIA_FESTIVAL.motif(f.primary.motifs[0]) : '✦'; },
    xpBar: () => xpBar(),
    worn: () => { const o = (wardrobe()?.outfits() || []).find(o => o.id === (artSheet.id || outfit)); return {outfit: unlocked(outfitChoice) ? outfitChoice : 'auto', outfitName: form === 'cat' ? '' : o?.name?.[app.locale()], acc: unlocked(accChoice) ? accChoice : 'auto', back: backId(), scene: sceneId(), coat: coatId(), plate: plateNow(), catHead, catNeck, starsea: starseaOn()}; },
    quests: () => { const q = questState(); return q.ids.map(id => ({...J.quests[id], count: q.n[id] || 0, done: q.done.includes(id)})); },
    streak: () => { questState(); return S.streak; },
    // For the instant camera: the same sheet, frame anchors and headwear fit that are on screen.
    look: () => ({sheet: artSheet.url, ratio: cellRatio, frames: 13, back: backId(), catSheet: Cat()?.sheet?.() || '', catFrames: Cat()?.layout()?.frames || [],
      acc: accessory && {svg: accessory.svg, ax: accessory.ax ?? .5, ay: accessory.ay ?? .9, at: (w, h, f) => {
        const v = window.YukiHeadwear.fit(accessoryId(), outfit, accessory, f, anchors[f], artSheet.width), [ax, ay, aw, acy] = anchors[f];
        return {x: ax * w + v['--adx'] * aw * w, y: (acy ?? ay) * h + v['--ady'] * aw * w, w: aw * w * v['--aws'], rot: parseFloat(v['--arot'])};
      }}}),
    catBack: name => Cat().backAt(name),
    catWear: name => {
      const W = wardrobe().cat, ids = catWearIds(), fit = Cat().wear(name), list = [];
      for (const [slot, table] of [['neck', W.neck], ['head', W.head]]) {
        const item = table[ids[slot]], p = fit[slot]; if (!item || !p) continue;
        list.push({svg: item.svg, ax: item.ax, ay: item.ay, at: (w, h) => {
          const a = p.rot * Math.PI / 180, dx = item.dx || 0, dy = item.dy || 0;
          return {x: (p.x + (dx * Math.cos(a) - dy * Math.sin(a)) * p.w) * w, y: (p.y + (dx * Math.sin(a) + dy * Math.cos(a)) * p.w * fit.ratio) * h, w: p.w * item.w * w, rot: p.rot + (item.rot || 0)};
        }});
      }
      return list;
    },
    onPhoto: () => { S.photos = (S.photos || 0) + 1; track('photo'); say(tr('Got it! I’m keeping a copy too.', '拍好了！我自己也要留一張。', '拍好了！我自己也要留一张。')); },
    closeBooth: () => closeLayer()
  });
  /* One layer at a time over the page: a milestone card or the photo booth. */
  let layer = null, layerBack = null;
  function openLayer(el) {
    closeLayer(); closeMenu(); layerBack = document.activeElement; layer = el;
    document.body.append(el); (el.querySelector('.is-main') || el.querySelector('button'))?.focus({preventScroll: true});
  }
  function closeLayer() { if (!layer) return; layer.remove(); layer = null; layerBack?.focus?.({preventScroll: true}); }
  function openCard(lv) {
    if (tucked || layer || acts?.hunting() || !chat.hidden) return;
    const el = panels.card(lv), dress = J.at(lv).find(r => r.kind === 'outfit'), scene = J.at(lv).find(r => r.kind === 'scene');
    el.addEventListener('click', event => {
      const what = event.target.closest('[data-card]')?.dataset.card || (event.target === el ? 'close' : '');
      if (!what) return;
      closeLayer();
      if (what === 'wear' && dress) {
        if (scene) setScene(scene.id);
        if (form === 'cat') { outfitChoice = dress.id; app.store.set('yuki-outfit', dress.id); loadOutfit(dress.id); setForm('girl', t().outfitChanged); }
        else setOutfit(dress.id);
      }
      if (what === 'read') { panels.view.tab = 'diary'; panels.view.page = Math.ceil(lv / 5); openPanel('lv'); }
    });
    openLayer(el);
    if (lv === J.MAX && motion()) acts?.finale();
  }
  function setBack(id) { backChoice = id; app.store.set('yuki-back', id); paintBack(); track('dress'); if (!busy && !asleep) { setPose('happy', 2, 1000); puff('star', 3); } }
  function setScene(id) { sceneChoice = id; app.store.set('yuki-scene', id); paintScene(); }
  function setCoat(id) { coatChoice = id; app.store.set('yuki-coat', id); track('dress'); return paintCoat(); }
  /* The Starsea theme is the night-sakura page in other colours, so every dark-mode rule already fits it. Picking any
     other style (or night sakura again) takes it off. */
  const starseaOn = () => document.documentElement.dataset.yukiSkin === 'starsea';
  let starseaAt = -9999;
  function setStarsea(on) {
    const root = document.documentElement;
    app.store.set('yuki-starsea', on ? '1' : '0');
    // The page changes theme inside a view transition, so its event for this very switch arrives a little later.
    starseaAt = on ? performance.now() : -9999;
    if (on) { app.setTheme('yozakura'); root.dataset.yukiSkin = 'starsea'; } else { delete root.dataset.yukiSkin; }
  }
  if (app.store.get('yuki-starsea', '0') === '1' && unlocked('starsea') && app.theme() === 'yozakura') document.documentElement.dataset.yukiSkin = 'starsea';
  // A handwritten signature with a tiny paw for the dot of the i. Keep the
  // localized title for assistive technology and the plain reading mode.
  const signature = label => `<span class="y-signature"><span>${esc(label)}</span>
    <svg aria-hidden="true" focusable="false" viewBox="0 0 116 54" width="58" height="27">
      <g fill="none" stroke="currentColor" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
        <path d="M7 8C5 27 22 33 32 10L34 5C30 23 28 44 17 48C5 52-1 34 16 35"/>
        <path d="M45 21C41 32 39 42 46 42Q53 42 61 19Q55 44 64 39"/>
        <path d="M73 40L80 7M93 17Q87 25 76 29Q87 45 93 38M104 24Q98 46 110 36"/>
      </g>
      <g class="y-sign-paw" fill="currentColor">
        <path d="M99 13Q105 3 110 14Q111 19 106 17Q96 19 99 13"/>
        <ellipse cx="98" cy="7.5" rx="2.3" ry="2.8"/>
        <ellipse cx="105" cy="4" rx="2.5" ry="3"/>
        <ellipse cx="112" cy="8" rx="2.3" ry="2.8"/>
      </g>
    </svg></span>`;
  function xpBar() {
    const lv = level(), r = rc(), next = REWARDS.find(x => x.lv > lv), {span, into} = xpParts(shownOf('xp'));
    return `<button type="button" class="menu-xp" data-tab="lv"><span class="xp-bar"><b style="width:${(into / span * 100).toFixed(1)}%"></b></span><span class="xp-text">${esc(r.xp(Math.round(into), span))}</span><span class="xp-next">${next ? `${esc(r.next)} ${next.icon} ${esc(rewardName(next))} · Lv ${next.lv}` : `${esc(r.all)}${J.stars(xpNow()) ? ` ★ ${J.stars(xpNow())}` : ''}`}</span></button>`;
  }
  function renderMenu() {
    const a = t().petActions, tabs = TABS[app.locale()] || TABS.en;
    const sleeping = asleep || pendingSleep;
    const acts = [['pat','heart'], ['feed','fish'], ['play','yarn'], ['trick','star'], ['lie','bed'],
      sleeping ? ['wake','sun'] : ['sleep','moon'], ['chat','chat'], ['hide','hide']];
    const lv = level(), tier = lv >= J.MAX ? 'stellar' : lv >= 40 ? 'neon' : lv >= 10 ? 'gold' : lv >= 7 ? 3 : lv >= 4 ? 2 : 1;
    const xp = xpBar();
    const actBtn = ([key, ic]) => {
      if (key==='lie' && busy==='lie') return `<button type="button" data-pet-act="rise">${svg('sun')}<span>${tr('Get up','起身','起身')}</span></button>`;
      const no = blocked(key), hint = key === suggestedAct(), fav = favorite(key);
      return `<button type="button" data-pet-act="${key}"${no ? ` class="is-blocked" title="${esc(no)}"` : hint ? ' class="is-suggested"' : ''}>${svg(ic)}<span>${a[key]}${choices[key] ? ' ›' : ''}</span>${fav ? '<em>★</em>' : key === 'chat' && unread ? `<em>${unread}</em>` : ''}</button>`;
    };
    const tip = careTips();
    const quick = Object.keys(choices).flatMap(key => {
      const id = favorite(key);
      return id ? [`<button type="button" data-quick="${key}:${id}">★ ${esc(choiceName(id))}</button>`] : [];
    });
    if (busy && !sleeping) quick.unshift(`<button type="button" data-stop>■ ${tr('Stop','停止動作','停止动作')}</button>`);
    let body;
    if (menuTab === 'act') {
      body = picker ? panels.picker(picker) : `
        <div class="menu-stats">${statBar('food','is-food')}${statBar('mood','is-mood')}${statBar('energy','is-energy')}${xp}</div>
        ${tip ? `<p class="menu-alert" role="status">${esc(tip)}</p>` : ''}
        ${quick.length ? `<div class="y-quick">${quick.join('')}</div>` : ''}
        <div class="menu-actions">${acts.map(actBtn).join('')}</div>`;
    } else if (menuTab === 'lv') {
      body = panels.levels();
    } else body = menuTab === 'wear' ? panels.wardrobe() : settings();
    menu.dataset.state = menuState();
    menu.innerHTML = `<div class="menu-head"><span class="menu-avatar" data-face="${asleep ? 2 : S.mood > 70 ? 1 : 0}"></span><div><strong>${signature('Yuki')}${titleOf() ? `<i class="menu-title">${esc(titleName())}</i>` : ''}</strong><small>${t().moodWords[moodKey()]}</small></div><button type="button" class="menu-level tier-${tier}" data-tab="lv" title="${esc(rc().title)}">♡ Lv ${lv}</button>
      <button type="button" data-close-menu aria-label="${tr('Close','關閉','关闭')}">${svg('close')}</button></div>
      ${Cat() ? `<button type="button" class="menu-form" data-form-toggle>${form === 'cat' ? '✨' : '🐾'}<span>${esc(cl(form === 'cat' ? 'toGirlBtn' : 'toCatBtn'))}</span></button>` : ''}
      <div class="menu-tabs" role="tablist">${Object.entries(tabs).map(([k, label]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === menuTab}" aria-controls="yuki-page">${esc(label)}${k === 'act' && unread ? '<i></i>' : ''}</button>`).join('')}</div>
      <p class="menu-say" role="status" ${menuLine ? '' : 'hidden'}>${esc(menuLine)}</p>
      <div class="menu-body" role="tabpanel" id="yuki-page" aria-label="${tabs[menuTab]}" data-body="${menuTab}">${body}</div>`;
    paintMenu();
  }
  function placeMenu() {
    const mw = menu.offsetWidth, mh = menu.offsetHeight;
    const side = W * .7 + 16;
    let left = x - side - mw;
    if (left < 8) left = x + side;
    if (left + mw > innerWidth - 8) left = (innerWidth - mw) / 2;
    const room = floor.y - H - mh - 15;
    const above = Math.abs(left + mw / 2 - x) < mw / 2 + W / 2 && room > 8;
    const top = clamp(above ? room : floor.y - mh, 8, innerHeight - mh - 8);
    menu.style.transform = `translate3d(${Math.round(left)}px,${Math.round(top)}px,0)`;
  }
  function openPanel(tab = 'act') {
    if (tucked) tuck(false);
    closeChat(); interact();
    if (walkTo !== null || bf || ballState || wandState || leaping || !grounded) interrupt();
    menuTab = tab; wearView = ''; picker = ''; menuLine = '';
    questState(); if (tab !== 'lv') panels.view.page = 0;
    renderMenu(); menu.hidden = false; bubble.hidden = true; hit.setAttribute('aria-expanded', 'true');
    retriggerMenu();
  }
  function retriggerMenu() {
    placeMenu();
    menu.querySelector(`.menu-tabs [data-tab="${menuTab}"]`)?.focus({preventScroll: true});
  }
  function toggleMenu(force) {
    if (force ?? menu.hidden) openPanel(); else closeMenu();
  }
  function closeMenu(refocus) {
    if (menu.hidden) return;
    menu.hidden = true; picker = ''; cancelAnimationFrame(glide); hit.setAttribute('aria-expanded', 'false');
    if (refocus) (tucked ? document.querySelector('.desk-pet') : hit)?.focus({preventScroll: true});
  }
  menu.addEventListener('change', event => {
    if (!event.target.matches('[data-nap]')) return;
    app.store.set('yuki-nap', event.target.value); chooseNap(false);
  });
  menu.addEventListener('input', event => {
    if (event.target.matches('[data-preview-level]')) {
      previewLv = event.target.valueAsNumber; app.store.set('yuki-preview-level', String(previewLv));
      menu.querySelector('[data-level-out]').textContent = previewLv || tr('off', '關', '关');
      menu.querySelector('.menu-level').textContent = `♡ Lv ${level()}`;
      relook(); return;
    }
    if (!event.target.matches('[data-saturation]')) return;
    saturation = event.target.valueAsNumber; colorize();
    menu.querySelector('output').textContent = saturation + '%';
    app.store.set('yuki-saturation', String(saturation));
  });
  menu.addEventListener('click', event => {
    interact();
    const button = event.target.closest('button'); if (!button) return;
    const {setting, tab, use, favorite: fav} = button.dataset;
    if (button.hasAttribute('data-stop')) { if (busy==='lie') standUp(); else interrupt(); closeMenu(true); return; }
    if (button.hasAttribute('data-close-menu')) { closeMenu(true); return; }
    if (tab) {
      if (tab === 'lv' && menuTab === 'lv' && button.classList.contains('menu-xp')) return;
      menuTab = tab; picker = ''; menuLine = ''; panels.view.page = 0; panels.view.chapter = 0; panels.view.group = ''; renderMenu(); retriggerMenu(); return;
    }
    if (journeyClick(button)) return;
    if (button.hasAttribute('data-form-toggle')) { setForm(form === 'cat' ? 'girl' : 'cat'); return; }
    if (button.hasAttribute('data-reset')) {
      setStay(false); setPref('sound', false); setPref('reminders', true);
      app.store.set('yuki-nap', 'auto'); chooseNap(false);
      saturation = 100; colorize(); app.store.set('yuki-saturation', '100');
      for (const r of REWARDS.filter(r => r.kind === 'effect')) setPref(r.id, true);
      for (const key of Object.keys(choices)) app.store.set('yuki-fav-' + key, '');
      interrupt(); app.setMotion(true, 'yuki'); refreshMenu('[data-reset]'); return;
    }
    if (setting) {
      if (setting === 'visible') { tuck(true); return; }
      if (setting === 'stay') setStay(!stay);
      if (setting === 'motion' && !reduce.matches) app.setMotion(!motion(), 'yuki');
      if (setting === 'reminders') setPref('reminders', !pref('reminders'));
      if (setting === 'sound') { setPref('sound', !soundOn()); if (!soundOn()) song?.mute?.(); }
      refreshMenu(`[data-setting="${setting}"]`); return;
    }
    if (fav) {
      const [group,id] = fav.split(':');
      if (!unlocked(id)) return;
      app.store.set('yuki-fav-' + group, favorite(group) === id ? '' : id);
      refreshMenu(`[data-favorite="${fav}"]`); return;
    }
    if (use || button.dataset.quick) {
      const selected = use || button.dataset.quick;
      const [group, id] = selected.split(':');
      if (!unlocked(id)) return;
      if (group === 'effect') {
        setPref(id, !effectsOn(id)); paintState();
        if (effectsOn(id)) { if (id === 'sakura') petals(); else puff('star',3); }
        refreshMenu(`[data-use="${use}"]`); return;
      }
      if (available(id)) {
        if (STRINGS.includes(id) && form === 'cat') { say(girlOnly()); return; }
        menuTab = 'set'; picker = ''; menuLine = movementHint(); renderMenu(); retriggerMenu(); return;
      }
      if (blocked(group)) { say(blocked(group)); return; }
      closeMenu(true); say(act(selected)); return;
    }
    const wv = event.target.closest('[data-wear-view]');
    if (wv) { wearView = wv.dataset.wearView; panels.view.wear = wearView === 'cat' ? 'coat' : 'outfit'; renderMenu(); placeMenu(); menu.querySelector(`[data-wear-view="${wearView}"]`)?.focus({preventScroll: true}); return; }
    const cw = event.target.closest('[data-cat-look],[data-cat-head],[data-cat-neck]');
    if (cw) { pickCatWear(cw); return; }
    const o = event.target.closest('[data-outfit]');
    if (o && form === 'cat') { outfitChoice = o.dataset.outfit; app.store.set('yuki-outfit', outfitChoice); loadOutfit(outfitChoice); setForm('girl', t().outfitChanged); return; }
    if (o) { setOutfit(o.dataset.outfit); refreshMenu(); say(t().outfitChanged); return; }
    const a = event.target.closest('[data-acc]');
    if (a && form === 'cat') { accChoice = a.dataset.acc; app.store.set('yuki-acc', accChoice); paintAccessory(); setForm('girl'); return; }
    if (a) { setAccessory(a.dataset.acc); refreshMenu(); menu.querySelector(`[data-acc="${a.dataset.acc}"]`)?.focus({preventScroll: true}); return; }
    const b = event.target.closest('[data-pet-act]'); if (!b) return;
    const key = b.dataset.petAct;
    if (key === 'chat') { closeMenu(); openChat(); return; }
    if (choices[key]) {
      picker = key; menuLine = ''; renderMenu(); placeMenu();
      menu.querySelector('.y-picker button')?.focus({preventScroll:true}); return;
    }
    if (['pat','lie','rise','sleep','wake'].includes(key)) {
      closeMenu(true); say(key==='rise' ? standUp() : act(key),{ms:2300}); return;
    }
    const text = act(key);
    if (key !== 'hide') { refreshMenu(); if (text) say(text); }
  });
  // Everything the journey and the wardrobe add. Returns true when the click was one of theirs.
  function journeyClick(button) {
    const d = button.dataset, view = panels.view;
    const show = (focus, top) => { renderMenu(); placeMenu(); if (top) $('.menu-body', menu).scrollTop = 0; menu.querySelector(focus)?.focus({preventScroll: true}); };
    if (d.locked) {
      const lv = Number(d.locked), need = J.xpFor(lv) - xpNow();
      menuLine = tr(`That opens at Lv ${lv}, ${need} XP from here.`, `Lv ${lv} 才會打開喔，還差 ${need} 經驗。`, `Lv ${lv} 才会打开哦，还差 ${need} 经验。`);
      const p = menu.querySelector('.menu-say'); p.textContent = menuLine; p.hidden = false; placeMenu(); return true;
    }
    if (d.lvTab) { view.tab = d.lvTab; view.page = 0; menuLine = ''; show(`[data-lv-tab="${d.lvTab}"]`, true); return true; }
    if (d.chapter) { view.chapter = clamp(Number(d.chapter), 1, J.chapters.length); show(`.ch-rail [data-chapter="${view.chapter}"]`, true); return true; }
    if (d.page) { view.tab = 'diary'; view.page = Number(d.page); show(view.page ? '[data-page]' : '.diary-list button', true); return true; }
    if (d.title) { titlePick = Number(d.title); app.store.set('yuki-title', String(titlePick)); refreshMenu(`[data-title="${d.title}"]`); return true; }
    if (d.wear) { view.wear = d.wear; menuLine = ''; show(`[data-wear="${d.wear}"]`, true); return true; }
    if (d.group) { view.group = d.group; show(`[data-group="${d.group}"]`); return true; }
    if ('booth' in d) { if (unlocked('photo')) openLayer(panels.booth()); return true; }
    if (d.back) { if (d.back === 'none' || unlocked(d.back)) { setBack(d.back === backId() ? 'none' : d.back); refreshMenu(`[data-back="${d.back}"]`); } return true; }
    if (d.scene) { if (d.scene === 'none' || unlocked(d.scene)) { setScene(d.scene === sceneId() ? 'none' : d.scene); refreshMenu(`[data-scene="${d.scene}"]`); } return true; }
    if (d.coat) {
      if (d.coat !== 'white' && !unlocked(d.coat)) return true;
      setCoat(d.coat).then(() => { if (form !== 'cat') setForm('cat', cl('wearLine')); else { if (!busy && !asleep) { setPose('happy', 2, 1000); puff('star', 4); } refreshMenu(`[data-coat="${d.coat}"]`); say(cl('wearLine')); } });
      return true;
    }
    if (d.plate) {
      if (d.plate !== 'none' && !unlocked(d.plate === 'gold' ? 'gold' : 'plate-' + d.plate)) return true;
      if (d.plate === 'none') setPref('gold', false); else { setPref('gold', true); plate = d.plate; app.store.set('yuki-plate', plate); }
      paintState(); refreshMenu(`[data-plate="${d.plate}"]`); return true;
    }
    if ('starsea' in d) { if (unlocked('starsea')) { setStarsea(!starseaOn()); refreshMenu('[data-starsea]'); } return true; }
    return false;
  }
  menu.addEventListener('keydown', event => {
    if (event.target.matches('input,select')) return;
    const items = [...menu.querySelectorAll('button')], i = items.indexOf(document.activeElement);
    const step = {ArrowRight: 1, ArrowLeft: -1, ArrowDown: 4, ArrowUp: -4}[event.key];
    if (step) { event.preventDefault(); items[(i + step + items.length) % items.length]?.focus(); }
  });
  function setOutfit(id) {
    if (dragging || morphing || !unlocked(id)) return lockedLine(id);
    interrupt();
    outfitChoice = id; loadOutfit(id); app.store.set('yuki-outfit', id); track('dress');
    if (asleep || !motion()) return;
    setPose('trick', 2, 1100); pet.classList.remove('is-spinning'); void pet.offsetWidth; pet.classList.add('is-spinning'); puff('star', 3, .6);
  }
  // A themed look sets both pieces; auto / none set both to that. Picked from the catgirl, she turns into the cat to wear it.
  function pickCatWear(button) {
    const {catLook, catHead: h, catNeck: n} = button.dataset, look = wardrobe().cat.looks[catLook], L = app.locale();
    const attr = catLook ? `[data-cat-look="${catLook}"]` : h ? `[data-cat-head="${h}"]` : `[data-cat-neck="${n}"]`;
    const ids = setCatWear(catLook ? look ? look.head || 'none' : catLook : h, catLook ? look ? look.neck || 'none' : catLook : n);
    const text = look ? look.line[L] || look.line.en : ids.head || ids.neck ? cl('wearLine') : '';
    if (form !== 'cat') { wearView = ''; setForm('cat', text); return; }
    renderMenu(); placeMenu(); menu.querySelector(attr)?.focus({preventScroll: true});
    if (!busy && !asleep && (ids.head || ids.neck)) { setPose('happy', 2, 900); puff('heart', 2); }
    if (text) say(text);
  }
  function setCatWear(head, neck) {
    if (head && !unlocked(head)) return catWearIds();
    track('dress');
    if (head) { catHead = head; app.store.set('yuki-cat-head', head); }
    if (neck) { catNeck = neck; app.store.set('yuki-cat-neck', neck); }
    paintCatWear();
    return catWearIds();
  }
  function setAccessory(id) {
    if (!unlocked(id)) return lockedLine(id);
    accChoice = id; app.store.set('yuki-acc', id); paintAccessory(); track('dress');
    if (accessoryId() && !asleep && !busy) { setPose('happy', 2, 900); puff('heart', 2); }
  }
  function act(full) {
    interact();
    let [name, arg] = String(full).split(':');
    if (name === 'pet') name = 'pat';
    if (dragging || morphing) return tr('One moment…', '稍等一下喔。','稍等一下哦。');
    if (Object.hasOwn(choices,name)) {
      if (!arg) arg = favorite(name);
      if (arg && !choices[name].includes(arg)) return choices[name].join(' / ');
      if (lockedLine(arg)) return lockedLine(arg);
      if (arg && available(arg)) return available(arg);
    }
    const no = ['wake', 'lie'].includes(name) && blocked(name);
    if (no) return refuse(no);
    switch (name) {
      case 'pat': return patReact(false);
      case 'feed': return feed(arg);
      case 'play': return startPlay(arg);
      case 'lie': return lieDown();
      case 'sleep': return sleep();
      case 'wake': if (busy==='lie') return standUp(); if (asleep || pendingSleep) wake(true); else if (!busy) setPose('happy', 2, 900); return line('pet_wake');
      case 'trick': return trick(arg);
      case 'hide': return tuck();
      case 'off': return tuck(true);
      case 'show': return tuck(false);
      case 'poke': return poke();
      default: return '';
    }
  }

  /* ---------- chat panel ---------- */
  /* ---------- answer modes ----------
     Three tiers, switched at the top of the chat and remembered: "fast" is the original small model (yuki-brain.js);
     "trained" (the default) first asks the site-trained model in yuki-pro.js, which answers knowledge questions from the
     site data, and hands everything else to the small model; "1.5B" is the WebGPU language model in yuki-llm.js. Leaving
     1.5B unloads it from the graphics card (the weights stay cached, so coming back skips the download). */
  const MODES = ['fast', 'pro', 'llm'];
  const MC = {
    en: {label: 'Answer mode', fast: 'Fast', pro: 'Trained', llm: '1.5B',
      tip: {fast: 'Original small model: common questions, fastest', pro: 'Trained for this site: projects, comparisons, the blog and site features, answered from the site data', llm: 'Yuki 1.5B language model: about 880 MB to download once, runs on your graphics card, slower'},
      foot: {fast: 'Fast mode: a small neural network running on this device. Nothing you type leaves this page.', pro: 'Trained mode: a small model trained for this site, answering from the site data. Nothing you type leaves this page.', llm: 'Yuki 1.5B: a language model on your graphics card; replies are slower. Nothing you type leaves this page.'},
      to: {fast: 'Fast mode: the original small model.', pro: 'Trained mode! Ask me about projects, comparisons, the blog or the site.', llm: '1.5B mode: I write my own sentences, a little slower.'},
      freed: 'I let go of the 1.5B model, so the page runs lighter. Its download stays saved for next time.', size: 'about 880 MB', styles: 'Open styles',
      warn: {phone: ['You’re on a phone or tablet', 'The 1.5B model downloads about 880 MB, runs very slowly on a phone and heats it up, and if memory runs out the browser may simply close the tab. Trained mode answers the same questions about the projects and the site.'],
        igpu: ['Your browser is using built-in graphics', 'On built-in graphics each 1.5B reply can take a minute or two, and the whole page stutters meanwhile.'],
        soft: ['No graphics acceleration available', 'Your browser is emulating the graphics card in software, so the 1.5B model will barely run. Trained mode is the better choice here.']},
      winHint: 'If this computer has a dedicated graphics card, set your browser to “High performance” in Windows Settings → System → Display → Graphics, then restart the browser.',
      gpu: 'Detected graphics', keep: 'Use trained mode', anyway: 'I understand, load it anyway'},
    'zh-TW': {label: '回答模式', fast: '快速', pro: '特訓', llm: '1.5B',
      tip: {fast: '原始小模型：認得常見問題，最快', pro: '為這個網站特別訓練：作品、比較、部落格和網站功能，答案取自網站資料', llm: 'Yuki 1.5B 語言模型：第一次下載約 880 MB，跑在你的顯示卡上，比較慢'},
      foot: {fast: '快速模式：在本機運作的小型神經網路，你輸入的內容不會離開這個頁面。', pro: '特訓模式：為這個網站訓練的小模型，答案取自網站資料；內容不會離開這個頁面。', llm: 'Yuki 1.5B：在你的顯示卡上運作的語言模型，回覆較慢；內容不會離開這個頁面。'},
      to: {fast: '切換到快速模式：最原始的小模型。', pro: '特訓模式！作品、比較、部落格和網站功能都可以問我。', llm: '1.5B 模式：我會自己想句子，會慢一點喔。'},
      freed: '已經把 1.5B 從顯示卡放下來，網頁會比較順；下載過的檔案會留著，下次不用重下。', size: '約 880 MB', styles: '打開風格選單',
      warn: {phone: ['你正在用手機或平板', '1.5B 要下載約 880 MB，手機跑起來會非常慢、容易發燙，記憶體不夠時瀏覽器可能直接把分頁關掉。特訓模式一樣能回答作品和網站的問題。'],
        igpu: ['瀏覽器正在用內建顯示卡', '用內建顯示卡跑 1.5B，每則回覆可能要一兩分鐘，期間整個網頁會卡頓。'],
        soft: ['瀏覽器沒有可用的顯示卡加速', '目前是用軟體模擬顯示卡，1.5B 幾乎跑不動，建議用特訓模式。']},
      winHint: '如果電腦有獨立顯示卡，可以到 Windows「設定 → 系統 → 顯示器 → 圖形」把瀏覽器設成「高效能」，重開瀏覽器後再試。',
      gpu: '偵測到的顯示卡', keep: '改用特訓模式', anyway: '我了解，還是要載入'},
    'zh-CN': {label: '回答模式', fast: '快速', pro: '特训', llm: '1.5B',
      tip: {fast: '原始小模型：认得常见问题，最快', pro: '为这个网站特别训练：作品、比较、博客和网站功能，答案取自网站资料', llm: 'Yuki 1.5B 语言模型：第一次下载约 880 MB，跑在你的显卡上，比较慢'},
      foot: {fast: '快速模式：在本机运行的小型神经网络，你输入的内容不会离开这个页面。', pro: '特训模式：为这个网站训练的小模型，答案取自网站资料；内容不会离开这个页面。', llm: 'Yuki 1.5B：在你的显卡上运行的语言模型，回复较慢；内容不会离开这个页面。'},
      to: {fast: '切换到快速模式：最原始的小模型。', pro: '特训模式！作品、比较、博客和网站功能都可以问我。', llm: '1.5B 模式：我会自己想句子，会慢一点哦。'},
      freed: '已经把 1.5B 从显卡放下来，网页会比较顺；下载过的文件会留着，下次不用重下。', size: '约 880 MB', styles: '打开风格菜单',
      warn: {phone: ['你正在用手机或平板', '1.5B 要下载约 880 MB，手机跑起来会非常慢、容易发烫，内存不够时浏览器可能直接把标签页关掉。特训模式一样能回答作品和网站的问题。'],
        igpu: ['浏览器正在用集成显卡', '用集成显卡跑 1.5B，每条回复可能要一两分钟，期间整个网页会卡顿。'],
        soft: ['浏览器没有可用的显卡加速', '目前是用软件模拟显卡，1.5B 几乎跑不动，建议用特训模式。']},
      winHint: '如果电脑有独立显卡，可以到 Windows“设置 → 系统 → 屏幕 → 显示卡”把浏览器设成“高性能”，重启浏览器后再试。',
      gpu: '检测到的显卡', keep: '改用特训模式', anyway: '我了解，还是要加载'}};
  const mc = () => MC[app.locale()] || MC.en;
  let chatModel = MODES.includes(app.store.get('yuki-model', '')) ? app.store.get('yuki-model', '') : 'pro';
  const Pro = () => window.YukiPro;
  function renderChatShell() {
    const c = t(), m = mc();
    chat.innerHTML = `<header><span class="chat-avatar" aria-hidden="true"></span><div class="chat-title"><strong id="yuki-chat-title">${signature(c.chatTitle)}</strong><small class="chat-status"></small></div>
      <div class="chat-models" role="radiogroup" aria-label="${esc(m.label)}">${MODES.map(k => `<button type="button" role="radio" data-model="${k}" aria-checked="${k === chatModel}" title="${esc(m.tip[k])}">${k === 'llm' ? svg('brain') : ''}<span>${esc(m[k])}</span></button>`).join('')}</div>
      <button type="button" class="chat-close" aria-label="${c.close}">${svg('close')}</button></header>
      <div class="llm-card" hidden></div>
      <div class="chat-log" role="log" aria-live="polite" aria-relevant="additions"></div>
      <div class="chat-chips"></div>
      <form class="chat-form"><label class="sr-only" for="yuki-chat-input">${c.chatPlaceholder}</label><input id="yuki-chat-input" placeholder="${esc(c.chatPlaceholder)}" autocomplete="off" maxlength="400"><button type="submit" aria-label="${c.chatSend}">${svg('send')}</button></form>
      <p class="chat-foot">${svg('brain')} <span>${esc(m.foot[chatModel])}</span></p>`;
    // Queue the introduction before the hidden panel is rendered. Translate
    // just this UI greeting on locale changes, leaving chat history alone.
    if (!messages.length) messages.push({who:'yuki', welcome:true});
    messages.forEach(m_ => appendMessage(m_.welcome ? {...m_, text:c.hello} : m_, false));
    renderChips(); paintState(); paintLLM();
  }
  function paintModes() {
    const m = mc(), st = LLM()?.state();
    chat.querySelectorAll('[data-model]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.model === chatModel)));
    const llmBtn = chat.querySelector('[data-model="llm"] span');
    if (llmBtn) llmBtn.textContent = st === 'loading' ? `${Math.round(llmProgress * 100)}%` : m.llm;
    chat.querySelector('[data-model="llm"]')?.classList.toggle('is-loading', st === 'loading');
    const foot = chat.querySelector('.chat-foot span'); if (foot) foot.textContent = m.foot[chatModel];
    chat.classList.toggle('is-llm', chatModel === 'llm' && st === 'ready');
  }
  async function setModel(next) {
    if (!MODES.includes(next) || next === chatModel) return;
    const was = chatModel; chatModel = next; app.store.set('yuki-model', next);
    if (next === 'pro') Pro()?.load().catch(() => {});
    if (was === 'llm' && LLM() && LLM().state() !== 'idle') {   // free the graphics card; the weights stay in the browser cache
      LLM().unload().then(() => { paintLLM(); pushMessage({who: 'yuki', text: mc().freed}); }).catch(() => {});
    }
    if (next === 'llm' && LLM()?.wanted() && LLM().state() === 'idle') {   // downloaded before: reload from the cache straight away
      if (!llmSupport) llmSupport = await LLM().support();
      if (llmSupport.ok && !needsAck()) wakeLLM();
    }
    pushMessage({who: 'yuki', text: mc().to[next]});
    paintLLM();
  }

  /* ---------- full-size Yuki (WebGPU language model) ---------- */
  const LLM = () => window.YukiLLM;
  let llmHistory = [], llmProgress = 0, llmSupport = null, llmPaint = 0;
  const QUICK = new Set(['set_theme', 'set_language', 'motion', 'follow_toggle', 'trail_style', 'cursor_size', 'pet_pat', 'pet_feed', 'pet_play',
    'pet_sleep', 'pet_wake', 'pet_lie', 'pet_trick', 'hide', 'show', 'nav_home']);
  // The 1.5B card shows only in 1.5B mode until the model is ready: the download button, or the progress while it loads.
  async function paintLLM() {
    const card = chat.querySelector('.llm-card');
    paintModes();
    if (!card || !LLM()) return;
    const c = t(), st = LLM().state();
    card.hidden = chatModel !== 'llm' || st === 'ready' || !LLM().published();
    if (card.hidden) return;
    if (!llmSupport) llmSupport = await LLM().support();
    const note = !llmSupport.ok ? {webgpu: c.llmNoGpu, f16: c.llmNoF16, unpublished: c.llmUnpublished}[llmSupport.reason] : st === 'error' ? c.llmError : '';
    const bar = card.querySelector('.llm-progress i');
    if (st === 'loading' && bar) {   // progress only: update in place instead of rebuilding the card
      bar.style.width = `${Math.max(3, llmProgress * 100)}%`;
      card.querySelector('.llm-progress').setAttribute('aria-valuenow', String(Math.round(llmProgress * 100)));
      card.querySelector('.llm-status').textContent = `${c.llmLoading} ${Math.round(llmProgress * 100)}%`;
      return;
    }
    const m = mc(), size = app.locale() === 'en' ? ` (${m.size})` : `（${m.size}）`, risk = riskOf(llmSupport), dev = llmSupport.device || {};
    const warn = st !== 'loading' && needsAck() ? `<div class="llm-warn" role="alert"><b>⚠ ${esc(m.warn[risk][0])}</b><span>${esc(m.warn[risk][1])}${risk === 'igpu' && dev.windows ? ' ' + esc(m.winHint) : ''}</span>${dev.vendor ? `<small>${esc(m.gpu)}：${esc(dev.vendor)}${dev.architecture ? ' · ' + esc(dev.architecture) : ''}</small>` : ''}</div>
      <div class="llm-actions"><button type="button" class="llm-wake" data-llm-keep>${esc(m.keep)}</button><button type="button" class="llm-anyway" data-llm-anyway>${esc(m.anyway)}${size}</button></div>` : '';
    card.innerHTML = `<div class="llm-head"><strong>✨ ${c.llmTitle}</strong><button type="button" data-llm-dismiss aria-label="${c.llmDismiss}">${svg('close')}</button></div><p>${c.llmBody}</p>
      ${st === 'loading' ? `<div class="llm-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(llmProgress * 100)}"><i style="width:${Math.max(3, llmProgress * 100)}%"></i></div><small class="llm-status">${c.llmLoading} ${Math.round(llmProgress * 100)}%</small>`
        : warn || `${note ? `<small class="llm-note">${note}</small>` : ''}<button type="button" class="llm-wake" data-llm-wake ${llmSupport.ok ? '' : 'disabled'}>${st === 'error' ? c.llmRetry : c.llmWake + size}</button>`}`;
  }
  // A phone, built-in graphics or no GPU acceleration: the card warns first, until the visitor chooses to load it anyway
  // (remembered per kind of risk, so a later visit reloads from the cache without asking again).
  const riskOf = s => !s?.ok ? '' : s.device?.mobile ? 'phone' : s.device?.fallback ? 'soft' : s.device?.integrated ? 'igpu' : '';
  const needsAck = () => { const r = riskOf(llmSupport); return !!r && app.store.get('yuki-llm-ack', '') !== r; };
  function wakeLLM() {
    if (!LLM() || LLM().state() === 'loading') return;
    llmProgress = 0;
    // WebLLM reports progress very often: repaint at most four times a second.
    const tick = report => { llmProgress = report.progress ?? llmProgress; const n = performance.now(); if (n - llmPaint > 250) { llmPaint = n; paintLLM(); } };
    LLM().load(tick)
      .then(() => {
        if (chatModel !== 'llm') { LLM().unload().catch(() => {}); return; }   // switched away while it was loading
        paintLLM(); notify(app.locale() === 'en' ? 'Mm… I feel so much smarter now! Ask me anything about Niansia.' : app.locale() === 'zh-CN' ? '嗯……感觉脑袋清楚多了！关于 Niansia 的事都可以问我。' : '嗯……感覺腦袋清楚多了！關於 Niansia 的事都可以問我。');
      })
      .catch(() => paintLLM());
    paintLLM();
  }
  function llmNow() {
    const {view, projectId} = app.view();
    const state = S.out.exhausted ? 'exhausted' : S.out.starving ? 'starving' : S.out.sulky ? 'sulky' : '';
    return {page: view === 'projects' && projectId ? `projects/${projectId}` : view, lang: app.locale(), theme: app.theme(),
      food: Math.round(S.food), mood: Math.round(S.mood), energy: Math.round(S.energy), asleep: asleep ? ' · asleep' : '', condition: LLM_CONDITION[state] || ''};
  }
  // The model may still answer "Play time!" while she is starving: a refused @pet command replaces its reply with hers.
  const refusalIn = commands => commands.map(cmd => /^@pet (\w+)$/.exec(cmd)?.[1]).map(a => a && blocked(a)).find(Boolean) || '';
  async function quickIntent(text) {
    try { await brain.load(); const c = brain.classify(brain.extract(text).text); return QUICK.has(c.intent) && c.confidence >= .92; } catch { return false; }
  }
  function runCommands(commands) {
    const links = [], fx = window.NIANSIA_FX;
    commands.forEach(cmd => {
      const [type, value] = cmd.slice(1).split(' ');
      if (type === 'open') app.navigate(value, '', {quiet: true});
      if (type === 'project') { const item = byId(value); if (item) { openProject(item); links.push(...projectLinks(item)); } }
      if (type === 'theme') app.setTheme(value);
      if (type === 'lang' && value !== app.locale()) setTimeout(() => app.setLanguage(value), 700);
      if (type === 'pet') { if (value === 'hide') tuck(true); else if (value === 'show') tuck(false); else act(value); }
      if (type === 'trail') fx?.setTrail(value);
      if (type === 'cursor') fx?.setSize(value);
      if (type === 'follow') fx?.setFollow(value === 'on');
      if (type === 'motion') app.setMotion(value === 'on');
    });
    return links;
  }
  function remember(user, assistant) { llmHistory.push({role: 'user', content: user}, {role: 'assistant', content: assistant}); llmHistory = llmHistory.slice(-12); }
  async function sendLLM(text) {
    let el = null;
    const live = () => { typing(false); el = appendMessage({who: 'yuki', text: ''}); return el; };
    try {
      const r = await LLM().reply({text, history: llmHistory, now: llmNow()}, (body, commands = []) => {
        (el || live()).querySelector('p').textContent = refusalIn(commands) || body;
        const log = chat.querySelector('.chat-log'); if (log) log.scrollTop = log.scrollHeight;
      });
      if (!el) live();
      const no = refusalIn(r.commands);
      if (no) refuse('');
      const links = runCommands(r.commands.filter(cmd => !refusalIn([cmd])));
      const m = {who: 'yuki', text: no || r.text || '…', links, meta: `${LLM().label} · ${r.seconds.toFixed(1)}s`};
      el.remove(); messages.push(m); if (messages.length > 60) messages.shift(); appendMessage(m, false);
      remember(text, no || r.raw);
      if (chat.hidden) say(firstSentence(m.text));
      return m;
    } catch {
      el?.remove();
      return null;
    }
  }
  function renderChips() {
    const box = chat.querySelector('.chat-chips'); if (!box) return;
    const {view, projectId} = app.view();
    const item = app.projects().find(p => p.id === projectId);
    const chips = [...t().askChips];
    if (view === 'projects' && item) chips.unshift(app.locale() === 'en' ? `What is ${item.name}?` : app.locale() === 'zh-CN' ? `${item.name} 是什么？` : `${item.name} 是什麼？`);
    box.innerHTML = chips.slice(0, 4).map(q => `<button type="button" data-chip="${esc(q)}">${esc(q)}</button>`).join('');
  }
  function appendMessage(m, animate = true) {
    const log = chat.querySelector('.chat-log'); if (!log) return;
    const el = document.createElement('div');
    el.className = `chat-msg ${m.who === 'you' ? 'from-you' : 'from-yuki'} ${animate ? 'is-new' : ''}`;
    el.innerHTML = `${m.who === 'you' ? '' : '<span class="msg-avatar" aria-hidden="true"></span>'}<div class="msg-body"><p></p>${m.links?.length ? `<div class="msg-links">${m.links.map((l, i) => `<button type="button" data-link="${i}">${esc(l.label)} ↗</button>`).join('')}</div>` : ''}${m.meta ? `<small class="msg-meta">${esc(m.meta)}</small>` : ''}</div>`;
    // Reserve handwriting for short personal notes, never a technical answer
    // or text streaming from a model.
    if (m.who === 'yuki' && !m.meta && !m.links?.length && m.text &&
        m.text.length <= (app.locale() === 'en' ? 135 : 68)) el.classList.add('y-note');
    el.querySelector('p').textContent = m.text;
    el._links = m.links;
    log.append(el); log.scrollTop = log.scrollHeight;
    return el;
  }
  function pushMessage(m) {
    messages.push(m); if (messages.length > 60) messages.shift();
    if (!chat.hidden) appendMessage(m);
    else if (m.who === 'yuki' && m.unread) { unread++; paintState(); }
  }
  function openChat(prefill) {
    interact(); closeMenu();
    if (walkTo !== null || ballState || wandState || bf || leaping) interrupt();
    if (chat.hidden) {
      renderChatShell();
      chat.hidden = false; chat.classList.remove('is-in'); void chat.offsetWidth; chat.classList.add('is-in');
      unread = 0; paintState(); placeChat();
      brain?.load().catch(() => {});
      if (chatModel !== 'fast') Pro()?.load().catch(() => {});
      // In 1.5B mode a model downloaded before reloads from the cache; the first download always waits for the button.
      if (chatModel === 'llm' && LLM()?.wanted() && LLM().state() === 'idle') LLM().support().then(s => { llmSupport = s; if (s.ok && !needsAck()) wakeLLM(); });
    }
    renderChips();
    const input = chat.querySelector('input');
    if (prefill) send(prefill); else input.focus({preventScroll: true});
    if (!asleep && !busy && grounded) setPose('happy', 2, 900);
  }
  function placeChat() {
    if (chat.hidden || innerWidth <= 720 || tucked) { chat.style.right = chat.style.bottom = ''; return; }
    const box = pet.getBoundingClientRect(), cw = chat.offsetWidth;
    const roomLeft = box.left - 12 - cw > 8;
    chat.style.right = roomLeft ? `${Math.round(innerWidth - box.left + 12)}px` : '24px';
    const bottom = Math.round(innerHeight - (roomLeft ? box.bottom : box.top - 12));
    chat.style.bottom = `${clamp(bottom, 12, innerHeight - chat.offsetHeight - 12)}px`;
  }
  function closeChat() { if (chat.hidden) return; chat.hidden = true; (tucked ? document.querySelector('.desk-chat') : hit)?.focus({preventScroll: true}); }
  let typingEl = null;
  function typing(on) {
    const log = chat.querySelector('.chat-log');
    if (on && log && !typingEl) { typingEl = document.createElement('div'); typingEl.className = 'chat-msg from-yuki is-typing'; typingEl.innerHTML = `<span class="msg-avatar" aria-hidden="true"></span><div class="msg-body"><span class="dots" aria-label="${esc(t().typing)}"><i></i><i></i><i></i></span></div>`; log.append(typingEl); log.scrollTop = log.scrollHeight; }
    if (!on && typingEl) { typingEl.remove(); typingEl = null; }
    pet.classList.toggle('is-thinking', on);
  }
  // Explicit requests for named activities should work identically in
  // every chat mode, even before a language model has loaded.
  function requestActivity(text) {
    const q = text.toLowerCase().trim().replace(/[。！？!?.~～]+$/u, '')
      .replace(/^(?:yuki[,， ]*|請|请|可以|幫我|帮我|我想聽|我想听|please |can you )+/u, '')
      .replace(/(?:吧|嗎|吗|好嗎|好吗|一下| please)$/u, '');
    const choice = [
      [/^(?:摸摸(?:頭|头|你)?|摸頭|摸头|揉揉(?:頭|头)?|pet(?: you)?|pat(?: you)?|head ?pats?)$/, 'pat'],
      [/^(?:趴下(?:來|来)?|趴著|趴着|趴桌(?:上)?|趴一會兒|lie down|rest(?: your head)?)$/, 'lie'],
      [/^(?:起身|站起來|站起来|stand up|get up)$/, 'wake'],
      [/^(?:彈|弹|演奏|來一首|来一首)?(?:木)?吉他$|^play (?:the )?(?:acoustic )?guitar$/, 'trick:guitar'],
      [/^(?:彈|弹|演奏|來一首|来一首)?(?:鋼琴|钢琴)(?:曲)?$|^play (?:the )?piano$/, 'trick:piano'],
      [/^(?:拉|演奏)?小提琴$|^play (?:the )?violin$/, 'trick:violin'],
      [/^(?:安可|encore)$/, 'trick:encore'],
      [/^(?:跳(?:個|个)?舞|dance)$/, 'trick:dance'],
      [/^(?:吃|來個|来个)?(?:草莓)?蛋糕$|^eat (?:the )?cake$/, 'feed:cake'],
      [/^(?:吃|來個|来个)?(?:鯛魚燒|鲷鱼烧)$|^eat (?:the )?taiyaki$/, 'feed:taiyaki'],
      [/^(?:吃)?(?:小魚乾|小鱼干)$|^eat (?:the )?fish$/, 'feed:fish'],
      [/^(?:玩|拋|抛)?(?:毛線球|毛线球)$|^play with yarn$/, 'play:yarn'],
      [/^(?:一起)?(?:吹|玩)泡泡$|^blow (?:some )?bubbles$/, 'play:bubbles'],
      [/^(?:一起)?(?:抓|捉)(?:蟲|虫|bug)(?:蟲|虫)?$|^(?:start (?:a|the) )?bug hunt$/, 'play:debug'],
      [/^(?:玩|點|点)(?:一支)?仙女棒$|^light a sparkler$/, 'play:sparkler'],
      [/^(?:一起)?堆(?:個|个)?雪人$|^build a snowman$/, 'play:snowman'],
      [/^(?:放|看)(?:煙火|烟火)$|^(?:launch )?fireworks$/, 'trick:fireworks'],
      [/^(?:表演|變|变)(?:個|个)?(?:魔術|魔术)$|^(?:do )?(?:a )?magic (?:trick|show)$/, 'trick:magic'],
      [/^(?:開|开)(?:演唱會|演唱会)$|^(?:start (?:a|the) )?concert$/, 'trick:concert'],
      [/^(?:拉|演奏)?(?:卡農|卡农)$|^play (?:the )?canon$/, 'trick:canon'],
      [/^(?:聽|听|打開|打开)?(?:音樂盒|音乐盒)$|^(?:play (?:the )?)?music box$/, 'trick:musicbox'],
      ...J.ofKind('food').map(r => [new RegExp('^(?:吃|來(?:個|碗|杯)|来(?:个|碗|杯))?(?:' + r.name[1] + '|' + r.name[2] + ')$|^eat (?:the |some )?' + r.name[0].toLowerCase() + '$'), 'feed:' + r.id])
    ].find(([match]) => match.test(q));
    if (!choice) return '';
    if (tucked) tuck(false);
    return act(choice[1]);
  }
  async function send(text) {
    text = String(text || '').trim().slice(0, 400);
    if (!text) return;
    pushMessage({who: 'you', text});
    gain(0, 2, 0, 1);
    const activity = requestActivity(text);
    if (activity) { pushMessage({who:'yuki', text:activity}); renderChips(); return; }
    typing(true);
    if (chatModel === 'llm' && LLM()?.ready() && !(await quickIntent(text)) && await sendLLM(text)) { renderChips(); return; }
    const started = performance.now();
    // Trained mode (and 1.5B mode while the model is not ready yet): the site-trained model first, the small model for the rest.
    const reply = (chatModel !== 'fast' && await proReply(text)) || await think(text);
    const wait = motion() ? clamp(380 + reply.text.length * 14, 500, 1500) - (performance.now() - started) : 0;
    setTimeout(() => { typing(false); pushMessage({who: 'yuki', text: reply.text, links: reply.links, meta: reply.meta}); reply.after?.(); renderChips(); if (LLM()?.ready()) remember(text, reply.text); }, Math.max(0, wait));
  }
  chat.addEventListener('submit', event => { event.preventDefault(); const input = chat.querySelector('input'); const v = input.value; input.value = ''; send(v); });
  chat.addEventListener('click', event => {
    if (event.target.closest('.chat-close')) { closeChat(); return; }
    const mode = event.target.closest('[data-model]'); if (mode) { setModel(mode.dataset.model); return; }
    if (event.target.closest('[data-llm-dismiss]')) { setModel('pro'); return; }   // closing the 1.5B card without loading it goes back to trained mode
    if (event.target.closest('[data-llm-wake]')) { wakeLLM(); return; }
    if (event.target.closest('[data-llm-keep]')) { setModel('pro'); return; }
    if (event.target.closest('[data-llm-anyway]')) { app.store.set('yuki-llm-ack', riskOf(llmSupport)); wakeLLM(); return; }
    const chip = event.target.closest('[data-chip]'); if (chip) send(chip.dataset.chip);
    const link = event.target.closest('[data-link]');
    if (link) link.closest('.chat-msg')._links?.[Number(link.dataset.link)]?.run?.();
  });

  /* ---------- dialogue manager ---------- */
  const projects = () => app.projects();
  const byId = id => projects().find(p => p.id === id);
  const firstSentence = text => (String(text).match(/^.+?[。！？]|^.+?[.!?](?=\s|$)/) || [text])[0];
  function projectLinks(item) {
    return [{label: t().source, run: () => window.open(item.url, '_blank', 'noopener')}, {label: item.referenceLabel, run: () => window.open(item.reference, '_blank', 'noopener')}];
  }
  function openProject(item, quiet = true) { app.navigate('projects', item.id, {quiet}); markSeen(item.id); }
  function markSeen(id) { if (!S.seen.includes(id)) { S.seen.push(id); save(); } }
  function ruleClassify(text) {
    const l = text.toLowerCase();
    const rules = [[/作品|项目|項目|project|portfolio/, 'projects_list'], [/研究|research/, 'research'], [/聯絡|联系|email|contact|信箱|邮箱/, 'contact'],
      [/累|難過|难过|sad|tired/, 'comfort'], [/摸|pat/, 'pet_pat'], [/餵|喂|吃|feed/, 'pet_feed'], [/你是|who are you/, 'yuki_self'], [/你好|hello|hi\b|嗨/, 'greet']];
    const hitRule = rules.find(([re]) => re.test(l));
    return {intent: hitRule ? hitRule[1] : 'oos', confidence: hitRule ? .6 : .2};
  }
  function brainText() {
    const info = brain?.info();
    if (!info) return 'offline';
    return `${info.params.toLocaleString()} params · ${info.intents} intents · ${Math.round(info.metrics.heldout * 100)}% held-out`;
  }
  // Her condition colours the local models' replies; answers about Niansia stay complete (pet actions speak for themselves).
  function tone(text, intent) {
    if (!text || /^pet_|^(compliment|love|hide|show)$/.test(intent)) return text;
    if (asleep && S.out.exhausted) return nl('leadTired') + text;
    if (S.out.sulky) return nl('leadSulky') + text;
    if (S.out.starving) return text + nl('tailHungry');
    return text;
  }
  // Trained mode: a knowledge answer from yuki-pro.js, or null so the small model answers instead.
  async function proReply(text) {
    const P = Pro(); if (!P) return null;
    try { await P.load(); } catch { return null; }
    const {view, projectId} = app.view();
    const a = P.answer(text, {locale: app.locale(), projectId: view === 'projects' ? projectId : '', seen: S.seen, themes: app.themes?.length});
    if (!a) return null;
    const links = a.links.map(l => ({label: l.label, run: () => {
      if (l.project) { const item = byId(l.project); if (item) openProject(item, false); }
      else if (l.view) app.navigate(l.view, '', {quiet: true});
      else if (/^https?:/.test(l.href)) window.open(l.href, '_blank', 'noopener');
      else if (l.href) location.href = l.href;
    }}));
    if (a.models) MODES.filter(k => k !== chatModel).forEach(k => links.push({label: `${mc()[k]} ↺`, run: () => setModel(k)}));
    if (a.styles) links.push({label: mc().styles, run: () => app.openStyles?.()});
    if (a.open) { const item = byId(a.open); if (item) openProject(item); }
    if (a.intent.startsWith('p_') && !asleep && !busy && !dragging && grounded) setPose('happy', 2, 900);
    return {text: tone(a.text, a.intent), links, meta: `${mc().pro} · ${a.intent} · ${Math.round(a.confidence * 100)}%`};
  }
  async function think(raw) {
    const text = raw.trim();
    const tour = window.YUKI_TOUR;
    if (tour && /導覽|导览|\btour\b|guide me|show me around|帶我逛|带我逛|帶我參觀|带我参观|逛一圈/i.test(text)) {
      return {text: tour.pitch(), links: tour.routes().map(r => ({label: r.label, run: () => tour.start(r.id)})), meta: 'tour'};
    }
    if (/節日|节日|連假|连假|holiday|festival|什麼日子|什么日子/i.test(text)) {
      const f = festival(), next = window.NIANSIA_FESTIVAL?.upcoming(new Date(), 1)[0];
      const L = app.locale();
      const upcoming = next ? `${next.festival.name[L]} ${next.start.slice(5).replace('-', '/')}` : '';
      return {text: f ? festivalLine(f) : fill(t().festivalNone, {next: upcoming}), meta: 'festival'};
    }
    let ok = !!brain;
    try { await brain.load(); } catch { ok = false; }
    const ent = ok ? brain.extract(text) : {text};
    const cls = ok ? brain.classify(ent.text) : ruleClassify(text);
    const ret = ok ? brain.retrieve(text, window.NIANSIA_PROJECTS) : [];
    let intent = cls.intent;
    const conf = cls.confidence;
    if (ent.project && ['oos', 'projects_list', 'help_chat', 'project_find', 'skills', 'pet_status', 'research'].includes(intent) && conf < .8) intent = 'project_detail';
    if (conf < .38 && intent !== 'oos') intent = ret[0]?.score > .12 ? 'project_find' : 'oos';
    if (intent === 'oos' && ret[0]?.score > .2) intent = 'project_find';
    const reply = perform(intent, {ent, ret, text});
    reply.text = tone(reply.text, intent);
    reply.meta = ok ? `${intent} · ${Math.round(conf * 100)}%` : 'rules';
    if (!ok) reply.text = `${reply.text}\n${t().brainOff}`;
    return reply;
  }
  function perform(intent, {ent, ret, text}) {
    const L = app.locale(), c = t();
    const vars = {user: app.store.get('user', 'niansia'), count: projects().length, email: 'niansia930202@gmail.com', brain: brainText()};
    const out = (key, extra, after) => ({text: line(key, {...vars, ...extra}), after});
    const {view, projectId} = app.view();
    switch (intent) {
      case 'projects_list': {
        app.navigate('projects', '', {quiet: true});
        const r = out('projects_list', {list: projects().map(p => p.name).join(L === 'en' ? ', ' : '、')});
        r.links = projects().slice(0, 4).map(p => ({label: p.name, run: () => openProject(p, false)}));
        return r;
      }
      case 'project_detail': case 'project_find': case 'project_recommend': case 'project_latest': {
        let item = null;
        if (intent === 'project_detail') item = byId(ent.project) || (view === 'projects' && byId(projectId)) || (ret[0]?.score > .1 && byId(ret[0].id));
        if (intent === 'project_find') item = (ret[0]?.score > .04 && byId(ret[0].id)) || byId(ent.project);
        if (intent === 'project_recommend') { const pool = projects().filter(p => !S.seen.includes(p.id) && p.id !== projectId); item = pick(pool.length ? pool : projects()); }
        if (intent === 'project_latest') item = projects()[0];
        if (!item) return perform('projects_list', {ent, ret, text});
        openProject(item);
        const r = out(intent, {name: item.name, desc: item.description, category: item.category, status: item.status});
        r.links = projectLinks(item);
        if (intent === 'project_find' && ret[1]?.score > ret[0].score * .6) { const alt = byId(ret[1].id); r.links.push({label: alt.name, run: () => openProject(alt, false)}); }
        pose !== 'sleep' && setPose('happy', 2, 900);
        return r;
      }
      case 'about_owner': app.navigate('about', '', {quiet: true}); return out('about_owner');
      case 'education': return out('education');
      case 'research': app.navigate('research', '', {quiet: true}); return out('research');
      case 'contact': { app.navigate('contact', '', {quiet: true}); const r = out('contact'); r.links = [{label: c.send, run: () => { location.href = 'mailto:niansia930202@gmail.com'; }}]; return r; }
      case 'github': {
        const item = byId(ent.project);
        const r = out('github'); r.links = [{label: item ? item.name : 'github.com/niansia', run: () => window.open(item ? item.url : 'https://github.com/niansia', '_blank', 'noopener')}];
        return r;
      }
      case 'set_language': {
        const order = ['en', 'zh-TW', 'zh-CN'];
        let code = ent.lang;
        if (/看不懂|讀不懂|读不懂|can'?t read|don'?t understand/i.test(text)) code = code === 'en' ? 'zh-TW' : 'en';
        if (!code) code = order[(order.indexOf(L) + 1) % 3];
        return {text: fill(pick(LINES[code].set_language), {lang: LANG_NAMES[code]}), after: () => { if (code !== L) setTimeout(() => app.setLanguage(code), 350); }};
      }
      case 'set_theme': {
        const list = app.themes;
        let name = /太暗|too dark/i.test(text) ? 'light' : /太亮|too bright|眼睛好痛|刺眼/i.test(text) ? 'dark' : ent.theme;
        if (!name) name = list[(list.indexOf(app.theme()) + 1) % list.length];
        return out('set_theme', {theme: c.themeNames[name]}, () => app.setTheme(name));
      }
      case 'motion': {
        const off = /關|关|停|暫停|暂停|off|stop|pause|disable|太多|眼花|distract/i.test(text);
        return out('motion', {state: off ? c.motionOff : c.motionOn}, () => app.setMotion(!off));
      }
      case 'follow_toggle': {
        const off = /不要|別|别|stop|don'?t|do not|關|关|hide|off|隱藏|隐藏/i.test(text);
        window.NIANSIA_FX?.setFollow(!off);
        return out('follow_toggle', {state: off ? c.followOff : c.followOn});
      }
      case 'trail_style': {
        const modes = ['hearts', 'paws', 'stars', 'petals', 'off'], current = window.NIANSIA_FX?.state().trail || 'hearts';
        let mode = /貓掌|猫掌|腳印|脚印|paw/i.test(text) ? 'paws' : /星|star|sparkle/i.test(text) ? 'stars' : /花瓣|petal|sakura|櫻|樱/i.test(text) ? 'petals'
          : /愛心|爱心|heart/i.test(text) ? 'hearts' : /關|关|off|disable|hide|不要/i.test(text) ? 'off' : modes[(modes.indexOf(current) + 1) % 4];
        window.NIANSIA_FX?.setTrail(mode);
        return out('trail_style', {trail: c.trails[mode]});
      }
      case 'cursor_size': {
        const order = ['s', 'm', 'l'], current = window.NIANSIA_FX?.state().size || 'm';
        const step = /小|smaller|tiny|太大/i.test(text) ? -1 : 1;
        const size = order[clamp(order.indexOf(current) + step, 0, 2)];
        window.NIANSIA_FX?.setSize(size);
        return out('cursor_size', {size: c.sizes[size]});
      }
      case 'pet_pat': return {text: act('pat')};
      case 'pet_feed': return {text: act('feed')};
      case 'pet_play': return {text: act('play')};
      case 'pet_sleep': return {text: act('sleep')};
      case 'pet_wake': return {text: act('wake')};
      case 'pet_lie': return {text: act('lie')};
      case 'pet_trick': return {text: act('trick')};
      case 'hide': return {text: tuck(true)};
      case 'show': return {text: tuck(false)};
      case 'pet_status': {
        const feeling = S.out.starving ? nl('feelStarving') : S.out.sulky ? nl('feelSulky')
          : S.food < 35 ? line('feelingHungry') : S.energy < 30 ? line('feelingSleepy') : S.mood < 45 ? line('feelingLonely') : line('feelingGood');
        return out('pet_status', {food: Math.round(S.food), mood: Math.round(S.mood), energy: Math.round(S.energy), level: level(), feeling});
      }
      case 'time_date': {
        const d = new Date();
        return out('time_date', {time: new Intl.DateTimeFormat(L, {timeStyle: 'short'}).format(d), date: new Intl.DateTimeFormat(L, {dateStyle: 'full'}).format(d)});
      }
      case 'nav_home': app.navigate('home', '', {quiet: true}); return out('nav_home');
      case 'compliment': case 'love':
        if (S.out.sulky) { coax = 0; gain(0, 22, 0, 4); if (!busy && !asleep) setPose('pet', 4, 1600); puff('heart', 4); return {text: nl('sulkyOut')}; }   // a kind word wins her over
        gain(0, 6, 0, 3); if (!busy && !asleep) setPose('happy', 2, 1200); puff('heart', 4); return out(intent);
      case 'happy': trick(); return out('happy');
      case 'insult': poke(); return out('insult');
      case 'comfort': puff('heart', 2); gain(0, 2); return out('comfort');
      case 'laugh': setPose('happy', 2, 900); return out('laugh');
      default: return out(lines(intent)[0] ? intent : 'oos');
    }
  }
  async function ask(text, {source} = {}) {
    interact();
    const activity = requestActivity(text);
    if (activity) {
      if (source === 'terminal') messages.push({who:'you', text}, {who:'yuki', text:activity});
      return {text: activity, links: []};
    }
    if (LLM()?.ready() && !(await quickIntent(text))) {
      try {
        const r = await LLM().reply({text, history: llmHistory, now: llmNow()});
        runCommands(r.commands); remember(text, r.raw);
        say(firstSentence(r.text), {ms: 5000});
        messages.push({who: 'you', text}, {who: 'yuki', text: r.text, meta: LLM().label});
        return {text: `Yuki › ${r.text}`, links: []};
      } catch {}
    }
    const reply = await think(text);
    reply.after?.();
    if (source === 'terminal') {
      say(firstSentence(reply.text), {ms: 5000});
      messages.push({who: 'you', text}, {who: 'yuki', text: reply.text, meta: reply.meta});
      reply.text = `Yuki › ${reply.text}`;
      reply.links = [];
    }
    return reply;
  }

  /* ---------- notifications & neglect ---------- */
  function notify(text, {pose: p = 'happy', actions} = {}) {
    if (!text || tucked) return;
    if (!asleep && !busy && !touch.active && !dragging && grounded && !leaping && walkTo === null) setPose(p, p === 'happy' ? 2 : undefined, 1200);
    say(text, {actions, ms: 8000});
    pushMessage({who: 'yuki', text, unread: chat.hidden});
    if (chat.hidden && !busy && !touch.active && grounded && !asleep && !dragging) { pet.classList.remove('is-calling'); void pet.offsetWidth; pet.classList.add('is-calling'); }
  }
  function nudge() {
    nudges++;
    if (S.out.sulky) { turnAway(); notify(nl('sulkyNudge'), {pose: 'annoyed'}); return; }
    if (S.food < 30) { notify(line('hungry'), {actions: [{label: t().petActions.feed, run: () => say(feed())}]}); return; }
    if (S.energy < 22) { notify(line('sleepy'), {pose: 'yawn'}); return; }
    const unseen = projects().filter(p => !S.seen.includes(p.id));
    const item = pick(unseen.length ? unseen : projects());
    const text = line('idle', {name: item.name});
    notify(text, {actions: text.includes(item.name) ? [{label: item.name + ' ↗', run: () => openProject(item, false)}] : [{label: t().petActions.chat, run: () => openChat()}]});
  }
  setInterval(() => {
    const stamp = now();
    if (document.hidden || tucked || dragging) return;
    advance(stamp);
    if (asleep && S.energy >= 100 && stamp - sleptAt > 120000 && stamp - lastActive < 60000) { wake(false); }
    onNeeds(checkNeeds());
    save(); paintState();
    if (document.hidden || dragging) return;
    if (!asleep && !busy && stamp - lastActive > 360000) { sleep(); return; }
    // Only speak up after about five minutes without attention, then back off further each time.
    const gap = 300000 * Math.pow(1.6, nudges);
    if (!asleep && !busy && !quiet() && chat.hidden && menu.hidden && stamp - lastInteract > gap && stamp - lastActive < 60000) nudge();
  }, 5000);
  function petals() {
    if (!motion() || tucked || !effectsOn('sakura')) return;
    for (let i = 0; i < 10; i++) {
      const p = document.createElement('i');
      p.className = 'y-petal';
      p.style.left = rand(-25,125) + '%';
      p.style.setProperty('--dx', rand(-32,32) + 'px');
      p.style.animationDelay = i * 75 + 'ms';
      fxLayer.append(p); setTimeout(() => p.remove(), 2600);
    }
  }
  setInterval(() => { if (effectsOn('aura') && S.mood >= 80 && !busy && !asleep && !dragging) puff('star', 1, 1.3); }, 4500);
  ['pointermove', 'keydown', 'scroll', 'wheel', 'touchstart'].forEach(type => window.addEventListener(type, () => { lastActive = now(); }, {passive: true, capture: true}));
  let titleTimer;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      hiddenAt = now(); releasePet(null, true);
      if (busy === 'rise') interrupt();
      nap.stop();
      if (song) interrupt();
      if (ballState?.held) { ballState.held = false; ballState.vx = ballState.vy = 0; }
      cloth.reset();
      cancelAnimationFrame(raf); last = raf = accumulator = 0;
      if (!tucked) { advance(hiddenAt); save(); }
      if (!quiet()) titleTimer = setTimeout(() => { titleBackup = document.title; document.title = `(${unread + 1}) ♡ ${line('titleNudge')}`; }, 300000);
    } else {
      clearTimeout(titleTimer);
      if (titleBackup) { document.title = titleBackup; titleBackup = ''; }
      const minutes = Math.round((now() - hiddenAt) / 60000);
      advance(now(), true); onNeeds(checkNeeds()); save(); paintState(); reground(); kick();
      if (asleep) nap.enter(pet.dataset.nap, false);
      if (!quiet() && hiddenAt && minutes >= 5 && !asleep && !S.out.exhausted) notify(line('welcomeBack', {minutes}));
      hiddenAt = 0;
    }
  });

  /* ---------- state painting & app events ---------- */
  function paintState() {
    document.querySelectorAll('[data-action="companion"]').forEach(el => {
      const label = 'Yuki · ' + (tucked ? t().petActions.show : t().petActions.hide);
      el.setAttribute('aria-pressed', String(!tucked));
      el.setAttribute('aria-label',label); el.title = label;
    });
    const tag = $('.yuki-nameplate');
    tag.hidden = !effectsOn('gold');
    const st = J.stars(xpNow());
    tag.dataset.plate = plateNow();
    tag.textContent = '♛ Yuki · ' + level() + (st && level() === J.MAX ? ' ★' + st : '');
    pet.classList.toggle('is-snowing', effectsOn('snowfall') && !tucked);
    pet.classList.toggle('is-radiant', effectsOn('aura') && S.mood >= 80 && !asleep);
    const key = moodKey(), word = t().moodWords?.[key] || key;
    pet.dataset.mood = key;
    hit.setAttribute('aria-label', `${t().petLabel} ${word}.`);
    badge.hidden = !unread; badge.textContent = unread > 9 ? '9+' : String(unread);
    document.querySelectorAll('[data-yuki-status]').forEach(el => {
      el.querySelector('span').textContent = `yuki · ${word} · ♡${level()}`;
      el.classList.toggle('has-unread', unread > 0);
    });
    const status = chat.querySelector('.chat-status');
    if (status) status.textContent = `${word} · ${t().stats.level} ${level()}`;
    chat.querySelector('.chat-avatar')?.setAttribute('data-face', asleep ? '2' : S.mood > 70 ? '1' : '0');
    window.dispatchEvent(new CustomEvent('yuki:state', {detail: {asleep, mood: key, level: level()}}));
    if (!menu.hidden) paintMenu();
  }
  /* ---------- what Yuki knows about the page and the hour ---------- */
  const daypart = () => document.documentElement.dataset.daypart || '';
  function nextDeadline() {
    const v = (window.NIANSIA_SUBMISSIONS?.venues || []).filter(x => x.deadline && Date.parse(x.deadline) > now())
      .sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline))[0];
    return v && {venue: v.venue, days: Math.floor((Date.parse(v.deadline) - now()) / 864e5)};
  }
  // Opening a page: a real number from that project (tools/yuki_brain_data.py, proj-<id>), the next deadline, the newest post.
  function pageLine(view, item) {
    if (item) return line(`proj-${item.id}`) || `${item.name} · ${item.status}`;
    const deadline = view === 'papers' && nextDeadline();
    if (deadline) return line('papersDeadline', deadline);
    const post = view === 'blog' && window.NIANSIA_BLOG?.posts?.[app.locale()]?.find(p => p.type !== 'qa');
    if (post) return line('blogNewest', {title: post.title, minutes: post.minutes});
    return t().routeReplies[view];
  }
  window.addEventListener('niansia:navigate', event => {
    const {view, id, quiet} = event.detail;
    renderChips();
    if (id) markSeen(id);
    if (!quiet) {
      const q = questState(), at = view + (id || '');
      q.pages ||= [];
      if (!q.pages.includes(at)) { q.pages.push(at); track('pages'); }
      if (id || view === 'blog') track('read');
    }
    if (quiet || asleep || tucked || busy || dragging || !grounded || !menu.hidden) return;
    interact();
    say(pageLine(view, byId(id)));
    dir = -1; place();
    if (motion()) { pet.classList.remove('is-hop'); void pet.offsetWidth; pet.classList.add('is-hop'); }
  });
  // Moments inside a showcase (showcases.js): each line once per visit, never two within a few seconds.
  const saidMoments = new Set();
  let lastMoment = 0;
  window.addEventListener('niansia:showcase', event => {
    const {id, key, vars = {}, mood} = event.detail || {}, name = `sc-${id}-${key}`, seen = name + JSON.stringify(vars);
    const text = line(name, vars);
    if (!text || saidMoments.has(seen) || now() - lastMoment < 5000 || asleep || tucked || busy || dragging || !grounded || !chat.hidden || !menu.hidden) return;
    saidMoments.add(seen); lastMoment = now(); interact();
    say(text);
    if (mood === 'bad') { if (motion()) restart('is-hop'); puff('sweat', 1); }
    else { setPose('happy', 2, 1100); puff('star', 2, .6); }
  });
  // Late at night she yawns more, plays less (schedule) and, once a visit, suggests going to bed.
  function nightNudge(delay) {
    let done = '1'; try { done = sessionStorage.getItem('niansia-yuki-night'); } catch {}
    if (done || daypart() !== 'night') return;
    setTimeout(() => {
      if (daypart() !== 'night' || busy || asleep || quiet() || !chat.hidden || !menu.hidden) return;
      try { sessionStorage.setItem('niansia-yuki-night', '1'); } catch {}
      say(line('lateNight')); setPose('yawn', 3, 1500); puff('zzz', 1);
    }, delay);
  }
  window.addEventListener('niansia:daypart', () => nightNudge(4000));
  window.addEventListener('niansia:theme', () => { if (starseaOn() && performance.now() - starseaAt > 1500) { delete document.documentElement.dataset.yukiSkin; app.store.set('yuki-starsea', '0'); } if (!asleep && !busy && !dragging && grounded && !tucked) { setPose('happy', 2, 900); puff('star', 2, .5); } });
  window.addEventListener('niansia:locale', () => { if (!chat.hidden) renderChatShell(); if (!menu.hidden) renderMenu(); paintState(); });
  window.addEventListener('niansia:festival', () => {
    if (outfitChoice==='auto') loadOutfit(outfitChoice);
    paintAccessory(); paintCatWear(); if (!menu.hidden) renderMenu();
    const greeting=festivalLine();
    if (greeting && !asleep && !busy && !quiet()) say(greeting);
  });
  // A web font arriving after the first measurement can change line breaks.
  const captionLayout = new ResizeObserver(() => {
    if (!bubble.hidden) placeBubble();
    if (!menu.hidden) placeMenu();
  });
  captionLayout.observe(bubble);
  captionLayout.observe(menu);
  const layoutObserver = new ResizeObserver(() => reground());
  function observeLayout() {
    layoutObserver.disconnect();
    document.querySelectorAll('.terminal-window,.command-area').forEach(el => layoutObserver.observe(el));
    reground();
  }
  window.addEventListener('niansia:shell', () => requestAnimationFrame(() => { observeLayout(); paintState(); }));
  window.addEventListener('niansia:layout', () => requestAnimationFrame(reground));
  window.addEventListener('niansia:motion', () => {
    if (!motion()) {
      releasePet(null,true); interrupt(); acts?.hide();
      cloth.reset();
      cancelAnimationFrame(raf); raf = last = accumulator = 0;
      fxLayer.replaceChildren(); document.querySelectorAll('.yuki-print,.cat-smoke').forEach(el => el.remove());
    }
    if (asleep) nap.enter(pet.dataset.nap, false);
    zzz();
    if (!menu.hidden) refreshMenu();
  });
  window.addEventListener('resize', reground);
  window.addEventListener('pagehide', () => { if (!document.hidden) { advance(now()); save(); } });
  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (layer) { event.preventDefault(); event.stopImmediatePropagation(); closeLayer(); }
    else if (wandState) { event.preventDefault(); event.stopImmediatePropagation(); putWandAway(); }
    else if (!menu.hidden) { event.preventDefault(); event.stopImmediatePropagation(); closeMenu(true); }
    else if (!chat.hidden && (chat.contains(document.activeElement) || document.activeElement === document.body)) { event.preventDefault(); event.stopImmediatePropagation(); closeChat(); }
  }, true);
  document.addEventListener('pointerdown', event => { if (!menu.hidden && !menu.contains(event.target) && !pet.contains(event.target)) closeMenu(); }, true);

  function setStay(on) {
    stay = !!on; app.store.set('yuki-stay', stay ? '1' : '0'); pet.classList.toggle('is-staying', stay);
    if (stay && (walkTo !== null || leaping || ballState || bf || wandState || slide)) interrupt();
    if (!menu.hidden) refreshMenu();
    return stay ? t().stayOn : t().stayOff;
  }
  pet.classList.toggle('is-staying', stay);
  // Only on a local preview. Exercise real transitions and inspect the physical bounds.
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.YUKI_TEST = {
    card: lv => openCard(lv), say: text => say(text), preview: lv => { previewLv = lv; relook(); if (!menu.hidden) refreshMenu(); return level(); }, track,
    needs: patch => { Object.assign(S, patch); lastCare = now(); onNeeds(checkNeeds()); save(); paintState(); return {...S, out: {...S.out}}; },
    state: () => ({...S, out: {...S.out}, asleep, mood: moodKey(), happiness: S.mood, coax,
      x,y,W,H,vx,vy,slide,grounded,dragging,walkTo,leaping,pose,busy,world:world(),swing,form,tucked,speed,
      wand: wandState && {...wandState.tip, hits:wandState.swipes,caught:!!wandState.caught,held:wandState.held,score:wandState.score,rest:wandState.rest,bored:wandState.bored},
      ball: ballState && {hits:ballState.kicks, swinging:!!ballState.swing,x: ballState.x, y: ballState.y, held: !!ballState.held, ...world(ballState.r)}})
  };

  window.YUKI = {
    openPanel, visible: () => !tucked,
    stay: on => on === undefined ? stay : setStay(on),
    walkTo: target => { if (!busy && !asleep && !stay && !leaping) walk(target); },
    stretch: () => { if (!busy && !asleep && !dragging && grounded) stretch(); },
    move(name) {
      if (!motion() || blocked('play') || !unlocked(name) || (stay && ['run','jump','butterfly','cute','pounce'].includes(name))) return false;
      if (asleep) { wake(true); interrupt(); }
      if (busy || dragging || tucked || !grounded || leaping) return false;
      walkTo = null; onArrive = null; setGait('walk');
      const [a, b] = bounds(floorOf(floorKind)), far = x < (a + b) / 2 ? b - 40 : a + 40;
      ({jump: () => hopHop(2), run: () => dash(far), dance, cute: beCute, pounce, butterfly: chaseButterfly, look: lookAround}[name] || (() => {}))();
      return true;
    },
    setOutfit, setAccessory, festivalLine, outfit: () => outfitChoice, accessory: () => accChoice, unlocked, lockedLine,
    lockLevel: id => J.byId[id] && !unlocked(id) ? J.byId[id].lv : 0,
    catWear: () => ({head: catHead, neck: catNeck, worn: catWearIds()}), setCatWear,
    form: () => form, setForm, meow: () => setForm(form === 'cat' ? 'girl' : 'cat'),
    level, rewards: () => REWARDS.map(r => ({...r, unlocked: level() >= r.lv, name: rewardName(r)})),
    offer: (text, actions) => { if (tucked || asleep || wandState) { pushMessage({who: 'yuki', text, links: actions}); return; } say(text, {ms: 12000, actions}); pushMessage({who: 'yuki', text, links: actions}); },
    act, ask, say: (text, kind) => { if (kind === 'poke') poke(); say(text); pushMessage({who: 'yuki', text}); }, openChat, closeChat,
    asleep: () => asleep, dragging: () => dragging,
    summary: () => `${t().moodWords[moodKey()]} · Lv ${level()}`,
    report() {
      const bar = v => '█'.repeat(Math.round(v / 10)).padEnd(10, '░');
      const s = t().stats;
      return `${s.food.padEnd(8)} ${bar(S.food)} ${Math.round(S.food)}%\n${s.mood.padEnd(8)} ${bar(S.mood)} ${Math.round(S.mood)}%\n${s.energy.padEnd(8)} ${bar(S.energy)} ${Math.round(S.energy)}%\n♡ ${s.level} ${level()} / ${J.MAX} (xp ${S.xp})\n${t().moodWords[moodKey()]} · visit #${S.visits}`;
    },
    brainReport() {
      const info = brain?.info();
      if (!info) { brain?.load().catch(() => {}); return t().brainLoading; }
      return `yuki.brain — on-device intent model\n  features  char / word n-grams, hashed into ${Number(8192).toLocaleString()} buckets (${info.rows.toLocaleString()} kept)\n  model     ${info.dim}-d embeddings → attention pooling → MLP ${info.hidden} → ${info.intents} intents\n  size      ${info.params.toLocaleString()} parameters, int8 embeddings\n  training  ${info.metrics.examples.toLocaleString()} generated utterances (EN / 繁 / 简)\n  accuracy  ${Math.round(info.metrics.valid * 1000) / 10}% validation · ${Math.round(info.metrics.heldout * 1000) / 10}% on ${info.metrics.heldoutSize} held-out questions\n  extras    entity slots (project / language / style) + TF-IDF project retrieval\n  privacy   runs in this tab; nothing is sent anywhere`;
    }
  };

  /* ---------- start ---------- */
  questState(); paintScene(); paintBack();
  if (form === 'cat') { pet.dataset.form = 'cat'; Cat().setCoat(coatId(), false); Cat().load().then(paintCoat).then(() => { applyForm('cat'); paintBack(); }).catch(() => applyForm('girl')); }
  measure();
  loadOutfit(outfitChoice); paintAccessory();
  wardrobe()?.ready.then(() => { loadOutfit(outfitChoice); if (!menu.hidden) renderMenu(); });
  pet.dataset.pose = 'idle'; setFrame(0);
  tucked = app.store.get('yuki-tucked', '1') === '1';
  pet.classList.toggle('is-tucked', tucked);
  asleep = !!S.sleeping || !!S.out.exhausted;
  advance(now(), true);
  checkNeeds();
  asleep = S.out.exhausted || (asleep && S.energy < 100);
  if (asleep) { sleptAt = now(); setPose('sleep'); zzz(); nap.enter(pet.dataset.nap,false); }
  observeLayout();
  requestAnimationFrame(() => {
    reground();
    setTimeout(showWhenReady, 3000); // loadOutfit (or the cat's sheet) shows her once the look has loaded
    blink(); schedule(); paintState();
    const fest = festival(), greetedKey = app.store.get('yuki-fest-greeted', '');
    const part = daypart();
    let greet = S.visits === 1 ? line('firstVisit')
      : line(part === 'night' ? 'returningNight' : part === 'dawn' || part === 'morning' ? 'returningMorning' : 'returning', {visits: S.visits});
    nightNudge(45000);
    const news = hasNews();
    if (!news && fest && greetedKey !== fest.key + app.locale()) { greet = festivalLine(fest); app.store.set('yuki-fest-greeted', fest.key + app.locale()); }
    setTimeout(() => { if (news) catchUp(); else if (!quiet() && menu.hidden && !busy && !asleep && grounded) { say(greet, {ms: 6000}); pushMessage({who: 'yuki', text: greet}); } }, 1400);
    if (!news) setTimeout(catchUp, 8200);
  });
  save();
  // Warm the chat model (~80 KB) once the page has finished loading, so it never competes with the first paint; with
  // Save-Data on it loads only when someone actually talks to Yuki (openChat and every reply call brain.load()).
  const warm = () => brain?.load().catch(() => {});
  const idle = () => { if ('requestIdleCallback' in window) requestIdleCallback(warm, {timeout: 4000}); else setTimeout(warm, 2500); };
  if (!navigator.connection?.saveData) { if (document.readyState === 'complete') idle(); else addEventListener('load', idle, {once: true}); }
})();
