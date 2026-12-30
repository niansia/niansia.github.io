/* Niansia's portfolio shell: no commands leave the browser. */
(() => {
  'use strict';
  const root = document.querySelector('[data-terminal-app]');
  if (!root || !window.NIANSIA_COPY || !window.NIANSIA_PROJECTS || !window.NIANSIA_TERMINAL) return;
  const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const store = { get(key, fallback) { try { return localStorage.getItem(`niansia-${key}`) ?? fallback; } catch { return fallback; } }, set(key,value) { try { localStorage.setItem(`niansia-${key}`,value); } catch {} } };
  const BASE_PATHS = ['home','about','projects','research','papers','blog','atlas','activity','contact','hobbies','guestbook','cv','help'];
  const BASE_FILES = ['start.sh','about.md','projects/','research.md','papers.bib','blog/','atlas.svg','activity.log','contact.txt','hobbies.md','guestbook.md','cv.pdf','help'];
  const NAV_ICONS = {home:'home',about:'person',projects:'folder',research:'research',papers:'paper',blog:'pen',atlas:'atlas',activity:'activity',contact:'mail',hobbies:'heart',guestbook:'chat',cv:'badge',help:'help'};
  const cvState = () => { const s = window.NIANSIA_CV?.status || 'hidden'; return s === 'locked' && new URLSearchParams(location.search).get('cv') === 'preview' ? 'preview' : s; };
  const paths = BASE_PATHS.filter(p => p !== 'cv' || cvState() !== 'hidden');
  const files = paths.map(p => BASE_FILES[BASE_PATHS.indexOf(p)]);
  const navLabel = (p, c = t()) => c.nav[BASE_PATHS.indexOf(p)];
  const themeGroups = [['classic',['sakura','light','dark','matcha','retro']],['wa',['fuji','aizome','momiji','yozakura','washi','asagi']],['glass',['glass','glass-night']]];
  const themes = themeGroups.flatMap(([, list]) => list);
  const darkThemes = ['dark','retro','yozakura','glass-night'];
  const themePairs = {sakura:'yozakura',yozakura:'sakura',glass:'glass-night','glass-night':'glass'}; // the moon/sun button flips to the matching light/dark twin
  const themeColors = {light:'#edf0f7',dark:'#101117',sakura:'#fbf0f4',matcha:'#eef2e8',retro:'#060a07',fuji:'#efe8fb',aizome:'#e8edf3',momiji:'#fbefe6',yozakura:'#110f1c',washi:'#f5f1e8',asagi:'#ecf7f6',glass:'#dfe8ff','glass-night':'#070914'};
  const icons = {
    atlas:'M6 8a2.3 2.3 0 1 1 0-4.6A2.3 2.3 0 0 1 6 8Zm12 3a2.3 2.3 0 1 1 0-4.6A2.3 2.3 0 0 1 18 11ZM9 21a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5ZM8.4 6.2l7.3 1.9m.9 2.5-6 6M6.4 8l2 8M18 16v5m-2.5-2.5h5',
    activity:'M3 12h4l3-9 4 18 3-9h4',
    terminal:'m4 5 6 7-6 7m9 0h7', file:'M14 2H6a2 2 0 0 0-2 2v16h16V8zM14 2v6h6M8 13h8M8 17h5',
    folder:'M3 7V4h6l2 3h10v13H3z', pen:'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4M14 20h6', research:'M9 3h6m-5 0v7l-5 9q-1 2 2 2h10q3 0 2-2l-5-9V3M8 15h8',
    mail:'M3 5h18v14H3zM3 5l9 8 9-8', help:'M9 8a3 3 0 1 1 5 3l-2 2v1M12 18h.01',
    sun:'M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0',
    moon:'M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z', pause:'M8 5v14M16 5v14', play:'m8 4 12 8-12 8z',
    paw:'M8 14q4-5 8 0l2 4q0 4-6 1-6 3-6-1zM5 7v3M10 4v3M15 4v3M20 7v3',
    arrow:'M4 12h15m-6-6 6 6-6 6', close:'m6 6 12 12M6 18 18 6', chat:'M4 4h16v13H9l-5 4z', link:'M8 16 16 8M10 4h10v10M5 9H3v12h12v-2', copy:'M8 8h12v12H8zM4 16H2V2h14v2', heart:'M12 20 3 11C-2 3 8-1 12 6c4-7 14-3 9 5z',
    palette:'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.4-2.2-.7-1.3.2-2.8 1.7-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10zM7.5 11h.01M10 7h.01M15 7.5h.01',
    spark:'M12 3v5m0 8v5M3 12h5m8 0h5M6 6l3 3m6 6 3 3M6 18l3-3m6-6 3-3',
    badge:'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3', paper:'M6 2h9l4 4v16H6zM14 2v5h5M9 11h7M9 15h7M9 19h4', bolt:'M13 2 4 14h7l-1 8 9-12h-7z',
    search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4.2-4.2', compass:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm3.5 5.5-2 5-5 2 2-5z', book:'M4 5q4-2 8 0v15q-4-2-8 0zM12 5q4-2 8 0v15q-4-2-8 0z', lock:'M6 11h12v10H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 15v2', clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4.5V12l3 2', download:'M12 3v12m-5-5 5 5 5-5M4 20h16'
  };
  Object.assign(icons, {chevDown:'m6 9 6 6 6-6', chevUp:'m6 15 6-6 6 6', trash:'M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v6M14 11v6', horizon:'M3 17h18M6.5 17a5.5 5.5 0 0 1 11 0M12 6v2.5M5.6 10.2l1.7 1.7M18.4 10.2l-1.7 1.7M8 20.5h8', instagram:'M4 8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM16.8 7.2h.01',
    threads:'M15.4 11.4c0 2.7-1.3 4.2-3.1 4.2-1.3 0-2.2-.8-2.2-1.9 0-1.3 1.2-2.1 3.1-2.1 3 0 4.6 1.5 4.6 3.5 0 2.4-2.1 4-4.9 4-3.8 0-6.2-2.8-6.2-7.1S9.1 4.9 12.6 4.9c2.5 0 4.1 1.2 4.8 3.3',
    discord:'M7.2 7q4.8-1.8 9.6 0 2.4 3.4 2.7 9-2 1.6-4.4 2l-1-1.7q-2.1.5-4.2 0l-1 1.7q-2.4-.4-4.4-2 .3-5.6 2.7-9zM9.6 12.6h.01M14.4 12.6h.01'});
  // The GitHub mark (Octicons mark-github, MIT), filled rather than stroked like the rest of the set.
  const ghMark = '<svg class="icon gh-mark" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';
  Object.assign(icons, {
    home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
    person:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
    folder:'M2 7V5q0-2 2-2h5l3 3h8q2 0 2 2v10q0 2-2 2H4q-2 0-2-2Zm0 3h20',
    globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',
    rail:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM9 4v16',
    upRight:'M5 19 19 5M6 5h13v13',enter:'M20 5v10H4m5-5-5 5 5 5',more:'M4 12h.5m7.5 0h.5m7.5 0h.5',
    chat:'M21 11.5a9 8.5 0 0 1-12.6 7.8L3 21l1.5-4.7A9 8.5 0 1 1 21 11.5ZM8 12h.1m3.8 0h.1m3.8 0h.1',
    mail:'M5 4h14q3 0 3 3v10q0 3-3 3H5q-3 0-3-3V7q0-3 3-3Zm-2 2 9 7 9-7'
  });
  const icon = (name, cls='') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name] || icons.file}"/></svg>`;
  let locale = root.dataset.locale || 'en';
  let view = root.dataset.initial || 'home', projectId = '', selectedNav = 0, selectedProject = 0;
  let theme = themes.includes(store.get('theme','sakura')) ? store.get('theme','sakura') : 'sakura';
  let toastTimer, commandHistory = [], historyIndex = 0;
  let username = store.get('user','niansia').slice(0,24), historyDraft = '', commandEntries = [];
  const catalogue = window.NIANSIA_TERMINAL.commands;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const t = () => window.NIANSIA_COPY[locale];
  const n = text => String(text).replace('{n}', catalogue.length);
  const projects = () => window.NIANSIA_PROJECTS[locale];
  const $ = selector => root.querySelector(selector);
  /* Animation is four switches (the motion menu): background & interface, pointer effects, Yuki, and page transitions.
     'niansia-motion-parts' keeps them; 'niansia-motion' stays 'off' only when all four are off (older pages read it). */
  const MOTION_PARTS = ['ui', 'cursor', 'yuki', 'pages'];
  const motionParts = (() => {
    let saved = null; try { saved = JSON.parse(store.get('motion-parts', 'null')); } catch {}
    const legacyOff = store.get('motion', 'on') === 'off';
    return Object.fromEntries(MOTION_PARTS.map(k => [k, saved && typeof saved === 'object' ? saved[k] !== false : !legacyOff]));
  })();
  const motion = (part = 'ui') => !reduced.matches && !!motionParts[part];
  const allOff = () => MOTION_PARTS.every(k => !motionParts[k]);
  const langBase = () => locale === 'en' ? '/' : `/${locale.toLowerCase()}/`;
  const emit = (name, detail={}) => window.dispatchEvent(new CustomEvent(`niansia:${name}`, {detail}));
  const yuki = () => window.YUKI;
  const fx = () => window.NIANSIA_FX;

  /* Page-level transitions: a circular reveal from the control that changed the look. */
  function transition(change, origin) {
    if (!document.startViewTransition || !motion() || document.visibilityState !== 'visible') { change(); return; }
    const box = origin?.getBoundingClientRect?.();
    const x = box ? box.left + box.width / 2 : innerWidth - 60, y = box ? box.top + box.height / 2 : 30;
    document.documentElement.style.setProperty('--reveal-x', `${x}px`);
    document.documentElement.style.setProperty('--reveal-y', `${y}px`);
    document.documentElement.dataset.vt = 'reveal';
    const vt = document.startViewTransition(change);
    [vt.ready, vt.updateCallbackDone].forEach(p => p?.catch(() => {}));
    vt.finished.catch(() => {}).finally(() => { if (document.documentElement.dataset.vt === 'reveal') delete document.documentElement.dataset.vt; });
  }
  /* Moving between files: the reading pane slides in the direction of travel (deeper → from the right, back → from the left),
     and a project's title morphs between its directory row and its page. Keyboard moves stay instant. */
  const modKey = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl';
  const depthOf = (v, id) => v === 'home' ? 0 : id ? 2 : 1;
  const titleOf = () => root.querySelector('.project-detail h1');
  function navTransition(change, {dir, from, to}) {
    const html = document.documentElement;
    if (!document.startViewTransition || !motion('pages') || document.visibilityState !== 'visible' || html.dataset.vt) { change(); return; }
    const named = [];
    const name = (el, n) => { if (el) { el.style.viewTransitionName = n; named.push(el); } };
    name(from, 'vt-title');
    html.dataset.vt = 'nav'; html.dataset.vtDir = dir;
    const vt = document.startViewTransition(() => { named.forEach(el => { el.style.viewTransitionName = ''; }); named.length = 0; change(); if (from) name(to?.(), 'vt-title'); });
    [vt.ready, vt.updateCallbackDone].forEach(p => p?.catch(() => {}));
    vt.finished.catch(() => {}).finally(() => { named.forEach(el => { el.style.viewTransitionName = ''; }); if (html.dataset.vt === 'nav') { delete html.dataset.vt; delete html.dataset.vtDir; } });
  }
  function setTheme(next, origin) {
    next = themes.includes(next) ? next : 'sakura';
    const changed = next !== theme;
    theme = next; store.set('theme', theme);
    const apply = () => {
      document.documentElement.dataset.theme = theme;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[theme]);
      paintThemeControls();
      emit('theme', {theme});
    };
    if (!changed) { apply(); return; }
    transition(apply, origin);
  }
  function darkAppearance() {
    const skin = document.documentElement.dataset.fskin;
    return skin ? ['halloween','nye'].includes(skin) : darkThemes.includes(theme);
  }
  function paintThemeControls() {
    const button = $('[data-action="theme"]');
    if (button) { button.innerHTML = icon(darkAppearance() ? 'sun' : 'moon'); button.setAttribute('aria-pressed', String(darkAppearance())); }
    const baseVisible=!document.documentElement.dataset.fskin;
    root.querySelectorAll('[data-theme-pick]').forEach(el => el.setAttribute('aria-pressed', String(baseVisible && el.dataset.themePick === theme)));
  }
  /* Style picker: hovering or arrowing onto a style previews it on the whole page; only a click keeps it. */
  const styleCopy=()=>({en:{hint:'Hover to preview · click to keep',light:'light',dark:'dark'},'zh-TW':{hint:'滑過預覽 · 點一下套用',light:'淺色',dark:'深色'},'zh-CN':{hint:'滑过预览 · 点一下套用',light:'浅色',dark:'深色'}}[locale]);
  const typeLabels=()=>({
    en:['Typography','Follow theme','Easy reading'],
    'zh-TW':['字體','隨主題','易讀模式'],
    'zh-CN':['字体','随主题','易读模式']
  }[locale]);
  const typeMode=()=>document.documentElement.dataset.typeMode==='readable'?'readable':'theme';
  function typeChoices() {
    const [label,themeLabel,readLabel]=typeLabels();
    return `<div class="type-choices" role="group" aria-label="${label}"><strong>${label}</strong>
      ${['theme','readable'].map((mode,i)=>`<button type="button" data-type-mode-pick="${mode}" aria-pressed="${typeMode()===mode}"><span aria-hidden="true" translate="no">Aa</span>${i?readLabel:themeLabel}</button>`).join('')}
    </div>`;
  }
  function chooseType(mode) {
    endPreview();
    if(mode===typeMode())return;
    store.set('type-mode',mode);
    document.documentElement.dataset.typeMode=mode;
    root.querySelectorAll('[data-type-mode-pick]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.typeModePick===mode)));
    emit('typography',{mode});
    moveIndicator();
  }
  let previewing=null;
  // No festival skin means no data-fskin attribute at all (an empty one would still match :root[data-fskin]).
  function setSkinAttr(id) { if (id) document.documentElement.dataset.fskin = id; else delete document.documentElement.dataset.fskin; }
  function previewTheme(name) {
    if (!themes.includes(name)) return;
    const html=document.documentElement;
    if (previewing===null) previewing={fskin:html.dataset.fskin||''};
    setSkinAttr(''); html.dataset.theme=name;
    root.querySelectorAll('[data-theme-pick]').forEach(el=>el.classList.toggle('is-previewing',el.dataset.themePick===name&&name!==theme));
  }
  function endPreview() {
    if (previewing===null) return;
    const html=document.documentElement;
    html.dataset.theme=theme; setSkinAttr(previewing.fskin); previewing=null;
    root.querySelectorAll('.is-previewing').forEach(el=>el.classList.remove('is-previewing'));
  }
  /* Choosing a style (picker, palette or Yuki): keep the preview, and step out of a festival skin so the style shows. */
  function pickTheme(name, origin) {
    if (previewing) { setSkinAttr(previewing.fskin); previewing=null; }
    root.querySelectorAll('.is-previewing').forEach(el=>el.classList.remove('is-previewing'));
    const f=window.NIANSIA_FESTIVAL?.active();
    if (f&&festSkinOn(f)) { store.set('fest-skin',`off:${f.key}`); applyFestival(); }
    setTheme(name, origin);
  }
  function toggleTheme(origin) {
    const dark = darkAppearance();
    const next = dark===darkThemes.includes(theme) ? themePairs[theme] || (dark ? 'sakura':'dark') : theme;
    pickTheme(next,origin);
  }
  function applyMotion() {
    const html = document.documentElement, on = MOTION_PARTS.filter(k => motion(k));
    html.dataset.motion = on.length ? 'on' : 'off';
    MOTION_PARTS.forEach(k => { html.dataset[`fx${k[0].toUpperCase()}${k.slice(1)}`] = motion(k) ? 'on' : 'off'; });
    const button = $('[data-action="motion"]');
    if (button) { button.innerHTML = icon(on.length ? 'pause' : 'play'); button.classList.toggle('is-partial', on.length > 0 && on.length < MOTION_PARTS.length); }
    root.querySelectorAll('[data-motion-part]').forEach(el => { el.setAttribute('aria-checked', String(motionParts[el.dataset.motionPart])); el.disabled = reduced.matches; });
    const all = $('[data-motion-all]'); if (all) { all.textContent = allOff() ? motionCopy().allOn : motionCopy().allOff; all.disabled = reduced.matches; }
    const note = $('.motion-reduced'); if (note) note.hidden = !reduced.matches;
    emit('motion', {on: on.length > 0, parts: Object.fromEntries(MOTION_PARTS.map(k => [k, motion(k)]))});
  }
  // setMotion(on) turns everything on or off; setMotion(on, part) flips one switch.
  function setMotion(on, part) {
    MOTION_PARTS.forEach(k => { if (!part || k === part) motionParts[k] = !!on; });
    store.set('motion-parts', JSON.stringify(motionParts)); store.set('motion', allOff() ? 'off' : 'on'); applyMotion();
  }
  const motionCopy=()=>({
    en:{title:'Animation',allOff:'Turn all off',allOn:'Turn all on',reduced:'Your system asks for reduced motion, so animation stays off.',
      parts:{ui:['Background & interface','Drifting backgrounds, festival particles, carousels, counters'],cursor:['Pointer effects','The little Yuki by the pointer, trails and click bursts'],yuki:['Yuki moving','Walking, playing, performing and her idle animation'],pages:['Page transitions','The card zoom between pages and the slide between sections']}},
    'zh-TW':{title:'動畫效果',allOff:'全部關閉',allOn:'全部開啟',reduced:'系統開啟了「減少動態效果」，所以動畫維持關閉。',
      parts:{ui:['背景與介面','背景流動、節日飄落、卡片輪播、數字跑動'],cursor:['滑鼠特效','游標旁的小 Yuki、拖尾與點擊煙火'],yuki:['Yuki 動作','走動、玩耍、表演與待機動作'],pages:['換頁轉場','換頁時的卡片放大、切換分頁的滑動']}},
    'zh-CN':{title:'动画效果',allOff:'全部关闭',allOn:'全部开启',reduced:'系统开启了“减少动态效果”，所以动画保持关闭。',
      parts:{ui:['背景与界面','背景流动、节日飘落、卡片轮播、数字跑动'],cursor:['鼠标特效','光标旁的小 Yuki、拖尾与点击烟花'],yuki:['Yuki 动作','走动、玩耍、表演与待机动作'],pages:['换页转场','换页时的卡片放大、切换分页的滑动']}}}[locale]);
  const MOTION_ICONS = {ui: 'spark', cursor: 'heart', yuki: 'paw', pages: 'book'};
  function readLocation() {
    locale = location.pathname.startsWith('/zh-tw') ? 'zh-TW' : location.pathname.startsWith('/zh-cn') ? 'zh-CN' : 'en';
    let parts;
    try { parts = decodeURIComponent(location.hash.slice(1)).split('/'); } catch { parts = ['home']; }
    view = paths.includes(parts[0]) ? parts[0] : location.pathname.includes('/work') ? 'projects' : root.dataset.initial || 'home';
    projectId = view === 'projects' && projects().some(p => p.id === parts[1]) ? parts[1] : '';
    selectedNav = paths.indexOf(view);
    if (projectId) selectedProject = projects().findIndex(p => p.id === projectId);
  }
  const primaryTabs = ['home','projects','research','blog'];
  const compact = matchMedia('(max-width: 760px)');
  // A phone keyboard can shrink the visual viewport without changing 100dvh.
  function fitKeyboard() {
    const vp=window.visualViewport;
    if (!vp) return;
    // Tapping Send blurs the field before click. Keep its position until the
    // keyboard actually retracts, including on landscape phones and tablets.
    const typing=vp.scale===1 && vp.height<innerHeight-100 &&
      (document.documentElement.hasAttribute('data-keyboard') || document.activeElement?.matches('input,textarea'));
    document.documentElement.toggleAttribute('data-keyboard',!!typing);
    if(typing) document.documentElement.style.setProperty('--desk-height',vp.height+'px');
    else document.documentElement.style.removeProperty('--desk-height');
  }
  window.visualViewport?.addEventListener('resize',fitKeyboard);
  document.addEventListener('focusin',fitKeyboard);
  document.addEventListener('focusout',fitKeyboard);
  const shortLabel = path => t().desk[path] || navLabel(path);
  // Keep shared festival previews across history entries and language changes.
  const festivalQuery = () => {
    const id=new URLSearchParams(location.search).get('festival');
    return id ? '?festival='+encodeURIComponent(id) : '';
  };
  const route = path => langBase()+(path==='projects'?'work/':'')+festivalQuery()+(['home','projects'].includes(path)?'':'#'+path);
  function tabLink(path) {
    return `<a href="${route(path)}" data-view="${path}">${icon(NAV_ICONS[path])}<span>${shortLabel(path)}</span></a>`;
  }
  const windowLabel=()=>locale==='en'?'Outside the window':'窗外的四季';
  function mobileMenu(c) {
    return `<nav class="phone-tabs" aria-label="${c.files}">${primaryTabs.map(tabLink).join('')}
      <button type="button" data-action="more" aria-haspopup="dialog" aria-controls="phone-menu">${icon('more')}<span>${c.desk.more}</span></button>
    </nav>
    <dialog id="phone-menu" aria-label="${c.desk.more}">
      <header><b>${c.files}</b><button type="button" class="icon-button" data-action="dismiss" aria-label="${c.close}">${icon('close')}</button></header>
      <nav>${paths.filter(p=>!primaryTabs.includes(p)).map(tabLink).join('')}
        <a href="/brief/${pubSeg()}">${icon('file')}${c.desk.brief}</a>
        <button type="button" data-tour="">${icon('compass')}${c.desk.tour}</button>
        <button type="button" data-action="seasons" aria-haspopup="dialog">${icon('horizon')}${windowLabel()}</button>
        <button type="button" data-action="motion-panel">${icon('play')}${c.motion}</button>
        <button type="button" data-action="companion">${icon('paw')}${c.companion}</button>
      </nav>
      <a class="phone-github" href="https://github.com/niansia" target="_blank" rel="noopener noreferrer">${ghMark} GitHub ${icon('link')}</a>
    </dialog>`;
  }
  const shortPrompt=matchMedia('(max-width: 374px)');
  const commandHint=()=>shortPrompt.matches?{en:'Ask Yuki…','zh-TW':'指令或問 Yuki…','zh-CN':'命令或问 Yuki…'}[locale]:t().desk.prompt;
  shortPrompt.addEventListener('change',()=>{const field=$('#terminal-command');if(field)field.placeholder=commandHint();});
  function siteUpdated() {
    const iso = document.querySelector('meta[name="site-updated"]')?.content;
    if (!iso) return '';
    const label = {en:'Last updated', 'zh-TW':'近期更新時間', 'zh-CN':'近期更新时间'}[locale];
    return `<div class="site-updated">
      <span>${icon('clock')}${label}</span>
      <time datetime="${esc(iso)}" translate="no">${esc(iso.slice(0,19).replace('T',' '))}</time>
      <small translate="no">UTC+8</small>
    </div>`;
  }

  function shell() {
    const c = t();
    document.documentElement.lang = locale;
    const sc = styleCopy(), mc = motionCopy();
    const thumb = name => `<span class="theme-thumb" data-theme-scope="${name}" aria-hidden="true"><i class="tt-desk"></i><i class="tt-win"><i class="tt-bar"><b></b><b></b><b></b></i><i class="tt-side"><b></b><b></b><b></b></i><i class="tt-main"><i class="tt-h"></i><i class="tt-l"></i><i class="tt-l tt-s"></i><i class="tt-btn"></i><i class="tt-chip"></i></i></i></span>`;
    const swatches = `<div class="style-groups">${themeGroups.map(([group, list]) => `<section class="style-block"><h3 class="style-group">${c.themeGroups[group]}</h3><div class="style-grid">` + list.map(name => `<button type="button" class="style-option" data-theme-pick="${name}" aria-pressed="${name===theme}" aria-label="${esc(c.themeNames[name])} · ${darkThemes.includes(name)?sc.dark:sc.light}">${thumb(name)}<span class="style-name">${c.themeNames[name]}<small>${darkThemes.includes(name)?'☾ '+sc.dark:'☀ '+sc.light}</small></span></button>`).join('') + `</div></section>`).join('')}</div>`;
    const d=c.desk;
    const languages=[['en','EN','English'],['zh-TW','繁','繁體中文'],['zh-CN','简','简体中文']];
    const [,abbr,currentLanguage]=languages.find(([l])=>l===locale);
    const nav=paths.map((path,i)=>`<a class="file-item" href="${route(path)}" data-view="${path}" data-nav-index="${i}" title="${shortLabel(path)} · ${files[i]}" aria-label="${shortLabel(path)} (${files[i]})">
      <span class="file-symbol">${icon(NAV_ICONS[path])}</span><span class="file-name">${shortLabel(path)}</span>
      ${path==='projects'?`<em>${projects().length}</em>`:path==='cv'&&cvState()==='locked'?`<em class="nav-lock" title="${esc(cvCopy().lockedTag)}">${icon('lock')}</em>`:''}</a>`).join('');
    root.innerHTML = `<div class="desktop">
      <section class="terminal-window" aria-label="Niansia terminal">
      <header class="desktop-bar window-bar">
        <div class="fest-garland" aria-hidden="true"></div>
        <div class="window-dots"><button type="button" data-action="win-close" aria-label="${c.close}"></button><button type="button" data-action="win-min" aria-label="${c.winMin}"></button><button type="button" data-action="win-max" aria-label="${c.winMax}"></button></div>
        <a class="brand window-title" href="${langBase()}" data-view="home" translate="no"><svg viewBox="0 0 36 34" aria-hidden="true"><path fill="currentColor" d="M2 25V4q0-4 4-2l8 5h8l8-5q4-2 4 2v21q0 7-7 7H9q-7 0-7-7Z"/><path d="m10 14 5 5-5 5m9 0h7" fill="none" stroke="var(--on-accent)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg><strong>niansia<span>.terminal</span></strong></a>
        <button type="button" class="bar-pill bar-search" data-action="palette" aria-label="${esc(d.search)}" aria-keyshortcuts="Control+K Meta+K" title="${esc(d.search)} (${modKey} K)">${icon('search')}<span>${esc(d.search)}</span><kbd translate="no">${modKey} K</kbd></button>
        <div class="desktop-controls">
          <div class="language-menu" translate="no">
            <button type="button" class="locale-option" data-language-menu aria-label="${c.language} · ${currentLanguage}" aria-expanded="false" aria-controls="language-options">${icon('globe')}<span>${abbr}</span>${icon('chevDown')}</button>
            <div class="language-options" id="language-options" role="group" aria-label="${c.language}" hidden>
              ${languages.map(([key,,label])=>`<button type="button" lang="${key}" data-language-option="${key}" aria-pressed="${key===locale}">${label}</button>`).join('')}
            </div>
          </div>
          <span class="control-divider"></span>
          <div class="style-menu"><button class="icon-button" data-action="styles" title="${c.style}" aria-label="${c.style}" aria-expanded="false" aria-controls="style-popover">${icon('palette')}</button><div class="style-popover" id="style-popover" role="group" aria-label="${c.style}" hidden><div class="style-head"><p>${c.style}</p><span>${sc.hint}</span></div>${typeChoices()}${swatches}<button type="button" class="style-option fest-toggle" data-fest-skin aria-pressed="false" hidden></button></div></div>
          <button class="icon-button" data-action="theme" title="${c.theme}" aria-label="${c.theme}"></button><div class="motion-menu"><button class="icon-button" data-action="motion" title="${esc(mc.title)}" aria-label="${esc(mc.title)}" aria-expanded="false" aria-controls="motion-popover"></button><div class="motion-popover" id="motion-popover" role="group" aria-label="${esc(mc.title)}" hidden><div class="style-head"><p>${esc(mc.title)}</p><button type="button" class="motion-all" data-motion-all></button></div><p class="motion-reduced" hidden>${esc(mc.reduced)}</p>${MOTION_PARTS.map(k=>`<button type="button" class="motion-row" role="switch" data-motion-part="${k}" aria-checked="true"><span class="motion-ico">${icon(MOTION_ICONS[k])}</span><span class="motion-text"><b>${esc(mc.parts[k][0])}</b><small>${esc(mc.parts[k][1])}</small></span><i class="motion-switch" aria-hidden="true"></i></button>`).join('')}</div></div></div>
          <button type="button" class="window-clock" translate="no" data-action="seasons" aria-haspopup="dialog" title="${windowLabel()}"></button>
      </header>
      <div class="window-body">
        <div class="workspace">
          <div class="explorer">
            <div class="explorer-heading"><span>${c.files}</span><button type="button" class="rail-toggle" data-action="rail" aria-label="${d.rail}" title="${d.rail}" aria-expanded="${!root.classList.contains('rail-closed')}">${icon('rail')}</button></div>
            <nav aria-label="${c.files}"><span class="nav-indicator" aria-hidden="true"></span>${nav}</nav>
            <div class="explorer-bottom">
              <button type="button" data-tour="">${icon('compass')}<span>${d.tour}</span></button>
              <a href="https://github.com/niansia" target="_blank" rel="noopener noreferrer" aria-label="GitHub">${ghMark}<span>GitHub</span>${icon('link')}</a>
            </div>
          </div>
          <div class="terminal-main"><div class="fest-watermark" aria-hidden="true"></div><div class="terminal-output" id="terminal-content" tabindex="-1"></div></div>
        </div>
        <footer class="command-area">
          <div class="command-message sr-only" role="status">${c.ready}</div>
          <form class="command-form">
            <label for="terminal-command" class="prompt" translate="no"><span class="session-user">${esc(username)}</span><span>@home</span><b>:~$</b><span class="sr-only">${c.command}</span></label>
            <input id="terminal-command" data-command-input maxlength="500" autocomplete="off" spellcheck="false" autocapitalize="none" placeholder="${esc(commandHint())}" aria-label="${c.command}" enterkeyhint="go">
            <button type="submit" aria-label="${c.run}">${icon('enter')}<span>${c.run}</span></button>
          </form>
          <button type="button" class="desk-chat" data-action="chat" aria-label="${c.chatTitle}"><i class="chat-avatar" aria-hidden="true"></i><b>${c.askTitle}</b>${icon('chat')}</button>
          <button type="button" class="icon-button desk-pet" data-action="companion" title="${c.companion}" aria-label="${c.companion}">${icon('paw')}</button>
          ${siteUpdated()}
        </footer>
        ${mobileMenu(c)}
      </div>
      </section>
    </div>
    <div class="toast" role="status" hidden></div>`;
    paintThemeControls(); applyMotion(); screen(false); tickClock();
    applyFestival();
    emit('shell', {locale});
  }
  function tickClock() {
    paintSky();
    if (festivalDate && window.NIANSIA_FESTIVAL?.keyOf()!==festivalDate) refreshFestival();
    const el = $('.window-clock');
    if (el) el.innerHTML = `${icon(SKY_ICON[document.documentElement.dataset.daypart] || 'sun')}<span>${new Intl.DateTimeFormat(locale, {hour:'2-digit', minute:'2-digit'}).format(new Date())}</span>`;
  }
  /* The sky follows the visitor's clock: <html data-daypart> tints the strip of desk around the terminal, brings out
     stars (and now and then a shooting star) in the evening and at night, and puts a sun or moon by the clock. Yuki reads
     it too. `sky <part>` previews another time of day for this visit. */
  const DAYPARTS = [[5, 'dawn'], [7, 'morning'], [11, 'noon'], [14, 'afternoon'], [17, 'dusk'], [19, 'evening'], [23, 'night']];
  const SKY_ICON = {dawn: 'horizon', morning: 'sun', noon: 'sun', afternoon: 'sun', dusk: 'horizon', evening: 'moon', night: 'moon'};
  const daypartAt = hour => DAYPARTS.reduce((part, [from, name]) => hour >= from ? name : part, 'night');
  const skyOverride = () => { try { return sessionStorage.getItem('niansia-sky') || ''; } catch { return ''; } };
  let meteorTimer = 0;
  function paintSky() {
    const html = document.documentElement, part = skyOverride() || daypartAt(new Date().getHours());
    if (!document.querySelector('.day-sky')) {
      const sky = document.createElement('div');
      sky.className = 'day-sky'; sky.setAttribute('aria-hidden', 'true');
      sky.innerHTML = '<i class="sky-stars"></i><i class="sky-stars sky-twinkle"></i><i class="sky-moon"></i>';
      const fest = document.querySelector('.fest-sky');   // the festival sky stays on top
      if (fest) fest.before(sky); else document.body.prepend(sky);
    }
    if (html.dataset.daypart === part) return;
    html.dataset.daypart = part;
    clearTimeout(meteorTimer); meteor();
    emit('daypart', {part});
  }
  function meteor() {
    const part = document.documentElement.dataset.daypart;
    if (part !== 'night' && part !== 'evening') return;
    meteorTimer = setTimeout(() => {
      const sky = document.querySelector('.day-sky');
      if (sky && motion('ui') && !document.hidden && !['rain','snow'].includes(document.documentElement.dataset.weather)) {
        const m = document.createElement('i');
        m.className = 'sky-meteor';
        m.style.left = `${Math.round(20 + Math.random() * 70)}%`; m.style.top = `${Math.round(6 + Math.random() * 36)}px`;
        sky.append(m);
        m.animate([{opacity: 0, transform: 'translate(0,0) rotate(-20deg) scaleX(.3)'}, {opacity: 1, offset: .2},
          {opacity: 0, transform: 'translate(-260px,95px) rotate(-20deg) scaleX(1)'}], {duration: 1300, easing: 'cubic-bezier(.3,.6,.4,1)'}).onfinish = () => m.remove();
      }
      meteor();
    }, (part === 'night' ? 22000 : 50000) * (.6 + Math.random()));
  }
  const skyCopy = () => ({en: {names: {dawn: 'dawn', morning: 'morning', noon: 'midday', afternoon: 'afternoon', dusk: 'dusk', evening: 'evening', night: 'night'},
      auto: 'follows your clock', fixed: 'a preview for this visit · sky auto follows your clock again'},
    'zh-TW': {names: {dawn: '黎明', morning: '早晨', noon: '正午', afternoon: '午後', dusk: '黃昏', evening: '晚上', night: '深夜'},
      auto: '跟著你的時鐘', fixed: '這次造訪的預覽 · 輸入 sky auto 回到跟著時鐘'},
    'zh-CN': {names: {dawn: '黎明', morning: '早晨', noon: '正午', afternoon: '午后', dusk: '黄昏', evening: '晚上', night: '深夜'},
      auto: '跟着你的时钟', fixed: '本次访问的预览 · 输入 sky auto 回到跟着时钟'}}[locale]);
  function commandTitle(command) {
    return `<p class="output-command is-static" translate="no"><span class="output-prompt" aria-hidden="true">❯</span><span>${esc(command)}</span><i class="output-caret" aria-hidden="true"></i></p><section class="command-results" aria-label="${t().output}" hidden></section>`;
  }
  function commandCatalogue() {
    return `<p class="comment-line">${n(t().commandHelp)}</p><div class="command-catalogue">${catalogue.map(c=>`<button data-command-fill="${esc(c.example)}"><code>${esc(c.usage)}</code><span>${esc(c.description[locale])}</span></button>`).join('')}</div>`;
  }
  function button(path,label,primary=false) { return `<button class="action-button ${primary?'primary':''}" data-view="${path}"><span>${label}</span>${icon('arrow')}</button>`; }
  /* Keep account URLs in hobbies-data.js. */
  const socialCopy=()=>({en:{label:'Find me',gh:'Open-source projects and research code',mail:'Email',hobby:'Off the clock'},
    'zh-TW':{label:'在這裡找到我',gh:'開源作品與研究程式碼',mail:'Email',hobby:'下班後的我'},
    'zh-CN':{label:'在这里找到我',gh:'开源作品与研究代码',mail:'Email',hobby:'下班后的我'}}[locale]);
  function socialDock() {
    const S=socialCopy(), mail='niansia930202@gmail.com';
    const hobby=(window.NIANSIA_HOBBIES?.links||[]).filter(l=>icons[l.id]);
    const chip=(href,ico,label,tip,ext=true)=>`<a class="sd-chip" href="${esc(href)}"${ext?' target="_blank" rel="noopener noreferrer"':''} data-tip="${esc(tip)}" aria-label="${esc(label)} · ${esc(tip)}">${icon(ico)}<span>${esc(label)}</span></a>`;
    return `<nav class="social-dock" aria-label="${esc(S.label)}"><a class="sd-chip" href="https://github.com/niansia" target="_blank" rel="noopener noreferrer" data-tip="GitHub · niansia" aria-label="GitHub · niansia">${ghMark}</a>
      ${chip('mailto:'+mail,'mail',S.mail,mail,false)}${hobby.map(l=>chip(l.url,l.id,l.label,l.handle||l.label)).join('')}</nav>`;
  }
  /* LINE communities Niansia runs (community-data.js): a chip on the home profile line and a section on about.md. */
  const community=()=>window.NIANSIA_COMMUNITY;
  const communityCopy=()=>({en:{title:'Community',intro:'I run these two LINE communities ({total}+ members in all) for students taking Taiwan\u2019s 2027 college entrance exams (GSAT and AST). If you are preparing for them, you are welcome to join and talk about exam news and mock exam questions.',chip:'LINE exam community admin · {total}+ members',join:'Join'},
    'zh-TW':{title:'社群經營',intro:'我是這兩個 LINE 社群的管理員，合計 {total}+ 位成員。準備 116 學測、分科的同學歡迎加入，一起討論考試資訊和模擬考題目。',chip:'116 學測 LINE 社群管理員 · {total}+ 人',join:'加入社群'},
    'zh-CN':{title:'社群经营',intro:'我是这两个 LINE 社群的管理员，合计 {total}+ 位成员。准备 116 学测、分科的同学欢迎加入，一起讨论考试资讯和模拟考题目。',chip:'116 学测 LINE 社群管理员 · {total}+ 人',join:'加入社群'}}[locale]);
  const LINE_BADGE='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#06c755"/><path fill="#fff" d="M12 5.6c-4 0-7.2 2.5-7.2 5.6 0 2.8 2.6 5.1 6 5.5l-.4 2.1 3-2.1c3.3-.5 5.8-2.8 5.8-5.5 0-3.1-3.2-5.6-7.2-5.6z"/></svg>';
  const cmIcon=g=>`/assets/icons/cm-${['gsat','mock'].includes(g.icon)?g.icon:'gsat'}.svg`;
  const cmCount=g=>Number.isInteger(g.members)&&g.members>0&&g.members<1e6?g.members:0;
  /* the total, rounded down to hundreds so the text does not go stale with every new member */
  const cmTotal=()=>{const s=(community()?.groups||[]).filter(g=>lineOk(g.url)).reduce((a,g)=>a+cmCount(g),0);return s>=100?(Math.floor(s/100)*100).toLocaleString('en-US'):'';};
  const cmFill=s=>{const t=cmTotal();return t?s.replace('{total}',t):s.replace(/ \(\{total\}\+ members in all\)|，合[計计] \{total\}\+ 位成[員员]| · \{total\}\+ (members|人)/,'');};
  const lineOk=u=>/^https:\/\/line\.me\/ti\/g2\/[A-Za-z0-9_-]{10,80}$/.test(u||'');
  function communityCards() {
    const C=community(), role=C?.role?.[locale]||C?.role?.en||'';
    return (C?.groups||[]).filter(g=>lineOk(g.url)).map((g,i)=>`<a class="cm" href="${esc(g.url)}" target="_blank" rel="noopener noreferrer" style="--i:${i}"><span class="cm-ico"><img src="${cmIcon(g)}" alt="" width="56" height="56" loading="lazy">${LINE_BADGE}</span><span class="cm-text"><b>${esc(g.name)}</b>${cmCount(g)?`<span class="cm-n">${esc((C.members?.[locale]||C.members?.en||'{n}').replace('{n}',cmCount(g).toLocaleString('en-US')))}</span>`:''}<small>${esc(g.desc[locale]||g.desc.en)}</small></span><span class="cm-side"><em class="cm-role">${esc(role)}</em><span class="cm-go">${esc(communityCopy().join)} \u2197</span></span></a>`).join('');
  }
  function communityBlock() {
    const cards=communityCards(); if(!cards) return '';
    const T=communityCopy();
    return `<section class="community" id="community" aria-labelledby="community-title"><h2 id="community-title">${esc(T.title)}</h2><p class="screen-intro">${esc(cmFill(T.intro))}</p><div class="cm-list">${cards}</div></section>`;
  }
  function communityChip() {
    return communityCards()?`<button type="button" class="sub-chip cm-chip" data-view="about" data-anchor="community"><img src="/assets/icons/cm-gsat.svg" alt="" width="18" height="18">${esc(cmFill(communityCopy().chip))}</button>`:'';
  }
  function homeScreen(c) {
    const d = c.desk;
    const title = c.name.replace('Niansia', '<span translate="no">Niansia</span>');
    const group = (label, symbol, path) => `<div class="desk-heading"><h2>${icon(symbol)}${esc(label)}</h2>
      ${path?`<a href="${route(path)}" data-view="${path}" aria-label="${esc(d.all+' · '+shortLabel(path))}">${d.all} ${icon('arrow')}</a>`:''}</div>`;
    const admissions=projects().find(p=>p.id==='admittracetw');
    const launch=admissions?`<div class="desk-launch">
      <img src="/assets/desk/admittracetw.svg" alt="" width="52" height="52">
      <a data-project="${admissions.id}" href="/p/${admissions.id}/${pubSeg()}"><strong translate="no">${esc(admissions.name)}</strong>
        <em>${esc(admissions.status)}</em><small>${esc(d.admissions)}</small></a>
      <a class="launch-visit" href="${esc(admissions.reference)}" target="_blank" rel="noopener">${esc(d.visitAdmissions)}${icon('upRight')}</a>
    </div>`:'';
    const featured = ['zerostel','lumigrid','taiwan-exam'].map((id,i)=>{
      const p=projects().find(p=>p.id===id);
      return p?`<a class="cover-link" data-project="${id}" href="/p/${id}/${pubSeg()}">
        <div><img src="/assets/desk/${id}.webp" width="832" height="364" alt="" loading="lazy" decoding="async"></div>
        <strong translate="no">${esc(p.name)}${icon('upRight')}</strong>
        <span>${esc(d.covers[i])}</span></a>`:'';
    }).join('');
    const demos = [['adversarial-lab','adversarial'],['lumigrid','lumigrid'],['chromarecover','chromarecover']].map(([id,slug],i)=>{
      const p=projects().find(p=>p.id===id);
      return p?`<a class="desk-row" href="/lab/${slug}/?lang=${locale}">${icon('play')}<span><strong>${esc(p.name)}</strong><small>${d.demos[i]}</small></span>${icon('upRight')}</a>`:'';
    }).join('');
    const latest = blogEntries().slice(0,3).map(p=>`<a class="desk-row" href="${esc(p.url)}"><span><time datetime="${p.date}">${p.date}</time><strong>${esc(p.title)}</strong></span>${icon('upRight')}</a>`).join('');
    const quick=['projects','theme sakura','neofetch','trick','trail paws','help'];
    return `${festivalBanner(c)}
      <section class="command-results" aria-label="${c.output}" hidden></section>
      <section class="desk-intro">
        <div class="study-scene" aria-hidden="true"></div>
        <div class="welcome-copy">
          <form class="output-command inline-command-form">
            <label for="screen-command" aria-hidden="true">${icon('terminal')}</label>
            <input id="screen-command" data-command-input maxlength="500" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="${esc(c.inlineCommand)}" placeholder="${d.hello}" enterkeyhint="go">
            <button type="submit" aria-label="${c.run}">${icon('enter')}</button>
          </form>
          <h1>${title}</h1>
          <p>${d.intro}</p>
          <div class="intro-links">
            <a href="${route('projects')}" data-view="projects">${icon('folder')}${d.explore}</a>
            <a class="brief-chip" href="/brief/${pubSeg()}" title="${esc(briefCopy().sub)}">${icon('file')}${d.brief}</a>
          </div>
          ${socialDock()}
        </div>
      </section>
      <div class="desk-feed">
        ${group(d.featured,'folder','projects')}${launch}<div class="cover-list">${featured}</div>
        ${window.NiansiaAtlas?.home(locale,route)||''}
        <div class="desk-columns"><section>${group(d.writing,'pen','blog')}${latest}</section>
          <section>${group(d.labs,'research')}${demos}</section></div>
        <section class="ask-card">${group(c.askTitle,'chat')}<p>${c.askIntro}</p>
          <div class="ask-chips">${c.askChips.map(q=>`<button data-ask="${esc(q)}">${esc(q)}</button>`).join('')}
            <button type="button" data-tour="">${icon('compass')} ${esc(tourCta())}</button></div>
        </section>
        <div class="quick-commands"><span class="card-label">${c.quickTitle}</span><div>${quick.map(cmd=>`<button data-command="${cmd}" translate="no"><span>$</span> ${cmd}</button>`).join('')}</div></div>
        <div class="profile-facts"><span>${c.role}</span><span>${c.leave}</span>${communityChip()}</div>
        <div class="site-pulse" data-stats hidden><div><span>${esc(statCopy().totalL)}</span><b data-stat="total" data-count>–</b></div><div><span>${esc(statCopy().todayL)}</span><b data-stat="today" data-count>–</b></div><div class="is-live"><span><i class="live-dot" aria-hidden="true"></i>${esc(statCopy().onlineL)}</span><b data-stat="online">–</b></div><small>${esc(statCopy().note)}</small></div>
        <footer>© ${new Date().getFullYear()} Niansia <a href="mailto:niansia930202@gmail.com">niansia930202@gmail.com</a></footer>
      </div>`;
  }
  function festivalBanner(c) {
    const F = window.NIANSIA_FESTIVAL, fest = F?.active();
    if (!fest) return '';
    const names = fest.festivals.map(f => f.name[locale]).join(locale === 'en' ? ' & ' : '・');
    const motifs = [...fest.primary.motifs, ...fest.festivals.slice(1).flatMap(f => f.motifs.slice(0, 2))].slice(0, 5);
    const days = fest.end !== fest.start;
    const reset = F.forcedId() ? `<button type="button" data-fest-auto>${locale==='en'?'End preview':locale==='zh-TW'?'結束預覽':'结束预览'} ×</button>` : '';
    const countdown = fest.primary.id==='nye' ? '<span class="fest-countdown" data-fest-clock dir="ltr"></span>' : '';
    const range = `${fest.start.slice(5).replace('-', '/')} – ${fest.end.slice(5).replace('-', '/')}`;
    return `<section class="fest-banner" data-fest="${fest.primary.id}" aria-label="${esc(names)}">
      <div class="fest-scene" aria-hidden="true">${motifs.map((m, i) => F.motif(m, `m${i}`)).join('')}</div>
      <div class="fest-copy"><span class="fest-kicker">${days ? range : fest.start.slice(5).replace('-', '/')} ${countdown} ${reset}</span><strong>${esc(names)}</strong><span>${esc(fest.festivals.map(f => f.line[locale]).join(' '))}</span></div>
      <button type="button" class="fest-cta" data-fest-celebrate>${c.festCelebrate} ✨</button></section>`;
  }
  const GARLAND = {midautumn: ['lantern', 'lantern'], teachers: ['star', 'pencil'], lunarnewyear: ['lantern', 'fu'], lantern: ['lantern', 'lantern'],
    valentine: ['heart', 'heart'], peace: ['dove', 'lily'], children: ['kite', 'balloon'], labor: ['star', 'coffee'], dragonboat: ['zongzi', 'star'],
    qixi: ['star', 'magpie'], national: ['balloon', 'star'], retrocession: ['leaf', 'leaf'], halloween: ['bat', 'pumpkin'], christmas: ['snowflake', 'gift'], nye:['clock','fireworks'], newyear: ['star', 'balloon']};
  const WATERMARK = {midautumn: 'moon', teachers: 'book', lunarnewyear: 'fu', lantern: 'lantern', valentine: 'heart', peace: 'dove', children: 'kite', labor: 'coffee',
    dragonboat: 'boat', qixi: 'magpie', national: 'fireworks', retrocession: 'leaf', halloween: 'pumpkin', christmas: 'tree', nye:'clock', newyear: 'fireworks'};
  const festSkinOn = fest => !['off', `off:${fest.key}`].includes(store.get('fest-skin', 'on'));
  function paintFestivalChrome(fest) {
    const F = window.NIANSIA_FESTIVAL, garland = $('.fest-garland'), mark = $('.fest-watermark'), toggle = $('[data-fest-skin]');
    const skin = fest && festSkinOn(fest);
    if (toggle) {
      toggle.hidden = !fest;
      toggle.setAttribute('aria-pressed', String(!!skin));
      toggle.innerHTML = fest ? `${F.motif(fest.primary.motifs[0], 'fest-toggle-icon')}${fest.primary.name[locale]}` : '';
    }
    if (garland) garland.innerHTML = skin ? (GARLAND[fest.primary.id] || ['star', 'star']).concat(GARLAND[fest.primary.id] || ['star'], GARLAND[fest.primary.id] || ['star']).slice(0, 6)
      .map((m, i) => `<span style="--i:${i}">${F.motif(m)}</span>`).join('') : '';
    if (mark) mark.innerHTML = skin ? F.motif(WATERMARK[fest.primary.id] || fest.primary.motifs[0]) : '';
  }
  function applyFestival() {
    const fest = window.NIANSIA_FESTIVAL?.active();
    const skin = fest && festSkinOn(fest);
    document.documentElement.dataset.festival = fest ? fest.primary.id : '';
    setSkinAttr(skin ? fest.primary.id : '');
    const tone = skin && getComputedStyle(document.documentElement).getPropertyValue('--desk').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tone || themeColors[theme]);
    paintFestivalChrome(fest);
    let sky = document.querySelector('.fest-sky');
    if (skin && !sky) {
      sky = document.createElement('div'); sky.className = 'fest-sky'; sky.setAttribute('aria-hidden', 'true');
      const day = document.querySelector('.day-sky');     // above the time-of-day sky
      if (day) day.after(sky); else document.body.prepend(sky);
    }
    if (sky) sky.dataset.fest = skin ? fest.primary.id : '';
    fx()?.ambient(skin ? fest.festivals.map(f => f.particle) : []);
    paintThemeControls();
    updateCountdown();
  }
  // Taipei determines the occasion, independently of the visitor's clock.
  // Only renew the banner on rollover. Keep scroll, forms and open projects.
  let festivalDate='', nextFestival=0, countdownTimer=0;
  function updateCountdown() {
    clearTimeout(countdownTimer);
    const clock = $('[data-fest-clock]'), F = window.NIANSIA_FESTIVAL;
    if (!clock || !F || document.hidden) return;
    const day = F.keyOf();
    const year = Number(day.slice(0,4))+1;
    if (!day.endsWith('-12-31')) { clock.textContent = '· '+year; return; }
    const left = F.msToMidnight(), seconds = Math.ceil(left/1000);
    const digits = [Math.floor(seconds/3600), Math.floor(seconds/60)%60, seconds%60];
    clock.textContent = '· '+digits.map(d=>String(d).padStart(2,'0')).join(':')+' → '+year+' (UTC+8)';
    countdownTimer = setTimeout(updateCountdown, left%1000+36);
  }
  function refreshFestival(force=false) {
    const F = window.NIANSIA_FESTIVAL;
    if (!F) return;
    const day=F.keyOf();
    clearTimeout(nextFestival);
    nextFestival=setTimeout(()=>refreshFestival(),F.msToMidnight()+45);
    if (!force && festivalDate===day) { updateCountdown(); return; }
    const previous=document.documentElement.dataset.festival;
    festivalDate=day;
    endPreview();
    const output=$('.terminal-output');
    if (view==='home' && output) {
      const banner=festivalBanner(t());
      output.querySelector('.fest-banner')?.remove();
      if (banner) output.insertAdjacentHTML('afterbegin',banner);
    }
    applyFestival();
    if (force || previous!==document.documentElement.dataset.festival) emit('festival');
  }
  /* Undergraduate capstone (propaganda detection): pipeline, live detection demo and charts, animated on reveal. */
  const cap=()=>window.NIANSIA_CAPSTONE;
  const capCopy=()=>cap()?.copy[locale]||cap()?.copy.en;
  const capName=o=>locale==='en'?o.en:locale==='zh-CN'?(o.zhcn||o.zh):o.zh;
  const CAP_LANGS=[['en','EN'],['zh','中文'],['ar','العربية'],['ur','اردو'],['ps','پښتو']];
  let capState={i:0,lang:'en',timer:0,observer:null};
  function capstoneBlock() {
    const C=capCopy(), D=cap(); if (!C) return '';
    const n=v=>v.toLocaleString(locale);
    const stats=C.stats.map(([k,label])=>`<div><b data-count="${D.stats[k]}">${motion()?0:n(D.stats[k])}</b><span>${esc(label)}</span></div>`).join('');
    const pipe=C.pipe.map(([title,body],i)=>`<li style="--i:${i}"><span class="cap-step">${String(i+1).padStart(2,'0')}</span><div><b>${esc(title)}</b><p>${esc(body)}</p></div></li>`).join('');
    const maxT=Math.max(...D.techniques.map(t=>t.n));
    const dist=D.techniques.map((t,i)=>`<div class="cap-bar" style="--v:${(t.n/maxT).toFixed(3)};--i:${i}"><span>${esc(capName(t))}</span><i></i><em>${n(t.n)}</em></div>`).join('');
    const media=D.outlets.map((o,i)=>{const top=Math.max(...o.mix);return `<div class="cap-outlet" style="--i:${i}"><span translate="no">${esc(o.name)}</span><i class="cap-strip">${o.mix.map((m,k)=>`<s style="--a:${(m/top).toFixed(2)};--k:${k}" title="${esc(capName(D.mix[k]))} · ${n(m)}"></s>`).join('')}</i><em>${n(o.total)}</em></div>`;}).join('');
    const legend=`<span>${locale==='en'?'lower share':locale==='zh-CN'?'占比低':'佔比低'}</span><s class="cap-scale"></s><span>${locale==='en'?'higher share':locale==='zh-CN'?'占比高':'佔比高'}</span>`;
    const langs=CAP_LANGS.map(([k,label])=>`<button type="button" data-cap-lang="${k}" aria-pressed="${k===capState.lang}">${label}</button>`).join('');
    const dots=D.examples.map((_,i)=>`<button type="button" data-cap-ex="${i}" aria-label="${i+1}"></button>`).join('');
    return `<section class="capstone" id="capstone" aria-labelledby="cap-title">
      <p class="cap-kicker">${esc(C.kicker)}</p><h2 id="cap-title" class="cap-title">${esc(C.title)}</h2><p class="cap-lede">${esc(C.lede)}</p>
      <div class="cap-meta">${C.tags.map(t=>`<em>${esc(t)}</em>`).join('')}</div>
      ${C.filmTitle?`<a class="cap-film" href="/assets/film/propaganda.html?lang=${locale}" aria-haspopup="dialog"><video src="/assets/film/teaser.mp4" poster="/assets/film/teaser-poster.jpg" muted loop playsinline preload="metadata" ${motion()?'autoplay':''} aria-hidden="true"></video><span class="cap-film-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg></span><span class="cap-film-text"><b>${esc(C.filmTitle)}</b><small>${esc(C.filmSub)}</small></span></a>`:''}
      <div class="cap-stats">${stats}</div>
      <h3>${esc(C.pipeTitle)}</h3><ol class="cap-pipe">${pipe}</ol>
      <h3>${esc(C.demoTitle)}</h3><div class="cap-demo"><div class="cap-demo-bar"><span class="cap-led" aria-hidden="true"></span><span class="cap-demo-langs" role="group">${langs}</span></div><p class="cap-sentence" aria-live="polite"></p><div class="cap-verdict"><span class="cap-chip"></span><span class="cap-dots">${dots}</span></div><small>${esc(C.demoNote)}</small></div>
      <div class="cap-charts"><div><h3>${esc(C.distTitle)}</h3><div class="cap-dist">${dist}</div></div><div><h3>${esc(C.mediaTitle)}</h3><div class="cap-media">${media}</div><p class="cap-legend">${legend}</p><small class="cap-note">${esc(C.mediaNote)}</small></div></div>
      <p class="comment-line">${esc(C.footnote)}</p></section>`;
  }
  const teLive=()=>Date.now()>=Date.parse('2026-09-28T21:28:00+08:00'); // public release: trailer → official film
  const teCopy=()=>({
    en:{kicker:`Agent Skill · ${teLive()?'official film':'trailer'}`,title:'Taiwan Exam: one paragraph in, a GSAT practice exam out',lede:'An Agent Skill that has the AI write original GSAT items to the current curriculum, calibrated to five years of official answer rates, re-solve every item without the answer, and stamp the result onto the original CEEC templates as a question PDF and a worked-solution PDF. The model writes the questions; the scripts only lay out, check and stamp pages, and never sign off on quality.',film:teLive()?'Watch the Taiwan Exam film':'Watch the Taiwan Exam trailer',filmSub:'About 80 s: knowledge loading, the paper plan, blind re-solving, template stamping and page-by-page checks.',flowTitle:'Architecture',tags:['7 GSAT subjects','Claude · ChatGPT · Gemini','112 scripts · 1,089 tests'],repo:'Open the repository',
      flow:[['Load knowledge','read_web_knowledge.py'],['Preflight','prepare_hosted_run.py'],['Paper plan','check_paper_plan.py'],['Write in batches · checkpoint','append_items.py'],['Blind re-solve · difficulty','hosted_blind_review.py'],['Content lock','lock-content'],['Stamp onto templates','compose_hosted_pdf.py'],['Page checks','inspect_hosted_pdf.py'],['Deliver two PDFs','finalize']]},
    'zh-TW':{kicker:`Agent Skill · ${teLive()?'正式影片':'前導片'}`,title:'Taiwan Exam：一段話，出一份學測模擬考',lede:'讓 AI 依 108 課綱與近五年官方答對率原創命題，不看答案重新解題驗算，再疊印到大考中心原始模板上，交付題本與詳解兩份 PDF。模型負責出題；程式只負責排版、檢查與套版，不替題目品質背書。',film:teLive()?'觀看 Taiwan Exam 正式影片':'觀看 Taiwan Exam 前導片',filmSub:'約 80 秒：知識載入、命題藍圖、盲審解題、原始模板套版與逐頁檢查。',flowTitle:'架構',tags:['學測七科','Claude · ChatGPT · Gemini','112 支腳本 · 1,089 項測試'],repo:'打開 GitHub',
      flow:[['讀取知識','read_web_knowledge.py'],['預檢','prepare_hosted_run.py'],['命題藍圖','check_paper_plan.py'],['分批命題 · 存檔','append_items.py'],['盲審解題 · 難度','hosted_blind_review.py'],['內容鎖定','lock-content'],['套用原始模板','compose_hosted_pdf.py'],['逐頁檢查','inspect_hosted_pdf.py'],['交付兩份 PDF','finalize']]},
    'zh-CN':{kicker:`Agent Skill · ${teLive()?'正式影片':'先导片'}`,title:'Taiwan Exam：一段话，出一份学测模拟考',lede:'让 AI 依 108 课纲与近五年官方答对率原创命题，不看答案重新解题验算，再叠印到大考中心原始模板上，交付题本与详解两份 PDF。模型负责出题；程序只负责排版、检查与套版，不替题目质量背书。',film:teLive()?'观看 Taiwan Exam 正式影片':'观看 Taiwan Exam 先导片',filmSub:'约 80 秒：知识载入、命题蓝图、盲审解题、原始模板套版与逐页检查。',flowTitle:'架构',tags:['学测七科','Claude · ChatGPT · Gemini','112 个脚本 · 1,089 项测试'],repo:'打开 GitHub',
      flow:[['读取知识','read_web_knowledge.py'],['预检','prepare_hosted_run.py'],['命题蓝图','check_paper_plan.py'],['分批命题 · 存档','append_items.py'],['盲审解题 · 难度','hosted_blind_review.py'],['内容锁定','lock-content'],['套用原始模板','compose_hosted_pdf.py'],['逐页检查','inspect_hosted_pdf.py'],['交付两份 PDF','finalize']]}}[locale]);
  const cvCopy=()=>({
    en:{lockedTag:'not public yet',denied:'Permission denied',title:'CV and LinkedIn are on the way',body:'I am still putting these together. When they are ready, this is where they will live:',soon:['A downloadable PDF CV','My LinkedIn profile','A one-page timeline of education, research and projects'],mail:'Email me in the meantime',notes:'Read my research notes',
      download:'Download CV (PDF)',linkedin:'LinkedIn',updated:'Updated',education:'Education',experience:'Experience',projects:'Research & projects',awards:'Awards',skills:'Skills',preview:'Preview: this page is not public yet.',pdfTitle:'CV preview'},
    'zh-TW':{lockedTag:'尚未公開',denied:'權限不足',title:'履歷與 LinkedIn 整理中',body:'還在整理，準備好之後就會放在這裡：',soon:['可下載的 PDF 履歷','LinkedIn 個人檔案','一頁式的學經歷、研究與作品時間軸'],mail:'想先聯絡，歡迎寫信',notes:'先看看研究筆記',
      download:'下載履歷（PDF）',linkedin:'LinkedIn',updated:'更新於',education:'學歷',experience:'經歷',projects:'研究與作品',awards:'獲獎',skills:'技能',preview:'預覽模式：這一頁還沒有公開。',pdfTitle:'履歷預覽'},
    'zh-CN':{lockedTag:'尚未公开',denied:'权限不足',title:'简历与 LinkedIn 整理中',body:'还在整理，准备好之后就会放在这里：',soon:['可下载的 PDF 简历','LinkedIn 个人档案','一页式的学经历、研究与作品时间轴'],mail:'想先联系，欢迎写信',notes:'先看看研究笔记',
      download:'下载简历（PDF）',linkedin:'LinkedIn',updated:'更新于',education:'学历',experience:'经历',projects:'研究与作品',awards:'获奖',skills:'技能',preview:'预览模式：这一页还没有公开。',pdfTitle:'简历预览'}}[locale]);
  const cvText=v=>v&&typeof v==='object'?(v[locale]??v.en??''):(v||'');
  function cvScreen() {
    const c=cvCopy(), D=window.NIANSIA_CV||{}, state=cvState(), seg=locale==='en'?'en':locale.toLowerCase();
    if (state==='locked') {
      return `${commandTitle('cat cv.pdf')}<div class="cv-locked"><pre class="cv-denied" translate="no"><span class="cv-err">cat: cv.pdf: ${esc(c.denied)}</span>
<span class="cv-prompt">$</span> ls -l ~/cv
-rw-------  niansia  cv.pdf         <b>${esc(c.lockedTag)}</b>
-rw-------  niansia  linkedin.url   <b>${esc(c.lockedTag)}</b></pre>
        <div class="cv-lockcard"><div class="cv-paper" aria-hidden="true"><i class="w60"></i><i class="w35"></i><span></span><i></i><i class="w80"></i><i class="w70"></i><span></span><i class="w45"></i><i></i><i class="w85"></i><i class="w55"></i><span></span><i class="w65"></i><i class="w75"></i></div>
          <div class="cv-lockbody"><span class="cv-lockicon" aria-hidden="true">${icon('lock')}</span><h1>${esc(c.title)}</h1><p>${esc(c.body)}</p><ul>${c.soon.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
          <div class="output-actions"><a class="action-button primary" href="mailto:niansia930202@gmail.com">${icon('mail')}<span>${esc(c.mail)}</span></a><a class="action-button" href="/notes/${seg}/">${icon('file')}<span>${esc(c.notes)}</span></a></div></div></div></div>`;
    }
    const line=x=>`<li class="cv-item${cvText(x.period)?'':' no-period'}">${cvText(x.period)?`<span class="cv-period">${esc(cvText(x.period))}</span>`:''}<div><b>${esc(cvText(x.title))}</b>${cvText(x.org)?`<span class="cv-org">${esc(cvText(x.org))}</span>`:''}${cvText(x.detail)?`<p>${esc(cvText(x.detail))}</p>`:''}</div></li>`;
    const section=(key,list)=>list?.length?`<section class="cv-section"><h2>${esc(c[key])}</h2><ul class="cv-timeline">${list.map(line).join('')}</ul></section>`:'';
    const projs=(D.projects||[]).map(id=>projects().find(p=>p.id===id)).filter(Boolean)
      .map(p=>({title:p.name,org:`${p.category} · ${p.status}`,detail:p.description.split(/(?<=[.。])\s*/)[0]}));
    const skills=(D.skills?.[locale]||D.skills?.en||[]);
    const links=`<div class="cv-links">${D.pdf?`<a class="action-button primary" href="${esc(D.pdf)}" download>${icon('download')}<span>${esc(c.download)}</span></a>`:''}${D.linkedin?`<a class="action-button" href="${esc(D.linkedin)}" target="_blank" rel="noopener noreferrer">${icon('link')}<span>${esc(c.linkedin)}</span></a>`:''}<a class="action-button" href="https://github.com/niansia" target="_blank" rel="noopener noreferrer">${icon('link')}<span>GitHub</span></a><a class="action-button" href="mailto:niansia930202@gmail.com">${icon('mail')}<span>niansia930202@gmail.com</span></a></div>`;
    return `${commandTitle('open cv.pdf')}${state==='preview'?`<p class="cv-preview-note">${icon('lock')} ${esc(c.preview)}</p>`:''}<article class="cv-page">
      <header class="cv-head"><h1 translate="no">Niansia</h1><p>${esc(t().role)}</p>${links}${D.updated?`<small>${esc(c.updated)} ${esc(D.updated)}</small>`:''}</header>
      ${section('education',D.education)}${section('experience',D.experience)}${section('projects',projs)}${section('awards',D.awards)}
      ${skills.length?`<section class="cv-section"><h2>${esc(c.skills)}</h2><dl class="cv-skills">${skills.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>`:''}
      ${D.pdf?`<details class="cv-pdf"><summary>${esc(c.pdfTitle)}</summary><object data="${esc(D.pdf)}#view=FitH" type="application/pdf" aria-label="${esc(c.pdfTitle)}"></object></details>`:''}</article>`;
  }
  const statCopy=()=>({en:{online:'online',visits:'visits',totalL:'Total visits',todayL:'Today',onlineL:'Reading now',note:'Live counter · counts only, no personal data'},
    'zh-TW':{online:'人在線',visits:'次造訪',totalL:'累計造訪',todayL:'今日造訪',onlineL:'正在看',note:'即時統計 · 只記次數，不記個人資料'},
    'zh-CN':{online:'人在线',visits:'次访问',totalL:'累计访问',todayL:'今日访问',onlineL:'正在看',note:'实时统计 · 只记次数，不记个人资料'}}[locale]);
  const noteCopy=()=>({en:{title:'Research notes',lede:'Short, honest write-ups: what worked, what did not, and how I checked.',all:'All notes',min:'min read',share:'Copy share link',shared:'Share link copied.'},
    'zh-TW':{title:'研究筆記',lede:'把做法、有效的地方、沒成功的地方，以及怎麼驗證的，誠實寫下來。',all:'全部筆記',min:'分鐘閱讀',share:'複製分享連結',shared:'已複製分享連結。'},
    'zh-CN':{title:'研究笔记',lede:'把做法、有效的地方、没成功的地方，以及怎么验证的，诚实写下来。',all:'全部笔记',min:'分钟阅读',share:'复制分享链接',shared:'已复制分享链接。'}}[locale]);
  const logCopy=()=>({en:{title:'Research log',all:'Full log',lede:'Dated snapshots of work in progress.',read:'Read the research statement',st:'What I study and why'},
    'zh-TW':{title:'研究日誌',all:'完整日誌',lede:'有日期的工作紀錄：截圖、圖表和小里程碑。',read:'閱讀研究方向說明',st:'我研究什麼、為什麼'},
    'zh-CN':{title:'研究日志',all:'完整日志',lede:'有日期的工作记录：截图、图表和小里程碑。',read:'阅读研究方向说明',st:'我研究什么、为什么'}}[locale]);
  function statementLink() {
    const st=window.NIANSIA_STATEMENT?.[locale]; if (!st) return '';
    return `<a class="statement-card" href="${esc(st.url)}"><span class="statement-icon" aria-hidden="true">${icon('research')}</span><span><b>${esc(logCopy().read)}</b><small>${esc(st.description)}</small></span><em aria-hidden="true">↗</em></a>`;
  }
  function logBlock() {
    const list=window.NIANSIA_LOG?.[locale]; if (!list?.length) return '';
    const c=logCopy(), seg=locale==='en'?'en':locale.toLowerCase();
    return `<section class="notes-block log-block" aria-labelledby="log-title"><div class="notes-head"><h2 id="log-title">${esc(c.title)}</h2><a href="/log/${seg}/">${esc(c.all)} →</a></div><p class="notes-lede">${esc(c.lede)}</p>
      <div class="log-list">${list.slice(0,4).map(n=>`<a class="log-card" href="${esc(n.url)}">${n.thumb?`<img src="${esc(n.thumb)}" alt="${esc(n.alt)}" loading="lazy">`:''}<span class="note-date">${esc(n.date)}</span><b>${esc(n.title)}</b></a>`).join('')}</div></section>`;
  }
  function notesBlock() {
    const list=window.NIANSIA_NOTES?.[locale]; if (!list?.length) return '';
    const c=noteCopy(), seg=locale==='en'?'en':locale.toLowerCase();
    return `<section class="notes-block" aria-labelledby="notes-title"><div class="notes-head"><h2 id="notes-title">${esc(c.title)}</h2><a href="/notes/${seg}/">${esc(c.all)} →</a></div><p class="notes-lede">${esc(c.lede)}</p>
      <div class="notes-list">${list.map((n,i)=>`<a class="note-card" href="${esc(n.url)}" style="--i:${i}"><span class="note-date">${esc(n.date)} · ${n.minutes} ${esc(c.min)}</span><b>${esc(n.title)}</b><small>${esc(n.description)}</small></a>`).join('')}</div></section>`;
  }
  /* The shared mock exams (/exams/), a static page built from exam_src/gallery.json; the page itself is Chinese only. */
  const examsSeg=()=>locale==='zh-CN'?'zh-cn':'zh-tw';
  const examsCopy=()=>({en:{t:'Shared mock exams',s:'Download Taiwan Exam mock exams other people generated, or share yours (in Chinese).'},
    'zh-TW':{t:'考卷分享區',s:'下載大家用 Taiwan Exam 生成的模擬考，也可以分享你的。'},'zh-CN':{t:'考卷分享区',s:'下载大家用 Taiwan Exam 生成的模拟考，也可以分享你的。'}}[locale]);
  function examsCard() { const c=examsCopy(); return `<a class="statement-card" href="/exams/${examsSeg()}/"><span class="statement-icon" aria-hidden="true">${icon('paper')}</span><span><b>${esc(c.t)}</b><small>${esc(c.s)}</small></span><em aria-hidden="true">↗</em></a>`; }
  function teFilmCard() {
    const c=teCopy();
    return `<a class="cap-film te-film" href="/assets/film/taiwan-exam.html?lang=${locale}" data-src="/assets/film/taiwan-exam.html" data-title="Taiwan Exam" aria-haspopup="dialog"><video src="/assets/taiwan-exam/teaser.mp4?v=1" poster="/assets/taiwan-exam/teaser-poster.jpg?v=1" muted loop playsinline preload="metadata" ${motion()?'autoplay':''} aria-hidden="true"></video><span class="cap-film-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg></span><span class="cap-film-text"><b>${esc(c.film)}</b><small>${esc(c.filmSub)}</small></span></a>`;
  }
  function teBlock() {
    const c=teCopy();
    return `<section class="te-show" id="taiwan-exam" aria-labelledby="te-title"><p class="cap-kicker">${esc(c.kicker)}</p><h2 id="te-title" class="cap-title" translate="no">${esc(c.title)}</h2><p class="cap-lede">${esc(c.lede)}</p>
      <div class="cap-meta">${c.tags.map(t=>`<em>${esc(t)}</em>`).join('')}</div>${teFilmCard()}
      <h3>${esc(c.flowTitle)}</h3><ol class="te-flow">${c.flow.map(([a,b],i)=>`<li style="--i:${i}"><b>${esc(a)}</b><code translate="no">${esc(b)}</code></li>`).join('')}</ol>
      <div class="output-actions"><a class="action-button" href="https://github.com/niansia/taiwan-exam" target="_blank" rel="noopener noreferrer"><span>${esc(c.repo)}</span>${icon('link')}</a><button class="action-button" data-project="taiwan-exam"><span translate="no">projects/taiwan-exam</span>${icon('arrow')}</button></div></section>`;
  }
  function paintCapExample(scan=true) {
    const D=cap(), el=$('.cap-sentence'); if (!D||!el) return;
    const ex=D.examples[capState.i], tech=D.techniques.find(t=>t.key===ex.tech)||{en:ex.tech,zh:ex.tech};
    const lang=capState.lang, text=lang==='en'?ex.text:ex[lang];
    el.dir=['ar','ur','ps'].includes(lang)?'rtl':'ltr';
    if (lang==='en') { const at=ex.text.indexOf(ex.span); el.innerHTML=`${esc(ex.text.slice(0,at))}<mark>${esc(ex.span)}</mark>${esc(ex.text.slice(at+ex.span.length))}`; }
    else el.textContent=text;
    const chip=$('.cap-chip'); chip.textContent=capName(tech);
    const box=$('.cap-demo'); box.classList.remove('is-scanning','is-hit'); void box.offsetWidth;
    if (scan&&motion()) { box.classList.add('is-scanning'); setTimeout(()=>{ if (box.isConnected) { box.classList.remove('is-scanning'); box.classList.add('is-hit'); } },1300); }
    else box.classList.add('is-hit');
    root.querySelectorAll('[data-cap-ex]').forEach((b,i)=>b.setAttribute('aria-current',String(i===capState.i)));
    root.querySelectorAll('[data-cap-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.capLang===lang)));
  }
  function capCount(section) {
    section.querySelectorAll('[data-count]').forEach(el=>{
      const target=Number(el.dataset.count), start=performance.now(), dur=1400;
      const step=now=>{ const k=Math.min(1,(now-start)/dur), e=1-Math.pow(1-k,3); el.textContent=Math.round(target*e).toLocaleString(locale); if (k<1&&el.isConnected) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  function initCapstone() {
    const section=$('.capstone'); if (!section) return;
    clearInterval(capState.timer); capState.observer?.disconnect();
    paintCapExample(false);
    const reveal=()=>{ section.classList.add('is-in'); if (motion()) capCount(section); };
    if (!motion()||!('IntersectionObserver' in window)) section.classList.add('is-in');
    else { capState.observer=new IntersectionObserver(entries=>{ if (entries.some(e=>e.isIntersecting)) { reveal(); capState.observer.disconnect(); } },{threshold:.12}); capState.observer.observe(section); }
    capState.timer=setInterval(()=>{ if (!$('.capstone')) { clearInterval(capState.timer); return; } if (!motion()||document.hidden) return; capState.i=(capState.i+1)%cap().examples.length; paintCapExample(); },5200);
  }
  root.addEventListener('click',event=>{
    const film=event.target.closest('.cap-film');
    if (film && !event.metaKey && !event.ctrlKey && !event.shiftKey) { event.preventDefault(); openFilm(film.dataset.src, film.dataset.title); return; }
    const lang=event.target.closest('[data-cap-lang]'), ex=event.target.closest('[data-cap-ex]'), jump=event.target.closest('[data-cap-jump]');
    if (lang) { capState.lang=lang.dataset.capLang; paintCapExample(false); }
    if (ex) { capState.i=Number(ex.dataset.capEx); paintCapExample(); }
    if (jump) $('#capstone')?.scrollIntoView({behavior:motion()?'smooth':'auto',block:'start'});
  });
  /* Project showcases (assets/js/showcases.js, about two thirds of this script, and their styles in
     assets/css/showcases.css) load the first time the projects are opened or a project link is pointed at, with the
     same ?v= as this file. Until then a project page holds a slot. */
  const SHOWCASE_IDS = ['lumigrid', 'kcrashlab', 'contextsec', 'merriv', 'ai-repo-gardener', 'psg', 'noveltyaudit', 'research-meeting-coach', 'chromarecover'];
  const SHOWCASE_V = document.currentScript ? new URL(document.currentScript.src).search : '';
  let showcases = null, showcasesLoading = null;
  function loadShowcases() {
    if (showcasesLoading) return showcasesLoading;
    const add = (tag, props) => new Promise((resolve, reject) => {
      const el = Object.assign(document.createElement(tag), props);
      el.onload = resolve; el.onerror = () => { el.remove(); reject(new Error(props.src || props.href)); };
      document.head.append(el);
    });
    showcasesLoading = Promise.all([add('link', {rel: 'stylesheet', href: '/assets/css/showcases.css' + SHOWCASE_V}), add('script', {src: '/assets/js/showcases.js' + SHOWCASE_V})])
      .then(() => (showcases = window.NIANSIA_SHOWCASES({root, esc, icon, $, motion, locale: () => locale})));
    showcasesLoading.catch(() => { showcasesLoading = null; });
    return showcasesLoading;
  }
  const showcaseHTML = id => !SHOWCASE_IDS.includes(id) ? '' : showcases ? showcases.html(id) : `<div class="showcase-slot" data-showcase="${id}" aria-busy="true"></div>`;
  function initShowcase(id) {
    if (!SHOWCASE_IDS.includes(id)) return;
    if (showcases) { showcases.init(id); return; }
    const fill = () => { const slot = root.querySelector(`.showcase-slot[data-showcase="${id}"]`); if (!slot) return; slot.outerHTML = showcases.html(id); showcases.init(id); };
    loadShowcases().then(fill, () => root.querySelector('.showcase-slot')?.remove());
  }
  ['pointerover', 'focusin'].forEach(type => root.addEventListener(type, event => { if (event.target.closest?.('[data-project]')) loadShowcases().catch(() => {}); }, {passive: true}));
  /* Film dock: the capstone film plays in an in-page player that can shrink to a corner mini player
     (like YouTube) and keeps playing while the terminal is used. It lives on <body>, outside the re-rendered views. */
  let dock=null;
  const dockCopy=()=>({en:{mini:'Mini player',full:'Expand',close:'Close',title:'Capstone film'},'zh-TW':{mini:'縮小播放',full:'放大',close:'關閉',title:'大學專題動畫'},'zh-CN':{mini:'缩小播放',full:'放大',close:'关闭',title:'大学专题动画'}}[locale]);
  function dockMode(mode) {
    if (!dock) return;
    dock.dataset.mode=mode;
    document.documentElement.classList.toggle('film-open',mode==='full');
    dock.querySelector('iframe').contentWindow?.postMessage({source:'niansia-dock',type:'mode',mini:mode==='mini'},'*');
    dock.querySelector(mode==='full'?'[data-film="mini"]':'[data-film="full"]')?.focus({preventScroll:true});
  }
  function openFilm(src='/assets/film/propaganda.html', title) {
    const d={...dockCopy(), ...(title?{title}:{})};
    if (dock && dock.dataset.src===src) { dockMode('full'); return; }
    if (dock) { dock.remove(); dock=null; }
    dock=document.createElement('div');
    dock.className='film-dock'; dock.setAttribute('role','dialog'); dock.setAttribute('aria-label',d.title);
    dock.innerHTML=`<div class="film-backdrop" data-film="mini"></div><div class="film-shell"><div class="film-frame"><iframe src="${src}?lang=${locale}&embed=1" title="${esc(d.title)}" allow="autoplay; fullscreen" allowfullscreen></iframe><button type="button" class="film-hit" data-film="full" aria-label="${esc(d.full)}"></button></div>
      <div class="film-bar"><span class="film-title"><i></i>${esc(d.title)}</span><button type="button" data-film="mini" title="${esc(d.mini)}" aria-label="${esc(d.mini)}"><svg viewBox="0 0 24 24"><path d="M4 5h16v14H4zM12 12h7v6h-7z"/></svg></button><button type="button" data-film="full" title="${esc(d.full)}" aria-label="${esc(d.full)}"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button><button type="button" data-film="close" title="${esc(d.close)}" aria-label="${esc(d.close)}"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div></div>`;
    dock.dataset.src=src; document.body.append(dock);
    dock.addEventListener('click',e=>{const b=e.target.closest('[data-film]');if(!b)return;const a=b.dataset.film;if(a==='close')closeFilm();else dockMode(a);});
    requestAnimationFrame(()=>dockMode('full'));
  }
  function closeFilm() {
    if (!dock) return;
    const el=dock; dock=null; document.documentElement.classList.remove('film-open');
    el.dataset.mode='closing'; setTimeout(()=>el.remove(),320);
  }
  window.addEventListener('message',e=>{const m=e.data;if(!dock||!m||m.source!=='propaganda-film')return;if(m.type==='escape')dockMode('mini');});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dock&&dock.dataset.mode==='full'){e.stopImmediatePropagation();dockMode('mini');}},true);
  /* Papers in preparation: live countdowns to each venue's deadline (Anywhere on Earth). */
  const subs=()=>window.NIANSIA_SUBMISSIONS;
  const subCopy=()=>subs()?.copy[locale]||subs()?.copy.en;
  function countdown(at) {
    const S=subCopy(), ms=Date.parse(at)-Date.now();
    if (ms<=0) return S.closed;
    return S.left(Math.floor(ms/864e5),Math.floor(ms%864e5/36e5));
  }
  const aoeDate=at=>`${at.slice(0,10).replace(/-/g,'/')} AoE`;
  function nextDeadline() {
    return (subs()?.venues||[]).filter(v=>v.deadline&&Date.parse(v.deadline)>Date.now()).sort((a,b)=>Date.parse(a.deadline)-Date.parse(b.deadline))[0];
  }
  function submissionsBlock() {
    const S=subCopy(); if (!S) return '';
    const cards=subs().venues.map(v=>`<article class="sub-card ${v.deadline?'':'is-tba'}"><header><a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer" translate="no">${esc(v.venue)}${icon('link')}</a><span>${esc(v.topic[locale]||v.topic.en)}</span></header>
      <p class="sub-count" ${v.deadline?`data-deadline="${v.deadline}"`:''}>${v.deadline?countdown(v.deadline):S.tba}</p>
      <dl>${v.register?`<div><dt>${S.register}</dt><dd>${aoeDate(v.register)}</dd></div>`:''}<div><dt>${S.deadline}</dt><dd>${v.deadline?aoeDate(v.deadline):S.tba}</dd></div><div><dt>${S.meeting}</dt><dd>${v.meeting?esc(v.meeting[locale]||v.meeting.en):S.tba}</dd></div></dl></article>`).join('');
    return `<section class="submissions" aria-labelledby="subs-title"><h2 id="subs-title">${S.title}</h2><p class="screen-intro">${S.intro}</p><div class="sub-grid">${cards}</div></section>`;
  }
  function paintCountdowns() { root.querySelectorAll('[data-deadline]').forEach(el=>{el.textContent=countdown(el.dataset.deadline);}); }
  setInterval(paintCountdowns,30000);
  /* Off the clock: hobbies, cosplay and fandoms, kept apart from the research pages. */
  function hobbiesScreen() {
    const h=window.NIANSIA_HOBBIES, L=h?.[locale]||h?.en;
    if (!L) return `${commandTitle('cat hobbies.md')}<p>${t().noMatches}</p>`;
    const days=Math.max(0,Math.floor((Date.now()-Date.parse(`${h.cosSince}T00:00:00+08:00`))/864e5));
    const chips=list=>`<span class="hobby-chips">${list.map(x=>`<span>${esc(x)}</span>`).join('')}</span>`;
    const value=(v,fold)=>!Array.isArray(v)?esc(v).replace('{days}',`<b class="hobby-count">${days.toLocaleString(locale)}</b>`)
      :fold?`<details class="hobby-more"><summary>${esc(v.slice(0,3).join('、'))}… <em>${esc(L.more)} (${v.length})</em></summary>${chips(v)}</details>`:chips(v);
    const sections=L.sections.map((s,i)=>`<section class="research-entry hobby-section"><span>${String(i+1).padStart(2,'0')}</span><div><h2>${esc(s.title)}</h2><dl class="hobby-list">${s.rows.map(([k,v,fold])=>`<div><dt>${esc(k)}</dt><dd>${value(v,fold)}</dd></div>`).join('')}</dl></div></section>`).join('');
    const links=h.links.map(l=>`<a class="hobby-link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer"><span class="hobby-link-head"><b>${esc(l.label)}</b>${l.handle?`<span translate="no">${esc(l.handle)}</span>`:''}${icon('link')}</span><small>${esc(L.linkNotes[l.id]||'')}</small></a>`).join('');
    return `${commandTitle('cat hobbies.md')}<h1>${esc(L.title)}</h1><p class="screen-intro">${esc(L.intro)}</p>
      <div class="hobby-card"><p>${esc(L.nick)}</p><div class="hobby-facts">${L.facts.map(f=>`<span>${esc(f)}</span>`).join('')}</div><div class="interest-tags">${L.circles.map(c=>`<span>${esc(c)}</span>`).join('')}</div><p class="hobby-langs"><b>${esc(L.langLabel)}</b>${L.langs.map(esc).join(' ❅ ')}<small>${esc(L.langNote)}</small></p></div>
      ${sections}<h2 class="hobby-social-title">${esc(L.socialTitle)}</h2><div class="hobby-links">${links}</div><p class="comment-line">${esc(L.footnote)}</p>`;
  }
  /* papers.bib: publications (from publications-data.js) and anonymous manuscripts in preparation (from submissions-data.js). */
  const pubs=()=>window.NIANSIA_PUBS;
  const pubCopy=()=>pubs()?.copy[locale]||pubs()?.copy.en;
  const pubPreview=()=>new URLSearchParams(location.search).get('papers')==='preview';
  const pubText=v=>v&&typeof v==='object'?(v[locale]??v.en??''):(v||'');
  const pubSeg=()=>locale==='en'?'':locale.toLowerCase()+'/';
  function pubList() { return (pubs()?.papers||[]).filter(p=>!p.draft||pubPreview()); }
  const pubHidden=p=>p.anonymous&&['under-review','in-prep'].includes(p.status);
  const PUB_ORDER=['published','accepted','preprint','under-review','in-prep'];
  function pubCard(p,i) {
    const P=pubCopy(), hidden=pubHidden(p);
    const authors=hidden?'':`<p class="pub-authors">${(p.authors||[]).map(a=>`<span class="${a.me?'is-me':''}">${esc(a.name)}${a.equal?'*':''}</span>`).join(', ')}</p>`;
    const page=p.page&&!hidden?`/paper/${esc(p.id)}/${pubSeg()}`:'';
    const links=hidden?'':[['paper','paper'],['arxiv','file'],['code','link'],['video','play'],['slides','file'],['poster','file']].filter(([k])=>p.links?.[k]).map(([k,ic])=>`<a class="pub-link" href="${esc(p.links[k])}" target="_blank" rel="noopener noreferrer">${icon(ic)}<span>${esc(P.links[k])}</span></a>`).join('')
      +(page?`<a class="pub-link is-page" href="${page}">${icon('arrow')}<span>${esc(P.links.project)}</span></a>`:'');
    const bib=!hidden&&p.bibtex?`<details class="pub-bib"><summary>${icon('copy')}<span>${esc(P.bibtex)}</span></summary><pre translate="no">${esc(p.bibtex)}</pre><button type="button" class="pub-copy" data-bib="${esc(p.id)}">${esc(P.copy)}</button></details>`:'';
    return `<article class="pub-card${hidden?' is-blind':''}${p.draft?' is-draft':''}" style="--i:${i}">
      ${!hidden&&p.teaser?`<a class="pub-thumb" href="${page||esc(p.links?.paper||'#')}"><img src="${esc(p.teaser.src)}" alt="${esc(p.teaser.alt||'')}" loading="lazy"></a>`:`<span class="pub-thumb is-empty" aria-hidden="true">${icon(hidden?'lock':'paper')}</span>`}
      <div class="pub-body"><p class="pub-meta"><span class="pub-status" data-status="${esc(p.status)}">${esc(P.status[p.status]||p.status)}</span><b translate="no">${esc(p.venue||'')}</b>${p.draft?`<em>${esc(P.draft)}</em>`:''}</p>
        <h2>${hidden?esc(P.blind):page?`<a href="${page}">${esc(pubText(p.title))}</a>`:esc(pubText(p.title))}</h2>${authors}
        ${!hidden&&p.tldr?`<p class="pub-tldr">${esc(pubText(p.tldr))}</p>`:''}
        ${(p.topics||[]).length?`<p class="pub-topics">${p.topics.map(x=>`<span>${esc(x)}</span>`).join('')}</p>`:''}
        ${links?`<div class="pub-links">${links}</div>`:''}${bib}</div></article>`;
  }
  function papersScreen() {
    const P=pubCopy(), S=subCopy(); if (!P) return `${commandTitle('cat papers.bib')}<p>${t().noMatches}</p>`;
    const list=pubList().sort((a,b)=>PUB_ORDER.indexOf(a.status)-PUB_ORDER.indexOf(b.status)||(b.year||0)-(a.year||0));
    const venues=subs()?.venues||[];
    const notes=(window.NIANSIA_NOTES?.[locale]||[]).length;
    const stats=[[list.filter(p=>!p.draft).length,P.count.pubs],[venues.length,P.count.prep],[notes,P.count.notes]];
    const empty=`<div class="pub-empty"><span class="pub-shelf" aria-hidden="true"><i></i><i></i><i></i><i></i></span><div><b>${esc(P.none)}</b><p>${esc(P.noneBody)}</p></div></div>`;
    const prep=venues.map((v,i)=>`<article class="prep-card" style="--i:${i}"><header><a href="${esc(v.url)}" target="_blank" rel="noopener noreferrer" translate="no">${esc(v.venue)}${icon('link')}</a><span class="pub-status" data-status="in-prep">${esc(P.status['in-prep'])}</span></header>
      <p class="prep-topic">${esc(v.topic[locale]||v.topic.en)}</p><p class="prep-blind">${icon('lock')}<span>${esc(P.blind)}</span></p>
      <p class="prep-when">${v.deadline?`<span>${esc(P.deadline)} ${aoeDate(v.deadline)}</span><b data-deadline="${v.deadline}">${countdown(v.deadline)}</b>`:`<span>${esc(S?.tba||'')}</span>`}</p></article>`).join('');
    const seg=locale==='en'?'en':locale.toLowerCase();
    const writing=`<div class="pub-writing">${statementLink()}<a class="statement-card" href="/notes/${seg}/"><span class="statement-icon" aria-hidden="true">${icon('book')}</span><span><b>${esc(noteCopy().title)}</b><small>${esc(noteCopy().lede)}</small></span><em aria-hidden="true">↗</em></a><a class="statement-card" href="/brief/${pubSeg()}"><span class="statement-icon" aria-hidden="true">${icon('bolt')}</span><span><b>${esc(P.brief)}</b><small>${esc(briefCopy().sub)}</small></span><em aria-hidden="true">↗</em></a></div>`;
    const bibAll=list.some(p=>p.bibtex&&!pubHidden(p))?`<button type="button" class="action-button pub-export" data-action="bib-all">${icon('download')}<span>${esc(P.exportAll)}</span></button>`:'';
    return `${commandTitle('cat papers.bib')}${pubPreview()?`<p class="cv-preview-note">${icon('lock')} ${esc(P.preview)}</p>`:''}<h1>${esc(P.title)}</h1><p class="screen-intro">${esc(P.intro)}</p>
      <div class="pub-stats">${stats.map(([n,l])=>`<div><b>${n}</b><span>${esc(l)}</span></div>`).join('')}</div>
      <section class="pub-section"><h2 class="pub-h">${esc(P.published)}</h2>${list.length?`<div class="pub-list">${list.map(pubCard).join('')}</div>${bibAll}`:empty}</section>
      ${prep?`<section class="pub-section"><h2 class="pub-h">${esc(P.prep)}</h2><div class="prep-grid">${prep}</div></section>`:''}
      <section class="pub-section"><h2 class="pub-h">${esc(P.writing)}</h2>${writing}</section>`;
  }
  /* blog/: monthly updates, paper notes, posts and answered questions (blog-data.js, built from blog_src/), together with the
     research notes and the research log, newest first. The list comes first, under a card that sums up the last 30 days
     by itself (recent.js); a sticky side column holds what is next (with deadline countdowns), the question box and the reading footprint. */
  const BLOG_KINDS=['all','now','paper','note','log','post','qa'];
  const blogCopy=()=>({
    en:{title:'Blog',intro:'What I have been up to, notes on the papers I read and what I make of them, and answers to your questions. The research notes and the research log live here too.',
      kinds:{all:'All',now:'Now',paper:'Paper notes',note:'Research notes',log:'Research log',post:'Posts',qa:'Q&A'},kind:{now:'Now',paper:'Paper note',note:'Research note',log:'Log',post:'Post',qa:'Q&A'},
      count:n=>`${n} post${n===1?'':'s'}`,nowLabel:'Recently',auto:'Auto-updated',autoTip:'Counted from this blog and my public GitHub activity, refreshed several times a day',
      did:(prs,posts)=>[prs?`${prs} pull request${prs===1?'':'s'} merged`:'',posts?`${posts} post${posts===1?'':'s'} written`:''].filter(Boolean).join(', '),shipped:'New releases are out',
      merged:(name,n)=>`${name}: ${n} PR${n===1?'':'s'} merged`,released:name=>`New ${name} release`,review:n=>`${n} PR${n===1?'':'s'} in review`,
      wrote:'Writing about',topicOnly:(name,n,days)=>`${name}: ${n} post${n===1?'':'s'} in the last ${days} days`,showAll:'Show all',
      activity:'Developer activity',synced:when=>`GitHub data updated ${when}`,monthly:'Read the update',side:'Blog side panel',
      preparing:'Papers in preparation',reviewing:'Pull requests in review',
      next:'Up next',nextAll:'All submissions',ask:'Ask anonymously',askBtn:'Ask me a question',askSub:'No sign-up needed. Good questions get answered under Q&A.',askSoon:'The question box opens soon',
      qa:'Q&A',rss:'RSS',foot:'Reading footprint',footN:n=>`${n} paper note${n===1?'':'s'} in the last 12 months`,footNone:'The first paper note is on its way.',
      empty:'Nothing here yet.',zh:'中文',min:'min',filter:'Filter posts',page:'Standalone page',depth:{deep:'read closely',skim:'skimmed'}},
    'zh-TW':{title:'Blog',intro:'近期動態、讀過的論文和我的看法，以及大家問的問題；研究筆記和研究日誌也都整理在這裡。',
      kinds:{all:'全部',now:'近況',paper:'論文筆記',note:'研究筆記',log:'研究日誌',post:'隨筆',qa:'Q&A'},kind:{now:'近況',paper:'論文筆記',note:'研究筆記',log:'日誌',post:'隨筆',qa:'Q&A'},
      count:n=>`共 ${n} 篇`,nowLabel:'近期',auto:'自動更新',autoTip:'依照這個 blog 和 GitHub 公開紀錄統計，每天更新數次',
      did:(prs,posts)=>[prs?`合併了 ${prs} 個 PR`:'',posts?`寫了 ${posts} 篇文章`:''].filter(Boolean).join('，'),shipped:'發布了新版本',
      merged:(name,n)=>`${name} 合併 ${n} 個 PR`,released:name=>`${name} 發布新版本`,review:n=>`${n} 個 PR 審查中`,
      wrote:'寫了什麼',topicOnly:(name,n,days)=>`${name}：近 ${days} 天 ${n} 篇`,showAll:'顯示全部',
      activity:'開發動態',synced:when=>`GitHub 資料 ${when}更新`,monthly:'閱讀近況',side:'Blog 側欄',
      preparing:'準備中的論文投稿',reviewing:'審查中的 PR',
      next:'接下來',nextAll:'所有投稿進度',ask:'匿名提問',askBtn:'問我一個問題',askSub:'不用註冊；回答後會整理在 Q&A。',askSoon:'提問箱即將開放',
      qa:'Q&A',rss:'RSS 訂閱',foot:'閱讀足跡',footN:n=>`過去 12 個月寫了 ${n} 篇論文筆記`,footNone:'第一篇論文筆記準備中。',
      empty:'這裡還沒有文章。',zh:'中文',min:'分鐘',filter:'篩選文章',page:'獨立頁面',depth:{deep:'精讀',skim:'略讀'}},
    'zh-CN':{title:'Blog',intro:'近期动态、读过的论文和我的看法，以及大家问的问题；研究笔记和研究日志也都整理在这里。',
      kinds:{all:'全部',now:'近况',paper:'论文笔记',note:'研究笔记',log:'研究日志',post:'随笔',qa:'Q&A'},kind:{now:'近况',paper:'论文笔记',note:'研究笔记',log:'日志',post:'随笔',qa:'Q&A'},
      count:n=>`共 ${n} 篇`,nowLabel:'近期',auto:'自动更新',autoTip:'根据这个 blog 和 GitHub 公开记录统计，每天更新数次',
      did:(prs,posts)=>[prs?`合并了 ${prs} 个 PR`:'',posts?`写了 ${posts} 篇文章`:''].filter(Boolean).join('，'),shipped:'发布了新版本',
      merged:(name,n)=>`${name} 合并 ${n} 个 PR`,released:name=>`${name} 发布新版本`,review:n=>`${n} 个 PR 审查中`,
      wrote:'写了什么',topicOnly:(name,n,days)=>`${name}：近 ${days} 天 ${n} 篇`,showAll:'显示全部',
      activity:'开发动态',synced:when=>`GitHub 数据 ${when}更新`,monthly:'阅读近况',side:'Blog 侧栏',
      preparing:'准备中的论文投稿',reviewing:'审查中的 PR',
      next:'接下来',nextAll:'所有投稿进度',ask:'匿名提问',askBtn:'问我一个问题',askSub:'不用注册；回答后会整理在 Q&A。',askSoon:'提问箱即将开放',
      qa:'Q&A',rss:'RSS 订阅',foot:'阅读足迹',footN:n=>`过去 12 个月写了 ${n} 篇论文笔记`,footNone:'第一篇论文笔记准备中。',
      empty:'这里还没有文章。',zh:'中文',min:'分钟',filter:'筛选文章',page:'独立页面',depth:{deep:'精读',skim:'略读'}}}[locale]);
  let blogFilter=(()=>{try{return sessionStorage.getItem('niansia-blog-filter')||'all';}catch{return 'all';}})();
  if(!BLOG_KINDS.includes(blogFilter))blogFilter='all';
  let blogTopic=''; // set by the card's topic chips, only on top of the "all" list
  function blogEntries() {
    const own=(window.NIANSIA_BLOG?.posts?.[locale]||[]).map(p=>({...p}));
    const notes=(window.NIANSIA_NOTES?.[locale]||[]).map(n=>({...n,type:'note'}));
    const log=(window.NIANSIA_LOG?.[locale]||[]).map(n=>({...n,type:'log'}));
    // A stable sort keeps same-day posts in the feed's publication order.
    return [...own,...notes,...log].sort((a,b)=>b.date.localeCompare(a.date));
  }
  function blogRow(p,i) {
    const B=blogCopy(), [y,m,d]=p.date.split('-');
    const extra=[p.type==='paper'&&p.venue?`<span class="blog-venue" translate="no">${esc(p.venue)}</span>`:'',p.type==='paper'&&B.depth[p.depth]?`<span>${esc(B.depth[p.depth])}</span>`:'',
      p.minutes?`<span>${p.minutes} ${esc(B.min)}</span>`:'',...(p.tags||[]).slice(0,3).map(tg=>`<span class="blog-tag">${esc(tg)}</span>`)].filter(Boolean).join('');
    return `<a class="blog-row" data-kind="${esc(p.type)}" href="${esc(p.url)}" style="--i:${i}"><span class="blog-date"><b>${m}/${d}</b><small>${y}</small></span>
      <span class="blog-main"><span class="blog-kind">${esc(B.kind[p.type]||p.type)}</span>${p.lang&&p.lang!==locale?`<span class="blog-lang">${esc(B.zh)}</span>`:''}
      <strong>${esc(p.type==='qa'?'「'+p.title+'」':p.title)}</strong>${p.type==='paper'&&p.paper?`<small class="blog-paper" translate="no">${esc(p.paper)}</small>`:''}${p.description?`<small>${esc(p.description)}</small>`:''}${extra?`<span class="blog-meta">${extra}</span>`:''}</span>
      ${p.thumb?`<img class="blog-thumb" src="${esc(p.thumb)}" alt="" loading="lazy">`:`<span class="row-arrow" aria-hidden="true">↗</span>`}</a>`;
  }
  const recent=()=>window.NiansiaRecent?.summary(blogEntries(),window.NiansiaDeveloper?.latest());
  // A handwritten monthly update still leads while it is new; after that the card and "up next" run on their own.
  const freshMonthly=()=>blogEntries().find(p=>p.type==='now'&&Date.now()-Date.parse(p.date+'T00:00:00+08:00')<31*864e5);
  function ago(iso) {
    const mins=Math.max(0,Math.round((Date.now()-Date.parse(iso))/6e4)), f=new Intl.RelativeTimeFormat(locale,{numeric:'auto'});
    return mins<60?f.format(-mins,'minute'):mins<2880?f.format(-Math.round(mins/60),'hour'):f.format(-Math.round(mins/1440),'day');
  }
  // The card on top of the list. Merged work links to GitHub; a topic chip narrows the list below to those posts.
  function blogNow() {
    const B=blogCopy(), r=recent();
    if(!r)return '';
    const day=d=>new Intl.DateTimeFormat(locale,{month:'numeric',day:'numeric',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));
    const mine=repo=>`https://github.com/${repo}/pulls?q=${encodeURIComponent('is:pr is:merged author:niansia')}`;
    const out=(kind,url,text,tip='')=>({kind,html:`<a href="${esc(url)}"${tip?` title="${esc(tip)}"`:''} target="_blank" rel="noopener noreferrer">${esc(text)}</a>`});
    const done=[...r.repos.map(g=>out('done',g.rows.length===1?g.rows[0].url:mine(g.rows[0].repo),B.merged(g.name,g.rows.length),g.rows.map(p=>p.title).join('\n'))),
      ...r.releases.map(x=>out('done',x.url,B.released(x.name),x.tag))].slice(0,6);
    if(r.open.length)done.push(out('open','https://github.com/search?type=pullrequests&q='+encodeURIComponent('is:pr is:open draft:false author:niansia -user:niansia -user:zerostel'),B.review(r.open.length)));
    const topics=r.topics.slice(0,6).map(g=>({kind:'topic',html:`<button type="button" data-blog-topic="${esc(g.name)}" aria-pressed="${g.name===blogTopic}"><span translate="no">${esc(g.name)}</span> <em>${g.rows.length}</em></button>`}));
    const list=(items,from)=>items.map((x,i)=>`<li data-kind="${x.kind}" style="--i:${from+i}">${x.html}</li>`).join('');
    const monthly=freshMonthly();
    return `<div class="blog-now" role="region" aria-label="${esc(B.nowLabel)}"><div class="blog-now-k">${icon('spark')}<span>${esc(B.nowLabel)} · <time datetime="${r.from}">${esc(day(r.from))}</time> – <time datetime="${r.to}">${esc(day(r.to))}</time></span><i class="blog-pin" title="${esc(B.autoTip)}">${esc(B.auto)}</i></div>
      <h2>${esc(B.did(r.merged.length,r.posts.length)||B.shipped)}</h2>
      ${done.length?`<ul class="blog-now-pts">${list(done,0)}</ul>`:''}
      ${topics.length>1?`<div class="blog-now-topics"><small id="blog-topics">${esc(B.wrote)}</small><ul class="blog-now-pts" aria-labelledby="blog-topics">${list(topics,done.length)}</ul></div>`:''}
      <div class="blog-now-foot">${monthly?`<a class="blog-now-more" href="${esc(monthly.url)}">${esc(B.monthly)} →</a>`:''}<button type="button" class="blog-now-more" data-view="activity">${esc(B.activity)} →</button>${r.updatedAt?`<small>${esc(B.synced(ago(r.updatedAt)))}</small>`:''}</div></div>`;
  }
  // The GitHub half arrives after the first paint on a cold visit. Leave the card alone while someone is tabbing through it.
  function refreshRecent() {
    const dev=window.NiansiaDeveloper, shown=dev?.latest()?.generatedAt;
    dev?.load().then(d=>{
      if(view!=='blog'||d.generatedAt===shown)return;
      const card=$('.blog-now'), next=$('.blog-next');
      if(card&&!card.contains(document.activeElement))card.outerHTML=blogNow();
      if(next&&!next.contains(document.activeElement))next.outerHTML=blogNext();
    }).catch(()=>{}); // The posts still make a card without GitHub.
  }
  function blogList() {
    const B=blogCopy(), all=blogEntries(), r=blogFilter==='all'&&blogTopic?recent():null, topic=r?.topics.find(g=>g.name===blogTopic);
    const list=topic?topic.rows:blogFilter==='all'?all:all.filter(p=>p.type===blogFilter);
    const head=(['all','now'].includes(blogFilter)?blogNow():'')+(topic?`<div class="blog-topic" role="status"><span>${esc(B.topicOnly(topic.name,topic.rows.length,r.days))}</span><button type="button" data-blog-topic="">${esc(B.showAll)}</button></div>`:'');
    return head+(list.length?list.map(blogRow).join(''):`<p class="blog-empty">${esc(blogFilter==='paper'?B.footNone:B.empty)}</p>`);
  }
  // Up next: papers in preparation (soonest open deadline) and pull requests waiting for review, or the items of a new monthly update.
  function blogNext() {
    const B=blogCopy(), S=subCopy(), venues=(subs()?.venues||[]).filter(v=>!v.deadline||Date.parse(v.deadline)>Date.now());
    const review=recent()?.reviewing||[], waiting=review.reduce((n,g)=>n+g.rows.length,0), due=nextDeadline();
    const items=(freshMonthly()?.groups||[])[1]?.items;
    const row=(name,when,topic,dated,i)=>`<li class="${dated?'is-dated':''}" style="--i:${i}"><span class="bn-dot" aria-hidden="true"></span><b class="bn-name">${esc(name)}</b><span class="bn-when">${when}</span>${topic?`<small class="bn-topic" translate="no">${esc(topic)}</small>`:''}</li>`;
    const auto=[venues.length?[B.preparing,due?`<b data-deadline="${due.deadline}">${countdown(due.deadline)}</b>`:`<small>${esc(S?.tba||'')}</small>`,'',!!due]:null,
      waiting?[B.reviewing,`<b>${waiting}</b>`,review.map(g=>g.name).join(' · '),false]:null].filter(Boolean);
    if(!items?.length&&!auto.length)return '';
    const rows=!items?.length?auto.map((a,i)=>row(...a,i)).join(''):items.map((name,i)=>{
      const v=venues.find(x=>name.startsWith(x.venue)), open=v?.deadline&&Date.parse(v.deadline)>Date.now();
      return `<li class="${open?'is-dated':''}" style="--i:${i}"><span class="bn-dot" aria-hidden="true"></span><b class="bn-name" translate="no">${esc(name)}</b>
        ${v?`<span class="bn-when">${v.deadline?`<b data-deadline="${v.deadline}">${countdown(v.deadline)}</b>`:`<small>${esc(S?.tba||'')}</small>`}</span><small class="bn-topic">${esc(v.topic[locale]||v.topic.en)}${v.deadline?` · ${aoeDate(v.deadline)}`:''}</small>`:''}</li>`;
    }).join('');
    return `<div class="blog-card blog-next"><p class="blog-side-h">${icon('clock')}${esc(B.next)}</p><ul>${rows}</ul>${venues.length?`<button type="button" class="blog-side-more" data-view="research">${esc(B.nextAll)} →</button>`:''}</div>`;
  }
  function blogScreen() {
    const B=blogCopy(), all=blogEntries(), seg=locale==='en'?'en':locale.toLowerCase(), ask=window.NIANSIA_BLOG?.ask||'';
    const count=k=>k==='all'?all.length:all.filter(p=>p.type===k).length;
    const chips=BLOG_KINDS.filter(k=>['all','now','paper','note','qa'].includes(k)||count(k)).map(k=>`<button type="button" class="pf-chip" data-blog-filter="${k}" aria-pressed="${k===blogFilter}"${!count(k)&&k!=='all'?' data-empty':''}><span>${esc(B.kinds[k])}</span><em>${count(k)}</em></button>`).join('');
    // Reading footprint: paper notes per month over the last 12 months; it only shows up once there is a paper note to count.
    const today=new Date(), months=[...Array(12)].map((_,i)=>{const d=new Date(today.getFullYear(),today.getMonth()-11+i,1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;});
    const papers=all.filter(p=>p.type==='paper'), per=months.map(mo=>papers.filter(p=>p.date.startsWith(mo)).length), top=Math.max(1,...per), total=per.reduce((a,b)=>a+b,0);
    const bars=months.map((mo,i)=>`<i style="--h:${per[i]?Math.max(18,per[i]/top*100):6}%" data-n="${per[i]}" title="${mo} · ${per[i]}"></i>`).join('');
    const foot=total?`<div class="blog-card blog-foot"><p class="blog-side-h">${icon('book')}${esc(B.foot)}</p><div class="blog-bars" aria-hidden="true">${bars}</div><small>${esc(B.footN(total))}</small></div>`:'';
    const askCard=`<div class="blog-card blog-ask"><p class="blog-side-h">${icon('chat')}${esc(B.ask)}</p><small>${esc(B.askSub)}</small>${ask?`<a class="action-button primary" href="${esc(ask)}" target="_blank" rel="noopener noreferrer"><span>${esc(B.askBtn)}</span>${icon('link')}</a>`:`<span class="action-button is-soon" aria-disabled="true">${esc(B.askSoon)}</span>`}
      <span class="blog-side-links"><a href="/blog/${seg}/qa/">${esc(B.qa)} →</a><a href="/blog/${seg}/feed.xml">${esc(B.rss)}</a><a href="/blog/${seg}/">${esc(B.page)} ↗</a></span></div>`;
    return `${commandTitle('ls ./blog/')}<div class="directory-heading"><h1>${esc(B.title)}</h1><span class="dir-count" role="status">${esc(B.count(all.length))}</span></div><p class="screen-intro">${esc(B.intro)}</p>
      <div class="blog-layout"><div class="blog-col"><div class="project-filters blog-filters" role="group" aria-label="${esc(B.filter)}">${chips}</div><div class="blog-list">${blogList()}</div></div>
      <div class="blog-side" role="complementary" aria-label="${esc(B.side)}">${blogNext()}${askCard}${foot}</div></div>`;
  }
  function setBlogFilter(key, focus) {
    if(!BLOG_KINDS.includes(key))return false;
    blogFilter=key; blogTopic=''; try{sessionStorage.setItem('niansia-blog-filter',key);}catch{}
    if(view!=='blog')return true;
    root.querySelectorAll('[data-blog-filter]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.blogFilter===key)));
    const list=$('.blog-list'); if(list){ list.innerHTML=blogList(); if(motion()){list.classList.remove('is-filtering');void list.offsetWidth;list.classList.add('is-filtering');} }
    if(focus)root.querySelector(`[data-blog-filter="${key}"]`)?.focus({preventScroll:true});
    return true;
  }
  function setBlogTopic(name) {
    const next=name===blogTopic?'':name;
    if(blogFilter!=='all')setBlogFilter('all');
    blogTopic=next;
    const list=$('.blog-list'); if(!list)return;
    list.innerHTML=blogList();
    list.classList.remove('is-filtering'); if(motion()){void list.offsetWidth;list.classList.add('is-filtering');}
    // "Show all" is gone once it is used, so focus goes back to the chip that was on.
    (list.querySelector(`[data-blog-topic="${CSS.escape(name)}"]`)||list.querySelector('[data-blog-topic]'))?.focus({preventScroll:true});
  }
  const briefCopy=()=>({en:{chip:'In a hurry? One-page brief',sub:'Research, papers, selected projects and contact on one printable page.',label:'Brief',search:'Search'},
    'zh-TW':{chip:'時間不多？一頁式簡介',sub:'研究方向、論文、代表作品與聯絡方式，一頁看完，也能列印。',label:'快速瀏覽',search:'搜尋'},
    'zh-CN':{chip:'时间不多？一页式简介',sub:'研究方向、论文、代表作品与联系方式，一页看完，也能打印。',label:'快速浏览',search:'搜索'}}[locale]);
  const tourCta=()=>({en:'Take a one-minute tour with Yuki','zh-TW':'讓 Yuki 帶你導覽一分鐘','zh-CN':'让 Yuki 带你导览一分钟'}[locale]);
  /* Adversarial Lab: an in-browser attack playground that sits under the AI-security research direction. */
  const advCopy=()=>({en:{t:'Try it: fool a neural network',s:'Adversarial Lab · FGSM and PGD attacks, decision maps and an adversarially trained model, all running on your CPU.'},
    'zh-TW':{t:'動手試試：騙過神經網路',s:'對抗樣本實驗室 · FGSM／PGD 攻擊、決策地圖與對抗訓練模型，全部在你的 CPU 上執行。'},
    'zh-CN':{t:'动手试试：骗过神经网络',s:'对抗样本实验室 · FGSM／PGD 攻击、决策地图与对抗训练模型，全部在你的 CPU 上运行。'}}[locale]);
  function advCard() { const c=advCopy(); return `<a class="lg-try adv-try" href="/lab/adversarial/?lang=${locale}"><span class="adv-eq" aria-hidden="true"><i>7</i><b>+</b><i class="adv-noise"></i><b>=</b><i class="adv-fooled">3</i></span><span><b>${esc(c.t)}</b><small>${esc(c.s)}</small></span><em aria-hidden="true">↗</em></a>`; }
  function bibtexAll() { return pubList().filter(p=>p.bibtex&&!pubHidden(p)).map(p=>p.bibtex).join('\n\n')+'\n'; }
  /* Project filters: a project can sit in several groups (Adversarial Lab is both vision and security). */
  const PROJECT_FILTERS=[['all',null],['vision',['lumigrid','chromarecover','adversarial-lab']],['security',['zerostel','adversarial-lab','contextsec','merriv','ai-repo-gardener']],
    ['agents',['zerostel','taiwan-exam','contextsec','ai-repo-gardener','psg','noveltyaudit','research-meeting-coach']],['research',['noveltyaudit','research-meeting-coach']],
    ['systems',['zerostel','kcrashlab','merriv','psg']],['demo',['admittracetw','adversarial-lab','lumigrid','chromarecover']]];
  const filterCopy=()=>({en:{all:'All',vision:'Computer vision',security:'AI security & trust',agents:'Agents & Skills',research:'Research tools',systems:'Reliability & evidence',demo:'Try in the browser',label:'Filter projects',of:(a,b)=>`${a} of ${b} ${t().directory}`},
    'zh-TW':{all:'全部',vision:'電腦視覺',security:'AI 安全與可信',agents:'Agent Skill 與 AI 代理',research:'研究工具',systems:'可靠性與證據',demo:'可以線上試玩',label:'篩選作品',of:(a,b)=>`${a} / ${b} 項作品`},
    'zh-CN':{all:'全部',vision:'计算机视觉',security:'AI 安全与可信',agents:'Agent Skill 与 AI 代理',research:'研究工具',systems:'可靠性与证据',demo:'可以在线试玩',label:'筛选作品',of:(a,b)=>`${a} / ${b} 项作品`}}[locale]);
  let projectFilter=(()=>{try{return sessionStorage.getItem('niansia-project-filter')||'all';}catch{return 'all';}})();
  if(!PROJECT_FILTERS.some(([k])=>k===projectFilter))projectFilter='all';
  const filterIds=key=>PROJECT_FILTERS.find(([k])=>k===key)?.[1];
  let projectQuery='', diveMode=false;
  const diveFor=id=>window.NIANSIA_DIVES?.[locale]?.[id];
  function visibleProjects() {
    const ids=filterIds(projectFilter);
    const words=projectQuery.toLowerCase().trim().split(/\s+/);
    return projects().map((p,i)=>({p,i})).filter(({p})=>{
      if (ids && !ids.includes(p.id)) return false;
      const text=[p.name,p.category,p.status,p.description,p.evidence,p.id,diveFor(p.id)?.question].join(' ').toLowerCase();
      return words.every(word=>text.includes(word));
    });
  }
  function directoryHTML(c) {
    const F=filterCopy(), all=projects(), vis=visibleProjects();
    if(!vis.some(v=>v.i===selectedProject))selectedProject=vis[0]?.i??0;
    const categories=PROJECT_FILTERS.map(([key])=>`<option value="${key}" ${key===projectFilter?'selected':''}>${esc(F[key])}</option>`).join('');
    const chips=PROJECT_FILTERS.map(([k,ids])=>`<button type="button" class="pf-chip${k==='demo'?' is-demo':''}" data-filter="${k}" aria-pressed="${k===projectFilter}">${k==='demo'?icon('play'):''}<span>${esc(F[k])}</span><em>${ids?ids.filter(id=>all.some(p=>p.id===id)).length:all.length}</em></button>`).join('');
    const rows=vis.map(({p,i},n)=>`<a class="project-row ${i===selectedProject?'is-selected':''}" href="/p/${p.id}/${pubSeg()}" data-project="${p.id}" data-project-index="${i}" style="--i:${n}"><span class="row-index">${String(n+1).padStart(2,'0')}</span><span class="project-row-title"><strong translate="no">${p.name}</strong><small>${diveMode&&diveFor(p.id)?diveFor(p.id).question:esc(p.category)}</small></span><span class="project-status">${p.status}</span><span class="row-arrow">↗</span></a>`).join('');
    const count=projectFilter==='all'&&!projectQuery?`${String(all.length).padStart(2,'0')} ${c.directory}`:F.of(vis.length,all.length);
    return `<div class="directory-heading"><h1>${c.all}</h1><span class="dir-count" role="status">${esc(count)}</span></div><p class="screen-intro">${c.projectIntro}</p>
      <button type="button" class="dive-idx" aria-pressed="${diveMode}" data-action="dive-index">${icon('research')}${locale==='en'?'Project deep dives':locale==='zh-TW'?'作品技術解析':'作品技术解析'} ${icon('chevDown')}</button>
      <label class="project-query">${icon('search')}<input type="search" autocomplete="off" maxlength="100" enterkeyhint="search" data-project-search aria-label="${c.desk.find}" placeholder="${c.desk.find}" value="${esc(projectQuery)}"></label>
      <label class="project-category">${icon('folder')}<select aria-label="${esc(F.label)}" data-project-category>${categories}</select>${icon('chevDown')}</label>
      <div class="project-filters" role="group" aria-label="${esc(F.label)}">${chips}</div><div class="project-directory" aria-label="${c.all}">${rows||`<div class="query-empty">${c.desk.empty} <button type="button" data-action="reset-filters">${c.desk.clear}</button></div>`}</div>`;
  }
  function setProjectFilter(key, focus) {
    if(!PROJECT_FILTERS.some(([k])=>k===key))return false;
    projectFilter=key; try{sessionStorage.setItem('niansia-project-filter',key);}catch{}
    if(view!=='projects'||projectId)return true;
    const out=$('.terminal-output'), top=out.scrollTop;
    const filters=out.querySelector('.project-filters'), left=filters.scrollLeft;
    const box=document.createElement('div'); box.innerHTML=directoryHTML(t());
    $('[data-project-category]').value=key;
    filters.replaceWith(box.querySelector('.project-filters'));
    out.querySelector('.project-filters').scrollLeft=left;
    out.querySelector('.project-directory').replaceWith(box.querySelector('.project-directory'));
    out.querySelector('.dir-count').textContent=box.querySelector('.dir-count').textContent;
    if(focus && motion())out.querySelector('.project-directory').classList.add('is-filtering');
    out.scrollTop=top;
    if(focus){
      const active=out.querySelector(`[data-filter="${key}"]`);
      active.focus({preventScroll:true});
      active.scrollIntoView({block:'nearest',inline:'nearest'});
    }
    message(`${filterCopy()[key]} · ${visibleProjects().length}`);
    return true;
  }
  let disposeInsight;
  function screen(animate=true) {
    disposeInsight?.(); disposeInsight=null;
    const c=t(), items=projects(), item=items.find(p=>p.id===projectId);
    let html='';
    // the home view keeps the pagetitle of index.qmd, which leads with the name people search for
    document.title = view==='home' ? ({en:'Niansia | AI Security & Computer Vision Portfolio','zh-TW':'Niansia｜AI 安全與電腦視覺作品集','zh-CN':'Niansia｜AI 安全与计算机视觉作品集'}[locale]) : `${item?.name || navLabel(view,c)} | Niansia terminal`;
    if (view==='home') html=homeScreen(c);
    if (view==='about') html=`${commandTitle('cat about.md')}<h1>${c.aboutTitle}</h1><div class="reading"><p>${c.bio}</p><p>${c.bio2}</p><p>${c.bio3}</p><h2>${c.education}</h2><ul class="education-list"><li><span class="edu-dot" aria-hidden="true"></span>${c.undergrad}</li><li><span class="edu-dot is-now" aria-hidden="true"></span>${c.graduate}<small>${c.leave}</small></li></ul><div class="interest-tags">${c.interests.split(' / ').map(tag=>`<span>${tag}</span>`).join('')}</div></div>${communityBlock()}${button('research',c.nav[3],true)}`;
    if (view==='research') html=`${commandTitle('cat research.md')}<h1>${c.researchTitle}</h1><p class="screen-intro">${c.researchIntro}</p>${capCopy()?`<button type="button" class="cap-jump" data-cap-jump>✦ ${esc(capCopy().open)} ↓</button>`:''}<div class="research-entry"><span>01</span><div><h2>${c.researchA}</h2><p>${c.researchABody}</p><small>security / robustness / evaluation</small></div></div>${advCard()}<div class="research-entry"><span>02</span><div><h2>${c.researchB}</h2><p>${c.researchBBody}</p><small>vision / reasoning / grounding</small></div></div>${statementLink()}${notesBlock()}${logBlock()}${capstoneBlock()}${teBlock()}${submissionsBlock()}<p class="comment-line">${c.researchNote}</p>`;
    if (view==='contact') html=`${commandTitle('cat contact.txt')}<h1>${c.contactTitle}</h1><div class="reading"><p>${c.contactBody}</p><div class="contact-address"><span translate="no">email:</span><a href="mailto:niansia930202@gmail.com" translate="no">niansia930202@gmail.com</a></div><div class="output-actions"><a class="action-button primary" href="mailto:niansia930202@gmail.com">${icon('mail')}<span>${c.send}</span></a><button class="action-button" data-action="copy">${icon('copy')}<span>${c.copy}</span></button></div><a class="github-link" href="https://github.com/niansia" target="_blank" rel="noopener noreferrer">github.com/niansia ${icon('link')}</a></div>`;
    if (view==='atlas'||view==='activity') html='<section class="insights"></section>';
    if (view==='hobbies') html=hobbiesScreen();
    if (view==='guestbook') html=window.NIANSIA_GUESTBOOK?window.NIANSIA_GUESTBOOK.screen(locale,commandTitle('cat guestbook.md')):`${commandTitle('cat guestbook.md')}<p>${t().noMatches}</p>`;
    if (view==='cv') html=cvScreen();
    if (view==='papers') html=papersScreen();
    if (view==='blog') html=blogScreen();
    if (view==='help') html=`${commandTitle('help')}<h1>${c.guideTitle}</h1><p>${c.guideIntro}</p><dl class="keyboard-guide">${c.keys.map(([key,description])=>`<div><dt><kbd>${key}</kbd></dt><dd>${description}</dd></div>`).join('')}</dl><h2>${c.commands}</h2>${commandCatalogue()}<p class="comment-line">${c.simulation}</p>`;
    if (view==='projects' && !item) html=`${commandTitle('ls ./projects/')}${directoryHTML(c)}`;
    if (view==='projects' && item) html=`${commandTitle('cat projects/'+esc(item.id)+'/README.md')}<button class="back-link" data-view="projects">← ${c.all}</button><div class="project-detail"><p class="detail-meta">${esc(item.category)}<span>${esc(item.status)}</span></p><h1 translate="no">${esc(item.name)}</h1>${diveFor(item.id)?.html||`<p class="project-description">${esc(item.description)}</p>`}${item.id==='taiwan-exam'?'<img class="project-art" src="/assets/work/taiwan-exam-social-preview.png" width="1280" height="640" alt="Taiwan Exam" loading="lazy">'+teFilmCard()+examsCard():''}${item.id==='zerostel'?'<img class="project-art" src="/assets/work/zerostel-demo.png" width="1560" height="860" alt="zerostel log and zerostel undo in a terminal" loading="lazy">':''}${showcaseHTML(item.id)}${item.id==='adversarial-lab'?'<img class="project-art" src="/assets/og/adversarial-demo.jpg" width="1200" height="630" alt="Adversarial Lab" loading="lazy">'+advCard():''}<h2>${c.evidence}</h2><p>${esc(item.evidence)}</p><div class="output-actions"><a class="action-button primary" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer"><span>${c.source}</span>${icon('link')}</a><a class="action-button" href="${esc(item.reference)}" target="_blank" rel="noopener noreferrer"><span>${esc(item.referenceLabel)}</span>${icon('link')}</a><button class="action-button" data-ask="${esc(item.name)}">${icon('chat')}<span>${c.askTitle}</span></button><button class="action-button" data-action="share" data-share="/p/${esc(item.id)}/${locale==='en'?'':locale.toLowerCase()+'/'}">${icon('link')}<span>${esc(noteCopy().share)}</span></button></div><div class="project-pagination"><button data-project-step="-1">← ${c.prev}</button><span>${items.indexOf(item)+1} / ${items.length}</span><button data-project-step="1">${c.next} →</button></div></div>`;
    const output=$('.terminal-output'); output.dataset.view=view; output.innerHTML=html; output.scrollTop=0; renderJournal(); updateCountdown();
    if (view==='atlas'||view==='activity') {
      const panel=output.querySelector('.insights');
      const module=view==='activity'?window.NiansiaDeveloper:window.NiansiaAtlasData&&window.NiansiaAtlas;
      if(module) disposeInsight=module.mount(panel,locale,route);
      else {
        panel.innerHTML=`<button class="ins-more">${esc(navLabel(view))} · ${locale==='en'?'Reload':locale==='zh-TW'?'重新載入':'重新加载'}</button>`;
        panel.querySelector('button').onclick=()=>location.reload();
      }
    }
    window.NiansiaSeasons?.attach(output);
    if (view==='home') window.NiansiaDeveloper?.preview(output.querySelector('[data-activity-preview]'),locale);
    if (view==='research') initCapstone();
    if (view==='blog') refreshRecent();
    if (view==='guestbook') window.NIANSIA_GUESTBOOK?.mount(output,locale);
    if (view==='projects' && projectId) initShowcase(projectId);
    output.classList.remove('screen-enter'); if (animate && motion()) { void output.offsetWidth; output.classList.add('screen-enter'); }
    root.querySelectorAll('[data-nav-index]').forEach((el,i)=>{el.classList.toggle('is-current',i===paths.indexOf(view));el.classList.toggle('is-selected',i===selectedNav);el.setAttribute('aria-current',i===paths.indexOf(view)?'page':'false');});
    for (const link of root.querySelectorAll('.phone-tabs [data-view], #phone-menu [data-view]')) {
      link.setAttribute('aria-current',link.dataset.view===view?'page':'false');
    }
    $('[data-action="more"]').setAttribute('aria-current',primaryTabs.includes(view)?'false':'page');
    moveIndicator();
  }
  function moveIndicator() {
    const current = $(`[data-nav-index="${paths.indexOf(view)}"]`), bar = $('.nav-indicator');
    if (!current || !bar) return;
    bar.style.transform = `translate(${current.offsetLeft}px, ${current.offsetTop}px)`;
    bar.style.width = `${current.offsetWidth}px`; bar.style.height = `${current.offsetHeight}px`;
  }
  // Store pane positions per history entry. The document itself never scrolls.
  let directoryTop=0;
  function rememberPane() {
    const top=$('.terminal-output').scrollTop;
    if (view==='projects' && !projectId) directoryTop=top;
    history.replaceState({...history.state,top,projectQuery,projectFilter,blogFilter},'');
  }
  function navigate(next,id='',options={}) {
    if (!paths.includes(next)) return;
    rememberPane();
    if ($('.terminal-window').classList.contains('is-minimized')) windowAction('win-min');
    const a=depthOf(view,projectId), b=depthOf(next,id);
    const dir=b>a?'fwd':b<a?'back':paths.indexOf(next)>=paths.indexOf(view)?'fwd':'back';
    // The morphing title: the row (or card) that was clicked going in, the page heading coming back out.
    const leaving=projectId;
    const from=id&&options.origin?.querySelector?.('strong')||(leaving&&!id?titleOf(leaving):null);
    const to=id?()=>root.querySelector('.project-detail h1'):leaving?()=>root.querySelector(`[data-project="${CSS.escape(leaving)}"] strong`):null;
    const smooth=!options.keyboard&&motion('pages')&&!!document.startViewTransition;
    const change=()=>{
      view=next;projectId=id;selectedNav=paths.indexOf(view);
      if (id) selectedProject=Math.max(0,projects().findIndex(p=>p.id===id));
      history.pushState(null,'',`${langBase()}${festivalQuery()}#${view}${id?'/'+encodeURIComponent(id):options.section?'/'+encodeURIComponent(options.section):''}`);
      screen(!options.keyboard&&!smooth); message(t().ready);
      if (leaving && !id && next==='projects') $('.terminal-output').scrollTop=directoryTop;
      emit('navigate', {view, id, quiet: !!options.quiet});
      if (options.keyboard) $('.terminal-output').focus({preventScroll:true});
    };
    if (smooth) navTransition(change,{dir,from,to}); else change();
  }
  function goBack() {
    const input=document.activeElement?.matches('[data-command-input]') ? document.activeElement : $('#terminal-command');
    if (document.activeElement===input && input.value) {input.value='';message(t().ready);return;}
    if (projectId) {navigate('projects','',{keyboard:true});$(`[data-project-index="${selectedProject}"]`)?.focus({preventScroll:true});}
    else if (view!=='home') navigate('home','',{keyboard:true});
    else {input.blur();selectedNav=0;selectNav();message(t().ready);}
  }
  function message(text) {const el=$('.command-message'); if (el) el.textContent=text;}
  function toast(text) {const el=$('.toast');el.textContent=text;el.hidden=false;el.classList.remove('is-in');void el.offsetWidth;el.classList.add('is-in');clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.hidden=true;},2800);}
  function selectNav() {
    root.querySelectorAll('[data-nav-index]').forEach((el,i)=>el.classList.toggle('is-selected',i===selectedNav));
    const el=$(`[data-nav-index="${selectedNav}"]`);el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',inline:'nearest'});
    message(`${navLabel(paths[selectedNav])} · Enter ${t().open}`);
  }
  function moveSelection(key) {
    const inDirectory=view==='projects'&&!projectId;
    const order=inDirectory?visibleProjects().map(v=>v.i):null;
    const count=inDirectory?order.length:paths.length;
    if (!count) return;
    let index=inDirectory?Math.max(0,order.indexOf(selectedProject)):selectedNav;
    index=key==='Home'?0:key==='End'?count-1:(index+(key==='ArrowUp'?-1:1)+count)%count;
    if(inDirectory){selectedProject=order[index];root.querySelectorAll('[data-project-index]').forEach(el=>el.classList.toggle('is-selected',Number(el.dataset.projectIndex)===selectedProject));const el=$(`[data-project-index="${selectedProject}"]`);el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});}
    else {selectedNav=index;selectNav();}
  }
  function changeLanguage(next, origin) {
    if (!window.NIANSIA_COPY[next]) return;
    toggleStyles(false);
    toggleMotionMenu(false);
    toggleLanguages(false);
    if (locale===next) { origin?.focus({preventScroll:true}); return; }
    transition(() => {
      rememberPane();
      locale=next;store.set('language',locale);
      history.pushState(history.state,'',`${langBase()}${festivalQuery()}#${view}${projectId?'/'+projectId:['atlas','activity'].includes(view)?location.hash.slice(1+view.length):''}`);
      shell(); emit('locale', {locale});
      if(origin?.matches('[data-language-menu]')) $('[data-language-menu]').focus({preventScroll:true});
    }, origin);
  }
  /* The command log shows the newest result; earlier ones wait behind "show N earlier", and the whole log can be folded
     to one line or cleared. A new command always unfolds it, so its output is never hidden. Kept for the visit. */
  let journalMode=(()=>{try{return sessionStorage.getItem('niansia-journal')||'latest';}catch{return 'latest';}})();
  const journalCopy=()=>({en:{title:'Command log',earlier:n=>`Show ${n} earlier`,latest:'Latest only',fold:'Collapse',open:'Expand',clear:'Clear'},
    'zh-TW':{title:'指令紀錄',earlier:n=>`顯示先前 ${n} 筆`,latest:'只看最新',fold:'收起',open:'展開',clear:'清除'},
    'zh-CN':{title:'指令记录',earlier:n=>`显示先前 ${n} 条`,latest:'只看最新',fold:'收起',open:'展开',clear:'清除'}}[locale]);
  const entryHTML=(entry,isNew)=>`<div class="command-entry ${isNew?'is-new':''} ${entry.yuki?'from-yuki':''}"><div class="command-entry-input" translate="no">❯ ${esc(entry.command)}</div><pre>${esc(entry.text)}</pre>${entry.links?.length?`<div class="result-links">${entry.links.map(link=>link.id?`<button data-project="${esc(link.id)}">${esc(link.label)} ↗</button>`:link.url?`<a href="${esc(link.url)}" target="_blank" rel="noopener noreferrer">${esc(link.label)} ↗</a>`:`<button data-command="${esc(link.command)}">${esc(link.label)}</button>`).join('')}</div>`:''}</div>`;
  function renderJournal(fresh=false) {
    const region=$('.command-results');if(!region)return;
    region.hidden=!commandEntries.length;
    if(!commandEntries.length){region.innerHTML='';return;}
    const J=journalCopy(),n=commandEntries.length,last=commandEntries[n-1],mode=journalMode,folded=mode==='min';
    const shown=mode==='all'?commandEntries:folded?[]:[last];
    region.classList.toggle('is-folded',folded);
    region.innerHTML=`<div class="journal-head"><button type="button" class="journal-title" data-journal="${folded?'latest':'min'}" aria-expanded="${!folded}">${icon('terminal')}<span>${esc(J.title)}</span><em>${n}</em>${folded?`<code translate="no">❯ ${esc(last.command)}</code>`:''}</button>`
      +`<span class="journal-tools">${n>1&&!folded?`<button type="button" data-journal="${mode==='all'?'latest':'all'}">${esc(mode==='all'?J.latest:J.earlier(n-1))}</button>`:''}`
      +`<button type="button" class="journal-icon" data-journal="${folded?'latest':'min'}" aria-label="${esc(folded?J.open:J.fold)}" title="${esc(folded?J.open:J.fold)}">${icon(folded?'chevDown':'chevUp')}</button>`
      +`<button type="button" class="journal-icon" data-journal="clear" aria-label="${esc(J.clear)}" title="${esc(J.clear)}">${icon('trash')}</button></span></div>`
      +shown.map((entry,i)=>entryHTML(entry,fresh&&i===shown.length-1)).join('');
    region.scrollTop=mode==='all'?region.scrollHeight:0;
  }
  function journal(action) {
    if(action==='clear'){commandEntries=[];renderJournal();message(n(t().commandHint));$('#terminal-command')?.focus({preventScroll:true});return;}
    journalMode=action;try{sessionStorage.setItem('niansia-journal',action);}catch{}
    renderJournal();$(`.command-results [data-journal]`)?.focus({preventScroll:true});
  }
  function record(command,text,links=[],extra={}) {
    commandEntries.push({command,text:String(text),links,...extra});
    if(commandEntries.length>20)commandEntries.shift();
    if(journalMode==='min')journalMode='latest';   // a new command's output is never folded away
    renderJournal(true);$('.terminal-output').scrollTop=0;message(String(text).split('\n')[0]||t().done);
  }
  function complete(value) {
    const split=value.indexOf(' '),head=split<0?value:value.slice(0,split),tail=split<0?'':value.slice(split+1).toLowerCase();
    if(split<0)return catalogue.map(c=>c.name).filter(name=>name.startsWith(head.toLowerCase()));
    const journey=kind=>(window.YukiJourney?.ofKind(kind)||[]).map(r=>r.id);
    const values={season:['auto','spring','summer','autumn','winter'],weather:['auto','clear','breeze','rain','snow','off'],dive:projects().map(p=>p.id),festival:['list','auto','off',...(window.NIANSIA_FESTIVAL?.list||[]).map(f=>f.id)],accessory:['list','auto','none',...Object.keys(window.YukiWardrobe?.accessories||{})],outfit:['list','auto',...(window.YukiWardrobe?.outfits()||[]).map(o=>o.id)],theme:themes,style:themes,lang:['en','zh-tw','zh-cn'],tour:['research','builder','fun'],trick:['spin','guitar',...journey('perform')],play:['yarn','chase','jump','run','butterfly','roll',...journey('play')],yuki:['on','off','menu','levels','settings'],feed:['fish',...journey('food')],projects:PROJECT_FILTERS.map(([k])=>k),motion:['on','off'],follow:['on','off'],trail:['hearts','paws','stars','petals','off'],cursor:['s','m','l'],help:catalogue.map(c=>c.name)};
    const destinations=['home','about.md','research.md','papers.bib','atlas.svg','activity.log','contact.txt','hobbies.md','guestbook.md','projects/',...projects().map(p=>p.id),...projects().map(p=>'projects/'+p.id+'/README.md')];
    return (values[head]||(['cd','cat','open','github'].includes(head)?destinations:[])).filter(item=>item.startsWith(tail)).map(item=>head+' '+item);
  }
  let tabCycle=null;
  function cycleTab(input,back) {
    const value=input.value;
    if(tabCycle&&tabCycle.input===input&&value===tabCycle.list[tabCycle.index]) {
      tabCycle.index=(tabCycle.index+(back?-1:1)+tabCycle.list.length)%tabCycle.list.length;
    } else {
      if(!value.trim()&&back)return false; // keep Shift+Tab for leaving an empty field
      let list=complete(value.trimStart());
      if(list.length===1&&list[0]===value.trim()) {
        const args=complete(list[0]+' ');
        if(args.length)list=args;
      }
      if(!list.length){message(t().historyHint);return true;} // no match: stay in the field, like a shell
      if(list.length===1){input.value=list[0]+(complete(list[0]+' ').length?' ':'');tabCycle=null;message(list[0]);return true;}
      tabCycle={input,list,index:back?list.length-1:0};
    }
    const {list,index}=tabCycle;
    input.value=list[index];
    input.setSelectionRange(input.value.length,input.value.length);
    // Show where we are: the whole list when short, otherwise two neighbours on each side.
    const shown=list.length<=5?list.map((c,i)=>i===index?`[ ${c} ]`:c):[-2,-1,0,1,2].map(d=>{const c=list[(index+d+list.length)%list.length];return d?c:`[ ${c} ]`;});
    message(`Tab ${index+1}/${list.length} · ${shown.join(' · ')}`);
    return true;
  }
  function resolveTarget(value) {
    const name=value.toLowerCase().replace(/^(~\/|\.\/|\/)/,'').replace(/\/readme\.md$/,'').replace(/\/$/,'');
    const aliases={'':'home','~':'home','start.sh':'home','about.md':'about','profile':'about','research.md':'research','atlas.svg':'atlas','activity.log':'activity',dashboard:'activity',graph:'atlas','contact.txt':'contact','hobbies.md':'hobbies','guestbook.md':'guestbook','cv.pdf':'cv','papers.bib':'papers','blog/':'blog','now':'blog','qa':'blog','publications':'papers','pubs':'papers','bib':'papers','hobby':'hobbies','cosplay':'hobbies','work':'projects','portfolio':'projects'};
    const path=aliases[name]||name;
    if(paths.includes(path))return {view:path};
    const item=projects().find(p=>p.id===name.replace(/^projects\//,'')||p.name.toLowerCase()===name);
    return item?{view:'projects',id:item.id}:null;
  }
  function askYuki(value, raw) {
    const brain=yuki();
    if(!brain){record(raw,t().unknown);return;}
    message(t().typing);
    brain.ask(value,{source:'terminal'}).then(reply=>record(raw,reply.text,reply.links||[],{yuki:true}));
  }
  function petCommand(name, value) {
    const pet=yuki();
    if(!pet){record(value,t().unknown);return;}
    if(name!=='hide'&&!pet.visible())pet.act('show');
    record(value,pet.act(name)||t().done,[],{yuki:true});
  }
  function runCommand(raw) {
    const value=raw.trim().slice(0,500);if(!value)return;
    commandHistory.push(value);if(commandHistory.length>50)commandHistory.shift();historyIndex=commandHistory.length;
    if(window.NiansiaEggs?.run(value)) return;
    const parsed=window.NIANSIA_TERMINAL.parse(value);
    if(parsed.error){record(value,t().quoteError);return;}
    const aliases={'?':'help','四季':'season','天氣':'weather','天气':'weather','解析':'dive',graph:'atlas',dashboard:'activity','星圖':'atlas','星图':'atlas','開發動態':'activity','开发动态':'activity',pat:'pet','摸摸':'pet','摸頭':'pet','摸头':'pet','趴下':'lie','趴著':'lie','趴着':'lie','起身':'wake',gb:'guestbook','考卷':'exams','模擬考':'exams','模拟考':'exams',gallery:'exams','留言板':'guestbook','留言':'guestbook',resume:'cv',linkedin:'cv','cv.pdf':'cv','履歷':'cv','简历':'cv',work:'projects',portfolio:'projects',profile:'about','./start.sh':'home','start.sh':'home',meow:'pet',search:'find','作品':'projects','研究':'research','聯絡':'contact','联系':'contact',ddl:'deadlines',countdown:'deadlines',publications:'papers',pubs:'papers',bib:'papers','部落格':'blog','博客':'blog',now:'blog',posts:'blog','論文':'papers','论文':'papers',paper:'papers',quick:'brief','快速瀏覽':'brief','快速浏览':'brief','簡介':'brief','简介':'brief',guide:'tour','導覽':'tour','导览':'tour',cmdk:'palette','ctrl+k':'palette',adversarial:'attack',adv:'attack',fgsm:'attack',pgd:'attack','對抗':'attack','对抗':'attack','專題':'capstone','专题':'capstone','投稿':'deadlines','截止':'deadlines',hobby:'hobbies',cosplay:'hobbies',cos:'hobbies',fun:'hobbies','興趣':'hobbies','兴趣':'hobbies','日常':'hobbies','關於':'about','关于':'about'};
    const name=aliases[parsed.name]||parsed.name,args=parsed.args,arg=args.join(' '),lower=arg.toLowerCase();
    const definition=catalogue.find(c=>c.name===name);
    const usage=()=>record(value,`${t().usage}: ${definition?.usage||'help'}\n${definition?.description[locale]||t().unknown}`);
    const finish=(text,links)=>record(value,text,links);
    const projectLinks=items=>items.map(p=>({id:p.id,label:p.name}));
    const showTarget=target=>{navigate(target.view,target.id||'',{keyboard:true});finish(t().routeReplies[target.view]);};
    if(name==='projects'&&args.length){
      const F=filterCopy(), key=PROJECT_FILTERS.map(([k])=>k).find(k=>k===lower||F[k].toLowerCase()===lower);
      if(!key){finish(`${t().usage}: projects [${PROJECT_FILTERS.map(([k])=>k).join('|')}]`);return;}
      setProjectFilter(key);navigate('projects','',{keyboard:true});
      finish(visibleProjects().map(({p})=>`${p.name} · ${p.category}`).join('\n'),projectLinks(visibleProjects().map(v=>v.p)));return;
    }
    if(paths.includes(name)&&name!=='help'){
      if(args.length){usage();return;}showTarget({view:name});return;
    }
    switch(name){
      case 'help': {
        if(!arg){navigate('help','',{keyboard:true});finish(n(t().commandHelp));}
        else {const command=catalogue.find(c=>c.name===lower);if(command)finish(`${command.usage}\n${command.description[locale]}\n> ${command.example}`);else finish(t().unknown);}
        break;
      }
      case 'capstone': {
        navigate('research','',{keyboard:true});
        setTimeout(()=>$('#capstone')?.scrollIntoView({behavior:motion()?'smooth':'auto',block:'start'}),60);
        finish(capCopy()?.title||t().unknown);break;
      }
      case 'deadlines': {
        const S=subCopy();
        if(!S){finish(t().unknown);break;}
        finish(`${S.title}\n`+subs().venues.map(v=>`${v.venue.padEnd(10)} ${(v.topic[locale]||v.topic.en)} · ${v.deadline?`${aoeDate(v.deadline)} · ${countdown(v.deadline)}`:S.tba}`).join('\n'));
        break;
      }
      case 'brief':finish(`/brief/${pubSeg()}`);location.href=`/brief/${pubSeg()}`;break;
      case 'tour':{const T=window.YUKI_TOUR;if(!T){finish(t().unknown);break;}const track=['research','builder','fun'].includes(lower)?lower:'';finish(track?`tour: ${track}`:'tour');T.start(track);break;}
      case 'palette':window.NIANSIA_PALETTE?.open(arg);finish('⌘K / Ctrl+K');break;
      case 'whoami':finish(`Niansia\n${t().role}\n${t().leave}\n${t().interests}`);break;
      case 'ls': {
        const location=lower|| (view==='projects'?'projects':'~');
        if(['projects','projects/','./projects/','~/projects/','~/projects'].includes(location))finish(projects().map(p=>`${p.id}/  [${p.status}]`).join('\n'),projectLinks(projects()));
        else if(['~','/','.','./'].includes(location))finish(files.join('\n'));
        else {const target=resolveTarget(arg);if(target?.id)finish('README.md\n'+projects().find(p=>p.id===target.id).category);else usage();}
        break;
      }
      case 'cd':case 'cat':case 'open': {
        if(name==='cd'&&['..','../'].includes(lower)){goBack();finish(t().routeReplies[view]);break;}
        if(!arg&&name!=='cd'){usage();break;}
        const target=resolveTarget(arg);if(target)showTarget(target);else finish(t().noMatches);
        break;
      }
      case 'pwd':finish(view==='projects'?'~/projects/'+projectId:'~/');break;
      case 'tree':finish('~/\n├── start.sh\n├── about.md\n├── research.md\n├── papers.bib\n├── blog/\n├── atlas.svg\n├── activity.log\n├── contact.txt\n├── hobbies.md\n├── guestbook.md\n└── projects/\n'+projects().map((p,i)=>`    ${i===projects().length-1?'└':'├'}── ${p.id}/`).join('\n'));break;
      case 'find':case 'skills': {
        if(name==='find'&&!arg){usage();break;}
        const matches=projects().filter(p=>name==='skills'?/skill/i.test(p.description):`${p.name} ${p.id} ${p.description} ${p.category}`.toLowerCase().includes(lower));
        finish(matches.length?matches.map(p=>`${p.name} · ${p.category}`).join('\n'):t().noMatches,projectLinks(matches));break;
      }
      case 'status':finish(`theme: ${theme}\nlanguage: ${locale}\nanimation: ${MOTION_PARTS.map(k=>`${k} ${motion(k)?'on':'off'}`).join(' · ')}\nfollow: ${fx()?.state().follow?'on':'off'}\nyuki stay: ${yuki()?.stay()?'on':'off'}\ntrail: ${fx()?.state().trail||'off'}\ncursor: ${fx()?.state().size||'m'}\nprojects: ${projects().length}\nyuki: ${yuki()?.summary()||'-'}`);break;
      case 'email':finish('niansia930202@gmail.com',[{label:t().send,url:'mailto:niansia930202@gmail.com'}]);break;
      case 'github': {
        const item=arg?projects().find(p=>p.id===lower||p.name.toLowerCase()===lower):null;
        if(arg&&!item){finish(t().noMatches);break;}
        const url=item?.url||'https://github.com/niansia';finish(url,[{label:item?.name||'Niansia · GitHub',url}]);break;
      }
      case 'date':finish(new Intl.DateTimeFormat(locale,{dateStyle:'full'}).format(new Date()));break;
      case 'time':finish(new Intl.DateTimeFormat(locale,{timeStyle:'long'}).format(new Date()));break;
      case 'theme':case 'style': {
        if(!arg)toggleTheme();else if(themes.includes(lower))pickTheme(lower);else {usage();break;}
        finish(`${name}: ${theme} · ${t().themeNames[theme]}`);break;
      }
      case 'lang': {
        const codes={en:'en','zh-tw':'zh-TW','zh-cn':'zh-CN'};
        if(!codes[lower]){usage();break;}changeLanguage(codes[lower]);setTimeout(()=>record(value,`language: ${codes[lower]}`),60);break;
      }
      case 'pet':case 'feed':case 'play':case 'sleep':case 'wake':case 'lie':case 'trick':case 'hide':petCommand(['feed','play','trick'].includes(name)&&lower?`${name}:${lower}`:name,value);break;
      case 'yuki':{
        const Y=yuki();
        if(lower==='on'||lower==='off')finish(Y?.act(lower==='on'?'show':'off')||'-');
        else if(['menu','levels','settings'].includes(lower)){Y?.openPanel(({menu:'act',levels:'lv',settings:'set'})[lower]);finish(Y?.summary()||'-');}
        else finish(Y?.report()||'-');
        break;
      }
      case 'cv':if(cvState()==='hidden'){finish(t().unknown);break;}navigate('cv');break;
      case 'log':location.href=`/log/${locale==='en'?'en':locale.toLowerCase()}/`;finish('/log/');break;
      case 'statement':location.href=`/statement/${locale==='en'?'en':locale.toLowerCase()}/`;finish('/statement/');break;
      case 'exams':finish(`/exams/${examsSeg()}/`);location.href=`/exams/${examsSeg()}/`;break;
      case 'notes':finish(`/notes/${locale==='en'?'en':locale.toLowerCase()}/`);location.href=`/notes/${locale==='en'?'en':locale.toLowerCase()}/`;break;
      case 'attack':finish('/lab/adversarial/');location.href=`/lab/adversarial/?lang=${locale}`;break;
      case 'demo':finish('/lab/lumigrid/');location.href=`/lab/lumigrid/?lang=${locale}`;break;
      case 'stay':{const Y=yuki();if(!Y){finish(t().unknown);break;}const on=arg?!/^(off|no|0|roam)$/i.test(arg):!Y.stay();finish(Y.stay(on));break;}
      case 'chat':yuki()?.openChat(arg);finish(t().chatTitle);break;
      case 'ask':if(!arg)usage();else askYuki(arg,value);break;
      case 'brain':finish(yuki()?.brainReport()||t().brainOff);break;
      case 'follow':case 'motion':case 'trail':case 'cursor': {
        if(name==='follow'){if(arg&&!['on','off'].includes(lower)){usage();break;}const on=arg?lower==='on':!fx()?.state().follow;fx()?.setFollow(on);finish(on?t().followOn:t().followOff);}
        if(name==='motion'){const [a,b]=lower.split(/\s+/),part=MOTION_PARTS.includes(a)?a:'',state=part?b:a;if((a&&!part&&!['on','off'].includes(a))||(state&&!['on','off'].includes(state))){usage();break;}
          if(part){const on=state?state==='on':!motionParts[part];setMotion(on,part);finish(`${motionCopy().parts[part][0]}: ${on?'on':'off'}`);}else{setMotion(state?state==='on':allOff());finish(allOff()?t().motionOff:t().motionOn);}}
        if(name==='trail'){const modes=['hearts','paws','stars','petals','off'],mode=!arg?(fx()?.state().trail==='off'?'hearts':'off'):lower==='on'?'hearts':lower;if(!modes.includes(mode)){usage();break;}fx()?.setTrail(mode);finish(`trail: ${t().trails[mode]}`);}
        if(name==='cursor'){const size={small:'s',medium:'m',large:'l'}[lower]||lower||'m';if(!['s','m','l'].includes(size)){usage();break;}fx()?.setSize(size);finish(`cursor: ${t().sizes[size]}`);}
        break;
      }
      case 'clear':commandEntries=[];renderJournal();message(n(t().commandHint));break;
      case 'history':finish(commandHistory.length?commandHistory.map((cmd,i)=>`${String(i+1).padStart(2,'0')}  ${cmd}`).join('\n'):t().historyEmpty);break;
      case 'echo':if(!args.length)usage();else finish(arg);break;
      case 'user': {
        if(!arg){finish(`${t().userSet}: ${username}`);break;}
        if(arg.length>24||!arg.trim()){finish(t().emptyName);break;}
        username=arg;store.set('user',username);root.querySelectorAll('.session-user').forEach(el=>el.textContent=username);finish(`${t().userSet}: ${username}`);break;
      }
      case 'neofetch':finish(`   /\\_/\\     niansia.terminal
  ( ･ω･ )    ${t().role}
  /つ  つ    ${projects().length} projects · 3 languages · ${catalogue.length} commands
             theme ${theme} · yuki ${yuki()?.summary()||''}
             ${t().interests}`);break;
      case 'shortcuts':finish(t().keys.map(([key,description])=>`${key.padEnd(14)} ${description}`).join('\n')+'\n'+t().historyHint);break;
      case 'sudo':finish(t().sudo);yuki()?.act('poke');break;
      case 'meow':{const Y=yuki();if(!Y?.meow){finish(t().unknown);break;}const to=Y.form()==='cat'?'catgirl':'cat';Y.meow();finish(`nya~ → ${to} 🐾`);break;}
      case 'dive': {
        const p=projects().find(p=>p.id===lower||p.name.toLowerCase()===lower);
        if(arg&&!p){usage();break;}
        diveMode=true;
        if(!p){projectFilter='all';projectQuery='';}
        navigate('projects',p?.id||'',{keyboard:true});
        break;
      }
      case 'season':case 'weather': {
        if(!window.NiansiaSeasons?.command(name,lower))usage();
        break;
      }
      case 'sky': {
        const parts=DAYPARTS.map(([,p])=>p),S=skyCopy();
        if(lower&&lower!=='auto'&&!parts.includes(lower)){usage();break;}
        if(lower)window.NIANSIA_APP.setSky(lower);
        finish(`sky: ${S.names[document.documentElement.dataset.daypart]} · ${skyOverride()?S.fixed:S.auto}`);break;
      }
      case 'festival': {
        const F=window.NIANSIA_FESTIVAL;if(!F){finish(t().unknown);break;}
        if(lower==='list'){finish(F.upcoming(new Date(),8).map(o=>`${o.start}${o.end!==o.start?' → '+o.end:''}  ${o.festival.id.padEnd(13)} ${o.festival.name[locale]}`).join('\n'));break;}
        if(lower){if(lower!=='auto'&&lower!=='off'&&!F.list.some(f=>f.id===lower)){finish(`${t().usage}: ${definition.usage}\n${F.list.map(f=>f.id).join(' ')}`);break;}F.force(lower);refreshFestival(true);}
        const a=F.active();finish(a?`${a.festivals.map(f=>f.name[locale]).join(' + ')}  ${a.start} → ${a.end}\n${t().festivalHelp}`:`${t().festivalNone.replace('{next}',(F.upcoming(new Date(),1)[0]||{festival:{name:{}}}).festival.name[locale]||'-')}\n${t().festivalHelp}`);break;
      }
      case 'outfit':case 'accessory': {
        const W=window.YukiWardrobe,Y=yuki();if(!W||!Y){finish(t().unknown);break;}
        const lock=id=>Y.lockLevel(id)?`  🔒 Lv ${Y.lockLevel(id)}`:'';
        if(name==='outfit'){const list=W.outfits();if(!lower||lower==='list'){finish([`${Y.outfit()==='auto'?'●':'○'} auto         ${t().accAuto}`].concat(list.map(o=>`${o.id===Y.outfit()?'●':'○'} ${o.id.padEnd(19)} ${o.name?.[locale]||''}${lock(o.id)}`)).join('\n')+(list.length<2?'\n'+t().moreOutfits:''));break;}if(lower!=='auto'&&!list.some(o=>o.id===lower)){usage();break;}if(Y.lockLevel(lower)){finish(Y.lockedLine(lower));break;}Y.setOutfit(lower);finish(`outfit: ${lower}`);break;}
        const ids=Object.keys(W.accessories);if(!lower||lower==='list'){finish(['auto','none',...ids].map(id=>`${id===Y.accessory()?'●':'○'} ${id.padEnd(12)} ${W.accessories[id]?.name[locale]||(id==='auto'?t().accAuto:t().accNone)}${lock(id)}`).join('\n'));break;}
        if(lower!=='auto'&&lower!=='none'&&!ids.includes(lower)){usage();break;}if(Y.lockLevel(lower)){finish(Y.lockedLine(lower));break;}Y.setAccessory(lower);finish(`accessory: ${lower}`);break;
      }
      default: {const target=resolveTarget(value);if(target)showTarget(target);else askYuki(value,value);}
    }
  }
  function toggleLanguages(open) {
    const pop=$('.language-options');
    if(!pop)return;
    const next=open??pop.hidden;
    if(next===!pop.hidden)return;
    pop.hidden=!next;
    $('[data-language-menu]').setAttribute('aria-expanded',String(next));
    if(next) {
      toggleStyles(false);
      toggleMotionMenu(false);
      pop.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    }
  }
  function dismissMenus(event) {
    if(!$('.language-options')?.hidden&&!event.target.closest('.language-menu'))toggleLanguages(false);
    if(!$('.style-popover')?.hidden&&!event.target.closest('.style-menu'))toggleStyles(false);
    if(!$('.motion-popover')?.hidden&&!event.target.closest('.motion-menu'))toggleMotionMenu(false);
  }
  document.addEventListener('pointerdown',dismissMenus);
  document.addEventListener('focusin',event=>{
    // WebKit can focus Quarto's tabindex="-1" wrapper between pressing
    // and releasing a button. The pointer is still inside the popover.
    if(!event.target.contains(root))dismissMenus(event);
  });
  function toggleStyles(open) {
    const pop=$('.style-popover'),btn=$('[data-action="styles"]');if(!pop)return;
    const next=open??pop.hidden;pop.hidden=!next;btn.setAttribute('aria-expanded',String(next));
    if(!next)endPreview();
    if(next) {
      const current=pop.querySelector('[data-fest-skin][aria-pressed="true"]')||pop.querySelector('[aria-pressed="true"]');
      current?.focus({preventScroll:true});
      // Open at the type settings for taps. Keep a keyboard user's focused swatch in view.
      pop.scrollTop=current?.matches(':focus-visible')?Math.max(0,current.offsetTop+current.offsetHeight-pop.clientHeight+16):0;
    }
  }
  function toggleMotionMenu(open) {
    const pop=$('.motion-popover'),btn=$('[data-action="motion"]');if(!pop)return;
    const next=open??pop.hidden;pop.hidden=!next;btn.setAttribute('aria-expanded',String(next));
    if(next){toggleStyles(false);pop.querySelector('button:not(:disabled)')?.focus({preventScroll:true});}
  }
  function windowAction(kind) {
    const win=$('.terminal-window');
    if(kind==='win-close'){win.classList.remove('is-shaking');void win.offsetWidth;win.classList.add('is-shaking');yuki()?.say(t().winClose,'poke');if(!yuki()||document.querySelector('.yuki.is-tucked'))toast(t().winClose);}
    if(kind==='win-min'){const min=!win.classList.contains('is-minimized');win.classList.toggle('is-minimized',min);if(min)toast(t().winMin);emit('layout');}
    if(kind==='win-max'){const max=document.documentElement.dataset.max!=='on';document.documentElement.dataset.max=max?'on':'off';toast(max?t().winMax:t().winRestore);setTimeout(()=>emit('layout'),320);}
  }
  root.addEventListener('change',e=>{
    if(e.target.matches('[data-project-category]'))setProjectFilter(e.target.value,false);
  });
  root.addEventListener('input',e=>{
    if(!e.target.matches('[data-project-search]'))return;
    projectQuery=e.target.value;
    setProjectFilter(projectFilter,false);
  });
  root.addEventListener('click',async event=>{
    const target=event.target.closest('button,a');
    dismissMenus(event);
    if(target?.hasAttribute('data-language-menu')){toggleLanguages();return;}
    if(target?.dataset.languageOption){changeLanguage(target.dataset.languageOption,$('[data-language-menu]'));return;}
    if(event.target.closest('.window-title')&&$('.terminal-window').classList.contains('is-minimized')){
      event.preventDefault();windowAction('win-min');return;
    }
    const menu=$('#phone-menu');
    if(event.target===menu){
      const box=menu.getBoundingClientRect();
      if(event.clientY<box.top||event.clientX<box.left||event.clientX>box.right)menu.close();
    }
    if(!target)return;
    if(target.tagName==='A'&&(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey))return;
    if(menu.open)menu.close();
    if(target.matches('.dive-idx')){
      diveMode=!diveMode;
      target.setAttribute('aria-pressed',String(diveMode));
      setProjectFilter(projectFilter,false);return;
    }
    if(target.dataset.journal){journal(target.dataset.journal);return;}
    if(target.dataset.filter){setProjectFilter(target.dataset.filter,true);return;}
    if(target.dataset.blogFilter){setBlogFilter(target.dataset.blogFilter,true);return;}
    if('blogTopic' in target.dataset){setBlogTopic(target.dataset.blogTopic);return;}
    if(target.dataset.view){event.preventDefault();const anchor=target.dataset.anchor;navigate(target.dataset.view,'',{keyboard:event.detail===0,origin:target,section:target.dataset.section});if(anchor)setTimeout(()=>root.querySelector('#'+CSS.escape(anchor))?.scrollIntoView({behavior:motion()?'smooth':'auto',block:'start'}),700);}
    if(target.dataset.project){event.preventDefault();navigate('projects',target.dataset.project,{keyboard:event.detail===0,origin:target});}
    if(target.dataset.projectStep){const i=projects().findIndex(p=>p.id===projectId),count=projects().length;navigate('projects',projects()[(i+Number(target.dataset.projectStep)+count)%count].id);}
    if(target.dataset.typeModePick){chooseType(target.dataset.typeModePick);return;}
    if(target.dataset.themePick)pickTheme(target.dataset.themePick,target);
    if(target.hasAttribute('data-fest-auto')){window.NIANSIA_FESTIVAL.force('auto');refreshFestival(true);return;}
    if(target.hasAttribute('data-fest-skin')){const f=window.NIANSIA_FESTIVAL?.active();if(f){store.set('fest-skin',festSkinOn(f)?`off:${f.key}`:'on');endPreview();transition(()=>{applyFestival();emit('festival');},target);}}
    if(target.dataset.command)runCommand(target.dataset.command);
    if(target.dataset.motionPart){setMotion(!motionParts[target.dataset.motionPart],target.dataset.motionPart);return;}
    if(target.hasAttribute('data-motion-all')){setMotion(allOff());return;}
    if(target.hasAttribute('data-fest-celebrate')){const box=target.getBoundingClientRect();for(let i=0;i<3;i++)setTimeout(()=>fx()?.burst(box.left+box.width*(.2+.3*i),box.top+box.height/2,'hearts'),i*140);fx()?.celebrate();yuki()?.act('trick');const l=yuki()?.festivalLine();if(l)yuki()?.say(l);}
    if(target.dataset.ask){yuki()?.openChat(target.dataset.ask);}
    if(target.dataset.bib){const entry=pubList().find(p=>p.id===target.dataset.bib);try{await navigator.clipboard.writeText(entry.bibtex);toast(pubCopy().copied);}catch{toast(entry.bibtex.split('\n')[0]);}}
    if(target.dataset.commandFill){const input=$('#screen-command')||$('#terminal-command');input.value=target.dataset.commandFill;input.focus();input.select();}
    switch(target.dataset.action){
      case 'more':menu.showModal();break;
      case 'seasons':window.NiansiaSeasons?.open();break;
      case 'motion-panel':toggleMotionMenu(true);break;
      case 'rail':{
        const closed=root.classList.toggle('rail-closed');
        target.setAttribute('aria-expanded',String(!closed));
        store.set('rail',closed?'closed':'open');
        moveIndicator();emit('layout');break;
      }
      case 'companion':yuki()?.act('hide');break;
      case 'reset-filters':
        projectQuery='';$('[data-project-search]').value='';
        setProjectFilter('all',false);$('[data-project-search]').focus();break;
      case 'theme':toggleTheme(target);break;
      case 'styles':toggleStyles();break;
      case 'motion':toggleMotionMenu();break;
      case 'chat':yuki()?.openChat();break;
      case 'win-close':case 'win-min':case 'win-max':windowAction(target.dataset.action);break;
      case 'bib-all':{const blob=new Blob([bibtexAll()],{type:'application/x-bibtex'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='niansia.bib';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);break;}
      case 'palette':window.NIANSIA_PALETTE?.open();break;
      case 'copy':try{await navigator.clipboard.writeText('niansia930202@gmail.com');toast(t().copied);}catch{toast(t().copyFail);}break;
      case 'share':{const url=`${location.origin}${target.dataset.share}`;try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({url});}else{await navigator.clipboard.writeText(url);toast(noteCopy().shared);}}catch(e){if(e?.name!=='AbortError')toast(url);}break;}
    }
  });
  function previewStyle(event) {
    if(event.target.closest('.type-choices')){endPreview();return;}
    const pick=event.target.closest('.style-popover .style-option');
    if(!pick || event.pointerType==='touch')return;
    if(pick.hasAttribute('data-fest-skin'))endPreview();
    else if(event.type==='pointerover' || pick.matches(':focus-visible'))previewTheme(pick.dataset.themePick);
  }
  root.addEventListener('pointerover',previewStyle);
  root.addEventListener('pointerout',event=>{const pop=event.target.closest('.style-popover');if(pop&&!pop.contains(event.relatedTarget))endPreview();});
  root.addEventListener('focusin',previewStyle);
  root.addEventListener('submit',event=>{
    event.preventDefault();
    if(event.target.matches('.command-form,.inline-command-form')){
      const input=event.target.querySelector('[data-command-input]'),value=input.value;
      input.value='';historyDraft='';runCommand(value);
      if(compact.matches)input.blur();
      else if(!document.activeElement?.closest('.yuki-chat,.palette-box'))$('#'+input.id)?.focus({preventScroll:true});
    }
  });
  document.addEventListener('keydown',event=>{
    if(event.isComposing||event.ctrlKey||event.metaKey||event.altKey||event.defaultPrevented)return;
    const target=event.target,editable=target.matches('input,textarea,select,[contenteditable="true"]');
    if(!root.contains(target)&&target!==document.body&&target!==document.documentElement)return;
    if(target.closest('dialog,select')||$('#phone-menu').open)return;
    if(target.closest('.language-menu')) {
      if(event.key==='Escape'&&!$('.language-options').hidden){
        event.preventDefault();toggleLanguages(false);$('[data-language-menu]').focus();return;
      }
      if(['ArrowUp','ArrowDown','Home','End'].includes(event.key)){
        event.preventDefault();
        toggleLanguages(true);
        const choices=[...root.querySelectorAll('[data-language-option]')];
        const i=choices.indexOf(target),n=choices.length;
        const index=event.key==='Home'?0:event.key==='End'?n-1:i<0?choices.indexOf(document.activeElement):(i+(event.key==='ArrowUp'?-1:1)+n)%n;
        choices[index]?.focus();return;
      }
      if(event.key==='ArrowRight'||event.key==='ArrowLeft')return;
    }
    if(target.closest('.insights') && ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    if(target.matches('[data-project-search]')){
      if(event.key==='Enter' || event.key==='ArrowDown'){
        event.preventDefault();
        const first=$('[data-project-index]');
        if(event.key==='Enter'&&first)first.click();
        else first?.focus();
      }
      return;
    }
    if(event.key==='Escape'){event.preventDefault();if(!$('.style-popover').hidden){toggleStyles(false);$('[data-action="styles"]').focus();return;}if(!$('.motion-popover').hidden){toggleMotionMenu(false);$('[data-action="motion"]').focus();return;}goBack();return;}
    if(editable){
      if(target.matches('[data-command-input]')) {
        if(event.key==='Tab'&&cycleTab(target,event.shiftKey))event.preventDefault();
        if(['ArrowUp','ArrowDown'].includes(event.key)){
          event.preventDefault();
          if(historyIndex===commandHistory.length)historyDraft=target.value;
          historyIndex=Math.max(0,Math.min(commandHistory.length,historyIndex+(event.key==='ArrowUp'?-1:1)));
          target.value=historyIndex===commandHistory.length?historyDraft:commandHistory[historyIndex]||'';
          target.setSelectionRange(target.value.length,target.value.length);
        }
      }
      return;
    }
    if(target.closest('.blog-filters')&&['ArrowLeft','ArrowRight'].includes(event.key)){
      event.preventDefault();const chips=[...root.querySelectorAll('.blog-filters .pf-chip:not(:disabled)')],i=chips.indexOf(target.closest('.pf-chip')),next=chips[(i+(event.key==='ArrowLeft'?-1:1)+chips.length)%chips.length];setBlogFilter(next.dataset.blogFilter,true);return;
    }
    if(target.closest('.project-filters')&&['ArrowLeft','ArrowRight'].includes(event.key)){
      event.preventDefault();const chips=[...root.querySelectorAll('.pf-chip')],i=chips.indexOf(target.closest('.pf-chip')),next=chips[(i+(event.key==='ArrowLeft'?-1:1)+chips.length)%chips.length];setProjectFilter(next.dataset.filter,true);return;
    }
    if(target.closest('.motion-popover')&&['ArrowUp','ArrowDown'].includes(event.key)){
      event.preventDefault();const rows=[...root.querySelectorAll('.motion-popover button:not(:disabled)')],i=rows.indexOf(target.closest('button'));
      rows[(i+(event.key==='ArrowUp'?-1:1)+rows.length)%rows.length]?.focus();return;
    }
    if(target.closest('.type-choices')&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)){
      event.preventDefault();
      if(event.key==='ArrowDown')$('.style-option').focus();
      else if(event.key==='ArrowUp')$('[data-action="styles"]').focus();
      else root.querySelector('[data-type-mode-pick]:not(:focus)')?.focus();
      return;
    }
    if(target.closest('.style-popover')&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)){
      event.preventDefault();const options=[...root.querySelectorAll('.style-option:not([hidden])')],i=options.indexOf(target.closest('.style-option'));
      options[(i+(['ArrowUp','ArrowLeft'].includes(event.key)?-1:1)+options.length)%options.length].focus();return;
    }
    if(event.key==='/'){
      event.preventDefault();
      const top=$('#screen-command');
      (top&&$('.terminal-output').scrollTop<40?top:$('#terminal-command')).focus();
      return;
    }
    if(compact.matches && (view!=='projects'||projectId))return;
    if(event.key==='ArrowLeft'){event.preventDefault();goBack();return;}
    if(['ArrowUp','ArrowDown','Home','End'].includes(event.key)&&!projectId){event.preventDefault();moveSelection(event.key);return;}
    if(event.key==='ArrowRight'||(event.key==='Enter'&&!target.closest('button,a,summary'))){event.preventDefault();if(view==='projects'&&!projectId){if(visibleProjects().length)navigate('projects',projects()[selectedProject].id,{keyboard:true});}else if(!projectId)navigate(paths[selectedNav],'',{keyboard:true});}
  });
  reduced.addEventListener('change',applyMotion);
  window.addEventListener('pageswap',event=>{ if(!motion('pages')) event.viewTransition?.skipTransition(); });
  window.addEventListener('resize',moveIndicator);
  compact.addEventListener('change',()=>$('#phone-menu')?.close());
  window.addEventListener('popstate',event=>{
    toggleLanguages(false);toggleStyles(false);toggleMotionMenu(false);
    const before=locale, state=event.state;
    readLocation();
    if(state){
      projectQuery=state.projectQuery||'';
      if(PROJECT_FILTERS.some(([k])=>k===state.projectFilter))projectFilter=state.projectFilter;
      if(BLOG_KINDS.includes(state.blogFilter)){blogFilter=state.blogFilter;blogTopic='';}
    }
    if(before!==locale){shell();emit('locale',{locale});}else screen(false);
    $('.terminal-output').scrollTop=state?.top||0;
  });
  document.fonts?.addEventListener('loadingdone',moveIndicator);
  setInterval(tickClock, 15000);
  window.NIANSIA_APP = {
    locale:()=>locale, t, projects, view:()=>({view,projectId}), store, esc, icon,
    navigate, setTheme:pickTheme, theme:()=>theme, themes, themeGroups, darkThemes, setLanguage:changeLanguage, setMotion, motion, toast, message, record,
    previewTheme, endPreview, pickTheme, runCommand, paths:()=>paths, files:()=>files, navLabel, pubList, pubText, pubHidden, pubCopy, briefCopy, pubSeg, bibtexAll, modKey,
    skyCopy, skyOverride, setSky(part){
      if(part!=='auto'&&!Object.hasOwn(SKY_ICON,part))return;
      try{if(part==='auto')sessionStorage.removeItem('niansia-sky');else sessionStorage.setItem('niansia-sky',part);}catch{}
      tickClock();
    },
    toggleStyles, openStyles:()=>toggleStyles(true), motionParts:()=>({...motionParts}), allMotionOff:allOff, openMotion:()=>toggleMotionMenu(true)
  };
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[theme]);
  root.classList.toggle('rail-closed',store.get('rail','open')==='closed');
  readLocation();shell();
  if (window.NIANSIA_FESTIVAL) {
    festivalDate=window.NIANSIA_FESTIVAL.keyOf();
    refreshFestival();
    window.addEventListener('pageshow',()=>refreshFestival());
    document.addEventListener('visibilitychange',()=>{
      if (!document.hidden) refreshFestival();
      else clearTimeout(countdownTimer);
    });
  }
})();
