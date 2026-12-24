// ==== DIARY 2.0 (alpha.2): START ====
// «Щоденник» of PROTOCOL 2.0: one screen instead of «Головна» and «Харчування», the add-food sheet, the bottom bar
// and the menu. Display and navigation only: every number comes from the existing functions
// (totals, goalsOn1615, balance1617, sum16 → Calc1614), every action calls the existing handler.
const I20={
  menu:'<path d="M4 7h16M4 12h16M4 17h10"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>',
  cal:'<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  chev:'<path d="M6 9l6 6 6-6"/>',
  back:'<path d="M15 6l-6 6 6 6"/>',
  camera:'<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.4-2h4.8l1.4 2h1.7A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.5"/>',
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  barcode:'<path d="M4 5v14M7 5v14M10.5 5v14M13 5v14M16.5 5v14M20 5v14"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/>',
  star:'<path d="M12 3.8l2.5 5.1 5.6.8-4 3.9 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4-3.9 5.6-.8z"/>',
  tag:'<path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3-8.7 8.7z"/><circle cx="8" cy="8" r="1.4"/>',
  pen:'<path d="M14.5 5.5l4 4M4 20l1-4.5L15.8 4.7a1.8 1.8 0 0 1 2.5 0l1 1a1.8 1.8 0 0 1 0 2.5L8.5 19z"/>',
  cloche:'<path d="M3 18h18M4.5 18a7.5 7.5 0 0 1 15 0M12 7.5V5.5M10 5.5h4"/>',
  book:'<path d="M5 4.5h11a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3z"/><path d="M5 16.5a3 3 0 0 1 3-3h11M9 8h6"/>',
  text:'<path d="M5 6h14M5 10h14M5 14h9M5 18h6"/>',
  clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  trash:'<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>',
  sunrise:'<path d="M3 17h18M6.5 20.5h11M7 17a5 5 0 0 1 10 0M12 4v3M4.6 9.6l1.8 1.3M19.4 9.6l-1.8 1.3"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
  moon:'<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
  cup:'<path d="M5 10h11v4.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 11.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5v3M12 3.5v3"/>',
  bowl:'<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0zM8 20h8"/>',
  diary:'<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 3.5v17M12 8h4M12 12h4"/>',
  chart:'<path d="M4 4v16h16"/><path d="M7.5 15l3.5-4 3 2.5 5-6.5"/>',
  calc:'<rect x="5" y="3.5" width="14" height="17" rx="3"/><path d="M8.5 7.5h7M8.5 12h1M11.5 12h1M14.5 12h1M8.5 16h1M11.5 16h1M14.5 16h1"/>',
  box:'<path d="M3.5 8L12 3.5 20.5 8v8L12 20.5 3.5 16z"/><path d="M3.5 8L12 12.5 20.5 8M12 12.5v8"/>',
  pill:'<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M9.5 9.5l5 5"/>',
  user:'<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.5-2-3.5-2.3 1a7.6 7.6 0 0 0-2.6-1.5L14 2.5h-4l-.5 2.5a7.6 7.6 0 0 0-2.6 1.5l-2.3-1-2 3.5 2 1.5a7.6 7.6 0 0 0 0 3l-2 1.5 2 3.5 2.3-1a7.6 7.6 0 0 0 2.6 1.5l.5 2.5h4l.5-2.5a7.6 7.6 0 0 0 2.6-1.5l2.3 1 2-3.5z"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  drop:'<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5z"/>',
  repeat:'<path d="M4.5 10a7.5 7.5 0 0 1 13-3.6L20 9M20 4.5V9h-4.5M19.5 14a7.5 7.5 0 0 1-13 3.6L4 15M4 19.5V15h4.5"/>',
  sum:'<path d="M17.5 5H6.5l6 7-6 7h11"/>',
  check:'<path d="M5.5 12.5l4 4 9-9"/>',
  go:'<path d="M9.5 6l6 6-6 6"/>',
  info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.2"/>',
  flask:'<path d="M9.5 3.5h5M10.5 3.5v5.2L5 18.2a1.6 1.6 0 0 0 1.4 2.3h11.2a1.6 1.6 0 0 0 1.4-2.3l-5.5-9.5V3.5M7.6 14h8.8"/>'
};
const MIC20='<svg class="svg20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg>',STOP20='<svg class="svg20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/></svg>';
const ic20=(name,cls='')=>'<svg class="svg20'+(cls?' '+cls:'')+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+I20[name]+'</svg>';
const LOGO20='<svg class="logo20" viewBox="0 0 120 104" aria-hidden="true" focusable="false"><path d="M22 96L42 8h56l-8 36H54" fill="none" stroke="var(--lime20)" stroke-width="15" stroke-linejoin="round" stroke-linecap="round" transform="skewX(-6)"/></svg>';
const DAYS20=['Неділя','Понеділок','Вівторок','Середа','Четвер','П’ятниця','Субота'],SHORT20=['Нд','Пн','Вт','Ср','Чт','Пт','Сб'];
const MONTHS20=['січня','лютого','березня','квітня','травня','червня','липня','серпня','вересня','жовтня','листопада','грудня'];
const MEALICON20={'Сніданок':'sunrise','Обід':'sun','Вечеря':'moon','Перекус':'cup'},MEALNAME20={'Перекус':'Перекуси'};
const mealName20=m=>MEALNAME20[m]||m;
const reduce20=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const dt20=s=>new Date(s+'T12:00:00');
function longDate20(s){const d=dt20(s);return DAYS20[d.getDay()]+', '+d.getDate()+' '+MONTHS20[d.getMonth()]+' '+d.getFullYear()}
// Display only: the number is rounded by fmt (Calc1614.round1); thousands are separated by a narrow space.
function big20(v){const [a,b]=String(fmt(v)).split('.');return a.replace(/\B(?=(\d{3})+(?!\d))/g,'\u202F')+(b?'.'+b:'')}
let week20=null,lastDate20=null,open20={date:null,meals:new Set()},last20={},pendingMeal20=null,sheet20=false,sheetMeal20='Сніданок',sheetTimer20=0,kb20=false;

