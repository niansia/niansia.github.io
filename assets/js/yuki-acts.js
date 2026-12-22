/* The activities Yuki learns between level 14 and 49: bubbles, a bug hunt, a sparkler and a snowman to play with, and
   six performances. yuki-stage.js moves the catgirl's arms; this file owns everything around her: the canvas in the sky,
   things standing on the floor, the mini-game, and simpler versions for her cat form.
   YukiActs(ctx) is created once by yuki-pet.js, which passes the few functions it needs from her state. */
(() => {
  'use strict';
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FIRE = [['#ffd36b', '#fff2c4'], ['#ff7ab8', '#ffd3e8'], ['#7fd8ff', '#e3f7ff'], ['#b18cff', '#eadfff'], ['#8ff0b8', '#e2ffee'], ['#ff9a6b', '#ffe2d0']];

  /* ---------- the sky: one canvas over the page, awake only while something is in the air ---------- */
  function createSky() {
    const canvas = document.createElement('canvas');
    canvas.className = 'yuki-sky'; canvas.setAttribute('aria-hidden', 'true'); canvas.hidden = true;
    const dusk = document.createElement('div');
    dusk.className = 'yuki-dusk'; dusk.setAttribute('aria-hidden', 'true');
    document.body.append(dusk, canvas);
    const c = canvas.getContext('2d');
    let bits = [], emitters = [], raf = 0, drawing = false, last = 0, ratio = 1, w = 0, h = 0;
    function fit() {
      ratio = Math.min(1.5, devicePixelRatio || 1); w = innerWidth; h = innerHeight;
      canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    }
    fit();
    const PATHS = {
      star: new Path2D('M0-1Q.16-.16 1 0 .16.16 0 1-.16.16-1 0-.16-.16 0-1Z'),
      heart: new Path2D('M0 .9C-1.300-.1-.9-1-.3-.8Q0-.7 0-.4 0-.7.3-.8C.9-1 1.300-.1 0 .9Z'),
      petal: new Path2D('M0-1Q.9-.2 0 1-.9-.2 0-1Z'),
      card: new Path2D('M-.66-1H.66V1H-.66Z')
    };
    function draw(b) {
      const u = b.age / b.life, fade = b.fade === 'in' ? Math.min(1, u * 6) * Math.min(1, (1 - u) * 4) : 1 - u * u;
      c.globalAlpha = clamp(fade * (b.alpha ?? 1) * (b.twinkle ? .55 + .45 * Math.sin(b.age * b.twinkle) : 1), 0, 1);
      c.fillStyle = b.color;
      if (b.shape === 'line') {
        c.strokeStyle = b.color; c.lineWidth = b.size; c.lineCap = 'round';
        c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x - b.vx * .045, b.y - b.vy * .045); c.stroke();
      } else if (PATHS[b.shape]) {
        c.save(); c.translate(b.x, b.y); c.rotate(b.turn || 0);
        c.scale(b.size * (b.flip ? Math.cos(b.age * b.flip) : 1), b.size);
        c.fill(PATHS[b.shape]);
        if (b.shape === 'card') { c.fillStyle = '#e2454b'; c.scale(.36, .36); c.fill(PATHS.heart); }
        c.restore();
      } else { c.beginPath(); c.arc(b.x, b.y, b.size, 0, 7); c.fill(); }
    }
    function frame(ts) {
      raf = 0; drawing = true;
      const dt = last ? Math.min(.1, (ts - last) / 1000) : 1 / 60; last = ts;
      if (w !== innerWidth || h !== innerHeight) fit();
      emitters = emitters.filter(e => { e.age += dt; e.tick(dt, e.age); return e.age < e.life; });
      c.setTransform(ratio, 0, 0, ratio, 0, 0); c.clearRect(0, 0, w, h);
      // A shell that opens adds its sparks while this list is being walked, so they are collected in a fresh one.
      const current = bits; bits = [];
      const alive = current.filter(b => {
        if (b.once) { draw(b); return false; }
        b.age += dt;
        const drag = Math.exp(-(b.drag || 0) * dt);
        b.vx = b.vx * drag + (b.wind ? Math.sin(b.age * 1.6 + b.phase) * b.wind * dt : 0); b.vy = b.vy * drag + (b.g || 0) * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.turn = (b.turn || 0) + (b.spin || 0) * dt;
        b.step?.(b, dt);
        if (b.age >= b.life) { b.end?.(b); return false; }
        draw(b); return true;
      });
      bits = alive.concat(bits); drawing = false;
      c.globalAlpha = 1;
      if (bits.length || emitters.length) raf = requestAnimationFrame(frame);
      else { canvas.hidden = true; last = 0; }
    }
    function wake() { if (raf || drawing) return; if (canvas.hidden) { canvas.hidden = false; fit(); } last = 0; raf = requestAnimationFrame(frame); }
    const add = b => { if (bits.length < 1400) bits.push({age: 0, phase: Math.random() * 7, ...b}); wake(); };
    const emit = (life, tick, id) => { emitters.push({age: 0, life, tick, id}); wake(); };
    function burst(x, y, {count = 26, colors = FIRE[0], speed = 170, size = 4, shapes = ['star', 'dot'], g = 150, life = 1.3, up = 0} = {}) {
      for (let i = 0; i < count; i++) {
        const a = rand(0, 6.283), v = speed * rand(.35, 1);
        add({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, g, drag: 1.7, life: life * rand(.7, 1.15), size: size * rand(.6, 1.3), color: pick(colors), shape: pick(shapes), spin: rand(-6, 6), flip: rand(2, 7)});
      }
    }
    // A shell opens as a ring with a paler core, the way real ones do.
    function shell(x, y, colors, big, boom) {
      const n = big ? 74 : 46, speed = big ? 300 : 215, kind = pick(['ring', 'willow', 'heart', 'ring']);
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.283, inner = i % 3 === 0;
        let vx = Math.cos(a), vy = Math.sin(a);
        if (kind === 'heart') { vx = 16 * Math.sin(a) ** 3 / 15; vy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 15; }
        const v = speed * (inner ? .55 : 1) * rand(.94, 1.04);
        add({x, y, vx: vx * v, vy: vy * v, g: kind === 'willow' ? 105 : 62, drag: kind === 'willow' ? 1.25 : 1.9, life: (kind === 'willow' ? 2.2 : 1.6) * rand(.8, 1.1), size: big ? 2.8 : 2.2, color: inner ? colors[1] : colors[0], shape: 'line', twinkle: i % 4 ? 0 : 26});
      }
      add({x, y, vx: 0, vy: 0, life: .24, size: big ? 34 : 22, color: '#fff', alpha: .5});
      boom?.();
    }
    function rocket(x, floor, top, big, boom) {
      const colors = pick(FIRE), time = rand(.75, 1.05);
      add({x, y: floor, vx: rand(-24, 24), vy: (top - floor) / time, life: time, size: 2.6, color: colors[1], shape: 'line', fade: 'in',
        step: (b, dt) => { if (Math.random() < dt * 42) add({x: b.x, y: b.y, vx: rand(-9, 9), vy: rand(10, 40), life: .42, size: 1.4, color: '#ffe3a6'}); },
        end: b => shell(b.x, b.y, colors, big, boom)});
    }
    return {
      add, emit, burst, rocket,
      sparks(x, y) {
        for (let i = 0; i < 5; i++) { const a = rand(0, 6.283), v = rand(40, 190); add({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 190, drag: 2.6, life: rand(.18, .5), size: rand(1, 2), color: pick(['#fff7d6', '#ffd36b', '#ffb04d', '#fff']), shape: 'line'}); }
        if (Math.random() < .16) add({x, y, vx: rand(-50, 50), vy: rand(-60, 10), g: 60, drag: 1.4, life: .7, size: rand(3.5, 6), color: '#ffe9a8', shape: 'star', spin: 4});
      },
      snow(seconds) {
        emit(seconds, dt => { if (Math.random() < dt * Math.min(30, w / 34)) add({x: rand(-30, w + 30), y: -8, vx: rand(-14, 10), vy: rand(38, 86), wind: 34, life: h / 40, size: rand(1.4, 3.8), color: '#fff', alpha: rand(.55, .95), fade: 'in'}); });
      },
      rain(seconds, shape, colors, rate = 30) {
        emit(seconds, dt => { if (Math.random() < dt * rate) add({x: rand(0, w), y: -14, vx: rand(-20, 20), vy: rand(90, 170), wind: 50, life: h / 105, size: rand(3.5, 8), color: pick(colors), shape: pick([].concat(shape)), spin: rand(-3, 3), flip: rand(1, 4), fade: 'in'}); });
      },
      // Light sticks swaying along the floor. They keep the beat of the concert loop.
      crowd(seconds, floor, beat) {
        const sticks = [], gap = w < 720 ? 27 : 38;
        for (let x = gap / 2; x < w; x += gap) sticks.push({x: x + rand(-6, 6), y: floor - rand(2, 16), color: pick(FIRE)[0], late: rand(0, .16), long: rand(26, 40)});
        emit(seconds, (dt, age) => {
          const show = Math.min(1, age * 1.6) * Math.min(1, (seconds - age) * 1.4);
          for (const s of sticks) {
            const a = Math.sin((age - s.late) * Math.PI / beat) * .42, x2 = s.x + Math.sin(a) * s.long, y2 = s.y - Math.cos(a) * s.long * show;
            add({x: x2, y: y2, vx: (x2 - s.x) / .045, vy: (y2 - s.y) / .045, life: 1, once: true, size: 5, color: s.color, shape: 'line', alpha: .9 * show, drag: 0});
            add({x: x2, y: y2, vx: 0, vy: 0, life: 1, once: true, size: 11, color: s.color, alpha: .2 * show});
          }
        });
      },
      dusk(on) { dusk.classList.toggle('is-on', !!on); },
      clear(all = true) { emitters = []; if (all) { bits = []; canvas.hidden = true; } dusk.classList.remove('is-on'); }
    };
  }

  const BUG = '<svg viewBox="0 0 48 48" aria-hidden="true"><g class="bug-legs" fill="none" stroke="#3b2c4a" stroke-width="2.6" stroke-linecap="round"><path d="M14 20L5 15M12 27H3M14 34L6 40M34 20L43 15M36 27H45M34 34L42 40"/></g><path d="M19 12Q17 5 12 5M29 12Q31 5 36 5" fill="none" stroke="#3b2c4a" stroke-width="2.4" stroke-linecap="round"/><ellipse class="bug-body" cx="24" cy="27" rx="13" ry="15"/><circle cx="24" cy="14" r="7.500" fill="#3b2c4a"/><path d="M24 14V41" stroke="#3b2c4a" stroke-width="2"/><g fill="#3b2c4a"><circle cx="18" cy="24" r="2.600"/><circle cx="30" cy="24" r="2.600"/><circle cx="18" cy="33" r="2.200"/><circle cx="30" cy="33" r="2.200"/></g><g fill="#fff"><circle cx="21" cy="13" r="1.900"/><circle cx="27" cy="13" r="1.900"/></g></svg>';
  const SNOWMAN = `<svg viewBox="0 0 120 150" aria-hidden="true"><ellipse cx="60" cy="144" rx="46" ry="6" fill="#33456b" opacity=".16"/>
    <g class="sm-base"><circle cx="60" cy="106" r="38" fill="#fff" stroke="#b7cbe4" stroke-width="2.500"/><path d="M34 122Q46 140 74 136" fill="none" stroke="#dbe7f5" stroke-width="6" stroke-linecap="round"/><g fill="#5b4a6e"><circle cx="60" cy="96" r="3"/><circle cx="60" cy="109" r="3"/><circle cx="60" cy="122" r="3"/></g></g>
    <g class="sm-head"><circle cx="60" cy="50" r="27" fill="#fff" stroke="#b7cbe4" stroke-width="2.500"/><path d="M36 30L33 8L51 22M84 30L87 8L69 22" fill="#fff" stroke="#b7cbe4" stroke-width="2.500" stroke-linejoin="round"/><path d="M39 24L38 15L46 21M81 24L82 15L74 21" fill="#ffc2d6"/></g>
    <g class="sm-face"><circle cx="51" cy="47" r="3.200" fill="#4a3a55"/><circle cx="69" cy="47" r="3.200" fill="#4a3a55"/><path d="M60 52L75 57L60 58Z" fill="#ff9a4d" stroke="#d9762b" stroke-width="1" stroke-linejoin="round"/><path d="M52 62Q60 68 68 62" fill="none" stroke="#4a3a55" stroke-width="2.200" stroke-linecap="round"/><g fill="#ffb3cb" opacity=".8"><ellipse cx="44" cy="56" rx="4.500" ry="2.800"/><ellipse cx="78" cy="56" rx="4.500" ry="2.800"/></g></g>
    <g class="sm-wear"><path d="M36 70Q60 84 84 70L86 80Q60 94 34 80Z" fill="#e2454b"/><path d="M74 78L84 76L89 108L78 110Z" fill="#c93840"/><path d="M80 86l8-1M81 95l8-1" stroke="#fff" stroke-width="2.500"/><path d="M24 98L6 82M10 86L4 90M96 98L114 80M110 84L117 87" stroke="#8a6248" stroke-width="3.500" stroke-linecap="round" fill="none"/></g></svg>`;
  const HOLO_CAT = '<div class="yk-holo"><i></i><i></i><i></i><i></i><i></i></div>';
  const HAT = '<svg class="yk-hat" viewBox="0 0 90 70" aria-hidden="true"><ellipse cx="45" cy="63" rx="36" ry="5" fill="#2b1d3c" opacity=".2"/><path d="M18 16Q45 26 72 16L66 58Q45 66 24 58Z" fill="#2f2949" stroke="#171326" stroke-width="2"/><path d="M20 27Q45 37 70 27L68.500 38Q45 48 21.500 38Z" fill="#c33850"/><ellipse cx="45" cy="15" rx="42" ry="9" fill="#3d3560" stroke="#171326" stroke-width="2"/><ellipse cx="45" cy="14" rx="27" ry="5.500" fill="#120e20"/></svg>';
  const JAR = '<svg class="yk-jar" viewBox="0 0 60 66" aria-hidden="true"><path d="M30 36L46 8" stroke="#ff9fbd" stroke-width="4" stroke-linecap="round"/><circle cx="49" cy="6" r="7" fill="#dff6ff" fill-opacity=".6" stroke="#ff86ab" stroke-width="3.500"/><path d="M12 26H44V56Q44 62 38 62H18Q12 62 12 56Z" fill="#dff6ff" stroke="#7fb4d8" stroke-width="2.500"/><path d="M14 40H42V55Q42 60 37 60H19Q14 60 14 55Z" fill="#a7dcf7"/><rect x="9" y="20" width="38" height="8" rx="3" fill="#c6b1ff" stroke="#8b70d6" stroke-width="2"/></svg>';
  const POT = '<svg class="yk-pot" viewBox="0 0 50 90" aria-hidden="true"><path d="M25 62V14" stroke="#8b7d85" stroke-width="3" stroke-linecap="round"/><path d="M25 66V52" stroke="#e2454b" stroke-width="5" stroke-linecap="round"/><path d="M8 62H42L38 86H12Z" fill="#6f7fc0" stroke="#3f4b86" stroke-width="2.500" stroke-linejoin="round"/><ellipse cx="25" cy="62" rx="17" ry="4.500" fill="#e9d3ae" stroke="#3f4b86" stroke-width="2"/></svg>';

  window.YukiActs = ctx => {
    let sky = null, snowman = null, snowTimer = 0, field = null, live = null, bubbles = 0, popped = 0;
    const air = () => sky ||= createSky();
    const cat = () => ctx.form() === 'cat';
    const T = (key, vars = {}) => ctx.line(key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
    const noise = kind => { if (ctx.sound()) window.YukiProps.sound.effect(kind); };
    // A point in the 444-unit stage, in page coordinates.
    const page = (px, py) => { const p = ctx.at(); return [p.x + p.dir * px * p.H / 444, p.y - p.H + py * p.H / 444]; };
    const boom = () => noise('boom');

    function bubble(x, y, away) {
      if (bubbles > 26) return;
      bubbles++;
      const el = document.createElement('span'), size = rand(16, 44);
      el.className = 'yk-bubble'; el.style.width = el.style.height = `${size}px`;
      el.style.left = `${x - size / 2}px`; el.style.top = `${y - size / 2}px`;
      document.body.append(el);
      const p = ctx.at(), dx = away * rand(30, 190), dy = -rand(90, Math.max(130, Math.min(420, y - 30)));
      const move = el.animate([{transform: 'translate(0,0) scale(.2)', opacity: .2}, {transform: `translate(${dx * .3}px,${dy * .12}px) scale(1)`, opacity: 1, offset: .14},
        {transform: `translate(${dx * .8 + rand(-18, 18)}px,${dy * .6}px) scale(1.02)`, opacity: 1, offset: .62}, {transform: `translate(${clamp(dx, 20 - x, innerWidth - x - 20)}px,${dy}px) scale(.96)`, opacity: .85}],
      {duration: rand(4200, 7200), easing: 'cubic-bezier(.3,.5,.6,1)', fill: 'forwards'});
      let gone = false;
      const pop = by => {
        if (gone) return; gone = true; bubbles--;
        const r = el.getBoundingClientRect(); el.remove(); move.cancel();
        if (by) { popped++; noise('pop'); }
        air().burst(r.left + r.width / 2, r.top + r.height / 2, {count: by ? 9 : 5, colors: ['#bfeaff', '#ffd6ea', '#fff', '#cdb9ff'], speed: 80, size: 2.6, shapes: ['dot', 'star'], g: 60, life: .6});
      };
      move.onfinish = () => pop(false);
      el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pop(true); });
      if (matchMedia('(hover:hover)').matches) el.addEventListener('pointerenter', () => pop(true));
      return p;
    }

    /* ---------- snowman ---------- */
    function layout() {
      if (!snowman) return;
      const p = ctx.at(), w = Math.round(p.base * .62), h = w * 1.25;
      snowman.style.width = `${w}px`;
      snowman.style.left = `${clamp(snowman._x - w / 2, p.floor.left + 4, p.floor.right - w - 4)}px`;
      snowman.style.top = `${p.floor.y - h}px`;
    }
    function melt(now) {
      clearTimeout(snowTimer);
      const el = snowman; snowman = null; if (!el) return;
      if (now) { el.remove(); return; }
      el.classList.add('is-melting'); setTimeout(() => el.remove(), 2600);
    }

    /* ---------- bug hunt ---------- */
    function hunt(finish) {
      const time = 20, p = ctx.at();
      let left = time, score = 0, spawnAt = .35, raf = 0, last = 0, over = false;
      field = document.createElement('div');
      field.className = 'yuki-bugs'; field.setAttribute('role', 'group'); field.setAttribute('aria-label', ctx.copy('debugLabel'));
      field.innerHTML = `<div class="yk-hud"><b class="hud-score">0</b><span class="hud-time"><i></i></span><button type="button" class="hud-stop">${ctx.copy('stop')}</button></div>`;
      document.body.append(field);
      const hud = field.firstElementChild, scoreEl = hud.querySelector('.hud-score'), bar = hud.querySelector('.hud-time i');
      // Under the site's own top bar, where there is room for that.
      const bar0 = document.querySelector('.window-bar')?.getBoundingClientRect().bottom || p.ceiling;
      hud.style.top = `${p.floor.y < 420 ? 8 : Math.max(10, bar0 + 10)}px`;
      const end = quiet => {
        if (over) return; over = true;
        cancelAnimationFrame(raf); field?.remove(); field = null; live = null;
        if (!quiet) finish(score);
      };
      live = {end: () => end(true)};
      hud.querySelector('.hud-stop').addEventListener('click', () => end());
      field.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); end(); } });
      function spawn() {
        const at = ctx.at(), gold = Math.random() < .12, el = document.createElement('button');
        el.type = 'button'; el.className = `yk-bug${gold ? ' is-gold' : ''}`; el.innerHTML = BUG; el.setAttribute('aria-label', ctx.copy('bug'));
        const top = hud.getBoundingClientRect().bottom + 12, x0 = rand(at.floor.left + 14, at.floor.right - 62), y0 = rand(top, Math.max(top + 10, at.floor.y - 58));
        const a = rand(0, 6.283), far = rand(50, 130);
        const x1 = clamp(x0 + Math.cos(a) * far, at.floor.left + 8, at.floor.right - 56), y1 = clamp(y0 + Math.sin(a) * far, top, Math.max(top, at.floor.y - 50));
        const turn = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI + 90, stay = (gold ? 1150 : 1950) - (time - left) * 32;
        el.style.left = '0'; el.style.top = '0';
        const path = f => `translate(${x0 + (x1 - x0) * f}px,${y0 + (y1 - y0) * f}px) rotate(${turn}deg)`;
        const run = el.animate([{transform: `${path(0)} scale(0)`}, {transform: `${path(.12)} scale(1)`, offset: .14}, {transform: `${path(.9)} scale(1)`, offset: .86}, {transform: `${path(1)} scale(0)`}], {duration: stay, easing: 'linear', fill: 'both'});
        run.onfinish = () => el.remove();
        const hit = e => {
          e.preventDefault(); if (el.dataset.hit || over) return; el.dataset.hit = '1';
          score += gold ? 3 : 1; scoreEl.textContent = score; noise('catch');
          const r = el.getBoundingClientRect(); run.pause(); el.classList.add('is-hit'); setTimeout(() => el.remove(), 260);
          air().burst(r.left + r.width / 2, r.top + r.height / 2, {count: gold ? 22 : 11, colors: gold ? ['#ffd36b', '#fff2c4'] : ['#8ff0d2', '#fff', '#ff9ad8'], speed: 150, size: 4, shapes: ['star'], life: .7});
          ctx.cheer(r.left);
        };
        el.addEventListener('pointerdown', hit); el.addEventListener('click', hit);
        field.append(el);
      }
      const step = ts => {
        const dt = last ? Math.min(.1, (ts - last) / 1000) : 0; last = ts;
        left -= dt; bar.style.transform = `scaleX(${clamp(left / time, 0, 1)})`;
        if ((spawnAt -= dt) <= 0) { spawn(); spawnAt = .34 + .036 * left; }
        if (left <= 0) end(); else raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
      hud.querySelector('.hud-stop').focus({preventScroll: true});
    }

    /* ---------- what the pet file calls ---------- */
    const performs = ['musicbox', 'fireworks', 'magic', 'hologram', 'canon', 'concert'];
    const plays = ['bubbles', 'debug', 'sparkler', 'snowman'];
    const LEN = {fireworks: 10.4, magic: 7.6, hologram: 7.8};
    const catBeat = () => { let i = 0; const next = () => { ctx.catPose(['happy', 'sit', 'happy', 'swipe'][i++ % 4]); }; next(); for (let t = 900; t < 14000; t += 900) ctx.later(t, () => ctx.busy() && next()); };

    function perform(kind, done) {
      const music = window.YukiProps.sound;
      let length = LEN[kind] || 6;
      const song = ['fireworks', 'magic'].includes(kind) ? null : ctx.song(kind, (_, i) => { if (i % 3 === 0) ctx.puff('note', 1); if (kind === 'concert' && i % 6 === 0) ctx.puff('star', 1, 1.2); });
      if (song && !LEN[kind]) length = song.duration + .62;
      if (cat()) {
        const prop = {musicbox: '', magic: HAT, hologram: HOLO_CAT}[kind];
        if (kind === 'musicbox') ctx.props(`<svg class="yk-boxcat" viewBox="-206 302 130 140" aria-hidden="true">${window.YukiStage.musicBox}</svg>`);
        else if (prop) ctx.props(prop);
        if (kind === 'magic') {
          ctx.catPose('crouch');
          for (const at of [900, 1500, 2100]) ctx.later(at, () => { ctx.catPose('swipe'); ctx.later(260, () => ctx.catPose('crouch')); });
        } else catBeat();
      } else ctx.stage(kind === 'canon' ? 'violin' : kind, song?.score || [], {
        burst: (x, y, n) => trickBurst(...page(x, y), n)
      });
      if (kind === 'magic' && cat()) for (const [n, at] of [[1, 2700], [2, 4100], [3, 5400]]) ctx.later(at, () => { ctx.catPose(n === 3 ? 'happy' : 'belly'); const p = ctx.at(); trickBurst(p.x + p.dir * p.W * .62, p.y - p.base * .24, n); });
      if (kind === 'canon') air().snow(length);
      if (kind === 'concert') {
        const p = ctx.at();
        air().dusk(true); air().crowd(length, p.floor.y, .8);
        ctx.pet.classList.add('is-concert');
        ctx.later((length - 1.1) * 1000, () => { air().rain(1.2, ['star', 'heart', 'petal'], ['#ffd36b', '#ff9ad8', '#8fe0ff', '#c9b6ff'], 90); });
      }
      if (kind === 'fireworks') {
        air().dusk(true);
        for (let t = 500; t < 9300; t += t < 6200 ? 680 : 250) ctx.later(t, () => {
          const p = ctx.at(), big = t > 6200 && Math.random() < .5;
          air().rocket(rand(innerWidth * .08, innerWidth * .92), p.floor.y - 4, rand(innerHeight * .1, Math.max(innerHeight * .16, p.floor.y * .52)), big, boom);
        });
      }
      ctx.later(length * 1000, () => { air().clear(false); ctx.pet.classList.remove('is-concert'); done(); });
      return music && length;
    }
    function trickBurst(x, y, n) {
      noise('chime');
      const sets = [{colors: ['#ffd36b', '#fff2c4', '#ff9ad8'], shapes: ['star']}, {colors: ['#fff', '#fffaf0'], shapes: ['card'], size: 9}, {colors: ['#ff9fbd', '#ff7ab8', '#c9b6ff', '#fff'], shapes: ['heart', 'petal', 'star']}];
      air().burst(x, y, {count: [30, 16, 46][n - 1], speed: 260, size: 6, g: 210, up: 170, life: 2, ...sets[n - 1]});
    }

    function play(kind, finish) {
      if (kind === 'debug') { hunt(finish); return; }
      if (kind === 'bubbles') {
        popped = 0; let last = 0;
        const blow = (x, y) => { if (performance.now() - last < 210) return; last = performance.now(); bubble(x, y, -ctx.at().dir); };
        if (cat()) {
          ctx.props(JAR); ctx.catPose('sit');
          for (let t = 300; t < 7600; t += 260) ctx.later(t, () => { const p = ctx.at(); bubble(p.x + p.dir * p.W * .78, p.y - p.base * .36, pick([-1, 1, p.dir])); });
          for (let t = 1200; t < 7400; t += 1300) { ctx.later(t, () => ctx.catPose('swipe')); ctx.later(t + 420, () => ctx.catPose('sit')); }
        } else ctx.stage('bubbles', [], {tip: (x, y) => blow(...page(x, y))});
        ctx.later(8400, () => ctx.release('happy'));
        ctx.later(12600, () => finish(popped));
        return;
      }
      if (kind === 'sparkler') {
        air().dusk(true);
        if (cat()) {
          ctx.props(POT); ctx.catPose('sit');
          for (let t = 500; t < 7600; t += 40) ctx.later(t, () => { const p = ctx.at(), burn = (t - 500) / 7100; air().sparks(p.x + p.dir * p.W * .72, p.y - p.base * (.5 - .27 * burn)); });
          ctx.later(3000, () => ctx.catPose('happy')); ctx.later(5200, () => ctx.catPose('sit'));
        } else ctx.stage('sparkler', [], {tip: (x, y) => air().sparks(...page(x, y))});
        ctx.later(8600, () => { air().dusk(false); finish(); });
        return;
      }
      if (kind === 'snowman') {
        melt(true);
        const p = ctx.at(), side = p.x > (p.floor.left + p.floor.right) / 2 ? -1 : 1;
        ctx.face(side);
        snowman = document.createElement('div');
        snowman.className = 'yuki-snowman'; snowman.setAttribute('aria-hidden', 'true'); snowman.innerHTML = SNOWMAN;
        snowman._x = p.x + side * (p.W * (cat() ? .62 : .8) + p.base * .36); snowman.style.setProperty('--from', `${-side * 70}px`);
        document.body.append(snowman); layout();
        air().snow(7);
        const mine = snowman, stepTo = (at, cls, pose) => ctx.later(at, () => { mine.classList.add(cls); cat() ? ctx.catPose(pose) : ctx.pose(pose); ctx.puff('dust', 2); noise('pop'); });
        cat() ? ctx.catPose('crouch') : ctx.pose('crouch');
        stepTo(250, 'has-base', 'crouch'); stepTo(2100, 'has-head', 'happy'); stepTo(3700, 'has-face', 'crouch'); stepTo(5000, 'has-wear', 'happy');
        ctx.later(6400, () => { finish(); });
        snowTimer = setTimeout(() => melt(), 95000);
      }
    }
    // Interrupted: anything still in her hands goes, things already in the air finish on their own.
    function stop() {
      live?.end(); live = null;
      ctx.pet.classList.remove('is-concert');
      sky?.clear(false);
    }
    return {performs, plays, perform, play, stop, layout, sky: air, melt, hunting: () => !!field,
      celebrate(big) {
        const p = ctx.at(), y = p.y - p.H * .7;
        air().burst(p.x, y, {count: big ? 90 : 46, colors: ['#ffd36b', '#ff9ad8', '#8fe0ff', '#c9b6ff', '#fff'], speed: big ? 420 : 300, size: 6, shapes: ['star', 'petal', 'heart'], g: 220, up: 120, life: 2.2});
      },
      finale() {
        const s = air(); s.dusk(true); s.rain(9, ['star'], ['#fff', '#ffe9b0', '#cdb9ff', '#ffb8e2'], 46);
        for (let t = 300; t < 8200; t += 430) setTimeout(() => { if (ctx.motion()) { const p = ctx.at(); s.rocket(rand(innerWidth * .06, innerWidth * .94), p.floor.y - 4, rand(innerHeight * .08, innerHeight * .4), t > 5000, boom); } }, t);
        setTimeout(() => s.dusk(false), 9600);
      },
      hide() { sky?.clear(); melt(true); document.querySelectorAll('.yk-bubble').forEach(el => el.remove()); bubbles = 0; }
    };
  };
})();
