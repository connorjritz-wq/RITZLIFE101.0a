const VERSION="Ultra 10.1";
const BASE_KEY='ritzlife_u10d';
let SLOT=1;
let SLOT_NAMES={1:'Slot 1',2:'Slot 2',3:'Slot 3',4:'Slot 4',5:'Slot 5'};
function key(){ return `${BASE_KEY}_slot_${SLOT}`; }
let state=null, feedFilter='all';

const $=sel=>document.querySelector(sel);

function rnd(a,b){return Math.floor(Math.random()*(b-a+1))+a}
function clamp(v,lo,hi){return Math.min(hi,Math.max(lo,v))}
function choice(a){return a[Math.floor(Math.random()*a.length)]}
function save(){ localStorage.setItem(key(), JSON.stringify(state)); localStorage.setItem(BASE_KEY+'_slot_names', JSON.stringify(SLOT_NAMES)); }
function load(){ try{const r=localStorage.getItem(key()); return r?JSON.parse(r):null}catch(e){return null} }
function log(msg,tag='general'){ state.activity.unshift({t:Date.now(),msg,tag}); state.activity=state.activity.slice(0,300); save(); }
function moneyBadge(){ $('#money').textContent='$'+(state.money||0).toLocaleString(); }

function newGame(){
  const parents={mom:'Nova',dad:'Kai',story:'Your parents met online and you were born at dawn.'};
  return {version:VERSION,name:'Baby',age:0,money:0,debt:0,health:80,happiness:80,smarts:40,looks:50,physique:30,fame:0,gpa:0,sportSkill:0,childhood:true,parents,birthStory:parents.story,career:null,education:{level:'None',path:null,enrolled:false,yearsRemaining:0,scholarship:false,school:'None'},companies:[],activity:[],children:[],relationships:[],crimes:{inJail:false,yearsLeft:0,lawyer:false},dead:false,inventory:[],assets:{cars:[],homes:[]},achievements:[],theme:'light',lastSave:Date.now()};
}

async function init(){
  const names = localStorage.getItem(BASE_KEY+'_slot_names'); if(names) SLOT_NAMES=JSON.parse(names);
  state=load()||newGame(); applyTheme(state.theme||'light');
  spawnCashRain(); try{ $('#sfx').play(); }catch(e){}
  setTimeout(()=>{ try{ $('#splash').classList.add('hidden'); $('#app').classList.remove('hidden'); $('#app').classList.add('fade-in'); wireNav(); renderHome(); }catch(e){ console.error(e); } }, 2500);
  // fallback: tap splash to continue if needed
  document.getElementById('splash').addEventListener('click', ()=>{ $('#splash').classList.add('hidden'); $('#app').classList.remove('hidden'); $('#app').classList.add('fade-in'); wireNav(); renderHome(); });
  $('#ageFloat').onclick=ageUp;
  if('serviceWorker' in navigator){ try{ navigator.serviceWorker.register('./sw.js'); }catch(e){} }
}

function wireNav(){
  const tabs=[
    ['Home', 'renderHome()'],
    ['Jobs', 'renderCareer()'],
    ['School', 'renderEducation()'],
    ['Business', 'renderBusiness()'],
    ['Assets', 'renderAssets()'],
    ['Relationships', 'renderRelationships()'],
    ['Crimes & Court', 'renderJustice()'],
    ['Achievements', 'renderAchievements()'],
    ['Settings', 'renderSettings()']
  ];
  $('#navrail').innerHTML=tabs.map(t=>`<button class="tabBtn" onclick="${t[1]}">${t[0]}</button>`).join('');
}

function statRow(n,v){ return `<div class="statRow"><div class="statName">${n}</div><div class="statBar"><div class="statFill" style="width:${clamp(v,0,100)}%"></div></div></div>`; }

