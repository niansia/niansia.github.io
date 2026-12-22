/* Headwear and pat contacts in the local frame of Yuki's moving head.
   The sprite origin follows the frame anchor. All measurements below are
   in crown widths, so the same sockets work when mirrored or scaled. */
(() => {
  'use strict';

  // The sheet generator measures the entire silhouette near the ears.
  // Remove the extra width of ponytails and bows before fitting a band.
  // Entries are [crown / silhouette, centre correction X, correction Y].
  const hair = {
    14: [1, 0, -.015],
    15: [63 / 82, 0, .062], // high twin tails
    16: [63 / 66, 0, 0],
    18: [1, .008, .032],
    19: [63 / 73, .01, 0],
    20: [1, .012, .016],
    22: [63 / 73, -.08, 0],
    23: [63 / 76, 0, .032]
  };

  // [width, attachment X/Y, roll]. The left temple is free of the
  // existing star clip. Hanging pieces go farther out to clear the eye.
  const sockets = {
    flower:      [.35, -.385, .238, -14],
    heartclip:   [.29, -.372, .239, -12],
    lily:        [.50, -.385, .238, -14],
    starpin:     [.32, -.375, .218, -10],
    ribbon:      [.48, -.365, .185, -22],
    lanternpin:  [.27, -.446, .275, 4],
    sachet:      [.27, -.446, .245, 4],
    bunnyears:   [1.02, -.09, .111, -14],
    gradcap:     [.96, -.105, .026, -14],
    crown:       [.56, -.112, .013, -15],
    flowercrown: [1.04, -.078, .179, -15],
    headphones:  [1.19, -.136, .084, -14],
    witchhat:    [1.37, -.103, .012, -13],
    santahat:    [1.18, -.101, .036, -13]
  };
  // [palm contact X/Y, palm roll, fraction of full sweep]. A tall
  // pointed hat is stroked on the side instead of through the tip.
  const contacts = {
    bunnyears:   [.36, -.18, 12, .46],
    gradcap:     [-.02, -.31, -11, .64],
    crown:       [-.04, -.182, -12, .58],
    flowercrown: [-.054, .002, -10, .72],
    headphones:  [-.06, -.015, -10, .85],
    witchhat:    [.18, -.31, 18, .42],
    santahat:    [.21, -.303, 9, .54]
  };
  const bare = [-.057, .05, -10, 1];
  // The pieces from yuki-atelier.js bring their own measurements.
  Object.assign(sockets, window.YukiAtelier?.sockets); Object.assign(contacts, window.YukiAtelier?.contacts);

  function fit(id, outfit, item, frame, anchor, cellWidth) {
    const n = parseInt(outfit,10) || 0;
    const side = !n && (frame === 1 || frame >= 5);
    const [scale,x,y] = side ? [1, .122, .019] : hair[n] || [1,0,0];
    const socket = item && sockets[id];
    const [width, dx, dy, roll] = socket ||
      [item?.w ?? 1, item?.dx ?? 0, item?.dy ?? 0, item?.rot ?? 0];
    const [px, py, angle, sweep] = (item && contacts[id]) || bare;
    // The hand is positioned from the ear tip, while the headwear uses
    // the crown. Convert the difference from cell height to head widths.
    const crown = anchor?.[2] * cellWidth * scale || (n ? 63 : side ? 67 : 72);
    const earGap = anchor?.[3] != null ? (anchor[3] - anchor[1]) * 444 / crown : .26;
    const rad = angle * Math.PI / 180;
    const cos = Math.cos(rad), sin = Math.sin(rad);
    // Pivot (50%,86%), contact (38%,79%) on the 104 x 72 palm SVG.
    // Undo its rotation/translation so the fingers meet the chosen socket.
    const handW = 1.45, handH = handW * 72/104;
    const tx = (px+x)/handW - .5 + .65*cos - .89*sin*handH/handW;
    const ty = (py+y+earGap-.36/scale)/handH - .86 + .65*sin*handW/handH + .89*cos;
    return {
      '--aws': width*scale, '--aax': item?.ax ?? .5, '--aay': item?.ay ?? .9,
      '--adx': (dx+x)*scale, '--ady': (dy+y)*scale, '--arot': roll+'deg',
      '--pat-scale': scale, '--pat-sweep': sweep,
      '--pat-x': (tx*100).toFixed(2)+'%', '--pat-y': (ty*100).toFixed(2)+'%',
      '--pat-angle': angle+'deg'
    };
  }

  window.YukiHeadwear = {fit};
})();
