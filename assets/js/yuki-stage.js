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
  // Landmarks on the actual left sleeve of each wardrobe sheet, in its
  // native 444px coordinates. Distances are from the vertical centreline.
  // Shoulder, elbow, wrist, elbow Y, wrist Y, widths at each seam, skirt.
  const cuts = [
    [26,30,17,161,217,13,14,13,45], // hoodie
    [26,32,54,160,209,10,10,10,47], // blazer
    [26,33,55,159,209,10,10,11,47], // sailor
    [26,35,53,156,211,14,8,5,43],
    [26,35,55,156,210,15,7,5,60],
    [29,37,56,157,208,11,13,24,56], // flared yukata
    [28,36,56,157,208,11,15,24,60],
    [27,34,55,157,210,11,7,5,36],
    [27,34,54,156,209,10,10,10,53],
    [28,36,55,158,209,12,11,11,49],
    [26,33,54,156,210,14,7,5,64],
    [28,34,55,157,209,11,11,11,57],
    [28,35,55,157,210,11,10,12,50],
    [27,34,54,157,208,10,10,15,55],
    [26,33,54,158,210,13,10,11,63],
    [29,39,61,154,204,12,13,12,46],
    [29,36,56,158,211,12,10,12,42],
    [29,36,57,157,209,11,7,5,63],
    [29,36,55,157,209,10,10,10,46],
    [27,34,54,157,209,11,11,10,47],
    [26,33,53,158,210,14,7,5,60],
    [29,37,56,157,208,12,14,24,50],
    [29,39,61,155,207,14,13,13,40],
    [28,35,54,156,210,14,7,6,63]
  ];
  function sleeves(outfit) {
    const n = parseInt(outfit,10) || 0;
    const [sx,ex,wx,ey,wy,sw,ew,ww,hem] = cuts[n] || cuts[0];
    return {sx,ex,wx,ey,wy,sw,ew,ww,hem,n, fabric:palette[n] || palette[0]};
  }
  function cloth(sheet) {
    return `<image id="ys-cloth" x="${-sheet.width/2}" y="0" width="${sheet.width*13}" height="444" href="${sheet.url}"/>`;
  }
  // Use the actual painted fabric, lapel, piping and cuffs. Rounded overlap
  // at the elbow hides the seam when the forearm turns through a large arc.
  function panels(style, sheet) {
    const {sx,ex,wx,ey,wy,sw,ew,ww,n} = style;
    const outer = n===0 ? 45 : sx+sw+4;
    const inside = n===0 ? -15 : -sx+sw;
    const elbowInside = -ex+ew;
    const shortSleeve = [3,4,7,10,17,20,23].includes(n);
    const wristInner = -wx+ww;
    const shoulderY = n ? 93 : 100;
    const upper = `M${-outer} ${shoulderY+8} Q${-sx} ${shoulderY-10} ${inside} ${shoulderY+10}
      L${-sx+sw} 128 L${elbowInside} ${ey+2} Q${-ex} ${ey+ew*1.65} ${-ex-ew-2} ${ey+2}
      L${-outer-6} ${ey-9}Z`;
    const fore = `M${-ex-ew} ${ey+2} Q${-ex} ${ey-ew*1.65} ${elbowInside} ${ey}
      L${-ex+ew-4} ${ey+12} L${wristInner} ${wy-5}
      Q${-wx} ${wy+3} ${-wx-ww-3} ${wy+5} L${-wx-ww-4} ${wy-13} Z`;
    return `${cloth(sheet)}
      <clipPath id="ys-up"><path d="${upper}"/></clipPath>
      <clipPath id="ys-low"><path d="${fore}"/></clipPath>
      <g id="ys-upper" clip-path="url(#ys-up)"><use href="#ys-cloth"/></g>
      <g id="ys-fore" clip-path="url(#ys-low)"><use href="#ys-cloth"/></g>
      <linearGradient id="ys-hand"><stop stop-color="#f4b8a4"/><stop offset=".45" stop-color="#ffe9d9"/><stop offset="1" stop-color="#ffd3bd"/></linearGradient>
      <radialGradient id="ys-fold"><stop stop-color="${shortSleeve ? '#ffe2d3' : style.fabric}"/><stop offset="1" stop-color="${shortSleeve ? '#dfaa99' : style.fabric}"/></radialGradient>`;
  }
  function armArt(side,style) {
    const bare = [3,4,7,10,17,20,23].includes(style.n);
    return `<g data-arm="${side}">
      <path class="inner-arm" stroke="${bare ? '#ffdfcd' : style.fabric}" stroke-linecap="round" fill="none" stroke-width="${bare ? 10 : style.ew*1.31}"/>
      <use class="upper" href="#ys-upper"/>
      <circle class="seam" r="${style.ew*.96}" fill="url(#ys-fold)"/>
      <circle class="wrist" r="5" fill="#ffdecc" stroke="#b8877e" stroke-width=".8"/>
      <use class="fore" href="#ys-fore"/>
    </g>`;
  }
  function handArt(side,kind) {
    // The index reaches a key. A curved thumb closes over a pick or bow.
    const press = kind==='piano', open = ['reach','dance','juggle'].includes(kind);
    const shape = press ? 'M-5 0Q-9 4 -7 13Q-5 16 -4 13L-3 9L-2 19Q0 22 1 19L1 9L3 15Q5 17 6 13L7 11Q10 9 6 3L5 0'
      : open ? 'M-5 0Q-6 4 -10 8Q-11 12 -8 10L-5 8L-6 15Q-6 19 -4 17L-2 11L-2 19Q0 22 1 19L2 11L3 17Q6 19 6 15L6 10Q10 17 9 11L5 0'
      : 'M-5 0L-7 8Q-10 13 -6 16Q-3 19 -1 17Q2 20 4 17Q8 17 7 12Q11 10 7 6L5 0';
    return `<g data-hand="${side}"><g transform="scale(${-side} 1)" stroke="#ae736b" stroke-width=".95" fill="url(#ys-hand)" stroke-linejoin="round" stroke-linecap="round">
      <path d="${shape}Z"/>${open || press ? '' : '<path d="M-5 15L-4 10M-1 17L0 11M4 17L4 11M-6 6Q-2 6 1 10Q0 13 -5 10" fill="none"/>'}
    </g></g>`;
  }
  function rig(root, side, style) {
    const {sx,ex,wx,ey,wy,n} = style;
    const arm = root.querySelector(`[data-arm="${side}"]`), hand = root.querySelector(`[data-hand="${side}"]`);
    const seam = arm.querySelector('.seam'), jointCap = arm.querySelector('.wrist');
    const lining = arm.querySelector('.inner-arm');
    function joint(which,x0,y0,x1,y1) {
      const part = arm.querySelector(which);
      const base = Math.atan2(x0-x1,y1-y0)*180/PI, len = Math.hypot(x1-x0,y1-y0);
      return (a,b) => {
        const dx = b.x-a.x, dy = b.y-a.y;
        const angle = Math.atan2(-dx,dy)*180/PI;
        const projection = Math.max(.18,Math.hypot(dx,dy)/len);
        svg(part,'transform',`translate(${a.x} ${a.y}) rotate(${angle}) scale(${-side} ${projection}) rotate(${-base}) translate(${-x0} ${-y0})`);
      };
    }
    const upper = joint('.upper',-sx,106,-ex,ey);
    const fore = joint('.fore',-ex,ey,-wx,wy);
    const shoulder = point(side*(n ? 27 : 26),n ? 105 : 109);
    return (tx,ty,angle) => {
      const r = angle*PI/180, reach = 16;
      const wrist = point(tx+sin(r)*reach,ty-cos(r)*reach);
      const dx = wrist.x-shoulder.x, dy = wrist.y-shoulder.y;
      const d = Math.max(1, Math.hypot(dx,dy));
      const bend = Math.sqrt(Math.max(0, 63*63-d*d/4));
      const elbow = point(shoulder.x+dx*.5+side*Math.min(32,bend*(.39+.56*Math.abs(dy)/d)),
        shoulder.y+dy*.5+bend*Math.max(mix(.85,.2,ease((dy-5)/38)),Math.abs(dx)/d));
      svg(lining,'d',`M${elbow.x} ${elbow.y}L${wrist.x} ${wrist.y}`);
      upper(shoulder,elbow); fore(elbow,wrist);
      pos(seam,elbow.x,elbow.y); pos(jointCap,wrist.x,wrist.y); pos(hand,wrist.x,wrist.y,angle);
    };
  }
  // The alternate hoodie frame exposes the front zipper under the folded hands.
  const torso = width => `<clipPath id="ys-coat"><path d="M-34 100Q0 115 33 101L38 142L42 221Q4 238 -44 224L-40 172Z"/></clipPath>
    <g clip-path="url(#ys-coat)"><use href="#ys-cloth" x="${-3-width}" y="1"/>
    <path d="M-42 217Q-7 222 43 213L45 225Q0 236 -45 225Z" fill="url(#ys-lilac)" stroke="#9685ad" stroke-width="1.4"/></g>`;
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
  function scene(kind, outfit, sheet) {
    const style = sleeves(outfit);
    const prop = kind === 'piano' ? piano() : kind === 'violin' ? violin : kind === 'guitar' ? guitar() : '';
    return `<svg class="y-stage" viewBox="-222 0 444 444" aria-hidden="true">
      <defs>
        ${panels(style,sheet)}
        <linearGradient id="ys-lilac"><stop stop-color="#ac9dc9"/><stop offset=".55" stop-color="#e3d7f3"/><stop offset="1" stop-color="#b5a8cd"/></linearGradient>
        <linearGradient id="ys-wood" x2="0" y2="1"><stop stop-color="#ffca74"/><stop offset=".67" stop-color="#ca6639"/><stop offset="1" stop-color="#964135"/></linearGradient>
      </defs>
      ${outfit==='hoodie' ? torso(sheet.width) : ''}
      ${kind==='piano' ? prop : ''}
      ${armArt(1,style)}
      ${kind==='guitar' ? prop : ''}
      ${armArt(-1,style)}
      ${kind==='violin' ? prop : ''}
      ${kind==='violin' ? bow : ''}
      ${kind==='eat' ? '<ellipse class="y-mouth" rx="4" fill="#9b545f"/>' : ''}
      <g class="y-snack"></g>
      ${handArt(-1,kind)}${handArt(1,kind)}
    </svg>`;
  }
  function start(pet, root, kind, outfit, sheet, score = [], snack, mouth = 80) {
    const cat = pet.dataset.form === 'cat';
    pet.dataset.stage = kind;
    const style = sleeves(outfit);
    if (!cat) {
      pet.style.setProperty('--hem',style.hem / 444);
      const waist = [44,45,50,41,52,46,51,37,52,48,58,55,50,55,57,46,42,54,46,48,57,48,40,56][style.n] || 46;
      pet.style.setProperty('--skirt',waist/444);
      pet.style.setProperty('--locks',[14,15,17,19,20,21,23].includes(style.n) ? '39' : '21');
      root.innerHTML = scene(kind,outfit,sheet);
    }
    const left = !cat && rig(root,-1,style), right = !cat && rig(root,1,style);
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
        // The held phase absorbs the catch and winds up the next throw.
        // The ball leaves the palm only during the free-flight parabola.
        const index = Math.min(3,Math.floor(t/.83)), u = Math.min(.83,t-index*.83);
        const side = index%2 ? 1 : -1;
        const air = clamp((u-.2)/.53), arc = 4*air*(1-air);
        const receive = ease((u-.73)/.10), release = ease(u/.20);
        const finish = ease((t-3.22)/.26);
        const from = mix(194,142,release)+ease((u-.21)/.42)*52;
        const to = 194-52*ease((u-.36)/.36)*(1-receive);
        for (const s of [-1,1]) {
          const handY = mix(s===side ? from : to,177,finish);
          (s<0 ? left : right)(s*mix(52,13,finish),handY,-s*128);
        }
        const ballX = mix(side*52*(1-2*air),0,finish);
        const ballY = air===0 ? from : air===1 ? to : 142-165*arc;
        pos(yarn,ballX,mix(ballY,177,finish)-12,(index+air)*280);
        tilt = ballX*.105; dip = 4-8*arc;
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
    if (kind !== 'reach') draw(begin);
    const stop = () => {
      cancelAnimationFrame(frame); delete pet.dataset.stage;
      for (const prop of ['--stage-look','--stage-nod','--bite-lift']) pet.style.removeProperty(prop);
      root.replaceChildren(); pet.style.removeProperty('--hem'); pet.style.removeProperty('--skirt'); pet.style.removeProperty('--locks');
    };
    if (kind === 'reach') stop.point = (x,y,weight) => {
      left(-34,208,16);
      const angle = -90-Math.atan2(115-y,x-32)*180/PI;
      right(mix(44,x,weight),mix(204,y,weight),mix(-20,angle,weight));
      pet.style.setProperty('--stage-look',(y-110)*.045+'deg');
      pet.style.setProperty('--stage-nod',Math.max(0,(y-165)*.025)+'%');
    };
    return stop;
  }
  // Rest both forearms on the near edge of the desk, under her chin.
  function rest(outfit,sheet) {
    const style = sleeves(outfit);
    const {wx,ex,wy,ey} = style;
    const angle = Math.atan2(wy-ey,ex-wx)*180/PI;
    const fore = (x,y,d) => `<g transform="translate(${x} ${y}) scale(${d} 1) rotate(${-angle}) translate(${ex} ${-ey})"><use href="#ys-fore"/></g>`;
    return `<svg class="y-folded" viewBox="-75 0 150 44" aria-hidden="true">
      <defs>${panels(style,sheet)}</defs>
      ${fore(-40,15,1.37)}${fore(42,26,-1.38)}
      <path d="M-39 20C-59 17 -60 25 -50 26Q-65 35 -47 33L-36 31Z" fill="${skin}" stroke="#99696a" stroke-width="1.25"/>
    </svg>`;
  }
  // The shin pivots at the knee, or just under the hem for longer skirts.
  // The return value is the same shoe tip used by the contact solver.
  function legShape(outfit) {
    const n = parseInt(outfit,10) || 0;
    const highHem = {4:399,5:403,6:401,11:344,18:337,21:400};
    const ankle = [3,12,12,11,13,12,8,13,11,19,13,12,20,12,15,12,18,11,4,14,16,12,9,13][n] ?? 10;
    const knee = highHem[n] || 310;
    const seamTop = n===0 ? -4 : n===17 ? 5 : ankle - (n===15 || knee>360 ? 0 : 4);
    const pivot = seamTop+14;
    const toe = [6,13,14,12,13,12,9,15,12,20,14,13,22,12,18,13,18,11,-10,16,21,12,9,16][n] ?? ankle;
    // Follow the gap between the two shoes all the way to the sole.
    const line = [[seamTop,knee],[ankle,Math.max(375,knee+5)]];
    if (n===18) line.push([0,402],[-2,411],[-9,423]);
    else if (n===0) line.push([0,399],[4,412]);
    else line.push([ankle,410]);
    line.push([toe,433],[toe,444]);
    return {line,knee,pivot,reach:(pivot+(425-knee)*.24+9)/444};
  }
  function kick(pet,root,sheet,outfit) {
    const {line,knee,pivot} = legShape(outfit);
    const sprite = pet.querySelector('.ys-body');
    const edge = line.map(([x,y]) => `calc(50% + var(--h)*${x/444}) ${y/444*100}%`).join(',');
    sprite.style.clipPath = `polygon(0 0,100% 0,100% ${knee/444*100}%,${edge},0 100%)`;
    const outline = line.map(([x,y]) => `${x} ${y}`).join('L');
    const style = sleeves(outfit);
    root.innerHTML = scene('kick',outfit,sheet);
    pet.dataset.stage = 'kick';
    const left = rig(root,-1,style), right = rig(root,1,style);
    root.querySelector('svg').insertAdjacentHTML('beforeend',`
      <clipPath id="ys-shin"><path d="M${outline}H${pivot+31}V${knee-3}Z"/></clipPath>
      <g class="y-leg"><g clip-path="url(#ys-shin)"><use href="#ys-cloth"/></g></g>`);
    const leg = root.querySelector('.y-leg');
    pet.classList.add('y-kicking');
    const stop = () => {
      pet.classList.remove('y-kicking'); sprite.style.removeProperty('clip-path'); root.replaceChildren();
      delete pet.dataset.stage; pet.style.removeProperty('--stage-look');
    };
    stop.point = angle => {
      svg(leg,'transform',`rotate(${-angle} ${pivot} ${knee})`);
      const r = angle*PI/180, length = 425-knee;
      left(-57-angle*1.8,214-angle*1.6,15+angle);
      right(64+angle*.6,208-angle,-17-angle*.35);
      pet.style.setProperty('--stage-look',(5+angle*.22)+'deg');
      return {x:pivot+length*sin(r)+9*cos(r),y:knee+length*cos(r)-9*sin(r)};
    };
    return stop;
  }
  window.YukiStage = {start, rest, kick, legShape};
})();
