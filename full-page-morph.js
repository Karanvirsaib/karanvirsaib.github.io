/* Capture the visible page and move every pixel tile into the next layout. */
(()=>{
 const main=document.querySelector('main'),root=document.documentElement;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(!main)return;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const jump=top=>scrollTo({top,behavior:'instant'});
 const section=hash=>['home','work','details','lab'].includes((hash||'#home').slice(1))?document.getElementById((hash||'#home').slice(1)):null;
 const topOf=el=>Math.max(0,el.getBoundingClientRect().top+scrollY);
 let active=null,serial=0;
 function reveal(){
  main.querySelectorAll('.motion-reveal').forEach(el=>{
   const r=el.getBoundingClientRect();
   if(r.bottom>0&&r.top<innerHeight)el.classList.add('is-visible');
  });
 }
 function dimensions(){
  return {left:0,w:document.documentElement.clientWidth,h:innerHeight};
 }
 async function capture(d){
  const r=document.body.getBoundingClientRect();
  return await html2canvas(document.body,{
   x:0,y:Math.max(0,-r.top),width:Math.ceil(d.w),height:d.h,scale:1,
   scrollX:scrollX,scrollY:scrollY,windowWidth:innerWidth,windowHeight:innerHeight,
   backgroundColor:getComputedStyle(document.body).backgroundColor,
   useCORS:true,allowTaint:false,logging:false,
   ignoreElements:el=>el.hasAttribute('data-morph-overlay')||el.matches('.pointer-trail,.scroll-particles,.cursor,.cursor-ring,.cursor-label,.noise'),
   onclone:doc=>{
    doc.querySelectorAll('.motion-reveal,.role').forEach(el=>{
     el.style.setProperty('animation','none','important');
     el.style.setProperty('transition','none','important');
     el.style.setProperty('opacity','1','important');
     el.style.setProperty('translate','none','important');
    });
    // The canvas renderer does not paint CSS text strokes.
    doc.querySelectorAll('.role.outline').forEach(el=>{
     el.style.setProperty('color','var(--ink)','important');
    });
   }
  });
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
  gl_PointSize=mix(uStep+1.,max(2.2,uStep*.55),spread);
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
   const next=document.createElement('canvas');canvas.replaceWith(next);canvas=next;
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
 function cleanup(){
  if(!active)return;
  const a=active;active=null;
  cancelAnimationFrame(a.frame);a.renderer?.dispose();a.overlay?.remove();
  root.classList.remove('particle-navigating');
 }
 async function navigate(hash,push,focus){
  const target=section(hash);if(!target)return;
  if(active)return;
  const top=topOf(target);
  const settle=()=>{
   jump(top);reveal();
   if(push&&location.hash!==hash)history.pushState(null,'',hash);
   if(focus){target.setAttribute('tabindex','-1');target.focus({preventScroll:true})}
  };
  if(reduced.matches||document.hidden||Math.abs(scrollY-top)<2||typeof html2canvas!=='function'){settle();return}
  const id=++serial,d=dimensions();
  active={frame:0};root.classList.add('particle-navigating');
  try{
   await new Promise(requestAnimationFrame);
   const from=await capture(d);
   if(id!==serial)return;
   const overlay=document.createElement('div');overlay.dataset.morphOverlay='';
   overlay.setAttribute('aria-hidden','true');overlay.inert=true;
   Object.assign(overlay.style,{position:'fixed',left:d.left+'px',top:'0',width:d.w+'px',height:d.h+'px',zIndex:'110',overflow:'hidden',background:'var(--bg)'});
   const still=document.createElement('canvas');still.width=from.width;still.height=from.height;
   still.getContext('2d').drawImage(from,0,0);
   Object.assign(still.style,{position:'absolute',inset:'0',width:'100%',height:'100%'});
   overlay.append(still);document.body.append(overlay);active.overlay=overlay;
   jump(top);reveal();
   const to=await capture(d);
   if(id!==serial)return;
   const canvas=document.createElement('canvas');
   Object.assign(canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%'});
   overlay.append(canvas);
   const w=from.width,h=from.height,tiles=makeTiles(from,to,w,h);
   const motion=renderer(canvas,tiles,w,h);active.renderer=motion;
   const start=performance.now(),duration=1900;
   if(push&&location.hash!==hash)history.pushState(null,'',hash);
   function frame(now){
    if(id!==serial)return;
    const t=clamp((now-start)/duration);
    if(t>.5&&still.dataset.target!=='yes'){
     still.getContext('2d').drawImage(to,0,0);still.dataset.target='yes';
    }
    still.style.opacity=String(1-smooth(t/.12)+smooth((t-.88)/.12));
    motion.draw(t);
    if(t<1){active.frame=requestAnimationFrame(frame);return}
    cleanup();
    if(focus){target.setAttribute('tabindex','-1');target.focus({preventScroll:true})}
   }
   active.frame=requestAnimationFrame(frame);
  }catch{
   if(id===serial){cleanup();settle()}
  }
 }
 document.addEventListener('click',e=>{
  const link=e.target.closest?.('a[href^="#"]');
  if(!link||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const hash=link.getAttribute('href');if(!section(hash))return;
  e.preventDefault();navigate(hash,true,e.detail===0);
 });
 history.scrollRestoration='manual';
 addEventListener('popstate',()=>{serial++;cleanup();navigate(location.hash||'#home',false,false)});
 addEventListener('resize',()=>{if(active){serial++;cleanup();const el=section(location.hash);if(el)jump(topOf(el))}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active){serial++;cleanup();const el=section(location.hash);if(el)jump(topOf(el))}});
 reduced.addEventListener('change',()=>{if(reduced.matches&&active){serial++;cleanup();const el=section(location.hash);if(el)jump(topOf(el))}});
 addEventListener('wheel',e=>{if(active)e.preventDefault()},{passive:false});
 addEventListener('touchmove',e=>{if(active)e.preventDefault()},{passive:false});
})();
