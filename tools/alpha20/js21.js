// ==== SCREENS 2.0 (alpha.3): START ====
// Every other section of PROTOCOL 2.0: calculator, AI and barcode screens, products, recipes, supplements, progress,
// cabinet, settings; own dialogs and messages; the PWA update. Display and navigation only: numbers come from
// Calc1614, Norms1615, Balance1617 and Source1618, and every action ends in the handler that existed before.
Object.assign(I20,{
  target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".6"/>',
  down:'<path d="M12 4v11M7.5 11l4.5 4.5L16.5 11M5 19.5h14"/>',up:'<path d="M12 15.5v-11M7.5 9L12 4.5 16.5 9M5 19.5h14"/>',
  bell:'<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2H5zM10 20.8h4"/>',lock:'<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17"/>',theme:'<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/>',
  refresh:'<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L20 9.4M20 4.5v4.9h-4.9"/>',warn:'<path d="M12 4l9 15.5H3zM12 10v4.5M12 17v.2"/>',
  spark:'<path d="M11 4l1.7 5.3L18 11l-5.3 1.7L11 18l-1.7-5.3L4 11l5.3-1.7zM18.5 15.5l.7 2.1 2.1.7-2.1.7-.7 2.1-.7-2.1-2.1-.7 2.1-.7z"/>',
  scale:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 10a5.5 5.5 0 0 1 8 0M12 12l1.5-3"/>',ruler:'<rect x="8" y="3" width="8" height="18" rx="2"/><path d="M8 7h3M8 11h4M8 15h3"/>',
  cake:'<path d="M5 20v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7zM5 15.5c2.3 1.6 4.6-1.6 7 0s4.7-1.6 7 0M12 11V8M12 5v.2"/>',
  flame:'<path d="M12 3.500c.8 3.200 5 5.200 5 9.800a5 5 0 0 1-10 0c0-2 1-3.200 2-4.200.3 1.500 1 2.200 1.800 2.400C10.300 8.500 10.500 6 12 3.500z"/>',
  minus:'<path d="M5 12h14"/>',edit:'<path d="M14.500 5.500l4 4M4 20l1-4.500L15.800 4.700a1.800 1.800 0 0 1 2.500 0l1 1a1.800 1.800 0 0 1 0 2.500L8.500 19z"/>',
  leaf:'<path d="M5 19c0-9 5-14 15-14 0 10-5 15-13 13M5 20c1-5 4-8 8-10"/>',bolt:'<path d="M13 3L5.500 13.500H11L10 21l8-11h-5.500z"/>',image:'<rect x="3.500" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.600"/><path d="M4 17l5-4 3 2 4-4 4.500 4"/>'
});
var ready21=true,saveFail21=false; // var: alert() can be called while the data is being loaded, before this block runs

// ---- Messages and dialogs. ask20 = confirm(), prompt20 = prompt(), toast20/alert = alert(). One dialog at a time.
function alert(msg){
  const t=String(msg);
  if(typeof ready21==='undefined'||!ready21){setTimeout(()=>alert(t),0);return}
  if(t.length>120)dialog21({text:t,ok:'Зрозуміло',single:true});else toast20(t,'warn');
}
function toast20(text,kind='info',action=null){
  if(kind==='ok'&&saveFail21){saveFail21=false;return} // the save just failed: only its own message is shown
  let box=$('toasts20');if(!box){box=document.createElement('div');box.id='toasts20';document.body.append(box)}
  while(box.children.length>1)box.firstChild.remove();
  const el=document.createElement('div');el.className='toast20 t-'+kind;el.setAttribute('role',kind==='warn'?'alert':'status');
  el.innerHTML='<span class="tIc21">'+ic20(kind==='ok'?'check':kind==='warn'?'warn':'info')+'</span><span class="tTx21">'+esc(text)+'</span>'+(action?'<button type="button">'+esc(action.label)+'</button>':'');
  let timer=0;const off=()=>{clearTimeout(timer);el.classList.remove('in20');setTimeout(()=>el.remove(),reduce20()?0:260)};
  el.onclick=e=>{if(action&&e.target.closest('button'))action.run();off()};
  box.append(el);void el.offsetHeight;el.classList.add('in20');timer=setTimeout(off,Math.max(3200,text.length*70)+(action?2500:0));
}
let ask21=null;
function dialog21({title='',text='',ok='Так',cancel='Скасувати',single=false,danger=false,input=null}){
  ask21?.(input?null:false);
  return new Promise(resolve=>{
    const back=document.activeElement,box=document.createElement('div');box.className='dlgWrap21';
    box.setAttribute('role',input?'dialog':'alertdialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-labelledby','dlgT21');box.dataset.kind21=input?'prompt':single?'alert':'confirm';
    danger=danger||/^(Видалити|Очистити|Вимкнути)/.test(text);
    box.innerHTML='<form class="dlg20" novalidate><span class="ci20'+(danger?' ciD21':'')+'">'+ic20(input?'edit':danger?'trash':single?'info':'info')+'</span>'+(title?'<h3 id="dlgT21">'+esc(title)+'</h3><p>'+esc(text)+'</p>':'<p id="dlgT21" class="dlgTx21">'+esc(text)+'</p>')+
      (input?'<input name="v" autocomplete="off" maxlength="'+(input.max||400)+'" type="'+(input.type||'text')+'" aria-labelledby="dlgT21">':'')+
      '<div class="dlgBtns21">'+(single?'':'<button type="button" data-no>'+esc(cancel)+'</button>')+'<button class="'+(danger?'dangerBtn21':'primary')+'">'+esc(ok)+'</button></div></form>';
    const f=box.firstChild,inp=f.elements.v;if(inp)inp.value=input.value||'';
    const done=v=>{if(ask21!==done)return;ask21=null;box.classList.remove('in20');setTimeout(()=>box.remove(),reduce20()?0:220);try{back?.isConnected&&back.focus({preventScroll:true})}catch{}resolve(v)};
    ask21=done;const no=()=>done(input?null:false);
    f.onsubmit=e=>{e.preventDefault();done(inp?inp.value:true)};box.querySelector('[data-no]')?.addEventListener('click',no);
    box.onclick=e=>{if(e.target===box&&!input)no()};box.esc21=no;
    document.body.append(box);void box.offsetHeight;box.classList.add('in20');(inp||(danger&&f.querySelector('[data-no]'))||f.querySelector('button:last-of-type')).focus({preventScroll:true});
  });
}
function ask20(text,o={}){return dialog21({text:String(text),ok:/^Видалити/.test(text)?'Видалити':'Так',...o})}
function prompt20(text,o={}){return dialog21({text,ok:o.ok||'Готово',danger:o.danger,input:{value:o.value,type:o.type,max:o.max}})}
function key21(){return dialog21({title:'Ключ доступу до сервера',text:'Введи ADMIN_TOKEN сервера PROTOCOL (не ключ OpenAI). Щоб не вводити його щоразу, збережи ключ у «Налаштуваннях».',ok:'Продовжити',input:{type:'password'}})}
function added21(x,opened){toast20('Додано: '+x.name+' · '+big20(sum16([x]).k)+' ккал','ok',opened||tab===0?null:{label:'До щоденника',run:()=>{openedMeal167={date,meal:x.meal};setTab(0)}})}

// ---- Bottom sheet for forms (supplement, saved product). One at a time; it lives outside #view, so render() keeps it.
let sheetBack21=null,sheetT21=0;
function openSheet21(title,html){
  let w=$('sh21');if(!w){w=document.createElement('div');w.id='sh21';w.className='sheetWrap20';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-labelledby','shT21');document.body.append(w)}
  clearTimeout(sheetT21);sheetBack21=document.activeElement;w.hidden=false;
  w.innerHTML='<div class="shade20" onclick="closeSheet21(true)"></div><div class="sheet20"><div class="grab20"></div><div class="sheetHead20"><h2 id="shT21">'+esc(title)+'</h2><button type="button" class="x20" aria-label="Закрити" onclick="closeSheet21(true)">'+ic20('x')+'</button></div>'+html+'</div>';
  document.body.classList.add('sheetOpen20');void w.offsetHeight;w.classList.add('in20');segs21();typed21=false;
  w.querySelector('.x20').focus({preventScroll:true});dockSync20();
}
async function closeSheet21(byUser){
  const w=$('sh21');if(!w||w.hidden)return;
  if(byUser===true&&typed21&&!await ask20('Закрити без збереження?',{ok:'Закрити'}))return;
  editingSupp=null;typed21=false;w.classList.remove('in20');document.body.classList.remove('sheetOpen20');
  const end=()=>{if(!w.classList.contains('in20')){w.hidden=true;w.innerHTML=''}};
  if(reduce20())end();else sheetT21=setTimeout(end,400);
  try{sheetBack21?.isConnected&&sheetBack21.focus({preventScroll:true})}catch{}
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'&&e.key!=='Tab')return;
  const d=[...document.querySelectorAll('.dlgWrap21')].pop(),v=document.querySelector('.voice161[data-st]:not([hidden])'),w=$('sh21'),top=d||v||(w&&!w.hidden?w:null);if(!top)return;
  if(e.key==='Escape'){e.preventDefault();if(d)d.esc21?.();else if(v)v.querySelector('[data-cancel]').click();else closeSheet21(true);return}
  const f=[...top.querySelectorAll('button,input,select,textarea,a[href],summary')].filter(x=>!x.disabled&&x.offsetParent&&x.tabIndex>=0);if(!f.length)return;
  const a=f[0],b=f[f.length-1],c=document.activeElement;
  if(!top.contains(c)||(e.shiftKey&&c===a)){e.preventDefault();(e.shiftKey?b:a).focus()}else if(!e.shiftKey&&c===b){e.preventDefault();a.focus()}
},true);
// iPhone keyboard: sheets and dialogs stay inside the visible part of the screen.
function vv21(){const v=window.visualViewport,r=document.documentElement;if(!v)return;const k=innerHeight-v.height>120;r.style.setProperty('--vh21',k?v.height+'px':'100%');r.style.setProperty('--vt21',k?v.offsetTop+'px':'0px')}
window.visualViewport?.addEventListener('resize',vv21);window.visualViewport?.addEventListener('scroll',vv21);

// ---- Controls. <select data-seg> stays the real field; a row of buttons shows and changes it.
function segs21(){
  document.querySelectorAll('select[data-seg]').forEach(s=>{
    let g=s.nextElementSibling;const opts=[...s.options].filter(o=>o.value||!('skip' in s.dataset));
    if(!g?.classList.contains('seg21')){
      s.classList.add('selSeg21');s.tabIndex=-1;s.setAttribute('aria-hidden','true');
      g=document.createElement('div');g.className='seg21 '+(s.dataset.seg||'');g.setAttribute('role','radiogroup');g.setAttribute('aria-label',s.dataset.label||'');
      g.innerHTML=opts.map(()=>'<button type="button" role="radio"></button>').join('');s.after(g);
      g.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled||s.value===b.dataset.v)return;s.value=b.dataset.v;for(const t of ['input','change'])s.dispatchEvent(new Event(t,{bubbles:true}));segs21()};
      g.onkeydown=e=>{const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];if(!d)return;e.preventDefault();const l=[...g.children].filter(b=>!b.disabled&&!b.hidden),b=l[(l.indexOf(e.target)+d+l.length)%l.length];b.focus();b.click()};
    }
    [...g.children].forEach((b,i)=>{const o=opts[i],on=s.value===(o.value||o.text),t=s.dataset.short==='meal'?mealName20(o.text):o.text;if(b.textContent!==t)b.textContent=t;b.dataset.v=o.value||o.text;b.hidden=o.hidden;b.disabled=o.disabled||s.disabled;b.setAttribute('aria-checked',String(on));b.tabIndex=on||(!s.value&&!i)?0:-1});
  });
}
const mealSel21=(attr,val)=>'<div class="fl21"><span class="lb21">Прийом їжі</span><select '+attr+' data-seg="four21" data-short="meal" data-label="Прийом їжі">'+meals16.map(m=>'<option'+(m===val?' selected':'')+'>'+m+'</option>').join('')+'</select></div>';
const step21=(input,step)=>'<div class="step21"><button type="button" data-step="-'+step+'" aria-label="Зменшити на '+step+'">'+ic20('minus')+'</button>'+input+'<button type="button" data-step="'+step+'" aria-label="Збільшити на '+step+'">'+ic20('plus')+'</button></div>';
const quickQty21=list=>'<div class="qq21">'+list.map(v=>'<button type="button" data-set="'+v+'">'+v+'</button>').join('')+'</div>';
const sw21=(label,attrs,hint='')=>'<label class="sw21"><span>'+label+(hint?'<small>'+hint+'</small>':'')+'</span><input type="checkbox" class="check" role="switch" '+attrs+'><i aria-hidden="true"></i></label>';
document.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-step],[data-set]');if(!b)return;
  const inp=b.closest('[data-qty]')?.querySelector('.step21 input')||b.parentNode.querySelector('input');if(!inp||inp.disabled)return;
  const base=inp.value===''?Number(inp.dataset.base)||0:Number(inp.value)||0;
  inp.value=b.dataset.set??Math.max(0,Calc1614.clean(base+Number(b.dataset.step)));inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}));
});
// Something typed and not saved: the update asks before it reloads the page.
let typed21=false;
document.addEventListener('input',e=>{if(e.target.closest?.('#view form,#sh21 form')&&!e.target.closest('[data-free]'))typed21=true});
function dirty21(){return typed21||ingredients.length>0||!!document.querySelector('.voice161[data-st]:not([hidden])')||document.querySelector('#food')?.dataset.aiPending==='1'||!!document.querySelector('#analyze15:disabled')||!!($('result15')&&!$('result15').hidden)}
// A number that moves from the shown value to the new one.
function num21(el,to,int){
  if(!el)return;const from=Number(el.dataset.now||0);el.dataset.now=to;const id=(el.tw21||0)+1;el.tw21=id;const show=v=>big20(int?Math.round(v):v);
  if(reduce20()||from===to){el.textContent=show(to);return}
  const t0=performance.now(),run=now=>{if(el.tw21!==id||!el.isConnected)return;const p=Math.min(1,Math.max(0,(now-t0)/320)),e=1-Math.pow(1-p,3);el.textContent=p<1?big20(Math.round(from+(to-from)*e)):show(to);if(p<1)requestAnimationFrame(run)};requestAnimationFrame(run);
}
// The result card: calories, share of the day goal, protein, fat, carbs. Values are ready (Calc1614); null = not filled yet.
function res21(id,title='У порції'){
  const m=(c,l,k)=>'<div class="'+c+'"><span class="lbl20"><i></i>'+l+'</span><b><span data-r="'+k+'">0</span> г</b><div class="bar20"><i data-rb="'+k+'"></i></div></div>';
  return '<div class="res21 off21" id="'+id+'"><div class="resTop21"><div><small>'+title+'</small><div class="resK21"><b data-r="k">0</b> ккал</div></div><span class="resPct21" data-rp></span></div><div class="resM21">'+m('mP20','Білки','p')+m('mF20','Жири','f')+m('mC20','Вуглеводи','c')+'</div></div>';
}
function setRes21(id,t){
  const el=$(id);if(!el)return;el.classList.toggle('off21',!t);const v=t||{k:0,p:0,f:0,c:0},g=goalsOn1615(date);
  for(const k of nutrientKeys)num21(el.querySelector('[data-r='+k+']'),n(v[k]));
  const top=Math.max(n(v.p),n(v.f),n(v.c),1);for(const k of ['p','f','c'])el.querySelector('[data-rb='+k+']').style.width=Math.min(100,n(v[k])/top*100)+'%';
  el.querySelector('[data-rp]').textContent=t&&n(g.k)>0?Math.round(n(v.k)/g.k*100)+'% денної цілі':'';
}
function pop21(el){if(!el||reduce20())return;el.classList.remove('pop21');void el.offsetWidth;el.classList.add('pop21')}
function gone21(row,fn){if(!row||reduce20())return fn();row.style.height=row.offsetHeight+'px';void row.offsetHeight;row.classList.add('gone21');row.style.height='0px';setTimeout(fn,260)}
function undo21(text,run){toast20(text,'ok',{label:'Повернути',run})}