// ---- 7-day strip
function weekStart20(s){const d=dt20(s);d.setDate(d.getDate()-((d.getDay()+6)%7));return localDate(d)}
function week20View(){
  const start=weekStart20(date),t=today(),anim=week20&&week20!==start?(start>week20?' wkNext20':' wkPrev20'):'',pop=lastDate20!==null&&lastDate20!==date;
  week20=start;
  let h='';
  for(let i=0;i<7;i++){
    const d=dt20(start);d.setDate(d.getDate()+i);
    const s=localDate(d),on=s===date,has=!!state.days[s]?.food?.length;
    h+='<button type="button" class="d20'+(s===t?' today-20':'')+(on&&pop?' pop20':'')+'" data-date="'+s+'" aria-pressed="'+on+'"'+(s===t?' aria-current="date"':'')+
      ' aria-label="'+longDate20(s)+(s===t?', сьогодні':'')+(has?', є записи':'')+'" onclick="changeDate(\''+s+'\')"><span>'+SHORT20[d.getDay()]+'</span><b>'+d.getDate()+'</b><i'+(has?' class="on20"':'')+'></i></button>';
  }
  return '<div class="week20'+anim+'" id="week20" role="group" aria-label="Тиждень. Гортай уліво або вправо, щоб змінити тиждень">'+h+'</div>';
}
function bindWeek20(){
  const w=$('week20');if(!w)return;let x0=null,y0=0;
  w.addEventListener('touchstart',e=>{const t=e.touches[0];x0=t.clientX;y0=t.clientY},{passive:true});
  w.addEventListener('touchend',e=>{if(x0===null)return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=t.clientY-y0;x0=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.3)shift(dx<0?7:-7)},{passive:true});
  w.addEventListener('keydown',e=>{if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;e.preventDefault();shift(e.key==='ArrowRight'?1:-1);document.querySelector('.d20[aria-pressed=true]')?.focus()});
}

// ---- «ДЕННА ЕНЕРГІЯ»: ring, status and macros. Values: totals() and goalsOn1615(date); status: balance1617(date).
const R20=100,C20=2*Math.PI*R20;
const TICKS20=(()=>{let h='';for(let i=0;i<72;i++){const a=i/72*2*Math.PI,long=i%6===0,r1=long?116:120,r2=127;h+='<line class="tick20'+(long?' long20':'')+'" x1="'+(130+r1*Math.sin(a)).toFixed(1)+'" y1="'+(130-r1*Math.cos(a)).toFixed(1)+'" x2="'+(130+r2*Math.sin(a)).toFixed(1)+'" y2="'+(130-r2*Math.cos(a)).toFixed(1)+'"/>'}return h})();
const from20=(k,v)=>k in last20?last20[k]:v;
function energy20(t,g,b){
  const goal=n(g.k),st=b.state==='empty'?(goal>0?'empty':'noGoal'):b.k.state,frac=goal>0?Math.min(1,Math.max(0,t.k/goal)):0,over=st==='over';
  const off=C20*(1-frac),pct=goal>0?Math.round(t.k/goal*100):0;
  const pill=goal>0?'<span class="pct20 s1617-'+(st==='empty'?'left':st)+'"><i></i><span><span data-n20="pct" data-v="'+pct+'" data-int>'+from20('pct',0)+'</span>% норми</span></span>':'<span class="pct20 s1617-under"><i></i>'+TXT1617.noGoal+'</span>';
  const line=st==='left'?'<p class="state1617 s1617-left">'+TXT1617.left+' <b>'+big20(Math.abs(b.k.rest))+' ккал</b></p>':
    over?'<p class="state1617 s1617-over">'+sign1617('over')+TXT1617.over+' · <b>+'+big20(Math.abs(b.k.rest))+' ккал</b></p>':stateLine1617(b);
  const mac=(cls,label,key,v,gv)=>{
    const w=gv>0?Math.min(100,Math.max(0,v/gv*100)):0;
    return '<div class="m20 '+cls+'"><span class="lbl20"><i></i>'+label+'</span><div class="val20"><b data-n20="'+key+'" data-v="'+v+'">'+big20(from20(key,0))+'</b><small>/ '+big20(gv)+' г</small></div>'+
      '<div class="bar20" role="progressbar" aria-label="'+label+'" aria-valuemin="0" aria-valuemax="'+fmt(gv)+'" aria-valuenow="'+fmt(v)+'"><i data-w20="'+key+'" data-to="'+w.toFixed(2)+'" style="width:'+from20('w'+key,0)+'%"></i></div>'+
      (b.state==='empty'?'':smallCap1617(b[key],'г').replace(/ г</,'\u00a0г<'))+'</div>';
  };
  return '<section class="energy20'+(over?' over20':'')+'" aria-labelledby="eTitle20"><div class="eTop20"><span class="eyebrow20" id="eTitle20">Денна енергія</span>'+pill+hint1617().replace('<summary>Що це?</summary>','<summary title="Що це?">'+ic20('info')+'<span class="sr20">Що це?</span></summary>')+'</div>'+
    '<div class="ring20"><svg viewBox="0 0 260 260" aria-hidden="true" focusable="false"><defs>'+
      '<linearGradient id="g20" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="'+(over?'#FFD99A':'#DEFF7A')+'"/><stop offset="1" stop-color="'+(over?'#E39A3B':'#86B82B')+'"/></linearGradient>'+
      '<filter id="bl20" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter></defs>'+TICKS20+
      '<circle class="track20" cx="130" cy="130" r="'+R20+'" fill="none" stroke-width="14"/>'+
      '<circle cx="130" cy="130" r="86" fill="none" stroke="var(--line20)" stroke-width="1"/>'+
      '<g transform="rotate(-90 130 130)"'+(frac>0||from20('ring',C20)<C20?'':' opacity="0"')+'><circle class="glow20" cx="130" cy="130" r="'+R20+'" fill="none" stroke="url(#g20)" stroke-width="12" stroke-linecap="round" filter="url(#bl20)" stroke-dasharray="'+C20.toFixed(2)+'" style="stroke-dashoffset:'+from20('ring',C20)+'" data-ring20="'+off.toFixed(2)+'"/>'+
      '<circle class="arc20" cx="130" cy="130" r="'+R20+'" fill="none" stroke="url(#g20)" stroke-width="14" stroke-linecap="round" stroke-dasharray="'+C20.toFixed(2)+'" style="stroke-dashoffset:'+from20('ring',C20)+'" data-ring20="'+off.toFixed(2)+'"/></g></svg>'+
      '<div class="ringIn20"><small>Спожито</small><b class="kcal20" data-n20="k" data-v="'+t.k+'" aria-hidden="true">'+big20(from20('k',0))+'</b><span>'+(goal>0?'із <b>'+big20(goal)+'</b> ккал':'ккал')+'</span>'+
      '<span class="sr20">Спожито '+fmt(t.k)+' ккал'+(goal>0?' із '+fmt(goal)+', '+pct+'% норми':'')+'</span></div></div>'+line+
    '<div class="macros20">'+mac('mP20','Білки','p',t.p,n(g.p))+mac('mF20','Жири','f',t.f,n(g.f))+mac('mC20','Вуглеводи','c',t.c,n(g.c))+'</div>'+maintLine1617(b)+'</section>';
}
// Runs after each render: moves the ring, bars and numbers from the values shown before to the new ones.
// Nothing moves when the values did not change; with reduced motion the new values are set at once.
function animate20(){
  const rm=reduce20();
  const ring=[...document.querySelectorAll('[data-ring20]')],bars=[...document.querySelectorAll('[data-w20]')],nums=[...document.querySelectorAll('[data-n20]')];
  if(!ring.length&&!bars.length&&!nums.length)return;
  void document.body.offsetHeight;
  for(const el of ring){el.style.strokeDashoffset=el.dataset.ring20;el.parentNode.removeAttribute('opacity');last20.ring=Number(el.dataset.ring20)}
  for(const el of bars){el.style.width=el.dataset.to+'%';last20['w'+el.dataset.w20]=Number(el.dataset.to)}
  for(const el of nums){
    const key=el.dataset.n20,to=Number(el.dataset.v),from=key in last20?last20[key]:0,int='int' in el.dataset,show=v=>int?String(Math.round(v)):big20(v);
    last20[key]=to;
    if(rm||from===to){el.textContent=show(to);continue}
    const t0=performance.now(),ms=580;
    const step=now=>{if(!el.isConnected)return;const p=Math.min(1,(now-t0)/ms),e=1-Math.pow(1-p,3);el.textContent=p<1?(int?String(Math.round(from+(to-from)*e)):big20(Math.round(from+(to-from)*e))):show(to);if(p<1)requestAnimationFrame(step)};
    requestAnimationFrame(step);
  }
}

