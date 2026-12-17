/* The sleep pose is articulated in the same 444-unit space as the wardrobe.
   A pose is fully determined by the timeline, including when played backwards. */
(() => {
  'use strict';
  const B = window.YukiBedding;
  const rad = Math.PI/180;
  const mix = (a,b,u) => a+(b-a)*u;
  const smooth = (a,b,t) => {
    const u = Math.min(1,Math.max(0,(t-a)/(b-a)));
    return u*u*(3-2*u);
  };
  const xy = (x,y) => ({x,y});
  const blend = (a,b,u) => xy(mix(a.x,b.x,u),mix(a.y,b.y,u));
  function offset(origin,deg,x,y) {
    const c=Math.cos(deg*rad), s=Math.sin(deg*rad);
    return xy(origin.x+c*x-s*y,origin.y+s*x+c*y);
  }
  function transform(node,s) {
    if (node.getAttribute('transform')!==s) node.setAttribute('transform',s);
  }
  const at = (pt,angle=0) => `translate(${pt.x} ${pt.y}) rotate(${angle})`;
  // A continuous fabric surface between the ribcage and the feet. Adjacent
  // triangles share their deformed edge, including at the waist and knees.
  // The original cuffs stay outside this mesh so they can grab the cover.
  const rows=[145,162,178,195,210,226,242,257,273,289,305,321,337,353,381,444];
  function fabric(w) {
    let body='';
    for (let i=0;i<rows.length-1;i++) {
      const top=rows[i], bottom=rows[i+1];
      for (const side of [-1,1]) {
        const x=side*w/2;
        const a=`0,${top} ${x},${top} 0,${bottom}`, b=`${x},${top} ${x},${bottom} 0,${bottom}`;
        for (const tri of [a,b]) {
          const name='yn-cell-'+i+'-'+(side+1)+'-'+(tri===a?0:1);
          const cx=x*(tri===a?1:2)/3, cy=top+(bottom-top)*(tri===a?1:2)/3;
          // Slight bleed at the edges prevents hairline antialiasing gaps.
          body+=`<clipPath id="${name}"><polygon points="${tri}"
            transform="translate(${cx} ${cy}) scale(1.082 1.14) translate(${-cx} ${-cy})"/></clipPath>
            <use class="yn-cell" clip-path="url(#${name})" href="#yn-clothes"/>`;
        }
      }
    }
    return body;
  }
  function drape(cells,w,hip,knee,foot,back,width,length,bend,contact) {
    const thigh=Math.atan2(hip.x-knee.x,knee.y-hip.y)/rad;
    const shin=Math.atan2(knee.x-foot.x,foot.y-knee.y)/rad;
    // Blend through each joint with quadratic arcs instead of folding
    // the inner edge of the skirt back over itself at a sharp angle.
    const upper=y=>offset(hip,back,0,(y-195)*length);
    const leg=y=>blend(hip,knee,(y-195)/110);
    const calf=y=>blend(knee,foot,(y-305)/135);
    const curve=(a,b,c,t)=>blend(blend(a,b,t),blend(b,c,t),t);
    const joints=rows.map(y=>{
      const sit=Math.min(1,(y-145)/100), fold=Math.max(0,Math.min(1,(y-249)/112));
      const origin=y<245 ? curve(upper(145),hip,leg(245),sit) :
        y<249 ? leg(y) : y<361 ? curve(leg(249),knee,calf(361),fold) : calf(y);
      const angle=mix(mix(back,thigh,sit),shin,fold);
      const tuck=bend*smooth(156,243,y)*(1-smooth(338,414,y));
      const scale=mix(width,1-.18*contact,sit)*(1-.43*tuck);
      return {origin,x:Math.cos(angle*rad)*scale,y:Math.sin(angle*rad)*scale};
    });
    let k=0;
    for (let i=0;i<rows.length-1;i++) {
      const a=joints[i], b=joints[i+1], span=rows[i+1]-rows[i];
      const dx=b.origin.x-a.origin.x, dy=b.origin.y-a.origin.y;
      for (const side of [-1,1]) {
        const x=side*w/2;
        for (const j of [a,b]) {
          const t=j===a?0:x;
          const vx=(dx+(b.x-a.x)*t)/span, vy=(dy+(b.y-a.y)*t)/span;
          const y=j===a?rows[i]:rows[i+1];
          transform(cells[k++],`matrix(${j.x} ${j.y} ${vx} ${vy} ${j.origin.x-vx*y} ${j.origin.y-vy*y})`);
        }
      }
    }
  }
  // Hermite interpolation carries the incoming velocity through the seated
  // pose. Endpoints have zero velocity for the hand-off to idle/breathing.
  function sample(rows,t) {
    let i=0;
    while (i<rows.length-2 && t>rows[i+1][0]) i++;
    const a=rows[i], b=rows[i+1], prev=rows[i-1], next=rows[i+2];
    const d=b[0]-a[0], u=(t-a[0])/d;
    return a.map((v,k)=>{
      const m=prev ? (b[k]-prev[k])*d/(b[0]-prev[0]) : 0;
      const n=next ? (next[k]-v)*d/(next[0]-a[0]) : 0;
      return mix(v,b[k],u*u*(3-2*u))+u*(1-u)*(m*(1-u)-n*u);
    });
  }
  // time, hip, knee, feet, spine, head. Fold the knees before taking
  // weight on the mattress, then unroll the spine towards the pillow.
  const reclining = [
    [0,    0,195,   0,305,   0,440,   0,  0],
    [.15,-24,252,  53,316,  18,417,  -9,  4],
    [.35,-29,353,  65,306, 107,387, -10, -4],
    [.54,-15,363,  80,309, 163,379, -37,-22],
    [.77,-11,349,  90,310, 188,372, -68,-52],
    [1,  -13,347,  96,327, 209,364, -86,-67]
  ];

  function headpiece({outfit,sheet,id,accessory,anchors}) {
    const anchor=anchors[0];
    if (!accessory || !anchor) return null;
    const fit=window.YukiHeadwear.fit(id,outfit,accessory,0,anchor,sheet.width);
    const unit=anchor[2]*sheet.width, width=fit['--aws']*unit;
    const box=accessory.svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
    const height=width*box[3]/box[2], angle=parseFloat(fit['--arot']);
    const socket=xy((anchor[0]-.5)*sheet.width+fit['--adx']*unit,
      (anchor[3] ?? anchor[1])*444+fit['--ady']*unit);
    const center=offset(socket,angle,(.5-fit['--aax'])*width,(.5-fit['--aay'])*height);
    const svg=accessory.svg.replace('<svg ',`<svg x="${-width/2}" y="${-height/2}" width="${width}" height="${height}" `);
    return {width,height,angle,center,svg};
  }
  function hair({locks,n},w) {
    if (!locks) return '';
    const [tip,end,mid,root]=locks;
    return (n===18 ? [1] : [-1,1]).map(s=>{
      const shape=`M${s*root} 89L${s*mid} ${Math.min(154,tip-16)}L${s*end} ${tip-5}
        L${s*(end+10)} ${tip}L${s*w/2} ${tip-12}V80Z`;
      return `<clipPath id="yn-lock${s}"><path d="${shape}"/></clipPath>
        <g data-lock="${s}"><g clip-path="url(#yn-lock${s})"><use href="#ys-cloth"/></g></g>`;
    }).join('');
  }
  function create(el,look) {
    const parts=window.YukiStage.nightParts(look.outfit,look.sheet);
    const {n,wx,wy,ex,ey}=parts, w=look.sheet.width, hat=headpiece(look);
    const strip=(name,y,height)=>`<clipPath id="yn-${name}"><rect x="${-w/2}" y="${y}" width="${w}" height="${height}"/></clipPath>`;
    const shut=look.eyelids ? `<use href="#ys-cloth"/>${look.eyelids}` : `<use href="#ys-cloth" x="${-4*w}"/>`;
    el.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" class="yn-stage" viewBox="-260 0 520 444" aria-hidden="true">
      <defs>${parts.defs}
        <linearGradient id="ys-lilac"><stop stop-color="#ac9dc9"/><stop offset=".55" stop-color="#e3d7f3"/><stop offset="1" stop-color="#b5a8cd"/></linearGradient>
        <clipPath id="yn-surface"><rect x="-260" width="520" y="-150" height="594"/></clipPath>
        <clipPath id="yn-outline"><polygon points="${parts.cutoff}"/></clipPath>
        <clipPath id="yn-drape"><rect x="-260" width="520" y="0" height="444"/></clipPath>
        ${strip('face',0,n?100:105)}${strip('chest',90,58)}
        <g id="yn-clothes"><g clip-path="url(#yn-outline)"><use href="#ys-cloth"/></g>${parts.coat}</g>
      </defs>
      ${B.back()}
      <g clip-path="url(#yn-surface)">
        ${hair(parts,w)}
        <g clip-path="url(#yn-drape)">
          <g class="yn-lower">${fabric(w)}</g>
          <g class="yn-chest" clip-path="url(#yn-chest)"><use href="#yn-clothes"/></g>
        </g>
        <g class="yn-head" clip-path="url(#yn-face)">
          <use class="yn-open" href="#ys-cloth"/><g class="yn-shut">${shut}</g>
        </g>
        ${parts.folds}
      </g>
      ${B.front()}
      ${parts.arm(1)}${parts.hand(1)}
      ${B.toy()}
      ${parts.arm(-1)}
      <g class="yn-accessory">${hat?.svg || ''}</g>
      ${parts.hand(-1)}
    </svg>`;
    const get=name=>el.querySelector('.yn-'+name);
    const drawBed=B.bind(el), bed=get('bed'), quilt=get('quilt'), toy=get('toy');
    const surface=el.querySelector('#yn-surface rect');
    const head=get('head'), chest=get('chest'), lower=get('lower');
    const cells=lower.querySelectorAll('.yn-cell'), edge=el.querySelector('#yn-drape rect');
    const open=get('open'), shutEyes=get('shut'), piece=get('accessory');
    const locks=Array.from(el.querySelectorAll('[data-lock]'));
    const left=parts.join(el,-1), right=parts.join(el,1);
    let neutral=false;

    function paint({a,p,h,stretch,breath,waking}) {
      const wide=smooth(.02,.32,p), contact=smooth(.61,.99,p);
      const hug=h*contact, roll=Math.sin(Math.PI*h)*contact;
      const air=breath*contact, bend=Math.sin(Math.PI*p);
      const cover=smooth(.13,.88,p);
      const [,x,y,kx,ky,fx,fy,spine,tilt]=sample(reclining,p);
      const seat=smooth(.19,.35,p)*(1-smooth(.5,.76,p));
      const hip=xy(x+roll*5,y+25*seat-3*stretch-9*roll);
      const knee=xy(kx-9*roll,ky-17*roll-5*hug-air);
      const feetEnd=xy(fx-7*roll,fy-6*roll);
      const back=spine+3*stretch+4*roll+air*.85+3*hug;
      const width=1-.13*contact+.12*roll-.07*hug, length=1+.055*stretch;
      const local=(dx,dy)=>offset(hip,back,dx*width,(dy-195)*length);
      const neck=local(0,91);
      const angle=tilt+17*hug-22*roll+air*1.2-7*stretch;
      const rest=at(neck,angle)+' translate(0 -91)';
      transform(head,rest);
      const eyelids=smooth(.29,.58,contact+(1-contact)*stretch);
      shutEyes.setAttribute('opacity',eyelids);
      open.setAttribute('opacity',eyelids===1?0:1);
      transform(chest,at(hip,back)+` scale(${width} ${length}) translate(0 -195)`);

      for (const lock of locks) {
        const side=Number(lock.dataset.lock);
        const sweep=(1-2*waking)*bend*7+air*1.2+stretch*4+(side>0?31:9)*contact;
        transform(lock,at(neck,angle)+` rotate(${back-angle+sweep+side*roll*5} ${side*45} 0) translate(0 -91)`);
      }
      surface.setAttribute('height',594-52*wide);
      for (const layer of [bed,quilt]) {
        layer.setAttribute('opacity',wide);
        transform(layer,`translate(0 ${(1-wide)*57})`);
      }
      const lift=smooth(.27,.55,p)*(1-smooth(.67,.92,p));
      const corner=drawBed({cover,roll,breath:air,load:contact*(1-.52*roll),knee:bend,lift});
      // Once tucked in, the cover occludes everything beyond its leading
      // edge, even the widest skirts and the toes of the boots.
      const limit=mix(260,222,smooth(.18,.36,p));
      const cutoff=mix(limit,corner.x+8,smooth(.47,.72,p));
      edge.setAttribute('width',260+cutoff);
      const hidden=p>.91;
      lower.style.display=hidden?'none':'';
      if (!hidden && (!neutral || p || stretch)) drape(cells,w,hip,knee,feetEnd,back,width,length,bend,contact);
      neutral=!p && !stretch;
      const snuggle=smooth(.08,.95,hug);
      const plush=xy(mix(-28,-86,snuggle),mix(383,348,snuggle)+air*1.8-11*roll);
      transform(toy,at(plush,-32+42*snuggle)+` scale(${.55+.45*snuggle})`);
      toy.setAttribute('opacity',smooth(.06,.48,hug));

      // Far hand traces the top fold towards the chest and then slips
      // behind the plush. On waking it opens out before reaching overhead.
      const shoulderY=n?105:109, shoulderX=n?27:26, restAngle=n?-26:18;
      const far=local(shoulderX,shoulderY);
      const grasp=smooth(.32,.61,p);
      const reach=xy(corner.x+10+12*contact+7*hug,corner.y+2+7*hug);
      const arc=Math.sin(Math.PI*stretch);
      const relaxed=xy(local(wx,wy).x+67*arc+(58-wx)*stretch,local(wx,wy).y-(wy-8)*stretch);
      const rightWrist=blend(relaxed,reach,grasp);
      rightWrist.y=Math.min(rightWrist.y-Math.sin(Math.PI*grasp)*22,374);
      const rightElbow=xy(local(ex,ey).x+42*arc+(73-ex)*stretch,local(ex,ey).y-(ey-62)*stretch);
      const elbow=blend(rightElbow,xy(far.x+35,far.y-18-9*roll),grasp);
      right({shoulder:far,elbow,wrist:rightWrist},mix(restAngle-136*stretch,-83+39*hug,grasp),grasp);

      // Take the accessory by its rim. First lift clear of the ears, then
      // carry it beside the face until the pillow is within arm's reach.
      const near=local(-shoulderX,shoulderY);
      let wrist=local(-wx,wy), joint=local(-ex,ey), fingers=-restAngle;
      if (hat) {
        const take=smooth(0,.36,a), clear=smooth(.32,.53,a), carry=smooth(.47,1,a);
        const put=smooth(.46,.78,p);
        const held=xy(near.x-74-7*stretch,near.y+37+9*stretch);
        const stash=xy(-209,412);
        const from=xy(hat.center.x-35*clear,hat.center.y-17*clear);
        const center=blend(blend(from,held,carry),stash,put);
        center.x-=31*Math.sin(Math.PI*carry);
        center.y-=17*Math.sin(Math.PI*put);
        const scale=mix(1,Math.min(1,50/Math.max(hat.width,hat.height)),put);
        const turn=hat.angle-14*clear+25*carry-16*put;
        transform(piece,at(center,turn)+` scale(${scale})`);
        const grip=offset(center,turn,hat.width*scale*(-.24+.4*carry),hat.height*scale*(look.id==='flowercrown'?-.12:.29-.24*put));
        const prep=Math.sin(Math.PI*take);
        fingers=mix(fingers,-137-116*carry-37*put,take);
        const target=offset(grip,fingers,0,-12);
        wrist=blend(wrist,target,take);
        wrist.x-=54*prep;
        // The elbow leads on the way up and folds in as the wrist
        // passes the temple. Keep its bend while holding small pins.
        const elbowX=near.x-50-8*prep;
        const elbowY=mix((near.y+wrist.y)/2+15,near.y+55,carry);
        joint=blend(joint,xy(elbowX,elbowY),take);
        joint=blend(joint,xy(-159,388),put);
      } else {
        wrist=xy(wrist.x-67*arc-(58-wx)*stretch,wrist.y-(wy-14)*stretch);
        joint=xy(joint.x-42*arc-(73-ex)*stretch,joint.y-(ey-65)*stretch);
        fingers+=136*stretch;
      }
      const release=hat ? smooth(.78,.997,p) : smooth(.35,.94,p);
      wrist.y=Math.min(wrist.y,hat?420:377);
      const cuddle=xy(-116+41*snuggle,371-9*snuggle+air*1.6-8*roll);
      wrist=blend(wrist,cuddle,release);
      wrist.y-=14*Math.sin(Math.PI*release);
      joint=blend(joint,xy(-69+29*snuggle,383-8*roll),release);
      fingers=mix(fingers,(hat?-277:83)+47*snuggle,release);
      left({shoulder:near,elbow:joint,wrist},fingers,smooth(.4,.83,p));
      return {wide,height:Math.max(.41,1-(neck.y-91)/444+.045)};
    }
    return {paint,equipped:!!hat};
  }
  window.YukiSleepRig={create};
})();