function filterFeed(items){ if(feedFilter==='all') return items; return items.filter(a=>a.tag===feedFilter || (feedFilter==='general' && (!a.tag||a.tag==='general'))); }
function setFeed(f){ feedFilter=f; renderHome(); }

function renderHome(){
  moneyBadge();
  $('#topStrip').innerHTML = `<div style="display:flex;align-items:center;gap:12px"><div style="width:48px;height:48px;border-radius:50%;background:#e6f4ea"></div><div><div style="font-weight:900">${state.name}</div><div class="muted">${state.career?state.career.title:'Unemployed'}</div></div></div>`;
  const items = filterFeed((state.activity||[]).slice(0,14));
  const recent = items.map(a=>`<li><div>${new Date(a.t).toLocaleDateString()}</div><div>${a.msg}</div></li>`).join('')||'<p class="muted">No events yet</p>';
  $('#feedAndAge').innerHTML=`<div class="card"><h2>Year ${state.age}</h2>
    <div style="display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap">
      <button class="tabBtn" onclick="setFeed('all')">All</button>
      <button class="tabBtn" onclick="setFeed('business')">Business</button>
      <button class="tabBtn" onclick="setFeed('family')">Family</button>
      <button class="tabBtn" onclick="setFeed('crime')">Crimes</button>
      <button class="tabBtn" onclick="setFeed('general')">General</button>
    </div>
    <ul class="list">${recent}</ul></div>`;
  const statsHtml = statRow('Happiness',state.happiness)+statRow('Health',state.health)+statRow('Smarts',state.smarts)+statRow('Looks',state.looks)+statRow('Fame',state.fame||0);
  $('#statsAndTabs').innerHTML=`<div class="card">${statsHtml}</div><div class="card"><div style="display:flex;flex-wrap:wrap;gap:8px">
  <button class="tabBtn" onclick="renderCareer()">Job</button>
  <button class="tabBtn" onclick="renderEducation()">School</button>
  <button class="tabBtn" onclick="renderBusiness()">Business</button>
  <button class="tabBtn" onclick="renderAssets()">Assets</button>
  <button class="tabBtn" onclick="renderRelationships()">Relationships</button>
  <button class="tabBtn" onclick="renderJustice()">Crimes & Court</button>
  <button class="tabBtn" onclick="renderAchievements()">Achievements</button>
  <button class="tabBtn" onclick="renderSettings()">Settings</button></div></div>`;
}

// Theme
function applyTheme(t){ document.body.classList.remove('light','dark'); document.body.classList.add(t); }
function toggleTheme(){ state.theme = (state.theme==='light'?'dark':'light'); applyTheme(state.theme); save(); }

// Yearly sims (lightweight)
function companyTick(){ (state.companies||[]).forEach(co=>{ co.cash=(co.cash||0)+rnd(-10000,25000) }); }
function assetsTick(){ (state.assets.cars||[]).forEach(c=> state.money-=25); }
function ageUp(){
  if(state.crimes.inJail){ state.crimes.yearsLeft--; if(state.crimes.yearsLeft<=0){ state.crimes.inJail=false; log('Released from jail','crime'); } }
  state.age++; state.lastSave=Date.now();
  if(state.career) state.money += Math.round(state.career.salary||0);
  companyTick(); assetsTick();
  save(); renderHome();
}

// School actions
function renderEducation(){
  $('#feedAndAge').innerHTML = `<div class="card"><h2>School</h2>
  <p>Study and practice to boost GPA and sports skill.</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap">
    <button class="tabBtn" onclick="study()">Study</button>
    <button class="tabBtn" onclick="practice()">Sports Practice</button>
  </div></div>`;
}
function study(){ state.smarts=clamp(state.smarts+3,0,100); state.gpa=clamp((state.gpa||0)+0.05,0,4.0); log('You studied.','general'); save(); renderEducation(); }
function practice(){ state.sportSkill=clamp((state.sportSkill||0)+3,0,100); log('You practiced your sport.','general'); save(); renderEducation(); }