// ---- Meals: four cards (and «Інше» for entries with another meal). Entries keep all actions of 1.16.18.
function entry20(x,i){
  return '<div class="entry167 e20"><b>'+esc(x.name)+'</b><span class="eK20">'+big20(x.k)+' ккал</span><small>'+qty(x)+'Б '+fmt(x.p)+' · Ж '+fmt(x.f)+' · В '+fmt(x.c)+'</small>'+
    '<div class="tools167"><button type="button" onclick="loadDiary13('+i+',true)" aria-label="Редагувати: '+esc(x.name)+'">'+ic20('pen')+'</button>'+
    '<button type="button" onclick="favorite16('+i+')" aria-label="До обраного: '+esc(x.name)+'">'+ic20('star')+'</button>'+
    '<button type="button" class="danger" onclick="del20(this,'+i+')" aria-label="Видалити: '+esc(x.name)+'">'+ic20('trash')+'</button></div></div>';
}
function group20(x,i){
  const parts=parts168(x),t=sum16([x]);
  return '<div class="entry167 e20 group20"><b>'+esc(x.name)+'</b><span class="eK20">'+big20(t.k)+' ккал</span><small>'+qty(x)+'Б '+fmt(t.p)+' · Ж '+fmt(t.f)+' · В '+fmt(t.c)+'</small>'+
    '<div class="tools167"><button type="button" onclick="rename168('+i+')" aria-label="Перейменувати: '+esc(x.name)+'">'+ic20('pen')+'</button>'+
    '<button type="button" onclick="favorite16('+i+')" aria-label="До обраного: '+esc(x.name)+'">'+ic20('star')+'</button>'+
    '<button type="button" class="danger" onclick="del20(this,'+i+',true)" aria-label="Видалити страву: '+esc(x.name)+'">'+ic20('trash')+'</button></div>'+
    '<details class="parts168"><summary>Склад страви · '+parts.length+'</summary>'+
    parts.map(p=>'<div>'+esc(p.name)+'<small>'+qty(p)+macros16(p)+'</small></div>').join('')+
    '<p class="muted source1618">Джерело: '+esc(Source1618.text(Source1618.of(x)))+'</p>'+
    '<button type="button" onclick="split168('+i+')">Роз’єднати на продукти</button></details></div>';
}
function meals20(food){
  if(open20.date!==date)open20={date,meals:new Set()};
  if(openedMeal167?.date===date&&openedMeal167.meal){open20.meals.add(openedMeal167.meal);openedMeal167=null}
  const groups=mealGroups167(food),all=groups.every(([m])=>open20.meals.has(m));
  const cards=groups.map(([meal,entries],idx)=>{
    const t=sum16(entries.map(e=>e.x)),open=open20.meals.has(meal);
    const items=entries.map(({x,i})=>parts168(x)?group20(x,i):entry20(x,i)).join('');
    return '<section class="meal167 meal20'+(open?' open20':'')+'" data-meal="'+esc(meal)+'"><div class="mealTop20">'+
      '<button type="button" class="mealHead167 mealHead20" onclick="toggleMeal20(this)" aria-expanded="'+open+'" aria-controls="list167-'+idx+'">'+
      '<span class="mi20">'+ic20(MEALICON20[meal]||'bowl')+'</span><span class="mt20"><strong><span>'+esc(mealName20(meal))+'</span>'+ic20('chev')+'</strong>'+
      '<small>'+(entries.length?'Б '+fmt(t.p)+' · Ж '+fmt(t.f)+' · В '+fmt(t.c):'Ще немає записів')+'</small></span>'+
      '<span class="mk20"><b>'+big20(t.k)+'</b><small>ккал</small></span></button>'+
      '<button type="button" class="plus20" aria-label="Додати їжу: '+esc(mealName20(meal))+'" onclick="openAdd20(this.closest(\'.meal20\').dataset.meal)">'+ic20('plus')+'</button></div>'+
      '<div class="fold20"><div><div class="mealList167" id="list167-'+idx+'"'+(open?'':' inert')+'>'+
      (entries.length>=2?'<button type="button" class="merge168" onclick="select168(this,'+idx+')">Об’єднати у страву</button>':'')+
      (items||'<p class="muted">Поки немає записів.</p>')+'</div></div></div></section>';
  }).join('');
  return '<div class="mealsHead20"><h2>Прийоми їжі</h2><button type="button" class="all20" id="all20" aria-expanded="'+all+'" onclick="toggleAll20()"><span>'+(all?'Згорнути всі':'Розгорнути всі')+'</span>'+ic20('chev')+'</button></div>'+
    '<div class="diary167 meals20">'+cards+'</div>';
}
function setMeal20(card,open){
  card.classList.toggle('open20',open);
  card.querySelector('.mealHead20').setAttribute('aria-expanded',String(open));
  const list=card.querySelector('.mealList167');if(open)list.removeAttribute('inert');else list.setAttribute('inert','');
  if(open)open20.meals.add(card.dataset.meal);else open20.meals.delete(card.dataset.meal);
}
function updAll20(){
  const b=$('all20');if(!b)return;
  const all=[...document.querySelectorAll('.meal20')].every(c=>c.classList.contains('open20'));
  b.setAttribute('aria-expanded',String(all));b.querySelector('span').textContent=all?'Згорнути всі':'Розгорнути всі';
}
function toggleMeal20(button){const card=button.closest('.meal20');setMeal20(card,!card.classList.contains('open20'));updAll20()}
function toggleAll20(){const cards=[...document.querySelectorAll('.meal20')],open=cards.some(c=>!c.classList.contains('open20'));cards.forEach(c=>setMeal20(c,open));updAll20()}
// Delete: the row fades and collapses, then the existing removeFood runs (for a dish: after the same question as before).
async function del20(button,i,group=false){
  const x=day().food[i],row=button.closest('.entry167');if(!x)return;
  if(group&&!await ask20('Видалити страву разом з усіма її складниками зі щоденника?'))return;
  const at=date,go=()=>{const j=day().food.indexOf(x);if(j<0)return;removeFood(j);undo21('Видалено: '+x.name,()=>act(()=>state.days[at].food.splice(j,0,x)))};
  if(reduce20()||!row)return go();
  row.style.height=row.offsetHeight+'px';void row.offsetHeight;row.classList.add('out20');row.style.height='0px';
  setTimeout(go,280);
}