// ---- Screen head: back, title, the date the food goes to
const dateShort21=s=>{const d=dt20(s);return (s===today()?'Сьогодні, ':'')+d.getDate()+' '+MONTHS20[d.getMonth()]+(s.slice(0,4)===today().slice(0,4)?'':' '+s.slice(0,4))};
function head21(title,{back,date:withDate,sub}={}){
  return (back?'<button type="button" class="back21" onclick="'+back[0]+'">'+ic20('back')+'<span>'+back[1]+'</span></button>':'')+
    '<div class="head21"><h2>'+title+'</h2>'+(withDate?'<label class="dateLine20 datePill21">'+ic20('cal')+'<span>'+dateShort21(date)+'</span><input type="date" value="'+date+'" aria-label="Дата запису" data-free onchange="pickDate21(this)"></label>':'')+'</div>'+(sub?'<p class="sub21">'+sub+'</p>':'');
}
// On the calculator the date changes without a new render: the filled form stays.
function pickDate21(el){
  if(tab!==6)return changeDate(el.value);
  date=el.value||today();$('date').value=date;el.value=date;el.parentNode.querySelector('span').textContent=dateShort21(date);
}
function empty21(icon,title,text,btn=''){return '<section class="empty21"><span class="ci20">'+ic20(icon)+'</span><h3>'+title+'</h3><p>'+text+'</p>'+btn+'</section>'}
const mac21=t=>'<span class="mc21"><span><i class="mP20"></i>Б '+fmt(t.p)+'</span> <span><i class="mF20"></i>Ж '+fmt(t.f)+'</span> <span><i class="mC20"></i>В '+fmt(t.c)+'</span></span>';

// ==== Calculator ====
const CALC21={photo:'Фото етикетки',barcode:'Штрихкод',saved:'База продуктів',manual:'Ручне введення',dish:'Конструктор страв',ingredient:'Інгредієнт'};
let ingTab21='manual',recipeServ21=1,recipeDone21=null;
function calc21(){
  if(calcMode19==='menu')return calcHome21();
  const dish=foodView==='dish',ing=calcMode19==='ingredient',back=ing?["chooseCalc19('dish')",'До страви']:["chooseCalc19('menu')",'Способи додавання'];
  return head21(CALC21[calcMode19]||'Калькулятор КБЖВ',{back,date:!ing})+(dish?recipeList18():'')+foodForm21(dish,ing)+(dish?dishPanel():'');
}
function calcHome21(){
  if(!pendingMeal20)pendingMeal20=null;sheetMeal20=pendingMeal20||homeMeal21||guessMeal20();
  const way=([id,icon,title,sub],cls='')=>'<button type="button" class="way20 '+cls+'" data-way="'+id+'" onclick="way20(\''+id+'\')">'+ic20(icon)+'<b>'+title+'</b><small>'+esc(sub)+'</small></button>';
  const W=Object.fromEntries(wayList20().map(x=>[x[0],x])),rec=recent13();
  return head21('Калькулятор КБЖВ',{date:true})+
    '<div class="chips20 homeMeals21" role="radiogroup" aria-label="Прийом їжі">'+meals16.map(m=>'<button type="button" class="chip20" role="radio" aria-checked="'+(m===sheetMeal20)+'" data-m="'+m+'" onclick="homeMeal21pick(this)">'+mealName20(m)+'</button>').join('')+'</div>'+
    '<h3 class="gr21">'+ic20('spark')+'Розпізнавання ШІ</h3><div class="ways20 hero21">'+way(W.photoDish,'hot20 big21')+way(W.voice)+way(W.text)+way(W.label,'line21')+'</div>'+
    '<h3 class="gr21">'+ic20('box')+'Продукти</h3><div class="ways20">'+way(W.barcode)+way(W.saved)+way(W.fav)+way(W.manual)+'</div>'+
    '<h3 class="gr21">'+ic20('cloche')+'Страви</h3><div class="ways20">'+way(W.dish)+way(W.recipes)+'</div>'+
    (rec.length?'<section class="recent13 list21"><h3>'+ic20('clock')+'Нещодавні</h3>'+rec.map((x,i)=>'<button type="button" class="li21" onclick="recent21('+i+')"><span class="liTx21"><b>'+esc(x.name)+'</b><small>'+qty(x)+mac21(sum16([x]))+'</small></span><span class="liK21">'+big20(sum16([x]).k)+'<small>ккал</small></span>'+ic20('go')+'</button>').join('')+'</section>':'');
}
let homeMeal21=null;
function homeMeal21pick(b){homeMeal21=sheetMeal20=b.dataset.m;pendingMeal20=null;b.parentNode.querySelectorAll('.chip20').forEach(x=>x.setAttribute('aria-checked',String(x===b)))}
function recent21(i){const meal=tab===6?sheetMeal20:guessMeal20();loadDiary13(i,false);const f=$('food');if(f&&meal){f.elements.meal.value=meal;segs21()}}
const nf21=(label,name,cls)=>'<label class="nf21 '+cls+'"><span class="lbl20"><i></i>'+label+'</span><input name="'+name+'" type="number" inputmode="decimal" min="0" step="any" required value=""></label>';
function foodForm21(hidden,ing){
  const show=id=>ing&&ingTab21===id;
  const tabs=ing?'<select id="ingTab21" data-free data-seg="four21" data-label="Спосіб" onchange="ingTab21=this.value;ingShow21()">'+[['manual','Вручну'],['base','База'],['barcode','Штрихкод'],['label','Етикетка']].map(([v,t])=>'<option value="'+v+'"'+(show(v)?' selected':'')+'>'+t+'</option>').join('')+'</select>':'';
  const need=ing&&recipeIngredient18!==null&&recipeActive18!==null?recipes18[recipeActive18].items[recipeIngredient18]:null;
  return '<div id="singlePanel" class="single21"'+(hidden?' hidden':'')+'><h3 class="sr20">Додати продукт або страву</h3>'+
    (need?'<p class="need21">'+ic20('book')+'<span>'+esc(need[0])+(need[1]?' · потрібно '+fmt(need21(recipeIngredient18))+' г':'')+'</span></p>':'')+tabs+
    '<section class="bcBox21" id="barcodeBlock19"><div class="cam21" id="cam21" data-st="idle"><video id="barcodeVideo" playsinline muted hidden></video><div class="camIdle21">'+ic20('barcode')+'</div><span class="cor21"></span><i class="line21c"></i><div class="camOk21">'+ic20('check')+'<b id="camCode21"></b></div></div>'+
      '<button type="button" class="primary wide ib21" id="barcodeCamera">'+ic20('camera')+'<span>Сканувати камерою</span></button><button type="button" class="wide ib21" id="barcodeStop" hidden>'+ic20('x')+'<span>Закрити камеру</span></button>'+
      '<label class="fl21"><span class="lb21">Або введи номер</span><span class="inl21"><input id="barcode" type="text" inputmode="numeric" maxlength="14" placeholder="482…" data-free><button type="button" id="barcodeLookup">Знайти</button></span></label>'+
      '<div id="found21" class="found21" hidden></div><p class="muted st21" id="barcodeStatus" role="status">Дані: Open Food Facts. Потрібен інтернет. Перевір значення за етикеткою.</p>'+gateBtn21()+'</section>'+
    '<section class="bcBox21" id="photoBlock19"><label class="drop21">'+ic20('tag')+'<b>Фото таблиці КБЖВ</b><small>Крупним планом, без відблисків</small><span class="dropBtn21">'+ic20('camera')+'Зробити або обрати фото</span><input id="labelPhoto" type="file" accept="image/*" aria-label="Фото таблиці харчової цінності"></label>'+
      '<div class="shot20"><img id="labelPreview" hidden alt="Фото етикетки"><span class="cor21"></span></div>'+stageBox21('an19',['Фото підготовлено','ШІ читає етикетку','Перевірка значень'])+
      '<p id="ocrStatus" class="muted st21" role="status">Зроби фото або обери з галереї.</p><details id="ocrDetails" class="det21" hidden><summary>Дані з етикетки'+ic20('chev')+'</summary><pre id="ocrText"></pre></details>'+
      '<p class="note20">Фото надсилається до OpenAI через захищений сервер. Розпізнавання платне.</p>'+gateBtn21()+'</section>'+
    '<div id="savedBlock19"><select id="preset" class="selSeg21" tabindex="-1" aria-hidden="true" data-free><option value="">Обрати продукт</option>'+catalog().map((x,i)=>'<option value="'+i+'">'+esc(x.name)+'</option>').join('')+'</select>'+(calcMode19==='saved'||ing?pickList21('p21',catalog().map((x,i)=>({x,i}))):'')+'</div>'+
    '<form id="food" class="form21"><section class="fs21"><label class="fl21"><span class="lb21">Назва</span><input name="name" required maxlength="100" placeholder="Наприклад, сирники"></label>'+(ing?'<select name="meal" hidden>'+meals16.map(m=>'<option>'+m+'</option>').join('')+'</select>':mealSel21('name="meal"',guessMeal20()))+'</section>'+
    '<section class="fs21"><div class="two21"><div class="fl21"><span class="lb21">Значення вказано</span><select name="mode" id="mode" data-seg data-label="Розрахунок"><option value="portion">На всю порцію</option><option value="100">На 100 г</option></select></div>'+
      '<div class="fl21"><span class="lb21">Одиниця</span><select name="unit" id="unit" data-seg data-label="Одиниця"><option value="g">г</option><option value="ml">мл</option></select></div></div>'+
      '<div id="gramsBox" class="fl21" data-qty><span class="lb21" id="qtyTitle"></span>'+step21('<input name="grams" type="number" inputmode="decimal" min="0" step="any" aria-labelledby="qtyTitle">',10)+quickQty21([50,100,150,200,300])+'</div>'+
      '<small id="editHint13" class="note20" hidden>У старому записі збережено КБЖВ усієї порції. Якщо це цифри з етикетки на 100 г або 100 мл, вибери відповідний розрахунок. Числа в полях залишаться ті самі.</small></section>'+
    '<section class="fs21"><b id="basis13" class="lb21 basis21"></b><div class="nfs21">'+nf21('Калорії, ккал','k','mK21')+nf21('Білки, г','p','mP20')+nf21('Жири, г','f','mF20')+nf21('Вуглеводи, г','c','mC20')+'</div><p id="source1618" class="src21" hidden></p></section>'+
    res21('foodRes21')+'<div id="preview" class="muted pv21" aria-live="polite"></div>'+
    '<section class="fs21 sws21">'+sw21('Зберегти продукт у базі','name="remember"','З’явиться в «Моїх продуктах та стравах»')+'</section>'+
    '<button class="primary wide cta21">Додати</button><button id="cancel13" class="wide" type="button" hidden onclick="setTab(1)">Скасувати</button></form></div>';
}
function gateBtn21(){return '<button type="button" class="gate21" onclick="showForm21()">'+ic20('pen')+'<span>Заповнити вручну</span></button>'}
// The form appears when there is something to check: a found product, a read label, a picked product, or «Заповнити вручну».
function gate21(){
  const f=$('food');if(!f||foodView==='dish')return;
  const wait=['barcode','photo','saved'].includes(calcMode19)||(calcMode19==='ingredient'&&ingTab21!=='manual');
  f.hidden=wait&&!f.editTarget&&!f.elements.name.value;if(calcMode19==='ingredient')ingShow21();
}
function ingShow21(){
  if(calcMode19!=='ingredient')return;
  for(const [id,t] of [['barcodeBlock19','barcode'],['photoBlock19','label'],['savedBlock19','base']])if($(id))$(id).hidden=ingTab21!==t;
  if(ingTab21!=='barcode')stopBarcode();$('food').hidden=ingTab21!=='manual'&&!$('food').elements.k.value;
}
function showForm21(){
  const f=$('food');if(!f)return;const was=f.hidden;f.hidden=false;
  f.querySelectorAll('.gate21').forEach(x=>x.remove());document.querySelectorAll('#singlePanel .gate21').forEach(x=>x.hidden=true);
  if(calcMode19==='ingredient'&&recipeIngredient18!==null&&need21(recipeIngredient18)&&f.dataset.scanUnit!=='ml'){f.elements.grams.value=need21(recipeIngredient18);previewFood()}
  if(was){pop21(f);f.scrollIntoView({block:'start',behavior:reduce20()?'auto':'smooth'})}
}
function editHead21(){const h=document.querySelector('.head21 h2');if(h)h.textContent='Редагувати запис';document.querySelector('.datePill21')?.remove();const b=document.querySelector('.back21');if(b){b.setAttribute('onclick','setTab(0)');b.querySelector('span').textContent='Щоденник'}$('food').hidden=false}
// Search over the products: rows are filtered in place, typing never re-renders the screen.
function pickList21(id,items){
  const nf=(state.favorites||[]).length,ns=state.foods.length,row=({x,i})=>{
    const g=i<nf?'fav':i<nf+ns?'mine':'base';
    return '<button type="button" class="li21" data-g="'+g+'" data-n="'+esc(x.name.toLowerCase())+'" onclick="pick21(this,'+i+')"><span class="liIc21">'+ic20(g==='fav'?'star':g==='mine'?(x.ingredients?'cloche':'box'):'leaf')+'</span><span class="liTx21"><b>'+esc(x.name)+'</b><small>'+(x.mode==='100'?'100 '+unitText(x)+' · ':qty(x))+mac21(x)+'</small></span><span class="liK21">'+big20(x.k)+'<small>ккал</small></span></button>'};
  return '<section class="pick21" id="'+id+'"><label class="search21">'+ic20('search')+'<input type="search" placeholder="Пошук продукту" aria-label="Пошук продукту" autocomplete="off" data-free oninput="filter21(this)"></label>'+
    (nf||ns?'<div class="fchips21" role="group" aria-label="Фільтр">'+[['','Усі'],['fav','Обране'],['mine','Мої'],['base','Вбудовані']].map(([g,t],k)=>'<button type="button" aria-pressed="'+!k+'" data-f="'+g+'" onclick="fchip21(this)">'+t+'</button>').join('')+'</div>':'')+
    '<div class="rows21">'+items.map(row).join('')+'</div><p class="muted none21" hidden>Нічого не знайдено.</p></section>';
}
function fchip21(b){b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));filter21(b)}
function filter21(el){
  const box=el.closest('.pick21'),q=box.querySelector('input').value.trim().toLowerCase(),g=box.querySelector('[aria-pressed=true]')?.dataset.f||'';let k=0;
  box.querySelectorAll('.rows21>*').forEach(r=>{r.hidden=!((!g||r.dataset.g===g)&&(!q||q.split(/\s+/).every(w=>r.dataset.n.includes(w))));if(!r.hidden)k++});
  box.querySelector('.none21').hidden=k>0;
}
function pick21(b,i){b.closest('.rows21').querySelectorAll('.li21').forEach(x=>x.classList.toggle('on21',x===b));$('preset').value=String(i);$('preset').onchange({target:$('preset')});$('food').hidden=true;showForm21()}