// Jobs actions
function renderCareer(){
  const ladder = state.career? `<div><strong>${state.career.title}</strong> • $${state.career.salary} <span class="muted">(level ${state.career.level+1})</span> <button class="tabBtn" onclick="seekPromotion()">Seek Promotion</button> <button class="tabBtn" onclick="quitJob()">Quit</button></div>` : '<span class="muted">No job yet</span>';
  $('#feedAndAge').innerHTML = `<div class="card"><h2>Jobs</h2>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="tabBtn" onclick="getJob()">Apply for a Job</button></div>
    <div style="margin-top:10px">${ladder}</div></div>`;
}
function getJob(){
  const titles=['Cashier','Restaurant Server','Host','Line Cook','Apprentice Electrician','HVAC Tech','Carpenter','IT Support','Security Guard','Teacher Aide'];
  const t=choice(titles); const base=rnd(28000,65000);
  const ladder=[{title:t,salary:base},{title:'Senior '+t,salary:Math.round(base*1.4)},{title:'Lead '+t,salary:Math.round(base*1.8)}];
  state.career={title:t,salary:base,level:0,ladder}; log('Hired as '+t,'general'); save(); renderCareer();
}
function seekPromotion(){
  if(!state.career) return;
  if(state.career.level < state.career.ladder.length-1){ state.career.level++; const r=state.career.ladder[state.career.level]; state.career.title=r.title; state.career.salary=r.salary; log('Promoted to '+r.title,'general'); }
  else log('You are at the top of the ladder.','general');
  save(); renderCareer();
}
function quitJob(){ state.career=null; log('You quit your job.','general'); save(); renderCareer(); }

// Business actions
function renderBusiness(){
  const list = (state.companies||[]).map((c,i)=>`<li><div>${c.name}</div><div>Cash $${c.cash||0} <button class="tabBtn" onclick="manageCompany(${i})">Manage</button></div></li>`).join('') || '<p class="muted">No companies yet.</p>';
  $('#feedAndAge').innerHTML = `<div class="card"><h2>Business</h2><ul class="list">${list}</ul><div style="display:flex;gap:8px;margin-top:8px"><input id="coName" placeholder="Company name"><button class="tabBtn" onclick="createCompany()">Create</button></div></div>`;
}
function createCompany(){ const name=($('#coName').value||'Ritz Co '+rnd(100,999)).trim(); const co={name, cash:50000, products:[{name:'Basic',price:50,units:800}], budgets:{rnd:10,marketing:10}, aiPricing:false}; (state.companies=state.companies||[]).push(co); log('Created '+name,'business'); save(); renderBusiness(); }
function manageCompany(i){ const co=state.companies[i]; const prods=(co.products||[]).map((p,idx)=>`<li><div>${p.name}</div><div>$${p.price} • ${p.units}u <button class="tabBtn" onclick="tuneProd(${i},${idx})">Tune</button></div></li>`).join(''); $('#feedAndAge').innerHTML = `<div class="card"><h2>${co.name}</h2><div>Cash $${co.cash||0}</div><h3>Budgets</h3><div>R&D <input id="rnd" type="number" value="${co.budgets.rnd}" style="width:70px"> Marketing <input id="mkt" type="number" value="${co.budgets.marketing}" style="width:70px"> <button class="tabBtn" onclick="saveBud(${i})">Save</button></div><h3>Products</h3><ul class="list">${prods}</ul><button class="tabBtn" onclick="addProd(${i})">Add Product</button> <button class="tabBtn" onclick="renderBusiness()">Back</button></div>`; }
function saveBud(i){ const co=state.companies[i]; co.budgets={rnd:parseInt($('#rnd').value||'0',10), marketing:parseInt($('#mkt').value||'0',10)}; log('Updated budgets','business'); save(); manageCompany(i); }
function addProd(i){ const co=state.companies[i]; const name=prompt('Product name','New Product'); const price=parseInt(prompt('Price','50')||'50',10); const units=parseInt(prompt('Units','500')||'500',10); if(name && price>0 && units>0){ co.products.push({name,price,units}); log('Added product '+name,'business'); save(); manageCompany(i); } }
function tuneProd(i,idx){ const co=state.companies[i]; const p=co.products[idx]; const price=parseInt(prompt('New price',p.price)||p.price,10); const units=parseInt(prompt('New units',p.units)||p.units,10); p.price=price; p.units=units; log('Updated '+p.name,'business'); save(); manageCompany(i); }

