/* Perspective particle tunnel for section navigation. */
(()=>{
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const rgb=s=>(s.match(/[\d.]+/g)||[220,184,112]).slice(0,3).map(n=>Number(n)/255);
 const vertex=`
 precision highp float;
 attribute vec2 aSource;
 attribute vec2 aTarget;
 attribute vec4 aSeed;
 attribute vec3 aSourceColor;
 attribute vec3 aTargetColor;
 uniform vec2 uViewport;
 uniform float uTime;
 uniform float uRatio;
 varying vec3 vColor;
 varying float vAlpha;
 float ease(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
 void main(){
  float t=uTime;
  float delay=aSeed.w*.075;
  float enter=ease((t-delay)/.37);
  float leave=ease((t-.59-delay)/.335);
  float z=.24+fract(aSeed.y+t*1.35)*2.55;
  float angle=aSeed.x*6.2831853+z*2.8+t*.85;
  float radius=.62+aSeed.z*.48;
  float scale=min(uViewport.x,uViewport.y)*.52;
  vec2 tunnel=uViewport*.5+vec2(cos(angle),sin(angle))*radius*scale/z;
  vec2 p=mix(mix(aSource,tunnel,enter),aTarget,leave);
  vec3 gold=vec3(.92,.70,.36);
  vec3 teal=vec3(.22,.77,.68);
  vec3 tunnelColor=mix(teal,gold,clamp(aSeed.z*.75+sin(angle)*.2+.15,0.,1.));
  vColor=mix(mix(aSourceColor,tunnelColor,enter),aTargetColor,leave);
  vAlpha=mix(.85,clamp(1.25-z*.22,.35,1.),enter*(1.-leave));
  float size=mix(1.15+aSeed.z*1.05,clamp(2.5/z,.85,5.),enter*(1.-leave));
  gl_PointSize=size*uRatio;
  gl_Position=vec4(p.x/uViewport.x*2.-1.,1.-p.y/uViewport.y*2.,0.,1.);
 }`;
 const fragment=`
 precision mediump float;
 varying vec3 vColor;
 varying float vAlpha;
 void main(){
  float d=length(gl_PointCoord-.5)*2.;
  float alpha=1.-smoothstep(.55,1.,d);
  gl_FragColor=vec4(vColor,alpha*vAlpha);
 }`;
 function create(canvas,source,target){
  const w=innerWidth,h=innerHeight,ratio=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  const count=innerWidth<700?16000:42000;
  const data=[];
  for(let i=0;i<count;i++){
   const a=source[Math.floor(i*source.length/count)],b=target[Math.floor(i*target.length/count)];
   const jitter=()=> (Math.random()-.5)*3;
   data.push(a.x+jitter(),a.y+jitter(),b.x+jitter(),b.y+jitter(),
    Math.random(),Math.random(),Math.random(),Math.random(),...rgb(a.ink),...rgb(b.ink));
  }
  const values=new Float32Array(data);
  let gl;
  try{gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false})}catch{}
  if(gl){
   try{
    function shader(type,src){
     const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
     if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
     return s;
    }
    const program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,values,gl.STATIC_DRAW);
    for(const [name,size,offset] of [['aSource',2,0],['aTarget',2,2],['aSeed',4,4],['aSourceColor',3,8],['aTargetColor',3,11]]){
     const loc=gl.getAttribLocation(program,name);
     gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,14*4,offset*4);
    }
    const time=gl.getUniformLocation(program,'uTime');
    gl.uniform2f(gl.getUniformLocation(program,'uViewport'),w,h);
    gl.uniform1f(gl.getUniformLocation(program,'uRatio'),ratio);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    return {
     draw(t){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(time,t);gl.drawArrays(gl.POINTS,0,count)},
     dispose(){gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext()}
    };
   }catch{
    // A canvas with a WebGL context cannot also provide a 2D context.
    const replacement=document.createElement('canvas');canvas.replaceWith(replacement);canvas=replacement;
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
   }
  }
  const ctx=canvas.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);
  return {
   draw(t){
    ctx.clearRect(0,0,w,h);
    for(let i=0;i<count;i++){
     const j=i*14,enter=smooth((t-values[j+7]*.075)/.37),leave=smooth((t-.59-values[j+7]*.075)/.335);
     const z=.24+((values[j+5]+t*1.35)%1)*2.55;
     const angle=values[j+4]*Math.PI*2+z*2.8+t*.85;
     const radius=.62+values[j+6]*.48,scale=Math.min(w,h)*.52;
     const tx=w/2+Math.cos(angle)*radius*scale/z,ty=h/2+Math.sin(angle)*radius*scale/z;
     const x=(values[j]*(1-enter)+tx*enter)*(1-leave)+values[j+2]*leave;
     const y=(values[j+1]*(1-enter)+ty*enter)*(1-leave)+values[j+3]*leave;
     const col=leave>.5?11:enter>.5?null:8;
     ctx.fillStyle=col===null?(values[j+6]>.45?'#e9b964':'#42bda9'):
      'rgb('+[0,1,2].map(k=>Math.round(values[j+col+k]*255)).join(',')+')';
     const size=Math.min(4,Math.max(1,2.2/z))*enter*(1-leave)+1.3*(1-enter*(1-leave));
     ctx.fillRect(x,y,size,size);
    }
   },
   dispose(){ctx.clearRect(0,0,w,h)}
  };
 }
 window.portfolioParticleTunnel={create};
})();
