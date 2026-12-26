const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
const cursor=$('.cursor'),cursorLabel=$('.cursor-label');let mx=0,my=0,cx=0,cy=0;
addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;cursor.style.left=mx+'px';cursor.style.top=my+'px'});
function cursorFrame(){cx+=(mx-cx)*.15;cy+=(my-cy)*.15;cursorLabel.style.left=cx+'px';cursorLabel.style.top=cy+'px';requestAnimationFrame(cursorFrame)}cursorFrame();
$$('a,button,.demo').forEach(el=>{el.addEventListener('mouseenter',()=>cursor.style.transform='translate(-50%,-50%) scale(2.4)');el.addEventListener('mouseleave',()=>cursor.style.transform='translate(-50%,-50%) scale(1)')});
$$('.demo').forEach(el=>{el.addEventListener('mouseenter',()=>cursorLabel.classList.add('show'));el.addEventListener('mouseleave',()=>cursorLabel.classList.remove('show'))});

addEventListener('scroll',()=>{const max=document.documentElement.scrollHeight-innerHeight,p=max?scrollY/max:0;$('.progress i').style.height=(p*100)+'%';$$('.role').forEach(r=>r.style.transform=`translateX(${scrollY*Number(r.dataset.speed)*.12}px)`)});
$('.theme').addEventListener('click',()=>document.body.classList.toggle('light'));

const jarvis=$('.jarvis-demo'),status=$('#jarvis-status');jarvis.addEventListener('mousemove',e=>{const r=jarvis.getBoundingClientRect(),x=((e.clientX-r.left)/r.width-.5)*12,y=((e.clientY-r.top)/r.height-.5)*-12;jarvis.style.transform=`perspective(1000px) rotateY(${x}deg) rotateX(${y}deg)`;jarvis.classList.add('awake');status.textContent='MODEL VIEW · SAMPLE DATA'});jarvis.addEventListener('mouseleave',()=>{jarvis.style.transform='';jarvis.classList.remove('awake');status.textContent='MOVE YOUR CURSOR TO EXPLORE THE MODEL'});

$$('.node').forEach(node=>node.addEventListener('click',()=>{$$('.node').forEach(n=>n.classList.remove('active'));node.classList.add('active');$('.memory-demo>p').textContent=`SELECTED INPUT: ${node.textContent} · FORECAST FEATURE`}));

const command='SELECT customer_id, SUM(amount) FROM sales';let typeIndex=0;function typeCommand(){const out=$('#typed-command');if(!out)return;out.textContent=command.slice(0,typeIndex);typeIndex=typeIndex>=command.length?0:typeIndex+1;setTimeout(typeCommand,typeIndex===0?1200:70)}typeCommand();