// ---- The screen
function diary20(){
  const d=day(),g=goalsOn1615(date),t=totals(),b=balance1617(date);
  return '<div class="dh20"><div><h2>Щоденник</h2><label class="dateLine20"><span>'+longDate20(date)+'</span><input type="date" id="cal20" value="'+date+'" aria-label="Обрати дату в календарі" onchange="changeDate(this.value)"></label></div>'+
    '<button type="button" class="today20" onclick="changeDate(today())"'+(date===today()?' aria-current="date"':'')+'>'+ic20('cal')+'Сьогодні</button></div>'+
    week20View()+energy20(t,g,b)+meals20(d.food)+water20(d,g)+supp20()+summary20()+repeat20();
}
function copyIntro20(){
  return '<section class="copyIntro20"><h3>Тестова версія α</h3><p class="muted">Дані цієї версії зберігаються окремо від робочої. Можна почати з нуля або скопіювати свої дані — робоча версія при цьому не зміниться.</p>'+
    '<button type="button" class="wide copy20" onclick="copyProd20()">'+ic20('copy')+'Скопіювати дані з робочої версії</button></section>';
}

// ---- Menu (the drawer opens as a bottom sheet). «Харчування» is gone: «Щоденник» has all of it.
const NAV20=[[0,'diary','Щоденник'],[6,'calc','Калькулятор КБЖВ'],[5,'book','Рецепти'],[7,'box','Мої продукти та страви'],['progress','chart','Прогрес'],[2,'pill','Добавки'],[3,'user','Особистий кабінет'],[4,'gear','Налаштування']];
function nav20(){
  return NAV20.map(([i,icon,label])=>{
    const active=i==='progress'?tab===3&&cabinetPage163==='progress':i===tab&&!(i===3&&cabinetPage163==='progress');
    return '<button type="button" class="nav20'+(active?' active':'')+'"'+(active?' aria-current="page"':'')+' data-go="'+i+'" onclick="navPick20(this)">'+ic20(icon)+'<span>'+label+'</span></button>';
  }).join('')+'<i class="navInd20" aria-hidden="true"></i>';
}

