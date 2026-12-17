/* Hidden, local-only exercises. All command matches are exact strings. */
(() => {
  'use strict';
  const app=window.NIANSIA_APP;
  if(!app || !window.HTMLDialogElement) return;
  const tr=(en,tw,cn=tw)=>({'zh-TW':tw,'zh-CN':cn}[app.locale()]||en);
  const commands=['eggs','git blame','sudo make me a sandwich','42'];
  const triggers=new Map(commands.map((c,i)=>[c,i]));
  triggers.set('彩蛋',0);
  triggers.set('↑↑↓↓←→←→ba',0);
  const title=id=>[
    tr("Yuki’s secret menu",'Yuki 的秘密選單','Yuki 的秘密菜单'),
    tr('A 0.3-second nap','只睡了 0.3 秒','只睡了 0.3 秒'),
    tr('The sandwich stack','三明治堆疊','三明治栈'),
    tr('The answer is 42','宇宙的答案是 42')
  ][id];
  const key='eggs-v1';
  let solved=Number(app.store.get(key,'0'))&7;
  const done=id=>Boolean(solved & (1<<(id-1)));
  const total=()=>[1,2,3].filter(done).length;
  const layersIcon='<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 7 10-5 10 5-10 5Zm0 5 10 5 10-5m-20 5 10 5 10-5"/></svg>';

  // Hand-drawn pixel kitten. A star appears on the final stamp.
  const cat=()=>`<svg class="egg-cat" viewBox="0 0 40 32" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M5 22V3h4v2h4v3h12V5h4V3h4v19h-3v3H8v-3Z"/>
    <path fill="var(--wash)" d="M8 20V8h2v2h4v2h10v-2h4V8h2v12h-3v2H11v-2Z"/>
    <path fill="var(--ink)" d="M12 14h3v4h-3zm11 0h3v4h-3zm-6 3h4v2h-4z"/>
    <path d="M9 18h3v2H9zm17 0h3v2h-3zM2 24h8v3h18v-3h8v5H2z"/>
    ${solved===7?'<path fill="var(--green)" d="M35 0h2v3h3v2h-3v3h-2V5h-3V3h3Z"/>':''}
    </svg>`;
  const dialog=document.createElement('dialog');
  dialog.className='ns-eggs';
  dialog.setAttribute('aria-labelledby','egg-title');
  const find=selector=>dialog.querySelector(selector);
  let id=0, number, stack, timer, flips;

  function menu() {
    const hint=solved===7
      ?tr('All tests passed. Yuki left a paw print on your code review.','測試全過。Yuki 在你的程式碼審查單上蓋了個肉球章。','测试全过。Yuki 在你的代码审查单上盖了个肉球章。')
      :tr('I hid three commands in the terminal. Try one here.','我在終端機裡藏了三條指令，點一條試試看。','我在终端里藏了三条命令，点一条试试看。');
    return `<p>${hint}</p><div class="egg-list">${[1,2,3].map(i=>`
      <button data-egg-open="${i}"><span class="egg-symbol">${i===2?layersIcon:app.icon(i===1?'clock':'spark')}</span>
        <span><b>${title(i)}</b><code translate="no">${commands[i]}</code></span>
        ${done(i)?`<span class="egg-stamp" aria-label="${tr('Solved','已完成')}">${app.icon('paw')}</span>`:app.icon('arrow')}</button>`).join('')}</div>`;
  }
  function nap() {
    return `<p>${tr('Yuki asked for five more minutes. Her alarm rang before she could close her eyes. Fix the multiplier in nap.js.','Yuki 想再睡五分鐘，眼睛還沒閉上，鬧鐘就響了。幫她把 nap.js 的乘數改對吧。','Yuki 想再睡五分钟，眼睛还没闭上，闹钟就响了。帮她把 nap.js 的乘数改对吧。')}</p>
      <div class="egg-screen egg-timer" translate="no"><small>Yuki · nap.js · 03:14</small>
      <code>const minutes = 5<br>const ms = minutes * <b>60</b><br>setTimeout(wakeYuki, ms)</code></div>
      <div class="egg-controls">${[60,1000,60000].map(n=>`<button data-factor="${n}" aria-pressed="${n===60}">× ${n}</button>`).join('')}</div>`;
  }
  const foods=()=>[tr('Toast','吐司','吐司'),tr('Salmon','鮭魚','三文鱼'),tr('Cheese','起司','芝士')];
  function lunch() {
    return `<p>${tr('Yuki put the top slice on too early. Use pop() to lift it off, then push the missing layer and the lid.','Yuki 太早蓋上吐司了。用 pop() 拿掉最上層，補上少放的餡料，再把吐司蓋回去。','Yuki 太早盖上吐司了。用 pop() 拿掉最上层，补上少放的馅料，再把吐司盖回去。')}</p>
      <div class="egg-screen egg-lunch"><div class="egg-stack" aria-hidden="true"></div>
        <div><small>${tr('Order · bottom to top','點餐單 · 由下往上','点餐单 · 从下往上')}</small>
        <b>${[...foods(),foods()[0]].join(' → ')}</b></div></div>
      <div class="egg-controls">${foods().map((f,i)=>`<button data-food="${i}">+ ${f}</button>`).join('')}
        <button data-food="pop" translate="no">pop()</button></div>`;
  }
  function bits() {
    return `<p>${tr('Eight switches, one byte. Turn on the switches whose numbers add up to 42.','八個開關剛好湊成一個位元組。試著讓亮起的數字加起來等於 42。','八个开关刚好凑成一个字节。试着让亮起的数字加起来等于 42。')}</p>
      <div class="egg-screen egg-byte" translate="no"><b>0</b><code>0x00</code></div>
      <div class="egg-bits">${[128,64,32,16,8,4,2,1].map(n=>`<button data-bit="${n}" aria-pressed="false"><small>${n}</small><b aria-hidden="true">0</b></button>`).join('')}</div>`;
  }

  function show(next) {
    id=next;
    number=0; flips=0; timer=60; stack=[0,1,0];
    dialog.innerHTML=`<div class="egg-inner"><header>${cat()}<code translate="no">~/.yuki/${id?['','nap.js','lunch','bits'][id]:'secrets'}</code>
      <button data-egg-close aria-label="${tr('Close','關閉','关闭')}">${app.icon('close')}</button></header>
      <section><h2 id="egg-title" tabindex="-1" autofocus>${title(id)}</h2>
      ${[menu,nap,lunch,bits][id]()}
      ${id?'<p class="egg-report" role="status"></p>':''}</section>
      <footer><span class="egg-score"></span>
        ${id?`<button data-egg-open="0">${tr('Secret menu','秘密選單','秘密菜单')} ${app.icon('arrow')}</button>`:'<code translate="no">$ eggs</code>'}
      </footer></div>`;
    update();
    if(!dialog.open) {
      document.body.append(dialog);
      dialog.showModal();
    }
    dialog.scrollTop=0;
    find('h2').focus({preventScroll:true});
  }

  function update() {
    let win=false, msg='';
    if(id===1) {
      find('.egg-timer b').textContent=timer;
      win=timer===60000;
      const secs=5*timer/1000;
      msg=win?tr('300 seconds. Finally, five quiet minutes.','300 秒，這下終於能睡滿五分鐘了。','300 秒，这下终于能睡满五分钟了。')
        :tr(`${secs} s. The timer expects milliseconds.`,`${secs} 秒。鬧鐘吃的是毫秒喔。`,`${secs} 秒。闹钟用的是毫秒哦。`);
    } else if(id===2) {
      const layers=stack.map(i=>foods()[i]);
      find('.egg-stack').innerHTML=stack.map(i=>`<i class="egg-layer-${i}"></i>`).join('');
      win=stack.join('')==='0120';
      msg=win?tr('Order served. Root access expires at lunch.','三明治上桌，午休結束就收回 root 權限。','三明治上桌，午休结束就收回 root 权限。')
        :layers.length?layers.join(' → ')+(layers.length===4?tr(' · Full. Try pop().',' · 滿了，試試 pop()。',' · 满了，试试 pop()。'):''):tr('Empty stack. Start with toast.','空盤子，先放吐司吧。','空盘子，先放吐司吧。');
    } else if(id===3) {
      find('.egg-byte b').textContent=number;
      find('.egg-byte code').textContent='0x'+number.toString(16).padStart(2,'0').toUpperCase();
      win=number===42;
      msg=win?tr('42 is * in ASCII. You found a star.','42 在 ASCII 裡是 *，送你一顆星。','42 在 ASCII 里是 *，送你一颗星。')
        :flips>=6?tr('Hint · Start at 32 and split the remaining ten.','提示 · 從 32 開始，再湊出 10。','提示 · 从 32 开始，再凑出 10。')
        :tr('Flip a bit to change its value.','點一下就能切換 0 和 1。','点一下就能切换 0 和 1。');
    }
    if(id) {
      if(win && !done(id)) {
        solved|=1<<(id-1);
        app.store.set(key,String(solved));
        find('.egg-cat').outerHTML=cat();
      }
      find('.egg-report').textContent=(win?'✓ ':'')+msg;
      find('.egg-report').classList.toggle('is-solved',win);
    }
    find('.egg-score').textContent=`${total()} / 3 · ${tr('Paw stamps','肉球印章','肉球印章')}`;
  }
  dialog.addEventListener('click',e=>{
    if(e.target===dialog) { dialog.close(); return; }
    const btn=e.target.closest('button');
    if(!btn) return;
    const {eggOpen,eggClose,factor,bit,food}=btn.dataset;
    if(eggClose!=null) dialog.close();
    else if(eggOpen!=null) show(Number(eggOpen));
    else {
      if(factor) {
        timer=Number(factor);
        dialog.querySelectorAll('[data-factor]').forEach(el=>el.setAttribute('aria-pressed',el===btn));
      }
      if(bit) {
        number^=Number(bit); flips++;
        const on=Boolean(number&Number(bit));
        btn.setAttribute('aria-pressed',on);
        btn.querySelector('b').textContent=on?'1':'0';
      }
      if(food==='pop') stack.pop();
      else if(food!=null && stack.length<4) stack.push(Number(food));
      update();
    }
  });
  dialog.addEventListener('close',()=>{ if(!dialog.open) dialog.remove(); });
  // Yield to the site's own command-palette shortcut and back button.
  window.addEventListener('keydown',e=>{
    if(dialog.open && (e.ctrlKey||e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase()==='k') dialog.close();
  },true);
  window.addEventListener('popstate',()=>{ if(dialog.open) dialog.close(); });

  // Keep the normal trip home and scroll-to-top. At the very top a redundant
  // home transition could eat the second tap and add duplicate history entries.
  let taps=0, last=0;
  document.addEventListener('click',e=>{
    const brand=e.target.closest?.('.window-bar .brand[data-view="home"]');
    if(!brand || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey ||
      brand.closest('.is-minimized') || app.view().view!=='home') { taps=0; return; }
    const now=performance.now();
    taps=now-last<1000?taps+1:1; last=now;
    if(taps===1 && (document.querySelector('.terminal-output')?.scrollTop ||
      document.querySelector('.style-popover:not([hidden]),.motion-popover:not([hidden])'))) return;
    e.preventDefault(); e.stopPropagation();
    if(taps===3) { taps=0; show(0); }
  },true);
  window.NiansiaEggs={run(input) {
    const target=triggers.get(input.trim().toLowerCase().replace(/\s+/g,' '));
    if(target==null) return false;
    show(target);
    return true;
  }};
})();
