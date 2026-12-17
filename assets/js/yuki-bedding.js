/* Yuki's futon in the same 444-unit space as her pose rig. The body
   sits between back() and front(). The parent rig owns the toy and clock. */
(() => {
  'use strict';
  let serial = 0;
  const palette = {rose:'#ad6e91', plum:'#776299'};
  const clamp = x => Math.max(0, Math.min(1, x));
  const round = x => Math.round(x * 10) / 10;
  const stops = colors => colors.map((c,i) =>
    `<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('');
  const grad = (id,...colors) =>
    `<linearGradient id="${id}" x2="0" y2="1">${stops(colors)}</linearGradient>`;
  const star = '<path d="M0 -10L3 -3.6L10 -2L5 3L6 9L0 6L-6 9L-5 3L-10 -2L-3 -3.6Z"/>';
  function back() {
    const id = 'yn-m'+(++serial);
    // Shallow channels in the stuffed roll around the edge of the futon.
    const tucks = Array.from({length:16},(_,i) => {
      const x = i*30-225, lean = -x*.06;
      return `<g transform="translate(${x} 424) skewX(${lean})">
        <path d="M-1 12Q-5 5 0 -12Q-1 2 4 12" fill="#9c5788" opacity=".18"/>
        <path d="M-3 8Q-7 1 -3 -7" fill="none" stroke="#fff4e6" stroke-width="2" opacity=".5"/>
      </g>`;
    }).join('');
    return `<g class="yn-bed" stroke-linejoin="round" stroke-linecap="round">
      <defs>
        ${grad(id+'-base','#ebc8df','#ffdbe1','#edb4cb','#c890b2')}
        ${grad(id+'-top','#edbbd3','#ffe3e9','#ffe9eb')}
        ${grad(id+'-case','#fff9fa','#fff5ed','#e3d6ec','#ceb9d9')}
        <radialGradient id="${id}-fluff" cx=".44" cy=".37" r=".71">
          ${stops(['#fffcf6','#fff6f5','#ebddef','#d1b8d6'])}
        </radialGradient>
      </defs>
      <ellipse cy="437" rx="249" ry="7" fill="#422454" opacity=".13"/>
      <path d="M-214 387Q-245 387 -250 411Q-254 434 -219 438Q-10 444 220 438Q253 435 250 410Q247 388 216 387Z"
        fill="url(#${id}-base)" stroke="${palette.rose}" stroke-width="2.2"/>
      ${tucks}
      <path d="M-248 422Q-241 434 -211 434Q0 440 213 434Q243 432 248 421" fill="none" stroke="#f7dbea" stroke-width="2.3" opacity=".65"/>
      <path d="M-214 387Q-242 387 -246 406Q-244 416 -221 415Q0 417 219 415Q241 415 245 405Q240 387 218 387Z"
        fill="url(#${id}-top)" stroke="#c08aae" stroke-width="2"/>
      <path d="M-237 411Q-189 417 0 414T236 411" fill="none" stroke="#fff4ee" stroke-width="2.4"/>
      <ellipse cx="-151" cy="391" rx="90" ry="11" fill="#974c89" opacity=".2"/>
      <g stroke="#ad89b4" stroke-width="1.8">
        <path class="yn-cushion" fill="url(#${id}-case)"/>
        <path d="M-197 385Q-102 401 -81 377M-90 383l-6 -8m10 6l-1 -7" fill="none" stroke="#c7accb" stroke-width="1.6"/>
        <g class="yn-ear">
          <path d="M-241 365Q-246 339 -242 340L-223 353Q-202 347 -192 351L-179 339Q-176 340 -178 361Q-157 382 -185 391Q-212 397 -233 390Q-247 384 -241 365Z"
          fill="url(#${id}-fluff)"/>
          <path d="M-239 347L-230 355L-238 360ZM-189 354L-182 346L-182 358Z" fill="#f8c6d8" stroke="none"/>
          <path d="M-234 369q3 5 8 0m13 0q4 5 8 0m-18 6q2 3 4 0q2 3 4 0" stroke="#8f6579" fill="none"/>
          <path d="M-239 376l5 1m-4 3h4m23 -3l5 -1m-5 4h4" stroke="#edaec2" stroke-width="1.5"/>
        </g>
      </g>
      <ellipse class="yn-indent" cx="-157" cy="378" rx="45" ry="8" fill="#734775" opacity=".17"/>
    </g>`;
  }
  function toy() {
    const id = 'yn-t'+(++serial);
    return `<g class="yn-toy" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.7" stroke="#a77e85">
      <defs>${grad(id,'#fffcf3','#fff3e4','#ead4d7')}</defs>
      <path d="M8 21C22 12 30 8 30 15Q32 23 11 28" fill="#ac8991"/>
      <ellipse cy="17" rx="19" ry="18" fill="url(#${id})"/>
      <path d="M-25 -17L-26 -34Q-26 -39 -10 -27Q0 -30 10 -27Q25 -39 26 -35L25 -16C37 13 -34 15 -25 -17Z" fill="url(#${id})"/>
      <path d="M-24 -16L-25 -34Q-25 -36 -10 -26L-4 -27Q-5 -11 -26 -9Z" fill="#99777d" stroke="none"/>
      <path d="M25 -17L25 -34Q24 -36 10 -26L5 -27Q12 -22 14 -16T26 -9Z" fill="#f5b578" stroke="none"/>
      <path d="M-22 -30L-14 -25L-21 -21ZM22 -30L14 -25L22 -21Z" fill="#ffbdc2" stroke="none"/>
      <path d="M-16 -10Q-13 -6 -9 -10M9 -10Q13 -6 16 -10M-5 -5Q-2 -1 0 -6Q2 -1 5 -5" fill="none" stroke="#654857" stroke-width="2"/>
      <path d="M-21 -6l5 1M16 -5l5 -1" stroke-width="2.8" stroke="#f2b6b2"/>
      <g fill="url(#${id})">
        <ellipse cx="-15" cy="11" rx="7" ry="6"/><ellipse cx="15" cy="11" rx="7" ry="6"/>
        <ellipse cx="-12" cy="29" rx="8" ry="7"/><ellipse cx="12" cy="29" rx="8" ry="7"/>
      </g>
      <path d="M0 14C-8 8 -10 17 0 21C10 17 8 8 0 14Z" fill="#f0a8bd" stroke="none"/>
    </g>`;
  }
  function front() {
    const id = 'yn-q'+(++serial);
    return `<g class="yn-quilt" stroke-linecap="round" stroke-linejoin="round">
      <defs>
        ${grad(id+'-cover','#e7dafa','#cfbce9','#c0a9dc','#a38dc8')}
        ${grad(id+'-fold','#e8ddfd','#c7b5e7','#af98ce')}
        ${grad(id+'-binding','#fffbed','#ffeaf0','#eecfdc')}
        <clipPath id="${id}-cut"><path class="yn-mask"/></clipPath>
      </defs>
      <path class="yn-shell" fill="url(#${id}-cover)" stroke="${palette.plum}" stroke-width="2.4"/>
      <g clip-path="url(#${id}-cut)">
        <path class="yn-seam" fill="#8269ad" opacity=".28"/>
        <path class="yn-loft" fill="url(#${id}-fold)" stroke="#b79dcd" stroke-width="1.5"/>
        <path class="yn-sheen" fill="none" stroke="#fff3fd" stroke-width="3" opacity=".42"/>
        <path class="yn-tuck" fill="#73549d" opacity=".3"/>
        <path class="yn-pleat" fill="url(#${id}-fold)" stroke="#ae97cb" stroke-width="1.8"/>
        <path class="yn-gleam" fill="none" stroke="#fbeefd" stroke-width="3.5" opacity=".46"/>
        <g fill="#fff3d4" stroke="#af86ac" stroke-width="1.3">
          <path class="yn-moon" d="M10 -17A19 19 0 1 0 17 10A17 17 0 0 1 10 -17Z"/>
          <g class="yn-twinkle">${star}</g>
          <g class="yn-spark">${star}</g>
          <g class="yn-dust">${star}</g>
        </g>
      </g>
      <path class="yn-hem" stroke="#a881ad" stroke-width="2" fill="url(#${id}-binding)"/>
      <path class="yn-stitches" stroke-width="1.45" stroke-dasharray="4 4.5" stroke="#c693b1" fill="none"/>
    </g>`;
  }

  // The cuff moves with the hand. The foot edge stays tucked into the
  // mattress. Each ridge follows the nearest part of the body underneath.
  function bind(root) {
    const parts = {};
    for (const name of ['cushion','indent','ear','mask','shell','seam','loft',
      'sheen','tuck','pleat','gleam','moon','twinkle','spark','dust','hem','stitches'])
      parts[name] = root.querySelector('.yn-'+name);
    // Most folds rest while Yuki breathes. Avoid reparsing their SVG paths.
    const last = {};
    function update(key,attr,value) {
      const slot = key+attr;
      if (last[slot] === value) return;
      parts[key].setAttribute(attr,value);
      last[slot] = value;
    }
    const set = (key,d) => update(key,'d',d);
    const pin = (key,x,y,s,angle) => update(key,'transform',
      `translate(${round(x)} ${round(y)}) rotate(${round(angle)}) scale(${s.toFixed(3)})`);

    return function draw({cover=0,roll=0,breath=0,load=0,knee=0,lift=0}={}) {
      const c = clamp(cover), b = clamp((breath+1)*.5)*2-1;
      const r = clamp(roll), k = clamp(knee), p = clamp(load);
      // The middle of the pillow sinks. Its two ends puff out under load.
      const pit = round(348+27*p-b*p), rim = round(350-p*6);
      set('cushion',`M-213 356Q-203 ${rim} -194 ${rim}C-176 ${rim} -180 ${pit} -157 ${pit}
        S-118 ${rim} -96 ${rim+9}Q-74 ${rim+15} -80 379Q-81 396 -122 395L-211 391Z`);
      update('ear','transform',`rotate(${round(-4*p)} -193 391)`);
      update('indent','cy',pit+3);
      update('indent','opacity',(.22*p).toFixed(2));

      const left = round(175-231*c+5*c*r);
      const x = u => round(left+(238-left)*u);
      const head = round(339-c*(29+5*b+19*r)-54*lift);
      const crest = round(334-c*(47+13*r+17*k)-38*lift);
      const toe = round(340-22*c-4*k-14*lift);
      const hollow = round((head+crest)/2+13*c-6*r);
      const shoulder = round(head+14);
      const hem = round(left-12-18*c-4*r);
      // Creases relax into one stack of fabric when the foot is folded.
      const depth = (base,spread) => round(base+c*(spread-base));
      const cuff = `M${left} ${head}Q${x(.03)} ${head+33} ${left-2} 375Q${left-3} 395 ${hem} 414`;
      const lower = `C${x(.04)} ${depth(423,428)} ${x(.16)} ${depth(415,395)} ${x(.32)} ${depth(419,408)}
        S${x(.5)} ${depth(421,425)} ${x(.64)} ${depth(418,414)}S${x(.85)} 420 228 415Q250 414 237 379`;
      const shape = `${cuff}${lower}C234 ${toe+12} ${x(.89)} ${toe-4} ${x(.75)} ${toe}
        C${x(.63)} ${toe-4} ${x(.65)} ${crest} ${x(.49)} ${crest}
        Q${x(.36)} ${crest-2} ${x(.27)} ${hollow}
        Q${x(.095)} ${head-depth(5,24)} ${left} ${head}Z`;
      set('shell',shape); set('mask',shape);

      // Front and back baffles keep their own crests and overlap as
      // the cover slides to the foot of the bed.
      const dip = round(363-12*c-8*r-3*b*c);
      set('seam',`M${x(.27)} ${hollow}Q${x(.19)} ${shoulder} ${x(.16)} 351
        Q${x(.2)} ${shoulder+6} ${x(.31)} ${hollow-4}Z
        M${x(.74)} ${toe}Q${x(.6)} ${toe-2} ${x(.51)} ${dip}
        Q${x(.66)} ${toe+5} ${x(.76)} ${toe}Z`);
      const loft = `M${left-5} 385Q${x(.15)} ${shoulder-8} ${x(.36)} ${dip}
        C${x(.51)} ${crest+6} ${x(.76)} ${toe-16} ${x(.86)} ${dip+1}Q${x(.93)} ${toe+5} 244 369`;
      set('loft',loft+'V425H'+(hem-5)+'Z');
      set('sheen',`M${x(.39)} ${dip+1}Q${x(.6)} ${crest-3} ${x(.79)} ${dip-13}M${x(.03)} 371Q${x(.17)} ${shoulder-3} ${x(.31)} ${dip}`);
      set('tuck',`M${x(.36)} ${dip}Q${x(.27)} ${dip-14} ${x(.2)} ${dip-11}Q${x(.32)} ${dip-5} ${x(.37)} ${dip+9}Z
        M${x(.86)} ${dip+1}Q${x(.81)} ${dip+5} ${x(.8)} 382Q${x(.83)} ${dip+10} ${x(.93)} ${dip-3}Z`);
      const mid = round(386-25*c-7*r), join = round(389-c*9);
      set('pleat',`M${hem-4} 414Q${x(.17)} ${mid-12} ${x(.34)} ${join}
        Q${x(.54)} ${mid-22} ${x(.73)} ${join+2}
        Q${x(.86)} ${mid-14} 246 394V432H${hem-6}Z`);
      set('gleam',`M${x(.37)} ${join+1}Q${x(.54)} ${mid-13} ${x(.67)} ${join-3}M${x(.78)} ${join-1}Q${x(.87)} ${mid-1} 232 388`);
      // Appliqués keep their proportions, disappearing inside the folds.
      pin('moon',x(.48),mid-21-k*7-r*4,.33+.65*c,-14+11*r);
      pin('twinkle',x(.17),head+20,.15+.84*c,12-8*b);
      pin('spark',x(.76),dip+12,.45+.65*c,13-12*k);
      pin('dust',x(.52),join+5,.18+.62*c,-10+12*r);
      set('hem',`${cuff}${lower}Q230 ${toe+3} ${x(.79)} ${toe-1}
        Q${x(.84)} ${toe+4} 224 379Q229 400 220 401
        C${x(.81)} 406 ${x(.78)} ${depth(402,391)} ${x(.63)} ${depth(404,401)}S${x(.47)} ${depth(406,404)} ${x(.32)} ${depth(405,394)}S${x(.1)} 404 ${hem+depth(16,28)} 404
        Q${left+10} 389 ${left+12} 367Q${x(.05)+14} ${head-11} ${left} ${head}Z`);
      set('stitches',`M${left+6} ${head+4}Q${left+15} 372 ${hem+depth(9,15)} 409
        C${x(.09)} 417 ${x(.16)} ${depth(408,388)} ${x(.32)} ${depth(412,401)}S${x(.49)} 415 ${x(.63)} ${depth(411,407)}S${x(.85)} 411 225 408Q235 406 231 381`);
      return {x:left,y:head};
    };
  }
  window.YukiBedding = {back,front,toy,bind};
})();
