/* Select a high-contrast cursor color from the surface under the pointer. */
(()=>{
 const cache=new WeakMap();
 const dark='#101010',light='#ffffff';
 function parse(value){
  const m=value.match(/[\d.]+/g);
  if(!m||m.length<3)return null;
  return [Number(m[0]),Number(m[1]),Number(m[2]),m.length>3?Number(m[3]):1];
 }
 function luminance(rgb){
  const c=rgb.map(v=>{v=v/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});
  return .2126*c[0]+.7152*c[1]+.0722*c[2];
 }
 function at(x,y){
  const el=document.elementFromPoint(Math.max(0,Math.min(innerWidth-1,x)),Math.max(0,Math.min(innerHeight-1,y)))||document.body;
  const theme=document.body.className,hover=el.matches(':hover'),old=cache.get(el),now=performance.now();
  if(old&&old.theme===theme&&old.hover===hover&&now-old.time<120)return old.tone;
  let r=0,g=0,b=0,a=0,node=el;
  while(node&&a<.995){
   const bg=parse(getComputedStyle(node).backgroundColor);
   if(bg){const weight=Math.max(0,Math.min(1,bg[3]))*(1-a);r+=bg[0]*weight;g+=bg[1]*weight;b+=bg[2]*weight;a+=weight}
   node=node.parentElement;
  }
  const base=document.body.classList.contains('light')?[238,236,229]:[12,13,12];
  r+=base[0]*(1-a);g+=base[1]*(1-a);b+=base[2]*(1-a);
  const l=luminance([r,g,b]);
  const tone=l>.179?{ink:dark,edge:light}:{ink:light,edge:dark};
  cache.set(el,{theme,hover,time:now,tone});return tone;
 }
 function paint(el,x,y){
  if(!el)return;
  const tone=at(x,y);
  if(el.dataset.cursorTone===tone.ink)return;
  el.dataset.cursorTone=tone.ink;
  el.style.setProperty('--cursor-ink',tone.ink);
  el.style.setProperty('--cursor-edge',tone.edge);
 }
 window.portfolioCursorContrast={at,paint};
})();
