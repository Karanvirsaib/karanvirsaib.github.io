/* Immediate page transitions using live DOM snapshots and moving particles. */
(()=>{
 const main=document.querySelector('main'),root=document.documentElement;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(!main)return;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const section=hash=>['home','work','details','lab'].includes((hash||'#home').slice(1))?document.getElementById((hash||'#home').slice(1)):null;
 const topOf=el=>Math.max(0,el.getBoundingClientRect().top+scrollY);
 const jump=y=>window.scrollTo({top:y,behavior:'instant'});
 let active=null;
 const ns='http://www.w3.org/2000/svg';
 function svg(tag,attrs){
  const e=document.createElementNS(ns,tag);
  for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
  return e;
 }
 const filters=svg('svg',{width:0,height:0,'aria-hidden':'true'});
 filters.style.position='absolute';filters.style.pointerEvents='none';
 const defs=svg('defs',{}),filter=svg('filter',{id:'page-particle-mask',x:'0%',y:'0%',width:'100%',height:'100%','color-interpolation-filters':'sRGB'});
 filter.append(svg('feTurbulence',{type:'fractalNoise',baseFrequency:'.22',numOctaves:2,seed:13,result:'noise'}));
 filter.append(svg('feColorMatrix',{in:'noise',type:'matrix',values:'0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .2126 .7152 .0722 0 0',result:'luma'}));
 const transfer=svg('feComponentTransfer',{in:'luma',result:'mask'});
 const alpha=svg('feFuncA',{type:'linear',slope:32,intercept:0});
 transfer.append(alpha);filter.append(transfer);
 filter.append(svg('feComposite',{in:'SourceGraphic',in2:'mask',operator:'in'}));
 defs.append(filter);filters.append(defs);document.body.append(filters);
 function snapshot(layer,top,w){
  const copy=main.cloneNode(true),originalCanvases=main.querySelectorAll('canvas');
  copy.querySelectorAll('canvas').forEach((c,i)=>{
   try{c.getContext('2d').drawImage(originalCanvases[i],0,0)}catch{}
  });
  copy.querySelectorAll('script,dialog').forEach(e=>e.remove());
  Object.assign(copy.style,{position:'absolute',left:'0',top:top+'px',width:w+'px',margin:'0',pointerEvents:'none'});
  copy.querySelectorAll('.role,.motion-reveal,.demo').forEach(e=>{
   e.style.setProperty('animation','none','important');
   e.style.setProperty('transition','none','important');
   e.style.setProperty('opacity','1','important');
   e.style.setProperty('translate','none','important');
  });
  layer.append(copy);
  return copy;
 }
 // Paint a lightweight particle map from the same visible DOM as the snapshot.
 function map(copy,origin,w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle=getComputedStyle(document.body).backgroundColor;ctx.fillRect(0,0,w,h);
  const visible=(r)=>r.width>0&&r.height>0&&r.right>origin&&r.left<origin+w&&r.bottom>0&&r.top<h;
  const transparent=s=>!s||s==='transparent'||s==='rgba(0, 0, 0, 0)';
  for(const el of copy.querySelectorAll('*')){
   if(el.closest('svg,script,style'))continue;
   const r=el.getBoundingClientRect();if(!visible(r))continue;
   const s=getComputedStyle(el);if(s.display==='none'||s.visibility==='hidden'||Number(s.opacity)===0)continue;
   if(!transparent(s.backgroundColor)){ctx.fillStyle=s.backgroundColor;ctx.fillRect(r.left-origin,r.top,r.width,r.height)}
   for(const side of ['Top','Right','Bottom','Left']){
    const b=parseFloat(s['border'+side+'Width']);if(!b||s['border'+side+'Style']==='none')continue;
    ctx.fillStyle=s['border'+side+'Color'];
    if(side==='Top')ctx.fillRect(r.left-origin,r.top,r.width,b);
    if(side==='Bottom')ctx.fillRect(r.left-origin,r.bottom-b,r.width,b);
    if(side==='Left')ctx.fillRect(r.left-origin,r.top,b,r.height);
    if(side==='Right')ctx.fillRect(r.right-origin-b,r.top,b,r.height);
   }
  }
  const walker=document.createTreeWalker(copy,NodeFilter.SHOW_TEXT),range=document.createRange();
  let node;
  while((node=walker.nextNode())){
   const el=node.parentElement;if(!el||el.closest('svg,script,style'))continue;
   const r=el.getBoundingClientRect();if(!visible(r))continue;
   const s=getComputedStyle(el);if(s.display==='none'||s.visibility==='hidden'||Number(s.opacity)===0)continue;
   ctx.font=s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+s.fontFamily;
   ctx.fillStyle=transparent(s.color)?(s.webkitTextStrokeColor||getComputedStyle(root).getPropertyValue('--ink')):s.color;
   ctx.textBaseline='alphabetic';
   for(const m of node.textContent.matchAll(/\S+/g)){
    range.setStart(node,m.index);range.setEnd(node,m.index+m[0].length);
    const b=range.getBoundingClientRect();if(!visible(b))continue;
    const word=s.textTransform==='uppercase'?m[0].toUpperCase():m[0];
    const mt=ctx.measureText(word),a=mt.actualBoundingBoxAscent||parseFloat(s.fontSize)*.75,d=mt.actualBoundingBoxDescent||0;
    ctx.fillText(word,b.left-origin,b.top+(b.height-a-d)/2+a);
   }
  }
  return c;
 }
 function makeTiles(from,to,w,h){
  const step=Math.max(4,Math.ceil(Math.sqrt(w*h/65000)));
  const cols=Math.ceil(w/step),rows=Math.ceil(h/step),count=cols*rows;
  const a=from.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;
  const b=to.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;
  const data=new Float32Array(count*11);
  for(let row=0,i=0;row<rows;row++)for(let col=0;col<cols;col++,i++){
   const x=Math.min(w-1,col*step+step/2),y=Math.min(h-1,row*step+step/2);
   const tc=(col+Math.floor(cols*(.18+.16*Math.sin(row*.12))))%cols;
   const tr=(row+Math.floor(rows*.24))%rows;
   const tx=Math.min(w-1,tc*step+step/2),ty=Math.min(h-1,tr*step+step/2);
   const ai=(Math.floor(y)*w+Math.floor(x))*4,bi=(Math.floor(ty)*w+Math.floor(tx))*4,j=i*11;
   data.set([x,y,tx,ty,a[ai]/255,a[ai+1]/255,a[ai+2]/255,b[bi]/255,b[bi+1]/255,b[bi+2]/255,
    (Math.sin(col*.14+row*.09)+1)/2],j);
  }
  return {data,count,step};
 }
 const vertex=`
 precision highp float;
 attribute vec2 aFrom;
 attribute vec2 aTo;
 attribute vec3 aColorFrom;
 attribute vec3 aColorTo;
 attribute float aWave;
 uniform vec2 uSize;
 uniform float uTime;
 uniform float uStep;
 varying vec3 vColor;
 varying float vRound;
 float ease(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
 void main(){
  float t=ease((uTime-aWave*.10)/.90);
  float spread=sin(t*3.14159265);
  vec2 p=mix(aFrom,aTo,t);
  vec2 radial=(aFrom-uSize*.5)/max(uSize.x,uSize.y);
  vec2 swirl=vec2(-radial.y,radial.x)*max(uSize.x,uSize.y)*.65;
  p+=spread*(swirl+vec2(sin(aWave*24.)*12.,uSize.y*.11));
  vec3 tone=mix(vec3(.22,.68,.59),vec3(.85,.70,.40),aWave);
  vColor=mix(mix(aColorFrom,aColorTo,t),tone,spread*.18);
  vRound=spread;
  gl_PointSize=mix(uStep+1.,max(2.8,uStep*.65),spread);
  gl_Position=vec4(p.x/uSize.x*2.-1.,1.-p.y/uSize.y*2.,0.,1.);
 }`;
 const fragment=`
 precision mediump float;
 varying vec3 vColor;
 varying float vRound;
 void main(){
  float d=length(gl_PointCoord-.5)*2.;
  float a=mix(1.,1.-smoothstep(.65,1.,d),vRound);
  gl_FragColor=vec4(vColor,a);
 }`;
 function renderer(canvas,tiles,w,h){
  let gl;
  try{gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false})}catch{}
  if(gl)try{
   canvas.width=w;canvas.height=h;
   function shader(type,source){
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('Shader compilation failed');
    return s;
   }
   const program=gl.createProgram();
   gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
   gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
   gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Shader linking failed');
   gl.useProgram(program);
   const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,tiles.data,gl.STATIC_DRAW);
   for(const [name,size,offset] of [['aFrom',2,0],['aTo',2,2],['aColorFrom',3,4],['aColorTo',3,7],['aWave',1,10]]){
    const loc=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,44,offset*4);
   }
   const time=gl.getUniformLocation(program,'uTime');
   gl.uniform2f(gl.getUniformLocation(program,'uSize'),w,h);
   gl.uniform1f(gl.getUniformLocation(program,'uStep'),tiles.step);
   gl.viewport(0,0,w,h);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   return {
    draw(t){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(time,t);gl.drawArrays(gl.POINTS,0,tiles.count)},
    dispose(){gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext()}
   };
  }catch{
   const next=document.createElement('canvas');next.style.cssText=canvas.style.cssText;canvas.replaceWith(next);canvas=next;
  }
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d'),v=tiles.data;
  return {
   draw(time){
    ctx.clearRect(0,0,w,h);
    const stride=Math.max(1,Math.ceil(tiles.count/18000));
    for(let i=0;i<tiles.count;i+=stride){
     const j=i*11,t=smooth((time-v[j+10]*.10)/.90),s=Math.sin(t*Math.PI);
     const x=v[j]+(v[j+2]-v[j])*t+s*(-(v[j+1]-h/2)*.65+Math.sin(v[j+10]*24)*12);
     const y=v[j+1]+(v[j+3]-v[j+1])*t+s*((v[j]-w/2)*.65+h*.11);
     const c=[0,1,2].map(k=>Math.round(255*(v[j+4+k]*(1-t)+v[j+7+k]*t)));
     const size=(tiles.step*Math.sqrt(stride)+1)*(1-s*.64);
     ctx.fillStyle='rgb('+c.join(',')+')';ctx.fillRect(x-size/2,y-size/2,size,size);
    }
   },
   dispose(){}
  };
 }

 function finish(go=true){
  if(!active)return;
  const a=active;active=null;cancelAnimationFrame(a.frame);
  if(go){
   jump(a.top);
   if(a.push&&location.hash!==a.hash)history.pushState(null,'',a.hash);
  }
  a.renderer?.dispose();a.overlay.remove();root.classList.remove('page-morph-active','particle-navigating');
  if(go&&a.focus){a.target.setAttribute('tabindex','-1');a.target.focus({preventScroll:true})}
 }
 function navigate(hash,push,focus){
  const target=section(hash);if(!target)return;
  if(active)finish();
  const top=topOf(target);
  if(reduced.matches||document.hidden||Math.abs(top-scrollY)<2){
   jump(top);if(push&&location.hash!==hash)history.pushState(null,'',hash);
   if(focus){target.setAttribute('tabindex','-1');target.focus({preventScroll:true})}return;
  }
  const rect=main.getBoundingClientRect(),left=Math.max(0,rect.left),w=Math.max(1,Math.floor(document.documentElement.clientWidth-left)),h=innerHeight;
  const overlay=document.createElement('div');overlay.dataset.pageMorph='';overlay.inert=true;overlay.setAttribute('aria-hidden','true');
  Object.assign(overlay.style,{position:'fixed',left:left+'px',top:'0',width:w+'px',height:h+'px',overflow:'hidden',zIndex:'60',pointerEvents:'none',background:getComputedStyle(document.body).backgroundColor});
  function layer(){const el=document.createElement('div');Object.assign(el.style,{position:'absolute',inset:'0',overflow:'hidden'});overlay.append(el);return el}
  const fromLayer=layer(),toLayer=layer();toLayer.style.opacity='0';
  const from=snapshot(fromLayer,rect.top,w);
  const to=snapshot(toLayer,rect.top+scrollY-top,w);
  const particleLayer=document.createElement('div');
  Object.assign(particleLayer.style,{position:'absolute',inset:'0',pointerEvents:'none'});
  const canvas=document.createElement('canvas');
  Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'});
  particleLayer.append(canvas);overlay.append(particleLayer);document.body.append(overlay);root.classList.add('page-morph-active','particle-navigating');
  active={overlay,target,top,hash,push,focus,frame:0};
  const state=active;
  try{
   const a=map(from,left,w,h),b=map(to,left,w,h);
   const tiles=makeTiles(a,b,w,h);
   state.renderer=renderer(canvas,tiles,w,h);
   const start=performance.now(),duration=2500;
   function frame(now){
    if(active!==state)return;
    const t=clamp((now-start)/duration);
    const out=smooth((t-.015)/.46),into=smooth((t-.52)/.465);
    fromLayer.style.visibility=out>=.999?'hidden':'visible';
    toLayer.style.opacity=into>0?'1':'0';
    function mask(el,amount){
     if(amount<=.001){el.style.filter='none';el.style.opacity='1';return}
     if(amount>=.999){el.style.opacity='0';return}
     el.style.opacity='1';
     if(window.SVGFECompositeElement){
      el.style.filter='url(#page-particle-mask)';
     }else{el.style.filter='none';el.style.opacity=String(1-amount)}
    }
    // Each layer gets its own threshold so the destination can assemble independently.
    mask(fromLayer,out);
    if(into>0){
     toLayer.style.visibility='visible';
     mask(toLayer,1-into);
    }else toLayer.style.visibility='hidden';
    const threshold=out>0&&out<1?out:1-into;
    alpha.setAttribute('intercept',String(-32*(.15+.7*threshold)));
    particleLayer.style.opacity=String(Math.min(1,t/.09,(1-t)/.09));
    state.renderer.draw(t);
    if(t>=1){finish();return}
    state.frame=requestAnimationFrame(frame);
   }
   state.frame=requestAnimationFrame(frame);
  }catch{finish()}
 }
 document.addEventListener('click',e=>{
  const link=e.target.closest?.('a[href^="#"]');
  if(!link||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const hash=link.getAttribute('href');if(!section(hash))return;
  e.preventDefault();e.stopImmediatePropagation();navigate(hash,true,e.detail===0);
 },true);
 history.scrollRestoration='manual';
 addEventListener('popstate',()=>{finish(false);const el=section(location.hash);if(el)jump(topOf(el))});
 addEventListener('resize',()=>finish());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()});
 reduced.addEventListener('change',()=>{if(reduced.matches)finish()});
 addEventListener('wheel',e=>{if(active)e.preventDefault()},{passive:false});
 addEventListener('touchmove',e=>{if(active)e.preventDefault()},{passive:false});
 addEventListener('keydown',e=>{if(active&&['PageUp','PageDown','Home','End','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault()});
 const style=document.createElement('style');style.textContent='html.page-morph-active,html.page-morph-active body{scroll-behavior:auto!important;overflow-anchor:none!important}';
 document.head.append(style);
})();

