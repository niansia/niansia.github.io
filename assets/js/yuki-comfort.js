/* Rest and touch share a head anchor, but each owns its own clock. A pat
   can follow a moving head without restarting a rest or a performance. */
(() => {
  'use strict';
  const clamp = v => Math.max(0,Math.min(1,v));
  const ease = v => { const t=clamp(v); return t*t*(3-2*t); };

  function rest(pet, props, outfit, sheet, cat, motion, frame, finish) {
    const desk = cat ? null : window.YukiStage.rest(pet,props,outfit,sheet);
    let position=0, drop=0, last=performance.now(), dir=1, task=0, stopped=false;
    const paint = () => {
      if (cat) {
        // Fold the paws before lowering the head. Keep the paws planted.
        const phase=position<.13 ? 0:position<.48 ? 1:position<.72 ? 2:3;
        if (pet.dataset.catRest!==String(phase)) {
          pet.dataset.catRest=phase;
          frame(0);
        }
        pet.style.setProperty('--rest-fold',1-.105*Math.sin(position*Math.PI));
      } else {
        drop=desk.draw(position);
        if (!pet.hasAttribute('data-stroking')) {
          const eyes = position>.85 ? 4:0;
          if (pet.dataset.frame!==String(eyes)) frame(eyes);
        }
      }
      pet.dataset.rest = dir<0 ? 'rising':position>=1 ? 'resting':'lowering';
    };
    function step(ts) {
      if (stopped) return;
      const elapsed=Math.max(0,ts-last); last=ts;
      position=motion() ? clamp(position+dir*elapsed/(cat ? 1020:dir>0 ? 1860:1490)) : Number(dir>0);
      paint();
      if (dir<0 && position===0) { finish(); return; }
      if (position<1 || dir<0) task=requestAnimationFrame(step);
    }
    function rise() {
      if (stopped || dir<0) return;
      cancelAnimationFrame(task);
      dir=-1; last=performance.now();
      step(last);
    }
    function stop() {
      stopped=true; cancelAnimationFrame(task);
      desk?.stop(); delete pet.dataset.rest; delete pet.dataset.catRest;
      pet.style.removeProperty('--rest-fold');
    }
    step(last);
    return {rise,stop,get drop(){return drop;}};
  }

  function touch(pet,head, motion) {
    let task=0, endTimer=0, started=0, until=0, hand=null, target=0, follow=0, guided=0;
    let react=null, contact=false, last=0;
    function stop() {
      cancelAnimationFrame(task); clearTimeout(endTimer);
      hand?.remove(); hand=null; react=null; contact=false;
      delete pet.dataset.stroking;
      for (const key of ['--pat-dip','--pat-lean','--pat-press']) pet.style.removeProperty(key);
    }
    function move(x,held=false) {
      if (!hand) return;
      target=Math.max(-1,Math.min(1,x));
      guided=performance.now()+180;
      if (held && motion()) until=Math.max(until,performance.now()+730);
    }
    function draw(ts) {
      if (!hand) return;
      const elapsed=Math.max(0,ts-started), dt=Math.max(0,ts-last);
      last=ts;
      const pressure=ease(elapsed/365)*ease((until-ts)/405);
      const path=Math.sin((elapsed-300)*.0054);
      const goal=path+(target-path)*ease((guided-ts+150)/250);
      follow+=(goal-follow)*(1-Math.exp(-dt/75));
      const nod=pressure*(.74+.26*Math.cos((elapsed-360)*.0108));
      const offset=follow*18*pressure;
      hand.style.opacity=ease(elapsed/225)*ease((until-ts)/245);
      hand.style.transform=`translate(calc(${-53+24*(1-pressure)}% + var(--pat-sweep,1)*${offset}%),${-85-48*(1-pressure)+nod*4}%) rotate(${follow*6-9*(1-pressure)}deg)`;
      pet.style.setProperty('--pat-lean',(pressure*(follow*5-2))+'deg');
      pet.style.setProperty('--pat-dip',(nod*1.28)+'%');
      pet.style.setProperty('--pat-press',1-nod*.045);
      if (!contact && pressure>.8) { contact=true; react?.(true); }
      if (ts>=until) { const done=react; stop(); done?.(false); return; }
      task=requestAnimationFrame(draw);
    }
    function start(response,x) {
      const t=performance.now();
      if (hand && motion() && until-t>100) {
        until=Math.max(until,t+1450);
        if (x!=null) move(x);
        return;
      }
      stop();
      head.innerHTML=window.YukiProps.hand();
      hand=head.firstElementChild;
      pet.dataset.stroking='';
      react=response; last=started=t; until=t+2330;
      follow=x ?? 0; guided=0;
      if (x!=null) move(x);
      if (motion()) draw(t);
      else {
        hand.style.transform='translate(-53%,-82%)';
        response(true);
        endTimer=setTimeout(()=>{stop();response(false);},1250);
      }
    }
    return {start,move,stop,get active(){return !!hand;}};
  }
  window.YukiComfort = {rest,touch};
})();
