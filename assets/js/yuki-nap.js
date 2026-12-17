/* A hand-drawn pose strip per action. Play to the next contact (knees,
   elbow, pillow), or reverse from the pose that's visible right now. */
(() => {
  'use strict';
  const rows = {kneel:3, lower:4, turn:4, rise:4};
  const frames = (strip, indices, hold) => indices.map((i,j) => ({strip, i, ms:hold[j] || 95}));
  const kneel = frames('kneel', [0,1,2,3,4,5], [180,95,78,78,112,100]);
  const lower = frames('lower', [0,1,2,3,4,5,6,7], [120,130,106,96,85,90,148,215]);
  const roll = frames('turn', [0,1,2,3,4,5,4,6,7], [140,130,115,105,97,160,88,130,230]);
  const rise = frames('rise', [0,1,2,3,4,5,6,7,6,5,4], [190,160,115,145,122,100,90,390,98,110,116]);
  const descend = [...kneel,...lower];
  const reversed = a => [...a].reverse();
  const files = {};
  let loading, decoded = false;
  function preload() {
    if (!loading) loading = Promise.all(Object.keys(rows).map(key => {
      const img = new Image();
      files[key] = img;
      img.src = '/assets/lab/yuki/nap-' + key + '.webp';
      return img.decode();
    })).then(() => decoded = true).catch(() => false);
    return loading;
  }
  function create(pet, allow, automatic, change, position) {
    const el = pet.querySelector('.yuki-nap');
    let timer, revision = 0, phase = '', current, target, turnIndex = 0;
    function draw(frame) {
      current = frame;
      const {strip, i} = frame;
      const img = files[strip], count = rows[strip];
      if (strip === 'turn') turnIndex = roll.indexOf(frame);
      el.dataset.cel = strip + '-' + i;
      el.style.backgroundImage = 'url("' + img.src + '")';
      el.style.backgroundSize = '200% ' + count*100 + '%';
      el.style.backgroundPosition = (i%2)*100 + '% ' + Math.floor(i/2)*100/(count-1)+'%';
      pet.style.setProperty('--nap-ratio', img.naturalWidth * count / (2*img.naturalHeight));
      position();
    }
    function stop() {
      clearTimeout(timer); ++revision; phase = ''; current = null; turnIndex = 0;
      delete el.dataset.cel; el.style.removeProperty('background-image');
      el.style.removeProperty('background-size'); el.style.removeProperty('background-position');
      pet.style.removeProperty('--nap-ratio');
    }
    function play(name, list, done) {
      clearTimeout(timer);
      phase = name;
      const id = ++revision;
      let index = 0;
      function next() {
        if (id !== revision) return;
        if (index >= list.length) { done(); return; }
        const frame = list[index++];
        draw(frame);
        timer = setTimeout(next,frame.ms);
      }
      next();
    }
    function idle() {
      phase = 'rest';
      if (automatic() && allow()) {
        timer = setTimeout(() => {
          if (!allow() || !automatic()) return;
          const next = target === 'side' ? 'hug' : 'side';
          change(next);
          turn(next);
        }, 14000+Math.random()*10000);
      }
    }
    function turn(to) {
      target = to;
      if (phase === 'lower' || phase === 'rise') return;
      clearTimeout(timer);
      if (!allow() || !decoded) { stop(); return; }
      const sequence = to === 'hug' ? roll.slice(turnIndex) : reversed(roll.slice(0,turnIndex+1)).filter(c => c.i!==5);
      play('turn',sequence,idle);
    }
    function enter(to, animate) {
      stop(); target = to;
      if (!allow()) return;
      const id = revision;
      preload().then(ok => {
        if (!ok || id !== revision || !allow()) return;
        pet.classList.add('nap-ready');
        if (!animate) { draw(target === 'hug' ? roll.at(-1) : roll[0]); idle(); return; }
        play('lower',descend,() => { phase = ''; turn(target); });
      });
    }
    function wake(done) {
      if (!allow() || !current) { stop(); done(); return; }
      const back = reversed(kneel);
      const unroll = turnIndex>6 ? [roll[7],roll[3],roll[2],roll[1]] : reversed(roll.slice(0,turnIndex));
      let sequence = [...unroll,...rise,...back];
      if (phase === 'lower') {
        const i = descend.indexOf(current);
        sequence = reversed(descend.slice(0,i+1));
      }
      play('rise',sequence,() => { stop(); done(); });
    }
    return {preload, enter, wake, turn, stop};
  }
  window.YukiNap = {create};
})();
