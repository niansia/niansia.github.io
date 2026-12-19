// Original four-layer score. Audio stays in the page; no samples, trackers or microphone.
const layers = {keys: '琴聲', rain: '細雨', sea: '海浪', forest: '林間'};
const rate = 24000;

// Render one phrase off the main thread. Mix its decay back over the opening,
// so it can loop without depending on JavaScript timers in background tabs.
async function piano(ctx) {
  const beat = 0.9;
  const bars = [
    [38, 57, 61, 66, 73, 76], [45, 56, 61, 64, 71, 69], [42, 57, 61, 68, 68, 64],
    [40, 56, 59, 66, 66],     [38, 54, 57, 64, 69, 73], [37, 52, 56, 61, 71, 68],
    [35, 54, 57, 61, 66, 64], [40, 54, 59, 64, 68],     [38, 57, 61, 64, 76, 78],
    [45, 56, 61, 64, 76, 73], [47, 54, 57, 61, 71, 69], [42, 57, 61, 68, 73],
    [38, 54, 57, 64, 69, 66], [40, 56, 59, 66, 68, 71], [33, 52, 59, 61, 69, 64],
    [45, 52, 56, 61, 64]
  ];
  const frames = Math.round(rate * beat * 4 * bars.length);
  const render = new OfflineAudioContext(1, frames + 6 * rate, rate);
  const wave = render.createPeriodicWave(new Float32Array(6),
    new Float32Array([0, 1, 0.23, 0.1, 0.045, 0.015]));
  function note(key, at, level, hold) {
    const oscillator = render.createOscillator(), gain = render.createGain();
    oscillator.setPeriodicWave(wave);
    oscillator.frequency.value = 440 * 2 ** ((key - 69) / 12);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + 0.022);
    gain.gain.exponentialRampToValueAtTime(level * 0.34, at + 0.56);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + hold);
    gain.gain.linearRampToValueAtTime(0, at + hold + 0.05);
    oscillator.connect(gain).connect(render.destination);
    oscillator.start(at);
    oscillator.stop(at + hold + 0.06);
  }
  bars.forEach(([bass, a, b, c, melody, answer], index) => {
    const at = index * 4 * beat;
    note(bass, at, 0.17, 5.8);
    note(a, at + 0.44, 0.095, 4.6);
    note(b, at + 0.915, 0.087, 4.3);
    note(c, at + 1.37, 0.078, 4.1);
    if (index % 4 !== 3) note(b, at + 2.71, 0.06, 3.8);
    note(melody, at + [0.03, 0.49, 0.87, 0.01][index % 4], 0.135, 4.5);
    if (answer) note(answer, at + (index % 3 ? 2.25 : 1.81), 0.105, 3.8);
  });
  const samples = (await render.startRendering()).getChannelData(0);
  const phrase = ctx.createBuffer(1, frames, rate), data = phrase.getChannelData(0);
  data.set(samples.subarray(0, frames));
  for (let i = frames; i < samples.length; i++) data[i - frames] += samples[i];
  return phrase;
}

function ambience(ctx, name, output) {
  // Independent noise and slow tides keep the scenes moving even when combined.
  const length = {rain: 11, sea: 17, forest: 23}[name];
  const buffer = ctx.createBuffer(1, length * rate, rate), samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  function loop(audio, destination) {
    const source = ctx.createBufferSource();
    source.buffer = audio;
    source.loop = true;
    source.connect(destination);
    source.start();
  }
  function band(frequency, level, speed, amount) {
    const filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = 0.76;
    gain.gain.value = level;
    const tide = ctx.createOscillator(), depth = ctx.createGain();
    tide.frequency.value = speed;
    depth.gain.value = amount;
    tide.connect(depth).connect(gain.gain);
    tide.start();
    filter.connect(gain).connect(output);
    loop(buffer, filter);
  }
  if (name === 'sea') {
    band(215, 0.55, 0.109, 0.28);
    band(980, 0.23, 0.109, 0.2);
    band(3100, 0.054, 0.14, 0.04);
    return;
  }
  const forest = name === 'forest';
  if (forest) {
    band(350, 0.37, 0.058, 0.17);
    band(1600, 0.085, 0.101, 0.061);
  } else {
    band(710, 0.28, 0.083, 0.044);
    band(3400, 0.16, 0.061, 0.03);
  }

  // Distant birds in pairs, or brief water droplets over the continuous wash.
  const accents = ctx.createBuffer(1, (forest ? 41 : 13) * rate, rate);
  const sound = accents.getChannelData(0);
  function chirp(start, pitch, change, duration, volume) {
    const count = Math.floor(rate * duration), offset = Math.floor(start * rate);
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const phase = (pitch + change * t / 2) * (i / rate) * Math.PI * 2;
      sound[offset + i] += Math.sin(phase) * volume * Math.sin(Math.PI * t) ** 2;
    }
  }
  if (forest) {
    for (const at of [2, 9, 13.6, 24, 36.2]) {
      const pitch = 1620 + 480 * Math.random();
      chirp(at, pitch, 660, 0.19, 0.023);
      chirp(at + 0.26, pitch + 350, -240, 0.145, 0.016);
    }
  } else {
    for (let i = 0; i < 390; i++) {
      chirp(Math.random() * 12.98, 620 + Math.random() * 2450, 170, 0.018, 0.07 * Math.random());
    }
  }
  loop(accents, output);
}