// ---- Barcode: the frame shows what really happens (camera opening → scanning → code found → product)
function cam21(st,code){const c=$('cam21');if(!c)return;if(st==='idle'&&c.dataset.st==='found')return;c.dataset.st=st;if(st==='found'){$('camCode21').textContent=code;try{navigator.vibrate?.(40)}catch{}}}
function found21(p){
  const el=$('found21');if(!el)return;el.hidden=!p;if(!p)return;
  const v=k=>{const x=Number(p[k]);return p[k]!=null&&p[k]!==''&&Number.isFinite(x)&&x>=0?fmt(x):'—'};
  el.innerHTML='<span class="ci20">'+ic20('check')+'</span><div><b>'+esc(p.name)+'</b><small>'+esc(p.code)+' · на 100 г або мл</small><small>'+v('k')+' ккал · Б '+v('p')+' · Ж '+v('f')+' · В '+v('c')+'</small></div>';pop21(el);
}
// ---- Real stages of a request: photo ready → waiting for the answer (with the seconds that really passed) → result
let stageT21=0;
function stageBox21(id,names){return '<div class="stage21" id="'+id+'" hidden role="status"><ol>'+names.map(x=>'<li><i>'+ic20('check')+'</i>'+x+'</li>').join('')+'</ol><span class="sec21"></span></div>'}
function stage21(id,st){
  clearInterval(stageT21);const b=$(id);if(!b)return;b.hidden=!st;b.closest('section')?.classList.toggle('busy21',!!st);if(!st)return;
  const k=st==='prep'?0:1,t0=Date.now(),sec=b.querySelector('.sec21');b.querySelectorAll('li').forEach((li,i)=>li.className=i<k?'done21':i===k?'now21':'');
  const show=()=>sec.textContent=Math.round((Date.now()-t0)/1000)+' с';show();stageT21=setInterval(show,1000);
  const top=(b.closest('section')||b).getBoundingClientRect().top;if(top<70||b.getBoundingClientRect().bottom>innerHeight)window.scrollTo({top:Math.max(0,scrollY+top-84),behavior:reduce20()?'auto':'smooth'});
}

// ---- Photo, text or voice of a dish. The same fields and ids as before: bindPlate15 works with them.
const PARAM21=[['Приготування','Аерогриль','Сковорода','Духовка','Варіння','Гриль'],['Олія','Без олії','З олією','Кількість олії невідома'],['Де приготовано','Вдома','Кафе','Ресторан','Фастфуд']];
function voice21(id){
  return '<div hidden id="'+id+'" class="voice161" role="dialog" aria-modal="true" aria-label="Голосове введення"><div class="vSheet21"><div class="grab20"></div><b class="vT21"></b><div class="vSlot21"></div><span class="vTime21" aria-hidden="true"></span>'+
    '<button type="button" class="vRec21" aria-label="Завершити запис">'+MIC20+'</button><p class="vText21" hidden></p><small role="status"></small>'+
    '<div class="vBtns21"><button type="button" data-transcribe hidden class="primary">Розшифрувати</button><button type="button" class="vOk21 primary" hidden>Готово</button><button type="button" class="vAgain21" hidden>'+ic20('refresh')+'<span>Записати ще раз</span></button><button type="button" data-cancel hidden>Скасувати</button></div></div></div>';
}
function photoPanel15(){
  const talk=(ta,id,label)=>'<div class="talk16">'+ta+'<button type="button" class="mic21" aria-label="'+label+'" data-mic16="'+id+'">'+MIC20+'</button>';
  return head21('Фото або опис страви',{back:["chooseCalc19('menu')",'Способи додавання'],date:true})+
    '<div id="photo15"><form id="scan15" class="form21"><section class="fs21 cap21"><label class="drop21" id="drop15">'+ic20('camera')+'<b>Фото всієї порції</b><small>За бажанням · можна лише описати страву</small><span class="dropBtn21">'+ic20('image')+'Зробити або обрати фото</span><input id="main15" type="file" accept="image/*" aria-label="Фото всієї порції"></label>'+
      '<div class="shot20"><img hidden id="pic15" alt="Основне фото"><span class="cor21"></span></div>'+stageBox21('an15',['Дані підготовлено','ШІ оцінює страву','Результат'])+'<button type="button" id="clear16" class="ib21 wide" hidden>'+ic20('trash')+'<span>Прибрати фото</span></button></section>'+
      '<section class="fs21"><label for="text15" class="lb21">Розкажи про свою страву</label>'+talk('<textarea id="text15" rows="3" maxlength="700" placeholder="Круасан із куркою, сиром і часниковим соусом"></textarea>','text15','Продиктувати опис')+'</div>'+voice21('mainVoice161')+
      '<p class="note20">Назви мережу, страву й розмір порції. За замовчуванням — Україна.</p></section>'+
      '<details class="det21 par21"><summary>Додаткові параметри'+ic20('chev')+'</summary><div class="form21">'+sw21('Пошук у меню мереж','id="search1611" checked','Платний вебпошук, якщо названо мережу')+
        PARAM21.map(([title,...o])=>'<label class="fl21"><span class="lb21">'+title+'</span><select data-option16><option value="">Не вказано</option>'+o.map(x=>'<option>'+x+'</option>').join('')+'</select></label>').join('')+
        '<label class="fl21"><span class="lb21">Голосовий ввід</span><select id="mode161"><option value="audio">Запис для OpenAI · платно</option><option value="browser">Диктування браузера</option></select></label>'+
        '<label class="fl21"><span class="lb21">Мова диктування</span><select id="lang16"><option value="uk-UA">Українська</option><option value="ru-RU">Російська</option></select></label>'+
        '<label class="fl21"><span class="lb21">Діаметр тарілки, см</span><input type="number" id="size15" min="5" max="100" step="any" inputmode="decimal"></label>'+
        '<label class="drop21 small21">'+ic20('image')+'<b>Та сама тарілка збоку</b><input id="side15" type="file" accept="image/*" aria-label="Та сама тарілка збоку"></label><img hidden id="picSide15" class="side21" alt="Фото збоку"><button type="button" id="clearSide15" class="wide" hidden>Прибрати друге фото</button></div></details>'+
      '<p id="status15" role="status" class="muted st21" hidden></p>'+
      '<button class="primary wide cta21" id="analyze15">Оцінити страву</button><p class="note20 c21">Аналіз OpenAI і вебпошук платні. Пошук можна вимкнути в параметрах.</p>'+
      '<button type="button" id="restart162" class="gate21">'+ic20('refresh')+'<span>Почати заново</span></button></form></div>'+
    '<div id="result15" hidden><form id="review15" class="form21"><section class="fs21"><div class="orig21"><strong id="origin1610"></strong> <a id="pdf1610" class="link21" hidden target="_blank" rel="noopener noreferrer" href="https://ukraine.mcdonalds.ua/static/restaurants/consist.pdf">Таблиця КБЖВ ↗</a><span id="links1611"></span></div><p id="note15" class="muted" aria-live="polite"></p>'+
      '<label class="fl21"><span class="lb21">Назва страви</span><input id="name15" required maxlength="100"></label>'+mealSel21('id="meal15"',guessMeal20())+'</section>'+
      '<section class="fs21"><h3>Склад усієї порції</h3><div id="rows15"></div><button type="button" id="add15" class="gate21">'+ic20('plus')+'<span>Додати інгредієнт</span></button><p id="full15" class="muted"></p></section>'+
      '<section class="fs21"><b class="lb21">Уточнити склад</b>'+talk('<textarea id="reply16" aria-label="Уточнити склад" rows="2" maxlength="800" placeholder="Наприклад: без соусу, курки 150 г"></textarea>','reply16','Продиктувати уточнення')+'<button type="button" class="primary send21" id="send16" aria-label="Надіслати уточнення">'+ic20('up')+'</button></div>'+voice21('chatVoice161')+
        '<p class="note20">Платний запит до ШІ · склад і діалог без фото</p><small id="msg16" role="status"></small><button type="button" class="wide" hidden id="undo16">Скасувати уточнення</button><details id="history16" class="det21" hidden><summary>Історія діалогу'+ic20('chev')+'</summary><div id="log16"></div></details></section>'+
      '<section class="fs21"><div class="fl21" data-qty><span class="lb21">Скільки з’їдено, %</span>'+step21('<input type="number" inputmode="decimal" id="percent15" min="0.1" max="100" step="any" required value="100" aria-label="Скільки з’їдено, %">',5)+'</div><div class="parts15 qq21">'+[25,50,75,100].map(v=>'<button type="button" data-pct="'+v+'">'+v+'%</button>').join('')+'</div></section>'+
      res21('plateRes21','З’їдено')+'<div id="portion15" class="muted pv21" aria-live="polite"></div><p class="note20 c21">Перевір склад і вагу. Відсоток застосовується до всіх інгредієнтів однаково.</p>'+
      '<button class="primary wide cta21" id="save15">Додати до щоденника</button></form></div>';
}
function ingRow21(){
  return '<div class="ingredient15"><label class="fl21"><span class="sr20">Інгредієнт</span><input data-field="name" required maxlength="100" placeholder="Інгредієнт"></label><button type="button" aria-label="Прибрати інгредієнт" class="danger">'+ic20('trash')+'</button><div class="gr21w" data-qty>'+
    step21('<input data-field="grams" type="number" inputmode="decimal" min="0.01" max="20000" step="any" required aria-label="Вага, г">',10)+'<span>г</span></div></div>'+
    '<details class="det21"><summary>КБЖВ на 100 г</summary><div class="nfs21">'+nutrientKeys.map((k,i)=>'<label class="nf21 '+['mK21','mP20','mF20','mC20'][i]+'"><span class="lbl20"><i></i>'+['Ккал','Білки, г','Жири, г','Вуглеводи, г'][i]+'</span><input type="number" inputmode="decimal" step="any" min="0" max="'+(i?100:1000)+'" data-field="'+k+'" required></label>').join('')+'</div></details>';
}
// ---- Voice sheet. States come from the recorder itself: open, rec / listen, ready, send, done, err.
const VT21={open:'Мікрофон',rec:'Іде запис',listen:'Слухаю',ready:'Запис готовий',send:'Розшифровка',done:'Розпізнано',err:'Не вийшло'};
let vTimer21=0;
function vs21(p,st,b,field){
  if(b){p.btn21=b;if(!p.again21)p.before21=field.value;p.again21=false;p.vsText21=null}
  const q=s=>p.querySelector(s);clearInterval(vTimer21);p.dataset.st=st;q('.vT21').textContent=VT21[st];
  q('.vText21').hidden=st!=='done';q('.vOk21').hidden=st!=='done';q('.vAgain21').hidden=!['ready','done','err'].includes(st);q('.vRec21').hidden=['done','ready','err'].includes(st);
  const live=st==='rec'||st==='listen';q('.vRec21').disabled=!live;q('.vRec21').innerHTML=live?STOP20:MIC20;q('.vRec21').onclick=()=>p.btn21?.click();
  q('.vAgain21').onclick=()=>{const c=q('[data-cancel]'),mic=p.btn21,ta=p.parentNode.querySelector('textarea')||$(mic.dataset.mic16);if(p.dataset.st==='ready')c.onclick?.();ta.value=p.before21??'';p.again21=true;delete p.dataset.st;mic.click()};
  q('.vOk21').onclick=()=>vClose21(p);
  const t=q('.vTime21');t.textContent='';
  if(live){const t0=Date.now(),show=()=>{const s=Math.floor((Date.now()-t0)/1000);t.textContent='0:'+String(s%60).padStart(2,'0')+(st==='rec'?' / 0:30':'')};show();vTimer21=setInterval(show,250)}
  document.body.classList.add('sheetOpen20');
  if(st==='open')q('[data-cancel]').focus?.({preventScroll:true});
}
function vClose21(p){clearInterval(vTimer21);p.hidden=true;delete p.dataset.st;document.body.classList.remove('sheetOpen20');p.btn21?.focus?.({preventScroll:true})}
function vsEnd21(p,message,cancel){
  if(!message||!p.isConnected){vClose21(p);document.body.classList.remove('sheetOpen20');return}
  p.hidden=false;const text=p.vsText21;vs21(p,text?'done':'err');if(text)p.querySelector('.vText21').textContent='«'+text+'»';
  cancel.hidden=!!text;cancel.textContent='Закрити';cancel.onclick=()=>{cancel.textContent='Скасувати';vClose21(p)};
  setTimeout(()=>{if(p.dataset.st==='done')cancel.textContent='Скасувати'},0);
}

