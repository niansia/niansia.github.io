/* Secondary motion in native 444px artwork coordinates. The waistband and
   the shoes stay pinned. The two sides of the hem can trail by different
   amounts, with a second slower response at the loose edge. */
(() => {
  'use strict';
  // start, low edge, end of blend, lateral travel, response (rad/s).
  // Tuned for the painted garment, including the overshirts on trousers.
  const cuts = [
    [216,243,269, 7,20], [196,249,277,10,19], [183,265,298,12,18],
    [183,223,248, 3,21], [235,359,413,17,11], [242,357,403, 6,13],
    [233,361,408,16,12], [201,256,280, 4,20], [200,276,299,11,16],
    [209,272,301, 7,18], [189,250,282,13,17], [206,305,335,13,15],
    [199,256,282, 7,15], [187,249,280,10,16], [192,258,295,13,16],
    [186,228,251, 7,20], [182,218,244, 3,18], [186,255,287,14,17],
    [212,307,334, 8,15], [194,247,271,10,19], [189,251,282,12,17],
    [235,349,388, 6,13], [188,216,238, 3,18], [185,244,294,11,18]
  ];
  const limit = x => Math.max(-1,Math.min(1,x));
  const fade = t => { t = Math.max(0,Math.min(t,1)); return t*t*(3-2*t); };
  const spring = () => ({x:0,v:0});
  function drive(s,force,w,dt) {
    s.v += (w*w*(force-s.x)-1.22*w*s.v)*dt;
    s.x += s.v*dt;
  }
  // World-space momentum survives a facing change. Project into the
  // mirrored sprite only when painting. This runs on the pet's fixed tick.
  function dynamics() {
    const sway=spring(), hem=spring(), lift=spring(), folds=spring(), sleeves=spring();
    const all = [sway,hem,lift,folds,sleeves];
    let horizontal=0, vertical=0;
    function reset() {
      horizontal=vertical=0;
      for (const s of all) s.x=s.v=0;
    }
    function step(dt,w,{vx,vy,dir,stride,lean,spin,kick}) {
      const dx = limit(vx*.74), dy = limit(vy*.23);
      const turn = (dx-horizontal)*2.15;
      const bounce = dy-vertical;
      horizontal += (dx-horizontal)*(1-Math.exp(-11*dt));
      vertical += (dy-vertical)*(1-Math.exp(-14*dt));
      const action = dir*(.54*stride+lean+.62*kick+.92*spin);
      drive(sway,limit(-dx*.76-turn+action),w,dt);
      drive(hem,limit(.85*sway.x-.32*dx+.34*action),w*.92,dt);
      drive(lift,limit(dy*.74+1.7*bounce+.14*Math.abs(stride)),w*1.18,dt);
      drive(folds,limit(.38*Math.abs(dx)+.6*Math.abs(dy)+.7*Math.abs(turn)
        +.82*Math.abs(spin)+.45*Math.abs(lean)+.66*kick),w*.87,dt);
      drive(sleeves,limit(-.3*dx-turn+dir*(stride+.7*spin)),w*1.27,dt);
      return all.some(s=>Math.abs(s.x)+Math.abs(s.v)*.065>.006);
    }
    return {step,reset,sway,hem,lift,folds,sleeves};
  }

  function create(body) {
    const canvas = document.createElement('canvas');
    canvas.className = 'ys-drape';
    canvas.setAttribute('aria-hidden','true');
    const ctx = canvas.getContext('2d',{willReadFrequently:true});
    const sim = dynamics();
    let cut, sheet, width, number, pixels, top, bottom, source, active=false;
    const frames = new Map();
    function reset() {
      if (canvas.parentNode) { canvas.remove(); body.style.removeProperty('background-image'); }
      active = false; sim.reset();
    }
    function change(outfit,image) {
      reset(); frames.clear(); source = null;
      number = parseInt(outfit,10)||0;
      cut = cuts[number]; sheet = image;
      if (!ctx || !cut || image.naturalHeight!==444 || image.naturalWidth%13) { sheet=null; return; }
      canvas.width = width = image.naturalWidth/13;
      canvas.height = 444;
      top = number ? 147 : cut[0]-10;
      bottom = cut[2]+(number ? 7:12);
      pixels = ctx.createImageData(width,bottom-top);
      // Prime the decoded texture off the critical path. The first transfer
      // from the image decoder can otherwise stall the first moving frame.
      if (window.requestIdleCallback && !body.closest('.is-tucked')) {
        window.requestIdleCallback(() => {
          if (sheet===image && source===null && !document.hidden) read(0);
        });
      }
    }
    function step(dt,input) {
      if (!sheet) return;
      active = sim.step(dt,cut[4],input);
    }

    function read(frame) {
      // Keep a read-only crop for each visited frame of the current outfit.
      if (source!==frame) {
        ctx.clearRect(0,0,width,444);
        ctx.drawImage(sheet,frame*width,0,width,444,0,0,width,444);
        if (!frames.has(frame)) {
          try { frames.set(frame,ctx.getImageData(0,top,width,bottom-top).data); }
          catch { reset(); sheet=null; return; }
        }
        source=frame;
      }
    }

    // Sample a small grid across the actual fabric. Interpolate texture
    // coordinates inside each quad. A single continuous surface keeps the
    // pleats, trim and translucent edges connected without overlapping layers.
    function paint(frame,dir,rig,knee) {
      if (!active || !sheet) { if (canvas.parentNode) reset(); return; }
      const shift = number===0 ? (frame===1 || frame>=5 ? 9 : frame===2 ? -6:0)
        : frame===5 || frame===9 ? 4:0;
      const [start,peak,stop,travel] = cut;
      const low = Math.min(stop+shift,knee-3);
      const high = Math.min(peak+shift,low-12);
      const edge = limit(sim.hem.x)*dir, hip = limit(sim.sway.x)*dir;
      const air = limit(sim.lift.x), spread = limit(sim.folds.x);
      const sleeve = rig || !number ? 0 : limit(sim.sleeves.x)*dir;
      const dst = pixels.data, height = bottom-top;
      read(frame);
      if (!sheet) return;
      const src = frames.get(frame);
      const grid=8, cols=Math.ceil(width/grid)+1;
      const a = new Float32Array(cols*2), b = new Float32Array(cols*2);
      function row(out,y) {
        const height = y+top;
        const u = fade((height-start-shift)/(high-start-shift));
        const fall = fade((low-height)/(low-high));
        const band = u*fall;
        const cuff = sleeve*fade((height-148)/60)*fade((242-height)/22);
        for (let i=0;i<cols;i++) {
          const x = i*grid-width*.5, outer=fade((Math.abs(x)-15)/42);
          const side = limit(x/54);
          // Pin the centre above the legs and the tail root on the left.
          const anchor = number && x<0 ? 1-.82*fade((-x-43)/23)*fade((height-225)/24)*fade((325-height)/34) : 1;
          const weight = travel*band*anchor*(.18+.82*outer);
          const pull = hip+(edge-hip)*u;
          const swing = cuff*fade((Math.abs(x)-38)/20);
          out[2*i] = weight*(pull+.62*side*spread) + swing*(number===5 || number===6 || number===21 ? 6:4);
          out[2*i+1] = weight*(-air*.46-spread*.22+side*(pull*.33-hip*.09)
            +.11*Math.sin(x*.13+2*pull)*spread) + swing*side*2.6;
        }
      }
      row(a,0);
      for (let y=0;y<height;y++) {
        const f = (y%grid)/grid;
        if (f===0) { if (y) a.set(b); row(b,y+grid); }
        for (let j=0;j<width;j+=grid) {
          const k = j/grid*2;
          if (!(a[k] || a[k+1] || a[k+2] || a[k+3] || b[k] || b[k+1] || b[k+2] || b[k+3])) {
            const i=4*(y*width+j), end=i+Math.min(grid,width-j)*4;
            for (let n=i;n<end;n++) dst[n]=src[n];
            continue;
          }
          const dx = a[k]+(b[k]-a[k])*f, dy = a[k+1]+(b[k+1]-a[k+1])*f;
          const stepX = 1-(a[k+2]+(b[k+2]-a[k+2])*f-dx)/grid;
          const stepY = -(a[k+3]+(b[k+3]-a[k+3])*f-dy)/grid;
          const end = Math.min(j+grid,width);
          let sx=j-dx, sy=y-dy;
          for (let x=j;x<end;x++,sx+=stepX,sy+=stepY) {
            const X=Math.min(width-1.001,Math.max(0,sx)), Y=Math.min(height-1.001,Math.max(0,sy));
            const ix=X|0,iy=Y|0, fx=X-ix, fy=Y-iy;
            const p=4*(iy*width+ix), q=p+4*width, d=4*(y*width+x);
            for (let c=0;c<4;c++) {
              const v=src[p+c]+(src[p+c+4]-src[p+c])*fx;
              dst[d+c]=v+(src[q+c]+(src[q+c+4]-src[q+c])*fx-v)*fy;
            }
          }
        }
      }
      ctx.putImageData(pixels,0,top);
      if (!canvas.parentNode) { body.append(canvas); body.style.backgroundImage='none'; }
    }
    return {change,step,paint,reset,get active(){return active;}};
  }
  window.YukiDrape = {create,dynamics};
})();
