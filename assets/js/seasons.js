/* The study window and the larger landscape use one world and one clock.
   All velocities are in illustration units per second, independent of DPR. */
(() => {
  'use strict';
  const seasons=['spring','summer','autumn','winter'];
  const weather=['auto','breeze','clear','rain','snow','off'];
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const TAU=Math.PI*2, W=720, H=300, ground=279;
  function forecast(date,part,festival,opt) {
    const month=date.getMonth(), night=['evening','night'].includes(part);
    const season=seasons.includes(opt.season) ? opt.season : seasons[Math.floor((month+10)%12/3)];
    const slot=Math.floor(date.getHours()/3);
    // Local, deterministic illustration. Never asks for location or weather data.
    const sample=((date.getFullYear()*13+month*19+date.getDate()*17+slot*7)%31)/31;
    let sky=weather.includes(opt.weather)?opt.weather:'auto';
    if(sky==='snow'&&season!=='winter') sky='auto';
    if(sky==='auto'){
      if(festival==='christmas' && season==='winter') sky='snow';
      else if(['qixi','nye','midautumn','national','lantern'].includes(festival)) sky='clear';
      else if(season==='winter') sky=sample<.2?'clear':sample<.38?'rain':'snow';
      else if(season==='summer') sky=night?'breeze':part==='afternoon'||sample<.31?'rain':'breeze';
      else sky=sample<.17?'rain':'breeze';
    }
    const kind=sky==='breeze' ? ({spring:'petal',summer:night?'firefly':'green',autumn:'leaf',winter:'twig'})[season] : sky;
    return {season,sky,kind,night,part};
  }

  const drop=(kind)=>kind==='rain'||kind==='snow';
  const specs={ // population, terminal speed, horizontal response time
    petal:[46,36,.39],leaf:[31,52,.50],green:[18,47,.44],twig:[14,62,.48],
    firefly:[24,0,.34],snow:[139,29,.48],rain:[112,490,.22]
  };
  function spawn(kind,initial,rng=Math.random,wind=0) {
    const z=.4+.6*rng(), speed=specs[kind][1]*(.83+rng()*.34);
    const y=kind==='firefly'? 105+rng()*150 : initial?rng()*ground:-8-rng()*14;
    return {x:rng()*(W+70)-35,y,z,rest:0,phase:rng()*TAU,angle:rng()*TAU,turn:0,
      vx:wind,vy:initial||kind==='rain'?speed:0,speed,base:y};
  }
  // A damped directional gust field. Depth changes projected speed, not gravity.
  function step(p,kind,dt,wind,time) {
    if(p.rest>0) {
      p.rest+=dt;
      p.vx*=Math.exp(-dt*10);p.x+=p.vx*p.z*dt;
      p.turn*=Math.exp(-dt*12);p.angle+=p.turn*dt;
      return p.rest<(kind==='rain'?.23:kind==='snow'?1.65:2.25);
    }
    const flutter=p.phase+time*(2.3+p.z*1.45), air=wind*(1+.14*Math.sin(time*1.5+p.x*.008+p.y*.013));
    if(kind==='firefly'){
      // Self-propelled flight with limited acceleration and a preferred altitude.
      const dx=air*.21+18*Math.cos(.85*time+p.phase)-p.vx;
      const dy=18*Math.sin(time+p.phase)+.85*(p.base-p.y)-p.vy;
      const k=Math.min(1,dt*1.6,dt*38/Math.max(.1,Math.hypot(dx,dy)));
      p.vx+=k*dx;p.vy+=k*dy;
    }else{
      const light=!drop(kind);
      const drift=(light?21:kind==='snow'?6:0)*Math.sin(flutter);
      const tau=specs[kind][2];
      p.vx+=(air+drift-p.vx)*(1-Math.exp(-dt/tau));
      // Linear drag around a downward terminal velocity. A tumbling leaf
      // presents a changing area to the air, a heavy raindrop does not.
      const terminal=p.speed*(light?1+.32*Math.cos(2*flutter):1);
      p.vy+=(terminal-p.vy)*(1-Math.exp(-dt*780/terminal));
      if(light){
        const torque=9*Math.sin(flutter)+.085*(air-p.vx)-4*p.turn;
        p.turn+=torque*dt;p.angle+=p.turn*dt;
      }
    }
    p.x+=p.vx*p.z*dt;p.y+=p.vy*p.z*dt;
    if(p.x>W+22)p.x-=W+44;
    if(p.x< -22)p.x+=W+44;
    if(p.y>=ground && kind!=='firefly'){
      p.y=ground;p.vy=0;p.rest=.001;
      p.vx*=kind==='rain'?0:.28;
    }
    return true;
  }

  function simulate(world,dt) {
    const {kind}=world.view;
    world.t+=dt;
    const t=world.t;
    const target=world.strength*(1+.24*Math.sin(t*.89)+.12*Math.sin(t*1.73));
    world.wind+=(target-world.wind)*(1-Math.exp(-dt*1.65));
    // Spring-damped bending of the same branch that shelters the window.
    world.flexV+=(.014*world.wind-20*world.flex-6*world.flexV)*dt;
    world.flex+=world.flexV*dt;
    world.cloud=(world.cloud+world.wind*.085*dt+1080)%1080;
    for(const [i,p] of world.particles.entries()) {
      if(!step(p,kind,dt,world.wind,t))world.particles[i]=spawn(kind,false,Math.random,world.wind);
    }
  }
  if(typeof module!=='undefined' && module.exports){
    module.exports={forecast,spawn,step,simulate,specs,ground};return;
  }
  // Two cached landscape layers keep the moving clouds behind the hills.
  const palette={
    spring:['#ffc6df','#f289af','#883b61','#9584bf','#7e6da5'],
    summer:['#a0dd80','#49af7c','#155469','#5eb6bf','#448392'],
    autumn:['#ffd075','#ef794d','#9d3c39','#be8170','#94556a'],
    winter:['#eefaff','#a0c6ec','#566f9c','#99b8d6','#7186b5']
  };
  const skies={
    dawn:['#776dbc','#fbb3af','#ffe9be'], morning:['#60b5eb','#a6e4fc','#ffefd4'],
    noon:['#379dde','#85d5ef','#fff3d6'], afternoon:['#479be4','#b6dbf5','#ffdfbf'],
    dusk:['#61569a','#f58687','#ffd183'], evening:['#222757','#515596','#f9a089'],
    night:['#121638','#293775','#7d6ba2']
  };
  const surface=(w,h)=>{
    const el=document.createElement('canvas');el.width=w*2;el.height=h*2;
    const ctx=el.getContext('2d');ctx.scale(2,2);return ctx;
  };
  function path(c,d,color,stroke=0){
    const shape=new Path2D(d);
    if(stroke){c.lineWidth=stroke;c.strokeStyle=color;c.stroke(shape);}
    else{c.fillStyle=color;c.fill(shape);}
  }
  function disk(c,x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
  }
  function glow(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color+'b0');g.addColorStop(1,color+'00');
    disk(c,x,y,r,g);
  }
  function layers(view){
    let seed=1467;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    const {season,sky,part,night}=view, dull=drop(sky), col=palette[season];
    const back=surface(W,H), c=surface(W,H), branch=surface(280,132);
    const shades=dull ? (night?['#1b2444','#394972','#7482ac']:['#647ca6','#a9bcd9','#e4dce1']) : skies[part];
    const grad=back.createLinearGradient(0,0,0,220);
    shades.forEach((s,i)=>grad.addColorStop(i/2,s));
    back.fillStyle=grad;back.fillRect(0,0,W,H);
    if(!dull){
      const [x,y]=({dawn:[554,119],morning:[508,71],noon:[374,31],afternoon:[247,71],
        dusk:[211,122],evening:[541,67],night:[365,48]})[part];
      if(night)for(let i=0;i<100;i++)disk(back,rand()*W,rand()*155,.25+rand()*.85,'#fcfadbba');
      glow(back,x,y,night?46:109,night?'#d6deff':'#ffcd8b');
      disk(back,x,y,night?16:25,'#fff2c9');
      if(night)disk(back,x-6,y-5,14,shades[0]);
    }
    // Receding foothills, urban haze and the tiered tower.
    seed=3227;
    for(let layer=0;layer<3;layer++){
      c.beginPath();c.moveTo(-2,H);
      for(let i=-2;i<=W+5;i+=5) {
        const y=163+layer*22-39*Math.cos(i/100+layer*1.7)-13*Math.sin(i/30)-7*Math.sin(i/15)-rand()*4;
        c.lineTo(i,y);
      }
      c.lineTo(W,H);c.fillStyle=night?['#3d467a','#30365b','#252949'][layer]:[col[3]+'8a',col[3],col[4]][layer];c.fill();
    }
    function tower(){
      c.save();c.translate(444,0);
      const fill=night?'#29305a':'#407397', edge=night?'#7afbea':'#7fd2df';
      c.fillStyle=fill;c.fillRect(-1,42,2,52);c.fillRect(-4,59,8,18);c.fillRect(-9,73,18,32);
      for(let i=0;i<8;i++){
        const y=91+i*14;
        path(c,'M-15 '+y+'h30l-3 15h-24Z',fill);
        path(c,'M-14 '+y+'h8l1 14h-6Z',edge+'77');
        c.fillStyle=edge;c.fillRect(-15,y,30,1.6);
        for(let j=0;j<3;j++) {c.fillStyle=night?'#fbc49799':'#d7f4f577';c.fillRect(2,y+4+j*3,9,.75);}
      }
      c.fillStyle=fill;c.fillRect(-19,203,38,56);
      disk(c,0,42,2,'#ffb18c');if(night)glow(c,0,42,8,'#ff9078');
      c.restore();
    }
    const city=layer=>{
      for(let x=-4;x<W;){
        const w=10+rand()*(17+layer*7),y=185+layer*23+rand()*44;
        c.fillStyle=night?['#292d57','#222648','#141c39'][layer]:[col[4],'#615479','#403a60'][layer];c.fillRect(x,y,w,H-y);
        c.fillRect(x+3,y-rand()*6,5,6);
        c.fillStyle=night?'#ffffff12':'#fff2c344';c.fillRect(x,y,w*.23,H-y);
        for(let a=x+4;a<x+w-2;a+=5)for(let b=y+5;b<268;b+=7)if(rand()<.48){
          const warm=rand()>.5;c.fillStyle=night?(warm?'#ffdfa3dd':'#9fc9f49c'):'#eaf6ff66';c.fillRect(a,b,2.3,2.8);
        }
        x+=w+1;
      }
    };
    city(0);tower();city(1);city(2);
    // The balcony edge is the collision plane for rain and falling foliage.
    c.fillStyle=night?'#16182d':'#423d5b';c.fillRect(0,ground,W,H-ground);
    c.fillStyle=sky==='snow'?'#e2f3ff':night?'#646396':'#e5b4ab';c.fillRect(0,ground,W,3);
    for(let i=0;i<80;i++){
      const x=rand()*W,y=ground+4+rand()*14;
      c.fillStyle=sky==='rain'?'#b1cbff70':'#ffe7cb23';c.fillRect(x,y,3+rand()*11,1);
    }
    // Draw a tree on its own pivot. Smaller boughs follow the main limb.
    branch.lineCap='round';
    path(branch,'M-7 91Q50 60 74 42T199 -3','#452d49',12);
    path(branch,'M37 65Q119 74 173 31M112 59Q185 60 242 28M133 21L220 12M49 58L58 6','#5c3b50',4);
    for(const [x,y] of [[51,22],[107,18],[145,49],[195,13],[217,39],[60,60],[18,84],[8,28]]){
      for(let j=0;j<47;j++){
        const a=rand()*TAU,r=Math.sqrt(rand()),u=x+43*Math.cos(a)*r,v=y+25*Math.sin(a)*r;
        if(season==='winter'&&j%3)continue;
        const fill=col[j<14?2:j<32?1:0];
        branch.save();branch.translate(u,v);branch.rotate(a);
        if(season==='spring'){
          for(let q=0;q<5;q++){branch.rotate(TAU/5);disk(branch,3,0,2.85,fill);}
          disk(branch,0,0,1.25,'#ffdd93');
        }else path(branch,'M-8 0Q-2 -8 9 0Q0 7 -8 0Z',fill);
        branch.restore();
      }
    }
    return {back:back.canvas,city:c.canvas,branch:branch.canvas};
  }

  const petal=new Path2D('M-5 0Q-4 -6 4 -3L3 0L5 1Q2 6 -5 0Z');
  const leaf=new Path2D('M-9 0Q-3 -8 9 0Q-2 8 -9 0Z');
  function particles(c,world,hero=false){
    const {view:{night,kind,season},t}=world;
    c.lineCap='round';
    for(const p of world.particles){
      const {x,y,z,rest,phase}=p;
      c.globalAlpha=clamp(.38+z*.61,0,1);
      if(kind==='rain'){
        c.strokeStyle=night?'#c9e3ff':'#ebf8ff';c.lineWidth=.6+z*.8;
        c.beginPath();
        if(rest){
          if(hero)continue;
          const k=rest/.23;
          c.globalAlpha*=1-k;c.ellipse(x,y+1,k*11+.1,k*2+.1,0,0,TAU);
          for(const sign of [-1,1]){
            const h=4*k*(1-k)*6*z;
            c.moveTo(x+sign*8*k,y-h);c.lineTo(x+sign*9*k,y-h-1);
          }
        }else{
          c.moveTo(x,y);c.lineTo(x-p.vx*.032*z,y-p.vy*.032*z);
        }
        c.stroke();continue;
      }
      if(rest)c.globalAlpha*=clamp((kind==='snow'?1.65:2.25)-rest,0,1);
      if(kind==='snow') {
        if(z>.78)disk(c,x,y,4*z,'#c8e8ff55');
        disk(c,x,y,2.5*z,'#fffeff');
      }else if(kind==='firefly'){
        c.globalAlpha*=.3+.7*(.5+.5*Math.sin(t*2.4+phase))**2;
        glow(c,x,y,13*z,'#caff59');disk(c,x,y,z*1.7,'#ffffae');
      }else{
        c.save();c.translate(x,y);c.rotate(p.angle);
        const face=rest?.36:.22+.78*Math.abs(Math.cos(t*2.3+phase));
        c.scale(z*1.45,z*1.45*face);
        c.fillStyle=palette[season][phase>3?0:1];
        c.fill(kind==='petal'?petal:leaf);
        if(kind!=='petal')path(c,'M-10 0L5 0','#8c512f99',.85);
        c.restore();
      }
    }
    c.globalAlpha=1;
  }
  function paintPanel(c,world,art){
    const {night,sky}=world.view;
    c.drawImage(art.back,0,0,W,H);
    for(let i=0;i<6;i++){
      const x=(i*180+world.cloud+97)%1080-175, y=80+Math.sin(i*4)*38;
      c.save();c.translate(x,y);c.scale(1+i%3*.4,drop(sky)?1.4:.6);
      path(c,'M-60 0 Q-52 -8 -32 -8 Q-10 -31 7 -11 Q29 -13 38 -5 L84 0Z',night?'#9794d238':'#ffffff70');
      c.restore();
    }
    c.drawImage(art.city,0,0,W,H);
    c.save();c.translate(0,90);c.rotate(world.flex);c.drawImage(art.branch,0,-90,280,132);c.restore();
    if(night || drop(sky)){c.fillStyle=night?'#11113a30':'#273b7522';c.fillRect(0,0,W,H);}
    particles(c,world);
  }

  // Image-space silhouettes. Match background-size: cover and the active
  // breakpoint's background-position so no precipitation enters the study.
  const windowMask=new Path2D('M0 0H540L524 43Q500 36 471 58L391 49L426 123L405 164L367 205L392 225L376 255L394 271L377 295L368 275L160 277L159 337H0Z M586 0H732V219L669 219Q682 192 648 150L603 109L592 64Z');
  function paintWindow(c,world){
    const {night,part,sky,season}=world.view;
    c.clearRect(0,0,880,496);c.save();c.clip(windowMask);
    c.fillStyle=drop(sky)?(night?'#56759542':'#425b835f'):part==='dusk'?'#ffa05055':
      part==='dawn'?'#ff90ac36':({spring:'#f0abb216',summer:'#32dbdf15',autumn:'#ff953529',winter:'#81bdff27'})[season];
    c.fillRect(0,0,880,496);
    c.scale(1.04,1.25);
    particles(c,world,true);c.restore();
  }
  const app=window.NIANSIA_APP;
  if(!app)return;
  const root=document.documentElement;
  const copy={
    en:{title:'Outside the window',auto:'Auto',season:'Season',day:'Time of day',weather:'Weather',wind:'Wind',
      seasons:['Spring','Summer','Autumn','Winter'],skies:['Auto','Breeze','Clear','Rain','Snow','Off'],
      names:{petal:'Cherry petals',firefly:'Fireflies',green:'Green leaves',leaf:'Autumn leaves',twig:'Winter wind'},
      reset:'Follow the calendar',close:'Done',hint:'An illustrated scene based on your calendar and clock. Previews last for this visit.',still:'Background motion is paused.',off:'Scene off'},
    'zh-TW':{title:'窗外的四季',auto:'自動',season:'季節',day:'時段',weather:'天氣',wind:'風向與風力',
      seasons:['春','夏','秋','冬'],skies:['自動','微風','晴朗','下雨','飄雪','關閉'],
      names:{petal:'櫻吹雪',firefly:'螢火蟲',green:'夏日綠葉',leaf:'楓葉',twig:'冬風'},
      reset:'恢復自動',close:'完成',hint:'插畫跟著你的日期與時間變化。手動設定只保留到這次造訪結束。',still:'背景動畫已暫停。',off:'窗景已關閉'},
    'zh-CN':{title:'窗外的四季',auto:'自动',season:'季节',day:'时段',weather:'天气',wind:'风向与风力',
      seasons:['春','夏','秋','冬'],skies:['自动','微风','晴朗','下雨','飘雪','关闭'],
      names:{petal:'樱吹雪',firefly:'萤火虫',green:'夏日绿叶',leaf:'枫叶',twig:'冬风'},
      reset:'恢复自动',close:'完成',hint:'插画跟着你的日期与时间变化。手动设置只在本次访问生效。',still:'背景动画已暂停。',off:'窗景已关闭'}
  };
  const lang=()=>copy[app.locale()]||copy.en;
  const opt={season:'auto',weather:'auto',wind:3};
  try{
    const raw=JSON.parse(sessionStorage.getItem('niansia-window')||'null');
    if(seasons.includes(raw?.season))opt.season=raw.season;
    if(weather.includes(raw?.weather))opt.weather=raw.weather;
    if(Number.isFinite(raw?.wind))opt.wind=clamp(raw.wind,-8,8);
  }catch{}
  const world={t:0,cloud:0,wind:opt.wind*11,strength:opt.wind*11,flexV:0,flex:0,particles:[]};
  let hero,visible=false,trigger,dialog,art,panel,frame=0,last=0,previous,fadeAt;
  const observer=new IntersectionObserver(([entry])=>{
    if(entry.target!==hero?.canvas)return;
    visible=entry.isIntersecting;schedule();
  });
  function draw(){
    if(visible&&hero)paintWindow(hero,world);
    if(dialog?.open && panel){
      paintPanel(panel,world,art);
      if(previous){
        const alpha=1-(world.t-fadeAt)/.48;
        if(alpha<=0||!app.motion('ui')||world.view.sky==='off') previous=null;
        else {
          panel.globalAlpha=alpha*alpha*(3-2*alpha);
          panel.drawImage(previous,0,0,W,H);panel.globalAlpha=1;
        }
      }
    }
  }
  const active=()=>!document.hidden && app.motion('ui') && world.view.sky!=='off' &&
    (dialog?.open || (visible&&hero?.canvas.isConnected&&world.particles.length));
  function loop(now){
    frame=0;if(!active()){last=0;return;}
    const dt=last?Math.min(.075,(now-last)/1000):0;
    last=now;
    // Fixed upper bound on solver steps. A tab waking up never jumps ahead.
    const n=Math.ceil(dt*120);
    for(let i=0;i<n;i++)simulate(world,dt/n);
    draw();frame=requestAnimationFrame(loop);
  }
  function schedule(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;last=0;
    if(!document.hidden)draw();
    if(active())frame=requestAnimationFrame(loop);
  }
  function caption(){
    const {season,sky,kind}=world.view, a=lang();
    if(sky==='off')return a.off;
    return a.seasons[seasons.indexOf(season)]+' · '+(a.names[kind]||a.skies[weather.indexOf(sky)]);
  }
  function sync(){
    if(trigger){
      const label=caption().split(' · ');
      trigger.innerHTML=app.icon(world.view.night?'moon':'horizon')+'<span>'+label[0]+
        (label[1]?'<span class="window-phenomenon"> · '+label[1]+'</span>':'')+'</span>';
      trigger.setAttribute('aria-label',lang().title+' · '+caption());
      trigger.title=lang().title;
    }
    if(!dialog?.open)return;
    dialog.querySelectorAll('[data-season]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.season===opt.season)));
    dialog.querySelector('[data-day]').value=app.skyOverride()||'auto';
    const wet=dialog.querySelector('[data-weather]');
    wet.querySelector('[value=snow]').disabled=world.view.season!=='winter';wet.value=opt.weather;
    const wind=dialog.querySelector('input');
    wind.value=opt.wind;
    wind.disabled=!app.motion('ui')||world.view.sky==='off';
    const sign=opt.wind>0?'→ ':opt.wind<0?'← ':'';
    dialog.querySelector('output').textContent=sign+Math.abs(opt.wind);
    dialog.querySelector('.window-report').textContent=caption()+' · '+app.skyCopy().names[world.view.part];
    dialog.querySelector('.window-hint').textContent=lang().hint+(!app.motion('ui')?' '+lang().still:'');
  }
  function update(force=false){
    const view=forecast(new Date(),root.dataset.daypart||'morning',root.dataset.fskin,opt);
    const prev=world.view;
    const changed=!prev||view.part!==prev.part||view.season!==prev.season||view.sky!==prev.sky;
    if(!changed&&!force)return;
    if(view.season!=='winter'&&opt.weather==='snow')opt.weather='auto';
    root.dataset.season=view.season;root.dataset.weather=view.sky;
    world.view=view;
    if(!prev||view.kind!==prev.kind) {
      world.particles=Array.from({length:specs[view.kind]?.[0]||0},()=>spawn(view.kind,true,Math.random,world.wind));
    }
    if(dialog?.open && (changed||!art)){
      if(art && app.motion('ui') && view.sky!=='off'){
        const old=surface(W,H);
        old.drawImage(panel.canvas,0,0,W,H);previous=old.canvas;fadeAt=world.t;
      }
      art=layers(view);
    }
    if(changed&&hero&&app.motion('ui'))hero.canvas.animate([{opacity:0},{opacity:1}],{duration:500});
    sync();schedule();
  }
  function persist(){
    try{sessionStorage.setItem('niansia-window',JSON.stringify(opt));}catch{}
  }
  function change(key,value){
    if(key==='day')app.setSky(value);
    else if(key==='reset'){
      Object.assign(opt,{season:'auto',weather:'auto',wind:3});app.setSky('auto');
    }else{
      opt[key]=value;
      if(key==='season')opt.weather='auto';
      if(key==='weather'&&value==='snow'&&world.view.season!=='winter')opt.season='winter';
    }
    world.strength=opt.wind*11;persist();
    if(key==='wind'){sync();return;}
    update(true);
  }
  function open(){
    if(dialog?.open)return;
    const a=lang(), names=app.skyCopy().names;
    const options=(keys,titles)=>keys.map((k,i)=>'<option value="'+k+'">'+titles[i]+'</option>').join('');
    dialog=document.createElement('dialog');dialog.className='window-settings';dialog.setAttribute('aria-labelledby','season-heading');
    dialog.innerHTML=`<header><h2 id="season-heading">${a.title}</h2>
      <button type="button" data-close aria-label="${a.close}" autofocus>${app.icon('close')}</button></header>
      <div class="window-landscape"><canvas aria-hidden="true" width="1440" height="600"></canvas>
        <div class="window-report" aria-live="polite"></div></div>
      <div class="season-picks" role="group" aria-label="${a.season}">${['auto',...seasons].map((s,i)=>`<button data-season="${s}" type="button">${i?a.seasons[i-1]:a.auto}</button>`).join('')}</div>
      <div class="weather-line"><label>${a.day}<select data-day>${options(['auto',...Object.keys(names)],[a.auto,...Object.values(names)])}</select></label>
        <label>${a.weather}<select data-weather>${options(weather,a.skies)}</select></label></div>
      <label class="wind-line">${a.wind}<input type="range" min="-8" max="8" step="1"><output></output></label>
      <p class="window-hint"></p>
      <footer><button type="button" data-reset>${a.reset}</button><button type="button" data-close>${a.close}</button></footer>`;
    document.body.append(dialog);
    panel=dialog.querySelector('canvas').getContext('2d');panel.scale(2,2);
    dialog.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(b?.hasAttribute('data-close'))dialog.close();
      if(b?.dataset.season)change('season',b.dataset.season);
      if(b?.hasAttribute('data-reset'))change('reset');
      if(e.target===dialog){
        const r=dialog.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
      }
    });
    dialog.querySelector('[data-day]').onchange=e=>change('day',e.target.value);
    dialog.querySelector('[data-weather]').onchange=e=>change('weather',e.target.value);
    dialog.querySelector('input').oninput=e=>change('wind',Number(e.target.value));
    dialog.addEventListener('close',e=>{
      e.target.remove();if(dialog!==e.target)return;
      dialog=panel=art=previous=null;schedule();
    });
    dialog.showModal();update(true);
  }
  function attach(output){
    observer.disconnect();resize.disconnect();hero=trigger=null;visible=false;
    const scene=output?.querySelector('.study-scene');
    if(scene){
      const canvas=document.createElement('canvas');
      const bough=document.createElement('i');bough.className='window-bough';
      canvas.width=880;canvas.height=496;scene.append(bough,canvas);
      hero=canvas.getContext('2d');
      trigger=document.createElement('button');trigger.type='button';trigger.className='window-peek';
      trigger.setAttribute('aria-haspopup','dialog');trigger.onclick=open;
      scene.after(trigger);
      resize.observe(scene);observer.observe(canvas);
    }
    update(true);
  }
  const resize=new ResizeObserver(entries=>{
    const el=entries[0]?.target,canvas=hero?.canvas;
    if(!canvas||el!==canvas.parentNode)return;
    const w=el.clientWidth,h=el.clientHeight,k=Math.max(w/880,h/496);
    const [x,y]=getComputedStyle(el).backgroundPosition.split(' ').map(s=>parseFloat(s)/100);
    const size={width:880*k+'px',height:496*k+'px',left:(w-880*k)*x+'px',top:(h-496*k)*y+'px'};
    Object.assign(canvas.style,size);Object.assign(canvas.previousElementSibling.style,size);
  });
  function command(key,value){
    if(!value){open();return true;}
    if(!(key==='season'?['auto',...seasons]:weather).includes(value))return false;
    change(key,value);app.toast(caption());return true;
  }
  window.NiansiaSeasons={attach,command,open};
  for(const name of ['motion','daypart','festival','theme']){
    window.addEventListener('niansia:'+name,()=>update(true));
  }
  document.addEventListener('visibilitychange',()=>update(true));
  window.addEventListener('pageshow',()=>update(true));
  window.addEventListener('popstate',()=>dialog?.close());
  window.addEventListener('keydown',e=>{
    if(dialog?.open && (e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k') dialog.close();
  },true);
  setInterval(()=>{if(!document.hidden)update();},30000);
  attach(document.querySelector('.terminal-output'));
})();