// Add new project entries here and link them from a card in index.html.
const caseData={
 warehouse:['01 / DATA WAREHOUSING','SQL Warehouse Project','A SQL Server project covering ETL, data modeling, and analytics. Review the repository for its implementation.',['SQL SERVER','ETL','DATA MODELING'],'https://github.com/Karanvirsaib/SQL_WAREHOUSE_PROJECT'],
 forecast:['02 / FORECASTING','Enterprise Revenue Forecasting','The workflow validates models on a chronological split, compares results, and produces scenario forecasts and an executive dashboard. It also includes SHAP explanations.',['PYTHON','FORECASTING','VALIDATION'],'https://github.com/Karanvirsaib/enterprise-revenue-forecasting'],
 academy:['03 / SQL LEARNING','SQL Academy','An interactive learning platform with 32 SQL lessons, practice challenges, and a data engineering roadmap. The browser SQL studio uses DuckDB.',['SQL','DUCKDB','TYPESCRIPT'],'https://github.com/Karanvirsaib/SQL-Academy'],
 ingestion:['TOOLKIT / 001','Data ingestion','Capture source records with timestamps and identifiers. Use incremental loads where appropriate and make reruns predictable.',['BATCH','INCREMENTAL LOADS','ETL']],
 modeling:['TOOLKIT / 002','Dimensional modeling','Define the grain of the fact table first. Connect facts to dimensions such as date, customer, and product to support consistent reporting.',['STAR SCHEMA','FACTS','DIMENSIONS']],
 quality:['TOOLKIT / 003','Data quality','Check required fields, uniqueness, valid types, and relationships. Record failures so teams can investigate before publishing outputs.',['VALIDATION','COMPLETENESS','CONSISTENCY']],
 bronze:['PIPELINE / BRONZE','Raw data','Keep source records and ingestion metadata so you can trace or replay inputs.',['BRONZE','INGESTION']],
 silver:['PIPELINE / SILVER','Clean data','Apply types, remove duplicates, and validate records before building analytical models.',['SILVER','TRANSFORMATION']],
 gold:['PIPELINE / GOLD','Curated models','Create business-ready facts and dimensions with documented metric definitions.',['GOLD','MODELING']]
};
const caseModal=$('#case-modal');
function showCase(key){
 const d=caseData[key];if(!d)return;
 $('#modal-kicker').textContent=d[0];$('#modal-title').textContent=d[1];$('#modal-body').textContent=d[2];
 $('#modal-tags').replaceChildren(...d[3].map(tag=>{const span=document.createElement('span');span.textContent=tag;return span}));
 const link=$('#project-link');link.replaceChildren();link.hidden=!d[4];
 if(d[4]){const a=document.createElement('a');a.href=d[4];a.target='_blank';a.rel='noreferrer';a.textContent='VIEW GITHUB REPOSITORY ↗';a.style.color='var(--accent)';link.append(a)}
 caseModal.showModal();
}
$$('[data-case]').forEach(b=>b.addEventListener('click',()=>showCase(b.dataset.case)));

const contact=$('#contact-modal');$$('[data-contact]').forEach(b=>b.addEventListener('click',()=>contact.showModal()));$$('.modal-close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
$('.copy-email').addEventListener('click',async()=>{await navigator.clipboard?.writeText('karanvirsaib@gmail.com');const t=$('.toast');t.textContent='EMAIL COPIED TO CLIPBOARD';t.classList.add('show');setTimeout(()=>t.classList.remove('show'),1800)});

let pipelineStep=0;
$('#surprise').addEventListener('click',()=>{const steps=['bronze','silver','gold'];showCase(steps[pipelineStep%steps.length]);pipelineStep++});

/* Additional project cards use the existing portfolio styles. */
const extraProjects=Array.isArray(window.portfolioProjects)?window.portfolioProjects:[];
extraProjects.forEach((project,index)=>{
 if(!project||!project.title||!project.description||!project.url)return;
 let url;try{url=new URL(project.url)}catch{return}
 if(url.protocol!=='https:'||url.hostname!=='github.com')return;
 const card=document.createElement('article');
 card.className='project p'+((index+3)%3+1);
 const number=String(index+4).padStart(2,'0');
 const tags=Array.isArray(project.tags)?project.tags.map(String):[];
 const label=document.createElement('div');label.className='project-index';
 const n=document.createElement('span');n.textContent=number;
 const category=document.createElement('small');category.textContent=project.category||'DATA ENGINEERING · PROJECT';label.append(n,category);
 const copy=document.createElement('div');copy.className='project-copy';
 const stack=document.createElement('p');stack.textContent=tags.join(' · ');
 const title=document.createElement('h2');title.textContent=project.title;
 const description=document.createElement('p');description.className='summary';description.textContent=project.description;
 const link=document.createElement('a');link.className='case-button';link.href=url.href;link.target='_blank';link.rel='noreferrer';link.textContent='View repository ↗';link.style.color='inherit';link.style.textDecoration='none';
 copy.append(stack,title,description,link);
 const demo=document.createElement('div');demo.className='action-demo demo';
 const head=document.createElement('div');head.className='action-command';head.textContent='› PROJECT TOOLKIT';
 const steps=document.createElement('div');steps.className='steps';
 tags.slice(0,4).forEach((tag,i)=>{const row=document.createElement('div');const num=document.createElement('span');num.textContent=String(i+1).padStart(2,'0');row.append(num,document.createTextNode(tag));steps.append(row)});
 demo.append(head,steps);card.append(label,copy,demo);$('.projects').append(card);
});

$$('.node').forEach(node=>node.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();node.click()}}));