// ---- Dish constructor
let ingEdit21=false;
function dishPanel(){
  const t=dishTotals(),list=catalog().filter(x=>x.mode==='100'),nf=(state.favorites||[]).filter(x=>x.mode==='100').length;
  const search='<div class="pick21 ingPick21" id="ingPick21"><label class="search21">'+ic20('search')+'<input type="search" placeholder="Знайти продукт у базі" aria-label="Знайти продукт у базі" autocomplete="off" data-free oninput="filter21(this)"></label><div class="rows21">'+
    list.map((x,i)=>'<button type="button" class="li21" data-g="" data-n="'+esc(x.name.toLowerCase())+'" onclick="ingFrom21('+i+')"><span class="liTx21"><b>'+esc(x.name)+'</b><small>100 '+unitText(x)+' · '+mac21(x)+'</small></span><span class="liK21">'+big20(x.k)+'<small>ккал</small></span>'+ic20('plus')+'</button>').join('')+
    '</div><p class="muted none21" hidden>Нічого не знайдено. Введи інгредієнт вручну.</p></div>';
  return '<form id="dishForm" class="form21"><section class="fs21"><label class="fl21"><span class="lb21">Назва страви</span><input name="dishName" value="'+esc(dishName)+'" maxlength="100" required placeholder="Наприклад, салат із тунцем"></label>'+mealSel21('name="dishMeal"',dishMeal)+'</section>'+
    '<section class="fs21"><h3>Склад страви'+(ingredients.length?' · '+ingredients.length:'')+'</h3>'+(ingredients.length?'<div class="ings21">'+ingredients.map((x,i)=>'<div class="ing21" data-qty><b>'+esc(x.name)+'</b><button type="button" class="ico21 danger" aria-label="Прибрати: '+esc(x.name)+'" onclick="gone21(this.closest(\'.ing21\'),()=>removeIngredient('+i+'))">'+ic20('trash')+'</button>'+
      '<div class="gr21w">'+step21('<input type="number" inputmode="decimal" min="0.1" step="any" value="'+esc(x.grams)+'" aria-label="Кількість, '+unitText(x)+': '+esc(x.name)+'" oninput="ingQty21('+i+',this)">',10)+'<span>'+unitText(x)+'</span></div><span class="liK21" data-ik="'+i+'">'+big20(Calc1614.portion(x).k)+'<small>ккал</small></span></div>').join('')+'</div>':'<p class="muted">Ще немає інгредієнтів. Знайди продукт або введи значення вручну.</p>')+'</section>'+
    '<section class="fs21"><h3>Додати інгредієнт</h3><select id="dishPreset" class="selSeg21" tabindex="-1" aria-hidden="true" data-free><option value="">Ввести вручну</option>'+list.map((x,i)=>'<option value="'+i+'">'+esc(x.name)+'</option>').join('')+'</select>'+search+
      '<button type="button" class="gate21" id="ingManual21" onclick="ingOpen21()">'+ic20('pen')+'<span>Ввести вручну</span></button>'+
      '<div id="ingBox21" class="form21" hidden><label class="fl21"><span class="lb21">Інгредієнт</span><input id="ingName" maxlength="100"></label><div class="fl21"><span class="lb21">Одиниця</span><select name="ingUnit" id="ingUnit" data-seg data-label="Одиниця"><option value="g">г</option><option value="ml">мл</option></select></div>'+
      '<div class="fl21" data-qty><span id="addedUnit" class="lb21">Додано, г</span>'+step21('<input id="ingGrams" type="number" inputmode="decimal" min="0.1" step="any" value="100" aria-labelledby="addedUnit">',10)+quickQty21([50,100,150,200,300])+'</div>'+
      '<div class="nfs21">'+['k','p','f','c'].map((k,i)=>'<label class="nf21 '+['mK21','mP20','mF20','mC20'][i]+'"><span class="lbl20"><i></i>'+['Ккал','Білки','Жири','Вуглев.'][i]+' <span class="ingUnitText">/ 100 г</span></span><input id="ing'+k+'" type="number" inputmode="decimal" min="0" step="any"></label>').join('')+'</div>'+
      '<p class="muted" id="ingSum21" aria-live="polite"></p><button type="button" class="wide ib21 add21" onclick="addIngredient()">'+ic20('plus')+'<span>Додати інгредієнт</span></button></div></section>'+
    '<section class="fs21"><label class="fl21"><span class="lb21">'+(t.ml?'Вага готової страви, г (для поділу чи збереження)':'Вага готової страви, г (необов’язково)')+'</span><input name="yield" type="number" inputmode="decimal" min="0.1" step="any" value="'+esc(dishYield)+'" placeholder="'+(t.ml?'Зваж готову страву':'Сума ваги інгредієнтів')+'"></label>'+
      '<p class="note20">Якщо вага після приготування змінилася, вкажи фактичну вагу готової страви.</p><div class="fl21"><span class="lb21" id="porT21">З’їдена порція, г (необов’язково)</span><input name="portion" aria-labelledby="porT21" type="number" inputmode="decimal" min="0.1" step="any" value="'+esc(dishPortion)+'" placeholder="Уся страва">'+
      '<div class="qq21">'+[...new Set([1,2,3,4,recipeServ21])].sort((a,b)=>a-b).map(k=>'<button type="button" onclick="dishPart21('+k+')">'+(k===1?'Уся':'1 з '+k)+'</button>').join('')+'</div></div></section>'+
    res21('dishRes21','Порція')+'<div id="dishTotal" class="muted pv21" aria-live="polite"></div><section class="fs21 sws21">'+sw21('Зберегти рецепт у базі','name="rememberDish"','Страву можна буде додавати за вагою')+'</section><button class="primary wide cta21">Додати страву до щоденника</button></form>';
}
function ingOpen21(){$('ingBox21').hidden=false;$('ingManual21').hidden=true;pop21($('ingBox21'));$('ingName').focus()}
function ingFrom21(i){
  $('dishPreset').value=String(i);$('dishPreset').onchange({target:$('dishPreset')});segs21();ingSum21();
  const box=$('ingBox21');box.hidden=false;$('ingManual21').hidden=true;pop21(box);box.scrollIntoView({block:'center',behavior:reduce20()?'auto':'smooth'});
}
function ingSum21(){
  const el=$('ingSum21');if(!el)return;const v=Object.fromEntries(['k','p','f','c'].map(k=>[k,n($('ing'+k).value)])),g=n($('ingGrams').value);
  el.textContent=g>0&&$('ingk').value!==''?'У '+fmt(g)+' '+unitText({unit:$('ingUnit').value})+' · '+macros16(Calc1614.scale(v,g)):'';
}
function ingQty21(i,el){
  const g=Number(el.value);el.setCustomValidity(g>0?'':'Вкажи кількість більше нуля.');if(!(g>0)||!ingredients[i])return;
  ingredients[i].grams=g;document.querySelector('[data-ik="'+i+'"]').firstChild.textContent=big20(Calc1614.portion(ingredients[i]).k);
}
function ingAdded21(){const l=document.querySelector('.ing21:last-child');if(l){pop21(l);l.scrollIntoView({block:'center'})}toast20('Інгредієнт додано','ok')}
function dishPart21(k){const f=$('dishForm'),t=dishTotals(),y=n(f.elements.yield.value)||(t.ml?0:t.grams);if(k>1&&!y)return alert('Спершу вкажи вагу готової страви.');f.elements.portion.value=k===1?'':fmt(y/k);dishPreview()}
function dishRes21(){
  ingSum21();const t=dishTotals(),y=n(dishYield)||(t.ml?0:t.grams),p=n(dishPortion)||y;
  setRes21('dishRes21',!ingredients.length?null:y>0?Calc1614.share(t,y,p).portion:Calc1614.share(t,0,0).portion);
}

// ==== Recipes ==== The programmes and the recipes are the ones the app already has.
const need21=i=>{const g=recipeActive18===null?null:recipes18[recipeActive18].items[i]?.[1];return g?Calc1614.clean(g*recipeServ21):null};
let recOpen21=null;
const steps21=t=>t.split(/(?<=[.!?])\s+/).map(x=>x.trim()).filter(Boolean);
function recipes21(){
  const own=state.foods.map((x,i)=>({x,i})).filter(({x})=>x.ingredients?.length),list=recipeCategory17==='loss'&&recipeDay18===1?recipes18:[];
  const prog=[['loss','flame','Схуднення'],['cut','bolt','Сушка']].map(([v,ic,t])=>'<button type="button" class="prog21" aria-pressed="'+(recipeCategory17===v)+'" onclick="recipeCategory17=\''+v+'\';recOpen21=null;render()"><span class="ci20">'+ic20(ic)+'</span><b>'+t+'</b><small>Програма на 7 днів</small></button>').join('');
  const days=Array.from({length:7},(_,i)=>'<button type="button" aria-pressed="'+(recipeDay18===i+1)+'" onclick="recipeDay18='+(i+1)+';recOpen21=null;render()"><small>День</small><b>'+(i+1)+'</b></button>').join('');
  return head21('Рецепти',{sub:'Необов’язкові авторські меню. Обирай будь-яку страву.'})+'<div class="progs21" role="group" aria-label="Програма харчування">'+prog+'</div><div class="rdays21" role="group" aria-label="День програми">'+days+'</div>'+
    (list.map((x,i)=>'<section class="fo21 rec21'+(recOpen21===i?' open20':'')+'"><button type="button" class="recHead21" aria-expanded="'+(recOpen21===i)+'" onclick="recToggle21(this,'+i+')"><span class="recArt21">'+ic20(MEALICON20[x.meal]||'bowl')+'</span><span class="fT20"><small>'+esc(mealName20(x.meal))+'</small><b>'+esc(x.name)+'</b><small>'+x.items.length+' інгр.</small></span>'+ic20('chev','chev20')+'</button><div class="fold20"><div><div class="recBody21"'+(recOpen21===i?'':' inert')+'>'+recBody21(x,i)+'</div></div></div></section>').join('')||empty21('book','Меню ще не додано','Для цього дня рецептів поки немає. Обери інший день або програму.'))+
    '<h3 class="gr21">'+ic20('cloche')+'Мої страви</h3>'+(own.length?own.map(({x,i})=>'<section class="own21"><div class="ownTx21"><b>'+esc(x.name)+'</b><small>'+(x.mode==='100'?'100 '+unitText(x)+' · ':qty(x))+big20(x.k)+' ккал · '+mac21(x)+'</small><small>'+x.ingredients.length+' інгр.</small></div><button type="button" class="ib21" onclick="useSaved18('+i+')">'+ic20('plus')+'<span>Додати</span></button></section>').join(''):
      empty21('cloche','Власних рецептів ще немає','Збери страву в конструкторі та ввімкни «Зберегти рецепт у базі».','<button type="button" class="go20b" onclick="way20(\'dish\')">'+ic20('plus')+'<span>Відкрити конструктор</span></button>'));
}
function recBody21(x,i){
  return '<div class="serv21"><span>Порцій</span><div class="step21 mini21"><button type="button" aria-label="Менше порцій" onclick="serv21('+i+',-1)">'+ic20('minus')+'</button><b>'+recipeServ21+'</b><button type="button" aria-label="Більше порцій" onclick="serv21('+i+',1)">'+ic20('plus')+'</button></div></div><h4>Інгредієнти</h4><ul class="ingr21">'+
    x.items.map(([t,g])=>'<li><span>'+esc(t)+'</span><b>'+(g?fmt(Calc1614.clean(g*recipeServ21))+' г':'за смаком')+'</b></li>').join('')+'</ul><h4>Приготування</h4><ol class="cook21">'+steps21(x.steps).map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>'+
    '<p class="note20">КБЖВ порахується, коли внесеш інгредієнти: значення залежать від твоїх продуктів.</p><button type="button" class="primary wide cta21" onclick="openRecipe18('+i+')">Внести інгредієнти та додати</button>';
}
function recToggle21(b,i){
  const c=b.closest('.fo21'),open=!c.classList.contains('open20');document.querySelectorAll('.rec21.open20').forEach(x=>{if(x!==c)foSet21(x,false)});recOpen21=open?i:null;foSet21(c,open);
}
function foSet21(c,open){c.classList.toggle('open20',open);c.querySelector('[aria-expanded]').setAttribute('aria-expanded',String(open));const b=c.querySelector('.fold20>div>div');if(open)b.removeAttribute('inert');else b.setAttribute('inert','')}
function serv21(i,d){recipeServ21=Math.min(12,Math.max(1,recipeServ21+d));document.querySelectorAll('.rec21').forEach((c,k)=>c.querySelector('.recBody21').innerHTML=recBody21(recipes18[k],k));document.querySelectorAll('.rec21')[i]?.querySelectorAll('.serv21 button')[d>0?1:0].focus()}
async function openRecipe18(i){
  if(ingredients.length&&!await ask20('Замінити поточну чернетку страви?',{ok:'Замінити'}))return;
  const x=recipes18[i];recipeActive18=i;recipeDone21=new Set();ingredients=[];dishName=x.name;dishMeal=x.meal;dishYield='';dishPortion='';calcMode19='dish';foodView='dish';setTab(6);
}
function recipeList18(){
  if(recipeActive18===null)return '';const x=recipes18[recipeActive18];
  return '<section class="fs21 rlist21"><h3>Інгредієнти рецепта</h3>'+x.items.map((y,i)=>{const on=recipeDone21?.has(i);return '<button type="button" class="li21'+(on?' done21':'')+'" onclick="ingTab21=\'manual\';scanIngredient18('+i+')"><span class="liIc21">'+ic20(on?'check':'plus')+'</span><span class="liTx21"><b>'+esc(y[0])+'</b><small>'+(need21(i)?fmt(need21(i))+' г':'за смаком')+(on?' · внесено':'')+'</small></span>'+ic20('go')+'</button>'}).join('')+
    '<button type="button" class="gate21" onclick="recipeActive18=null;render()">Закрити список рецепта</button></section>';
}