// Build each layer only on first use. All loops share a clock and fade bus.
// Pausing suspends the entire graph, releasing the rendering workload.
function mixer(ctx, onState, onError) {
  const master = ctx.createGain(), buses = new Map();
  let stopAt, disposed = false;
  master.gain.value = 0;
  master.connect(ctx.destination);
  ctx.onstatechange = () => onState(ctx.state);
  function ramp(node, target, seconds = 0.04) {
    node.gain.setTargetAtTime(target, ctx.currentTime, seconds);
  }
  function add(name) {
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(master);
    buses.set(name, bus);
    if (name === 'keys') {
      piano(ctx).then(buffer => {
        if (disposed) return;
        const player = ctx.createBufferSource();
        player.buffer = buffer;
        player.loop = true;
        player.connect(bus);
        player.start();
      }).catch(() => {
        if (disposed) return;
        buses.delete(name);
        onError();
      });
    } else {
      ambience(ctx, name, bus);
    }
  }
  return {
    mix(active, level) {
      active.forEach(name => { if (!buses.has(name)) add(name); });
      buses.forEach((bus, name) => ramp(bus, active.has(name) ? 1 : 0, 0.17));
      ramp(master, level * 0.88 / Math.sqrt(Math.max(1, active.size)));
    },
    resume() {
      clearTimeout(stopAt);
      return ctx.resume();
    },
    stop(fade) {
      clearTimeout(stopAt);
      ramp(master, 0, fade ? 0.4 : 0.025);
      stopAt = setTimeout(() => ctx.suspend().catch(() => {}), fade ? 2400 : 160);
    },
    destroy() {
      disposed = true;
      clearTimeout(stopAt);
      ctx.onstatechange = null;
      ctx.close().catch(() => {});
      buses.clear();
    }
  };
}

const icons = {
  timer: 'M10 2h4m-2 0v3m7 0 1.5 1.5M12 9v4l3 2M20 13a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  target: 'M6 5h12a2 2 0 0 1 2 2v12H4V7a2 2 0 0 1 2-2Zm2-2v4m8-4v4M4 10h16m-12 4h3v2H8z',
  reset: 'M3 5v6h6M4 10a8.3 8.3 0 1 1 1.35 7',
  play: 'M7 4.5 19 12 7 19.5Z',
  pause: 'M6 5h4v14H6zm8 0h4v14h-4z',
  close: 'M6 6l12 12M6 18 18 6',
  headphones: 'M3 15v-3a9 9 0 0 1 18 0v3m-18-1a2 2 0 0 1 2-2h2v8H5a2 2 0 0 1-2-2zm18 0a2 2 0 0 0-2-2h-2v8h2a2 2 0 0 0 2-2Z',
  keys: 'M3 5h18v14H3zm6 0v14m6-14v14M8 5h2v8H8zm6 0h2v8h-2z',
  rain: 'M6 14a4 4 0 1 1 .6-8A6 6 0 0 1 18 8a3.3 3.3 0 1 1 0 6ZM8 17l-1 2m5-2-2 4m6-4-1 2',
  sea: 'M3 7q2.25-3.5 4.5 0t4.5 0 4.5 0T21 7M3 12q2.25-3.5 4.5 0t4.5 0 4.5 0 4.5 0M3 17q2.25-3.5 4.5 0t4.5 0 4.5 0 4.5 0',
  forest: 'M8 4 3 12h2l-3 5h12l-3-5h2zM8 17v4m7-4h7l-4-6h2l-5-9-2.6 4.7M16 17v3',
  volume: 'M3 9h4l5-4v14l-5-4H3ZM15 9q3 3 0 6m3-9q6 6 0 12',
  muted: 'M3 9h4l5-4v14l-5-4H3Zm13 0 5 6m-5 0 5-6'
};

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', icons[name]);
  if (name === 'play' || name === 'pause') path.setAttribute('fill', 'currentColor');
  svg.append(path);
  return svg;
}