// ---- Add food: the sheet, the meal it adds to, and the real flows behind each card
function guessMeal20(){const h=new Date().getHours();return h>=4&&h<11?'Сніданок':h>=11&&h<16?'Обід':h>=16&&h<21?'Вечеря':'Перекус'}
function wayList20(){
  const fav=(state.favorites||[]).length,rec=recent13().length;
  return [
    ['photoDish','camera','Фото страви','Оцінка ШІ за фото порції'],
    ['voice','mic','Голосове введення','Опиши страву голосом'],
    ['barcode','barcode','Штрихкод','Пошук в Open Food Facts'],
    ['saved','search','База продуктів','Вбудовані та твої продукти'],
    ['fav','star','Обране',fav?'Збережено: '+fav:'Поки порожньо'],
    ['label','tag','Фото етикетки','КБЖВ із таблиці на упаковці'],
    ['manual','pen','Ручне введення','Свої значення КБЖВ'],
    ['dish','cloche','Конструктор страв','Розрахунок за інгредієнтами'],
    ['recipes','book','Рецепти','Додати страву з рецепта'],
    ['text','text','Текстовий опис страви','Напиши, що з’їв, — ШІ оцінить'],
    ...(rec?[['recent','clock','Нещодавні','Повторити недавній продукт']]:[])
  ];
}
function ways20(){
  return wayList20().map(([id,icon,title,sub],k)=>'<button type="button" class="way20'+(k===0?' hot20':'')+'" data-way="'+id+'" onclick="way20(\''+id+'\')">'+ic20(icon)+'<b>'+title+'</b><small>'+esc(sub)+'</small></button>').join('');
}
function chips20(){
  return meals16.map(m=>'<button type="button" class="chip20" role="radio" aria-checked="'+(m===sheetMeal20)+'" onclick="pickMeal20(\''+m+'\')">'+mealName20(m)+'</button>').join('');
}
function pickMeal20(m){sheetMeal20=m;$('chips20').innerHTML=chips20();$('chips20').querySelector('[aria-checked=true]')?.focus()}
function openAdd20(meal){
  sheetMeal20=meals16.includes(meal)?meal:guessMeal20();
  $('chips20').innerHTML=chips20();$('ways20').innerHTML=ways20();
  const w=$('sheet20');clearTimeout(sheetTimer20);w.hidden=false;sheet20=true;document.body.classList.add('sheetOpen20');dockSync20();
  void w.offsetHeight;w.classList.add('in20');
  w.querySelector('.x20').focus({preventScroll:true});
}
function closeAdd20(){
  if(!sheet20)return;
  const w=$('sheet20');sheet20=false;w.classList.remove('in20');document.body.classList.remove('sheetOpen20');
  const done=()=>{if(!sheet20){w.hidden=true;dockSync20()}};
  if(reduce20())done();else sheetTimer20=setTimeout(done,400);
}
function go20(mode){setTab(6);chooseCalc19(mode)}
// Photo, voice and text open the existing «Фото або опис страви» flow and start it the same way its own buttons do.
function quick20(kind,meal){
  if(sheet20)closeAdd20();
  pendingMeal20=meal||pendingMeal20||guessMeal20();
  go20('plate');
  if(kind==='photo')$('main15')?.click();
  else if(kind==='voice')document.querySelector('[data-mic16]')?.click();
  else if(kind==='text')$('text15')?.focus();
}
function way20(id){
  const meal=sheetMeal20;closeAdd20();pendingMeal20=meal;
  if(id==='photoDish')return quick20('photo',meal);
  if(id==='voice')return quick20('voice',meal);
  if(id==='text')return quick20('text',meal);
  if(id==='label')return go20('photo');
  if(['barcode','saved','manual','dish'].includes(id)){if(id==='dish')dishMeal=meal;return go20(id)}
  if(id==='recipes')return setTab(5);
  if(id==='fav'){f21='fav';q21='';openP21=null;return setTab(7)}
  if(id==='recent'){go20('menu');document.querySelector('.recent13')?.scrollIntoView({block:'start'})}
}
// The meal picked in the sheet goes into the meal fields of the form that opens (not into an entry being edited).
function applyMeal20(){
  if(tab===0){pendingMeal20=null;return}
  const m=pendingMeal20;if(!m)return;
  const set=el=>{if(el&&[...el.options].some(o=>(o.value||o.text)===m))el.value=m};
  const form=$('food');if(form&&!form.editTarget)set(form.elements.meal);
  set($('meal15'));
  document.querySelectorAll('select[name=dishMeal]').forEach(set);if($('dishForm'))dishMeal=$('dishForm').elements.dishMeal.value;
}

