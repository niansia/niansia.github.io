/* The pages of Yuki's panel that grew with her fifty levels: the journey (one chapter at a time instead of one long
   list), daily quests, her diary, the wardrobe with its categories, the tile pickers, the instant-camera booth and the
   card that opens on a milestone. Pure markup and drawing: yuki-pet.js passes her state in as `ctx` and handles every
   click, so there is one place that decides what a level allows. */
(() => {
  'use strict';
  const J = window.YukiJourney, Art = window.YukiAtelier;
  const loadImage = src => new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = src; });

  window.YukiPanels = ctx => {
    const {tr, esc} = ctx;
    const say = text => J.say(text, ctx.locale());
    const got = r => ctx.level() >= r.lv;
    const view = {tab: 'journey', chapter: 0, page: 0, wear: 'outfit', group: '', booth: null};
    const KIND = {outfit: () => tr('Outfit', '服裝', '服装'), coat: () => tr('Cat coat', '貓咪毛色', '猫咪毛色'), acc: () => tr('Headwear', '頭飾', '头饰'), back: () => tr('Back piece', '背飾', '背饰'),
      scene: () => tr('Place', '場景', '场景'), food: () => tr('Snack', '點心', '点心'), play: () => tr('Play', '遊戲', '游戏'), perform: () => tr('Performance', '表演', '表演'),
      effect: () => tr('Effect', '特效', '特效'), plate: () => tr('Nameplate', '名牌', '名牌'), feature: () => tr('Feature', '功能', '功能'), theme: () => tr('Theme', '主題', '主题')};
    const kindName = r => r.kind === 'outfit' && J.say(r.note, 'en').startsWith('Cosplay') ? 'Cosplay' : KIND[r.kind]();
    const outfitOf = id => ctx.outfits().find(o => o.id === id);

    /* A picture for any reward: painted thumbnails for clothes and coats, the drawing itself for the rest. */
    function thumb(r) {
      if (r.kind === 'outfit') { const o = outfitOf(r.id); return o ? `<img src="${o.sheet}${o.thumb || 'heads.webp'}" alt="" loading="lazy" width="64" height="64">` : `<span class="t-emoji">${r.icon}</span>`; }
      if (r.kind === 'coat') return `<img src="${ctx.catBase}coats/${r.id}/thumb.webp" alt="" loading="lazy" width="64" height="64">`;
      if (r.kind === 'acc') return `<span class="t-svg">${Art.accessories[r.id].svg}</span>`;
      if (r.kind === 'back') return `<span class="t-svg t-back">${Art.backs[r.id].svg.replace(/viewBox="[^"]+"/, `viewBox="${r.id === 'balloons' ? '-60 -62 270 268' : r.id === 'angel' ? '-222 14 444 200' : '-172 6 344 262'}"`)}</span>`;
      if (r.kind === 'scene') return `<span class="t-scene">${Art.scene(r.id)}</span>`;
      if (r.kind === 'food') return `<span class="t-svg t-food">${window.YukiProps.food(r.id)}</span>`;
      if (r.kind === 'plate' || r.id === 'gold') return `<span class="t-plate"><b class="yuki-plate" data-plate="${r.id.replace('plate-', '')}">♛ Yuki</b></span>`;
      if (r.kind === 'theme') return `<span class="t-scene">${Art.scene('galaxy')}</span>`;
      return `<span class="t-emoji">${r.icon}</span>`;
    }
    // The attribute yuki-pet.js acts on.
    function action(r) {
      const group = {food: 'feed', perform: 'trick', play: 'play', effect: 'effect'}[r.kind];
      if (group) return `data-use="${group}:${r.id}"`;
      return {outfit: `data-outfit="${r.id}"`, coat: `data-coat="${r.id}"`, acc: `data-acc="${r.id}"`, back: `data-back="${r.id}"`, scene: `data-scene="${r.id}"`,
        plate: `data-plate="${r.id.replace('plate-', '')}"`, feature: 'data-booth', theme: 'data-starsea'}[r.kind];
    }
    function isOn(r) {
      const s = ctx.worn();
      return {outfit: s.outfit === r.id, coat: s.coat === r.id, acc: s.acc === r.id, back: s.back === r.id, scene: s.scene === r.id,
        plate: ctx.effectsOn('gold') && s.plate === r.id.replace('plate-', ''), effect: r.kind === 'effect' && ctx.effectsOn(r.id), theme: s.starsea}[r.kind] || false;
    }
    const verb = r => ({outfit: tr('Wear', '換上', '换上'), coat: tr('Wear', '換上', '换上'), acc: tr('Wear', '戴上', '戴上'), back: tr('Wear', '戴上', '戴上'), scene: tr('Open', '打開', '打开'),
      food: tr('Feed', '餵她', '喂她'), play: tr('Play', '一起玩', '一起玩'), perform: tr('Watch', '觀看', '观看'), effect: tr('Turn on', '開啟', '开启'), plate: tr('Use', '使用', '使用'), feature: tr('Open', '打開', '打开'), theme: tr('Use', '使用', '使用')})[r.kind];

    /* ---------- levels ---------- */
    function levels() {
      const lv = ctx.level(), xp = ctx.xp(), open = J.rewards.filter(got).length, st = J.stars(xp);
      const tabs = [['journey', tr('Journey', '旅程', '旅程')], ['daily', tr('Today', '每日', '每日')], ['diary', tr('Diary', '日記', '日记')]];
      const waiting = view.tab !== 'daily' && ctx.quests().some(q => !q.done);
      return `<div class="lv-box"><div class="lv-line"><b>Lv ${lv}</b><span>${esc(ctx.title())}</span><em>${lv >= J.MAX && st ? `★ ${st}` : `${open} / ${J.rewards.length}`}</em></div>${ctx.xpBar()}</div>
        <div class="lv-tabs" role="tablist">${tabs.map(([id, label]) => `<button type="button" role="tab" data-lv-tab="${id}" aria-selected="${view.tab === id}">${esc(label)}${id === 'daily' && waiting ? '<i></i>' : ''}</button>`).join('')}</div>
        ${view.tab === 'daily' ? daily() : view.tab === 'diary' ? diary() : journey()}`;
    }
    function journey() {
      const lv = ctx.level(), now = J.chapterOf(lv), c = J.chapters[(view.chapter || now.n) - 1];
      const share = ch => Math.max(0, Math.min(1, (lv - ch.from + (lv >= ch.from ? 1 : 0)) / 5));
      const rail = J.chapters.map(ch => `<button type="button" role="tab" data-chapter="${ch.n}" aria-selected="${ch === c}" class="${lv >= ch.to ? 'is-done' : lv >= ch.from ? 'is-now' : ''}" style="--p:${share(ch)};--c1:${ch.tint[0]}" aria-label="${esc(tr(`Chapter ${ch.n}: `, `第 ${ch.n} 章：`, `第 ${ch.n} 章：`) + say(ch.name))} (Lv ${ch.from}–${ch.to})" title="${esc(say(ch.name))}"><span>${lv >= ch.from ? ch.icon : ch.n}</span></button>`).join('');
      const rows = [];
      for (let n = c.from; n <= c.to; n++) rows.push(row(n, lv));
      return `<div class="ch-rail" role="tablist" aria-label="${tr('Chapters', '章節', '章节')}">${rail}</div>
        <section class="ch-card" style="--c1:${c.tint[0]};--c2:${c.tint[1]}">
          <button type="button" data-chapter="${c.n - 1}" ${c.n === 1 ? 'disabled' : ''} aria-label="${tr('Previous chapter', '上一章', '上一章')}">‹</button>
          <div><small>${tr(`Chapter ${c.n}`, `第 ${c.n} 章`, `第 ${c.n} 章`)} · Lv ${c.from}–${c.to}</small><b>${esc(say(c.name))}</b><p>${esc(say(c.intro))}</p></div>
          <button type="button" data-chapter="${c.n + 1}" ${c.n === J.chapters.length ? 'disabled' : ''} aria-label="${tr('Next chapter', '下一章', '下一章')}">›</button></section>
        <ol class="ch-list">${rows.join('')}</ol>`;
    }
    function row(n, lv) {
      const list = J.at(n), c = J.chapterOf(n), mile = n % 5 === 0, open = lv >= n, next = n === lv + 1;
      const need = J.xpFor(n) - ctx.xp();
      const state = open ? 'is-on' : next ? 'is-next' : 'is-locked';
      const extra = [];
      if (mile) {
        extra.push(`<button type="button" class="lv-item" ${open ? `data-page="${c.n}"` : 'data-locked="' + n + '"'}><span class="t-emoji">📖</span><span><b>${esc(open ? say(c.page.name) : tr('A diary page', '一頁日記', '一页日记'))}</b><small>${tr('Diary', '日記', '日记')}</small></span></button>`,
          `<button type="button" class="lv-item" ${open ? `data-title="${c.n}"` : 'data-locked="' + n + '"'} aria-pressed="${open && ctx.titleOf() === c.n}"><span class="t-emoji">🎀</span><span><b>${esc(open ? say(c.title) : tr('A new title', '新的稱號', '新的称号'))}</b><small>${tr('Title', '稱號', '称号')}</small></span></button>`);
      }
      if (n === 1) extra.push(`<div class="lv-item is-plain"><span class="t-emoji">👋</span><span><b>${tr('Hello', '初次見面', '初次见面')}</b><small>${tr('Pat, snacks, yarn and guitar', '摸摸、小魚乾、毛線球和吉他', '摸摸、小鱼干、毛线球和吉他')}</small></span></div>`);
      const items = list.map((r, i) => {
        const hero = mile && r.kind === 'outfit', on = open && isOn(r);
        return `<button type="button" class="lv-item${hero ? ' is-hero' : ''}" ${open ? action(r) : `data-locked="${n}"`} ${['play', 'perform', 'food', 'feature'].includes(r.kind) || !open ? '' : `aria-pressed="${on}"`} style="--i:${i}">${thumb(r)}<span><b>${esc(say(r.name))}</b><small>${esc(hero || kindName(r) === 'Cosplay' ? say(r.note) : `${kindName(r)}${open || next ? ' · ' + say(r.note) : ''}`)}</small></span>${open ? `<em>${on ? '✓' : esc(verb(r))}</em>` : ''}</button>`;
      });
      return `<li class="lv-row ${state}${mile ? ' is-mile' : ''}" data-lv="${n}" style="--c1:${c.tint[0]};--c2:${c.tint[1]}"><div class="lv-mark"><b>${n}</b>${open ? '<i>✓</i>' : next ? '' : '<i>🔒</i>'}</div><div class="lv-items">${next ? `<p class="lv-need">${tr(`${need} XP to go`, `再 ${need} 經驗就解鎖`, `再 ${need} 经验就解锁`)}</p>` : ''}${items.join('')}${extra.join('')}</div></li>`;
    }
    function daily() {
      const q = ctx.quests(), s = ctx.streak(), week = Math.min(7, s.n);
      const all = q.every(x => x.done);
      return `<section class="dq-streak"><div><b>${tr(`Day ${s.n} in a row`, `連續第 ${s.n} 天`, `连续第 ${s.n} 天`)}</b><small>${tr(`First visit of the day: +${J.streakXp(s.n)} XP · best ${s.best}`, `每天第一次見面 +${J.streakXp(s.n)} XP · 最長 ${s.best} 天`, `每天第一次见面 +${J.streakXp(s.n)} XP · 最长 ${s.best} 天`)}</small></div><span class="dq-dots" aria-hidden="true">${[...Array(7)].map((_, i) => `<i class="${i < week ? 'on' : ''}"></i>`).join('')}</span></section>
        <h4>${tr('Today’s wishes', '今天的小願望', '今天的小愿望')}<small>${tr(`+${J.QUEST_XP} XP each`, `每項 +${J.QUEST_XP} XP`, `每项 +${J.QUEST_XP} XP`)}</small></h4>
        <ul class="dq-list">${q.map(x => `<li class="${x.done ? 'is-done' : ''}"><i>${x.done ? '✓' : ''}</i><span>${esc(say(x.name))}</span><b>${Math.min(x.count, x.n)} / ${x.n}</b><u style="--p:${Math.min(1, x.count / x.n)}"></u></li>`).join('')}</ul>
        <p class="dq-all ${all ? 'is-done' : ''}">${all ? tr('All done. Same time tomorrow?', '全部完成！明天也要來喔。', '全部完成！明天也要来哦。') : tr(`Finish all three for another +${J.QUEST_ALL} XP`, `三項都完成再 +${J.QUEST_ALL} XP`, `三项都完成再 +${J.QUEST_ALL} XP`)}</p>
        ${ctx.care()}`;
    }
    function diary() {
      const lv = ctx.level();
      if (view.page) {
        const c = J.chapters[view.page - 1];
        return `<article class="diary-page" style="--c1:${c.tint[0]};--c2:${c.tint[1]}"><header><button type="button" data-page="0">← ${tr('All pages', '所有日記', '所有日记')}</button><small>${tr(`Page ${c.n}`, `第 ${c.n} 頁`, `第 ${c.n} 页`)} · Lv ${c.to}</small></header><h4>${c.icon} ${esc(say(c.page.name))}</h4>${say(c.page.text).split('\n').map(p => `<p>${esc(p)}</p>`).join('')}<footer>Yuki 🐾</footer></article>`;
      }
      return `<p class="diary-lead">${tr('She writes a page every five levels.', '每升五級，她會寫下一頁。', '每升五级，她会写下一页。')}</p><ol class="diary-list">${J.chapters.map(c => lv >= c.to
        ? `<li><button type="button" data-page="${c.n}" style="--c1:${c.tint[0]}"><span>${c.icon}</span><b>${esc(say(c.page.name))}</b><small>Lv ${c.to}</small></button></li>`
        : `<li><button type="button" data-locked="${c.to}" class="is-locked"><span>🔒</span><b>${tr('Not written yet', '還沒寫到這裡', '还没写到这里')}</b><small>Lv ${c.to}</small></button></li>`).join('')}</ol>`;
    }

    /* ---------- tiles ---------- */
    function tile({attr, on, inner, name, lock = 0, cls = ''}) {
      return `<button type="button" class="tile ${cls}${lock ? ' is-locked' : ''}" ${lock ? `data-locked="${lock}"` : attr} ${on === undefined ? '' : `aria-pressed="${!lock && on}"`} title="${esc(name)}"><span class="tile-art">${inner}</span><span class="tile-name">${esc(name)}</span>${lock ? `<em>Lv ${lock}</em>` : ''}</button>`;
    }
    const reward = (r, on = isOn(r)) => tile({attr: action(r), on, inner: thumb(r), name: say(r.name), lock: got(r) ? 0 : r.lv});
    const none = (attr, on, label, icon = '✕') => tile({attr, on, inner: `<span class="t-emoji t-none">${icon}</span>`, name: label});

    function picker(group) {
      const all = ctx.choices[group].filter(id => id !== 'roll' || ctx.form() === 'cat');
      const open = all.filter(ctx.unlocked), closed = all.filter(id => !ctx.unlocked(id));
      const plain = {fish: '🐠', yarn: '🧶', spin: '🌀', guitar: '🎸', chase: '⚽', jump: '🐇', run: '💨', butterfly: '🦋', roll: '🐈'};
      const cell = id => {
        const r = J.byId[id], no = ctx.available(id), pinned = ctx.favorite(group) === id;
        const inner = group === 'feed' ? `<span class="t-svg t-food">${window.YukiProps.food(id)}</span>` : `<span class="t-emoji">${r?.icon || plain[id]}</span>`;
        return `<div class="tile-cell">${tile({attr: `data-use="${group}:${id}"`, inner, name: ctx.choiceName(id), cls: no ? 'is-off' : ''})}${no ? '' : `<button type="button" class="y-pin" data-favorite="${group}:${id}" aria-pressed="${pinned}" aria-label="${esc(`${tr('Pin as default', '設為首選', '设为首选')} · ${ctx.choiceName(id)}`)}">${pinned ? '★' : '☆'}</button>`}</div>`;
      };
      const next = closed[0] && J.byId[closed[0]];
      return `<div class="y-picker"><button type="button" data-tab="act">← ${ctx.actName(group)}</button><small>${tr('☆ sets the default', '☆ 設為首選', '☆ 设为首选')}</small></div>
        <div class="tiles">${open.map(cell).join('')}${next ? `<div class="tile-cell">${reward(next)}</div>` : ''}</div>
        ${closed.length > 1 ? `<p class="tile-more">${tr(`${closed.length - 1} more later in the journey`, `之後的旅程還有 ${closed.length - 1} 種`, `之后的旅程还有 ${closed.length - 1} 种`)}</p>` : ''}`;
    }

    function wardrobe() {
      const cat = ctx.wearView() === 'cat', s = ctx.worn(), t = ctx.copy;
      const cats = cat ? [['coat', '🐈', tr('Coat', '毛色', '毛色')], ['look', '🎀', tr('Looks', '裝扮', '装扮')]] : [['outfit', '👗', tr('Outfits', '服裝', '服装')], ['acc', '🎩', tr('Head', '頭飾', '头饰')]];
      cats.push(['back', '🦋', tr('Back', '背飾', '背饰')], ['scene', '🏞️', tr('Places', '場景', '场景')], ['style', '✨', tr('Style', '風格', '风格')]);
      if (!cats.some(([id]) => id === view.wear)) view.wear = cats[0][0];
      const forms = ctx.hasCat() ? `<div class="wear-forms" role="tablist">${['girl', 'cat'].map(f => `<button type="button" role="tab" data-wear-view="${f}" aria-selected="${(f === 'cat') === cat}">${f === 'cat' ? '🐾' : '✨'} ${esc(ctx.cl(f === 'cat' ? 'catWear' : 'girlWear'))}</button>`).join('')}</div>` : '';
      const own = ['coat', 'look', 'outfit', 'acc'].includes(view.wear) && (cat ? 'cat' : 'girl') !== ctx.form();
      const body = {outfit: outfits, acc: heads, coat: coats, look: looks, back: () => {
        const list = J.ofKind('back');
        return `<div class="tiles is-wide">${none('data-back="none"', s.back === 'none', t().accNone)}${list.map(r => reward(r)).join('')}</div>`;
      }, scene: () => `<div class="tiles is-wide">${none('data-scene="none"', s.scene === 'none', tr('No place', '不放場景', '不放场景'))}${J.ofKind('scene').map(r => reward(r)).join('')}</div>${photoRow()}`, style}[view.wear]();
      return `<div class="wardrobe">${forms}${own ? `<small class="wear-hint">${esc(ctx.cl(cat ? 'wearToCat' : 'wearToGirl'))}</small>` : ''}
        <div class="wear-cats" role="tablist" style="--n:${cats.length}">${cats.map(([id, icon, label]) => `<button type="button" role="tab" data-wear="${id}" aria-selected="${view.wear === id}"><span aria-hidden="true">${icon}</span>${esc(label)}</button>`).join('')}</div>${body}</div>`;
    }
    const photoRow = () => {
      const r = J.byId.photo;
      return `<button type="button" class="photo-row${got(r) ? '' : ' is-locked'}" ${got(r) ? 'data-booth' : `data-locked="${r.lv}"`}><span>📸</span><b>${esc(say(r.name))}</b><small>${esc(say(r.note))}</small><em>${got(r) ? '›' : `🔒 Lv ${r.lv}`}</em></button>`;
    };
    function outfits() {
      const s = ctx.worn(), all = ctx.outfits(), of = kind => J.ofKind('outfit').filter(r => (r.lv % 5 === 0) === (kind === 'mile'));
      const mine = J.byId[s.outfit], groups = [['daily', tr('Everyday', '日常', '日常'), all.filter(o => !o.level).length], ['mile', tr('Milestone', '里程碑', '里程碑'), of('mile').length], ['cos', 'Cosplay', of('cos').length]];
      if (!view.group) view.group = mine?.kind === 'outfit' ? mine.lv % 5 ? 'cos' : 'mile' : 'daily';
      const tab = `<div class="wear-groups" role="tablist">${groups.map(([id, label, n]) => `<button type="button" role="tab" data-group="${id}" aria-selected="${view.group === id}">${esc(label)} <small>${id === 'daily' ? n : `${of(id).filter(got).length}/${n}`}</small></button>`).join('')}</div>`;
      if (view.group !== 'daily') return `${tab}<div class="tiles is-tall">${of(view.group).map(r => reward(r)).join('')}</div>`;
      return `${tab}<div class="tiles is-tall">${none('data-outfit="auto"', s.outfit === 'auto', ctx.copy().accAuto, '✦')}${all.filter(o => !o.level).map(o => tile({attr: `data-outfit="${o.id}"`, on: o.id === s.outfit, inner: `<img src="${o.sheet}${o.thumb || 'heads.webp'}" alt="" loading="lazy" width="64" height="64">`, name: o.name?.[ctx.locale()] || o.id})).join('')}</div>`;
    }
    function heads() {
      const s = ctx.worn(), table = ctx.accessories(), L = ctx.locale();
      return `<div class="tiles">${none('data-acc="auto"', s.acc === 'auto', ctx.copy().accAuto, ctx.autoIcon())}${none('data-acc="none"', s.acc === 'none', ctx.copy().accNone)}
        ${J.ofKind('acc').map(r => reward(r)).join('')}${Object.entries(table).filter(([id]) => !J.byId[id]).map(([id, a]) => tile({attr: `data-acc="${id}"`, on: s.acc === id, inner: `<span class="t-svg">${a.svg}</span>`, name: a.name[L]})).join('')}</div>`;
    }
    function coats() {
      const s = ctx.worn();
      return `<div class="tiles is-tall">${tile({attr: 'data-coat="white"', on: s.coat === 'white', inner: `<img src="${ctx.catBase}thumb.webp" alt="" width="64" height="64">`, name: tr('Snow white', '雪白', '雪白')})}${J.ofKind('coat').map(r => reward(r)).join('')}</div>`;
    }
    function looks() {
      const s = ctx.worn(), W = ctx.catWardrobe(), L = ctx.locale(), auto = ctx.copy().accAuto, bare = ctx.copy().accNone;
      const slot = (key, table, choice) => `<div class="tiles is-small">${none(`data-cat-${key}="auto"`, choice === 'auto', auto, ctx.autoIcon())}${none(`data-cat-${key}="none"`, choice === 'none', bare)}${Object.entries(table).map(([id, a]) => tile({attr: `data-cat-${key}="${id}"`, on: choice === id, inner: `<span class="t-svg">${a.svg}</span>`, name: a.name[L], lock: J.byId[id] && !got(J.byId[id]) ? J.byId[id].lv : 0})).join('')}</div>`;
      return `<p>${esc(ctx.cl('looksLabel'))}</p><div class="tiles is-small">${none('data-cat-look="auto"', s.catHead === 'auto' && s.catNeck === 'auto', auto, ctx.autoIcon())}${none('data-cat-look="none"', s.catHead === 'none' && s.catNeck === 'none', ctx.cl('lookNone'), '🐱')}${Object.entries(W.looks).map(([id, l]) => tile({attr: `data-cat-look="${id}"`, on: s.catHead === (l.head || 'none') && s.catNeck === (l.neck || 'none'), inner: `<span class="t-svg t-look">${l.head ? W.head[l.head].svg : ''}${l.neck ? W.neck[l.neck].svg : ''}</span>`, name: l.name[L]})).join('')}</div>
        <p>${esc(ctx.cl('headLabel'))}</p>${slot('head', W.head, s.catHead)}<p>${esc(ctx.cl('neckLabel'))}</p>${slot('neck', W.neck, s.catNeck)}`;
    }
    function style() {
      const s = ctx.worn(), lv = ctx.level(), mine = ctx.titleOf();
      const toggle = r => `<button type="button" class="style-toggle${got(r) ? '' : ' is-locked'}" ${got(r) ? action(r) : `data-locked="${r.lv}"`} aria-pressed="${got(r) && isOn(r)}"><span>${r.icon}</span><b>${esc(say(r.name))}</b><small>${esc(say(r.note))}</small><em>${got(r) ? '' : `Lv ${r.lv}`}<i></i></em></button>`;
      const plates = [J.byId.gold, J.byId['plate-neon'], J.byId['plate-stellar']];
      return `<p>${tr('Title', '稱號', '称号')}</p><div class="title-chips">${J.chapters.map(c => lv >= c.to ? `<button type="button" data-title="${c.n}" aria-pressed="${mine === c.n}">${esc(say(c.title))}</button>` : `<button type="button" class="is-locked" data-locked="${c.to}">Lv ${c.to}</button>`).join('')}</div>
        <p>${tr('Nameplate', '名牌', '名牌')}</p><div class="tiles is-plate">${none('data-plate="none"', !ctx.effectsOn('gold'), tr('Hidden', '不顯示', '不显示'))}${plates.map(r => tile({attr: `data-plate="${r.id.replace('plate-', '')}"`, on: ctx.effectsOn('gold') && s.plate === r.id.replace('plate-', ''), inner: thumb(r), name: say(r.name), lock: got(r) ? 0 : r.lv})).join('')}</div>
        <p>${tr('Effects', '特效', '特效')}</p>${J.ofKind('effect').filter(r => r.id !== 'gold').map(toggle).join('')}
        <p>${tr('Site theme', '網頁主題', '网页主题')}</p>${toggle(J.byId.starsea)}`;
    }

    /* ---------- the milestone card ---------- */
    function card(lv) {
      const c = J.chapterOf(lv), list = J.at(lv), dress = list.find(r => r.kind === 'outfit'), o = dress && outfitOf(dress.id), last = lv === J.MAX;
      const el = document.createElement('div');
      el.className = `yuki-card${last ? ' is-last' : ''}`; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'yuki-card-title');
      el.style.setProperty('--c1', c.tint[0]); el.style.setProperty('--c2', c.tint[1]);
      el.innerHTML = Art.unique(`<div class="yc-box"><button type="button" class="yc-close" data-card="close" aria-label="${tr('Close', '關閉', '关闭')}">✕</button>
        <div class="yc-art">${o ? `<div class="yc-back">${Art.scene(list.find(r => r.kind === 'scene')?.id || 'galaxy')}</div><i class="yc-figure" style="--ratio:${o.ratio};background-image:url('${o.sheet}pet.webp')"></i>` : `<span class="yc-icon">${c.icon}</span>`}</div>
        <div class="yc-body"><small>${last ? tr('The end of the map', '地圖的盡頭', '地图的尽头') : tr(`Chapter ${c.n} complete`, `第 ${c.n} 章完成`, `第 ${c.n} 章完成`)} · Lv ${lv}</small><h3 id="yuki-card-title">${esc(say(c.name))}</h3>
        <ul>${list.map(r => `<li>${thumb(r)}<span><b>${esc(say(r.name))}</b><small>${esc(kindName(r))}</small></span></li>`).join('')}<li><span class="t-emoji">🎀</span><span><b>${esc(say(c.title))}</b><small>${tr('Title', '稱號', '称号')}</small></span></li><li><span class="t-emoji">📖</span><span><b>${esc(say(c.page.name))}</b><small>${tr('Diary', '日記', '日记')}</small></span></li></ul>
        <div class="yc-actions">${o ? `<button type="button" class="is-main" data-card="wear">${tr('Try it on', '換上看看', '换上看看')}</button>` : ''}<button type="button" class="${o ? '' : 'is-main'}" data-card="read">${last ? tr('Read her letter', '讀她的信', '读她的信') : tr('Read the diary', '讀日記', '读日记')}</button></div></div></div>`);
      return el;
    }

    /* ---------- instant camera ----------
       Drawn onto a canvas from the same sheets and SVGs that are on screen. Nothing is uploaded: the photo is made here
       and only leaves as a file when the visitor saves it. */
    const POSES = {girl: [2, 0, 4, 3, 6], cat: ['happy', 'sit', 'belly', 'stand', 'lie', 'swipe']};
    const svgImage = (code, w, h) => loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(code.replace(/^\s*<svg/, `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"`).replace(/&nbsp;/g, ' ')));
    const boxOf = code => code.match(/viewBox="([-\d. ]+)"/)[1].split(' ').map(Number);
    async function shoot(canvas, {scene, pose, caption, filter}) {
      const c = canvas.getContext('2d'), P = {x: 54, y: 54, w: 792, h: 792}, cat = ctx.form() === 'cat';
      canvas.width = 900; canvas.height = 1080;
      const paper = '#fffdf8';
      const look = ctx.look(), jobs = [scene !== 'none' ? svgImage(Art.scene(scene), 1330, 792) : null, loadImage(cat ? look.catSheet : look.sheet)];
      const back = look.back !== 'none' && Art.backs[look.back];
      jobs.push(back ? svgImage(back.svg, 888, 888) : null);
      const wear = cat ? ctx.catWear(pose) : look.acc ? [{...look.acc}] : [];
      const pieces = await Promise.all(wear.map(w => { const [, , vw, vh] = boxOf(w.svg); return svgImage(w.svg, 400, 400 * vh / vw).then(img => ({...w, img, tall: vh / vw})); }));
      const face = getComputedStyle(document.documentElement).getPropertyValue('--type-yuki') || 'sans-serif';
      // A canvas never asks for a web font by itself: fetch every part of the family these letters need first.
      await document.fonts?.load(`600 48px ${face}`, `${caption}Yuki0123456789`).catch(() => {});
      const [bg, sheet, wings] = await Promise.all(jobs);
      c.fillStyle = paper; c.fillRect(0, 0, 900, 1080);
      c.save(); c.beginPath(); c.rect(P.x, P.y, P.w, P.h); c.clip();
      if (bg) { const w = P.h * 420 / 250; c.drawImage(bg, P.x + (P.w - w) / 2, P.y, w, P.h); }
      else {
        const g = c.createLinearGradient(0, P.y, 0, P.y + P.h), ch = J.chapterOf(ctx.level());
        g.addColorStop(0, ch.tint[1]); g.addColorStop(1, ch.tint[0]); c.fillStyle = g; c.fillRect(P.x, P.y, P.w, P.h);
        c.fillStyle = '#ffffff55'; for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(P.x + (i * 173) % P.w, P.y + (i * 251) % P.h, 5 + i % 4 * 4, 0, 7); c.fill(); }
      }
      const H = cat ? 640 : 690, W = H * (cat ? 350 / 306 : look.ratio), left = P.x + (P.w - W) / 2 - (cat ? W * .1 : 0), top = P.y + P.h - H - (cat ? 14 : 22);
      c.fillStyle = '#2b1b3a2e'; c.beginPath(); c.ellipse(P.x + P.w / 2, P.y + P.h - 26, cat ? 220 : 130, 17, 0, 0, 7); c.fill();
      if (wings && !cat) c.drawImage(wings, left + W / 2 - H / 2, top, H, H);
      const n = look.frames, f = cat ? look.catFrames.indexOf(pose) : pose, cw = sheet.width / (cat ? look.catFrames.length : n);
      if (wings && cat) { const at = ctx.catBack(pose); if (at) { const s = W * at.size; c.save(); c.translate(left + at.x * W, top + at.y * H); c.rotate(at.rot * Math.PI / 180); c.drawImage(wings, -s / 2, -s * .32, s, s); c.restore(); } }
      c.drawImage(sheet, f * cw, 0, cw, sheet.height, left, top, W, H);
      for (const p of pieces) {
        // The same placement the stylesheet does, in canvas units.
        const at = p.at(W, H, pose), w = at.w, h = w * p.tall;
        c.save(); c.translate(left + at.x, top + at.y); c.rotate(at.rot * Math.PI / 180); c.drawImage(p.img, -w * p.ax, -h * p.ay, w, h); c.restore();
      }
      if (filter === 'warm') { c.globalCompositeOperation = 'soft-light'; c.fillStyle = '#ffb36b66'; c.fillRect(P.x, P.y, P.w, P.h); }
      if (filter === 'film') { c.globalCompositeOperation = 'saturation'; c.fillStyle = '#80808099'; c.fillRect(P.x, P.y, P.w, P.h); c.globalCompositeOperation = 'soft-light'; c.fillStyle = '#d8a06a55'; c.fillRect(P.x, P.y, P.w, P.h); }
      c.globalCompositeOperation = 'source-over';
      const v = c.createRadialGradient(450, 450, 330, 450, 450, 640); v.addColorStop(0, '#0000'); v.addColorStop(1, '#22123033'); c.fillStyle = v; c.fillRect(P.x, P.y, P.w, P.h);
      c.restore();
      c.strokeStyle = '#00000018'; c.lineWidth = 2; c.strokeRect(P.x, P.y, P.w, P.h);
      c.fillStyle = '#4a3a55'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = `600 48px ${face}`;
      let size = 48; while (c.measureText(caption).width > 560 && size > 24) c.font = `600 ${--size}px ${face}`;
      c.fillText(caption, 62, 935);
      c.font = `500 28px ${face}`; c.fillStyle = '#8b7a94';
      const d = new Date(); c.fillText(`${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}  ·  Lv ${ctx.level()}`, 64, 1000);
      c.textAlign = 'right'; c.font = `600 40px ${face}`; c.fillStyle = '#c9578b'; c.fillText('Yuki 🐾', 842, 968);
    }
    function booth() {
      const cat = ctx.form() === 'cat', open = J.ofKind('scene').filter(got), worn = ctx.worn();
      const b = view.booth = {scene: worn.scene !== 'none' ? worn.scene : open.at(-1)?.id || 'none', pose: POSES[cat ? 'cat' : 'girl'][0], line: 0, filter: ''};
      const lines = [say(J.chapterOf(ctx.level()).name), ctx.worn().outfitName, tr('with my favourite visitor', '和最喜歡的你', '和最喜欢的你'), tr('a very good day', '今天是好日子', '今天是好日子')].filter(Boolean);
      const el = document.createElement('div');
      el.className = 'yuki-booth'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', say(J.byId.photo.name));
      el.innerHTML = `<div class="yb-box"><header><b>📸 ${esc(say(J.byId.photo.name))}</b><button type="button" data-shot="close" aria-label="${tr('Close', '關閉', '关闭')}">✕</button></header>
        <div class="yb-view"><canvas role="img" aria-label="${tr('A photo of Yuki', 'Yuki 的照片', 'Yuki 的照片')}"></canvas><i class="yb-flash"></i></div>
        <div class="yb-tools"><div class="yb-scenes">${[['none', null], ...open.map(r => [r.id, r])].map(([id, r]) => `<button type="button" data-shot-scene="${id}" aria-pressed="${b.scene === id}" aria-label="${esc(r ? say(r.name) : tr('Plain', '素色背景', '素色背景'))}">${r ? Art.unique(Art.scene(id)) : '<span>◐</span>'}</button>`).join('')}</div>
        <div class="yb-row"><button type="button" data-shot="pose">🐾 ${tr('Pose', '換姿勢', '换姿势')}</button><button type="button" data-shot="line">✎ ${tr('Caption', '換文字', '换文字')}</button><button type="button" data-shot="filter">◑ ${tr('Tone', '換色調', '换色调')}</button></div>
        <button type="button" class="is-main" data-shot="save">${tr('Save the photo', '儲存照片', '保存照片')}</button><small>${tr('Made on this device. Nothing is uploaded.', '照片只在這台裝置上產生，不會上傳。', '照片只在这台设备上生成，不会上传。')}</small></div></div>`;
      const canvas = el.querySelector('canvas');
      let turn = 0;
      const render = () => { const mine = ++turn, draft = document.createElement('canvas'); return (document.fonts?.ready || Promise.resolve()).then(() => shoot(draft, {...b, caption: lines[b.line % lines.length]})).then(() => { if (mine !== turn) return; canvas.width = draft.width; canvas.height = draft.height; canvas.getContext('2d').drawImage(draft, 0, 0); el.dataset.ready = '1'; }).catch(error => { el.dataset.error = String(error); }); };
      const flash = () => { const f = el.querySelector('.yb-flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); };
      el.addEventListener('click', event => {
        const s = event.target.closest('[data-shot-scene]'), a = event.target.closest('[data-shot]')?.dataset.shot;
        if (s) { b.scene = s.dataset.shotScene; el.querySelectorAll('[data-shot-scene]').forEach(x => x.setAttribute('aria-pressed', String(x === s))); render(); }
        else if (a === 'pose') { const list = POSES[cat ? 'cat' : 'girl']; b.pose = list[(list.indexOf(b.pose) + 1) % list.length]; render(); }
        else if (a === 'line') { b.line++; render(); }
        else if (a === 'filter') { b.filter = {'': 'warm', warm: 'film', film: ''}[b.filter]; render(); }
        else if (a === 'save') {
          flash();
          canvas.toBlob(blob => { const url = URL.createObjectURL(blob), link = document.createElement('a'); link.href = url; link.download = `yuki-lv${ctx.level()}.png`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 4000); ctx.onPhoto(); });
        } else if (a === 'close' || event.target === el) ctx.closeBooth();
      });
      render();
      return el;
    }

    const own = draw => (...args) => Art.unique(draw(...args));
    return {view, levels: own(levels), wardrobe: own(wardrobe), picker: own(picker), card, booth, name: r => say(r.name)};
  };
})();
