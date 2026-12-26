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

 // Sample visible heading glyphs to give the particles a destination shape.
 function headingPoints(dy){
  const w=innerWidth,h=innerHeight,c=document.createElement('canvas');
  c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='#fff';ctx.textBaseline='alphabetic';
  for(const el of main.querySelectorAll('.role,h2,.hero .name,.project-copy p,.bio p,.lab-grid b')){
   const box=el.getBoundingClientRect();
   if(box.bottom+dy<0||box.top+dy>h)continue;
   const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
   let node;
   while((node=walker.nextNode())){
    const style=getComputedStyle(node.parentElement);
    ctx.font=style.fontStyle+' '+style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
    const range=document.createRange();
    for(let i=0;i<node.length;i++){
     range.setStart(node,i);range.setEnd(node,i+1);
     const r=range.getBoundingClientRect(),ch=node.textContent[i];
     if(!r.width||r.bottom+dy<0||r.top+dy>h||ch===' ')continue;
     const m=ctx.measureText(ch),asc=m.actualBoundingBoxAscent||parseFloat(style.fontSize)*.75,desc=m.actualBoundingBoxDescent||0;
     ctx.fillText(ch,r.left,r.top+dy+(r.height-asc-desc)/2+asc);
    }
   }
  }
  const data=ctx.getImageData(0,0,w,h).data,pts=[];
  const stride=innerWidth<700?5:6;
  for(let y=0;y<h;y+=stride)for(let x=0;x<w;x+=stride){
   if(data[(y*w+x)*4+3]>100)pts.push({x,y});
  }
  for(let i=pts.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pts[i],pts[j]]=[pts[j],pts[i]]}
  return pts.slice(0,1800);
 }
 function snapshot(holder){
  const r=main.getBoundingClientRect(),copy=main.cloneNode(true);
  copy.style.setProperty('left',r.left+'px','important');
  copy.style.setProperty('top',r.top+'px','important');
  copy.style.setProperty('width',r.width+'px','important');
  copy.querySelectorAll('dialog,script').forEach(el=>el.remove());
  holder.replaceChildren(copy);
 }
 let active=null,pending=null;
 const sectionFor=hash=>{
  const id=(hash||'#home').slice(1);
  return ['home','work','details','lab'].includes(id)?document.getElementById(id):null;
 };
 const topFor=el=>Math.max(0,el.getBoundingClientRect().top+scrollY);
 function jump(top){window.scrollTo({top,behavior:'instant'})}
 function showViewport(){main.querySelectorAll('.motion-reveal').forEach(el=>{const r=el.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)el.classList.add('is-visible')})}
 function finish(){
  if(!active)return;
  const a=active;active=null;cancelAnimationFrame(a.frame);
  if(!a.jumped){jump(a.top);if(a.push)history.pushState(null,'',a.hash)}
  a.overlay.remove();root.classList.remove('particle-navigating');
  if(a.focus){a.target.setAttribute('tabindex','-1');a.target.focus({preventScroll:true})}
  if(pending){const p=pending;pending=null;navigate(p.hash,p.push,p.focus)}
 }
 function navigate(hash,push,focus){
  const target=sectionFor(hash);if(!target)return;
  if(active){pending={hash,push,focus};return}
  const top=topFor(target);
  if(reduce.matches||document.hidden||Math.abs(top-scrollY)<2){
   jump(top);if(push&&location.hash!==hash)history.pushState(null,'',hash);
   if(focus){target.setAttribute('tabindex','-1');target.focus({preventScroll:true})}return;
  }
  let overlay;
  try{
   const origin=scrollY,source=headingPoints(0);
   jump(top);showViewport();
   const destination=headingPoints(0);
   jump(origin);
   const direction=top>=origin?1:-1;
   const particles=[];
   const count=Math.min(innerWidth<700?650:1600,Math.max(source.length,destination.length));
   for(let i=0;i<count;i++){
    const a=source[i%source.length]||{x:innerWidth/2,y:innerHeight/2};
    const b=destination[i%destination.length]||{x:innerWidth/2,y:innerHeight/2};
    const delay=Math.random()*.18, drift=(Math.random()-.5)*100;
    particles.push({a,b,delay,drift,arc:direction*(55+Math.random()*Math.min(innerHeight*.32,220)),size:.8+Math.random()*2,t:Math.random()});
   }
   overlay=document.createElement('div');overlay.className='particle-transition';overlay.setAttribute('aria-hidden','true');overlay.inert=true;
   const holder=document.createElement('div');holder.className='particle-snapshot';snapshot(holder);
   const canvas=document.createElement('canvas');overlay.append(holder,canvas);document.body.append(overlay);
   const ctx=sizeCanvas(canvas,innerWidth,innerHeight,dpr());
   root.classList.add('particle-navigating');
   active={overlay,target,top,hash,push,focus,jumped:false,frame:0};
   const state=active,start=performance.now(),duration=1550;
   const palette=[color('--accent')||'#d8b46a',color('--ink')||'#f4f0e7',color('--muted')||'#a59f92'];
   function frame(now){
    if(active!==state)return;
    const t=clamp((now-start)/duration);
    if(t>=.5&&!state.jumped){
     jump(top);if(push&&location.hash!==hash)history.pushState(null,'',hash);
     state.jumped=true;showViewport();snapshot(holder);
    }
    const phase=t<.5?smooth(t*2):1-smooth((t-.5)*2);
    if(phase<=.001){holder.style.filter='none';holder.style.opacity='1'}
    else if(!window.SVGFECompositeElement){holder.style.filter='none';holder.style.opacity=String(1-phase)}
    else if(phase>=.999){holder.style.filter='none';holder.style.opacity='0'}
    else{
     holder.style.opacity='1';holder.style.filter='url(#portfolio-dissolve)';
     alpha.setAttribute('intercept',String(-32*(.15+.7*phase)));
    }
    ctx.clearRect(0,0,innerWidth,innerHeight);
    for(const p of particles){
     const u=clamp((t-p.delay)/(1-.18)),v=smooth(u),bend=Math.sin(Math.PI*v);
     const x=p.a.x+(p.b.x-p.a.x)*v+p.drift*bend;
     const y=p.a.y+(p.b.y-p.a.y)*v+p.arc*bend;
     ctx.globalAlpha=Math.sin(Math.PI*u)*(.55+p.t*.4);
     ctx.fillStyle=palette[Math.floor(p.t*3)];
     ctx.fillRect(x,y,p.size,p.size);
    }
    ctx.globalAlpha=1;
    if(t>=1){finish();return}
    state.frame=requestAnimationFrame(frame);
   }
   state.frame=requestAnimationFrame(frame);
  }catch(error){
   if(overlay)overlay.remove();root.classList.remove('particle-navigating');active=null;
   jump(top);if(push&&location.hash!==hash)history.pushState(null,'',hash);
  }
 }
 document.addEventListener('click',e=>{
  const link=e.target.closest?.('a[href^="#"]');
  if(!link||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||reduce.matches)return;
  const hash=link.getAttribute('href');if(!sectionFor(hash))return;
  e.preventDefault();navigate(hash,true,e.detail===0);
 });
 history.scrollRestoration='manual';
 addEventListener('popstate',()=>{
  if(active){cancelAnimationFrame(active.frame);active.overlay.remove();active=null;pending=null;root.classList.remove('particle-navigating')}
  if(sectionFor(location.hash))navigate(location.hash||'#home',false,true);
 });
 addEventListener('wheel',e=>{if(active)e.preventDefault()},{passive:false});
 addEventListener('touchmove',e=>{if(active)e.preventDefault()},{passive:false});
 addEventListener('resize',()=>{if(active)finish()},{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)finish()});
 reduce.addEventListener('change',()=>{if(reduce.matches&&active)finish()});
})();