// Assets actions
function renderAssets(){
  const invCars = (state.assets.cars||[]).map((c,i)=>`<li><div>${c.name} • cond ${c.cond}</div><div><button class="tabBtn" onclick="sellCar(${i})">Sell</button></div></li>`).join('') || '<p class="muted">No cars</p>';
  const invHomes = (state.assets.homes||[]).map((h,i)=>`<li><div>${h.name} • equity $${Math.max(0,h.price-(h.mortgage?h.mortgage.balance:0))}</div><div><button class="tabBtn" onclick="sellHome(${i})">Sell</button></div></li>`).join('') || '<p class="muted">No homes</p>';
  $('#feedAndAge').innerHTML = `<div class="card"><h2>Assets</h2><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="tabBtn" onclick="buyCar()">Buy Car</button><button class="tabBtn" onclick="buyHome()">Buy Home</button></div></div><div class="card"><h3>Cars</h3><ul class="list">${invCars}</ul><h3>Homes</h3><ul class="list">${invHomes}</ul></div>`;
}
function buyCar(){ const carNames=['Honda Civic','Toyota Camry','Ford F-150']; const prices=[6500,7000,8500]; const i=rnd(0,2); const price=prices[i]; if(state.money<price) return alert('Need $'+price); state.money-=price; (state.assets.cars).push({name:carNames[i],base:price,cond:rnd(70,100)}); log('Bought car','general'); save(); renderAssets(); moneyBadge(); }
function sellCar(i){ const c=state.assets.cars[i]; const val=Math.round(c.base*(0.6+c.cond/200)); state.money+=val; state.assets.cars.splice(i,1); log('Sold car for $'+val,'general'); save(); renderAssets(); moneyBadge(); }
function buyHome(){ const price=160000; const down=Math.round(price*0.2); if(state.money<down) return alert('Need $'+down+' down'); state.money-=down; const balance=price-down; const monthly=Math.round(balance*0.006); (state.assets.homes).push({name:'Starter House',price, mortgage:{balance,monthly}}); log('Bought home with mortgage','general'); save(); renderAssets(); moneyBadge(); }
function sellHome(i){ const h=state.assets.homes[i]; const equity=Math.max(0, Math.round(h.price - (h.mortgage?h.mortgage.balance:0))); state.money+=equity; state.assets.homes.splice(i,1); log('Sold home; equity $'+equity,'general'); save(); renderAssets(); moneyBadge(); }

