/* Yuki's cat form: frames cut from the generated cat sprite sheets (tools/build_cat.py -> assets/lab/yuki/cat/), plus
   the small motions one painting per pose cannot show: breathing, a trot, kicking paws on her back, a roll-over flip,
   and the puff of smoke she turns into a cat (and back) in. yuki-pet.js maps the catgirl's poses onto cat frames with
   frameFor(); the study companion on /exams/ uses the same frames and styles. The styles live here so both pages get
   them from one place. */
(() => {
  'use strict';
  const BASE = '/assets/lab/yuki/cat/';
  let layout = null, loading = null, coat = 'white';
  /* Her coat: white, or one dyed from the same sheets (tools/build_cat_coats.py -> coats/<id>/), so every frame, anchor
     and hat fits all of them. The default stays white wherever nobody chooses, such as on /exams/. */
  const dir = () => coat === 'white' ? BASE : `${BASE}coats/${coat}/`;
  const sheet = () => `${dir()}cat.webp`, heads = () => `${dir()}heads.webp`;
  function setCoat(id, fetchNow = true) {
    const before = coat;
    coat = id || 'white';
    if (!fetchNow) return Promise.resolve(coat);
    const img = new Image();
    img.src = sheet();
    return img.decode().then(() => coat, error => { coat = before; throw error; });
  }
  function load() {
    if (layout) return Promise.resolve(layout);
    if (!loading) {
      const img = new Image();
      img.src = sheet();
      loading = Promise.all([fetch(`${BASE}layout.json`).then(r => { if (!r.ok) throw new Error(`layout ${r.status}`); return r.json(); }), img.decode()])
        .then(([l]) => { layout = l; style(); return l; });
      loading.catch(() => { loading = null; });
    }
    return loading;
  }
  // The catgirl's poses (and, for walking and dancing, her sprite frame numbers) mapped onto the cat's frames. Frames from
  // the optional fourth sheet (lie, swipe, groom) fall back to the closest pose when the sheet has not been made.
  const POSE = {idle: 'stand', happy: 'happy', yawn: 'stretch', pet: 'happy', lie: 'lie', sit: 'sit', sleep: 'curl', eat: 'sit', drag: 'leap', fall: 'leap',
    dizzy: 'sit', annoyed: 'crouch', trick: 'leap', crouch: 'crouch', jump: 'leap', cute: 'belly', belly: 'belly', swipe: 'swipe', groom: 'groom'};
  const FALLBACK = {lie: 'crouch', swipe: 'leap', groom: 'sit'};
  const has = name => !!layout?.frames.includes(name);
  function frameFor(pose, frame = 0, {juggling = false} = {}) {
    if (juggling) return 'belly';                                        // batting the yarn ball, on her back
    if (pose === 'walk') return (frame - 5 + 8) % 8 < 4 ? 'walkA' : 'walkB';   // eight catgirl steps = two cat strides
    if (pose === 'dance') return frame === 2 ? 'happy' : 'sit';
    const name = POSE[pose] || 'stand';
    return has(name) ? name : FALLBACK[name] || 'stand';
  }
  const index = name => Math.max(0, layout ? layout.frames.indexOf(name) : 0);
  // Where her wardrobe (yuki-wardrobe.js `cat`) sits on each frame, in cell pixels of the current sheets (350x306;
  // re-measure if tools/build_cat.py is rerun with new art). head: [x, y, head width, tilt°] on the crown between the
  // ears, tilted with the head; neck: [x, y, tilt°, optional foreshortening] under the chin.
  // In the curled and grooming poses her chin rests directly on the paws, concealing the collar.
  const [ART_WIDTH, ART_HEIGHT] = [350,306];
  const WEAR = {
    stand: {head: [271, 82, 86, 0], neck: [274, 156, 0]}, walkA: {head: [281, 96, 84, 5], neck: [283, 170, 3]},
    walkB: {head: [273, 91, 82, -1], neck: [277, 164, -1]}, leap: {head: [278, 158, 78, -5], neck: [267, 222, 28, .88]},
    sit: {head: [222, 71, 78, -2], neck: [227, 141, 0]}, belly: {head: [306, 234, 72, 119], neck: [228, 200, 106, .86]},
    curl: {head: [238, 178, 80, 24], neck: null}, happy: {head: [243, 84, 86, -3], neck: [251, 163, 0]},
    stretch: {head: [232, 200, 84, -12], neck: [207, 256, 48, .85]}, crouch: {head: [258, 198, 78, -3], neck: [246, 269, 16, .83]},
    lie: {head: [234, 142, 76, -5], neck: [241, 214, -4]}, swipe: {head: [198, 36, 66, -25], neck: [216, 94, -22, .93]},
    groom: {head: [242, 97, 74, 7], neck: null}
  };
  // The raw sprite bounds include the tail and raised paws in several poses.
  // Put both the touch target and the palm on the same measured crown as the hat.
  function anchor(name) {
    if (!WEAR[name]) return layout?.anchors?.[name] || [.75, .2, .4];
    const [x,y,w] = WEAR[name].head;
    return [x / ART_WIDTH, (y - .22 * w) / ART_HEIGHT, w / ART_WIDTH];
  }
  // Visible part of the chest, in the same source coordinates as the anchors.
  // Mask only the neck layer so that an outstretched paw can pass over a scarf
  // without cutting through a hat when she rolls over.
  const CHEST = {
    crouch: [[190,220],[290,220],[290,278],[272,275],[265,277],[258,283],[249,279],[238,276],[217,268],[190,264]],
    stretch: [[150,209],[270,209],[270,280],[247,277],[229,269],[208,267],[190,270],[176,277],[150,280]],
    swipe: [[173,60],[248,60],[248,108],[236,114],[227,111],[217,113],[208,119],[195,123],[173,125]],
    leap: [[200,165],[305,165],[305,236],[290,237],[274,244],[252,245],[233,249],[200,250]],
    belly: [[200,185],[218,186],[223,181],[229,174],[232,160],[274,160],[274,250],[223,250],[220,226],[212,221],[197,221],[202,210],[201,200]]
  };
  const masks = Object.fromEntries(Object.entries(CHEST).map(([name,points]) => [name,
    'polygon(' + points.map(([x,y]) =>
      `${(100*x/ART_WIDTH).toFixed(2)}% ${(100*y/ART_HEIGHT).toFixed(2)}%`).join(',') + ')'
  ]));
  // As fractions of the cell (x, y; w of the cell width), plus the cell's width / height for vertical offsets.
  function wear(name) {
    const w = WEAR[name] || WEAR.stand;
    const at = ([x, y, s, rot]) => ({x: x / ART_WIDTH, y: y / ART_HEIGHT, w: s / ART_WIDTH, rot});
    const neck = w.neck && at([w.neck[0], w.neck[1], w.head[2] * (w.neck[3] ?? 1), w.neck[2]]);
    return {head: at(w.head), neck, ratio: ART_WIDTH / ART_HEIGHT};
  }
  // Put the pieces ({head, neck}: {id, svg, w, ax, ay, dx, dy, rot} or null) on frame `name` inside `box`, which covers
  // the cat's cell. A piece's dx/dy (in head widths) turn with the head, so a pin stays by her ear when she tilts it.
  function dress(box, name, pieces) {
    // During a roll the paint swap happens halfway through the flip.
    // A wardrobe change in the meantime must follow the still-visible frame.
    name = box.parentElement?.dataset.cat || name;
    const at = wear(name);
    for (const slot of ['neck', 'head']) {
      let el = box.querySelector(`.ycw-${slot}`);
      if (!el) {
        el = document.createElement('i');
        el.className = `ycw ycw-${slot}`;
        if (slot === 'neck') {
          const chest = document.createElement('i');
          chest.className = 'ycw-chest';
          chest.append(el); box.append(chest);
        } else box.append(el);
      }
      const item = pieces[slot], p = at[slot];
      el.hidden = !item || !p;
      if (el.hidden) continue;
      if (slot === 'neck') el.parentElement.style.clipPath = masks[name] || 'none';
      if (el.dataset.id !== item.id) { el.innerHTML = item.svg; el.dataset.id = item.id; }
      const t = p.rot * Math.PI / 180, dx = item.dx || 0, dy = item.dy || 0;
      const x = p.x + (dx * Math.cos(t) - dy * Math.sin(t)) * p.w, y = p.y + (dx * Math.sin(t) + dy * Math.cos(t)) * p.w * at.ratio;
      Object.assign(el.style, {left: `${(x * 100).toFixed(2)}%`, top: `${(y * 100).toFixed(2)}%`, width: `${(p.w * item.w * 100).toFixed(2)}%`});
      el.style.setProperty('--ox', `${item.ax * 100}%`); el.style.setProperty('--oy', `${item.ay * 100}%`); el.style.setProperty('--r', `${p.rot + (item.rot || 0)}deg`);
    }
  }
  // Where wings or balloons are fastened: between the shoulders, as fractions of the cell (size: of its width). They are
  // drawn behind her; on her back or curled up there is no room for them.
  const BACK = {stand: [200, 142, 1.3, 0], walkA: [206, 156, 1.3, 4], walkB: [202, 152, 1.3, 0], leap: [212, 206, 1.2, 12], sit: [186, 142, 1.26, -6],
    happy: [204, 150, 1.26, -4], stretch: [176, 222, 1.1, 18], crouch: [196, 218, 1.15, 8], lie: [180, 196, 1.24, 0], swipe: [180, 120, 1.2, -18], groom: [172, 134, 1.24, -8]};
  function backAt(name) { const b = BACK[name]; return b ? {x: b[0] / ART_WIDTH, y: b[1] / ART_HEIGHT, size: b[2], rot: b[3]} : null; }
  function paint(el, name) { el.style.setProperty('--cf', index(name)); el.dataset.cat = name; }

  // A puff of smoke over an element: soft clouds swell, hide the change at their thickest, then drift off.
  // Resolves at the thickest moment, which is when the caller swaps the figure.
  function smoke(host, {count = 15, ms = 1150} = {}) {
    const box = host.getBoundingClientRect(), layer = document.createElement('div');
    layer.className = 'cat-smoke-layer';
    Object.assign(layer.style, {left: `${box.left + box.width / 2}px`, top: `${box.top + box.height * .66}px`});
    document.body.append(layer);
    const size = Math.max(box.width, box.height);
    for (let i = 0; i < count; i++) {
      const puff = document.createElement('i'), a = (i / count) * Math.PI * 2 + Math.random() * .6, r = size * (.12 + Math.random() * .28), s = size * (.32 + Math.random() * .3);
      puff.className = i % 4 ? 'cat-smoke' : 'cat-smoke is-violet';
      Object.assign(puff.style, {width: `${s}px`, height: `${s}px`, left: `${-s / 2}px`, top: `${-s / 2}px`});
      layer.append(puff);
      const dx = Math.cos(a) * r * .8, dy = Math.sin(a) * r * 1.15;   // taller than wide: it has to hide a standing catgirl
      puff.animate([
        {opacity: 0, transform: 'translate(0,0) scale(.2)'},
        {opacity: .96, transform: `translate(${dx * .6}px,${dy * .6}px) scale(1)`, offset: .32},
        {opacity: 0, transform: `translate(${dx * 1.4}px,${dy * 1.2 - size * .35}px) scale(1.35)`}
      ], {duration: ms * (.85 + Math.random() * .3), delay: Math.random() * 90, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both'});
    }
    for (let i = 0; i < 6; i++) {   // a few sparkles pop out of the cloud
      const star = document.createElement('b'), a = Math.random() * Math.PI * 2, r = size * (.35 + Math.random() * .3);
      star.className = 'cat-spark'; star.textContent = '✦';
      layer.append(star);
      star.animate([{opacity: 0, transform: 'translate(-50%,-50%) scale(.3)'}, {opacity: 1, offset: .3},
        {opacity: 0, transform: `translate(calc(-50% + ${Math.cos(a) * r}px),calc(-50% + ${Math.sin(a) * r}px)) scale(1.1) rotate(90deg)`}],
      {duration: 900, delay: 180 + i * 60, easing: 'ease-out', fill: 'both'});
    }
    setTimeout(() => layer.remove(), ms + 900);
    return new Promise(resolve => setTimeout(resolve, ms * .36));
  }

  function style() {
    if (document.getElementById('yuki-cat-style')) return;
    const css = document.createElement('style');
    css.id = 'yuki-cat-style';
    css.textContent = `
.yuki-cat{display:none;position:absolute;inset:0;background:var(--cat-sheet,url('${BASE}cat.webp')) 0 0/calc(var(--cn,10) * 100%) 100% no-repeat;
  background-position-x:calc(var(--cf,0) * 100% / (var(--cn,10) - 1));transform-origin:50% 100%;filter:drop-shadow(0 1px 0 #fff8);}
.yuki[data-form='cat'] .yuki-cat{display:block;}
.yuki[data-form='cat'] :is(.yuki-sprite,.yuki-tailbox,.yuki-acc){display:none;}
.yuki-cat:is([data-cat='stand'],[data-cat='sit']){animation:cat-breathe 3.4s ease-in-out infinite;}
.yuki-cat[data-cat='curl']{animation:cat-breathe 4.8s ease-in-out infinite;}
.yuki-cat[data-cat='belly']{animation:cat-kick .5s ease-in-out infinite alternate;}
.yuki-cat[data-cat='happy']{animation:cat-glee .9s ease-in-out infinite alternate;}
.yuki[data-pose='walk'] .yuki-cat{animation:cat-trot .4s ease-in-out infinite alternate;}
.yuki[data-pose='walk'][data-gait='run'] .yuki-cat{animation-duration:.2s;}
.yuki.is-flipping .yuki-cat{animation:cat-flip .44s ease-in-out;}
.yuki[data-form='cat'] .yuki-bed{left:calc(var(--w) * -.08);width:calc(var(--w) * 1.16);height:calc(var(--w) * .36);}
.yuki[data-form='cat'][data-pose='sleep'] .yuki-figure{height:100%;bottom:calc(var(--h) * .17);clip-path:none;transform:scaleX(var(--dir));animation:none;}   /* curled up in the bed, the rim hiding only her underside */
.yuki[data-form='cat'][data-pose='sleep'] .yuki-hit{top:30%;}.yuki[data-form='cat'][data-pose='sleep'] .yuki-shadow{width:calc(var(--w) * 1.1);}
.yuki[data-form='cat'] .yuki-blanket{display:none;}
.yuki[data-form='cat'] .yuki-headbox{translate:none;rotate:0deg;animation:none;}   /* the catgirl's head moves (desk doze, tilt) are not the cat's */
.yuki[data-form='cat'][data-pose='lie'] .yuki-shadow{width:calc(var(--w) * .9);}
/* The hand and hat follow the same pivot when a resting cat leans into a pat. */
:root .yuki[data-form='cat'][data-stroking] .yuki-headbox{
  transform-origin:50% 100%;translate:none;rotate:calc(var(--pat-lean,0deg) * .4);
  scale:1 calc(var(--rest-fold,1) * var(--pat-press,1));animation:none;transition:none;
}
:root .yuki[data-form='cat'][data-stroking] .yp-hand{
  width:calc(var(--aw) * var(--w) * 1.17);left:calc(var(--ax) * var(--w));
  top:calc(var(--ay) * var(--h) + var(--aw) * var(--w) * .22);
}
.yuki[data-form='cat']:is([data-headwear='santahat'],[data-headwear='gradcap'],[data-headwear='tophat']) .yp-hand{translate:33% -38%;rotate:-15deg;}
.yuki[data-form='cat']:is([data-headwear='witchhat'],[data-headwear='partyhat'],[data-headwear='bunnyears']) .yp-hand{translate:48% -42%;rotate:-24deg;}
.yuki[data-form='cat']:is([data-headwear='crown'],[data-headwear='flowercrown']) .yp-hand{translate:18% -24%;rotate:-7deg;}
/* Keep rewards on the tail side. The cat's shorter cell leaves less room
   between a resting head and a speech bubble than the standing figure. */
:root .yuki[data-form='cat'] .yuki-fx .y-earned{
  left:calc(50% - var(--dir) * var(--w) * .31);top:9%;
  padding:3px 5px;font-size:11px;animation-name:cat-xp;
}
.yuki[data-form='cat']:has(.y-earned) .yuki-nameplate{display:none;}
@keyframes cat-xp{from{opacity:0;transform:translate(-50%,0);}20%,62%{opacity:1;}to{opacity:0;transform:translate(-50%,-15px);}}
.yuki[data-form='cat'] .yp-juggle.yp-bat{width:calc(var(--w) * .15);left:calc(var(--w) * .37);top:calc(var(--h) * .2);}   /* the yarn over her paws while she lies on her back */
.yuki[data-form='cat'] .yuki-shadow{width:calc(var(--w) * .8);}
.yuki-catwear,.ycw-chest{position:absolute;inset:0;pointer-events:none;}
.ycw{position:absolute;display:block;transform-origin:var(--ox,50%) var(--oy,50%);transform:translate(calc(var(--ox,50%) * -1),calc(var(--oy,50%) * -1)) rotate(var(--r,0deg));filter:drop-shadow(0 1px 1px #0002);animation:ycw-in .4s ease-out;}
.ycw[hidden]{display:none;}.ycw svg{display:block;width:100%;height:auto;overflow:visible;}
@keyframes cat-breathe{50%{transform:scale(1.01,1.022);}}
@keyframes cat-kick{from{transform:rotate(-2.5deg);}to{transform:rotate(2.5deg) translateY(-1.5%);}}
@keyframes cat-glee{from{transform:translateY(0);}to{transform:translateY(-2.5%) scale(1.01,1.02);}}
@keyframes cat-trot{from{transform:translateY(0) rotate(-1.2deg);}to{transform:translateY(-3%) rotate(1.2deg);}}
@keyframes ycw-in{from{opacity:0;}}
@keyframes cat-flip{0%{transform:scaleY(1);}50%{transform:scaleY(.06) translateY(3%);}100%{transform:scaleY(1);}}
.cat-smoke-layer{position:fixed;z-index:60;width:0;height:0;pointer-events:none;}
.cat-smoke{position:absolute;border-radius:50%;background:radial-gradient(circle at 42% 38%,#fff 0,#fbf8ff 38%,#efe7fdcc 58%,#e6dcfb00 72%);}
.cat-smoke.is-violet{background:radial-gradient(circle at 42% 38%,#f7f1ff 0,#e7dbff 40%,#d9c8fb99 60%,#d9c8fb00 74%);}
.cat-spark{position:absolute;left:0;top:0;color:#b99af0;font:700 16px/1 system-ui;text-shadow:0 0 6px #fff;}
@media (prefers-reduced-motion:reduce){.yuki-cat{animation:none!important;}}`;
    document.head.append(css);
  }
  window.YukiCat = {load, setCoat, sheet, heads, coat: () => coat, backAt, frameFor, has, index, anchor, wear, dress, paint, smoke, base: BASE, layout: () => layout};
})();
