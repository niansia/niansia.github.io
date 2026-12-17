/* Articulated upper-body performances. One unit = 1/444 of standing height.
   The sprite supplies the face, hair and legs. Each hand targets an actual
   contact point on a prop, with the elbow bending outwards in projection. */
(() => {
  'use strict';
  const PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const clamp = v => Math.max(0, Math.min(v, 1));
  const ease = v => { const t = clamp(v); return t*t*(3-2*t); };
  const mix = (a,b,t) => a + (b-a)*t;
  const point = (x,y) => ({x,y});
  const svg = (el, key, val) => el.setAttribute(key, val);
  const pos = (el,x,y,r=0) => svg(el,'transform',`translate(${x} ${y}) rotate(${r})`);
  const palette = ['#c4b6dd','#303450','#fff4e9','#fffaff','#fff8eb','#d9d1ff','#e4ddff','#a92841',
    '#f8f7ff','#362f42','#322e43','#ddc5b3','#afbfe9','#ac3047','#333654','#c8b8ef','#bebbec',
    '#f8f4ff','#bcaed7','#fff0db','#e8aeb6','#292745','#b3d3c3','#fff9ef'];
  const make = (n, render) => Array.from({length:n},(_,i)=>render(i)).join('');
  const skin = '#ffdfcd';
  function sleeves(outfit) {
    const num = parseInt(outfit,10) || 0;
    return {fabric:palette[num] || palette[0], width: num ? 22 : 34, bare:[3,4,7,10,17,20,23].includes(num)};
  }
  function armArt(side, style) {
    const segment = fore => {
      const uncovered = style.bare && fore;
      const w = uncovered ? 14 : style.width;
      return `<g class="limb" stroke-linecap="round" fill="none">
        <path stroke="#655171" stroke-width="${w+3}"/>
        <path stroke="${uncovered ? skin : style.fabric}" stroke-width="${w}"/>
        <path stroke="url(#ys-shading)" stroke-width="${w}"/>
        <path stroke="#fff" stroke-opacity=".14" stroke-width="${w*.31}"/>
      </g>`;
    };
    return `<g data-arm="${side}">${segment(false)}${segment(true)}
      <g class="y-elbow" fill="none" stroke="#3a2a5a" stroke-width="1.5" stroke-opacity=".23">
        ${style.bare ? '' : '<path d="M-9 -2Q-5 -6 8 -4M-3 2Q4 -1 9 2"/>'}
      </g>
      <g class="y-cuff" stroke="#514566" stroke-opacity=".62" stroke-width="1.4">
        ${style.bare ? '' : `<rect x="-12" y="-7" width="24" height="11" rx="4" fill="${style.fabric}"/><path d="M-9 -5h18" stroke="#fff" stroke-opacity=".35" fill="none"/>`}
      </g></g>`;
  }
  function handArt(side) {
    return `<g data-hand="${side}" fill="${skin}" stroke="#aa7168" stroke-width="1.4" stroke-linejoin="round">
      <path d="M-8 1Q-10 6 -8 13Q-5 18 5 15Q11 13 9 5L7 0Z"/>
      ${make(4,i=>`<rect x="${i*4-8}" y="9" width="4.8" height="${i===1?13:i===3?7:10}" rx="2.35"/>`)}
      <path d="M-6 3Q-13 4 -12 11Q-11 14 -8 11L-4 8" />
    </g>`;
  }
  function rig(root, side) {
    const arm = root.querySelector(`[data-arm="${side}"]`), hand = root.querySelector(`[data-hand="${side}"]`);
    const [upper,fore] = [...arm.querySelectorAll('.limb')].map(g => [...g.children]);
    const cuff = arm.querySelector('.y-cuff'), fold = arm.querySelector('.y-elbow');
    function segment(layers,a,b) {
      const d = `M${a.x} ${a.y} L${b.x} ${b.y}`;
      for (const el of layers) svg(el,'d',d);
    }
    return (tx,ty,angle,shoulderY=118) => {
      // Subtract the finger length first. Solve the projected two-link arm
      // with foreshortening when the wrist comes up in front of the chest.
      const r = angle*PI/180;
      const wrist = point(tx+sin(r)*19,ty-cos(r)*19);
      const shoulder = point(side*32, shoulderY);
      const dx = wrist.x-shoulder.x, dy = wrist.y-shoulder.y, d = Math.max(.1, Math.hypot(dx,dy));
      const bend = Math.sqrt(Math.max(0, 65*65-d*d/4));
      const elbow = point(shoulder.x+dx*.5+side*Math.min(28,bend*(.45+.55*Math.abs(dy)/d)),
        shoulder.y+dy*.5+bend*Math.max(mix(.8,.18,ease((dy-4)/30)),Math.abs(dx)/d));
      segment(upper, shoulder, elbow); segment(fore, elbow, wrist);
      const rotation = Math.atan2(elbow.x-wrist.x,wrist.y-elbow.y)*180/PI;
      pos(cuff, wrist.x, wrist.y, rotation);
      pos(fold, elbow.x, elbow.y, rotation);
      pos(hand, wrist.x, wrist.y, angle);

    };
  }
  const torso = `<g stroke="#807292" stroke-width="1.6">
    <path d="M-35 105 Q-15 98 0 113 Q20 103 34 104 L38 147 Q30 184 44 222 Q6 244 -45 222 Q-34 181 -40 146Z" fill="url(#ys-lilac)"/>
    <path d="M-26 106 L0 132 L26 106 Q0 118 -26 106Z" fill="#fff8fe"/>
    <path d="M0 132V232M-15 122L-18 157M14 122L16 153M-36 186L-17 168M35 186L17 168M-39 212Q-4 229 39 212M-33 203l15 7M32 203l-12 6" fill="none"/>
    <path d="M19 142l4-8 3 8 6 2-6 3-3 7-4-7-6-3Z" fill="#797096"/>
  </g>`;
  function piano() {
    return `<g class="keys">
      <path d="M-94 240L-83 440H-68L-62 256H62L68 440H83L94 240Z" fill="#44344b"/>
      <path d="M-95 186H95L114 235V252H-114V235Z" fill="#52364a" stroke="#3b2b40" stroke-width="3"/>
      <path d="M-95 186H95L114 235H-114Z" fill="#955169"/>
      <rect x="-109" y="238" width="218" height="6" rx="2" fill="#d8a37a"/>
      <rect x="-47" y="159" width="94" height="32" rx="3" fill="#533347"/>
      <path d="M-39 152Q-12 151 0 157Q12 151 39 152V184Q14 181 0 186Q-20 181 -39 184Z" fill="#fff6dc" stroke="#b5795e" stroke-width="2"/>
      <path d="M0 157V183M-33 160H-6M-33 167H-7M-33 173H-6M6 160H34M6 167H34M6 173H34" fill="none" stroke="#7b6477" stroke-width="2"/>
      ${make(8,i=>`<rect class="yp-key" x="${-84+i*21}" y="195" width="20" height="39" rx="2" fill="#fff9ed" stroke="#453147" stroke-width="1.5"/>`)}
      ${[1,2,4,5,6].map(i=>`<rect x="${-90+i*21}" y="195" width="12" height="22" rx="2" fill="#241e34"/>`).join('')}
    </g>`;
  }
  const violin = `<g transform="translate(-30,120) rotate(-9)">
    <path d="M-46 0C-48 -25 -31 -32 -14 -23Q-5 -13 4 -19C23 -34 38 -20 38 0C38 21 22 29 5 19Q-5 13 -14 23C-34 35 -48 21 -46 0Z" fill="url(#ys-wood)" stroke="#703826" stroke-width="3"/>
    <path d="M-41 0H-19M-8 -12L4 -13M-8 12L4 13" stroke="#4c2530" stroke-width="5"/>
    <path d="M8 0H106" stroke="#3b2731" stroke-width="11"/>
    <circle cx="109" cy="0" r="8" fill="#904431" stroke="#542735" stroke-width="3"/>
    <path d="M-22 -2H105M-22 2H105" stroke="#ffdc9f" stroke-width="1.5"/>
    <path d="M-1 -10V10" stroke="#ffe599" stroke-width="4"/>
  </g>`;
  const bow = `<g class="y-bow"><path d="M0 0V-144" stroke="#4d2730" stroke-width="5"/><path d="M6 0V-142" stroke="#e7bb94" stroke-width="3"/>
    <path d="M-4 4H9V-10H-4Z" fill="#342638"/></g>`;
  function guitar() {
    return `<g transform="translate(-16 175) rotate(-20)">
      <path d="M-68 0C-70 -45 -35 -62 -8 -42C13 -26 16 -44 32 -38C63 -25 60 22 35 33C17 43 14 28 -10 42C-36 65 -72 43 -68 0Z" fill="url(#ys-wood)" stroke="#62353d" stroke-width="4"/>
      <path d="M-58 18Q-47 50 -19 40" stroke="#ffc688" stroke-width="3" fill="none"/>
      <circle r="20" fill="#42252c" stroke="#ffdb94" stroke-width="5"/>
      <path d="M-39 -17V17" stroke="#542e31" stroke-width="9"/>
      <path d="M24 0H136" stroke="#543236" stroke-width="18"/>
      ${make(9,i=>`<path d="M${34+i*10} -8v16" stroke="#e7bd8d" stroke-width="1.5"/>`)}
      <rect x="130" y="-11" width="34" height="22" rx="5" fill="#8d4d38" stroke="#5e3430" stroke-width="2"/>
      ${make(3,i=>`<path d="M${136+i*10} -14v28" stroke="#db9657" stroke-width="4"/>`)}
      ${make(4,i=>`<path d="M-39 ${i*3-5}h178" stroke="#ffe1be" stroke-width="1"/>`)}
    </g>`;
  }
  function scene(kind, outfit) {
    const style = sleeves(outfit);
    const prop = kind === 'piano' ? piano() : kind === 'violin' ? violin : kind === 'guitar' ? guitar() : '';
    return `<svg class="y-stage" viewBox="-222 0 444 444" aria-hidden="true">
      <defs>
        <linearGradient id="ys-shading" gradientUnits="userSpaceOnUse" x1="-75" y1="120" x2="70" y2="170">
          <stop stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#685477" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/>
        </linearGradient>
        <linearGradient id="ys-lilac"><stop stop-color="#ac9dc9"/><stop offset=".55" stop-color="#e3d7f3"/><stop offset="1" stop-color="#b5a8cd"/></linearGradient>
        <linearGradient id="ys-wood" x2="0" y2="1"><stop stop-color="#ffca74"/><stop offset=".67" stop-color="#ca6639"/><stop offset="1" stop-color="#964135"/></linearGradient>
      </defs>
      ${outfit==='hoodie' ? torso : ''}
      ${kind==='piano' ? prop : ''}
      ${armArt(1,style)}
      ${kind==='guitar' ? prop : ''}
      ${armArt(-1,style)}
      ${kind==='violin' ? prop : ''}
      ${kind==='violin' ? bow : ''}
      ${kind==='eat' ? '<ellipse class="y-mouth" rx="4" fill="#9b545f"/>' : ''}
      <g class="y-snack"></g>
      ${handArt(-1)}${handArt(1)}
    </svg>`;
  }
  function start(pet, root, kind, outfit, score = [], snack, mouth = 80) {
    const cat = pet.dataset.form === 'cat';
    pet.dataset.stage = kind;
    if (!cat) root.innerHTML = scene(kind,outfit);
    const left = !cat && rig(root,-1), right = !cat && rig(root,1);
    const keys = root.querySelectorAll('.yp-key');
    const bowEl = root.querySelector('.y-bow');
    const food = snack && window.YukiProps.food(snack);
    const snackEl = root.querySelector('.y-snack'), lips = root.querySelector('.y-mouth');
    const yarn = kind === 'juggle' ? document.createElementNS('http://www.w3.org/2000/svg','g') : null;
    if (yarn) {
      yarn.classList.add('stage-yarn');
      yarn.innerHTML = window.YukiProps.yarn().replace('<svg ', '<svg x="-16" y="-16" width="32" height="32" ');
      root.querySelector('svg').append(yarn);
    }
    if (food) {
      if (cat) root.innerHTML = `<svg class="y-saucer" viewBox="0 0 60 22">
        <path d="M2 6Q4 20 13 20H47Q57 20 58 6" fill="#c997bc" stroke="#715671" stroke-width="2"/>
        <ellipse cx="30" cy="6" rx="28" ry="6" fill="#fff5db" stroke="#946e8b" stroke-width="2"/>
        <path d="M25 12Q27 8 30 12Q34 8 35 12L30 17Z" fill="#fff9f6"/>
      </svg>`+food;
      else {
        snackEl.innerHTML = food;
        const picture = snackEl.firstElementChild;
        svg(picture,'x',0); svg(picture,'y',-22); svg(picture,'width',56); svg(picture,'height',44);
      }
    }
    const edible = root.querySelector('.yp-food');
    let bite = 0, frame = 0, lastKey;
    const fingers = [-52.5,52.5];
    const begin = performance.now();
    function draw(ts) {
      const t = Math.max(0,(ts-begin)/1000);
      let i = 0;
      while (score[i+1] && t >= score[i+1].time) ++i;
      const note = score[i], upcoming = score[i+1];
      const phase = note ? clamp((t-note.time)/note.duration) : 0;
      const reach = upcoming ? ease((t-upcoming.time+.145)/.145) : 0;
      const sway = sin(t*3.8);
      let tilt = 2*sway, dip = 0;
      if (kind === 'eat') {
        // Lift, contact, bite, lower and chew. Advance the remaining edge
        // to the lips after every bite instead of hovering beside her face.
        const cycle = Math.min(2, Math.floor(t/.95));
        const u = t - cycle*.95;
        const lift = ease(u/.38) * (1-ease((u-.52)/.39));
        const chew = Math.max(0,sin((u-.45)*30)) * Number(u>.45);
        dip = 4*lift + 1.6*chew; tilt = 3*lift;
        while (bite < 3 && t >= .45 + .95*bite) {
          window.YukiProps.bite(edible, bite++);
          if (bite===3) edible.style.opacity = '0';
        }
        if (cat) {
          // The cat eats from a saucer, lowering her muzzle to the food.
          pet.style.setProperty('--bite-lift',lift);
          edible.style.transform = `translateX(${-9*bite}%) scale(${1-.12*bite})`;
        } else {
          const finish = ease((t - 2.44)/.5);
          const fx = mix(3 - 6*cycle, -3-13*cycle, lift), fy = mix(160, mouth+5, lift);
          pos(lips, -1, mouth + dip);
          svg(lips,'ry', (ease((u-.23)/.13)*(1-ease((u-.42)/.08))*4+.65*chew).toFixed(2));
          pos(snackEl,fx,fy,mix(-10,3,lift));
          right(mix(fx+40,9,finish),mix(fy+6,219,finish),mix(145,14,finish));
          left(mix(fx+13+cycle*7,-9,finish),mix(fy+11,219,finish),mix(-135,-14,finish));
        }
      } else if (kind === 'piano') {
        const index = window.YukiProps.sound.pianoKey(note.midi);
        const side = index < 4 ? 0 : 1;
        fingers[side] = (index-3.5)*21;
        const targets = [...fingers];
        if (upcoming) {
          const n = window.YukiProps.sound.pianoKey(upcoming.midi), k = n<4?0:1;
          targets[k] = mix(fingers[k],(n-3.5)*21,reach);
        }
        const pressure = (1-ease((phase-.14)/.44))*Number(t>=note.time);
        const key = keys[index];
        if (lastKey && lastKey !== key) {
          lastKey.classList.remove('on'); lastKey.removeAttribute('transform');
        }
        lastKey = key;
        if (key) {
          key.classList.toggle('on',pressure>.2);
          svg(key,'transform',`translate(0 ${pressure*4})`);
        }
        left(targets[0],207+(side===0?pressure*20:0),-8);
        right(targets[1],207+(side===1?pressure*20:0),9);
        dip = 3 + 2*pressure; tilt = (index-3)*1.2;
      } else if (kind === 'violin') {
        // The bow travels on the normal to the string, continuously
        // crossing the bridge as the right hand reverses direction.
        const distance = 33 + (i%2 ? 1-ease(phase) : ease(phase))*71;
        const angle = -9*PI/180;
        const bx = -34-distance*sin(angle), by = 120+distance*cos(angle);
        pos(bowEl,bx,by,-9);
        left(bx,by,-34);
        const fret = 66+(mix(note.midi,(upcoming || note).midi,reach)-60)*3;
        right(-30+fret*cos(angle),120+fret*sin(angle),-144);
        tilt = -10+2*sway; dip = 5;
      } else if (kind === 'guitar') {
        const a = -20*PI/180;
        const fret = 74 + mix(55-note.midi, 55-(upcoming || note).midi, reach)*4;
        right(-16+cos(a)*fret,175+sin(a)*fret,-133);
        // The pick crosses the sound hole just as the chord starts.
        const sweep = mix(-21,22,ease((t-note.time+.04)/.125))*(i%2?-1:1);
        left(-16-sin(a)*sweep,175+cos(a)*sweep,-37);
        dip = 2+2*sin(t*9);
      } else if (kind === 'dance') {
        // Alternate side reaches, hands in at the heart and overhead waves.
        const beat = sin(t*PI/.4);
        const close = ease((t-1.38)/.36)*(1-ease((t-2.69)/.36));
        const wave = ease((t-3.04)/.36)*(1-ease((t-4.38)/.38));
        for (const side of [-1,1]) {
          const reach = mix(85-15*side*beat,13,close) - 34*wave;
          const height = mix(mix(117-65*side*beat,142+6*beat,close),41+9*beat,wave);
          const gesture = mix(mix(-100*side+beat*40,-222*side,close),-175*side, wave);
          (side<0 ? left : right)(side*reach,height,gesture);
        }
        tilt = beat*5;
      } else if (kind === 'juggle') {
        const u = (t%.7)/.7, up = 4*u*(1-u);
        const catchAt = ease(Math.max(0,t-3.2)/.3);
        const hand = 155+15*(1-up)-18*catchAt;
        left(-15,hand,-126); right(15,hand,126);
        pos(yarn,18*sin(t*PI/.7)*(1-catchAt),hand-12-183*up*(1-catchAt),t*420);
        tilt = 4*sin(t*PI/.7);
      }
      if (note && !upcoming) {
        const bow = ease((t-note.time-note.duration+.1)/.28);
        dip += 10*bow;
        tilt = mix(tilt, 4, bow);
      }
      pet.style.setProperty('--stage-look', tilt.toFixed(2)+'deg');
      pet.style.setProperty('--stage-nod', (dip/444*100).toFixed(2)+'%');
      frame = requestAnimationFrame(draw);
    }
    draw(begin);
    return () => {
      cancelAnimationFrame(frame); delete pet.dataset.stage;
      for (const prop of ['--stage-look','--stage-nod','--bite-lift']) pet.style.removeProperty(prop);
      root.replaceChildren();
    };
  }
  // Rest both forearms on the near edge of the desk, under her chin.
  function rest(outfit) {
    const style = sleeves(outfit);
    const cloth = style.bare ? skin : style.fabric;
    return `<svg class="y-folded" viewBox="0 0 144 44" aria-hidden="true">
      <g fill="${cloth}" stroke="#655171" stroke-width="1.6">
        <path d="M31 5Q8 6 6 22Q2 36 20 36L116 29Q131 18 111 10L43 19Z"/>
        <path d="M111 6Q136 6 138 23Q139 37 123 37L41 36Q33 30 42 17L105 20Z"/>
      </g>
      <path d="M40 19C14 19 14 28 28 29Q9 36 33 34L40 33Z" fill="${skin}" stroke="#99696a" stroke-width="1.6"/>
      <path d="M42 17Q37 26 41 36M47 18Q42 26 46 36M111 21L119 16M114 24L128 22" stroke="#635079" opacity=".5" stroke-width="2" fill="none"/>
      <path d="M52 23L103 25M16 14L26 10" stroke="white" opacity=".28" stroke-width="4" stroke-linecap="round"/>
    </svg>`;
  }
  window.YukiStage = {start, rest};
})();
