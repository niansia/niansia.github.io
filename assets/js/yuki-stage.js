/* Articulated upper-body performances. One unit = 1/444 of standing height.
   The sprite supplies the face, hair and legs. Each hand targets an actual
   contact point on a prop, with the elbow bending outwards in projection. */
(() => {
  'use strict';
  const PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const clamp = v => Math.max(0, Math.min(v, 1));
  const ease = v => { const t = clamp(v); return t*t*(3-2*t); };
  // A minimum-jerk reach starts and ends with zero velocity and acceleration.
  const gentle = v => { const u = clamp(v); return u*u*u*(10+u*(-15+6*u)); };
  const mix = (a,b,t) => a + (b-a)*t;
  const point = (x,y) => ({x,y});
  const svg = (el, key, val) => el.setAttribute(key, val);
  const pos = (el,x,y,r=0) => svg(el,'transform',`translate(${x} ${y}) rotate(${r})`);
  const palette = ['#c4b6dd','#303450','#fff4e9','#fffaff','#fff8eb','#d9d1ff','#e4ddff','#a92841',
    '#f8f7ff','#362f42','#322e43','#ddc5b3','#afbfe9','#ac3047','#333654','#c8b8ef','#bebbec',
    '#f8f4ff','#bcaed7','#fff0db','#e8aeb6','#292745','#b3d3c3','#fff9ef'];
  const make = (n, render) => Array.from({length:n},(_,i)=>render(i)).join('');
  const bareArm = n => [3,4,7,10,17,20,23].includes(n);
  const flowing = n => n===5 || n===6 || n===21;
  // Landmarks on the actual left sleeve of each wardrobe sheet, in its
  // native 444px coordinates. Distances are from the vertical centreline.
  // Shoulder, elbow, wrist, elbow Y, wrist Y, widths at each seam.
  const cuts = [
    [26,30,17,161,217,13,14,13], // hoodie
    [26,32,54,160,209,10,10,10], // blazer
    [26,33,55,159,209,10,10,11], // sailor
    [26,35,53,156,211,14,8,5],
    [26,35,55,156,210,15,7,5],
    [29,37,56,157,208,11,13,24], // flared yukata
    [28,36,56,157,208,11,15,24],
    [27,34,55,157,210,11,7,5],
    [27,34,54,156,209,10,10,10],
    [28,36,55,158,209,12,11,11],
    [26,33,54,156,210,14,7,5],
    [28,34,55,157,209,11,11,11],
    [28,35,55,157,210,11,10,12],
    [27,34,54,157,208,10,10,15],
    [26,33,54,158,210,13,10,11],
    [29,39,61,154,204,12,13,12],
    [29,36,56,158,211,12,10,12],
    [29,36,57,157,209,11,7,5],
    [29,36,55,157,209,10,10,10],
    [27,34,54,157,209,11,11,10],
    [26,33,53,158,210,14,7,5],
    [29,37,56,157,208,12,14,24],
    [29,39,61,155,207,14,13,13],
    [28,35,54,156,210,14,7,6]
  ];
  // A re-dyed look shares its base outfit's cut and brings its own cloth.
  function sleeves(outfit, sheet) {
    const idx = parseInt(outfit,10);
    const n = cuts[idx] ? idx : 0;
    const [sx,ex,wx,ey,wy,sw,ew,ww] = cuts[n] || cuts[0];
    return {sx,ex,wx,ey,wy,sw,ew,ww,n, fabric:sheet?.fabric || palette[n] || palette[0]};
  }
  function cloth(sheet) {
    return `<image id="ys-cloth" x="${-sheet.width/2}" y="0" width="${sheet.width*13}" height="444" href="${sheet.url}"/>`;
  }
  // Use the actual painted fabric, lapel, piping and cuffs. Rounded overlap
  // at the elbow hides the seam when the forearm turns through a large arc.
  function panels(style, sheet) {
    const {sx,ex,wx,ey,wy,sw,ew,ww,n} = style;
    const outer = n===0 ? 45 : sx+sw+2;
    const inside = n===0 ? -15 : -sx+sw;
    const elbowInside = -ex+ew;
    const shortSleeve = bareArm(n);
    const wristInner = -wx+ww;
    const shoulderY = n ? 93 : 100;
    const upper = `M${-outer} ${shoulderY+8} Q${-sx} ${shoulderY-10} ${inside} ${shoulderY+10}
      L${-sx+sw} 128 L${elbowInside} ${ey+2} Q${-ex} ${ey+ew*1.65} ${-ex-ew-2} ${ey+2}
      L${-outer-3} ${ey-10}Z`;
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
  // Loose tails hang from the inside of a wide cuff. The section of the
  // sheet below the elbow is all fabric, unlike the painted hand beyond it.
  function looseSleeves({n,fabric}) {
    if (!flowing(n)) return '';
    return `<defs>
      <clipPath id="ys-fold-edge"><path d="M-12 -3Q-17 27 -7 54Q-4 60 0 58Q16 44 12 -2Z"/></clipPath>
      <g id="ys-hanging" clip-path="url(#ys-fold-edge)">
        <rect x="-17" y="-4" width="34" height="66" fill="${fabric}"/>
        <use href="#ys-cloth" x="44" y="-150"/>
        <path d="M-10 1Q-1 19 -6 56Q1 46 4 14L12 1" fill="#3e2756" opacity=".16"/>
        <path d="M-10 48Q-6 56 -1 55Q6 51 9 38" fill="none" stroke="${n===21?'#f7d493':'#fff5ee'}" opacity=".8" stroke-width="1.4"/>
      </g>
    </defs>
    <use data-fold="-1" href="#ys-hanging"/><use data-fold="1" href="#ys-hanging"/>`;
  }
  function armArt(side,style) {
    const bare = bareArm(style.n);
    return `<g data-arm="${side}">
      <path class="inner-arm" stroke="${bare ? '#ffdfcd' : style.fabric}" stroke-linecap="round" fill="none" stroke-width="${bare ? 10 : style.ew*1.31}"/>
      <use class="upper" href="#ys-upper"/>
      <circle class="seam" r="${style.ew*(bare ? .76:.86)}" fill="url(#ys-fold)"/>
      <circle class="wrist" r="5" fill="#ffdecc" stroke="#b8877e" stroke-width=".8"/>
      <use class="fore" href="#ys-fore"/>
    </g>`;
  }
  function handArt(side,kind) {
    if (kind==='desk') return `<g data-hand="${side}"><g transform="scale(${-side} 1)" stroke="#ae736b" stroke-width=".9" fill="url(#ys-hand)" stroke-linecap="round">
      <path d="M-5 0Q-5 5 -9 10Q-10 14 -6 12L-4 10L-4 17Q-4 21 0 20Q3 21 5 18L6 6L5 0Z"/>
      <path d="M0 20L0 13M3 19L3 12" fill="none"/>
    </g></g>`;
    // The index reaches a key. A curved thumb closes over a pick or bow.
    if (side===1 && (kind==='guitar' || kind==='violin')) {
      // The arm goes behind the fingerboard, with the curled tips on top.
      return `<g data-hand="1"><g fill="url(#ys-hand)" stroke="#ae736b" stroke-width=".9" stroke-linejoin="round" stroke-linecap="round">
        <path d="M-5 0Q-10 4 -10 11L-8 17Q-6 20 -4 18L-3 19Q-1 21 1 18Q4 20 5 17L7 9L5 0Z"/>
        <path d="M-4 18L-6 11M1 18L0 10M5 16L5 11" fill="none"/>
      </g></g>`;
    }
    const press = kind==='piano', open = ['reach','dance','juggle','musicbox','fireworks','hologram'].includes(kind);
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
    const fold = flowing(n) && root.querySelector(`[data-fold="${side}"]`);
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
    // Ease out of the painted resting pose. The hand stays on its target,
    // even when the wrist rotates. Keep the elbow solution well behaved
    // when the wrist passes the shoulder or the arm is nearly straight.
    const rest = point(side*wx,wy);
    const restAngle = side*(n ? -26 : 18);
    return (tx,ty,angle,weight=1,drop=0,plant=0,pose=null) => {
      shoulder.y = (n ? 105:109) + drop;
      const r = angle*PI/180, reach = 16;
      const arc = 4*weight*(1-weight);
      const wrist = point(mix(rest.x,tx+sin(r)*reach,weight)+side*6*arc,
                          mix(rest.y+drop,ty-cos(r)*reach,weight)-4*arc);
      angle = mix(restAngle,angle,weight);
      const dx = wrist.x-shoulder.x, dy = wrist.y-shoulder.y;
      const d = Math.hypot(dx,dy,32);
      const extension = 62*62-(dx*dx+dy*dy)/4;
      const bend = Math.sqrt((extension+Math.hypot(extension,340))*.5);
      const out = bend*(.46+.38*Math.hypot(dy,8)/d);
      const down = bend*(.19+.58*(1-ease((dy+8)/67))+.22*dx*dx/(d*d));
      const elbow = point(mix(side*ex,shoulder.x+dx*.5+side*34*Math.tanh(out/38),weight),
                          mix(ey+drop,shoulder.y+dy*.5+down,weight));
      if (plant) {
        elbow.x = mix(elbow.x,side*57,plant);
        elbow.y = mix(elbow.y,side===1?282:296,plant);
      }
      if (pose) {
        Object.assign(shoulder,pose.shoulder);
        Object.assign(elbow,pose.elbow);
        Object.assign(wrist,pose.wrist);
      }
      if (fold) {
        // A lifted wrist lets the sleeve unfold. When the forearm rests
        // on a desk, gather the cloth above the top instead of passing through.
        const lift = ease((elbow.y-wrist.y+58)/85);
        const x = mix(elbow.x,wrist.x,.56), y = mix(elbow.y,wrist.y,.56);
        const length = (n===6 ? 1.4:1.08)*(1-.27*lift)*(1-.87*plant);
        const roll = (elbow.x-wrist.x)*.19-side*5;
        const along = (wrist.x-elbow.x)*.10;
        svg(fold,'transform',`translate(${x+along} ${y}) rotate(${roll}) scale(${-side*(1+.27*lift)} ${length})`);
      }
      svg(lining,'d',`M${elbow.x} ${elbow.y}L${wrist.x} ${wrist.y}`);
      upper(shoulder,elbow); fore(elbow,wrist);
      pos(seam,elbow.x,elbow.y); pos(jointCap,wrist.x,wrist.y); pos(hand,wrist.x,wrist.y,angle);
      return point(wrist.x-reach*sin(angle*PI/180),wrist.y+reach*cos(angle*PI/180));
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
  /* Props for the level 14-49 activities. A held prop is drawn around the palm at (0,0); `fixed` stays on the stage. */
  const holoPanel = (x,y,w,h,lines,skew) => `<g transform="translate(${x} ${y}) skewY(${skew})"><rect width="${w}" height="${h}" rx="6" fill="#0d2b4d" fill-opacity=".62" stroke="#5fe9ff" stroke-width="1.8"/>
    <path d="M0 13H${w}" stroke="#5fe9ff" stroke-width="1.2" opacity=".7"/><g fill="#ff7ac9"><circle cx="8" cy="6.5" r="2.2"/></g><g fill="#ffd36b"><circle cx="15" cy="6.5" r="2.2"/></g>
    ${lines.map(([from,len,c],i)=>`<path class="holo-line" pathLength="1" style="--i:${i}" d="M${8+from} ${24+i*10}h${len}" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>`).join('')}</g>`;
  const extras = {
    bubbles: {held:`<path d="M5 12L-16 -31" stroke="#ff9fbd" stroke-width="4.5" stroke-linecap="round"/><circle cx="-21" cy="-41" r="10" fill="#dff6ff" fill-opacity=".55" stroke="#ff86ab" stroke-width="4"/><path d="M-26 -44q2 -5 7 -5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`},
    sparkler: {held:`<path d="M-3 10L10 -13" stroke="#e2454b" stroke-width="5" stroke-linecap="round"/><path class="spark-rod" d="M8 -10L34 -54" stroke="#8b7d85" stroke-width="2.8" stroke-linecap="round"/><circle class="spark-core" r="6" fill="#fff6cf"/>`},
    magic: {held:`<path d="M0 12V-52" stroke="#2b2542" stroke-width="5.5" stroke-linecap="round"/><path d="M0 -44V-55M0 12V5" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/>`,
      other:`<g transform="translate(-6 -8)"><path d="M-27 -38Q0 -28 27 -38L22 6Q0 14 -22 6Z" fill="#2f2949" stroke="#171326" stroke-width="2"/><path d="M-26 -29Q0 -19 26 -29L25 -19Q0 -9 -25 -19Z" fill="#c33850"/><ellipse cy="-39" rx="41" ry="9" fill="#3d3560" stroke="#171326" stroke-width="2"/><ellipse cy="-40" rx="26" ry="5.4" fill="#120e20"/></g>`},
    hologram: {fixed:`${holoPanel(-196,66,86,96,[[0,46,'#8ff0d2'],[8,38,'#fff'],[8,52,'#9fc7ff'],[16,34,'#ffd36b'],[8,44,'#fff'],[0,30,'#8ff0d2'],[0,56,'#ff9ad8']],7)}
      ${holoPanel(110,66,86,96,[[0,40,'#ffd36b'],[0,58,'#fff'],[8,44,'#9fc7ff'],[8,30,'#ff9ad8'],[16,40,'#8ff0d2'],[8,24,'#fff'],[0,48,'#9fc7ff']],-7)}
      <g transform="translate(-72 214)"><path d="M8 0H136L152 30H-8Z" fill="#0d2b4d" fill-opacity=".55" stroke="#5fe9ff" stroke-width="1.8" stroke-linejoin="round"/>
      ${make(3,r=>make(10,i=>`<rect class="holo-key" style="--i:${(i*7+r*3)%11}" x="${12-r*5+i*(12+r)}" y="${5+r*8}" width="${9+r*.7}" height="5" rx="1.6" fill="#7df0ff" opacity=".55"/>`))}</g>`},
    musicbox: {fixed:`<g transform="translate(-146 352)"><ellipse cx="0" cy="86" rx="58" ry="7" fill="#3a2540" opacity=".2"/>
      <g transform="translate(0 -2) scale(1.6)"><g class="box-dancer"><ellipse cy="9" rx="26" ry="5" fill="#ffe9f1" stroke="#e39ab4" stroke-width="1.6"/><path d="M0 9V-6" stroke="#c98a9e" stroke-width="2.4"/><path d="M-15 -6Q0 -24 15 -6Q0 0 -15 -6Z" fill="#ffb3cb" stroke="#d9809f" stroke-width="1.6"/><path d="M-4 -14V-24H4V-14Z" fill="#fff" stroke="#c9b3c6" stroke-width="1.4"/><path d="M-9 -30L-9 -43L-3 -38H3L9 -43V-30Q0 -20 -9 -30Z" fill="#fff" stroke="#8d6a92" stroke-width="1.6" stroke-linejoin="round"/><path d="M-4 -32h.1M4 -32h.1" stroke="#5b4460" stroke-width="2.6" stroke-linecap="round"/><path d="M-5 -20L-20 -34M5 -20L20 -34" stroke="#c98a9e" stroke-width="3.4" stroke-linecap="round"/></g></g>
      <path d="M-50 14L-38 -6H38L50 14Z" fill="#8f5a78" stroke="#5c3550" stroke-width="2.4" stroke-linejoin="round" opacity=".35"/><rect x="-50" y="14" width="100" height="66" rx="6" fill="#d9809f" stroke="#7d3f5f" stroke-width="2.6"/><rect x="-43" y="21" width="86" height="52" rx="4" fill="none" stroke="#ffe3a6" stroke-width="2"/><path d="M0 40C-6 30 -20 35 -13 48L0 60L13 48C20 35 6 30 0 40Z" fill="#ffe3a6"/><g class="box-key"><path d="M50 48H60" stroke="#d9a748" stroke-width="4"/><path d="M60 38V58" stroke="#d9a748" stroke-width="6" stroke-linecap="round"/></g></g>`},
    concert: {held:`<path d="M2 14L-4 -14" stroke="#2b2542" stroke-width="7" stroke-linecap="round"/><circle cx="-6" cy="-21" r="8.5" fill="#c9cfe6" stroke="#585f85" stroke-width="1.8"/><path d="M-13 -21H1M-6 -28V-14" stroke="#7b83aa" stroke-width="1.2"/><path d="M-3 -9h5" stroke="#ff7ac9" stroke-width="2.4"/>`}
  };
  function scene(kind, outfit, sheet) {
    const style = sleeves(outfit,sheet);
    const coat = outfit==='hoodie' ? torso(sheet.width):'';
    const instrument = kind === 'piano' ? piano() : kind === 'violin' ? violin : kind === 'guitar' ? guitar() : '';
    const prop = `<g class="ys-instrument">${instrument}</g>`;
    return `<svg class="y-stage" viewBox="-222 0 444 444" aria-hidden="true">
      <defs>
        ${panels(style,sheet)}
        <linearGradient id="ys-lilac"><stop stop-color="#ac9dc9"/><stop offset=".55" stop-color="#e3d7f3"/><stop offset="1" stop-color="#b5a8cd"/></linearGradient>
        <linearGradient id="ys-wood" x2="0" y2="1"><stop stop-color="#ffca74"/><stop offset=".67" stop-color="#ca6639"/><stop offset="1" stop-color="#964135"/></linearGradient>
      </defs>
      ${kind==='desk' ? `<clipPath id="ys-edge"><rect x="-100" width="200" height="315"/></clipPath>
        <g clip-path="url(#ys-edge)"><g class="desk-torso">${coat}</g></g>` : coat}
      ${looseSleeves(style)}
      ${kind==='piano' ? prop : ''}
      ${extras[kind]?.fixed ? `<g class="y-fixed" opacity="0">${extras[kind].fixed}</g>` : ''}
      ${armArt(1,style)}
      ${kind==='guitar' ? prop : ''}
      ${armArt(-1,style)}
      ${kind==='violin' ? prop : ''}
      ${kind==='violin' ? bow : ''}
      ${kind==='eat' ? '<ellipse class="y-mouth" rx="4" fill="#9b545f"/>' : ''}
      <g class="y-snack"></g>
      ${extras[kind]?.other ? `<g class="y-other" opacity="0">${extras[kind].other}</g>` : ''}${extras[kind]?.held ? `<g class="y-held" opacity="0">${extras[kind].held}</g>` : ''}
      ${handArt(-1,kind)}${handArt(1,kind)}
    </svg>`;
  }
  // Silhouettes on the native sheets. The body and remaining skirt meet
  // under the painted hands. Right and left outlines need not be mirrors.
  // A pair at a sample means [left,right], measured from the centre line.
  const levels = [102,128,158,184,204,219,232,243,264,284];
  const profiles = [
    [40,34,32,36,39,40,44,58,75,90], // hoodie
    [34,26,25,30,39,44,50,56,65,90],
    [34,27,26,36,43,48,54,61,75,90],
    [38,31,31,38,45,49,46,52,64,86],
    [34,24,24,34,44,50,55,66,80,96],
    [36,28,27,31,36,37,36,34,33,38],
    [36,27,28,34,39,43,46,49,52,56],
    [30,21,21,32,39,42,44,46,56,74],
    [35,26,26,31,38,44,52,61,76,91],
    [35,26,25,30,36,42,49,60,72,89],
    [36,25,23,34,45,51,59,73,88,93],
    [34,27,28,34,41,46,54,60,64,89],
    [36,29,29,35,41,49,55,63,72,94],
    [37,27,26,35,42,49,56,68,83,96],
    [36,26,23,34,44,50,57,66,80,95],
    [34,28,26,33,42,48,55,60,74,95],
    [34,27,29,35,43,49,52,57,67,90],
    [34,26,25,36,44,49,55,68,83,95],
    [32,27,26,[32,36],[36,43],[39,47],[42,51],[46,55],[52,63],[59,73]],
    [34,27,26,34,41,46,52,61,73,90],
    [32,23,23,32,43,49,55,68,88,98],
    [35,27,27,29,32,33,32,31,32,38],
    [34,28,30,36,43,47,50,57,65,86],
    [34,23,22,33,43,49,55,68,85,99]
  ];
  // Follow the outside of the old sleeve back up to the shoulder,
  // retaining each loose lock without retaining the painted forearm.
  const locks = {
    14:[209,73,54,49], 15:[141,56,55,46], 16:[175,62,52,45],
    17:[189,62,47,45], 18:[161,54,50,44], 19:[189,60,50,46],
    20:[188,56,46,44], 22:[183,64,55,47], 23:[162,54,48,47]
  };
  function silhouette(n,width,night=false) {
    const line = profiles[n] || profiles[0];
    const point = night ? (x,y) => x+','+y : (x,y) => `${(50+x*100/width).toFixed(2)}% ${(y/4.44).toFixed(2)}%`;
    const edge = side => {
      const path=[], hair = night || (n===18 && side<0) ? null : locks[n];
      if (hair) {
        const [tip, end, mid, root] = hair;
        path.push(point(side*width/2,tip-12),point(side*(end+10),tip),
          point(side*end,tip-5),point(side*mid,Math.min(154,tip-16)),point(side*root,110));
      } else path.push(point(side*width/2,95),point(side*48,95));
      line.forEach((v,i)=>{
        // On the long sleeves the finger tips, trailing silk and curled
        // tail overlap in height. Trace through the gap above the tail.
        if (side<0 && flowing(n) && levels[i]>=264) {
          if (levels[i]===264) {
            const notch = n===6
              ? [[-49,264],[-59,264],[-59,259],[-66,252],[-80,245]]
              : [[-29,265],[-51,265],[-51,242]];
            for (const [x,y] of notch) path.push(point(x,y));
            path.push(point(-width/2,242));
          }
          return;
        }
        if (side<0 && levels[i]>=243 && !flowing(n)) {
          // The tail tip can start just below her fingers.
          if (levels[i]===243) path.push(point(-width/2,238));
          return;
        }
        path.push(point(side*(Array.isArray(v) ? v[Number(side>0)] : v),levels[i]));
      });
      if (n===6 && side>0) path.push(point(61,300));
      path.push(point(side*width/2,310));
      return path;
    };
    if (night) return [...edge(1),point(width/2,444),point(-width/2,444),...edge(-1).reverse()].join(' ');
    return 'polygon('+['0 0','100% 0',...edge(1),'100% 100%','0 100%',...edge(-1).reverse()].join(',')+')';
  }
  function fit(pet,style,sheet) {
    pet.style.setProperty('--stage-contour',silhouette(style.n,sheet.width));
  }
  function unfit(pet) {
    delete pet.dataset.stage;
    for (const prop of ['--stage-look','--stage-nod','--bite-lift','--stage-contour','--dance-sway','--dance-lift'])
      pet.style.removeProperty(prop);
  }
  const bites = [1.12,2.61,4.2];
  const mealEnd = 5.35, tossPeriod = 1.43, tossLead = .53, tossEnd = tossLead + 4*tossPeriod + .63;
  const danceEnd = 5.85;
  // Unscored activities run for a fixed time.
  const acts = {bubbles:8.4, sparkler:8.6, magic:7.6, hologram:7.8, fireworks:10.4};
  function start(pet, root, kind, outfit, sheet, score = [], snack, mouth = 80, cues = {}) {
    const cat = pet.dataset.form === 'cat';
    pet.dataset.stage = kind;
    const style = sleeves(outfit,sheet);
    if (!cat) {
      fit(pet,style,sheet);
      root.innerHTML = scene(kind,outfit,sheet);
    }
    const left = !cat && rig(root,-1,style), right = !cat && rig(root,1,style);
    const keys = root.querySelectorAll('.yp-key');
    const bowEl = root.querySelector('.y-bow'), instrument = root.querySelector('.ys-instrument');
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
    let bite = 0, frame = 0, lastKey, throwCount = 0;
    const begin = cues.start ?? performance.now();
    const last = score.at(-1);
    const held = root.querySelector('.y-held'), other = root.querySelector('.y-other'), fixed = root.querySelector('.y-fixed');
    let cue = 0;
    const end = acts[kind] ? acts[kind] : kind === 'eat' ? mealEnd : kind === 'juggle' ? tossEnd
      : last ? last.time + last.duration + .62 : danceEnd;
    // Plan each hand independently. Prepare the next key during the rest
    // of that hand, even when the other hand is still playing.
    const lines = [[],[]], strokes = [-24];
    if (kind === 'piano') for (const note of score) {
      const key = window.YukiProps.sound.pianoKey(note.midi);
      lines[Number(key>=4)].push({time:note.time, key, x:(key-3.5)*21});
    }
    if (kind === 'violin') for (const note of score) {
      const distance = Math.min(64, note.duration*139);
      const sign = strokes.length%2 ? 1 : -1;
      strokes.push(sign*Math.min(34,sign*strokes.at(-1)+distance));
    }
    function fingertip(line,side,t) {
      let x = side*46, time = 0, press = 0, key;
      for (const note of line) {
        const delta = t-note.time;
        const travel = Math.min(.56,note.time-time-.10);
        x = mix(x,note.x,gentle(1+(delta+.055)/travel));
        if (delta>=-.135 && delta<.205) {
          press = ease((delta+.135)/.155)*(1-ease((delta-.055)/.15));
          key = note.key;
        }
        if (delta<0) break;
        time = note.time;
      }
      return {x,press,key};
    }
    function draw(ts) {
      const t = Math.max(0,(ts-begin)/1000);
      let i = 0;
      while (score[i+1] && t >= score[i+1].time) ++i;
      const note = score[i], upcoming = score[i+1];
      const phase = note ? clamp((t-note.time)/note.duration) : 0;
      const change = upcoming ? Math.min(.32,note.duration*.76) : 0;
      const reach = upcoming ? gentle((t-upcoming.time+.025+change)/change) : 0;
      const sway = sin(t*2.55);
      const up = gentle(t/.50), relax = gentle((t-end+.60)/.58);
      const weight = up*(1-relax);
      const reveal = ease((weight-.13)/.68);
      if (instrument) svg(instrument,'opacity',reveal);
      for (const prop of [held,other,fixed]) if (prop) svg(prop,'opacity',reveal);
      let tilt = 1.7*sway, dip = 0, shift = 0;
      if (kind === 'eat') {
        // The snack stays in the same grip through the pauses. Move the
        // remaining edge forward between bites, while the hands are low.
        let lift=0, open=0, chew=0, advance=0, arc=0;
        bites.forEach((at,j) => {
          const d = t-at, travel = [ .66,.56,.62 ][j];
          const raise = gentle(1+(d+.055)/travel);
          const lower = gentle((d-.10)/(.52+.035*j));
          lift += raise-lower;
          arc += sin(PI*raise)-.65*sin(PI*lower);
          open += ease((d+.22)/.17)*(1-ease((d+.035)/.115));
          if (d>0 && d<.76) chew += sin(d*PI*3.3)**2*(1-ease((d-.44)/.32));
          if (j<2) advance += gentle((d-.24)/.61);
        });
        dip = 4.4*lift + 1.35*chew; tilt = 2.6*lift + .9*arc;
        while (bite < bites.length && t >= bites[bite]) {
          window.YukiProps.bite(edible, bite++);
          cues.bite?.();
          if (bite===3) edible.style.opacity = '0';
        }
        if (cat) {
          pet.style.setProperty('--bite-lift',lift);
          edible.style.transform = `translateX(${-9*bite}%) scale(${1-.12*bite})`;
        } else {
          const finish = gentle((t-4.42)/.82);
          const grip = gentle(t/.44)*(1-finish);
          // Fold the tip towards the moving lower lip, keeping the tall
          // side of cake and the tail of the fish away from the eyes.
          // A cup is tipped towards her instead, with its rim on the lip.
          const cake = snack==='cake', bowl = window.YukiProps.isCup?.(snack);
          const roll = bowl ? mix(0,-19,lift)-arc*2 : mix(-8,cake ? 32 : snack==='taiyaki' ? 24 : 18,lift)+arc*4;
          const r = roll*PI/180;
          const lipX = (style.n===22 ? -1 : style.n ? 4 : 5) + (style.n ? 16:11)*sin(tilt*PI/180);
          const lipY = mouth+dip;
          const edge = bowl ? 9 : (cake ? 6:4)+advance*13;
          const tip = bowl ? -7 : cake ? 9-advance*4.5:0;
          const fx = mix(-21-advance*4,lipX-edge*cos(r)+tip*sin(r),lift)+arc*6;
          const fy = mix(151+advance*4,lipY-edge*sin(r)-tip*cos(r),lift);
          pos(lips,lipX,lipY);
          svg(lips,'ry',(4*open+.7*chew).toFixed(2));
          const tail = point(fx+43*cos(r)-6*sin(r),fy+43*sin(r)+6*cos(r));
          const hand = right(tail.x,tail.y,134+11*lift+4*arc,grip);
          pos(snackEl,fx+hand.x-tail.x,fy+hand.y-tail.y,roll);
          svg(snackEl,'opacity',ease((t-.22)/.2));
          const support = bowl ? 16 : 11+advance*9, under = bowl ? 15 : cake ? 16:11;
          left(fx+support*cos(r)-under*sin(r),fy+support*sin(r)+under*cos(r),-117-18*lift+4*arc,grip);
          shift = .07*arc+.065*lift;
        }
      } else if (kind === 'piano') {
        const l = fingertip(lines[0],-1,t), r = fingertip(lines[1],1,t);
        const playing = l.press>r.press ? l:r;
        const pressure = ease((playing.press-.76)/.24);
        const key = keys[playing.key];
        if (lastKey && lastKey !== key) {
          lastKey.classList.remove('on'); lastKey.removeAttribute('transform');
        }
        lastKey = key;
        if (key) {
          key.classList.toggle('on',pressure>.1);
          svg(key,'transform',`translate(0 ${pressure*4})`);
        }
        const float = .95*sin(3.1*t);
        left(l.x,210+12*l.press+float*(1-l.press),-8+5*l.press+float,weight);
        right(r.x,210+12*r.press-float*(1-r.press),9-5*r.press+float,weight);
        shift = (l.x+r.x)*.0025;
        dip = 3+.75*sin(2.9*t)+.65*playing.press; tilt = shift*18+.7*sway;
      } else if (kind === 'violin') {
        // A short note uses less bow. Both directions keep the horsehair on
        // the bridge and follow through with a relaxed wrist at the reversal.
        const distance = 68+mix(strokes[i],strokes[i+1],(.5-.5*cos(PI*phase)));
        const a = -9*PI/180;
        const bx = -34-distance*sin(a), by = 120+distance*cos(a);
        const grip = left(bx,by,-35+sin(phase*PI)**2*(i%2?-7:7),weight);
        pos(bowEl,grip.x,grip.y,-9);
        svg(bowEl,'opacity',reveal);
        const stop = n => n.stop ?? n.midi;
        const fret = 66+(mix(stop(note),stop(upcoming || note),reach)-60)*3;
        const neck = point(-30+fret*cos(a),120+fret*sin(a));
        const hand = right(neck.x,neck.y,-144+1.5*sway,weight);
        pos(instrument,hand.x-neck.x,hand.y-neck.y);
        tilt = -8+1.4*sway; dip = 4.5;
        shift = (distance-68)*.004;
      } else if (kind === 'guitar') {
        const a = -20*PI/180;
        const fret = 74 + mix(55-note.midi,55-(upcoming || note).midi,reach)*4;
        const neck = point(-16+cos(a)*fret,175+sin(a)*fret);
        const hand = right(neck.x,neck.y,-133+1.6*sway,weight);
        pos(instrument,hand.x-neck.x,hand.y-neck.y);
        // Start each pass before its note. Never reset the pick at a beat.
        let sweep = -16, roll = 0;
        for (const [j,n] of score.entries()) {
          const u = clamp(.5+(t-n.time-.018)/(j%2 ? .28:.306));
          if (u===0) break;
          sweep = mix(sweep,j%2 ? -16:18,ease(u));
          roll = sin(u*PI)**2*(j%2 ? -8:8);
        }
        left(-16-sin(a)*sweep+roll*.23,175+cos(a)*sweep,-37+roll,weight);
        dip = 2+1.1*sin(t*4.3); shift = sweep*.007;
      } else if (kind === 'dance') {
        const time = t-(score[0]?.time ?? .5);
        const beat = sin(time*PI/.8);
        const close = gentle((time-.95)/.72)*(1-gentle((time-2.23)/.75));
        const wave = gentle((time-2.52)/.70)*(1-gentle((time-3.76)/.78));
        for (const side of [-1,1]) {
          const trail = sin((time-.07*side)*PI/.8);
          const reach = mix(mix(83-12*side*trail,13,close),69-side*trail*12,wave);
          const height = mix(mix(124-44*side*trail,142+5*beat,close),44+8*beat,wave);
          const gesture = mix(mix(-104*side+trail*23,-202*side,close),-170*side+15*beat,wave);
          (side<0 ? left : right)(side*reach,height,gesture,weight);
        }
        tilt = beat*4;
        shift = beat*.85;
        pet.style.setProperty('--dance-sway',(-beat*5*weight)+'deg');
        pet.style.setProperty('--dance-lift',(-1.85*beat*beat*weight)+'%');
      } else if (kind === 'bubbles') {
        // Breathe in with the wand low, then blow a slow stream through the ring.
        const breath = .5-.5*cos(t*PI/1.3);
        const hand = right(27+sway,124-5*breath,150+4*sway,weight);
        left(-27,190+2*sway,-34,weight);
        pos(held,hand.x,hand.y,3*sway);
        tilt = -2.5+4*breath; dip = 1+2.5*breath;
        if (weight>.97 && breath>.52) cues.tip?.(hand.x-21,hand.y-41,t);
      } else if (kind === 'sparkler') {
        const burn = clamp((t-.9)/(end-2.1)), swing = sin(t*1.7);
        const hand = right(64+6*swing,150+5*sin(t*2.3),-94+7*swing,weight);
        left(-20,176+2*sway,48,weight);
        const roll = 7*swing, r = roll*PI/180;
        pos(held,hand.x,hand.y,roll);
        const px = mix(34,11,burn), py = mix(-54,-15,burn);
        svg(held.querySelector('.spark-rod'),'d',`M8 -10L${px} ${py}`);
        const core = held.querySelector('.spark-core');
        svg(core,'cx',px); svg(core,'cy',py); svg(core,'opacity',t>.6 && burn<1 ? 1 : 0);
        if (weight>.9 && t>.6 && burn<1) cues.tip?.(hand.x+px*cos(r)-py*sin(r),hand.y+px*sin(r)+py*cos(r),t);
        tilt = 5+2*swing; dip = 3;
      } else if (kind === 'magic') {
        // Three taps on the brim, then a flourish away from whatever comes out.
        const near = gentle((t-.7)/.5)*(1-gentle((t-2.75)/.35));
        const tap = [1.35,1.95,2.55].reduce((v,at)=>v+ease(1-Math.abs(t-at)/.2),0);
        const wide = gentle((t-2.8)/.55), wave = sin(t*4.1)*wide;
        const hat = left(-40-8*wide,210-6*wide,-22,weight);
        pos(other,hat.x,hat.y,-4*wide+2*sway);
        const hand = right(mix(mix(56,12,near),82,wide),mix(mix(146,176+13*tap,near),66+9*wave,wide),mix(mix(-60,150,near),-150+8*wave,wide),weight);
        pos(held,hand.x,hand.y,mix(mix(24,-62,near),38+16*wave,wide));
        tilt = mix(5,-5,wide); dip = 4*near;
        for (const [n,at] of [[1,2.72],[2,4.1],[3,5.4]]) if (cue<n && t>=at) { cue = n; cues.burst?.(hat.x-6,hat.y-48,n); }
      } else if (kind === 'hologram') {
        for (const s of [-1,1]) {
          const beat = t*(s<0 ? 9.4:8.6)+s, press = Math.max(0,sin(beat*1.9));
          (s<0 ? left:right)(s*(30+15*sin(beat*.63)),204+8*press,s*(8+5*sin(beat)),weight);
        }
        fixed.style.setProperty('--typed',clamp((t-.5)/(end-2.4)).toFixed(3));
        tilt = 2.4*sin(t*1.3); dip = 5;
      } else if (kind === 'fireworks') {
        // Point, gasp, then both arms up for the finale.
        const finale = gentle((t-6.1)/.7), pointing = .5-.5*cos(t*1.5), cheer = sin(t*5.6)*finale;
        right(mix(68+8*pointing,58,finale),mix(84-34*pointing,30+7*cheer,finale),-158-10*pointing,weight);
        left(mix(-24,-58,finale),mix(168,30-7*cheer,finale),mix(52,162,finale),weight);
        tilt = -7+2*sway; dip = -3;
      } else if (kind === 'musicbox') {
        // Slow ballet arms: a low circle that opens and closes overhead.
        const rise = .5-.5*cos(t*PI/2.7), open = sin(PI*rise);
        for (const s of [-1,1]) (s<0 ? left:right)(s*(26+46*open),mix(196,28,rise),s*mix(-28,-196,rise),weight);
        tilt = 5*sin(t*PI/2.7); shift = tilt*.12;
        pet.style.setProperty('--dance-sway',(-2.6*sin(t*PI/2.7)*weight)+'deg');
      } else if (kind === 'concert') {
        const time = t-(score[0]?.time ?? .5), beat = sin(time*PI/.8), swell = .5-.5*cos(time*PI/3.2);
        const hand = right(25+beat,119,148+3*beat,weight);
        pos(held,hand.x,hand.y,-12+2*beat);
        left(-mix(58,76,swell)-8*beat,mix(150,38,swell)+6*beat,mix(100,168,swell)+9*beat,weight);
        tilt = 4.5*beat; dip = 1.5+1.5*beat; shift = beat*.8;
        pet.style.setProperty('--dance-sway',(-4*beat*weight)+'deg');
        pet.style.setProperty('--dance-lift',(-1.6*beat*beat*weight)+'%');
      } else if (kind === 'juggle') {
        // A single curve joins each catch to the following release. Match
        // both components of the ball velocity at the ends of the parabola.
        const hold=.46, flight=tossPeriod-hold, radius=60, height=134, level=143;
        const clock = Math.max(hold/2,t-tossLead+hold/2);
        const index = Math.min(4,Math.floor(clock/tossPeriod));
        const u = Math.min(index===4 ? hold/2:tossPeriod,clock-index*tossPeriod);
        const side = index%2 ? 1:-1;
        const air = clamp((u-hold)/flight), arc = 4*air*(1-air);
        const v = clamp(u/hold), h = v*(1-v);
        const offset = radius+hold*(2*radius/flight)*h;
        const cradle = level+hold*(4*height/flight)*h*(1-.68*h);
        const close = gentle((t-tossEnd+.71)/.46);
        const spread = mix(offset,17,close);
        const receiving = u<hold ? 0 : ease((air-.30)/.70);
        const opened = ease((u-hold)/.19);
        // The empty palm is already travelling down when the ball arrives.
        // Ease the follow-through on both sides of the contact.
        const follow = a => a*Math.exp(-12*a)*(1-ease((a-.19)/.2));
        const drift = follow(flight*air), gather = follow(flight*(1-air));
        const ballX = side*(u<hold ? spread : radius*(1-2*air));
        const ballY = u<hold ? cradle : level-height*arc;
        let grip;
        for (const s of [-1,1]) {
          const throwing = s===side;
          const palmY = throwing ? mix(cradle,193,ease(air/.8))-drift*4*height/flight : mix(193,level,receiving)-gather*4*height/flight;
          const palmX = throwing ? mix(spread,57,opened)-drift*2*radius/flight : mix(57,radius,receiving)-gather*2*radius/flight;
          const bring = throwing ? 0 : close;
          const hand = (s<0?left:right)(s*mix(palmX,17,bring),palmY,-s*(124+9*sin(air*PI)**2),weight);
          if (throwing) grip=hand;
        }
        pos(yarn,air ? ballX:grip.x,(air ? ballY:grip.y)-12,(index+ease(air))*235);
        svg(yarn,'opacity',ease((t-.3)/.19)*(1-ease((t-tossEnd+.6)/.25)));
        if (throwCount<4 && clock>=throwCount*tossPeriod+hold) { throwCount++; cues.toss?.(); }
        tilt = ballX*.068; dip = 2+3*h-6*arc;
        shift = ballX*.006;
      }
      if (!cat) {
        if (note && !upcoming) dip += 7*ease((phase-.64)/.36);
        pet.style.setProperty('--stage-look',(tilt*weight).toFixed(2)+'deg');
        pet.style.setProperty('--stage-nod',(dip*weight/444*100).toFixed(2)+'%');
        cues.sway?.(shift*weight);
      }
      if (t<end) frame = requestAnimationFrame(draw);
    }
    if (kind !== 'reach') draw(begin);
    const stop = () => {
      cancelAnimationFrame(frame); unfit(pet);
      root.replaceChildren();
    };
    stop.duration = end;
    if (kind === 'reach') stop.point = (x,y,weight) => {
      const angle = -90+Math.atan2(y-110,Math.max(25,x-25))*180/PI;
      left(-42-16*weight,206-6*weight,13,weight);
      const palm = right(x,y,angle,weight);
      pet.style.setProperty('--stage-look',((y-110)*.045*weight)+'deg');
      pet.style.setProperty('--stage-nod',Math.max(0,(y-165)*.006*weight)+'%');
      return palm;
    };
    return stop;
  }
  // Support the body first, then rest one forearm over the other. The
  // crop follows the front edge of the desk throughout the seated motion.
  function rest(pet,root,outfit,sheet) {
    const style = sleeves(outfit,sheet);
    fit(pet,style,sheet);
    pet.dataset.stage='desk';
    root.innerHTML=scene('desk',outfit,sheet);
    // Keep the tabletop behind her chin, the sleeves above it, and
    // intersect both torso layers with the same moving edge.
    const table=document.createElementNS('http://www.w3.org/2000/svg','svg');
    table.setAttribute('viewBox','-222 0 444 444');
    table.setAttribute('aria-hidden','true');
    table.classList.add('y-desk-layer');
    table.innerHTML=window.YukiProps.desk();
    pet.querySelector('.yuki-crop').before(table);
    const desk=table.querySelector('.yp-desk'), coat=root.querySelector('.desk-torso');
    const clipping=root.querySelector('#ys-edge rect'), shadow=table.querySelector('.desk-shade');
    const hands=[rig(root,1,style),rig(root,-1,style)];
    function draw(t) {
      const show=gentle(t/.36), sit=gentle((t-.18)/.48), bow=gentle((t-.55)/.44);
      const lower=105*sit+(style.n===0 ? 77:89)*bow;
      const height=(1-show)*191;
      pos(desk,0,height); svg(desk,'opacity',ease(show*2));
      pos(coat,0,lower);
      svg(shadow,'opacity',.19*bow);
      const set = (key,value) => pet.style.setProperty(key,value);
      const rim=263+height+23*bow;
      svg(clipping,'height',rim);
      set('--desk-cut',Math.max(0,(444-rim)/4.44)+'%');
      set('--desk-drop',lower/4.44+'%');
      set('--desk-zone',(lower-98)/4.44+'%');
      set('--stage-look',(-5*sit-17*bow)+'deg');
      hands.forEach((aim,i)=>{
        const side = i ? -1:1;
        const lift=gentle((t-.018*i)/.30);
        const reach=gentle((t-.24-.035*i)/.32);
        const fold=gentle((t-.48-.108*i)/.31);
        const plant=gentle((t-.46-.05*i)/.35);
        const tx=mix(mix(48,69,reach),-42,fold)*side;
        const ty=mix(mix(214,284,reach),i?299:283,fold)-sin(PI*fold)*(i?11:6);
        aim(tx,ty,side*mix(8+19*reach,91,fold),lift,lower,plant);
      });
      return lower/444;
    }
    function stop() {
      table.remove(); root.replaceChildren(); unfit(pet);
      for(const key of ['--desk-cut','--desk-drop','--desk-zone']) pet.style.removeProperty(key);
    }
    return {draw,stop};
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
    const style = sleeves(outfit,sheet);
    fit(pet,style,sheet);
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
      unfit(pet);
    };
    stop.point = (angle,time) => {
      svg(leg,'transform',`rotate(${-angle} ${pivot} ${knee})`);
      const r = angle*PI/180, length = 425-knee;
      const weight = gentle(time/.28)*(1-gentle((time-.33)/.31));
      const counter = sin(PI*clamp((time-.09)/.49));
      left(-58-counter*19,196-counter*13,19+counter*11,weight);
      right(65+counter*6,203-counter*7,-17-counter*5,weight);
      pet.style.setProperty('--stage-look',(5+angle*.12)*weight+'deg');
      return {x:pivot+length*sin(r)+9*cos(r),y:knee+length*cos(r)-9*sin(r)};
    };
    return stop;
  }
  // Sleep uses the same seam landmarks and fabric cutouts, but its
  // shoulders, elbows and wrists are all expressed in mattress coordinates.
  function nightParts(outfit,sheet) {
    const style=sleeves(outfit,sheet), {n,ex,ey,wx,wy}=style;
    return {
      n, ex, ey, wx, wy, locks:locks[n],
      cutoff:silhouette(n,sheet.width,true),
      defs:panels(style,sheet).replace('<image ', '<image class="yn-sheet" '),
      coat:n ? '' : torso(sheet.width),
      folds:looseSleeves(style),
      arm:side=>armArt(side,style), hand:side=>handArt(side,'desk'),
      join(root,side) {
        const draw=rig(root,side,style);
        return (pose,angle,compression)=>draw(0,0,angle,1,0,compression,pose);
      }
    };
  }
  window.YukiStage = {start, rest, kick, legShape, nightParts, musicBox: extras.musicbox.fixed};
})();