// Relationships actions
function renderRelationships(){
  const rels = (state.relationships||[]).map((r,i)=>`<li><div>${r.name} • ${r.status} • ❤️${r.chemistry||50}</div><div><button class="tabBtn" onclick="dateAction(${i})">Date</button> ${r.status==='Dating'?'<button class="tabBtn" onclick="propose('+i+')">Propose</button>':''} ${r.status==='Married'?'<button class="tabBtn" onclick="divorce('+i+')">Divorce</button>':''} <button class="tabBtn" onclick="gift(${i})">Gift</button> <button class="tabBtn" onclick="breakup(${i})">End</button></div></li>`).join('') || '<p class="muted">No relationships yet.</p>';
  const kids = (state.children||[]).map(k=>`<li><div>${k.name} • age ${k.age||0} • GPA ${(k.gpa||0).toFixed(2)}</div><div><button class="tabBtn" onclick="tutorKid('${k.name}')">Tutor</button></div></li>`).join('')||'<p class="muted">No kids yet.</p>';
  $('#feedAndAge').innerHTML = `<div class="card"><h2>Relationships</h2><ul class="list">${rels}</ul><div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="tabBtn" onclick="meetSomeone()">Meet someone</button> <button class="tabBtn" onclick="haveChild()">Have a child</button></div></div><div class="card"><h3>Kids</h3><ul class="list">${kids}</ul></div>`;
}
function meetSomeone(){ const name=choice(['Alex','Riley','Jordan','Taylor','Casey','Harper','Rowan','Avery','Peyton','Quinn'])+' '+rnd(100,999); (state.relationships=state.relationships||[]).push({name,status:'Dating',chemistry:rnd(40,80),loyalty:rnd(40,80),conflict:rnd(10,40)}); log('You started dating '+name,'family'); save(); renderRelationships(); }
function dateAction(i){ const r=state.relationships[i]; r.chemistry=clamp((r.chemistry||0)+rnd(1,5),0,100); log('Nice date with '+r.name,'family'); save(); renderRelationships(); }
function gift(i){ const r=state.relationships[i]; const cost=rnd(50,500); if(state.money<cost) return alert('Need $'+cost); state.money-=cost; r.chemistry=clamp((r.chemistry||0)+5,0,100); log('Gift for '+r.name+' ($'+cost+')','family'); save(); renderRelationships(); moneyBadge(); }
function propose(i){ const r=state.relationships[i]; const ring=rnd(500,5000); if(state.money<ring) return alert('Need $'+ring); state.money-=ring; const accept = (r.chemistry + (r.loyalty||50) - (r.conflict||0)) > rnd(60,120); if(accept){ r.status='Married'; log('Married '+r.name,'family'); } else { log(r.name+' said no.','family'); } save(); renderRelationships(); moneyBadge(); }
function breakup(i){ const r=state.relationships.splice(i,1)[0]; if(r) log('Ended relationship with '+r.name,'family'); save(); renderRelationships(); }
function divorce(i){ const r=state.relationships[i]; if(!r || r.status!=='Married') return; const cost=rnd(3000,20000); state.money=Math.max(0,state.money-cost); r.status='Divorced'; log('Divorced '+r.name+' (cost $'+cost+')','family'); save(); renderRelationships(); moneyBadge(); }
function haveChild(){ const name='Child '+rnd(100,999); (state.children=state.children||[]).push({name,age:0,gpa:0}); log('You had a child: '+name,'family'); save(); renderRelationships(); }
function tutorKid(name){ const k=(state.children||[]).find(x=>x.name===name); k.gpa=clamp((k.gpa||0)+0.05,0,4.0); log('Tutored '+name,'family'); save(); renderRelationships(); }

