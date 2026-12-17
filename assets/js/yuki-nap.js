/* Continuous bedtime timeline. Each transition starts at the last painted
   joint values, so a wake or a second turn can interrupt the first one. */
(() => {
  'use strict';
  function create(pet,allow,automatic,change,position,eligible,look) {
    const el=pet.querySelector('.yuki-nap');
    let rig, pose, target, phase, start, duration, update, arrive, done;
    let raf, timer, lastPaint, origin, lastHeight, lastWidth;
    const mix=(a,b,u)=>a+(b-a)*u;
    const ease=u=>u*u*(3-2*u);
    const goal=()=>target==='hug'?1:0;
    function stop() {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      rig=pose=done=update=arrive=null;
      phase='';
      pet.classList.remove('nap-ready');
      delete pet.dataset.sleepPhase;
      pet.style.removeProperty('--nap-height');
      pet.style.removeProperty('--nap-wide');
      el.replaceChildren();
    }
    function draw(time) {
      pose.breath=allow() ? Math.sin((time-origin)*Math.PI/2170) : 0;
      const {wide,height}=rig.paint(pose);
      // Only invalidate inherited layout when the touch target moves.
      if (wide!==lastWidth) {
        lastWidth=wide;
        pet.style.setProperty('--nap-wide',wide);
      }
      const hitHeight=Math.ceil(height*200)/200;
      if (hitHeight!==lastHeight) {
        lastHeight=hitHeight;
        pet.style.setProperty('--nap-height',hitHeight);
        position();
      }
      lastPaint=time;
    }
    function transition(name,ms,step,next) {
      phase=pet.dataset.sleepPhase=name;
      duration=ms;
      update=step;
      arrive=next;
    }
    function tick() {
      if (!rig) return;
      const now=performance.now();
      // Carry excess time through phase boundaries on low-refresh devices.
      while (rig && phase!=='rest' && now>=start+duration) {
        update(1);
        start+=duration;
        arrive();
      }
      if (!rig) return;
      // Avoid re-tessellating the skirt on every 120/240 Hz refresh.
      // Always draw the first sample of a new phase, even after a long frame.
      if (lastPaint<start || now-lastPaint>=(phase==='rest'?55:15)) {
        if (phase!=='rest') update(Math.max(0,(now-start)/duration));
        draw(now);
      }
      if (allow()) raf=requestAnimationFrame(tick);
    }
    function rest() {
      phase=pet.dataset.sleepPhase='rest';
      pose.h=goal();
      if (automatic() && allow()) {
        timer=setTimeout(()=>{
          if (!rig || !allow() || !automatic()) return;
          const next=target==='hug'?'side':'hug';
          change(next);
          turn(next);
        },14000+Math.random()*10000);
      }
    }
    function roll() {
      const from=pose.h, to=goal();
      if (Math.abs(from-to)<.001 || !allow()) { rest(); return; }
      transition('turn',1950*Math.sqrt(Math.abs(to-from)),u=>{pose.h=mix(from,to,ease(u));},rest);
    }
    function turn(to) {
      target=to;
      if (!rig || done) return;
      clearTimeout(timer);
      if (phase==='remove' || phase==='settle') {
        if (pose.p<.6) pose.h=goal();
        return;
      }
      start=performance.now();
      roll();
      draw(start);
    }
    function settle() {
      transition('settle',2800,u=>{pose.p=u;},roll);
    }
    function enter(to,animate) {
      stop();
      if (!eligible()) return;
      rig=window.YukiSleepRig.create(el,look());
      pet.classList.add('nap-ready');
      target=to;
      lastWidth=lastHeight=lastPaint=-1;
      origin=start=performance.now();
      pose={p:0,a:rig.equipped?0:1,h:goal(),stretch:0,waking:0};
      if (!animate || !allow()) {
        pose.a=pose.p=1;
        rest();
      } else if (rig.equipped) {
        transition('remove',1550,u=>{pose.a=u;},settle);
      } else settle();
      tick();
    }
    function refresh() {
      if (!rig) return;
      if (!eligible()) { stop(); return; }
      rig=window.YukiSleepRig.create(el,look());
      draw(performance.now());
    }
    function finish() {
      const callback=done;
      stop();
      callback();
    }
    function wear() {
      if (!rig.equipped || !pose.a) { finish(); return; }
      const from=pose.a;
      transition('wear',1550*from,u=>{pose.a=from*(1-u);},finish);
    }
    function stretch() {
      transition('stretch',1950,u=>{
        pose.stretch=u<.46 ? ease(u/.46) : u<.62 ? 1 : ease((1-u)/.38);
      },wear);
    }
    function wake(callback) {
      if (!rig || !allow()) { stop(); callback(); return; }
      clearTimeout(timer);
      start=performance.now();
      done=callback;
      const from=pose.p;
      if (from>0) transition('rise',2450*from,u=>{
        pose.p=from*(1-u);
        pose.waking=ease(Math.min(1,5*u));
      },from>.4?stretch:wear);
      else wear();
    }
    return {enter,turn,wake,stop,refresh};
  }
  window.YukiNap={create};
})();
