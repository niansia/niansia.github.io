/* Props and sounds for Yuki's actions (used by yuki-pet.js): a patting hand, snacks that get bitten, a school desk,
   a toy piano, a violin with its bow, a feather wand, and a tiny Web Audio synth for her performances.
   Everything is drawn as inline SVG in the page's palette; the melodies are public-domain tunes or written here. */
(() => {
  'use strict';
  let uid = 0;
  const P = {};

  // Palm facing down. The contact edge is the pad of the fingers at y=58.
  P.hand = () => `<svg class="yp-hand" viewBox="0 0 104 72" aria-hidden="true">
    <defs>
      <linearGradient id="yp-palm" x2=".2" y2="1"><stop stop-color="#fff4e5"/><stop offset=".68" stop-color="#ffdfcb"/><stop offset="1" stop-color="#ecb29f"/></linearGradient>
      <linearGradient id="yp-sleeve" x2=".8" y2="1"><stop stop-color="#eae3ff"/><stop offset="1" stop-color="#afa4d4"/></linearGradient>
    </defs>
    <g stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8">
      <path stroke="#996d70" fill="url(#yp-palm)" d="M83 40Q73 52 55 54L39 59Q30 62 30 55L18 60Q8 62 11 54Q4 55 5 49Q5 45 14 40L25 32Q15 36 15 30Q15 26 24 22L43 16Q53 13 66 17L79 18Z"/>
      <path stroke="#ca8981" fill="none" d="M11 54Q26 43 37 40M30 55Q37 48 48 46M25 32L35 28M45 20L54 20"/>
      <path fill="#fff4e5" d="M13 47L20 43L21 46L14 50ZM20 53L26 50L27 53L21 56Z" stroke="none"/>
      <path stroke="#77638a" fill="url(#yp-sleeve)" d="M67 14L97 4L101 39L78 48L66 40L62 21Z"/>
      <path stroke="#937da5" fill="#f8edff" d="M64 12L74 11L84 46L74 51Q59 31 64 12Z"/>
      <path fill="none" stroke="#9c8db9" d="M69 18L72 28M74 33L79 44M86 35L95 32"/>
      <path fill="#ffe691" stroke="#a87669" d="M89 13L92 18L97 19L93 23L94 28L89 25L84 28L85 23L81 19L87 18Z"/>
    </g></svg>`;

  /* Snacks. A mask gets a "bite" circle added per bite, so the snack really disappears from the mouth side. */
  const FOOD = {
    fish: '<path d="M4 22c8-12 26-14 38-4l10-7v22l-10-7c-12 10-30 8-38-4z" fill="#f0a35e"/><path d="M18 14c4 4 4 12 0 16M26 13c4 5 4 13 0 18" stroke="#fff" stroke-opacity=".55" stroke-width="2" fill="none"/><circle cx="12" cy="20" r="2.2" fill="#3a2630"/>',
    taiyaki: '<path d="M4 22c6-11 22-15 34-9l12-7-2 14 4 6-14 2c-10 8-28 8-34-6z" fill="#d9924a" stroke="#a8652b" stroke-width="1.5"/><path d="M14 18l4 4-4 4M22 16l4 5-4 5M30 16l4 5-4 5" stroke="#a8652b" stroke-width="1.4" fill="none"/><circle cx="10" cy="20" r="2" fill="#5a3314"/>',
    cake: '<path d="M6 30l40-16v16z" fill="#fff4e8" stroke="#e6c4a8" stroke-width="1.5"/><path d="M6 30l40-16v5L6 35z" fill="#f7b8c8"/><path d="M6 35v4h40V19z" fill="#fde9d4" stroke="#e6c4a8" stroke-width="1.5"/><path d="M8 34l38-15" stroke="#f08aa6" stroke-width="2.4"/><path d="M34 12c0-4 4-7 7-5 3-2 7 1 6 5-1 5-6 7-7 7s-6-2-6-7z" fill="#e8384f"/><path d="M40 7l1-4 3 2" stroke="#4e8f4a" stroke-width="1.6" fill="none"/>',
  };
  // The later snacks are drawn in yuki-atelier.js. A cup or a bowl is emptied rather than bitten.
  Object.assign(FOOD, window.YukiAtelier?.foods);
  P.isCup = kind => !!window.YukiAtelier?.cups.includes(kind);
  P.food = kind => {
    const id = `ypb${++uid}`;
    return `<svg class="yp-food" viewBox="0 0 56 44" data-kind="${kind}" aria-hidden="true"><defs><mask id="${id}"><rect width="56" height="44" fill="#fff"/><g class="yp-bites"></g></mask></defs><g mask="url(#${id})">${FOOD[kind] || FOOD.fish}</g></svg>`;
  };
  // Bites eat from the left end (her mouth side) inwards.
  P.bite = (svg, n) => {
    const g = svg.querySelector('.yp-bites'), fill = svg.querySelector('.yp-fill');
    if (fill) { fill.setAttribute('transform', `translate(0 ${9 * (n + 1)})`); return; }
    const at = [[8, 18], [20, 22], [32, 20]][n] || [44, 22];
    g.insertAdjacentHTML('beforeend', `<circle cx="${at[0]}" cy="${at[1] - 6}" r="9"/><circle cx="${at[0] + 3}" cy="${at[1] + 8}" r="8"/><circle cx="${at[0] - 4}" cy="${at[1] + 2}" r="9"/>`);
  };

  // Desk surface at y=266..310 in the 444-unit performance rig.
  P.desk = () => `<g class="yp-desk">
    <defs>
      <linearGradient id="yp-oak" x2=".25" y2="1"><stop stop-color="#ffdfb7"/><stop offset="1" stop-color="#e7ac80"/></linearGradient>
      <linearGradient id="yp-panel" x2=".4" y2="1"><stop stop-color="#877c9a"/><stop offset="1" stop-color="#696782"/></linearGradient>
    </defs>
    <g stroke="#70617a" stroke-width="2.5" stroke-linejoin="round">
      <path d="M-140 317H-115L-124 442H-141ZM140 317H115L124 442H141Z" fill="#938aa6"/>
      <path d="M-142 434H-123V442H-142ZM123 434H142V442H123Z" fill="#544962"/>
      <rect x="-148" y="309" width="296" height="85" rx="7" fill="url(#yp-panel)"/>
      <path d="M-145 343H145" stroke="#cdc4df"/>
      <path d="M-36 351h72q0 12-10 12h-52q-10 0-10-12" fill="#dac5b6"/>
      <path d="M-91 369q-12-16-19-5t19 19q25-17 18-20t-18 6" fill="#f9c2d2" stroke="#fbe1df"/>
      <path d="M-174 309L-149 267Q-147 263-140 263H140Q147 263 149 267L174 309V321Q174 326 168 326H-168Q-174 326-174 321Z" fill="url(#yp-oak)" stroke="#975f5d"/>
      <path d="M-172 310H172V318Q172 324 166 324H-166Q-172 324-172 318Z" fill="#c88566" stroke="#935755"/>
      <path d="M-167 309H167M-130 269H129" stroke="#ffe9bc"/>
      <path d="M-109 299H-68M78 302H116" stroke="#d09270"/>
      <g transform="translate(-121 283) rotate(-10)">
        <path d="M-32 10L-17-12H27L17 12Z" fill="#fff4da" stroke="#995c6d"/>
        <path d="M-31 5L-17-15L28-12L16 8Z" fill="#d7c9f5" stroke="#957d9d"/>
        <path d="M-5-7L11-6M-9-2L8-1" stroke="#fff"/>
        <path d="M-12 11L23 5" stroke="#a37548" stroke-width="5"/>
        <path d="M-12 10L24 4" stroke="#ffdb75" stroke-width="3"/>
      </g>
      <g transform="translate(113 284)">
        <ellipse rx="26" ry="6" fill="#ac786c" opacity=".38" stroke="none"/>
        <path d="M14-22Q35-28 28-13Q25-7 15-7" stroke="#fff4da" fill="none" stroke-width="6"/>
        <path d="M-19-30L-15-4Q0 4 15-4L19-30Z" fill="#fff1e7" stroke="#966876"/>
        <ellipse cy="-30" rx="19" ry="6" fill="#ad6a4d" stroke="#fff4e1" stroke-width="4"/>
        <path d="M0-13Q-12-24-10-15Q-9-11 0-7Q10-11 10-16Q8-22 0-13" fill="#efa2b1" stroke="none"/>
      </g>
    </g>
    <ellipse class="desk-shade" cy="294" rx="80" ry="13" fill="#8c5375" opacity=".22"/>
  </g>`;

  const KEYS = 8;
  P.feather = () => `<g class="yp-feather"><path d="M0 0c-6 4-10 12-8 22 6-4 10-12 8-22z" fill="var(--accent-2,#c9578b)"/><path d="M0 0c6 4 10 12 8 22-6-4-10-12-8-22z" fill="var(--accent,#b8406f)" opacity=".85"/><path d="M0 0v24" stroke="#fff" stroke-width="1"/><circle cx="0" cy="0" r="2.4" fill="#ffd36e"/></g>`;
  P.yarn = () => `<svg class="yp-yarn" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="var(--accent-2,#c9578b)"/><path d="M3 9q9 1 13 12M2 14q9-3 15-12M8 2q6 6 5 20" stroke="#fff" stroke-opacity=".6" stroke-width="1.3" fill="none"/></svg>`;

  /* ---------- a very small synth ---------- */
  let ctx = null, master = null;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = .16; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(kind, midi, t, dur, bus, upstroke = false) {
    const c = ctx, out = c.createGain(); out.connect(bus);
    if (kind === 'guitar') {
      // A short downward sweep through the strings, with quicker decay on
      // higher harmonics and a little detuning between the string pairs.
      for (const [i, interval] of [0, 7, 12, 16].entries()) {
        const o = c.createOscillator(), g = c.createGain(), start = t + (upstroke ? 3-i : i) * .012;
        o.type = i ? 'triangle' : 'sine'; o.frequency.value = hz(midi + interval) * (1 + i * .0008);
        g.gain.setValueAtTime(0, start);
        g.gain.linearRampToValueAtTime(.52 / (1 + i * .45), start + .005);
        g.gain.exponentialRampToValueAtTime(.001, start + dur + .46 - .065*i);
        o.connect(g).connect(out); o.start(start); o.stop(start + dur + .5);
      }
    } else if (kind === 'piano') {
      [[1, 'triangle', .9], [2, 'sine', .25], [3, 'sine', .08]].forEach(([mul, type, amp]) => {
        const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = hz(midi) * mul;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + Math.max(.5, dur * 2.4));
        o.connect(g).connect(out); o.start(t); o.stop(t + dur * 2.6 + .1);
      });
    } else if (kind === 'violin') {
      const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), depth = c.createGain();
      o.type = 'sawtooth'; o.frequency.value = hz(midi); f.type = 'lowpass'; f.frequency.value = 2300; f.Q.value = .8;
      lfo.frequency.value = 5.6; depth.gain.value = hz(midi) * .006; lfo.connect(depth).connect(o.frequency);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34, t + .09); g.gain.setValueAtTime(.3, t + dur - .07); g.gain.linearRampToValueAtTime(0, t + dur + .05);
      o.connect(f).connect(g).connect(out); o.start(t); lfo.start(t + .12); o.stop(t + dur + .1); lfo.stop(t + dur + .1);
    } else if (kind === 'bell') {  // a music-box comb: bright, with an inharmonic ping that dies first
      [[1, .55, 1.5], [2.01, .2, .8], [4.17, .12, .35]].forEach(([mul, amp, ring]) => {
        const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = hz(midi) * mul;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + .004); g.gain.exponentialRampToValueAtTime(.001, t + ring);
        o.connect(g).connect(out); o.start(t); o.stop(t + ring + .05);
      });
    } else {  // chiptune lead or bass
      const o = c.createOscillator(), g = c.createGain(); o.type = kind === 'bass' ? 'triangle' : 'square'; o.frequency.value = hz(midi);
      const amp = kind === 'bass' ? .5 : .16;
      g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(.001, t + dur * .95);
      o.connect(g).connect(out); o.start(t); o.stop(t + dur);
    }
  }
  function tick(t, bus) {  // a soft hat for the dance beat
    const c = ctx, len = .05, buf = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'highpass'; f.frequency.value = 6000; g.gain.value = .25;
    s.connect(f).connect(g).connect(bus); s.start(t);
  }
  // [midi, beats]; public domain: Twinkle Twinkle Little Star (piano), Ode to Joy (violin). The dance loop is original.
  const SONGS = {
    guitar: {beat: .36, notes: [[48,2],[48,1],[55,1],[53,2],[53,1],[55,1],[48,1],[48,1],[53,1],[55,1],[48,3]]},
    piano: {beat: .34, notes: [[60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2], [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2]]},
    violin: {beat: .36, notes: [[64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1], [60, 1], [60, 1], [62, 1], [64, 1], [64, 1.5], [62, .5], [62, 2]]},
    dance: {beat: .2, notes: [[72, 1], [76, 1], [79, 1], [76, 1], [74, 1], [77, 1], [81, 2], [79, 1], [76, 1], [72, 1], [74, 1], [76, 2], [72, 2], [79, 1], [81, 1], [79, 1], [76, 1], [77, 1], [74, 1], [72, 4]]},
    // Für Elise (Beethoven) and the Canon (Pachelbel) are public domain; the terminal and concert loops are written here.
    musicbox: {voice: 'bell', beat: .23, notes: [[76, 1], [75, 1], [76, 1], [75, 1], [76, 1], [71, 1], [74, 1], [72, 1], [69, 3], [60, 1], [64, 1], [69, 1], [71, 3], [64, 1], [68, 1], [71, 1], [72, 3], [64, 1],
      [76, 1], [75, 1], [76, 1], [75, 1], [76, 1], [71, 1], [74, 1], [72, 1], [69, 3], [60, 1], [64, 1], [69, 1], [71, 3], [64, 1], [72, 1], [71, 1], [69, 5]]},
    canon: {voice: 'violin', beat: .31, notes: [[76, 2], [74, 2], [72, 2], [71, 2], [69, 2], [67, 2], [69, 2], [71, 2], [72, 1], [76, 1], [79, 1], [77, 1], [76, 1], [72, 1], [76, 1], [74, 1], [72, 1], [69, 1], [72, 1], [67, 1], [65, 1], [69, 1], [67, 1], [65, 1], [64, 4]]},
    hologram: {voice: 'lead', beat: .17, notes: [[60, 1], [67, 1], [72, 1], [67, 1], [63, 1], [70, 1], [75, 1], [70, 1], [58, 1], [65, 1], [70, 1], [65, 1], [60, 1], [67, 1], [72, 1], [79, 1], [60, 1], [67, 1], [72, 1], [67, 1], [63, 1], [70, 1], [75, 1], [70, 1], [65, 1], [70, 1], [74, 1], [77, 1], [72, 4]]},
    concert: {voice: 'lead', beat: .2, bass: true, notes: [[67, 1], [72, 1], [76, 2], [74, 1], [72, 1], [74, 2], [67, 1], [71, 1], [74, 2], [72, 1], [71, 1], [72, 2], [69, 1], [72, 1], [77, 2], [76, 1], [74, 1], [76, 2], [79, 2], [77, 1], [76, 1], [74, 3], [67, 1],
      [72, 1], [76, 1], [79, 2], [77, 1], [76, 1], [81, 2], [79, 1], [76, 1], [77, 2], [76, 1], [74, 1], [72, 5]]},
  };
  const PIANO_KEYS = {60: 0, 62: 1, 64: 2, 65: 3, 67: 4, 69: 5, 71: 6, 72: 7};
  /* Plays a song (if sound is on) and calls onNote(midi, index, seconds-from-start) in time with it, sound or not. */
  function play(kind, {sound = true, onNote} = {}) {
    const song = SONGS[kind]; if (!song) return {stop() {}, duration: 0};
    // Include time to lift the arms. Audio, fingertips and particles share
    // the same downbeat, including the short breath at a phrase ending.
    const timers = [], score = [];
    const c = sound ? audio() : null, startedAt = performance.now();
    const t0 = c ? c.currentTime : 0;
    let at = .56;
    // All scheduled oscillators for this performance share a gain node, so
    // muting or interrupting it also silences notes scheduled in the future.
    const bus = c?.createGain();
    if (bus) bus.connect(master);
    song.notes.forEach(([m, beats], i) => {
      const voice = song.voice || (kind === 'dance' ? 'lead' : kind), strict = kind === 'dance' || song.bass || voice === 'lead';
      const phrasing = strict ? 1 : beats >= 2 ? 1.09 : [1.025, .986, .978, 1.011][i%4];
      const dur = beats * song.beat * phrasing;
      // Above the first position the tune carries on along the next string.
      score.push({midi: m, time: at, duration: dur, ...(kind === 'canon' && {stop: 60 + (m - 60) % 8})});
      if (c) {
        tone(voice, m, t0 + at, dur, bus, !!(i%2));
        if (kind === 'dance' || song.bass) { if (i % 2 === 0) tone('bass', m - 24, t0 + at, dur * 1.6, bus); tick(t0 + at, bus); }
      }
      const when = at; timers.push(setTimeout(() => onNote?.(m, i, when), when * 1000));
      at += dur;
    });
    function mute() {
      if (!bus) return;
      bus.gain.setTargetAtTime(0, c.currentTime, .008);
      setTimeout(() => bus.disconnect(), 65);
    }
    return {startedAt, duration: at, score, mute, stop() { timers.forEach(clearTimeout); mute(); }};
  }
  // One short noise or ping outside a tune: fireworks, bubbles, a caught bug.
  function effect(kind) {
    const c = audio(); if (!c) return;
    const t = c.currentTime + .01, out = c.createGain(); out.connect(master);
    if (kind === 'boom') {
      const len = .8, buf = c.createBuffer(1, c.sampleRate * len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
      const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = buf; f.type = 'lowpass'; f.frequency.value = 620; out.gain.value = .8;
      s.connect(f).connect(out); s.start(t);
      return;
    }
    const [from, to, len, amp] = {pop: [620, 1250, .09, .5], catch: [880, 1760, .12, .35], chime: [1320, 1980, .5, .35]}[kind] || [700, 900, .1, .3];
    const o = c.createOscillator(); o.type = kind === 'catch' ? 'square' : 'sine';
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    out.gain.setValueAtTime(amp, t); out.gain.exponentialRampToValueAtTime(.001, t + len * 1.6);
    o.connect(out); o.start(t); o.stop(t + len * 1.7);
  }
  P.sound = {play, effect, pianoKey: m => PIANO_KEYS[m] ?? (m % KEYS)};
  window.YukiProps = P;
})();
