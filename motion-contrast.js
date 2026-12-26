/* Original motion for the existing portfolio. */
(()=>{
 const root=document.documentElement;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const fine=matchMedia('(hover: hover) and (pointer: fine)');
 const dot=document.querySelector('.cursor'), label=document.querySelector('.cursor-label');
 const ring=document.createElement('div');ring.className='cursor-ring';ring.setAttribute('aria-hidden','true');document.body.append(ring);
 dot.setAttribute('aria-hidden','true');label.setAttribute('aria-hidden','true');
 const hero=document.querySelector('.hero'),progress=document.querySelector('.progress i');
 let x=0,y=0,rx=0,ry=0,seen=false,frame=0,activeDemo=null,tiltX=0,tiltY=0;
 const enabled=()=>fine.matches&&!reduced.matches;
 const place=(el,a,b,offset='')=>{el.style.transform='translate3d('+a+'px,'+b+'px,0) '+offset};
 function render(){
  frame=0;
  const max=document.documentElement.scrollHeight-innerHeight;
  if(progress)progress.style.height=(max>0?Math.min(100,Math.max(0,scrollY/max*100)):0)+'%';
  if(!enabled()||!seen)return;
  rx+=(x-rx)*.17;ry+=(y-ry)*.17;
  place(dot,x,y,'translate(-50%,-50%)');place(ring,rx,ry,'translate(-50%,-50%)');
  place(label,rx+25,ry+20);
  const contrast=window.portfolioCursorContrast;contrast?.paint(dot,x,y);contrast?.paint(ring,rx,ry);contrast?.paint(label,rx,ry);
  if(hero&&scrollY<hero.offsetHeight){hero.style.setProperty('--hero-x',((x/innerWidth-.5)*10)+'px');hero.style.setProperty('--hero-y',((y/innerHeight-.5)*8)+'px')}
  if(activeDemo){activeDemo.style.setProperty('--tilt-x',tiltX+'deg');activeDemo.style.setProperty('--tilt-y',tiltY+'deg')}
  if(Math.abs(x-rx)+Math.abs(y-ry)>.15)schedule();
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(render)}
 function mode(target){
  const el=target?.closest?.('a,button,[role="button"],.demo');
  let text='';
  if(el){text=el.matches('.node,[role="button"]')?'SELECT':el.matches('.theme')?'THEME':el.matches('.demo')?'EXPLORE':el.matches('a')?'OPEN':'VIEW'}
  label.textContent=text;label.classList.toggle('show',!!text);ring.classList.toggle('is-active',!!text);
 }
 function hide(){seen=false;root.classList.remove('pointer-visible');mode(null)}
 function configure(){
  root.classList.toggle('motion-pointer',enabled());
  root.classList.toggle('motion-ready',!reduced.matches);
  hide();
  if(hero){hero.style.removeProperty('--hero-x');hero.style.removeProperty('--hero-y')}
  if(reduced.matches)document.querySelectorAll('.motion-reveal').forEach(el=>el.classList.add('is-visible'));
  schedule();
 }
 addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||!enabled())return;
  x=e.clientX;y=e.clientY;
  if(!seen){rx=x;ry=y;seen=true;root.classList.add('pointer-visible')}
  mode(e.target);
  const demo=e.target.closest?.('.demo');
  if(activeDemo&&activeDemo!==demo){activeDemo.style.removeProperty('--tilt-x');activeDemo.style.removeProperty('--tilt-y')}
  activeDemo=demo||null;
  if(activeDemo){const r=activeDemo.getBoundingClientRect();tiltX=(.5-(y-r.top)/r.height)*7;tiltY=((x-r.left)/r.width-.5)*8}
  schedule();
 },{passive:true});
 document.addEventListener('pointerleave',hide);
 addEventListener('blur',hide);
 addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',schedule,{passive:true});
 reduced.addEventListener('change',configure);fine.addEventListener('change',configure);
 if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}
  }),{threshold:.08,rootMargin:'0px 0px -4% 0px'});
  document.querySelectorAll('.project-copy,.project .demo,.details-title,.bio,.lab header,.lab-grid button,footer').forEach((el,i)=>{
   if(el.getBoundingClientRect().top<innerHeight*.95||reduced.matches)return;
   el.classList.add('motion-reveal');el.style.setProperty('--reveal-delay',((i%4)*65)+'ms');observer.observe(el);
  });
 }
 configure();
})();