// ---- Bottom bar: only on «Щоденник»; hidden while a sheet, the menu or the keyboard is open.
function dockSync20(){
  const on=tab===0&&!onboarding1615;
  document.body.classList.toggle('dockOn20',on);
  const d=$('dock20');if(d)d.hidden=!on||sheet20||kb20||document.body.classList.contains('menuOpen');
}
function typing20(el){return !!el&&(el.matches?.('textarea,select,[contenteditable=true]')||el.matches?.('input')&&!['checkbox','radio','button','submit','date','file','range'].includes(el.type))}
document.addEventListener('focusin',e=>{if(typing20(e.target)){kb20=true;dockSync20()}});
document.addEventListener('focusout',()=>setTimeout(()=>{kb20=typing20(document.activeElement);dockSync20()},60));
window.visualViewport?.addEventListener('resize',()=>{const k=window.innerHeight-visualViewport.height>140;if(k!==kb20&&(k||!typing20(document.activeElement))){kb20=k;dockSync20()}});
document.addEventListener('keydown',e=>{
  if(!sheet20)return;
  if(e.key==='Escape'){closeAdd20();return}
  if(e.key!=='Tab')return;
  const f=[...$('sheet20').querySelectorAll('button')];if(!f.length)return;
  const first=f[0],last=f[f.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
});

// ---- Voice level: bars follow the microphone while the existing recorder is on (no recording of its own).
let wave20s=null;
function wave20(stream,panel){
  if(wave20s){cancelAnimationFrame(wave20s.raf);try{wave20s.ctx?.close()}catch{}wave20s.el.remove();wave20s=null}
  if(!stream||!panel)return;
  const el=document.createElement('div');el.className='wave20';el.setAttribute('aria-hidden','true');
  el.innerHTML=Array.from({length:24},(_,i)=>'<i style="--n:'+i+'"></i>').join('');(panel.querySelector('.vSlot21')||panel).prepend(el);
  const s={el,ctx:null,raf:0};wave20s=s;
  if(reduce20())return;
  try{
    const AC=window.AudioContext||window.webkitAudioContext;s.ctx=new AC();s.ctx.resume?.().catch(()=>{});
    const an=s.ctx.createAnalyser();an.fftSize=64;s.ctx.createMediaStreamSource(stream).connect(an);
    const buf=new Uint8Array(an.frequencyBinCount),bars=[...el.children];
    const tick=()=>{an.getByteFrequencyData(buf);bars.forEach((b,i)=>{const k=1+Math.floor(Math.abs(i-11.5));b.style.setProperty('--l',(buf[k]/255).toFixed(2))});s.raf=requestAnimationFrame(tick)};
    tick();
  }catch{el.dataset.idle=''}
}

// ---- Copy from the working version: manual, one way, the working version is only read.
async function copyProd20(){
  let raw=null;try{raw=localStorage.getItem(ALPHA20.prodKey)}catch{}
  if(!raw)return alert('У робочій версії на цьому пристрої немає даних. Нічого не скопійовано.');
  let x=null;try{x=JSON.parse(raw)}catch{}
  if(x&&typeof x==='object'&&schemaOf1613(x)>SCHEMA1613)return alert('Дані робочої версії створено новішою версією PROTOCOL. Онови тестову версію. Нічого не скопійовано.');
  const m=x&&typeof x==='object'?migrate1613(x):null;
  if(!m||!cloudValid1612(m))return alert('Не вдалося прочитати дані робочої версії. Нічого не скопійовано.');
  if(!await ask20('Замінити дані тестової версії α копією даних із робочої версії? Робоча версія не зміниться.',{ok:'Замінити'}))return;
  state=m;onboarding1615=false;save();
  if(!$('drawer').hidden)menu17(false);
  tab=0;date=today();render();window.scrollTo(0,0);
  toast20('Дані скопійовано. Робоча версія не змінилася.','ok');
}

// ---- Water: glass card, SVG level with one wave pass when the amount changes. Logic: water(v) and g.w as before.
const WH20=96;
function water20(d,g){
  const goal=n(g.w),v=n(d.water),frac=goal>0?Math.min(1,v/goal):(v>0?1:0),pct=goal>0?Math.round(v/goal*100):0,y=(WH20*(1-frac)).toFixed(1);
  const from=from20('water',WH20),moved=Math.abs(from-Number(y))>.05&&'water' in last20;
  return '<section class="card20 water20" aria-labelledby="wTitle20"><div class="cardHead20"><span class="ci20 ciW20">'+ic20('drop')+'</span><h3 id="wTitle20">Водний баланс</h3>'+
    (goal>0?'<span class="wPct20">'+pct+'%</span>':'')+'</div>'+
    '<div class="wBody20"><svg class="glass20" viewBox="0 0 80 104" aria-hidden="true" focusable="false"><defs><clipPath id="wc20"><path d="M10 6h60l-6 88a6 6 0 0 1-6 5.5H22a6 6 0 0 1-6-5.5z"/></clipPath>'+
      '<linearGradient id="wg20" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ADCFF"/><stop offset="1" stop-color="#2F9FE0"/></linearGradient></defs>'+
      '<g clip-path="url(#wc20)"><rect x="0" y="0" width="80" height="104" fill="rgba(89,200,255,.06)"/>'+
      '<g class="lvl20" data-lv20="'+y+'" style="transform:translateY('+from+'px)"><g class="wave20w'+(moved?' go20':'')+'"><path d="M-80 6q10-6 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0V112H-80z" fill="url(#wg20)" opacity=".9"/>'+
      '<path d="M-80 9q10-5 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0V112H-80z" fill="#59C8FF" opacity=".35"/></g></g></g>'+
      '<path d="M10 6h60l-6 88a6 6 0 0 1-6 5.5H22a6 6 0 0 1-6-5.5z" fill="none" stroke="rgba(89,200,255,.55)" stroke-width="1.6"/><path d="M17 14l3.5 66" stroke="rgba(255,255,255,.22)" stroke-width="2.5" stroke-linecap="round"/></svg>'+
    '<div class="wNum20"><b>'+big20(v)+'</b><span>'+(goal>0?'із '+big20(goal)+' мл':'мл · ціль не задано')+'</span>'+
      '<div class="wBar20" role="progressbar" aria-label="Вода" aria-valuemin="0" aria-valuemax="'+fmt(goal)+'" aria-valuenow="'+fmt(v)+'"><i style="width:'+(frac*100).toFixed(1)+'%"></i></div>'+
      '<small>'+(goal>0?(v>=goal?'Норму води виконано':'Залишилось '+big20(goal-v)+' мл'):'Задай ціль у «Щоденних цілях»')+'</small></div></div>'+
    '<div class="wBtns20"><button type="button" onclick="water(-250)" aria-label="Мінус 250 мл">−250 мл</button><button type="button" class="wAdd20" onclick="water(250)">+250 мл</button><button type="button" class="wAdd20" onclick="water(500)">+500 мл</button></div></section>';
}
// Moves the level from the value shown before (no animation without a change; no loop).
function level20(){
  const el=document.querySelector('[data-lv20]');if(!el)return;
  void el.getBoundingClientRect();
  const to=Number(el.dataset.lv20);el.style.transform='translateY('+to+'px)';last20.water=to;
  document.querySelectorAll('[data-s20]').forEach(a=>{a.style.strokeDashoffset=a.dataset.s20});
}

// ---- Supplements: progress ring, the next one, animated tick. Logic: scheduled(), due(), toggleSupp() as before.
let ticked20=null;
function supp20(){
  const list=state.supp.filter(x=>scheduled(x,date)).sort((a,b)=>a.time.localeCompare(b.time)),done=day().done;
  const head='<div class="cardHead20"><span class="ci20 ciS20">'+ic20('pill')+'</span><h3 id="sTitle20">Добавки</h3>';
  if(!list.length)return '<section class="card20 supp20 empty20" aria-labelledby="sTitle20">'+head+'</div>'+
    '<p class="muted">'+(state.supp.length?'На цей день добавок за графіком немає.':'Тут з’являться твої добавки та час приймання.')+'</p>'+
    '<button type="button" class="go20b" onclick="setTab(2)">'+ic20('plus')+'<span>'+(state.supp.length?'Відкрити «Добавки»':'Додати першу добавку')+'</span></button></section>';
  const k=list.filter(x=>done.includes(x.id)).length,all=list.length,frac=k/all,C=2*Math.PI*22,next=list.find(x=>!done.includes(x.id));
  const nextLine=!next?'<span class="sAll20">Усі добавки прийнято</span>':
    '<span'+(due(next)?' class="sDue20"':'')+'>Найближча: <b>'+esc(next.name)+'</b> о '+esc(next.time)+'</span>';
  const from=from20('supp',0);last20.supp=frac;
  const rows=list.map(x=>{const on=done.includes(x.id);
    return '<div class="sRow20'+(on?' on20':'')+'"><div class="sTx20"><b>'+esc(x.name)+'</b><small>'+esc(x.time)+(x.dose?' · '+esc(x.dose):'')+'</small><div class="overdue" data-due="'+esc(x.id)+'">'+(due(x)?'Час приймання настав':'')+'</div></div>'+
      '<button type="button" class="tick20'+(on&&ticked20===x.id?' just20':'')+'" role="checkbox" aria-checked="'+on+'" aria-label="Позначити приймання: '+esc(x.name)+'" onclick="tickSupp20(\''+esc(x.id)+'\')">'+
      '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5.5 12.5l4 4 9-9"/></svg></button></div>'}).join('');
  ticked20=null;
  return '<section class="card20 supp20" aria-labelledby="sTitle20">'+head+'<button type="button" class="more20" onclick="setTab(2)">Усі<span class="sr20"> добавки</span>'+ic20('go')+'</button></div>'+
    '<div class="sTop20"><svg class="sRing20" viewBox="0 0 56 56" aria-hidden="true" focusable="false"><circle cx="28" cy="28" r="22" fill="none" stroke="var(--track20)" stroke-width="6"/>'+
    '<circle class="sArc20" cx="28" cy="28" r="22" fill="none" stroke="var(--lime20)" stroke-width="6" stroke-linecap="round" stroke-dasharray="'+C.toFixed(2)+'" transform="rotate(-90 28 28)" style="stroke-dashoffset:'+(C*(1-from)).toFixed(2)+'" data-s20="'+(C*(1-frac)).toFixed(2)+'"/></svg>'+
    '<div class="sSum20"><b>'+k+' з '+all+'</b><small>'+(date===today()?'прийнято сьогодні':'прийнято за день')+'</small>'+nextLine+'</div></div>'+
    '<div class="sList20">'+rows+'</div></section>';
}
function tickSupp20(id){if(!day().done.includes(id))ticked20=id;toggleSupp(id)}

// ---- «Підсумок дня» and «Повторити прийом їжі»: the content of 1.16.18 (summary16, copyPanel16) in folding cards.
let repeatOpen20=false;
function fold20(key,btn){
  const card=btn.closest('.card20'),open=!card.classList.contains('open20');
  if(key==='sum')summaryOpen=open;else repeatOpen20=open;
  card.classList.toggle('open20',open);btn.setAttribute('aria-expanded',String(open));
  const body=card.querySelector('.fold20 > div > div');if(open)body.removeAttribute('inert');else body.setAttribute('inert','');
}
function foldHead20(key,icon,title,sub,open,id){
  return '<button type="button" class="foldHead20" aria-expanded="'+open+'" aria-controls="'+id+'" onclick="fold20(\''+key+'\',this)"><span class="ci20">'+ic20(icon)+'</span>'+
    '<span class="fT20"><b>'+title+'</b><small>'+sub+'</small></span>'+ic20('chev','chev20')+'</button>';
}
function summary20(){
  const items=day().food,t=sum16(items),open=summaryOpen;
  const meals=[...new Set([...meals16,...items.map(x=>x.meal||'Інше')])].map(m=>{const list=items.filter(x=>(x.meal||'Інше')===m),a=sum16(list);
    return '<div class="sumMeal20"><div class="row20"><b>'+esc(mealName20(m))+'</b><span>'+big20(a.k)+' ккал</span></div><small>'+macros16(a)+' · '+weight16(a)+'</small>'+
      list.map(x=>'<div class="muted">'+esc(x.name)+' · '+qty(x)+macros16(x)+'</div>').join('')+'</div>'}).join('');
  return '<section class="card20 fold20c sumBox20'+(open?' open20':'')+'">'+foldHead20('sum','sum','Підсумок дня',big20(t.k)+' ккал · записів: '+items.length,open,'sumBody20')+
    '<div class="fold20"><div><div id="sumBody20"'+(open?'':' inert')+'><p class="muted">'+longDate20(date)+'</p><div class="big">'+fmt(t.k)+' ккал</div>'+ai1618(items)+'<p>'+macros16(t)+'</p>'+compact1617(balance1617(date),false)+
    '<p>Кількість: '+weight16(t)+' · Записів: '+items.length+'</p>'+meals+'</div></div></div></section>';
}
function repeat20(){
  const dates=Object.keys(state.days).filter(k=>k<date&&state.days[k].food?.length).sort().reverse();if(!dates.includes(copyDate))copyDate=dates[0]||'';
  const open=repeatOpen20,cnt=dates.length?state.days[copyDate].food.filter(x=>x.meal===copyMeal).length:0;
  const body=dates.length?'<label>Дата<select onchange="copyDate=this.value;render()">'+dates.map(k=>'<option value="'+esc(k)+'"'+(k===copyDate?' selected':'')+'>'+esc(longDate20(k))+'</option>').join('')+'</select></label>'+
    '<label>Прийом їжі<select onchange="copyMeal=this.value;render()">'+meals16.map(m=>'<option value="'+m+'"'+(m===copyMeal?' selected':'')+'>'+mealName20(m)+'</option>').join('')+'</select></label>'+
    '<p class="muted">Записів: '+cnt+'</p><button type="button" class="wide" onclick="copyFood16()">'+ic20('repeat')+'<span>Копіювати до обраного дня</span></button>':'<p class="muted">Немає попередніх записів.</p>';
  return '<section class="card20 fold20c copy16 rep20'+(open?' open20':'')+'">'+foldHead20('rep','repeat','Повторити прийом їжі',dates.length?'Скопіювати з попереднього дня':'Немає попередніх записів',open,'repBody20')+
    '<div class="fold20"><div><div id="repBody20"'+(open?'':' inert')+'>'+body+'</div></div></div></section>';
}

// ---- Menu head: avatar, name (only if the profile has one), current goal, «Особистий кабінет».
function menuHead20(){
  const p=state.profile&&typeof state.profile==='object'?state.profile:null,name=typeof p?.name==='string'?p.name.trim():'';
  const ini=name?name.split(/\s+/).map(w=>w[0]||'').join('').slice(0,2).toUpperCase():'',g=goalsOn1615(today());
  const goal=[p&&GOAL_NAMES1615[p.goal]?'Ціль: '+GOAL_NAMES1615[p.goal]:'',n(g.k)>0?big20(g.k)+' ккал на день':''].filter(Boolean).join(' · ')||'Ціль не задано';
  return '<span class="av20" aria-hidden="true">'+(ini?esc(ini):ic20('user'))+'</span><div class="mhTx20"><b>'+(name?esc(name):'Мій профіль')+'</b><small>'+esc(goal)+'</small></div>'+
    '<button type="button" class="mhGo20" onclick="setTab(3)">'+ic20('user')+'<span>Особистий кабінет</span>'+ic20('go')+'</button>';
}
// The lime card slides to the item, then the section opens (a new tap replaces the pending one).
let pick20=0;
function navInd20(btn,anim){
  const nav=$('nav'),ind=nav?.querySelector('.navInd20');btn=btn||nav?.querySelector('.nav20.active');if(!ind)return;
  if(!btn){ind.style.opacity='0';return}
  if(!anim)ind.style.transition='none';
  ind.style.opacity='1';ind.style.transform='translateY('+btn.offsetTop+'px)';ind.style.height=btn.offsetHeight+'px';
  if(!anim){void ind.offsetHeight;ind.style.transition=''}
}
function navPick20(btn){
  clearTimeout(pick20);const go=btn.dataset.go,run=()=>{if(go==='progress'){setTab(3);openCabinet163('progress')}else setTab(Number(go))};
  document.querySelectorAll('#nav .nav20').forEach(b=>b.classList.toggle('active',b===btn));navInd20(btn,true);
  if(reduce20())return run();
  pick20=setTimeout(run,170);
}

// ---- Screen transitions: content fades in with a 10 px shift; back to the previous screen plays it the other way
// and restores the scroll position. Never blocks taps; nothing moves with reduced motion.
let key20=null,hist20=[],ys20={},restore20=null;
addEventListener('scroll',()=>{if(key20)ys20[key20]=scrollY},{passive:true});
function screen20(){
  const key=tab+(tab===3?':'+cabinetPage163:'');if(key===key20)return;
  const prev=key20;key20=key;if(prev===null)return;
  let back=false;
  if(hist20.length&&hist20[hist20.length-1]===key){hist20.pop();back=true;restore20=ys20[key]||0}
  else{hist20.push(prev);if(hist20.length>20)hist20.shift();restore20=0;ys20[key]=0}
  const v=$('view');v.classList.remove('in20','back20');
  if(reduce20())return;
  void v.offsetWidth;v.classList.add(back?'back20':'in20');
}
function scroll20(){const y=restore20||0;restore20=null;window.scrollTo(0,y)}

function after20(){applyMeal20();if(tab===0){bindWeek20();animate20();level20()}lastDate20=date;dockSync20();screen20()}
// ==== DIARY 2.0 (alpha.2): END ====