// Crimes & Court actions
const crimeTypes=[
  {id:'shoplift', name:'Shoplifting', risk:15, loot:[50,200], evidence:[20,40]},
  {id:'burglary', name:'Burglary', risk:45, loot:[500,5000], evidence:[30,70]},
  {id:'fraud', name:'Credit Card Fraud', risk:35, loot:[300,3000], evidence:[25,60]},
  {id:'grand', name:'Grand Theft Auto', risk:60, loot:[2000,15000], evidence:[40,85]}
];
function renderJustice(){
  $('#feedAndAge').innerHTML = `<div class="card"><h2>Crimes & Court</h2>
  <div style="display:flex;gap:8px;flex-wrap:wrap">${crimeTypes.map(c=>`<button class="tabBtn" onclick="attemptCrime('${c.id}')">${c.name}</button>`).join('')}</div>
  <div style="margin-top:8px"><button class="tabBtn" onclick="prisonMenu()">Prison (if jailed)</button></div></div>`;
}
function attemptCrime(id){
  const c=crimeTypes.find(x=>x.id===id)||crimeTypes[0];
  const roll = rnd(1,100) + Math.floor((state.smarts-50)/10);
  if(roll > c.risk + 40){ const loot=rnd(c.loot[0],c.loot[1]); state.money += loot; log(c.name+' succeeded +$'+loot,'crime'); save(); renderJustice(); moneyBadge(); }
  else { const evStrength=rnd(c.evidence[0],c.evidence[1]); court(c, evStrength); }
}
function court(c, evidence){
  const mask=document.createElement('div'); mask.className='modalMask';
  mask.innerHTML=`<div class="modal"><h3>Court: ${c.name}</h3>
  <p>Evidence strength: <strong>${evidence}/100</strong></p>
  <p>Choose your strategy:</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap">
    <button class="tabBtn" onclick="lawyer('${c.id}',${evidence},'public')">Public Defender ($0)</button>
    <button class="tabBtn" onclick="lawyer('${c.id}',${evidence},'regular')">Regular Lawyer ($2000)</button>
    <button class="tabBtn" onclick="lawyer('${c.id}',${evidence},'elite')">Elite Lawyer ($8000)</button>
    <button class="tabBtn" onclick="pleaDeal('${c.id}',${evidence})">Accept Plea</button>
  </div></div>`;
  document.body.appendChild(mask);
}
function lawyer(id,evidence,tier){
  const bonus = tier==='public'?5 : tier==='regular'?15 : 28;
  const cost = tier==='public'?0 : tier==='regular'?2000 : 8000;
  if(state.money<cost){ alert('Need $'+cost); return; }
  state.money-=cost; moneyBadge();
  const acquit = juryVote(evidence, bonus);
  document.querySelector('.modalMask')?.remove();
  if(acquit){ log('Trial: acquitted','crime'); save(); renderJustice(); }
  else { const fine=rnd(500,7000); const jail=rnd(1,5); state.money=Math.max(0,state.money-fine); state.crimes.inJail=true; state.crimes.yearsLeft=jail; log('Trial: convicted. Jail '+jail+' years, fine $'+fine,'crime'); save(); renderJustice(); moneyBadge(); }
}
function juryVote(evidence, bonus){ let votes=0; for(let i=0;i<12;i++){ const bias = rnd(-10,10); const th=55+evidence/3 - bonus; if(rnd(1,100)+bias > th) votes++; } return votes>=7; }
function pleaDeal(id,evidence){ const fine = rnd(300,3000); const jail = evidence>60? rnd(1,3): rnd(0,2); state.money=Math.max(0,state.money-fine); if(jail>0){ state.crimes.inJail=true; state.crimes.yearsLeft=jail; log('Accepted plea: jail '+jail+' years, fine $'+fine,'crime'); } else { log('Accepted plea: fine $'+fine,'crime'); } save(); document.querySelector('.modalMask')?.remove(); renderJustice(); moneyBadge(); }
function prisonMenu(){ if(!state.crimes.inJail) return alert('You are not in jail.'); const m=document.createElement('div'); m.className='modalMask'; m.innerHTML=`<div class="modal"><h3>Prison</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="tabBtn" onclick="prisonJob()">Prison Job</button><button class="tabBtn" onclick="goodBehavior()">Good Behavior</button><button class="tabBtn" onclick="paroleHearing()">Parole Hearing</button></div><div style="text-align:right;margin-top:8px"><button onclick="this.closest('.modalMask').remove()">Close</button></div></div>`; document.body.appendChild(m); }
function prisonJob(){ const pay=rnd(5,20); state.money+=pay; log('You worked a prison job and earned $'+pay,'crime'); save(); moneyBadge(); }
function goodBehavior(){ if(state.crimes.inJail && Math.random()<0.5){ state.crimes.yearsLeft=Math.max(0,state.crimes.yearsLeft-1); log('Good behavior reduced your sentence.','crime'); } else log('No sentence reduction this time.','crime'); save(); }
function paroleHearing(){ if(!state.crimes.inJail) return; const chance = 40 + Math.floor((state.smarts-50)/5); if(rnd(1,100)<chance){ state.crimes.inJail=false; state.crimes.yearsLeft=0; log('Parole granted!','crime'); } else { log('Parole denied.','crime'); } save(); document.querySelector('.modalMask')?.remove(); renderJustice(); }

