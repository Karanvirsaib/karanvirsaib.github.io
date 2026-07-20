const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
const cursor=$('.cursor'),cursorLabel=$('.cursor-label');let mx=0,my=0,cx=0,cy=0;
addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;cursor.style.left=mx+'px';cursor.style.top=my+'px'});
function cursorFrame(){cx+=(mx-cx)*.15;cy+=(my-cy)*.15;cursorLabel.style.left=cx+'px';cursorLabel.style.top=cy+'px';requestAnimationFrame(cursorFrame)}cursorFrame();
$$('a,button,.demo').forEach(el=>{el.addEventListener('mouseenter',()=>cursor.style.transform='translate(-50%,-50%) scale(2.4)');el.addEventListener('mouseleave',()=>cursor.style.transform='translate(-50%,-50%) scale(1)')});
$$('.demo').forEach(el=>{el.addEventListener('mouseenter',()=>cursorLabel.classList.add('show'));el.addEventListener('mouseleave',()=>cursorLabel.classList.remove('show'))});

addEventListener('scroll',()=>{const max=document.documentElement.scrollHeight-innerHeight,p=max?scrollY/max:0;$('.progress i').style.height=(p*100)+'%';$$('.role').forEach(r=>r.style.transform=`translateX(${scrollY*Number(r.dataset.speed)*.12}px)`)});
$('.theme').addEventListener('click',()=>document.body.classList.toggle('light'));

const jarvis=$('.jarvis-demo'),status=$('#jarvis-status');jarvis.addEventListener('mousemove',e=>{const r=jarvis.getBoundingClientRect(),x=((e.clientX-r.left)/r.width-.5)*12,y=((e.clientY-r.top)/r.height-.5)*-12;jarvis.style.transform=`perspective(1000px) rotateY(${x}deg) rotateX(${y}deg)`;jarvis.classList.add('awake');status.textContent='SYSTEM AWAKE · TRACKING INPUT'});jarvis.addEventListener('mouseleave',()=>{jarvis.style.transform='';jarvis.classList.remove('awake');status.textContent='MOVE YOUR CURSOR TO WAKE THE SYSTEM'});

$$('.node').forEach(node=>node.addEventListener('click',()=>{$$('.node').forEach(n=>n.classList.remove('active'));node.classList.add('active');$('.memory-demo>p').textContent=`RECALLED: ${node.textContent} · CONTEXT RESTORED`}));

const command='forecast next quarter demand';let typeIndex=0;function typeCommand(){const out=$('#typed-command');if(!out)return;out.textContent=command.slice(0,typeIndex);typeIndex=typeIndex>=command.length?0:typeIndex+1;setTimeout(typeCommand,typeIndex===0?1200:70)}typeCommand();

const caseData={revenue:['01 / REVENUE PULSE','What changed—and why?','A concept case study connecting commercial KPIs with product, region, and time-based drivers. Replace the sample figures with your real dataset and measurable findings in the final pass.',['SQL','POWER BI','KPI DESIGN']],churn:['02 / CUSTOMER SIGNALS','Who is at risk?','A concept retention analysis using behavioural segments and churn drivers to move from a broad problem to targeted business actions.',['PYTHON','SEGMENTATION','RETENTION']],forecast:['03 / DEMAND OUTLOOK','What comes next?','A concept forecasting workflow covering data quality, baseline comparison, error measurement, and operational recommendations.',['EXCEL','PYTHON','FORECASTING']]};
const caseModal=$('#case-modal');$$('[data-case]').forEach(b=>b.addEventListener('click',()=>{const d=caseData[b.dataset.case];$('#modal-kicker').textContent=d[0];$('#modal-title').textContent=d[1];$('#modal-body').textContent=d[2];$('#modal-tags').innerHTML=d[3].map(x=>`<span>${x}</span>`).join('');caseModal.showModal()}));

const contact=$('#contact-modal');$$('[data-contact]').forEach(b=>b.addEventListener('click',()=>contact.showModal()));$$('.modal-close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
$('.copy-email').addEventListener('click',async()=>{await navigator.clipboard?.writeText('karanvirsaib@gmail.com');const t=$('.toast');t.textContent='EMAIL COPIED TO CLIPBOARD';t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1800)});

$('#surprise').addEventListener('click',()=>{document.documentElement.style.setProperty('--accent',['#b7ff3c','#69e8ff','#ffda3d','#ff79c9'][Math.floor(Math.random()*4)]);$('#surprise i').textContent='NEW SIGNAL GENERATED'});
