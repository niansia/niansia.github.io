/* The sky and the cloud are two projections of the same published index.
   Each work has one home constellation and can connect several keywords. */
(() => {
  'use strict';
  const language = locale => (en,tw,cn=tw) => locale==='en' ? en : locale==='zh-TW' ? tw : cn;
  const hues=['#fac6e9','#a2defd','#b9f2da','#ffdb9c','#d2bbff','#ffb6ac'];
  const centers=[[50,14],[80,31],[80,65],[50,80],[20,65],[20,31]];
  // Coordinates are local to each miniature constellation.
  const stars=[
    [[8,25],[34,33],[57,9],[92,21],[78,37],[27,12],[60,27]],
    [[8,32],[23,13],[39,29],[62,22],[78,35],[91,8],[58,5]],
    [[6,21],[29,10],[50,22],[70,8],[93,28],[64,36],[45,31]],
    [[6,34],[35,10],[63,26],[94,7],[81,35],[50,8],[30,31]],
    [[9,15],[32,8],[48,28],[73,20],[92,34],[85,6],[52,7]],
    [[8,24],[29,7],[53,23],[89,14],[73,34],[42,36],[75,5]]
  ];
  function constellation(i,count) {
    const pts=stars[i].slice(0,count);
    if (count===1) pts[0]=[50,22];
    // Keep the original constellation and fill its gaps as the library grows.
    // Two irrational steps distribute the extra lights across the same bounds.
    const r=Math.min(2.4,12/Math.sqrt(count||1));
    for(let n=1;pts.length<count;n++) {
      const x=5+90*(n*.754877666%1), y=4+36*(n*.569840291%1);
      if(stars[i].some(([u,v])=>(x-u)**2+(y-v)**2<64)) continue;
      pts.push([+x.toFixed(2),+y.toFixed(2)]);
    }
    return `<svg viewBox="0 0 100 44" aria-hidden="true">
      <polyline points="${pts.slice(0,7).map(p=>p.join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="1.25" opacity=".78"/>
      ${pts.map(([x,y],j)=>`<g transform="translate(${x} ${y})">
        <circle r="${j===1?7:r*2}" fill="currentColor" opacity=".22"/>
        ${j===1?'<path fill="currentColor" d="M0 -10Q1 -1 9 0Q1 1 0 10Q-1 1 -9 0Q-1 -1 0 -10Z"/>':''}
        <circle r="${r}" fill="white"/></g>`).join('')}</svg>`;
  }

  // Deterministic sky. Its decorative stars are muted; colored stars encode works.
  function sky() {
    let n=731;
    const rand=()=> (n=n*16807%2147483647)/2147483647;
    return `<svg class="sky-art" aria-hidden="true" viewBox="0 0 600 440" preserveAspectRatio="none">
      ${Array.from({length:145},()=>`<circle cx="${Math.floor(rand()*600)}" cy="${Math.floor(rand()*420)}" r="${rand()>.87?1.35:.75}" fill="white" opacity="${(.16+rand()*.5).toFixed(2)}"/>`).join('')}
      <g fill="none" stroke="#d2c5fc" stroke-width=".8" opacity=".36">
        <path d="M42 83l69-34m388 299 41-19M488 47l42-21" stroke-linecap="round"/>
        <path d="M11 248Q178 76 424 94T580 278" opacity=".35"/>
      </g>
      <path fill="#584876" d="M0 393l50-9 39 13 20-3 38 12 30-4 59 13 119-3 37-11 17 4 93-18 28 5 70-25V440H0Z"/>
      <path fill="#2e2b58" d="M0 399l62 6 43 8 49-2 54 12 131-1 106-11 55-9 34 2 66-19V440H0Z"/>
      <path fill="#191a37" d="M0 383l26 10v17l6 1v-10l14 2v12l32 3v-7l18 1v9l72 10 197 3 88-9 21-7 32 1v-18h7a17 17 0 0 1 34 0h6v10l21-7 26-4v40H0Z"/>
      <path stroke="#191a37" stroke-width="6" d="M524 392l-13-18"/>
      <path stroke="#ffd5a6" stroke-width="3" d="M7 406h4m5 1h4m17 3h3m45 8h3m425-9h4m5 0h4m5 0h4m6 0h4m29 4h4"/>
    </svg>`;
  }
  function home(locale,route) {
    if(!window.NiansiaAtlasData) return '';
    const t=language(locale), {works,domains}=window.NiansiaAtlasData.build(locale);
    const {icon,navLabel}=window.NIANSIA_APP;
    return `<div class="insight-launch">
      <a href="${route('atlas')}" data-view="atlas"><span class="sky-stamp">${constellation(2,7)}</span>
        <span><strong>${navLabel('atlas')}</strong><small>${t(`${domains.length} fields · ${works.length} works`,`${domains.length} 個領域 · ${works.length} 項內容`,`${domains.length} 个领域 · ${works.length} 项内容`)}</small></span>${icon('arrow')}</a>
      <a href="${route('activity')}" data-view="activity"><span class="dev-stamp">${icon('activity')}</span>
        <span><strong>${navLabel('activity')}</strong><small data-activity-preview>${t('Public GitHub activity','GitHub 公開紀錄','GitHub 公开记录')}</small></span>${icon('arrow')}</a>
    </div>`;
  }

  function countTags(works) {
    const counts=new Map();
    for(const work of works) for(const tag of work.tags) counts.set(tag,(counts.get(tag)||0)+1);
    return [...counts].sort((a,b)=>b[1]-a[1]);
  }
  // Fit real, focusable text into a spiral. Reserve the measured hit boxes,
  // reposition on font/size changes and offer every term in a native selector.
  function pack(cloud) {
    if(!cloud?.isConnected || !cloud.clientWidth) return;
    const width=cloud.clientWidth, height=cloud.clientHeight, taken=[];
    const nodes=[...cloud.children];
    const max=Number(nodes[0]?.dataset.weight)||1;
    for (const el of nodes) {
      const k=(Number(el.dataset.weight)-1)/Math.max(1,max-1);
      el.style.fontSize= Math.min(13+k*Math.min(width*.05,27),width*.1)+'px';
      el.hidden=false;
    }
    const sizes=nodes.map(el=>[el.offsetWidth+6,el.offsetHeight+3]);
    for(const [i,el] of nodes.entries()) {
      const [w,h]=sizes[i];
      let placed=false;
      for(let step=0;step<700;step++){
        const a=step*2.4, r=Math.sqrt(step/680)*.64;
        const x=(.5+Math.cos(a)*r)*width-w/2, y=(.5+Math.sin(a)*r)*height-h/2;
        if(x<0 || y<0 || x+w>width || y+h>height) continue;
        if(taken.some(b=>x<b.x+b.w && x+w>b.x && y<b.y+b.h && y+h>b.y)) continue;
        taken.push({x,y,w,h});
        el.style.left=Math.round(x+3)+'px'; el.style.top=Math.round(y+1)+'px';
        placed=true; break;
      }
      el.hidden=!placed;
    }
  }
  function mount(root,locale,route) {
    const {icon,esc,navLabel}=window.NIANSIA_APP, t=language(locale);
    const {domains,works}=window.NiansiaAtlasData.build(locale);
    const types={all:t('All','全部'),project:t('Projects','作品'),...(works.some(w=>w.kind==='publication')?{publication:t('Publications','個人論文','个人论文')}:{}),reading:t('Paper readings','論文導讀','论文导读'),note:t('Notes','筆記','笔记'),post:t('Posts','文章')};
    const mapName=t('Constellations','星圖','星图'), cloudName=t('Word cloud','文字雲','词云');
    const reset=t('Clear selection','清除選取','清除选择'), empty=t('No matching entries','沒有符合的內容','没有匹配的内容');
    const saved=history.state?.atlas || {};
    let kind=Object.hasOwn(types,saved.kind)?saved.kind:'all';
    let mode=saved.mode==='cloud'?'cloud':'map', field=saved.field||'', word=saved.word||'';
    let observer, available=new Set();
    root.innerHTML=`<header class="ins-heading"><h1>${t('Knowledge map','知識星圖','知识星图')}</h1>
      <a href="${route('activity')}" data-view="activity">${icon('activity')}${navLabel('activity')}${icon('arrow')}</a></header>
      <p class="ins-intro">${t('Each star represents a project, publication, paper reading, note or post. Select a topic to see its sources.',
        '每顆星代表一項作品、論文、導讀、筆記或文章。點選星座，查看這個領域的內容。','每颗星代表一项作品、论文、导读、笔记或文章。点选星座，查看这个领域的内容。')}</p>
      <div class="ins-tools"><div class="ins-switch" role="group" aria-label="${t('View','檢視方式','显示方式')}">
        <button data-mode="map">${icon('atlas')}${mapName}</button>
        <button data-mode="cloud"><b aria-hidden="true">Aa</b>${cloudName}</button></div>
        <select data-kind aria-label="${t('Content type','內容類別','内容类别')}">${Object.entries(types).map(([key,label])=>`<option value="${key}">${label} · ${key==='all'?works.length:works.filter(w=>w.kind===key).length}</option>`).join('')}</select>
      </div>
      <div class="atlas-main"><div class="atlas-stage"><div class="night-sky">${sky()}<div class="sky-plot"></div></div>
        <div class="atlas-jump"></div></div>
        <section class="atlas-scale"></section></div>
      <div class="atlas-results"></div>`;
    const find=s=>root.querySelector(s);
    const select=find('[data-kind]'), plot=find('.sky-plot'), scale=find('.atlas-scale'), results=find('.atlas-results');
    const intro=find('.ins-intro'), mapIntro=intro.textContent;
    select.value=kind;
    const proportion=(n,total)=> (100*n/(total||1)).toLocaleString(locale,{maximumFractionDigits:1})+'%';
    function render() {
      observer?.disconnect();
      const subset=works.filter(w=>kind==='all'||kind===w.kind);
      const data=domains.map((d,i)=>{
        const list=subset.filter(w=>w.domain===d.id);
        return {...d,i,list,tags:new Set(list.flatMap(w=>w.tags))};
      });
      const keywords=countTags(subset), isMap=mode==='map';
      if(!data.some(d=>d.id===field&&d.list.length)) field='';
      if(!keywords.some(([k])=>k===word)) word='';
      const chosen=data.find(d=>d.id===field);
      intro.textContent=isMap?mapIntro:t('Select a keyword to see how often it appears and open the related work.',
        '點選關鍵字，查看出現比例與相關作品。字越大，涵蓋的內容越多。','点选关键词，查看出现比例与相关作品。字越大，涵盖的内容越多。');
      const list=isMap ? (chosen?.list || subset) : subset.filter(w=>!word||w.tags.includes(word));
      const focus=root.contains(document.activeElement)?document.activeElement?.dataset.keep:null;
      history.replaceState({...history.state,atlas:{mode,kind,word,field}},'');
      root.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
      if(isMap) {
        // Only join fields that actually share a keyword in this selection.
        const links=data.flatMap((a,i)=>data.slice(i+1).map(b=>{
          const shared=[...a.tags].filter(k=>b.tags.has(k));
          if(!shared.length) return '';
          const [x,y]=centers[i], [u,v]=centers[b.i];
          const lit=chosen && (a===chosen||b===chosen);
          const weight=Math.min(shared.length-1,4)*.2;
          return `<path data-from="${a.id}" data-to="${b.id}" data-count="${shared.length}" d="M${x} ${y-5}Q${(x+u)/2+(v-y)*.13} ${(y+v)/2-5+(x-u)*.13} ${u} ${v-5}"
            opacity="${lit ? .85 : chosen ? .09 : .36}" stroke-width="${(lit?1.6:1)+weight}" vector-effect="non-scaling-stroke"/>`;
        })).join('');
        plot.innerHTML=`<svg class="atlas-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><mask id="sky-gaps" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100" stroke="none">
            <rect width="100" height="100" fill="white"/>
            ${centers.map(([x,y])=>`<rect x="${x-14}" y="${y-.6}" width="28" height="12" rx="2" fill="black"/>`).join('')}
          </mask></defs>
          <g mask="url(#sky-gaps)"><ellipse cx="50" cy="48" rx="39" ry="39" stroke-dasharray="1 2" opacity=".22" vector-effect="non-scaling-stroke"/>${links}</g></svg>
          <button class="sky-core" data-reset aria-label="${reset}"><strong>${list.length}</strong>${t('items','項內容','项内容')}</button>
          ${data.map(d=>`<button class="sky-node" style="left:${centers[d.i][0]}%;top:${centers[d.i][1]}%;--glint:${hues[d.i]}"
            aria-pressed="${field===d.id}" data-keep="n${d.i}" data-domain="${d.id}" ${d.list.length?'':'disabled'}
            aria-label="${esc(d.label)} · ${d.list.length} · ${proportion(d.list.length,subset.length)}">
            ${constellation(d.i,d.list.length)}<span>${esc(d.short)}</span><em>${proportion(d.list.length,subset.length)}</em></button>`).join('')}`;
      } else {
        plot.innerHTML=`<div class="word-sky">${keywords.slice(0,100).map(([k,n],i)=>`<button data-tag="${esc(k)}" data-keep="k${i}"
          data-weight="${n}" aria-label="${esc(k)} · ${n} / ${subset.length}" title="${esc(k)} · ${n} / ${subset.length}"
          style="--glint:${hues[i%hues.length]}" aria-pressed="${word===k}">${esc(k)}</button>`).join('')}</div>`;
        const cloud=plot.firstElementChild;
        pack(cloud);
        document.fonts.ready.then(()=>pack(cloud));
        observer=new ResizeObserver(()=>pack(cloud)); observer.observe(cloud);
      }
      const rows=isMap ? data.map(d=>[d.label,d.list.length,d.id,d.i]).sort((a,b)=>b[1]-a[1])
        : keywords.slice(0,6).map(([k,n],i)=>[k,n,k,i]);
      scale.innerHTML=`<div class="ins-line"><h2>${isMap?t('Topic share','主題占比','主题占比'):t('Top keywords','熱門關鍵字','热门关键词')}</h2>
        <small>${subset.length} ${t('items','項','项')}</small></div>
        <div class="atlas-bars">${rows.map(([label,n,key,i])=>`<button data-${isMap?'domain':'tag'}="${esc(key)}" data-keep="b${i}"
          aria-pressed="${key===(isMap?field:word)}" ${n?'':'disabled'}><span>${esc(label)}</span><small>${n}</small>
          <strong>${proportion(n,subset.length)}</strong><i style="--share:${100*n/(subset.length||1)}%"></i></button>`).join('')}</div>
        ${isMap?'':`<select data-pick aria-label="${cloudName}"><option value="">${t('All keywords','全部關鍵字','全部关键词')} · ${keywords.length}</option>
          ${keywords.map(([k,n])=>`<option value="${esc(k)}" ${word===k?'selected':''}>${esc(k)} · ${n}</option>`).join('')}</select>`}
        <small class="ins-note">${isMap?t('One primary topic per item. Lines connect fields with shared keywords.',
        '每項只計入一個主要領域。連線表示兩個領域有共同關鍵字。','每项只计入一个主要领域。连线表示两个领域有共同关键词。')
        :t('A single item may have several keywords. The menu includes every term.',
          '同一項內容可有多個標籤，選單可查所有關鍵字。','同一项内容可有多个标签，菜单可查所有关键词。')}</small>`;
      const label=isMap?chosen?.label:word;
      find('.atlas-jump').innerHTML=label?`<button data-jump><span>${esc(label)} · ${list.length} / ${subset.length} · ${proportion(list.length,subset.length)}</span>
        <strong>${t('View items','看內容','看内容')} ${icon('chevDown')}</strong></button>`:'';
      const related=chosen&&isMap?countTags(list).filter(([k])=>data.some(d=>d!==chosen&&d.tags.has(k))):[];
      results.innerHTML=`<div class="ins-line"><h2 aria-live="polite">${esc(label||t('Explore the index','內容索引','内容索引'))}
          <small>${list.length} / ${subset.length}${label?' · '+proportion(list.length,subset.length):''}</small></h2>
          ${label?`<button data-reset>${reset}${icon('close')}</button>`:''}</div>
        ${related.length?`<div class="atlas-shared">${t('Shared keywords','跨領域關鍵字','跨领域关键词')}
          ${related.map(([k])=>`<button data-tag="${esc(k)}">${esc(k)}</button>`).join('')}</div>`:''}
        <ul class="atlas-list">${list.map(w=>`<li>
          <div><small>${types[w.kind]} · ${esc(data.find(d=>d.id===w.domain).label)}</small>
            <a href="${esc(w.href)}">${esc(w.title)} ${icon('upRight')}</a></div>
          <div class="atlas-tags">${w.tags.map(k=>`<button data-tag="${esc(k)}" aria-pressed="${k===word}">${esc(k)}</button>`).join('')}</div>
          ${available.has(w.repo?.toLowerCase())?`<a class="atlas-repo" href="${route('activity')}/${encodeURIComponent(w.repo)}" data-view="activity" data-section="${esc(w.repo)}"
            aria-label="${esc(w.repo+' · '+navLabel('activity'))}" title="${esc(w.repo+' · '+navLabel('activity'))}">${icon('activity')}</a>`:''}
        </li>`).join('')||`<li>${empty}</li>`}</ul>`;
      if(focus) find(`[data-keep="${focus}"]`)?.focus({preventScroll:true});
    }
    root.addEventListener('change',e=>{
      if(e.target===select) {kind=select.value; field=word='';render();}
      if(e.target.matches('[data-pick]')) {word=e.target.value;render();find('[data-pick]').focus({preventScroll:true});}
    });
    root.addEventListener('click',e=>{
      const button=e.target.closest('button');
      if(!button) return;
      const {mode:next,domain,tag,reset:clear}=button.dataset;
      if(button.hasAttribute('data-jump')){
        const heading=results.querySelector('h2');
        heading.tabIndex=-1;heading.focus({preventScroll:true});
        results.scrollIntoView({block:'start',behavior:window.NIANSIA_APP.motion()?'smooth':'instant'});
        return;
      }
      if(next) {mode=next;field=word='';}
      else if(domain) {field=field===domain?'':domain;word='';}
      else if(tag) {word=word===tag?'':tag;field='';mode='cloud';}
      else if(clear!=null) {field=word='';}
      else return;
      const fromResults=results.contains(button);
      render();
      if(fromResults || clear!=null) {
        find('[data-mode][aria-pressed=true]').focus({preventScroll:true});
        root.scrollIntoView({block:'start'});
      }
    });
    render();
    window.NiansiaDeveloper?.load().then(d=>{
      if(!root.isConnected) return;
      available=new Set(d.repos.map(r=>r.name.toLowerCase()));
      render();
    }).catch(()=>{});
    // Reflow the keyword map when the user changes type without resizing.
    const reflow=()=>pack(root.querySelector('.word-sky'));
    window.addEventListener('niansia:typography',reflow);
    document.fonts?.addEventListener('loadingdone',reflow);
    return ()=>{
      observer?.disconnect();
      window.removeEventListener('niansia:typography',reflow);
      document.fonts?.removeEventListener('loadingdone',reflow);
    };
  }
  window.NiansiaAtlas={mount,home};
})();