function element(tag, className, ...children) {
  const el = document.createElement(tag);
  el.className = 'studio-' + className;
  el.append(...children);
  return el;
}

function label(el, text) {
  el.setAttribute('aria-label', text);
  el.title = text;
}

function button(className, title, action, ...children) {
  const el = element('button', className, ...children);
  el.type = 'button';
  label(el, title);
  el.addEventListener('click', action);
  return el;
}

export function createStudio(root, {onFinish, onClear} = {}) {
  let target = null, disposed = false;
  const pane = element('section', 'pane');
  pane.setAttribute('aria-label', '專注室');

  let minutes = 25, remaining = minutes * 60000, deadline = 0, timer;
  const duration = element('select', 'duration');
  label(duration, '專注時長');
  for (const n of [15, 25, 50, 90, 0]) {
    duration.add(new Option(n ? n + ' 分鐘' : '自訂', String(n)));
  }
  duration.value = String(minutes);
  const custom = element('input', 'custom');
  Object.assign(custom, {type: 'number', min: '1', max: '180', inputMode: 'numeric', required: true});
  label(custom, '自訂分鐘數，1 到 180');
  const customBox = element('label', 'custom-box', custom, ' 分');
  customBox.hidden = true;
  const heading = element('div', 'line', element('h2', 'heading', icon('timer'), '專注室'),
    customBox, duration);
  const task = element('span', 'task');
  const remove = button('icon', '解除行程連結', () => {
    clear();
    onClear?.();
    playTimer.focus();
  }, icon('close'));
  const link = element('div', 'link', icon('target'), task, remove);
  link.hidden = true;
  const clock = element('span', 'clock');
  clock.setAttribute('role', 'timer');
  const playTimer = button('primary', '', toggle);
  const resetTimer = button('icon', '重設計時器', reset, icon('reset'));
  const controls = element('div', 'controls', clock, resetTimer, playTimer);
  const progress = element('progress', 'progress');
  label(progress, '專注進度');
  const result = element('div', 'result');
  result.setAttribute('role', 'status');
  pane.append(heading, link, controls, progress, result);

  function drawTime() {
    const seconds = Math.ceil(remaining / 1000);
    const two = n => String(n).padStart(2, '0');
    clock.textContent = two(Math.floor(seconds / 60)) + ':' + two(seconds % 60);
    progress.max = minutes * 60000;
    progress.value = progress.max - remaining;
  }
  function timerState() {
    const partial = remaining && remaining < minutes * 60000;
    label(playTimer, deadline ? '暫停專注' : partial ? '繼續專注' : '開始專注');
    playTimer.replaceChildren(icon(deadline ? 'pause' : 'play'));
    duration.disabled = custom.disabled = !!(deadline || partial);
    drawTime();
  }
  function reset() {
    clearTimeout(timer);
    deadline = 0;
    remaining = minutes * 60000;
    result.textContent = '';
    timerState();
  }
  duration.addEventListener('change', () => {
    customBox.hidden = duration.value !== '0';
    if (customBox.hidden) minutes = Number(duration.value);
    else {
      custom.value = String(minutes);
      custom.focus();
      custom.select();
    }
    reset();
  });
  custom.addEventListener('input', () => {
    if (custom.validity.valid) {
      minutes = custom.valueAsNumber;
      reset();
    }
  });
  function tick() {
    clearTimeout(timer);
    if (disposed || !deadline) return;
    remaining = Math.max(0, Math.min(deadline - Date.now(), minutes * 60000));
    if (remaining) {
      drawTime();
      timer = setTimeout(tick, remaining % 1000 || 1000);
      return;
    }
    deadline = 0;
    timerState();
    result.textContent = '完成 ' + minutes + ' 分鐘，起身伸展一下吧。';
    if (fade.checked && playing) stopSound(true);
    onFinish?.(target, minutes);
  }
  function toggle() {
    if (disposed) return;
    if (deadline) {
      tick();
      if (!deadline) return;
      clearTimeout(timer);
      deadline = 0;
    } else {
      if (!customBox.hidden && !custom.reportValidity()) return;
      if (!remaining) reset();
      deadline = Date.now() + remaining;
      tick();
    }
    timerState();
  }

  let audio, playing = false, muted = false, attempt = 0;
  const active = new Set(['keys', 'rain']);
  const soundStatus = element('div', 'status');
  soundStatus.setAttribute('role', 'status');
  const playSound = button('listen', '', startOrPause);
  const title = element('h3', 'heading', icon('headphones'), '混音台');
  const tracks = element('div', 'tracks');
  tracks.setAttribute('role', 'group');
  tracks.setAttribute('aria-label', '可同時選擇多種聲音');
  const choices = Object.entries(layers).map(([name, text]) => {
    const choice = button('choice', text, () => {
      if (active.has(name)) active.delete(name);
      else active.add(name);
      if (!active.size && playing) stopSound(false);
      updateAudio();
    }, icon(name), text);
    tracks.append(choice);
    return [name, choice];
  });
  const mute = button('icon', '', () => {
    if (!Number(volume.value)) {
      volume.value = '38';
      muted = false;
    } else muted = !muted;
    updateAudio();
  });
  const volume = element('input', 'volume');
  Object.assign(volume, {type: 'range', min: '0', max: '100', value: '38'});
  label(volume, '音量');
  volume.addEventListener('input', () => {
    muted = false;
    updateAudio();
  });
  const fade = element('input', 'fade');
  Object.assign(fade, {type: 'checkbox', checked: true});
  const fadeLabel = element('label', 'fade-label', fade, '計時結束淡出');
  pane.append(element('div', 'mix', title, playSound), tracks,
    element('div', 'bar', mute, volume, fadeLabel), soundStatus);

  function updateAudio() {
    const level = muted ? 0 : Number(volume.value) / 100;
    label(mute, level ? '靜音' : '取消靜音');
    mute.replaceChildren(icon(level ? 'volume' : 'muted'));
    volume.setAttribute('aria-valuetext', Math.round(level * 100) + '%');
    choices.forEach(([name, choice]) => choice.setAttribute('aria-pressed', String(active.has(name))));
    playSound.disabled = !active.size;
    label(playSound, playing ? '暫停聲音' : '播放聲音');
    playSound.replaceChildren(icon(playing ? 'pause' : 'play'), playing ? '暫停' : '播放');
    playSound.classList.toggle('is-playing', playing);
    if (playing && audio) audio.mix(active, level);
    if (!active.size) soundStatus.textContent = '選擇一種或多種聲音再播放。';
    else soundStatus.textContent = '';
  }
  function stopSound(soft) {
    attempt++;
    playing = false;
    audio?.stop(soft);
    updateAudio();
  }
  function failed() {
    if (disposed) return;
    stopSound(false);
    audio?.destroy();
    audio = null;
    soundStatus.textContent = '無法播放，請檢查瀏覽器的音訊權限或換個聲音。';
  }
  async function startOrPause() {
    if (disposed) return;
    if (playing) return stopSound(false);
    if (typeof AudioContext !== 'function') {
      soundStatus.textContent = '這個瀏覽器不支援 Web Audio，無法播放。仍可使用專注計時。';
      return;
    }
    const id = ++attempt;
    try {
      if (!audio) {
        const ctx = new AudioContext();
        audio = mixer(ctx, state => {
          if (playing && (state === 'suspended' || state === 'interrupted')) {
            stopSound(false);
            soundStatus.textContent = '播放已中斷，按播放即可繼續。';
          }
        }, failed);
      }
      playing = true;
      const started = audio.resume();
      updateAudio();
      await started;
    } catch {
      if (id === attempt) failed();
    }
  }

  function clear() {
    target = null;
    task.textContent = '';
    task.removeAttribute('title');
    link.hidden = true;
  }
  document.addEventListener('visibilitychange', tick);
  root.replaceChildren(pane);
  timerState();
  updateAudio();
  return {
    // When locking on inactivity, detach the private target and its callbacks.
    // A running timer can finish without keeping access to the planner.
    detach(finish) {
      if(!deadline || disposed) return false;
      clear();
      onClear=undefined;
      onFinish=finish;
      pane.remove();
      return true;
    },
    focus(event) {
      if (disposed) return;
      if (!event) return clear();
      target = event;
      task.textContent = task.title = event.title;
      link.hidden = false;
    },
    clear,
    destroy() {
      disposed = true;
      attempt++;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
      audio?.destroy();
      audio = null;
      clear();
      pane.remove();
    }
  };
}
