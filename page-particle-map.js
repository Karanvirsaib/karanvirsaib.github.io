/* Capture the visible foreground as colored particle positions. */
(()=>{
 const main=document.querySelector('main');
 if(!main)return;
 const visible=(el,r,s)=>r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>0;
 function capture(){
  const w=innerWidth,h=innerHeight,c=document.createElement('canvas');
  c.width=w;c.height=h;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  const elements=[...main.querySelectorAll('*')];
  const boxes=elements.map(el=>({el,r:el.getBoundingClientRect(),s:getComputedStyle(el)})).filter(o=>visible(o.el,o.r,o.s));
  // Draw borders and small surface panels. Section backgrounds stay in the page.
  for(const {el,r,s} of boxes){
   if(el.closest('svg')||el.matches('section,main,footer,.hero-grid'))continue;
   if(r.width*r.height< w*h*.45 && s.backgroundColor!=='transparent' && s.backgroundColor!=='rgba(0, 0, 0, 0)'){
    ctx.fillStyle=s.backgroundColor;ctx.fillRect(r.x,r.y,r.width,r.height);
   }
   for(const side of ['Top','Right','Bottom','Left']){
    const width=parseFloat(s['border'+side+'Width']);
    if(!width||s['border'+side+'Style']==='none')continue;
    ctx.fillStyle=s['border'+side+'Color'];
    if(side==='Top')ctx.fillRect(r.x,r.y,r.width,width);
    if(side==='Bottom')ctx.fillRect(r.x,r.bottom-width,r.width,width);
    if(side==='Left')ctx.fillRect(r.x,r.y,width,r.height);
    if(side==='Right')ctx.fillRect(r.right-width,r.y,width,r.height);
   }
   if(el instanceof HTMLCanvasElement){try{ctx.drawImage(el,r.x,r.y,r.width,r.height)}catch{}}
  }
  // Use word ranges so line wrapping follows the actual layout.
  const walker=document.createTreeWalker(main,NodeFilter.SHOW_TEXT);
  const range=document.createRange();
  let node;
  while((node=walker.nextNode())){
   const el=node.parentElement;
   if(!el||el.closest('script,style,svg,dialog,[aria-hidden="true"]'))continue;
   const s=getComputedStyle(el),r=el.getBoundingClientRect();
   if(!visible(el,r,s))continue;
   ctx.font=s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+s.fontFamily;
   ctx.fillStyle=s.color;ctx.textBaseline='alphabetic';
   for(const match of node.textContent.matchAll(/\S+/g)){
    range.setStart(node,match.index);range.setEnd(node,match.index+match[0].length);
    const box=range.getBoundingClientRect();
    if(box.bottom<=0||box.top>=h||!box.width)continue;
    let word=match[0];
    if(s.textTransform==='uppercase')word=word.toUpperCase();
    if(s.textTransform==='lowercase')word=word.toLowerCase();
    const m=ctx.measureText(word),a=m.actualBoundingBoxAscent||parseFloat(s.fontSize)*.75,d=m.actualBoundingBoxDescent||0;
    ctx.fillText(word,box.left,box.top+(box.height-a-d)/2+a);
   }
  }
  const data=ctx.getImageData(0,0,w,h).data,pts=[];
  const step=innerWidth<700?5:5;
  for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
   const i=(y*w+x)*4;
   if(data[i+3]>80)pts.push({x,y,ink:'rgb('+data[i]+','+data[i+1]+','+data[i+2]+')'});
  }
  return pts;
 }
 window.portfolioParticleMap={capture};
})();
