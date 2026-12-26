/* Scroll-linked disintegration for the portfolio sections. */
(()=>{
 const root=document.documentElement,reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const source=document.getElementById('portfolio-dissolve');
 const sections=[...document.querySelectorAll('.hero,.project,.details,.lab')];
 if(!source||!sections.length)return;
 const defs=source.parentElement,canvas=document.createElement('canvas');
 canvas.className='scroll-particles';canvas.setAttribute('aria-hidden','true');document.body.append(canvas);
 let ctx,frame=0,scenes=[],lastScroll=-1000;
 const clamp=n=>Math.max(0,Math.min(1,n));
 const smooth=n=>{n=clamp(n);return n*n*(3-2*n)};
 function resize(){
  const ratio=Math.min(devicePixelRatio||1,1.5);
  canvas.width=Math.round(innerWidth*ratio);canvas.height=Math.round(innerHeight*ratio);
  ctx=canvas.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);
 }
 function sample(heading){
  if(!heading)return [];
  const box=heading.getBoundingClientRect(),w=Math.ceil(box.width),h=Math.ceil(box.height);
  if(w<1||h<1||w*h>4000000)return [];
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const pen=c.getContext('2d',{willReadFrequently:true});pen.fillStyle='#fff';
  const walker=document.createTreeWalker(heading,NodeFilter.SHOW_TEXT),range=document.createRange();
  let node;
  while((node=walker.nextNode())){
   const s=getComputedStyle(node.parentElement);
   pen.font=s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+s.fontFamily;
   for(let i=0;i<node.length;i++){
    range.setStart(node,i);range.setEnd(node,i+1);
    const r=range.getBoundingClientRect(),ch=node.textContent[i];
    if(!r.width||ch===' ')continue;
    const m=pen.measureText(ch),a=m.actualBoundingBoxAscent||parseFloat(s.fontSize)*.75,d=m.actualBoundingBoxDescent||0;
    pen.fillText(ch,r.left-box.left,r.top-box.top+(r.height-a-d)/2+a);
   }
  }
  const pixels=pen.getImageData(0,0,w,h).data,pts=[];
  const step=innerWidth<700?7:8;
  for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
   if(pixels[(y*w+x)*4+3]>90)pts.push({x,y,dx:(Math.random()-.5)*110,dy:(Math.random()-.5)*90,size:.7+Math.random()*1.5});
  }
  return pts.slice(0,350);
 }
 function init(){
  scenes.forEach(s=>{s.filter.remove();s.targets.forEach(el=>{el.style.removeProperty('filter');el.classList.remove('scroll-particle-target')});s.el.classList.remove('scroll-dissolve-active')});
  scenes=sections.map((el,i)=>{
   const filter=source.cloneNode(true),id='scroll-dissolve-'+i;
   filter.id=id;filter.querySelector('feTurbulence').setAttribute('seed',String(i+11));
   defs.append(filter);
   const targets=[...el.querySelectorAll(i===0?'.roles,.hero-note,.scroll':'.project-copy,.demo,.project-index,.details-title,.bio,.lab header,.lab-grid')];
   const heading=el.querySelector('.roles,h2,.details-title h2,.lab h2');
   return {el,filter,alpha:filter.querySelector('feFuncA'),id,targets,heading,points:sample(heading),level:1};
  });
  resize();schedule();
 }
 function clear(){
  if(ctx)ctx.clearRect(0,0,innerWidth,innerHeight);
  scenes.forEach(s=>{s.el.classList.remove('scroll-dissolve-active');s.targets.forEach(el=>{el.style.removeProperty('filter');el.classList.remove('scroll-particle-target')});s.level=1});
 }
 function render(){
  frame=0;if(!ctx)return;
  ctx.clearRect(0,0,innerWidth,innerHeight);
  if(reduce.matches||root.classList.contains('particle-navigating')){clear();return}
  const h=innerHeight,activity=1-smooth((performance.now()-lastScroll-160)/320);
  for(const s of scenes){
   const r=s.el.getBoundingClientRect();
   let level=1;
   if(r.bottom<=0||r.top>=h){level=1}
   else if(r.top>h*.15)level=smooth((h*.95-r.top)/(h*.8));
   else if(r.bottom<h*.7)level=smooth(r.bottom/(h*.7));
   level=1-(1-level)*activity;
   const active=level<.985&&r.bottom>0&&r.top<h;
   s.el.classList.toggle('scroll-dissolve-active',active);
   for(const el of s.targets){
    el.classList.toggle('scroll-particle-target',active);
    if(active)el.style.filter='url(#'+s.id+')';else el.style.removeProperty('filter');
   }
   if(!active)continue;
   const quantized=Math.round(level*30)/30;
   s.alpha.setAttribute('intercept',String(-32*(.15+.7*(1-quantized))));
   if(!s.heading)continue;
   const box=s.heading.getBoundingClientRect(),tone=window.portfolioCursorContrast?.at(Math.max(0,box.left+box.width/2),Math.max(0,Math.min(h-1,box.top+box.height/2)));
   ctx.fillStyle=tone?.ink||'#d8b46a';ctx.globalAlpha=Math.sin(Math.PI*level)*.85;
   const scatter=1-level;
   for(const p of s.points){
    const x=box.left+p.x+p.dx*scatter,y=box.top+p.y+p.dy*scatter;
    ctx.fillRect(x,y,p.size,p.size);
   }
   ctx.globalAlpha=1;
  }
  if(activity>0)schedule();
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(render)}
 addEventListener('scroll',()=>{lastScroll=performance.now();schedule()},{passive:true});
 addEventListener('resize',init,{passive:true});
 reduce.addEventListener('change',schedule);
 new MutationObserver(schedule).observe(root,{attributes:true,attributeFilter:['class']});
 init();
 document.fonts?.ready.then(init);
})();