// ==== Products ====
let q21='',f21='all',openP21=null;
const srcOf21=x=>esc(Source1618.text(Source1618.of(x)));
function products21(){
  const fav=(state.favorites||[]).map((x,i)=>({x,i,g:'fav'})),mine=state.foods.map((x,i)=>({x,i,g:x.ingredients?.length?'dish':'mine'})),rec=recent13().map((x,i)=>({x,i,g:'recent'})),base=builtin.map((x,i)=>({x,i,g:'base'}));
  const cnt={all:fav.length+mine.length,fav:fav.length,mine:mine.filter(y=>y.g==='mine').length,dish:mine.filter(y=>y.g==='dish').length,recent:rec.length,base:base.length};
  const card=({x,i,g})=>{const id=g+':'+i,open=openP21===id;
    return '<article class="fo21 pc21'+(open?' open20':'')+'" data-id="'+id+'" data-g="'+g+'" data-n="'+esc(x.name.toLowerCase())+'"><button type="button" class="pcHead21" aria-expanded="'+open+'" onclick="pc21(this)"><span class="liIc21 g-'+g+'">'+ic20({fav:'star',dish:'cloche',mine:'box',recent:'clock',base:'leaf'}[g])+'</span><span class="liTx21"><b>'+esc(x.name)+'</b><small>'+(x.mode==='100'&&g!=='recent'&&g!=='fav'?'100 '+unitText(x)+' · ':qty(x))+mac21(sum16([x]))+'</small></span><span class="liK21">'+big20(sum16([x]).k)+'<small>ккал</small></span></button><div class="fold20"><div><div class="pcBody21"'+(open?'':' inert')+'>'+(open?pcBody21(x,i,g):'')+'</div></div></div></article>'};
  return head21('Мої продукти та страви',{date:true})+'<label class="search21">'+ic20('search')+'<input type="search" id="q21" placeholder="Пошук продуктів і страв" aria-label="Пошук продуктів і страв" autocomplete="off" value="'+esc(q21)+'" oninput="q21=this.value;pf21()"></label>'+
    '<div class="fchips21" role="group" aria-label="Фільтр">'+[['all','Усі'],['fav','Обране'],['mine','Мої продукти'],['dish','Страви'],['recent','Нещодавні'],['base','Вбудовані']].map(([k,t])=>'<button type="button" data-f="'+k+'" aria-pressed="'+(k===f21)+'" onclick="f21=this.dataset.f;pf21()">'+t+' <small>'+cnt[k]+'</small></button>').join('')+'</div>'+
    '<div class="pcs21" id="pcs21">'+[...fav,...mine,...rec,...base].map(card).join('')+'</div><div id="pNone21" hidden></div>'+
    '<div class="two21 pAct21"><button type="button" class="ib21" onclick="setTab(6);chooseCalc19(\'manual\')">'+ic20('plus')+'<span>Новий продукт</span></button><button type="button" class="ib21" onclick="setTab(6);chooseCalc19(\'dish\')">'+ic20('cloche')+'<span>Нова страва</span></button></div>';
}
const NONE21={all:['box','Тут будуть твої продукти','Додай продукт або страву й увімкни «Зберегти продукт у базі».'],fav:['star','В обраному порожньо','Натисни зірочку біля запису у щоденнику.'],mine:['box','Своїх продуктів ще немає','Під час додавання ввімкни «Зберегти продукт у базі».'],dish:['cloche','Збережених страв ще немає','Збери страву в конструкторі та збережи рецепт.'],recent:['clock','Нещодавніх ще немає','Тут з’являться продукти з твого щоденника.'],base:['leaf','Нічого не знайдено','Спробуй інший запит.']};
// «Усі» shows favourites and own products; with a query it searches everywhere.
function pf21(){
  const box=$('pcs21');if(!box)return;const q=q21.trim().toLowerCase();let k=0;const seen=new Set();
  document.querySelectorAll('.fchips21 [data-f]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.f===f21)));
  for(const c of box.children){const g=c.dataset.g,okG=f21==='all'?(q?true:['fav','mine','dish'].includes(g)):g===f21;let ok=okG&&(!q||q.split(/\s+/).every(w=>c.dataset.n.includes(w)));if(ok&&f21==='all'&&q&&g==='recent'&&seen.has(c.dataset.n))ok=false;if(ok){k++;seen.add(c.dataset.n)}c.hidden=!ok}
  const e=$('pNone21');e.hidden=k>0;if(!k)e.innerHTML=q?empty21('search','Нічого не знайдено','Спробуй інший запит або додай новий продукт.'):empty21(...NONE21[f21]);
}
const pItem21=(g,i)=>g==='fav'?state.favorites[i]:g==='recent'?recent13()[i]:g==='base'?builtin[i]:state.foods[i];
function pc21(b){
  const c=b.closest('.pc21'),open=!c.classList.contains('open20'),[g,i]=c.dataset.id.split(':'),x=pItem21(g,Number(i));
  document.querySelectorAll('.pc21.open20').forEach(o=>{if(o!==c)foSet21(o,false)});openP21=open?c.dataset.id:null;
  if(open){c.querySelector('.pcBody21').innerHTML=pcBody21(x,Number(i),g);segs21()}foSet21(c,open);
}
function pcBody21(x,i,g){
  const parts=x.ingredients?.length?x.ingredients.map(y=>({y,t:Calc1614.portion(y)})):(parts168(x)||[]).map(y=>({y,t:y}));
  const comp=parts.length?'<details class="det21"><summary>Склад страви · '+parts.length+ic20('chev')+'</summary><ul class="ingr21">'+parts.map(({y,t})=>'<li><span>'+esc(y.name)+'</span><b>'+qty(y)+fmt(t.k)+' ккал</b></li>').join('')+'</ul></details>':'';
  const act=(fn,ic,t,cls='')=>'<button type="button" class="ib21 '+cls+'" onclick="'+fn+'">'+ic20(ic)+'<span>'+t+'</span></button>';
  let main='';
  if(g==='fav'){
    const base=Number(x.grams),has=Number.isFinite(base)&&base>0;
    main='<form aria-label="Додати з обраного" class="form21" onsubmit="event.preventDefault();addFav16('+i+',this)">'+(has?'<div class="fl21" data-qty><span class="lb21">'+(unitOf(x)==='ml'?'Об’єм порції, мл':'Вага порції, г')+'</span>'+step21('<input name="amount" type="number" inputmode="decimal" step="any" min="0" required value="'+esc(base)+'" aria-label="Кількість" oninput="previewFav16('+i+',this)">',10)+'</div>':'')+
      mealSel21('name="meal"',guessMeal20())+'<small id="favPreview'+i+'" class="muted" aria-live="polite">'+macros16(sum16([x]))+'</small><button type="submit" class="primary wide cta21">Додати до щоденника</button></form>';
  }else main='<button type="button" class="primary wide cta21" onclick="'+(g==='recent'?'recent21('+i+')':g==='base'?'useCat21('+i+')':'useSaved18('+i+')')+'">'+(g==='recent'?'Додати знову':'Додати до щоденника')+'</button>';
  return main+comp+'<p class="src21">Джерело: '+srcOf21(x)+'</p>'+(g==='fav'?'<div class="two21">'+act("editFood21('fav',"+i+')','edit','Редагувати')+act('remFav21('+i+',this)','trash','Прибрати','danger')+'</div>':g==='mine'||g==='dish'?'<div class="two21">'+act("editFood21('mine',"+i+')','edit','Редагувати')+act('removeSaved14('+i+',this)','trash','Видалити','danger')+'</div>':'');
}
function useCat21(i){calcMode19='saved';foodView='single';recipeIngredient18=null;setTab(6);$('preset').value=String((state.favorites||[]).length+state.foods.length+i);$('preset').onchange({target:$('preset')});showForm21()}
async function removeSaved14(i,b){
  const item=state.foods[i];if(!item||!await ask20('Видалити «'+item.name+'» зі збережених? Записи у щоденнику та в обраному залишаться.'))return;
  gone21(b?.closest?.('.pc21'),()=>{openP21=null;const j=state.foods.indexOf(item);if(j>=0)act(()=>state.foods.splice(j,1))});
}
function remFav21(i,b){
  const item=state.favorites[i];if(!item)return;
  gone21(b.closest('.pc21'),()=>{openP21=null;const j=state.favorites.indexOf(item);if(j<0)return;act(()=>state.favorites.splice(j,1));undo21('Прибрано з обраного: '+item.name,()=>act(()=>state.favorites.splice(j,0,item)))});
}
// Edit of a saved product or a favourite: name, amount and values. Changed numbers → source «вручну» with the earlier one kept.
function editFood21(kind,i){
  const list=kind==='fav'?state.favorites:state.foods,x=list[i];if(!x)return;const per=x.mode==='100',parts=parts168(x),t=sum16([x]),u=unitText(x);
  openSheet21('Редагувати','<form id="ef21" class="form21"><label class="fl21"><span class="lb21">Назва</span><input name="name" required maxlength="100" value="'+esc(x.name)+'"></label>'+
    (per?'':'<label class="fl21"><span class="lb21">'+(u==='мл'?'Об’єм порції, мл':'Вага порції, г')+'</span><input name="grams" type="number" inputmode="decimal" min="0" step="any" value="'+esc(x.grams||'')+'"'+(parts?' disabled':'')+'></label>')+
    '<b class="lb21">'+(per?'КБЖВ на 100 '+u:'КБЖВ за всю порцію')+'</b><div class="nfs21">'+nf21('Калорії, ккал','k','mK21')+nf21('Білки, г','p','mP20')+nf21('Жири, г','f','mF20')+nf21('Вуглеводи, г','c','mC20')+'</div>'+(parts?'<p class="note20">Страва складається з частин: можна змінити лише назву.</p>':'')+'<p class="src21">Джерело: '+srcOf21(x)+'</p><button class="primary wide cta21">Зберегти зміни</button></form>');
  const f=$('ef21'),a=f.elements,shown=Object.fromEntries(nutrientKeys.map(k=>[k,n(t[k])]));for(const k of nutrientKeys){a[k].value=shown[k];a[k].disabled=!!parts}
  f.onsubmit=e=>{
    e.preventDefault();const name=a.name.value.trim();if(!name||list[i]!==x)return;const y={...x,name};
    if(!parts){
      const v=Object.fromEntries(nutrientKeys.map(k=>[k,n(a[k].value)])),g=per?n(x.grams)||100:n(a.grams.value),num=nutrientKeys.some(k=>v[k]!==shown[k]);
      if(num||(!per&&g!==n(x.grams))){
        if(per){Object.assign(y,v);if(x.per100)y.per100=v}
        else{const r=Calc1614.fromForm('portion',g,v);delete y.per100;delete y.per100Auto;Object.assign(y,r);if(g>0)y.grams=g;else delete y.grams}
        if(num)y.source=Source1618.edit(Source1618.of(x));
      }
    }
    act(()=>{list[i]=y});closeSheet21();toast20('Зміни збережено','ok');
  };
}

// ==== Supplements ====
function supps21(){
  const list=state.supp.filter(x=>scheduled(x,date)).sort((a,b)=>a.time.localeCompare(b.time)),done=day().done,k=list.filter(x=>done.includes(x.id)).length,all=list.length,C=2*Math.PI*34;
  const past=date<today(),next=list.find(x=>!done.includes(x.id)),from=from20('supp21',0),frac=all?k/all:0;last20.supp21=frac;
  const part=t=>t<'11:00'?['sunrise','Ранок']:t<'17:00'?['sun','День']:['moon','Вечір'];let last='';
  const rows=list.map(x=>{const on=done.includes(x.id),[ic,name]=part(x.time),h=name===last?'':'<div class="tlH21">'+ic20(ic)+name+'</div>';last=name;const st=on?'Прийнято':due(x)?'':past?'Не відмічено':'Заплановано';
    return h+'<div class="tl21'+(on?' on20':'')+'"><span class="tlT21">'+esc(x.time)+'</span><div class="tlC21"><div class="sTx20"><b>'+esc(x.name)+'</b>'+(x.dose?'<small>'+esc(x.dose)+'</small>':'')+(st?'<small class="tlS21">'+st+'</small>':'')+'<div class="overdue" data-due="'+esc(x.id)+'">'+(due(x)?'Час приймання настав':'')+'</div></div>'+
      '<button type="button" class="tick20'+(on&&ticked20===x.id?' just20':'')+'" role="checkbox" aria-checked="'+on+'" aria-label="Позначити приймання: '+esc(x.name)+'" onclick="tickSupp20(\''+esc(x.id)+'\')"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5.5 12.5l4 4 9-9"/></svg></button></div></div>'}).join('');
  ticked20=null;const add='<button type="button" class="ib21 addS21" onclick="openSupp21()">'+ic20('plus')+'<span>Додати</span></button>';
  return '<div class="head21"><h2>Добавки</h2>'+add+'</div><p class="sub21">'+longDate20(date)+'</p>'+week20View()+
    (all?'<section class="sProg21"><svg viewBox="0 0 80 80" aria-hidden="true" focusable="false"><circle cx="40" cy="40" r="34" fill="none" stroke="var(--track20)" stroke-width="8"/><circle class="sArc20" cx="40" cy="40" r="34" fill="none" stroke="var(--lime20)" stroke-width="8" stroke-linecap="round" stroke-dasharray="'+C.toFixed(2)+'" transform="rotate(-90 40 40)" style="stroke-dashoffset:'+(C*(1-from)).toFixed(2)+'" data-s20="'+(C*(1-frac)).toFixed(2)+'"'+(frac||from?'':' opacity="0"')+'/></svg><div class="sSum20"><b>'+k+' з '+all+'</b><small>'+(date===today()?'прийнято сьогодні':'прийнято за день')+'</small>'+(next?(past?'':'<span>Найближча: <b>'+esc(next.name)+'</b> о '+esc(next.time)+'</span>'):'<span class="sAll20">Усі добавки прийнято</span>')+'</div></section><section class="tls21"><h3>Графік на день</h3>'+rows+'</section>':
      empty21('pill',state.supp.length?'На цей день добавок немає':'Додай першу добавку',state.supp.length?'Обери інший день або зміни графік.':'Вкажи назву, дозування й час — графік з’явиться тут і у щоденнику.',state.supp.length?'':'<button type="button" class="go20b" onclick="openSupp21()">'+ic20('plus')+'<span>Додати добавку</span></button>'))+
    (state.supp.length?'<h3 class="gr21">'+ic20('gear')+'Керування графіком</h3>'+state.supp.map((x,i)=>'<section class="sCard21"><span class="ci20">'+ic20('pill')+'</span><div class="sTx20"><b>'+esc(x.name)+'</b><small>'+esc(x.time)+(x.dose?' · '+esc(x.dose):'')+'</small><small>'+esc(repeatText(x))+' · '+(x.notify===false?'без нагадування':'з нагадуванням')+'</small></div><button type="button" class="ico21" aria-label="Редагувати: '+esc(x.name)+'" onclick="editSupp('+i+')">'+ic20('edit')+'</button><button type="button" class="ico21 danger" aria-label="Видалити: '+esc(x.name)+'" onclick="remSupp21('+i+',this)">'+ic20('trash')+'</button></section>').join(''):'');
}
function openSupp21(id){
  editingSupp=id||null;const ed=state.supp.find(x=>x.id===editingSupp);
  openSheet21(ed?'Редагувати добавку':'Нова добавка','<form id="supp" class="form21"><label class="fl21"><span class="lb21">Назва</span><input name="name" required maxlength="100" placeholder="Креатин" value="'+esc(ed?.name||'')+'"></label><label class="fl21"><span class="lb21">Дозування</span><input name="dose" placeholder="За етикеткою або призначенням" value="'+esc(ed?.dose||'')+'"></label>'+
    '<div class="fl21" id="tq21"><span class="lb21">Час приймання</span><span class="time169"><input name="time" type="time" required aria-label="Час приймання" value="'+esc(ed?.time||'08:00')+'"></span><div class="qq21">'+['08:00','13:00','18:00','21:00'].map(t=>'<button type="button" onclick="$(\'supp\').elements.time.value=\''+t+'\';typed21=true">'+t+'</button>').join('')+'</div></div>'+
    '<div class="fl21"><span class="lb21">Повторення</span><select name="repeat" data-seg data-label="Повторення"><option value="daily"'+(ed?.repeat!=='weekly'?' selected':'')+'>Щодня</option><option value="weekly"'+(ed?.repeat==='weekly'?' selected':'')+'>Вибрані дні</option></select></div>'+
    '<div id="weekDays" class="wd21">'+[1,2,3,4,5,6,0].map(i=>'<label><input class="sr20" type="checkbox" name="weekday" value="'+i+'"'+((ed?.weekdays||[0,1,2,3,4,5,6]).includes(i)?' checked':'')+'><span>'+weekNames[i]+'</span></label>').join('')+'</div>'+
    sw21('Нагадування','name="notify"'+(ed?.notify!==false?' checked':''),'Позначка «Час приймання настав» у застосунку')+'<button class="primary wide cta21">'+(ed?'Зберегти зміни':'Додати')+'</button></form>');
  bind();typed21=false;
}
async function remSupp21(i,b){const x=state.supp[i];if(!x||!await ask20('Видалити «'+x.name+'» із графіка?'))return;gone21(b.closest('.sCard21'),()=>{const j=state.supp.indexOf(x);if(j>=0)removeSupp(j)})}

// ==== Progress ==== Only the data of the diary. Totals: Calc1614.sum; states and balance: balance1617 (Balance1617).
let per21=30,mac21k='p',histAll21=false;const charts21={};
const day21=s=>{const d=dt20(s);return d.getDate()+' '+MONTHS20[d.getMonth()].slice(0,3)},add21=(s,k)=>{const d=dt20(s);d.setDate(d.getDate()+k);return localDate(d)};
const PER21=[[7,'7 днів'],[30,'30 днів'],[90,'90 днів'],[0,'Увесь час']];
function range21(p,end=today()){
  const keys=Object.keys(state.days).filter(k=>{const d=state.days[k];return k<=end&&(d?.food?.length||d?.water>0||Number.isFinite(d?.weight))}).sort();
  let from=p?add21(end,1-p):keys[0]||end;const out=[];
  for(let s=from,i=0;s<=end&&i<3700;s=add21(s,1),i++){const d=state.days[s],food=d?.food||[];out.push({d:s,n:food.length,t:food.length?Calc1614.sum(food):null,b:food.length?balance1617(s):null,g:goalsOn1615(s),w:n(d?.water),kg:Number.isFinite(d?.weight)?d.weight:null})}
  return out;
}
const mean21=(list,f)=>{const v=list.map(f).filter(x=>x!==null&&Number.isFinite(x));return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
// Long periods: days are joined into equal groups; a bar is the average of the days with entries.
function group21(days,val,goal){
  const size=days.length<=31?1:Math.ceil(days.length/26),out=[];
  for(let i=0;i<days.length;i+=size){const c=days.slice(i,i+size),v=mean21(c,val),k=c.filter(x=>x.n).length;out.push({v,g:mean21(c,goal),l:size===1?day21(c[0].d):day21(c[0].d)+' – '+day21(c[c.length-1].d),k,size,days:c})}
  return out;
}
const signed21=v=>(v>0?'+':v<0?'−':'')+big20(Math.abs(v));
function progress21(){
  const days=range21(per21),withFood=days.filter(x=>x.n),g=goalsOn1615(today()),h=head21('Прогрес',{back:["openCabinet163('home')",'Особистий кабінет']});
  const seg='<div class="fchips21 per21" role="group" aria-label="Період">'+PER21.map(([v,t])=>'<button type="button" aria-pressed="'+(per21===v)+'" onclick="per21='+v+';render()">'+t+'</button>').join('')+'</div>';
  return h+seg+weight21(days,g)+kcal21(days,withFood)+macros21(days,withFood)+states21(days)+maint21(days)+table21()+weights21(g);
}
function weight21(days,g){
  const all=Object.entries(state.days).filter(([,v])=>Number.isFinite(v?.weight)).sort().map(([d,v])=>({d,v:v.weight})),last=all[all.length-1],from=days[0]?.d||today();
  const pts=all.filter(x=>x.d>=from&&x.d<=today()),dlt=pts.length>1?pts[pts.length-1].v-pts[0].v:null,target=n(g.target),d=day();
  const form='<form id="weight" class="wForm21" data-free><div class="fl21" data-qty><span class="lb21">Вага за обрану дату, кг</span>'+step21('<input name="weight" type="number" inputmode="decimal" min="0" step="any" required aria-label="Вага, кг" data-base="'+(last?last.v:70)+'" value="'+esc(d.weight??'')+'">',0.1)+'</div><div class="two21"><label class="dateLine20 datePill21">'+ic20('cal')+'<span>'+(date===today()?'Сьогодні':dateShort21(date))+'</span><input type="date" aria-label="Дата зважування" value="'+date+'" onchange="changeDate(this.value)"></label><button class="primary">Зберегти вагу</button></div></form>';
  let goal='';
  if(last&&target>0){const st=all[0].v,left=last.v-target,span=st-target,done=Math.abs(left)<.05||(span!==0&&left/span<0),fr=done?1:span?Math.min(1,Math.max(0,(st-last.v)/span)):0;
    goal='<div class="goal21"><div><span>'+(done?'Ціль досягнуто':'До цілі '+fmt(Math.abs(left))+' кг')+'</span><b>'+Math.round(fr*100)+'%</b></div><div class="bar20 lime21" role="progressbar" aria-label="Прогрес до цільової ваги" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(fr*100)+'"><i data-grow="'+(fr*100).toFixed(1)+'"></i></div><small>Перший запис '+fmt(st)+' кг · ціль '+fmt(target)+' кг</small></div>'}
  if(pts.length>1)charts21.w={type:'line',pts:pts.map(x=>({x:x.d,v:x.v})),goal:target>0?target:null,unit:'кг',label:'Вага'};else delete charts21.w;
  return '<section class="hero21c"><div class="cardHead20"><span class="ci20">'+ic20('scale')+'</span><h3>Вага</h3>'+(dlt===null?'':'<span class="dl21">'+signed21(Calc1614.round1(dlt))+' кг</span>')+'</div>'+
    (last?'<div class="wNow21"><b>'+big20(last.v)+'</b> кг<small>'+(last.d===today()?'сьогодні':longDate20(last.d))+(dlt===null?'':' · зміна за період')+'</small></div>'+goal:'<p class="muted">Запиши свою вагу — тут з’явиться графік і шлях до цілі.</p>')+
    (pts.length>1?'<div class="ch21" data-chart="w"></div>':last?'<p class="muted">Для графіка потрібно щонайменше два зважування за період.</p>':'')+form+'</section>';
}
const legend21=items=>'<div class="leg21">'+items.map(([c,t])=>'<span><i class="'+c+'"></i>'+t+'</span>').join('')+'</div>';
function kcal21(days,withFood){
  if(!withFood.length)return empty21('chart','Даних за цей період немає','Записуй їжу у щоденнику — тут з’являться калорії, БЖВ і виконання цілей.','<button type="button" class="go20b" onclick="setTab(0)">'+ic20('diary')+'<span>Відкрити щоденник</span></button>');
  const avg=mean21(withFood,x=>x.t.k),bars=group21(days,x=>x.t?x.t.k:null,x=>n(x.g.k)>0?x.g.k:null);
  charts21.k={type:'bar',bars,unit:'ккал',cls:b=>b.v!==null&&b.g&&Balance1617.judge(b.v,b.g,Balance1617.T.KCAL,true).state==='over'?'bOver21':'bLime21',label:'Калорії'};
  return '<section><div class="cardHead20"><span class="ci20">'+ic20('flame')+'</span><h3>Калорії</h3></div><div class="wNow21"><b>'+big20(Math.round(avg))+'</b> ккал<small>у середньому за день · днів із записами: '+withFood.length+'</small></div><div class="ch21" data-chart="k"></div>'+legend21([['bLime21','До цілі та в межах'],['bOver21','Перевищення'],['gLine21','Ціль']])+(bars[0].size>1?'<p class="note20">Стовпчик — середнє за '+bars[0].size+' дн.</p>':'')+'</section>';
}
const MACN21={p:['Білки','mP20'],f:['Жири','mF20'],c:['Вуглеводи','mC20']};
function macros21(days,withFood){
  if(!withFood.length)return '';const k=mac21k;
  charts21.m={type:'bar',bars:group21(days,x=>x.t?x.t[k]:null,x=>n(x.g[k])>0?x.g[k]:null),unit:'г',cls:()=>'b'+k+'21',label:MACN21[k][0]};
  const tiles=['p','f','c'].map(q=>{const a=mean21(withFood,x=>x.t[q]),gl=mean21(withFood,x=>n(x.g[q])),w=gl>0?Math.min(100,a/gl*100):0;return '<button type="button" class="'+MACN21[q][1]+'" aria-pressed="'+(q===k)+'" onclick="mac21k=\''+q+'\';render()"><span class="lbl20"><i></i>'+MACN21[q][0]+'</span><b>'+big20(a)+' г</b><small>'+(gl>0?'ціль '+big20(gl)+' г':'без цілі')+'</small><span class="bar20"><i data-grow="'+w.toFixed(1)+'"></i></span></button>'}).join('');
  return '<section><div class="cardHead20"><span class="ci20">'+ic20('chart')+'</span><h3>Білки, жири, вуглеводи</h3></div><p class="muted">Середнє за день. Обери показник, щоб побачити динаміку.</p><div class="mt21">'+tiles+'</div><div class="ch21" data-chart="m"></div>'+legend21([['b'+k+'21',MACN21[k][0]],['gLine21','Ціль']])+'</section>';
}
// Finished days with entries: «У межах», «Нижче», «Перевищення» — the states of Balance1617.
function states21(days){
  const T=TXT1617,fin=days.filter(x=>x.b&&x.d<today()&&['within','over','under'].includes(x.b.state));if(!fin.length)return '';
  const c={within:0,over:0,under:0};fin.forEach(x=>c[x.b.state]++);const cells=days.slice(-35);
  return '<section><div class="cardHead20"><span class="ci20">'+ic20('target')+'</span><h3>Виконання цілі</h3></div><div class="wNow21"><b>'+c.within+'</b> з '+fin.length+' днів<small>у межах цілі за калоріями · без сьогоднішнього дня</small></div>'+
    '<div class="sbar21" aria-hidden="true">'+['within','over','under'].map(s=>c[s]?'<i class="s-'+s+'" style="flex:'+c[s]+'"></i>':'').join('')+'</div><div class="stL21">'+['within','over','under'].map(s=>'<span><i class="s-'+s+'">'+SIGN1617[s]+'</i>'+T[s]+'<b>'+c[s]+'</b></span>').join('')+'</div>'+
    '<div class="cells21" aria-hidden="true">'+cells.map(x=>{const s=x.b&&x.d<today()&&c[x.b.state]!==undefined?x.b.state:'';return '<span class="s-'+(s||'none')+'"><small>'+dt20(x.d).getDate()+'</small>'+(s?SIGN1617[s]:'')+'</span>'}).join('')+'</div></section>';
}
function maint21(days){
  const list=days.filter(x=>x.d<today()&&x.b?.maintenance),T=TXT1617,head='<section><div class="cardHead20"><span class="ci20">'+ic20('bolt')+'</span><h3>Дефіцит і профіцит</h3></div>';
  if(!list.length)return days.some(x=>x.n)?head+'<p class="muted">Показуємо відносно підтримання для завершених днів, коли цілі застосовано з профілю. Поки що таких днів у цьому періоді немає.</p>'+(state.profile?'':'<button type="button" class="go20b" onclick="openCabinet163(\'profile\')">'+ic20('user')+'<span>Заповнити профіль</span></button>')+'</section>':'';
  const sum=list.reduce((a,x)=>a+x.b.maintenance.diff,0),r=Calc1614.roundStep(Math.abs(sum),10);
  charts21.d={type:'div',bars:group21(days,x=>x.d<today()&&x.b?.maintenance?x.b.maintenance.diff:null,()=>null),unit:'ккал',label:'Різниця з підтриманням',cls:b=>b.v>0?'bOver21':'bDef21'};
  return head+'<div class="wNow21"><b>≈ '+(r?signed21(sum<0?-r:r):'0')+'</b> ккал<small>'+(r?(sum<0?T.deficit:T.surplus)+' '+T.vsMaintenance:T.even)+' · днів: '+list.length+'</small></div><div class="ch21" data-chart="d"></div>'+legend21([['bDef21',T.deficit],['bOver21',T.surplus]])+'<p class="note20">Орієнтовно: різниця між з’їденим і добовою витратою з профілю.</p></section>';
}
// Weekly and monthly analytics; the same numbers as text for every chart.
function table21(){
  const t=today(),mon=weekStart20(t),W=range21(0).filter(x=>x.n||x.w||x.kg!==null);if(!W.length)return '';
  const cols=[['Цей тиждень',x=>x.d>=mon],['Минулий',x=>x.d>=add21(mon,-7)&&x.d<mon],['30 днів',x=>x.d>add21(t,-30)]].map(([name,f])=>[name,W.filter(f)]);
  const cell=(l,f,u)=>{const v=mean21(l,f);return v===null?'—':big20(Calc1614.round1(v))+(u?' '+u:'')};
  const rows=[['Калорії',l=>{const v=mean21(l,x=>x.t?x.t.k:null);return v===null?'—':big20(Math.round(v))}],['Білки, г',l=>cell(l,x=>x.t?x.t.p:null)],['Жири, г',l=>cell(l,x=>x.t?x.t.f:null)],['Вуглеводи, г',l=>cell(l,x=>x.t?x.t.c:null)],['Вода, мл',l=>{const v=mean21(l,x=>x.w>0?x.w:null);return v===null?'—':big20(Math.round(v))}],['Вага, зміна, кг',l=>{const w=l.filter(x=>x.kg!==null);return w.length>1?signed21(Calc1614.round1(w[w.length-1].kg-w[0].kg)):'—'}],['Днів із записами',l=>String(l.filter(x=>x.n).length)]];
  const P=range21(per21).filter(x=>x.n).reverse();
  return '<section><div class="cardHead20"><span class="ci20">'+ic20('cal')+'</span><h3>Тижні та місяць</h3></div><div class="tw21"><table><thead><tr><th scope="col">На день</th>'+cols.map(c=>'<th scope="col">'+c[0]+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([n0,f])=>'<tr><th scope="row">'+n0+'</th>'+cols.map(c=>'<td>'+f(c[1])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+
    (P.length?'<details class="det21"><summary>Дані за днями'+ic20('chev')+'</summary><div class="tw21"><table><thead><tr><th scope="col">Дата</th><th scope="col">ккал</th><th scope="col">Б</th><th scope="col">Ж</th><th scope="col">В</th></tr></thead><tbody>'+P.slice(0,92).map(x=>'<tr><th scope="row">'+day21(x.d)+'</th><td>'+big20(Math.round(x.t.k))+'</td><td>'+fmt(x.t.p)+'</td><td>'+fmt(x.t.f)+'</td><td>'+fmt(x.t.c)+'</td></tr>').join('')+'</tbody></table></div></details>':'')+'</section>';
}
function weights21(){
  const all=Object.entries(state.days).filter(([,v])=>Number.isFinite(v?.weight)).sort().reverse();if(!all.length)return '';const show=histAll21?all:all.slice(0,8);
  return '<section class="hist21"><h3>Історія зважувань</h3>'+show.map(([k,v],i)=>{const p=all[i+1]?.[1].weight,d=p===undefined?null:Calc1614.round1(v.weight-p);return '<button type="button" class="li21" onclick="changeDate(\''+k+'\');$(\'weight\').scrollIntoView({block:\'center\'})" aria-label="Змінити: '+longDate20(k)+', '+v.weight+' кг"><span class="liTx21"><b>'+big20(v.weight)+' кг</b><small>'+longDate20(k)+'</small></span><span class="dl21">'+(d===null?'':d===0?'без змін':signed21(d)+' кг')+'</span>'+ic20('go')+'</button>'}).join('')+
    (all.length>8?'<button type="button" class="gate21" onclick="histAll21=!histAll21;render()">'+(histAll21?'Згорнути':'Показати всі · '+all.length)+'</button>':'')+'</section>';
}
// ---- Charts: SVG drawn to the real width of the card. Tap, drag or arrow keys show the value of a point.
const nice21=(lo,hi,k)=>{const raw=(hi-lo)/k||1,p=Math.pow(10,Math.floor(Math.log10(raw))),m=[1,2,2.5,5,10].find(x=>x*p>=raw)*p,out=[];for(let v=Math.ceil(lo/m-1e-9)*m;v<=hi+m*1e-6;v+=m)out.push(Number(v.toFixed(6)));return out};
const sel21={};
function draw21(box,anim){
  const id=box.dataset.chart,c=charts21[id],W=Math.round(box.clientWidth);if(!c||!W){if(!c)box.remove();return}
  const H=190,L=38,R=10,Tp=16,B=24,pw=W-L-R,ph=H-Tp-B,line=c.type==='line',list=line?c.pts:c.bars,vals=list.map(x=>x.v).filter(v=>v!==null),goals=line?(c.goal?[c.goal]:[]):list.map(x=>x.g).filter(Boolean);
  let lo=line?Math.min(...vals,...goals):Math.min(0,...vals),hi=Math.max(...vals,...goals,line?-1e9:0);if(line){const pad=Math.max(.5,(hi-lo)*.12);lo-=pad;hi+=pad}else{hi*=1.06;lo*=1.06;if(hi===lo)hi=1}
  const ticks=nice21(lo,hi,3).filter(v=>v>=lo&&v<=hi),y=v=>Tp+(hi-v)/(hi-lo)*ph,num=list.length;
  const t0=line?dt20(list[0].x).getTime():0,t1=line?dt20(list[num-1].x).getTime():0,x=i=>line?L+(t1>t0?(dt20(list[i].x).getTime()-t0)/(t1-t0):.5)*pw:L+(i+.5)*pw/num;
  const lab=i=>line?day21(list[i].x):list[i].l.split(' – ')[0];
  let s='<g class="grid21">'+ticks.map(v=>'<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y(v).toFixed(1)+'" y2="'+y(v).toFixed(1)+'"'+(v===0&&!line?' class="zero21"':'')+'/><text x="'+(L-6)+'" y="'+(y(v)+4).toFixed(1)+'" text-anchor="end">'+(Math.abs(v)>=10000?fmt(v/1000)+'т':big20(v).replace('-','−'))+'</text>').join('')+'</g>';
  const xi=[...new Set([0,Math.floor((num-1)/2),num-1])];s+='<g class="xl21">'+xi.map((i,k)=>'<text x="'+(xi.length===1?x(i):k===0?L:k===xi.length-1?W-R:x(i)).toFixed(1)+'" y="'+(H-6)+'" text-anchor="'+(xi.length===1?'middle':k===0?'start':k===xi.length-1?'end':'middle')+'">'+lab(i)+'</text>').join('')+'</g>';
  if(line){
    const P=list.map((p,i)=>x(i).toFixed(1)+' '+y(p.v).toFixed(1)),d='M'+P.join('L');
    s+='<defs><linearGradient id="ga21" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--lime20)" stop-opacity=".28"/><stop offset="1" stop-color="var(--lime20)" stop-opacity="0"/></linearGradient></defs><path class="area21" d="'+d+'L'+x(num-1).toFixed(1)+' '+(Tp+ph)+'L'+x(0).toFixed(1)+' '+(Tp+ph)+'Z" fill="url(#ga21)"/>';
    if(c.goal)s+='<line class="gl21" x1="'+L+'" x2="'+(W-R)+'" y1="'+y(c.goal).toFixed(1)+'" y2="'+y(c.goal).toFixed(1)+'"/><text class="glT21" x="'+(L+4)+'" y="'+(y(c.goal)-5).toFixed(1)+'">Ціль '+fmt(c.goal)+'</text>';
    s+='<path class="ln21" d="'+d+'" pathLength="1"/>'+(num<=20?list.map((p,i)=>'<circle class="pt21" cx="'+x(i).toFixed(1)+'" cy="'+y(p.v).toFixed(1)+'" r="3"/>').join(''):'')+'<circle class="dot21" cx="'+x(num-1).toFixed(1)+'" cy="'+y(list[num-1].v).toFixed(1)+'" r="5"/>';
  }else{
    const bw=Math.max(2,Math.min(22,pw/num-Math.max(2,pw/num*.28))),z=y(0);
    s+=list.map((b,i)=>{if(b.v===null)return '';const y1=y(b.v),h=Math.abs(z-y1),r=Math.min(4,bw/2,h),a=x(i)-bw/2,up=b.v>=0,q=up?1:-1;if(h<.5)return '';
      return '<path class="br21 '+c.cls(b)+(up?'':' neg21')+'" style="--i:'+i+'" d="M'+a.toFixed(1)+' '+z.toFixed(1)+'V'+(y1+r*q).toFixed(1)+'Q'+a.toFixed(1)+' '+y1.toFixed(1)+' '+(a+r).toFixed(1)+' '+y1.toFixed(1)+'H'+(a+bw-r).toFixed(1)+'Q'+(a+bw).toFixed(1)+' '+y1.toFixed(1)+' '+(a+bw).toFixed(1)+' '+(y1+r*q).toFixed(1)+'V'+z.toFixed(1)+'Z"/>'}).join('');
    let d='',on=false;list.forEach((b,i)=>{if(!b.g){on=false;return}const a=(L+i*pw/num).toFixed(1),e=(L+(i+1)*pw/num).toFixed(1),yy=y(b.g).toFixed(1);d+=(on?'L':'M')+a+' '+yy+'L'+e+' '+yy;on=true});if(d)s+='<path class="gl21" d="'+d+'"/>';
  }
  const last=list.map((b,i)=>b.v!==null?i:-1).filter(i=>i>=0).pop(),mm=vals.length?big20(Calc1614.round1(Math.min(...vals)))+' – '+big20(Calc1614.round1(Math.max(...vals)))+' '+c.unit:'';
  box.innerHTML='<svg width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'" role="img" tabindex="0" aria-label="'+c.label+': від і до '+mm+'. Стрілками вліво й вправо можна переглянути значення."'+(anim?' class="an21c"':'')+'>'+s+'<g class="cur21" hidden><line y1="'+Tp+'" y2="'+(Tp+ph)+'"/><circle r="5.5"/></g></svg><div class="tip21" role="status" hidden></div>';
  const svg=box.firstChild,cur=svg.querySelector('.cur21'),tip=box.lastChild,ok=list.map((b,i)=>b.v!==null?i:-1).filter(i=>i>=0);
  const show=i=>{
    sel21[id]=i;const b=list[i],X=x(i),Y=y(b.v);cur.removeAttribute('hidden');cur.firstChild.setAttribute('x1',X);cur.firstChild.setAttribute('x2',X);cur.lastChild.setAttribute('cx',X);cur.lastChild.setAttribute('cy',Y);
    const g=line?c.goal:b.g,v=c.type==='div'?signed21(Calc1614.roundStep(b.v,10)):big20(Calc1614.round1(b.v));
    tip.innerHTML='<small>'+(line?longDate20(b.x):b.size>1?b.l+' · середнє':longDate20(b.days[0].d))+'</small><b>'+v+' '+c.unit+'</b>'+(g?'<small>ціль '+big20(Calc1614.round1(g))+' '+c.unit+'</small>':'');
    tip.hidden=false;const tw=tip.offsetWidth;tip.style.left=Math.min(W-tw,Math.max(0,X-tw/2))+'px';
  };
  const near=e=>{const px=e.clientX-svg.getBoundingClientRect().left;return ok.reduce((a,b)=>Math.abs(x(b)-px)<Math.abs(x(a)-px)?b:a)};
  if(!ok.length)return;
  svg.onpointerdown=svg.onpointermove=e=>{if(e.type==='pointermove'&&e.pointerType!=='mouse'&&!e.buttons&&!e.pressure)return;show(near(e))};
  svg.onpointerleave=e=>{if(e.pointerType==='mouse'){cur.setAttribute('hidden','');tip.hidden=true}};
  svg.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(!d)return;e.preventDefault();const k=ok.indexOf(sel21[id]);show(ok[k<0?ok.length-1:Math.min(ok.length-1,Math.max(0,k+d))])};
}
let chartKey21='';
function charts21draw(){
  const boxes=document.querySelectorAll('.ch21');if(!boxes.length){chartKey21='';return}
  const key=per21+mac21k+state.days[date]?.weight,anim=key!==chartKey21&&!reduce20();chartKey21=key;boxes.forEach(b=>draw21(b,anim));
}
let resize21=0;addEventListener('resize',()=>{clearTimeout(resize21);resize21=setTimeout(()=>document.querySelectorAll('.ch21').forEach(b=>draw21(b,false)),120)});

// ==== Cabinet ====
const name21=()=>{const p=state.profile;return p&&typeof p==='object'&&typeof p.name==='string'?p.name.trim():''};
const ini21=()=>name21().split(/\s+/).map(w=>w[0]||'').join('').slice(0,2).toUpperCase();
const BACK21=["openCabinet163('home')",'Особистий кабінет'];
function cabinet21(){
  if(cabinetPage163==='progress')return progress21();
  if(cabinetPage163==='goals')return goals21();
  if(cabinetPage163==='profile')return profilePage1615();
  if(cabinetPage163==='data')return data21();
  return cabHome21();
}
const row21=(icon,title,hint,go)=>'<button type="button" class="row21" onclick="'+go+'"><span class="ci20">'+ic20(icon)+'</span><span class="fT20"><b>'+title+'</b><small>'+esc(hint)+'</small></span>'+ic20('go')+'</button>';
function cabHome21(){
  const p=state.profile&&typeof state.profile==='object'?state.profile:null,g=goalsOn1615(today()),d=today(),b=balance1617(d),t=Calc1614.sum(state.days[d]?.food||[]),age=p?Norms1615.ageOn(p,d):NaN;
  const all=Object.entries(state.days).filter(([,v])=>Number.isFinite(v?.weight)).sort(),last=all[all.length-1]?.[1].weight,pc=n(g.k)>0?Math.min(100,t.k/g.k*100):0,rest=n(g.k)-t.k;
  const tile=(ic,v,u,l)=>'<div class="tile21">'+ic20(ic)+'<b>'+(v===null?'—':v)+(v===null?'':'<small> '+u+'</small>')+'</b><span>'+l+'</span></div>',num=v=>Number.isFinite(v)&&v>0?fmt(v):null;
  return '<div class="cabTop21"><span class="av20 big21a" aria-hidden="true">'+(ini21()?esc(ini21()):ic20('user'))+'</span><h2>'+(name21()?esc(name21()):'Особистий кабінет')+'</h2><p>'+(p&&GOAL_NAMES1615[p.goal]?'Ціль: '+GOAL_NAMES1615[p.goal]:'Заповни профіль, щоб розрахувати норми')+'</p><button type="button" class="ib21" onclick="openCabinet163(\'profile\')">'+ic20('edit')+'<span>'+(p?'Редагувати профіль':'Заповнити профіль')+'</span></button></div>'+
    '<div class="tiles21">'+tile('scale',num(last??p?.weight),'кг','Вага')+tile('ruler',num(p?.height),'см','Зріст')+tile('cake',num(age),'р.','Вік')+tile('target',num(p?.target??g.target),'кг','Цільова вага')+'</div>'+
    '<section class="today1617"><div class="cardHead20"><span class="ci20">'+ic20('flame')+'</span><h3>Сьогодні</h3></div><p><b>'+big20(t.k)+'</b> / '+big20(g.k)+' ккал'+(b.state==='empty'||!(n(g.k)>0)?'':'<span>'+(rest>=0?'Залишилось '+big20(rest):'Перевищення '+big20(-rest))+' ккал</span>')+'</p><div class="bar20 lime21"><i data-grow="'+pc.toFixed(1)+'"></i></div>'+(b.state==='empty'||b.k.state!=='left'?stateLine1617(b):'')+
      '<div class="norm21"><span class="mP20"><i></i>Б '+big20(g.p)+' г</span><span class="mF20"><i></i>Ж '+big20(g.f)+' г</span><span class="mC20"><i></i>В '+big20(g.c)+' г</span><span class="mW21"><i></i>'+big20(g.w)+' мл</span></div><small class="muted">Добові норми на сьогодні</small></section>'+
    '<section class="rows21g">'+row21('chart','Прогрес',last?'Остання вага '+fmt(last)+' кг':'Графіки ваги, калорій і БЖВ',"openCabinet163('progress')")+row21('user','Профіль',profileHint1615(),"openCabinet163('profile')")+row21('target','Щоденні цілі',g.k+' ккал · '+g.w+' мл · '+g.target+' кг',"openCabinet163('goals')")+row21('box','Мої дані','Резервна копія, імпорт, скидання',"openCabinet163('data')")+row21('gear','Налаштування','Тема, мова, оновлення','setTab(4)')+'</section>';
}
function profileForm1615(p,first){
  p=p&&typeof p==='object'?p:{};const a0=Norms1615.ageOn(p,today()),age=p.birthDate?'':Number.isFinite(a0)?a0:'';
  const num=(label,name,val,x='')=>'<label class="fl21"><span class="lb21">'+label+'</span><input name="'+name+'" type="number" inputmode="decimal" step="any" value="'+esc(val??'')+'"'+x+'></label>';
  const opt=(v,t,sel)=>'<option value="'+v+'"'+(String(sel)===String(v)?' selected':'')+'>'+esc(t)+'</option>';
  return '<form id="profile1615" class="form21" novalidate><section class="fs21"><label class="fl21"><span class="lb21">Ім’я (необов’язково)</span><input name="name" maxlength="40" autocomplete="given-name" value="'+esc(typeof p.name==='string'?p.name:'')+'"></label>'+
    '<div class="fl21"><span class="lb21">Стать</span><select name="sex" data-seg data-skip data-label="Стать">'+opt('','Обери',p.sex??'')+opt('f','Жіноча',p.sex)+opt('m','Чоловіча',p.sex)+'</select></div>'+
    '<label class="fl21"><span class="lb21">Дата народження</span><input name="birthDate" type="date" max="'+today()+'" value="'+esc(p.birthDate||'')+'"></label>'+num('Або вік, років','age',age,' inputmode="numeric" step="1"')+'<p class="note20">Не хочеш вказувати дату народження — вкажи лише вік.</p></section>'+
    '<section class="fs21"><div class="two21">'+num('Зріст, см','height',p.height)+num('Поточна вага, кг','weight',p.weight)+'</div>'+num('Цільова вага, кг (необов’язково)','target',p.target)+
    '<label class="fl21"><span class="lb21">Рівень активності</span><select name="activity">'+opt('','Обери',p.activity??'')+ACTIVITY1615.map(([v,t])=>opt(v,t,p.activity)).join('')+'</select></label></section>'+
    '<section class="fs21"><div class="fl21"><span class="lb21">Ціль</span><select name="goal" data-seg="grid21" data-skip data-label="Ціль">'+opt('','Обери',p.goal??'')+Object.entries(GOAL_NAMES1615).map(([v,t])=>opt(v,t,p.goal)).join('')+'</select></div><p class="note20" id="teen1615" hidden>'+TEEN1615+'</p></section>'+
    '<p class="overdue err21" id="profileMsg1615" role="status" hidden></p><button class="primary wide cta21">Зберегти профіль</button>'+(first?'<button type="button" class="wide" onclick="skip1615()">Пропустити, налаштую пізніше</button>':'')+'</form>';
}
function profilePage1615(){
  const p=state.profile&&typeof state.profile==='object'?state.profile:null;let norms='';
  if(p){
    const r=Norms1615.calc(p,today());
    if(r.status==='child')norms='<section class="fs21"><h3>Норми</h3><p class="overdue">'+CHILD1615+'</p></section>';
    else if(r.status==='invalid')norms='<section class="fs21"><h3>Норми</h3><p class="overdue">'+esc(r.errors.map(x=>ERRORS1615[x]).join(' '))+'</p></section>';
    else norms='<section class="fs21 norms21"><h3>Розрахунок за профілем</h3><div class="wNow21"><b>'+big20(r.goals.k)+'</b> ккал<small>Ціль: '+GOAL_NAMES1615[p.goal]+'</small></div><div class="norm21"><span class="mP20"><i></i>Б '+r.goals.p+' г</span><span class="mF20"><i></i>Ж '+r.goals.f+' г</span><span class="mC20"><i></i>В '+r.goals.c+' г</span><span class="mW21"><i></i>'+big20(r.goals.w)+' мл</span></div>'+
      '<p class="muted">Базовий обмін ≈ '+big20(Calc1614.roundStep(r.bmr,10))+' ккал · Витрата за добу ≈ '+big20(Calc1614.roundStep(r.tdee,10))+' ккал</p>'+(r.teen?'<p class="muted">'+TEEN1615+'</p>':'')+warnings1615(r)+
      (normsDiffer1615(r)?'<button type="button" class="primary wide" onclick="offerNorms1615()">Застосувати ці норми</button>':'<p class="okLine21">'+ic20('check')+'Ці норми вже застосовано.</p>')+'<p class="note20">'+NOTE1615+'</p></section>';
  }
  return head21('Профіль',{back:BACK21})+(p?norms:'<section class="fs21"><h3>Заповни профіль</h3><p class="muted">Вкажи стать, вік, зріст, вагу, активність і ціль — PROTOCOL розрахує орієнтовні норми калорій, БЖВ і води.</p></section>')+profileForm1615(p,false);
}
function goals21(){
  const g=goalsOn1615(today()),f=(l,k,c,ic='')=>'<label class="nf21 '+c+'"><span class="lbl20"><i></i>'+l+'</span><input name="'+k+'" type="number" inputmode="decimal" min="0" step="any" required value="'+esc(g[k])+'"></label>';
  return head21('Щоденні цілі',{back:BACK21,sub:'Нові цілі діють із сьогоднішнього дня. Минулі дні не зміняться.'})+'<form id="goals" class="form21" oninput="goalSum21()"><section class="fs21"><div class="nfs21">'+f('Калорії, ккал','k','mK21')+f('Білки, г','p','mP20')+f('Жири, г','f','mF20')+f('Вуглеводи, г','c','mC20')+'</div><p class="muted" id="gs21" aria-live="polite"></p></section><section class="fs21"><div class="nfs21">'+f('Вода, мл','w','mW21')+f('Цільова вага, кг','target','mT21')+'</div></section><button class="primary wide cta21">Зберегти</button></form>'+
    (recordOn1615(today())?.source==='profile'?'<p class="note20">'+NOTE1615+'</p>':'');
}
function goalSum21(){const f=$('goals'),el=$('gs21');if(!f||!el)return;const v=Object.fromEntries(Norms1615.GOAL_KEYS.map(k=>[k,n(f.elements[k].value)]));el.textContent='Білки, жири й вуглеводи разом дають '+big20(Norms1615.kcalOf(v))+' ккал.'}
function data21(){
  const D=Object.values(state.days),k=D.filter(d=>d?.food?.length).length,r=D.reduce((a,d)=>a+(d?.food?.length||0),0),tile=(v,l)=>'<div class="tile21"><b>'+big20(v)+'</b><span>'+l+'</span></div>';
  return head21('Мої дані',{back:BACK21})+'<div class="tiles21 three21">'+tile(k,'днів')+tile(r,'записів')+tile(state.foods.length+(state.favorites||[]).length,'збережено')+'</div>'+
    '<section class="fs21"><h3>Резервна копія</h3><p class="muted">Записи зберігаються на цьому пристрої. Зроби резервну копію перед очищенням даних браузера.</p><button type="button" class="primary wide ib21" onclick="backup()">'+ic20('up')+'<span>Експортувати дані</span></button><label class="fileBtn21">'+ic20('down')+'<span>Імпортувати резервну копію</span><input id="import" type="file" accept=".json,application/json" aria-label="Імпортувати резервну копію"></label></section>'+
    '<section class="fs21"><h3>Робоча версія PROTOCOL</h3><p class="muted">Дані копіюються лише в один бік: з робочої версії сюди. Робоча версія не змінюється.</p><button type="button" class="wide ib21 copy20" onclick="copyProd20()">'+ic20('copy')+'<span>Скопіювати дані з робочої версії</span></button></section>'+
    '<details class="det21 fs21 dng21"><summary>Повне скидання'+ic20('chev')+'</summary><p class="muted">Видаляє всю історію, власні продукти, добавки та повертає початкові цілі. Вбудована база залишається.</p><button type="button" class="wide ib21 dangerBtn21" onclick="resetAll()">'+ic20('trash')+'<span>Скинути всі дані</span></button></details>';
}

// ==== Settings ====
function settings21(){
  const item=(ic,title,hint,ctl)=>'<div class="set21"><span class="ci20">'+ic20(ic)+'</span><div class="fT20"><b>'+title+'</b>'+(hint?'<small>'+hint+'</small>':'')+'</div>'+ctl+'</div>',grp=(t,h)=>'<h3 class="gr21">'+t+'</h3><section class="grp21">'+h+'</section>';
  return head21('Налаштування')+grp('Вигляд',item('theme','Тема','','')+'<select id="theme163" data-free data-seg data-label="Тема" onchange="applyTheme163(this.value,true)"><option value="dark">Темна</option><option value="light">Світла</option><option value="system">Як на пристрої</option></select>')+
    grp('Мова',item('globe','Мова інтерфейсу','','<strong lang="uk">Українська</strong>')+item('mic','Мова диктування','Для голосового введення їжі','')+'<select id="speech163" data-free data-seg data-label="Мова диктування" onchange="saveSpeech163(this.value)"><option value="uk-UA">Українська</option><option value="ru-RU">Російська</option></select>')+
    grp('ШІ та сервер',item('lock','Ключ доступу до сервера',pushCredential()?'Збережено на цьому пристрої':'Не збережено · застосунок запитає його перед запитом до ШІ','')+'<div class="inl21 key21"><input id="pushToken" data-free type="password" autocomplete="off" placeholder="ADMIN_TOKEN" aria-label="Ключ доступу до сервера"><button type="button" onclick="saveKey21()">Зберегти</button></div>'+(pushCredential()?'<button type="button" class="gate21 danger" onclick="dropKey21()">'+ic20('trash')+'<span>Видалити збережений ключ</span></button>':''))+
    grp('Нагадування',item('bell','Серверні нагадування','Вимкнено в тестовій версії α, щоб не змінити нагадування робочої версії. Позначки «Час приймання настав» працюють у застосунку.',''))+
    grp('Дані',row21('user','Профіль','Ім’я, параметри та ціль',"setTab(3);openCabinet163('profile')")+row21('target','Щоденні цілі','Калорії, БЖВ, вода',"setTab(3);openCabinet163('goals')")+row21('box','Мої дані','Експорт, імпорт, скидання',"setTab(3);openCabinet163('data')"))+
    grp('Про застосунок',item('info','PROTOCOL α','Версія '+ALPHA20.version,'')+'<div id="updBox21">'+updRow21()+'</div>');
}
function saveKey21(){const v=$('pushToken').value.trim();if(!v)return alert('Встав ключ у поле.');storePush(v,false);render();toast20('Ключ збережено на цьому пристрої','ok')}
async function dropKey21(){if(!await ask20('Видалити збережений ключ із цього пристрою?'))return;storePush('',false);render();toast20('Ключ видалено','ok')}

// ==== PWA update ==== The new version is downloaded in the background and waits. The page is reloaded only after «Оновити».
let swReg21=null,swNew21=null,swAsked21=false,swLast21=0,upd21={st:'idle',v:'',at:0};
function updRow21(){
  const t={idle:'Перевіряється під час запуску та повернення до застосунку',check:'Перевіряємо…',last:'У тебе остання версія',ready:'Доступна нова версія'+(upd21.v?' '+upd21.v:''),load:'Завантажуємо нову версію…',off:'Не вдалося перевірити. Потрібен інтернет.',fail:'Оновлення ще публікується. Спробуй за кілька хвилин.',none:'Браузер не підтримує оновлення застосунку'}[upd21.st],ready=upd21.st==='ready';
  return '<div class="set21"><span class="ci20'+(upd21.st==='check'||upd21.st==='load'?' spin21':'')+'">'+ic20(upd21.st==='last'?'check':'refresh')+'</span><div class="fT20"><b>Оновлення</b><small role="status" id="updTx21">'+esc(t)+'</small></div></div><button type="button" class="wide ib21'+(ready?' primary':'')+'" id="updBtn21" onclick="'+(ready?'applyUpd21()':'checkUpd21(true)')+'"'+(['check','load'].includes(upd21.st)?' disabled':'')+'><span>'+(ready?'Оновити':'Перевірити оновлення')+'</span></button>';
}
function setUpd21(st,v){upd21={st,v:v??upd21.v};if($('updBox21'))$('updBox21').innerHTML=updRow21();if(st==='ready')banner21()}
function banner21(){
  let b=$('upd21');if(!b){b=document.createElement('div');b.id='upd21';b.setAttribute('role','status');document.body.append(b)}
  b.innerHTML='<span class="ci20">'+ic20('refresh')+'</span><span class="fT20"><b>Доступна нова версія</b><small>'+(upd21.v?esc(upd21.v)+' · ':'')+'дані збережуться</small></span><button type="button" class="primary" onclick="applyUpd21()">Оновити</button><button type="button" class="ico21" aria-label="Пізніше" onclick="$(\'upd21\').classList.remove(\'in20\')">'+ic20('x')+'</button>';
  void b.offsetHeight;b.classList.add('in20');
}
function askVer21(w){return new Promise(r=>{try{const c=new MessageChannel();c.port1.onmessage=e=>r(String(e.data||''));w.postMessage({type:'VERSION'},[c.port2])}catch{r('')}setTimeout(()=>r(''),1500)})}
async function ready21sw(w){swNew21=w;const v=await askVer21(w);if(swNew21===w)setUpd21('ready',v)}
function follow21(w){
  if(!w)return;if(upd21.st==='check')setUpd21('load');
  w.addEventListener('statechange',()=>{if(w.state==='installed'){if(navigator.serviceWorker.controller)ready21sw(w)}else if(w.state==='redundant'&&w!==swNew21&&upd21.st==='load')setUpd21('fail');else if(w.state==='activated'&&upd21.st==='load')setUpd21('last')});
}
async function swInit21(){
  if(!('serviceWorker'in navigator)){upd21.st='none';return}
  let had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(swAsked21){location.reload();return}
    if(had){swNew21=null;askVer21(navigator.serviceWorker.controller).then(v=>{if(v&&v!==ALPHA20.version)setUpd21('ready',v)})}had=true; // another window has updated: this one only offers a reload
  });
  try{swReg21=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})}catch{return}if(!swReg21)return;
  swReg21.addEventListener('updatefound',()=>follow21(swReg21.installing));
  if(swReg21.waiting&&navigator.serviceWorker.controller)ready21sw(swReg21.waiting);else checkUpd21();
}
async function checkUpd21(byUser){
  if(!swReg21){if(byUser)setUpd21('serviceWorker'in navigator?'off':'none');return}
  if(upd21.st==='ready'||upd21.st==='load')return;if(!byUser&&Date.now()-swLast21<15000)return;swLast21=Date.now();
  if(navigator.onLine===false){if(byUser)setUpd21('off');return}
  if(byUser)setUpd21('check');
  try{await swReg21.update()}catch{if(byUser)setUpd21(navigator.onLine===false?'off':'fail');return}
  if(swReg21.waiting&&navigator.serviceWorker.controller)return ready21sw(swReg21.waiting);
  if(upd21.st==='check')setUpd21(swReg21.installing?'load':'last');
}
async function applyUpd21(){
  if(dirty21()&&!await ask20('Є незбережені зміни у формі або чернетка страви. Якщо оновити зараз, вони зникнуть. Записи щоденника збережуться.',{ok:'Оновити'}))return;
  swAsked21=true;const w=swNew21;if(w&&w.state==='installed'){w.postMessage({type:'SKIP'});setTimeout(()=>location.reload(),4000)}else location.reload();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkUpd21()});
