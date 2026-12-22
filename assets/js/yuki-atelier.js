/* Yuki's atelier: the drawings behind the level 13-50 rewards. New headwear, things worn on her back, snacks and the
   places that open up behind her. Everything is inline SVG, so it stays sharp in the photo booth and weighs nothing
   until a visitor reaches it. Loaded before yuki-wardrobe.js and yuki-props.js, which add these to their own tables. */
(() => {
  'use strict';
  const range = (n, f) => Array.from({length: n}, (_, i) => f(i)).join('');
  // Fixed "random" numbers: the same scene always has its stars in the same places.
  function dice(seed) {
    let s = seed >>> 0;
    return (a = 1, b) => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      const u = s / 4294967296;
      return b === undefined ? u * a : a + u * (b - a);
    };
  }
  const n1 = v => v.toFixed(1);
  const star4 = (x, y, r, fill, extra = '') => `<path d="M${n1(x)} ${n1(y - r)}Q${n1(x + r * .16)} ${n1(y - r * .16)} ${n1(x + r)} ${n1(y)}Q${n1(x + r * .16)} ${n1(y + r * .16)} ${n1(x)} ${n1(y + r)}Q${n1(x - r * .16)} ${n1(y + r * .16)} ${n1(x - r)} ${n1(y)}Q${n1(x - r * .16)} ${n1(y - r * .16)} ${n1(x)} ${n1(y - r)}Z" fill="${fill}"${extra}/>`;

  /* ---------- headwear ----------
     Same keys as yuki-wardrobe.js: w in head widths, ax/ay the point of the drawing that sits on the crown. */
  const name = (en, tw, cn) => ({en, 'zh-TW': tw, 'zh-CN': cn});
  const accessories = {
    deerstalker: {w: 1.12, ax: .5, ay: .8, name: name('Deerstalker', '獵鹿帽', '猎鹿帽'),
      svg: `<svg viewBox="0 0 110 74"><defs><pattern id="yk-tweed" width="13" height="13" patternUnits="userSpaceOnUse"><rect width="13" height="13" fill="#a57749"/><path d="M0 4h13M0 9.500h13" stroke="#7d5431" stroke-width="2" opacity=".55"/><path d="M4 0v13M9.500 0v13" stroke="#e0bd8c" stroke-width="1.3" opacity=".6"/></pattern></defs>
        <path d="M4 55Q8 44 24 46L23 60Q12 65 4 55Z" fill="#8a6039" stroke="#5e3d22" stroke-width="2" stroke-linejoin="round"/><path d="M106 55Q102 44 86 46L87 60Q98 65 106 55Z" fill="#8a6039" stroke="#5e3d22" stroke-width="2" stroke-linejoin="round"/>
        <path d="M17 57Q15 16 55 13Q95 16 93 57Q55 68 17 57Z" fill="url(#yk-tweed)" stroke="#5e3d22" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M55 13Q50 36 52 62M55 13Q33 26 30 60M55 13Q77 26 80 60" fill="none" stroke="#5e3d22" stroke-width="1.4" opacity=".55"/>
        <path d="M24 52Q22 27 42 18Q34 34 35 56ZM86 52Q88 27 68 18Q76 34 75 56Z" fill="#96683e" stroke="#5e3d22" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M54 12Q40 -1 34 8T54 14Q69 -1 76 8T54 14" fill="#f0ddbb" stroke="#8f6c43" stroke-width="1.8" stroke-linejoin="round"/><circle cx="55" cy="12.500" r="3.600" fill="#f0ddbb" stroke="#8f6c43" stroke-width="1.600"/></svg>`},
    glasses: {w: .8, ax: .5, ay: .5, dy: .62, name: name('Round glasses', '圓框眼鏡', '圆框眼镜'),
      svg: `<svg viewBox="0 0 100 40"><path d="M3 15L12 18M97 15L88 18" stroke="#6b4a3a" stroke-width="3" stroke-linecap="round"/>
        <g fill="#eaf6ff" fill-opacity=".26" stroke="#6b4a3a" stroke-width="3"><circle cx="28" cy="20" r="16.500"/><circle cx="72" cy="20" r="16.500"/></g><path d="M44 18Q50 12 56 18" fill="none" stroke="#6b4a3a" stroke-width="3"/>
        <path d="M18 17Q21 10 28 9M62 17Q65 10 72 9" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round" opacity=".9"/></svg>`},
    foxmask: {w: .62, ax: .5, ay: .5, name: name('Fox mask', '狐狸面具', '狐狸面具'),
      svg: `<svg viewBox="0 0 72 72"><path d="M8 26L6 4L26 14Q36 11 46 14L66 4L64 26Q69 46 50 58Q42 68 36 69Q30 68 22 58Q3 46 8 26Z" fill="#fffaf2" stroke="#8d6f66" stroke-width="2.200" stroke-linejoin="round"/>
        <path d="M11 9L23 16Q16 19 13 25ZM61 9L49 16Q56 19 59 25Z" fill="#e2454b"/><path d="M16 36Q24 31 31 40Q22 43 16 36ZM56 36Q48 31 41 40Q50 43 56 36Z" fill="#3c2730"/><path d="M14 33Q24 26 33 38M58 33Q48 26 39 38" fill="none" stroke="#e2454b" stroke-width="2.600" stroke-linecap="round"/>
        <path d="M36 18V28M30 20L33 28M42 20L39 28" stroke="#e2454b" stroke-width="2.600" stroke-linecap="round"/><path d="M32 54Q36 51 40 54Q38 59 36 59Q34 59 32 54Z" fill="#3c2730"/><path d="M36 59Q32 64 28 61M36 59Q40 64 44 61" fill="none" stroke="#8d6f66" stroke-width="1.700" stroke-linecap="round"/>
        <path d="M12 46L21 48M13 52L22 52M60 46L51 48M59 52L50 52" stroke="#e2454b" stroke-width="1.900" stroke-linecap="round"/><path d="M66 24Q76 30 70 44M70 44L66 52M70 44L74 53" fill="none" stroke="#e2454b" stroke-width="2.400" stroke-linecap="round"/><circle cx="70" cy="43" r="3" fill="#ffcf5a"/></svg>`},
    phantomhat: {w: .92, ax: .5, ay: .87, name: name('Phantom top hat', '怪盜禮帽', '怪盗礼帽'),
      svg: `<svg viewBox="0 0 110 92"><defs><linearGradient id="yk-silk"><stop stop-color="#c9d0ea"/><stop offset=".3" stop-color="#fff"/><stop offset=".72" stop-color="#f1f3fd"/><stop offset="1" stop-color="#b8c0df"/></linearGradient></defs>
        <path d="M72 58Q100 40 98 6Q82 16 70 46Z" fill="#6f8fe8" stroke="#3f5bb0" stroke-width="1.600" stroke-linejoin="round"/><path d="M72 58Q88 38 95 13" fill="none" stroke="#dbe6ff" stroke-width="1.700"/>
        <ellipse cx="55" cy="75" rx="52" ry="12.500" fill="url(#yk-silk)" stroke="#8088ad" stroke-width="2.200"/><path d="M25 73L20 16Q55 5 90 16L85 73Q55 84 25 73Z" fill="url(#yk-silk)" stroke="#8088ad" stroke-width="2.200" stroke-linejoin="round"/>
        <ellipse cx="55" cy="16" rx="35" ry="7.500" fill="#fff" stroke="#a9b0d0" stroke-width="1.600"/><path d="M23 55Q55 66 87 55L85.500 71Q55 82 24.500 71Z" fill="#2f3f86"/><path d="M23 55Q55 66 87 55" fill="none" stroke="#f1cf6b" stroke-width="1.800"/>
        <path d="M70 61L80 53L83 66ZM70 61L60 57L61 71Z" fill="#c33850" stroke="#8a2138" stroke-width="1.200" stroke-linejoin="round"/><circle cx="70.500" cy="62.500" r="4.200" fill="#ffd76a" stroke="#b98a22" stroke-width="1.200"/></svg>`},
    moonpin: {w: .36, ax: .5, ay: .4, name: name('Crescent hairpin', '月牙髮飾', '月牙发饰'),
      svg: `<svg viewBox="0 0 48 62"><defs><linearGradient id="yk-moon" x2=".6" y2="1"><stop stop-color="#fff6cf"/><stop offset="1" stop-color="#eeb64a"/></linearGradient></defs><path d="M32 4A20 20 0 1 0 42 32A17 17 0 1 1 32 4Z" fill="url(#yk-moon)" stroke="#b9812c" stroke-width="1.700" stroke-linejoin="round"/>
        ${star4(33, 19, 7, '#b99cff', ' stroke="#7d5fd0" stroke-width="1"')}<path d="M16 41V50M26 42V54" stroke="#d9a748" stroke-width="1.500"/>${star4(16, 53, 5, '#fff0b5', ' stroke="#d9a748"')}<path d="M26 54Q21 60 26 62Q31 60 26 54Z" fill="#a98cf2"/></svg>`},
    visor: {w: 1.05, ax: .5, ay: .5, dy: .2, name: name('Holo visor', '全息護目鏡', '全息护目镜'),
      svg: `<svg viewBox="0 0 120 46"><defs><linearGradient id="yk-visor"><stop stop-color="#39e2ff"/><stop offset=".48" stop-color="#8d7bff"/><stop offset="1" stop-color="#ff5cbc"/></linearGradient></defs><path d="M2 22Q20 11 60 11T118 22" stroke="#1d2032" stroke-width="7" fill="none"/>
        <path d="M14 13Q60 1 106 13Q113 15 112 24Q111 38 97 39L74 39Q66 38 60 31Q54 38 46 39L23 39Q9 38 8 24Q7 15 14 13Z" fill="#171a2b" stroke="#3c425f" stroke-width="2.500"/><path d="M18 17Q60 7 102 17Q106 18 105 25Q104 33 95 34L76 34Q68 33 60 24Q52 33 44 34L25 34Q16 33 15 25Q14 18 18 17Z" fill="url(#yk-visor)"/>
        <path d="M22 21Q40 14 57 14M74 30L90 16M81 30L95 18" stroke="#fff" stroke-width="2.600" fill="none" stroke-linecap="round" opacity=".7"/><circle cx="8" cy="24" r="4" fill="#ff5cbc"/><circle cx="112" cy="24" r="4" fill="#39e2ff"/></svg>`},
    icecrown: {w: .74, ax: .5, ay: .92, name: name('Ice crown', '冰晶皇冠', '冰晶皇冠'),
      svg: `<svg viewBox="0 0 110 76"><defs><linearGradient id="yk-ice" x2=".35" y2="1"><stop stop-color="#fff"/><stop offset=".5" stop-color="#c5efff"/><stop offset="1" stop-color="#77b9ee"/></linearGradient></defs><g fill="url(#yk-ice)" stroke="#5c93cf" stroke-width="1.700" stroke-linejoin="round">
        <path d="M8 64L4 32L17 44L22 66ZM102 64L106 32L93 44L88 66Z"/><path d="M20 66L22 18L36 40L40 68ZM90 66L88 18L74 40L70 68Z"/><path d="M36 68L55 3L74 68Q55 74 36 68Z"/><path d="M7 63Q55 80 103 63L101 71Q55 86 9 71Z"/></g>
        <path d="M55 3L55 71M22 18L31 66M88 18L79 66M46 34L55 45L64 34" stroke="#fff" stroke-width="1.500" fill="none" opacity=".85"/><path d="M55 40L61 49L55 58L49 49Z" fill="#8f7bf0" stroke="#fff" stroke-width="1.500"/>${star4(28, 12, 5, '#fff')}${star4(98, 27, 4, '#fff')}</svg>`},
    halo: {floats: true, w: .9, ax: .5, ay: .5, dy: -.29, name: name('Star halo', '星環光圈', '星环光圈'),
      svg: `<svg viewBox="0 0 120 44"><defs><linearGradient id="yk-halo"><stop stop-color="#ffd76a"/><stop offset=".5" stop-color="#fffbe0"/><stop offset="1" stop-color="#ffc6ec"/></linearGradient></defs><ellipse cx="60" cy="22" rx="51" ry="13.500" fill="none" stroke="#ffe9a3" stroke-width="13" opacity=".28"/><ellipse cx="60" cy="22" rx="51" ry="13.500" fill="none" stroke="#d99f3a" stroke-width="7.500"/><ellipse cx="60" cy="22" rx="51" ry="13.500" fill="none" stroke="url(#yk-halo)" stroke-width="5"/>
        ${star4(18, 31, 9, '#fff', ' stroke="#e3ab43" stroke-width="1"')}${star4(94, 11, 7, '#fff', ' stroke="#e3ab43" stroke-width="1"')}${star4(74, 36, 5.500, '#fff')}</svg>`}
  };
  // Sizes for the cat's smaller head (the pins go by her left ear, as in yuki-wardrobe.js).
  const catHead = {
    deerstalker: {w: .92, ay: .84, rot: -6}, glasses: {w: .74, dx: .06, dy: .5}, foxmask: {w: .5, dx: -.36, dy: .1, rot: -18},
    phantomhat: {w: .68, dx: -.04, rot: -10}, moonpin: {w: .28, dx: -.33, dy: .08, rot: -10}, visor: {w: .86, dx: .03, dy: .16},
    icecrown: {w: .6, ay: .93}, halo: {w: .8, dy: -.26}
  };
  // [width, attachment x/y, roll] on the catgirl's head, and where a patting hand may touch (see yuki-headwear.js).
  const sockets = {
    deerstalker: [1.24, -.098, .055, -13], glasses: [.80, -.10, .485, -1], foxmask: [.60, -.47, .20, -26], phantomhat: [.98, -.108, .018, -14],
    moonpin: [.36, -.385, .235, -10], visor: [1.06, -.075, .305, -12], icecrown: [.70, -.112, .035, -14], halo: [.92, -.13, -.27, -12]
  };
  const contacts = {
    deerstalker: [.17, -.17, 9, .5], phantomhat: [.20, -.33, 16, .42], icecrown: [-.02, -.22, -11, .55], visor: [-.05, -.02, -10, .85]
  };

  /* ---------- worn on her back ----------
     Drawn behind the body in the 444-unit figure space: x 0 is her middle, y 0 the crown of the box, 444 the floor.
     The two halves are separate groups, so the wings can open and close around her shoulder blades. */
  const wings = (id, half) => `<svg class="yb yb-${id}" viewBox="-222 0 444 444" aria-hidden="true">${half.defs || ''}<g class="yb-half yb-left"><g transform="scale(-1 1)">${half.art}</g></g><g class="yb-half yb-right">${half.art}</g></svg>`;
  const plume = (x, y, len, w, angle, fill, stroke) =>
    `<path transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(angle)})" d="M0 0Q${n1(w)} ${n1(-len * .3)} ${n1(w * .72)} ${n1(-len * .78)}Q${n1(w * .4)} ${n1(-len)} 0 ${n1(-len)}Q${n1(-w * .55)} ${n1(-len * .62)} 0 0Z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/>`;
  function angelHalf() {
    let art = '<path d="M8 150Q28 92 92 58Q122 44 150 56Q120 70 108 98Q78 142 12 158Z" fill="#fff" stroke="#cdbf9f" stroke-width="1.8"/>';
    // Three rows, longest at the back. Each row fans from the raised tip down to her waist.
    const rows = [[9, 132, 17, '#fdf6e6'], [8, 92, 15, '#fffdf7'], [7, 58, 12, '#fff']];
    for (const [count, length, width, fill] of rows) art += range(count, i => {
      const u = i / (count - 1), len = length * (1 - .42 * u);
      return plume(134 - 112 * u, 62 + 78 * u + (132 - length) * .08, len, width, 62 + 84 * u, fill, '#d8c8a4');
    });
    return {art: art + '<path d="M10 150Q36 96 96 62Q122 50 146 57" fill="none" stroke="#f0cf85" stroke-width="3.4" stroke-linecap="round"/>'};
  }
  function iceHalf() {
    const shards = [[8, 128, 176, 40, 17], [10, 134, 164, 62, 16], [12, 142, 146, 84, 15], [12, 150, 118, 106, 13], [10, 158, 92, 130, 11]];
    return {
      defs: '<defs><linearGradient id="yk-shard" x2="0" y1="1" y2="0"><stop stop-color="#9fd8ff" stop-opacity=".9"/><stop offset=".55" stop-color="#dff7ff" stop-opacity=".88"/><stop offset="1" stop-color="#fff" stop-opacity=".94"/></linearGradient></defs>',
      art: shards.map(([x, y, len, angle, w]) => `<g transform="translate(${x} ${y}) rotate(${angle})"><path d="M0 0L${w} ${-len * .46}L${w * .3} ${-len}L${-w * .62} ${-len * .52}Z" fill="url(#yk-shard)" stroke="#6fa9dd" stroke-width="1.8" stroke-linejoin="round"/><path d="M0 0L${w * .3} ${-len}M${w} ${-len * .46}L${-w * .1} ${-len * .4}L${-w * .62} ${-len * .52}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".95"/></g>`).join('')
        + star4(150, 46, 9, '#fff', ' class="yb-glint"') + star4(168, 122, 6, '#fff', ' class="yb-glint"')
    };
  }
  const butterflyHalf = {
    defs: '<defs><radialGradient id="yk-wing" cx="0" cy=".8" r="1.1"><stop stop-color="#fff2c4" stop-opacity=".95"/><stop offset=".42" stop-color="#c59bff" stop-opacity=".9"/><stop offset="1" stop-color="#6045c9" stop-opacity=".94"/></radialGradient></defs>',
    art: `<path d="M6 146Q22 60 98 24Q160 0 182 30Q192 60 158 104Q116 150 6 158Z" fill="url(#yk-wing)" stroke="#43309a" stroke-width="3" stroke-linejoin="round"/>
      <path d="M8 156Q84 150 122 178Q146 204 118 226Q104 230 104 252Q88 250 84 232Q44 214 8 164Z" fill="url(#yk-wing)" stroke="#43309a" stroke-width="3" stroke-linejoin="round"/>
      <path d="M8 148Q62 96 154 40M10 152Q86 122 168 78M10 158Q70 164 116 206M10 160Q56 186 92 226" fill="none" stroke="#fff0c9" stroke-width="1.8" opacity=".75"/>
      <path d="M126 44Q150 30 162 42Q154 64 134 66Q120 60 126 44Z" fill="#ffe9a6" opacity=".9"/><circle cx="102" cy="194" r="10" fill="#ffe9a6" opacity=".9"/><g fill="#fff"><circle cx="172" cy="56" r="3.4"/><circle cx="162" cy="78" r="3"/><circle cx="146" cy="98" r="2.6"/><circle cx="124" cy="216" r="2.8"/><circle cx="116" cy="184" r="2.4"/></g>`
  };
  const balloon = (x, y, c, dark, i) => `<g class="yb-balloon" style="--i:${i}"><path d="M${x} ${y + 40}Q${x * .7} ${y + 96} 22 196" fill="none" stroke="#9a86a8" stroke-width="1.6"/><path d="M${x - 5} ${y + 43}L${x} ${y + 36}L${x + 5} ${y + 43}Z" fill="${dark}"/><ellipse cx="${x}" cy="${y}" rx="31" ry="38" fill="${c}" stroke="${dark}" stroke-width="2.2"/><path d="M${x - 18} ${y - 8}Q${x - 16} ${y - 26} ${x - 4} ${y - 29}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/></g>`;
  const backs = {
    balloons: {svg: `<svg class="yb yb-balloons" viewBox="-222 0 444 444" aria-hidden="true">${balloon(128, 22, '#ffd873', '#dba12f', 0)}${balloon(84, -18, '#c6b1ff', '#8b70d6', 1)}${balloon(92, 58, '#ff9fbd', '#d9587f', 2)}</svg>`},
    moonwings: {svg: wings('moonwings', butterflyHalf)},
    icewings: {svg: wings('ice', iceHalf())},
    angel: {svg: wings('angel', angelHalf())}
  };

  /* ---------- snacks (56 x 44, bitten from the left) ----------
     A cup or bowl keeps its shape: what is inside (.yp-fill) sinks with every mouthful instead. */
  const cup = (clip, vessel, fill, front = '') => `<defs><clipPath id="${clip[0]}"><path d="${clip[1]}"/></clipPath></defs>${vessel}<g clip-path="url(#${clip[0]})"><g class="yp-fill">${fill}</g></g>${front}`;
  const foods = {
    dango: '<path d="M4 13L54 31" stroke="#c79356" stroke-width="2.6" stroke-linecap="round"/><g stroke-width="1.4"><circle cx="10" cy="15" r="8.500" fill="#ffb3cb" stroke="#dd7e9f"/><circle cx="24.500" cy="20" r="8.500" fill="#fffaf0" stroke="#d6c5a8"/><circle cx="39" cy="25" r="8.500" fill="#b6d79a" stroke="#83ab63"/></g><g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"><path d="M5 13q1-4 5-5M19.500 18q1-4 5-5M34 23q1-4 5-5"/></g>',
    parfait: cup(['yk-cup1', 'M10 -14H48V16L40 36Q29 42 18 36L10 16Z'], '',
      '<path d="M13 16H45L39 40H19Z" fill="#fff3e6"/><path d="M14 20H44L43 25H15.500ZM17 30H41L40 34H18Z" fill="#f2688a"/><path d="M12 17Q12 6 22 9Q24 -1 33 5Q43 2 43 11Q48 13 46 18Z" fill="#fffaf3" stroke="#ecd3bd" stroke-width="1.200"/><path d="M27 3Q27 -5 33 -5Q39 -4 38 2Q36 8 32 8Q27 7 27 3Z" fill="#e8384f"/><path d="M32-5l1-4M30 0h.1M34 1h.1M32 4h.1" stroke="#ffe9b0" stroke-width="1.300" stroke-linecap="round"/><path d="M41 8L50-6L53-4L45 12Z" fill="#d59a55" stroke="#a36c30" stroke-width="1"/>',
      '<path d="M11 15H47L40 37Q38 40 34 40H24Q20 40 18 37ZM29 40V43M20 43.500H38" fill="none" stroke="#9fc1dc" stroke-width="1.900" stroke-linecap="round"/><path d="M15 19L20 34" stroke="#fff" stroke-width="2" opacity=".9"/>'),
    shavedice: cup(['yk-cup2', 'M4 -14H52V22L45 37H11L4 22Z'], '',
      '<path d="M8 23Q8 3 28 -5Q48 3 48 23Q28 29 8 23Z" fill="#eef9ff" stroke="#bfe0f2" stroke-width="1.200"/><path d="M13 11Q18-1 28-5Q38-1 43 11Q38 8 35 14Q31 8 28 15Q24 8 20 14Q17 9 13 11Z" fill="#53a9f5"/><circle cx="28" cy="-4" r="4" fill="#e8384f"/><path d="M28-8Q30-11 33-10" stroke="#5a8a3f" stroke-width="1.300" fill="none"/>',
      '<path d="M6 22H50L43 40Q28 44 13 40Z" fill="#ff8fa8" stroke="#d55c7a" stroke-width="1.600" stroke-linejoin="round"/><path d="M16 24L19 39M28 24V41M40 24L37 39" stroke="#fff" stroke-width="3.400" opacity=".75"/>'),
    mooncake: '<path d="M5 19L8 13L14 11L19 6L26 8L33 6L38 11L45 13L48 19L46 26L47 33Q27 42 7 33L7 26Z" fill="#d18a3d" stroke="#96571d" stroke-width="1.600" stroke-linejoin="round"/><path d="M9 20Q26 30 45 20L45 31Q27 39 9 31Z" fill="#b56f29"/><ellipse cx="27" cy="18" rx="16" ry="8" fill="none" stroke="#f0bd6d" stroke-width="1.700"/><path d="M27 11V25M18 18H36M21 13.500L33 22.500M33 13.500L21 22.500" stroke="#f0bd6d" stroke-width="1.500"/><circle cx="27" cy="18" r="4.200" fill="#ffd76a"/>',
    ramen: cup(['yk-cup3', 'M4 -14H52V20L46 36H10L4 20Z'], '<path d="M39-6L32 18M46-4L36 19" stroke="#b03a3a" stroke-width="2.200" stroke-linecap="round"/>',
      '<ellipse cx="28" cy="16" rx="21" ry="7" fill="#f0b45f"/><path d="M10 15q5-5 9 0t9 0 9 0 8-1M12 19q5-4 9 0t9 0 9 0" fill="none" stroke="#ffe6a6" stroke-width="2.200"/><ellipse cx="19" cy="13" rx="6.500" ry="4.200" fill="#fffaf0" stroke="#e2c79b"/><circle cx="19" cy="13" r="2.600" fill="#ff9e3d"/><path d="M31 9l9-2 1 6-8 2z" fill="#3d5a3c"/><circle cx="33" cy="16" r="3.400" fill="#fff5f5" stroke="#f08aa6" stroke-width="1.400"/>',
      '<path d="M5 17Q28 27 51 17L45 39Q28 45 11 39Z" fill="#f4f0ea" stroke="#a7473e" stroke-width="1.700" stroke-linejoin="round"/><path d="M7 24Q28 33 49 24L47.500 29Q28 38 8.500 29Z" fill="#d9493f"/><path d="M14 27l3 3M22 29l3 3M31 29l3 3M39 27l3 3" stroke="#ffd98a" stroke-width="1.700"/>'),
    cocoa: cup(['yk-cup4', 'M6 -10H44V20L42 38H8L6 20Z'], '<path d="M41 17Q55 14 52 26Q50 34 41 32" fill="none" stroke="#c9493f" stroke-width="4.200"/>',
      '<ellipse cx="25" cy="13" rx="17" ry="5.500" fill="#7a452b"/><g fill="#fffdf8" stroke="#dcc7b5" stroke-width="1"><rect x="13" y="6" width="9" height="7.500" rx="2.800"/><rect x="23" y="4" width="9" height="7.500" rx="2.800" transform="rotate(12 27 8)"/><rect x="29" y="9" width="8" height="6.500" rx="2.600"/></g>',
      '<path d="M7 13Q25 21 43 13L41 38Q25 44 9 38Z" fill="#d9584b" stroke="#96342c" stroke-width="1.700" stroke-linejoin="round"/><path d="M8.500 25l4-3 4 3 4-3 4 3 4-3 4 3 4-3 4.500 3" fill="none" stroke="#fff3e2" stroke-width="1.900"/><path d="M15 31h.1M22 32h.1M29 32h.1M36 31h.1" stroke="#fff3e2" stroke-width="2.600" stroke-linecap="round"/>'),
    konpeito: [[10, 20, 8, '#ffb3cb', '#dd7e9f'], [25, 13, 7.500, '#fff0a8', '#d9ad45'], [26, 29, 8, '#b7e3f7', '#6fadd0'], [41, 21, 8, '#d3bdff', '#9477d6']].map(([x, y, r, c, s]) =>
      `<path d="M${range(16, i => { const a = i * Math.PI / 8, d = i % 2 ? r * .74 : r; return `${i ? 'L' : ''}${n1(x + Math.cos(a) * d)} ${n1(y + Math.sin(a) * d)} `; })}Z" fill="${c}" stroke="${s}" stroke-width="1.300" stroke-linejoin="round"/><circle cx="${x - 2.500}" cy="${y - 2.500}" r="1.700" fill="#fff" opacity=".9"/>`).join('')
  };
  const cups = ['parfait', 'shavedice', 'ramen', 'cocoa'];

  /* ---------- places (420 x 250; the floor she stands on is y = 232) ---------- */
  const sky = (id, stops, attrs = 'x2="0" y2="1"') => `<linearGradient id="${id}" ${attrs}>${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const starfield = (seed, n, h, fill = '#fff') => { const r = dice(seed); return range(n, i => `<circle class="${i % 4 ? '' : 'ysc-twinkle'}" style="--i:${i}" cx="${n1(r(420))}" cy="${n1(r(h))}" r="${n1(r(.5, 1.7))}" fill="${fill}" opacity="${n1(r(.45, 1))}"/>`); };
  const fall = (cls, seed, n, draw) => { const r = dice(seed); return `<g class="${cls}">${range(n, i => `<g class="ysc-fall" style="--i:${i};--d:${n1(r(5, 10))}s;--dx:${n1(r(-46, 30))}px" transform="translate(${n1(r(420))} 0)"><g>${draw(r, i)}</g></g>`)}</g>`; };
  const pine = (x, y, s, c, snow) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-62L15-38H8L21-17H11L25 0H-25L-11-17H-21L-8-38H-15Z" fill="${c}"/>${snow ? '<path d="M0-62L15-38Q8-43 4-38Q-2-44-6-39Q-11-42-15-38ZM8-38L21-17Q13-22 7-17Q0-23-6-17Q-13-21-21-17L-8-38Z" fill="#fff" opacity=".88"/>' : ''}</g>`;
  const lantern = (x, y, s = 1, i = 0) => `<g class="ysc-sway" style="--i:${i}" transform="translate(${x} ${y}) scale(${s})"><g><path d="M0-12V0" stroke="#4b2738" stroke-width="1.6"/><ellipse cx="0" cy="14" rx="24" ry="22" fill="#ffb45c" opacity=".22"/><rect x="-6" y="-1" width="12" height="4" rx="1.500" fill="#3c1f2c"/><path d="M-9 3H9Q15 14 9 26H-9Q-15 14-9 3Z" fill="#ff6a4d"/><path d="M-4 3Q-8 14-4 26M4 3Q8 14 4 26M0 3V26" stroke="#ffd98a" stroke-width="1.200" fill="none"/><rect x="-6" y="26" width="12" height="3.500" rx="1.500" fill="#3c1f2c"/><path d="M0 30V38" stroke="#ffd98a" stroke-width="2"/></g></g>`;

  function sakuraTree() {
    const r = dice(11), blob = (x, y, s, c) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(s)}" fill="${c}"/>`;
    const crowns = [[78, 58, 52], [32, 74, 42], [126, 76, 40], [84, 96, 38], [40, 110, 30], [132, 108, 28]];
    return `<path d="M82 234Q90 184 84 150Q60 130 46 104M86 176Q104 148 124 124M84 152Q82 122 86 92" fill="none" stroke="#7a5058" stroke-width="11" stroke-linecap="round"/><path d="M66 238Q84 220 82 186L98 186Q96 220 116 238Z" fill="#7a5058"/>
      ${crowns.map(([x, y, s]) => blob(x, y, s, '#f59ab9')).join('')}${crowns.map(([x, y, s]) => blob(x - 5, y - 7, s * .88, '#ffc0d4')).join('')}
      ${range(64, () => { const [x, y, s] = crowns[Math.floor(r(crowns.length))], a = r(6.28), d = Math.sqrt(r(1)) * s * .86; return blob(x + Math.cos(a) * d - 3, y + Math.sin(a) * d - 5, r(2.4, 6.4), ['#ffe1ea', '#ffd0df', '#fff3f7', '#f7a9c4'][Math.floor(r(4))]); })}`;
  }
  const petal = r => `<path d="M0 0Q7-5 11 1Q6 7 0 0Z" fill="${['#ff9fbf', '#ffc3d6', '#ffe0ea'][Math.floor(r(3))]}"/>`;
  function city() {
    const r = dice(77), box = (x, w, h, c, lit) => `<rect x="${x}" y="${232 - h}" width="${w}" height="${h}" fill="${c}"/>${range(Math.floor(h / 13), j => range(Math.floor(w / 10), i => r(1) < lit ? `<rect class="${r(1) < .12 ? 'ysc-twinkle' : ''}" style="--i:${i + j}" x="${n1(x + 4 + i * 10)}" y="${n1(232 - h + 7 + j * 13)}" width="5" height="6" rx="1" fill="${['#ffd98a', '#8fe9ff', '#ff9ad8', '#fff3c4'][Math.floor(r(4))]}" opacity="${n1(r(.5, 1))}"/>` : ''))}`;
    let far = '', near = '';
    for (let x = -6; x < 420; x += 33) far += box(x, 32, r(82, 176), '#262a5e', .34);
    for (const [x, w, h] of [[-10, 62, 126], [58, 44, 170], [108, 52, 96], [262, 58, 112], [324, 42, 182], [370, 60, 138]]) near += box(x, w, h, '#171a3f', .46);
    return far + near;
  }
  const scenes = {
    sakura: () => `<defs>${sky('ysc-spring', [[0, '#cfe8fb'], [.55, '#ffeaf1'], [1, '#fff8ee']])}</defs><rect width="420" height="250" fill="url(#ysc-spring)"/>
      <circle cx="330" cy="52" r="25" fill="#fffdf2" opacity=".95"/><g fill="#fff" opacity=".85"><ellipse cx="232" cy="46" rx="34" ry="9"/><ellipse cx="256" cy="39" rx="22" ry="9"/><ellipse cx="378" cy="88" rx="30" ry="8"/></g>
      <path d="M0 192Q70 152 156 184T316 170T420 184V250H0Z" fill="#cde6c4"/><path d="M0 214Q110 190 220 210T420 204V250H0Z" fill="#a9d3a0"/>
      <g transform="translate(300 166)"><path d="M0 44V14M44 44V14M-10 14H54" stroke="#d5574f" stroke-width="5" stroke-linecap="round"/><path d="M-14 5Q22 13 58 5" stroke="#b8443e" stroke-width="6" fill="none" stroke-linecap="round"/></g>
      ${sakuraTree()}<path d="M420 26Q372 34 344 18" stroke="#7a5058" stroke-width="5" fill="none"/>${range(9, i => `<circle cx="${420 - i * 9}" cy="${20 + (i % 3) * 7}" r="${10 - i * .5}" fill="${i % 2 ? '#ffc0d4' : '#ffdbe6'}"/>`)}
      <g fill="#ffb3cb" opacity=".8">${range(22, i => `<ellipse cx="${(i * 71) % 420}" cy="${222 + (i * 13) % 22}" rx="4" ry="1.7"/>`)}</g>${fall('ysc-petals', 5, 14, petal)}`,
    cafe: () => `<defs>${sky('ysc-wall', [[0, '#f5dcbc'], [1, '#e8bf95']])}${sky('ysc-day', [[0, '#bfe4f5'], [1, '#fdf3dc']])}</defs><rect width="420" height="250" fill="url(#ysc-wall)"/>
      <rect x="0" y="206" width="420" height="44" fill="#b87a4d"/><path d="M0 206H420M0 221H420M0 236H420M60 206V221M150 221V236M240 206V221M330 221V236M390 206V221" stroke="#96603a" stroke-width="1.700"/><rect x="0" y="166" width="420" height="40" fill="#c98f61"/><path d="M0 166H420" stroke="#f3d2aa" stroke-width="4"/>
      <path d="M118 160V74Q118 24 210 24T302 74V160Z" fill="url(#ysc-day)" stroke="#8c5633" stroke-width="7"/><path d="M118 118Q150 98 188 112T302 104V160H118Z" fill="#a8d0a2" opacity=".9"/><circle cx="262" cy="62" r="14" fill="#fff6d8"/><path d="M210 24V160M118 92H302" stroke="#8c5633" stroke-width="4.500"/><path d="M108 162H312" stroke="#734326" stroke-width="8" stroke-linecap="round"/>
      <g transform="translate(26 40)"><rect width="66" height="86" rx="4" fill="#38483f" stroke="#8c5633" stroke-width="5"/><path d="M14 20H52M14 34H44M14 46H50M14 58H38" stroke="#fff3df" stroke-width="2.600" stroke-linecap="round" opacity=".9"/><path d="M42 66q0-6 6-4q6-2 5 4q-1 5-6 8q-5-3-5-8z" fill="#ff9fb5"/></g>
      <g transform="translate(330 58)"><path d="M0 28H70M0 72H70" stroke="#8c5633" stroke-width="6" stroke-linecap="round"/><g fill="#fff7ea" stroke="#c39a73" stroke-width="1.500"><path d="M6 12H22V25H6ZM28 10H42V25H28ZM48 13H64V25H48Z"/><path d="M8 54H20V69H8ZM50 52H64V69H50Z"/></g><path d="M27 69V56Q34 42 42 56V69Z" fill="#7fae74"/></g>
      ${[84, 336].map((x, i) => `<g class="ysc-sway" style="--i:${i}" transform="translate(${x} 0)"><g><path d="M0 0V26" stroke="#5c3a28" stroke-width="2.400"/><path d="M-16 40Q-13 26 0 26T16 40Z" fill="#d9584b"/><circle cx="0" cy="42" r="6" fill="#fff0bd"/><path d="M-16 42L-44 116H44L16 42Z" fill="#fff0bd" opacity=".17"/></g></g>`).join('')}
      <g transform="translate(318 178)"><ellipse cx="34" cy="8" rx="48" ry="9" fill="#8c5633"/><ellipse cx="34" cy="5" rx="48" ry="9" fill="#a96c41"/><path d="M34 14V62M16 64H52" stroke="#734326" stroke-width="6" stroke-linecap="round"/><path d="M18-10H42V-2Q41 6 30 6T18-2Z" fill="#fff" stroke="#bfa384" stroke-width="1.500"/><path d="M42-8Q51-7 47 0Q45 3 41 2" fill="none" stroke="#bfa384" stroke-width="2.500"/><g class="ysc-steam" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round"><path d="M25-15q-4-6 0-11t0-11"/><path d="M35-15q-4-6 0-11t0-11"/></g></g>
      <g transform="translate(24 172)"><path d="M10 34L14 60H34L38 34Z" fill="#d98a5f"/><path d="M24 36Q4 22 6 2Q22 10 24 34Q24 6 40-4Q46 16 26 36Q38 20 52 22Q46 36 26 38" fill="#6fa568"/></g>`,
    rain: () => `<defs>${sky('ysc-dusk', [[0, '#33466a'], [.6, '#5d7799'], [1, '#8aa0b4']])}${sky('ysc-room', [[0, '#2f3a56'], [1, '#243048']])}</defs><rect width="420" height="250" fill="url(#ysc-room)"/>
      <rect x="66" y="16" width="288" height="152" rx="6" fill="url(#ysc-dusk)"/><g opacity=".5" fill="#27385a"><path d="M66 168V118H92V96H122V126H150V104H172V132H204V88H232V122H262V108H290V130H318V98H354V168Z"/></g><g opacity=".7">${range(20, i => `<circle cx="${80 + (i * 47) % 262}" cy="${116 + (i * 19) % 46}" r="${3 + i % 4}" fill="${['#ffd98a', '#ffb98a', '#a9d8ff'][i % 3]}" opacity=".55"/>`)}</g>
      <g class="ysc-rain" stroke="#dcecff" stroke-width="1.500" stroke-linecap="round">${range(26, i => `<path style="--i:${i}" d="M${72 + (i * 61) % 276} ${20 + (i * 37) % 60}l-5 20"/>`)}</g><g fill="none" stroke="#e8f3ff" stroke-width="2" opacity=".55" stroke-linecap="round"><path d="M112 30q-3 14 1 26t-2 30M188 22q4 18 0 34t3 40M276 34q-4 18 1 30t-2 34M328 24q3 16-1 30"/></g>
      <rect x="66" y="16" width="288" height="152" rx="6" fill="none" stroke="#a9865f" stroke-width="8"/><path d="M210 16V168M66 92H354" stroke="#a9865f" stroke-width="5"/><path d="M52 174H368" stroke="#8d6b47" stroke-width="10" stroke-linecap="round"/>
      <rect x="0" y="212" width="420" height="38" fill="#3a3040"/><path d="M0 212H420" stroke="#5a4a5e" stroke-width="3"/>
      <g transform="translate(18 116)"><path d="M0 100V60M0 60H78M74 60V100" stroke="#775a3e" stroke-width="7" stroke-linecap="round"/><rect x="12" y="18" width="50" height="34" rx="4" fill="#141c30" stroke="#7d8bab" stroke-width="2.500"/><path d="M19 27H40M19 34H52M19 41H34" stroke="#8ff0d2" stroke-width="2.400" stroke-linecap="round"/><path d="M37 52V59M26 59H48" stroke="#7d8bab" stroke-width="3"/></g>
      <g transform="translate(330 132)"><path d="M0 82V44H76V82" stroke="#775a3e" stroke-width="7" fill="none" stroke-linecap="round"/><ellipse cx="30" cy="26" rx="58" ry="46" fill="#ffdf9a" opacity=".17"/><path d="M20 40H42M31 40V20" stroke="#d2b07a" stroke-width="4" stroke-linecap="round"/><path d="M12 22L20 2H42L50 22Z" fill="#ffe3a4"/><path d="M58 40V26H72V40Z" fill="#fff" stroke="#a9b5cc" stroke-width="1.500"/><path d="M61 26V18Q65 12 69 18V26" fill="#9fd0c1"/></g>
      <ellipse cx="210" cy="234" rx="120" ry="11" fill="#6c7fa8" opacity=".5"/>`,
    festival: () => `<defs>${sky('ysc-fest', [[0, '#17163f'], [.55, '#3c2a6b'], [1, '#8b4a6e']])}</defs><rect width="420" height="250" fill="url(#ysc-fest)"/>${starfield(3, 40, 110)}
      ${[[104, 58, '#ffd36b', 0], [318, 46, '#ff8fc0', 1], [222, 36, '#8fe0ff', 2]].map(([x, y, c, k]) => `<g class="ysc-burst" style="--i:${k}" transform="translate(${x} ${y})"><g stroke="${c}" stroke-width="2.200" stroke-linecap="round">${range(14, i => { const a = i * Math.PI / 7; return `<path d="M${n1(Math.cos(a) * 13)} ${n1(Math.sin(a) * 13)}L${n1(Math.cos(a) * (i % 2 ? 26 : 35))} ${n1(Math.sin(a) * (i % 2 ? 26 : 35))}"/>`; })}</g><circle r="4" fill="#fff"/></g>`).join('')}
      <path d="M0 196Q90 172 210 188T420 180V250H0Z" fill="#251b45"/><g transform="translate(180 128)" stroke="#d8503f" stroke-linecap="round"><path d="M6 66V16M56 66V16" stroke-width="7"/><path d="M-4 28H66" stroke-width="5"/><path d="M-14 9Q31 20 76 9" stroke-width="8" fill="none"/></g>
      ${[[-8, '#e85d5d'], [312, '#4b78d6']].map(([x, c], k) => `<g transform="translate(${x} 138)"><rect x="6" y="36" width="100" height="60" fill="#5b3546"/><rect x="6" y="28" width="100" height="26" fill="#ffd98a" opacity=".85"/><path d="M-4 30L10 0H102L116 30Z" fill="${c}"/><path d="M14 0L4 30H22L30 0ZM48 0L42 30H60L64 0ZM82 0L80 30H98L98 0Z" fill="#fff6e8"/><path d="M-4 30q9 11 18 0 9 11 18 0 10 11 20 0 9 11 18 0 9 11 18 0 9 11 18 0 5 8 10 0" fill="${c}"/>${k ? '<g fill="#ffb3cb"><circle cx="34" cy="46" r="6"/><circle cx="54" cy="46" r="6"/><circle cx="74" cy="46" r="6"/></g>' : '<g fill="#fff"><path d="M28 52L32 38H40L44 52ZM60 52L64 38H72L76 52Z"/></g>'}</g>`).join('')}
      <path d="M0 72Q105 116 210 78T420 74" fill="none" stroke="#4b2738" stroke-width="2"/>${[[34, 92], [92, 104], [150, 98], [268, 88], [326, 100], [384, 90]].map(([x, y], i) => lantern(x, y, .82, i)).join('')}<path d="M0 224H420V250H0Z" fill="#1c1436"/><ellipse cx="210" cy="232" rx="150" ry="12" fill="#ffb45c" opacity=".2"/>`,
    moon: () => `<defs>${sky('ysc-night', [[0, '#150e35'], [.6, '#40236b'], [1, '#7a3a72']])}<radialGradient id="ysc-moon"><stop offset=".55" stop-color="#fff5cf"/><stop offset="1" stop-color="#ffdb8a"/></radialGradient></defs><rect width="420" height="250" fill="url(#ysc-night)"/>${starfield(9, 64, 170)}
      <circle cx="210" cy="96" r="102" fill="#ffe6a8" opacity=".12"/><circle cx="210" cy="96" r="78" fill="url(#ysc-moon)"/><g fill="#f0c670" opacity=".45"><circle cx="180" cy="72" r="13"/><circle cx="236" cy="118" r="17"/><circle cx="226" cy="58" r="7"/><circle cx="184" cy="122" r="8"/></g>
      <g fill="#2a1750"><path d="M0 206V166H14V150L24 132L34 150V174H52V140L64 116L76 140V184H98V206Z"/><path d="M420 206V160H402V146L391 124L380 146V176H360V152L350 134L340 152V186H318V206Z"/><path d="M0 198Q110 180 210 196T420 192V250H0Z"/></g><g fill="#ffd98a"><rect x="60" y="148" width="7" height="11" rx="3"/><rect x="21" y="158" width="6" height="9" rx="3"/><rect x="388" y="154" width="6" height="10" rx="3"/><rect x="347" y="164" width="6" height="9" rx="3"/></g>
      <g class="ysc-bats" fill="#1b0f38"><path d="M92 52q6-9 11-1 2-4 4 0 5-8 11 1-7-3-9 3-4-3-8 0-2-6-9-3z"/><path d="M302 40q5-7 9-1 2-3 3 0 4-6 9 1-6-2-7 2-3-2-6 0-2-4-8-2z"/></g>
      <g transform="translate(210 230) scale(1 .22)"><g class="ysc-circle" fill="none" stroke="#ffb3f0" stroke-width="3"><circle r="118"/><circle r="104" stroke-width="1.600"/><path d="M0-104L90 52H-90ZM0 104L90-52H-90Z" stroke="#ffe3a0"/><circle r="50"/>${range(12, i => `<path transform="rotate(${i * 30})" d="M0-116V-106M-3-111H3"/>`)}</g></g>
      ${[[70, 206], [346, 210], [116, 220], [306, 222]].map(([x, y], i) => `<g class="ysc-sway" style="--i:${i}" transform="translate(${x} ${y})"><g><path d="M-4 0H4V16H-4Z" fill="#fff3df"/><path d="M0-12Q6-3 0 0Q-6-3 0-12Z" fill="#ffb84d"/><circle cy="-4" r="13" fill="#ffb84d" opacity=".22"/></g></g>`).join('')}`,
    city: () => `<defs>${sky('ysc-neon', [[0, '#0b0d2b'], [.6, '#2a1a5c'], [1, '#74307e']])}</defs><rect width="420" height="250" fill="url(#ysc-neon)"/>${starfield(21, 26, 70)}<circle cx="344" cy="40" r="17" fill="#ffd9f2" opacity=".85"/>${city()}
      <g fill="none" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" class="ysc-neon"><g transform="translate(66 76)" stroke="#ff5cbc"><rect width="28" height="44" rx="5"/><path d="M8 30Q4 16 14 16T20 30M9 19L7 11L13 15M19 19L21 11L15 15"/></g><g transform="translate(330 64)" stroke="#39e2ff"><rect width="30" height="34" rx="5"/><path d="M8 13H20Q20 23 14 24T8 13M20 15Q26 15 22 20"/></g><path d="M118 146H152L146 156H124Z" stroke="#ffd36b"/></g>
      <g class="ysc-cars"><path d="M0 0h22" stroke="#ff7ac9" stroke-width="3" stroke-linecap="round"/><path d="M0 14h16" stroke="#7af0ff" stroke-width="3" stroke-linecap="round"/></g>
      <path d="M0 214H420V250H0Z" fill="#10122f"/><path d="M0 214H420" stroke="#39e2ff" stroke-width="2.500"/><g opacity=".6"><path d="M70 218H102L112 250H64Z" fill="#ff5cbc" opacity=".35"/><path d="M326 218H362L370 250H314Z" fill="#39e2ff" opacity=".35"/><ellipse cx="210" cy="236" rx="110" ry="9" fill="#8d7bff" opacity=".55"/></g>`,
    aurora: () => `<defs>${sky('ysc-polar', [[0, '#0b1838'], [.6, '#1d4163'], [1, '#79a9bd']])}<linearGradient id="ysc-band" x2="0" y2="1"><stop stop-color="#7dffd0" stop-opacity="0"/><stop offset=".55" stop-color="#6dffc9" stop-opacity=".75"/><stop offset="1" stop-color="#9a8bff" stop-opacity="0"/></linearGradient><linearGradient id="ysc-band2" x2="0" y2="1"><stop stop-color="#ff9ee8" stop-opacity="0"/><stop offset=".5" stop-color="#a48bff" stop-opacity=".62"/><stop offset="1" stop-color="#6dffd9" stop-opacity="0"/></linearGradient></defs>
      <rect width="420" height="250" fill="url(#ysc-polar)"/>${starfield(31, 56, 130)}<g class="ysc-aurora"><path d="M-30 74Q60 8 150 62T330 42T450 70V142Q360 96 270 128T90 122T-30 150Z" fill="url(#ysc-band)"/><path d="M-30 36Q80 92 190 40T450 30V96Q330 72 220 104T-30 104Z" fill="url(#ysc-band2)"/></g>
      <path d="M-10 206L64 118L110 168L166 104L232 184L284 132L340 186L384 146L440 206Z" fill="#4c7191"/><path d="M64 118L84 142L72 140L62 150L52 138L42 144ZM166 104L190 134L176 130L164 144L152 130L140 134ZM284 132L302 150L290 150L282 160L272 148L266 150ZM384 146L398 160L386 160L378 166L370 160Z" fill="#fff"/>
      ${pine(34, 214, .92, '#23506a', true)}${pine(76, 220, .7, '#2c5f78', true)}${pine(372, 214, 1, '#23506a', true)}${pine(330, 220, .66, '#2c5f78', true)}<path d="M0 208Q120 192 230 208T420 202V250H0Z" fill="#e9f5fb"/><path d="M0 226Q140 212 260 226T420 222V250H0Z" fill="#fff"/>${fall('ysc-snow', 8, 22, r => `<circle r="${n1(r(1.3, 3.1))}" fill="#fff"/>`)}`,
    galaxy: () => `<defs>${sky('ysc-deep', [[0, '#0a0930'], [.5, '#2a1d6e'], [.8, '#6b3f9f'], [1, '#c26fae']])}<radialGradient id="ysc-neb"><stop stop-color="#ff9ed8" stop-opacity=".75"/><stop offset=".5" stop-color="#8d6bff" stop-opacity=".34"/><stop offset="1" stop-color="#8d6bff" stop-opacity="0"/></radialGradient><radialGradient id="ysc-planet" cx=".35" cy=".3"><stop stop-color="#fff0c9"/><stop offset=".55" stop-color="#ffb48a"/><stop offset="1" stop-color="#b65a9c"/></radialGradient></defs>
      <rect width="420" height="250" fill="url(#ysc-deep)"/><g transform="rotate(-24 210 90)"><ellipse cx="210" cy="84" rx="250" ry="42" fill="url(#ysc-neb)"/><ellipse cx="190" cy="80" rx="150" ry="19" fill="#ffe3f5" opacity=".22"/></g>${starfield(51, 110, 176)}${star4(66, 44, 9, '#fff', ' class="ysc-twinkle"')}${star4(196, 26, 6, '#ffe9b0', ' class="ysc-twinkle" style="--i:3"')}${star4(148, 112, 5, '#bfe6ff', ' class="ysc-twinkle" style="--i:5"')}
      <g transform="translate(326 70)"><circle r="31" fill="url(#ysc-planet)"/><path d="M-28-10Q0 0 30-8M-30 6Q0 15 29 8" stroke="#fff" stroke-width="2.500" opacity=".35" fill="none"/><path d="M-26-13Q-62 10-46 18Q-20 27 30-2Q62-22 46-27Q38-29 25-19" fill="none" stroke="#ffe6b8" stroke-width="5" stroke-linecap="round"/></g>
      <g class="ysc-meteor" stroke="#fff" stroke-width="2.200" stroke-linecap="round"><path d="M0 0L46-22"/></g>
      <path d="M0 180H420V250H0Z" fill="#1a1452"/><path d="M0 180H420" stroke="#ffc8ee" stroke-width="1.500" opacity=".8"/><g opacity=".75"><ellipse cx="326" cy="196" rx="30" ry="6" fill="#ffb48a" opacity=".6"/><g stroke="#ffd7f3" stroke-width="1.500" stroke-linecap="round" opacity=".75">${range(26, i => `<path class="${i % 3 ? '' : 'ysc-twinkle'}" style="--i:${i}" d="M${(i * 67) % 410} ${188 + (i * 23) % 56}h${6 + i % 12}"/>`)}</g></g><ellipse cx="210" cy="233" rx="92" ry="10" fill="none" stroke="#fff" stroke-width="1.700" opacity=".6"/><ellipse cx="210" cy="233" rx="128" ry="15" fill="none" stroke="#fff" stroke-width="1.200" opacity=".32"/>`
  };
  const drawn = {};
  // Rendered once and kept: the picker shows every place as a thumbnail.
  function scene(id, cls = '') {
    const key = String(id).replace(/^scene-/, '');
    if (!scenes[key]) return '';
    drawn[key] ||= scenes[key]();
    return `<svg class="ysc ysc-${key} ${cls}" viewBox="0 0 420 250" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${drawn[key]}</svg>`;
  }

  /* Gradients and clips are found by id, and the first one in the page wins even when it is hidden. A second copy of a
     drawing (a thumbnail in the panel, the cat's hat) therefore gets ids of its own. */
  let copies = 0;
  const unique = html => { const n = ++copies; return html.replace(/(\bid="|url\(#|href="#)([\w-]+)/g, (m, before, id) => `${before}${id}-c${n}`); };
  window.YukiAtelier = {unique, accessories, catHead, sockets, contacts, backs, foods, cups, scene, scenes: Object.keys(scenes)};
})();
