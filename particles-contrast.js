/* Original particle effects for section navigation and pointer movement. */
(()=>{
 const root=document.documentElement;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const fine=matchMedia('(hover: hover) and (pointer: fine)');
 const main=document.querySelector('main');
 if(!main)return;
 const clamp=n=>Math.max(0,Math.min(1,n));
 const smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
 const color=name=>getComputedStyle(root).getPropertyValue(name).trim();
 const dpr=()=>Math.min(devicePixelRatio||1,2);
 function sizeCanvas(canvas,w,h,ratio){
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  const ctx=canvas.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);return ctx;
 }

 // The trail fades after the pointer stops. It runs only while points remain.
 const trail=document.createElement('canvas');
 trail.className='pointer-trail';trail.setAttribute('aria-hidden','true');document.body.append(trail);
 let trailCtx,trailFrame=0,points=[];
 function resizeTrail(){trailCtx=sizeCanvas(trail,innerWidth,innerHeight,dpr());points=[]}
 resizeTrail();
 function drawTrail(now){
  trailFrame=0;const ctx=trailCtx;ctx.clearRect(0,0,innerWidth,innerHeight);
  points=points.filter(p=>now-p.t<360);
  if(reduce.matches||!fine.matches){points=[];return}
  ctx.lineCap='round';ctx.lineJoin='round';
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],life=clamp(1-(now-b.t)/360);
   if(b.t-a.t>100)continue;
   const tone=b.tone||{ink:'#fff',edge:'#101010'};
   const width=.45+life*1.7;
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
   ctx.globalAlpha=life*.7;ctx.strokeStyle=tone.edge;ctx.lineWidth=width+1.8;ctx.stroke();
   ctx.globalAlpha=life*.95;ctx.strokeStyle=tone.ink;ctx.lineWidth=width;ctx.stroke();
  }
  ctx.globalAlpha=1;
  if(points.length)trailFrame=requestAnimationFrame(drawTrail);
 }
 addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||reduce.matches||!fine.matches||root.classList.contains('particle-navigating'))return;
  const now=performance.now(),events=e.getCoalescedEvents?.()||[];
  for(const p of events.length?events:[e])points.push({x:p.clientX,y:p.clientY,t:now,tone:window.portfolioCursorContrast?.at(p.clientX,p.clientY)});
  if(!trailFrame)trailFrame=requestAnimationFrame(drawTrail);
 },{passive:true});
 addEventListener('resize',resizeTrail,{passive:true});
 reduce.addEventListener('change',resizeTrail);

 // Use an SVG noise mask to dissolve the visible page snapshot.
 const ns='http://www.w3.org/2000/svg';
 function svgEl(tag,attrs){const el=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));return el}
 const svg=svgEl('svg',{width:0,height:0,'aria-hidden':'true'});
 svg.style.position='absolute';svg.style.pointerEvents='none';
 const defs=svgEl('defs',{});
 const filter=svgEl('filter',{id:'portfolio-dissolve',x:'0%',y:'0%',width:'100%',height:'100%','color-interpolation-filters':'sRGB'});
 filter.append(svgEl('feTurbulence',{type:'fractalNoise',baseFrequency:'.24',numOctaves:'2',seed:'8',result:'noise'}));
 filter.append(svgEl('feColorMatrix',{in:'noise',type:'matrix',values:'0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .2126 .7152 .0722 0 0',result:'luma'}));
 const transfer=svgEl('feComponentTransfer',{in:'luma',result:'mask'});
 const alpha=svgEl('feFuncA',{type:'linear',slope:'32',intercept:'0'});
 transfer.append(alpha);filter.append(transfer);
 filter.append(svgEl('feComposite',{in:'SourceGraphic',in2:'mask',operator:'in'}));
 defs.append(filter);svg.append(defs);document.body.append(svg);

})();