addEventListener('pageshow',e=>{if(e.persisted)checkUpd21()});

// ---- After every render
let tabKey21='';
function after21(){
  const k=tab+':'+calcMode19+':'+cabinetPage163;if(k!==tabKey21){if(tabKey21&&$('sh21')&&!$('sh21').hidden&&tab!==2&&tab!==7)closeSheet21();tabKey21=k}
  typed21=false;if(!document.querySelector('.voice161[data-st]:not([hidden])')&&!sheet20&&($('sh21')?.hidden??true))document.body.classList.remove('sheetOpen20');
  segs21();gate21();if($('q21'))pf21();if($('goals'))goalSum21();
  if($('dishForm')){$('ingBox21').addEventListener('input',ingSum21);$('ingUnit').addEventListener('change',ingSum21)}
  if(tab===2){bindWeek20();void document.body.offsetHeight;document.querySelectorAll('[data-s20]').forEach(a=>{a.style.strokeDashoffset=a.dataset.s20;a.removeAttribute('opacity')})}
  if(document.querySelector('[data-grow]')){void document.body.offsetHeight;document.querySelectorAll('[data-grow]').forEach(i=>i.style.width=i.dataset.grow+'%')}
  charts21draw();
}
// ==== SCREENS 2.0 (alpha.3): END ====