// Achievements
function renderAchievements(){ const list=(state.achievements||[]).map(a=>`<li><div>${a}</div><div>✓</div></li>`).join('')||'<p class="muted">No achievements yet.</p>'; $('#feedAndAge').innerHTML = `<div class="card"><h2>Achievements</h2><ul class="list">${list}</ul></div>`; }

// Settings
function renderSettings(){
  const slotOpts=[1,2,3,4,5].map(s=>`<option value="${s}">${SLOT_NAMES[s]||('Slot '+s)}</option>`).join('');
  const verInfo=`Version: ${VERSION} • Last Save: ${new Date(state.lastSave||Date.now()).toLocaleString()}`;
  $('#feedAndAge').innerHTML = `<div class="card"><h2>Settings</h2>
    <div style="margin-bottom:8px">${verInfo}</div>
    <div style="display:flex;gap:8px;align-items:center">
      <div>Theme:</div> <button class="tabBtn" onclick="toggleTheme()">Toggle Light/Dark</button>
    </div>
    <h3 style="margin-top:10px">Save Slots</h3>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <select id="slotSel">${slotOpts}</select>
      <input id="slotName" placeholder="Rename slot" value="${SLOT_NAMES[SLOT]||('Slot '+SLOT)}">
      <button class="tabBtn" onclick="switchSlot()">Switch</button>
      <button class="tabBtn" onclick="renameSlot()">Rename</button>
      <button class="tabBtn" onclick="newGameHere()">New Game</button>
    </div>
    <h3 style="margin-top:10px">Backup</h3>
    <div><button class="tabBtn" onclick="exportSave()">Export</button> <button class="tabBtn" onclick="importSave()">Import</button></div>
    <textarea id="backupBox" class="export" placeholder="Backup JSON appears here or paste to import." style="width:100%;height:140px"></textarea>
  </div>`;
  $('#slotSel').value=String(SLOT);
}
function switchSlot(){ const s=parseInt($('#slotSel').value,10); SLOT=s; state=load()||newGame(); applyTheme(state.theme||'light'); save(); renderSettings(); renderHome(); }
function renameSlot(){ const name=$('#slotName').value.trim(); if(name){ SLOT_NAMES[SLOT]=name; save(); renderSettings(); } }
function newGameHere(){ if(confirm('Start a new game in this slot?')){ state=newGame(); save(); renderSettings(); renderHome(); } }
function exportSave(){ const obj={slot:SLOT,name:SLOT_NAMES[SLOT],state}; $('#backupBox').value=JSON.stringify(obj,null,2); }
function importSave(){ try{ const txt=$('#backupBox').value.trim(); const obj=JSON.parse(txt); if(obj && obj.state){ state=obj.state; save(); alert('Imported!'); renderSettings(); renderHome(); } else alert('Invalid JSON'); }catch(e){ alert('Invalid JSON'); } }

// Splash
function spawnCashRain(){ const sky=document.querySelector('.cash-sky'); if(!sky) return;
  for(let i=0;i<24;i++){ const s=document.createElement('div'); s.className='cash'; s.textContent='$'; s.style.left=(Math.random()*100)+'vw'; s.style.top=(-(Math.random()*100))+'vh'; s.style.fontSize=(18+Math.random()*18)+'px'; s.style.animationDelay=(i*0.1)+'s'; sky.appendChild(s); } }

window.addEventListener('load', init);
