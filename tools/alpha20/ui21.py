# alpha.3: full redesign of every screen. Runs after ui20.py: replaces the markup of the tabs by the views of js21.js
# and turns confirm()/prompt()/alert() into the app's own dialogs and messages. The logic behind stays the same code.
import os,re
HERE=os.path.dirname(os.path.abspath(__file__))
p=os.path.join(HERE,'..','..','alpha','index.html')
s=open(p).read()
css=open(os.path.join(HERE,'css21.css')).read(); js=open(os.path.join(HERE,'js21.js')).read()
def rep(a,b,count=1):
    global s
    n=s.count(a)
    assert n==count,(a[:90],n)
    s=s.replace(a,b)
def cut(start,end,b):
    """Replaces from start up to (not including) end."""
    global s
    assert s.count(start)==1,(start[:80],s.count(start))
    i=s.index(start); j=s.index(end,i+len(start)); s=s[:i]+b+s[j:]
i=s.find('</style>'); s=s[:i]+css+s[i:]

# ---- render(): the views of 2.0
rep("$('dayBar163').hidden=tab===0||tab===4||(tab===3&&cabinetPage163!=='progress');","$('dayBar163').hidden=true;")
cut("if(tab===6&&calcMode19==='plate')h=photoPanel15();","if(tab===7){","if(tab===6)h=calcMode19==='plate'?photoPanel15():calc21();\n")
cut("if(tab===7){h=","if(tab===2){","if(tab===7)h=products21();\n")
cut("if(tab===2){let ed=","if(tab===3){","if(tab===2)h=supps21();\n")
cut("if(tab===3){\n const back163","if(tab===4)h=","if(tab===3)h=cabinet21();\n")
rep("if(tab===4)h=appearance163();","if(tab===4)h=settings21();")
rep("if(tab===5)h=recipesPanel17();","if(tab===5)h=recipes21();")

# ---- own dialogs instead of confirm() and prompt()
rep("function deleteGroup168(i){\n  if(confirm(","async function deleteGroup168(i){\n  if(await ask20(")
rep("function rename168(i){\n  const x=day().food[i],name=prompt('Назва страви',x.name)?.trim();","async function rename168(i){\n  const x=day().food[i],name=(await prompt20('Назва страви',{value:x.name,ok:'Зберегти',max:100}))?.trim();\n  if(day().food[i]!==x)return;")
rep("async function resetAll(){if(!confirm(","async function resetAll(){if(!await ask20(")
rep("if(prompt('Для остаточного видалення введи СКИНУТИ')!=='СКИНУТИ')return;","if(await prompt20('Для остаточного видалення введи СКИНУТИ',{ok:'Скинути',danger:true})!=='СКИНУТИ')return;")
rep("function copyFood16(){","async function copyFood16(){"); rep("if(confirm('Додати '+items.length","if(await ask20('Додати '+items.length")
rep("act(()=>day().food.push(...JSON.parse(JSON.stringify(items))))}","{act(()=>day().food.push(...JSON.parse(JSON.stringify(items))));toast20('Скопійовано записів: '+items.length,'ok')}}")
rep("function weightProfile1615(v){","async function weightProfile1615(v){"); rep("if(!confirm('Оновити вагу в профілі?","if(!await ask20('Оновити вагу в профілі?")
rep("$('food').onsubmit=e=>{e.preventDefault();","$('food').onsubmit=async e=>{e.preventDefault();")
rep("&&!confirm('Ти перевірив усі значення КБЖВ за етикеткою та фактичну кількість?'))return;","&&!await ask20('Ти перевірив усі значення КБЖВ за етикеткою та фактичну кількість?',{ok:'Так, перевірено'}))return;if(!e.target.isConnected)return;")
rep("$('goals').onsubmit=e=>{","$('goals').onsubmit=async e=>{"); rep("if(diff&&!confirm(","if(diff&&!await ask20(")
rep("act(()=>setGoals1615(gl,'manual'))}","act(()=>setGoals1615(gl,'manual'));toast20('Цілі збережено. Діють з сьогоднішнього дня.','ok')}")
rep("if(confirm('Замінити всі поточні дані резервною копією?')){onboarding1615=false;act(()=>state=x)}","if(await ask20('Замінити всі поточні дані резервною копією?',{ok:'Замінити'})){onboarding1615=false;act(()=>state=x);toast20('Дані імпортовано','ok')}")
rep("function restartPlate162(){","async function restartPlate162(){"); rep("if(dirty&&!confirm(","if(dirty&&!await ask20(")
rep("if(!confirm((searchMenu?","if(!await ask20((searchMenu?")
rep("if(!edit&&!result.hidden&&!confirm(","if(!edit&&!result.hidden&&!await ask20(")
rep("if(edit&&manual1618&&!confirm(","if(edit&&manual1618&&!await ask20(")
rep("review.onsubmit=e=>{","review.onsubmit=async e=>{")
rep("if(chat.value.trim()&&!confirm(","if(chat.value.trim()&&!await ask20("); rep("if(status.textContent&&!confirm(","if(status.textContent&&!await ask20(")
rep("(prompt('Введи ADMIN_TOKEN сервера PROTOCOL.')||'')","(await key21()||'')")
rep("(prompt('Введи ADMIN_TOKEN сервера PROTOCOL. Не вводь ключ OpenAI.')||'')","(await key21()||'')")
rep("(prompt('Введи ADMIN_TOKEN із Cloudflare (не ключ OpenAI).')||'')","(await key21()||'')")
cut("function removeSaved14(i){","function useSaved18(i)","")
cut("function openRecipe18(i){","function scanIngredient18(i)","")
cut("function recipeList18(){","let calcMode19=","")
rep("let x=recipes18[recipeActive18].items[i],f=$('food');f.elements.name.value=x[0];f.elements.mode.value='100';f.elements.grams.value=x[1]||'';previewFood()}","let x=recipes18[recipeActive18].items[i],f=$('food');f.elements.name.value=x[0];f.elements.mode.value='100';f.elements.grams.value=need21(i)||'';previewFood()}")
rep("$('preset').onchange({target:$('preset')})}function catalog()","$('preset').onchange({target:$('preset')});showForm21()}function catalog()")
# after a failed save the message must not claim success
rep("catch{alert('Не вдалося зберегти дані.');return}","catch{saveFail21=true;alert('Не вдалося зберегти дані.');return}")

# ---- the food form: result card, gates, messages about what was added
rep("const f=$('food');if(!f)return;showSource1618(f);","const f=$('food');if(!f)return;showSource1618(f);segs21();")
rep("preview.textContent='Заповни всі показники КБЖВ.';return}","preview.textContent='Заповни всі показники КБЖВ.';setRes21('foodRes21',null);return}")
rep("  preview.innerHTML='<span>'+heading+'</span><strong>'+result+'</strong>';","  preview.innerHTML='<span>'+heading+'</span><strong class=\"sr20\">'+result+'</strong>';\n  setRes21('foodRes21',per&&amount<=0?null:Calc1614.fromForm(per?'100':'portion',amount,base));")
rep("act(()=>{day().food[edit.i]=item;openedMeal167={date,meal:item.meal};if(f.get('remember'))state.foods.push(base);tab=1});return","act(()=>{day().food[edit.i]=item;openedMeal167={date,meal:item.meal};if(f.get('remember'))state.foods.push(base);tab=1});scroll20();toast20('Зміни збережено','ok');return")
rep("return}act(()=>{day().food.push(x);if(f.get('remember'))state.foods.push(base)})};","return}act(()=>{day().food.push(x);if(f.get('remember'))state.foods.push(base)});added21(x)};")
rep("ingredients.push({name:x.name,unit:x.unit,grams,k:base.k,p:base.p,f:base.f,c:base.c,source:x.source});","ingredients.push({name:x.name,unit:x.unit,grams,k:base.k,p:base.p,f:base.f,c:base.c,source:x.source});(recipeDone21??=new Set()).add(recipeIngredient18);toast20('Інгредієнт додано: '+x.name,'ok');")
rep("  act(()=>day().food.push({...entry,meal:form.elements.meal.value}));","  const put21={...entry,meal:form.elements.meal.value};act(()=>day().food.push(put21));added21(put21);")
rep("    $('singlePanel').querySelector('h3').textContent='Редагувати запис';","    $('singlePanel').querySelector('h3').textContent='Редагувати запис';editHead21();")

# ---- dish constructor
cut("function dishPanel(){","function keepDish(){","")
rep("function dishPreview(){keepDish();let t=dishTotals()","function dishPreview(){keepDish();dishRes21();let t=dishTotals()")
rep("ingredients.push(x);render()}","ingredients.push(x);render();ingAdded21()}")
rep("return alert('Вкажи вагу готової страви в грамах.');if(!ingredients.length||!dishName.trim()","return alert('Вкажи вагу готової страви в грамах.');if(!ingredients.length||!dishName.trim()")
rep("calcMode19='menu';foodView='single'})};dishPreview()}","calcMode19='menu';foodView='single'});added21(x)};dishPreview()}")

# ---- barcode: frame states follow the real camera and search
rep("$('barcodeCamera').disabled=true;$('barcodeStop').hidden=false;video.hidden=false;","$('barcodeCamera').disabled=true;$('barcodeStop').hidden=false;video.hidden=false;cam21('open');")
rep("status.textContent='Наведи камеру на штрихкод.'","cam21('scan');status.textContent='Наведи камеру на штрихкод.'",2)
rep("detected=true;stopBarcode();$('barcode').value=code;","detected=true;stopBarcode();cam21('found',code);$('barcode').value=code;")
rep("v.srcObject=null;v.hidden=true}","v.srcObject=null;v.hidden=true;cam21('idle')}")
rep("button.disabled=true;status.textContent='Пошук у Open Food Facts…';","button.disabled=true;found21(null);status.dataset.busy21='1';status.textContent='Пошук у Open Food Facts…';")
rep("previewFood();status.textContent='Знайдено: '+name+'.","previewFood();found21({name,code,...vals});status.textContent='Знайдено: '+name+'.")
rep("clearTimeout(timer);button.disabled=false}}\ndocument","clearTimeout(timer);button.disabled=false;delete status.dataset.busy21;if(form.isConnected)showForm21()}}\ndocument")

# ---- label photo: real stages
rep("    status.textContent='Підготовка фото…';","    stage21('an19','prep');status.textContent='Підготовка фото…';")
rep("    status.textContent='AI читає етикетку… Це може тривати до хвилини.';","    stage21('an19','wait');status.textContent='ШІ читає етикетку… Це може тривати до хвилини.';")
rep("clearTimeout(timer);delete form.dataset.aiPending;input.disabled=false;button.disabled=false;input.value='';","clearTimeout(timer);delete form.dataset.aiPending;input.disabled=false;button.disabled=false;input.value='';stage21('an19',null);if(form.isConnected)showForm21();")

# ---- photo, text and voice of a dish
cut("function photoPanel15(){","// McDonald's Україна","")
rep("    report(searchMenu?'Перевіряємо опис","    if(!edit)stage21('an15','wait');\n    report(searchMenu?'Перевіряємо опис")
rep("finally{pending162=null;","finally{stage21('an15',null);pending162=null;")
rep("      show16(d);\n      result.scrollIntoView({block:'start'});","      show16(d);pop21(result);\n      result.scrollIntoView({block:'start'});")
rep("""    $('portion15').textContent=t?""","""    setRes21('plateRes21',t?t.portion:null);segs21();\n    $('portion15').textContent=t?""")
cut("    row.innerHTML=`<div class=\"ingredient15\">","    row.querySelector('button').onclick=()=>{row.remove();refresh()};",
"""    row.innerHTML=ingRow21();
""")
rep("    row.querySelector('button').onclick=()=>{row.remove();refresh()};","    row.querySelector('button.danger').onclick=()=>gone21(row,()=>{row.remove();refresh()});")
rep("act(()=>{day().food.push(entry);openedMeal167={date,meal:entry.meal};calcMode19='menu';tab=1});window.scrollTo(0,0)","act(()=>{day().food.push(entry);openedMeal167={date,meal:entry.meal};calcMode19='menu';tab=1});window.scrollTo(0,0);added21(entry,true)")
rep("a.style.cssText='display:block;overflow-wrap:anywhere;color:var(--ui21,#c5ff38)';","a.className='link21';")
# voice sheet
rep("b.innerHTML=STOP20;panel.hidden=false;cancel.hidden=false;send.hidden=true;","b.innerHTML=STOP20;panel.hidden=false;cancel.hidden=false;send.hidden=true;vs21(panel,'open',b,field);")
rep("rec.onstart=()=>{if(active())info.textContent='Слухаю… Натисни ■, щоб завершити.'};","rec.onstart=()=>{if(active()){vs21(panel,'listen');info.textContent='Слухаю… Натисни кнопку, щоб завершити.'}};")
rep("rec.start();info.textContent='Запис до 30 с · натисни ■, щоб завершити.';","rec.start();vs21(panel,'rec');info.textContent='Говори. Запис до 30 с, натисни кнопку, щоб завершити.';")
rep("b.disabled=true;b.innerHTML=MIC20;","b.disabled=true;b.innerHTML=MIC20;vs21(panel,'ready');")
rep("send.disabled=true;info.textContent='Розпізнаємо голос…';","send.disabled=true;vs21(panel,'send');info.textContent='Розпізнаємо голос…';")
rep("      info.textContent=message;panel.hidden=!message;","      info.textContent=message;vsEnd21(panel,message,cancel);")
rep("      field.dispatchEvent(new Event('input',{bubbles:true}));\n      finish(","      field.dispatchEvent(new Event('input',{bubbles:true}));\n      panel.vsText21=text;\n      finish(")
rep("Натисни 🎙 ще раз","Запиши ще раз")

# ---- supplements: the form is a bottom sheet; same handler
rep("function editSupp(i){editingSupp=state.supp[i].id;render();$('supp').scrollIntoView({behavior:'smooth'})}","function editSupp(i){openSupp21(state.supp[i].id)}")
rep("function cancelSupp(){editingSupp=null;render()}","function cancelSupp(){editingSupp=null;closeSheet21()}")
rep("else state.supp.push(x);editingSupp=null})}}","else state.supp.push(x);editingSupp=null});closeSheet21();toast20('Збережено: '+x.name,'ok')}}")

# ---- profile: optional name; weight saved message
rep("return {sex:a.sex.value,birthDate,","const name=a.name.value.trim().slice(0,40);\n  return {...(name?{name}:{}),sex:a.sex.value,birthDate,")
cut("function profileForm1615(p,first){","function readProfile1615(form){","")
rep("for(const o of form.elements.goal.options)if(o.value){o.hidden=!allowed.includes(o.value);o.disabled=o.hidden}","for(const o of form.elements.goal.options)if(o.value){o.hidden=!allowed.includes(o.value);o.disabled=o.hidden}\n    setTimeout(segs21);")
rep("act(()=>{state.profile=p;if(first){tab=3;cabinetPage163='profile'}});","act(()=>{state.profile=p;if(first){tab=3;cabinetPage163='profile'}});toast20('Профіль збережено','ok');")
cut("function profilePage1615(){","// «Нові норми»","")
rep("if(v>0){act(()=>day().weight=v);weightProfile1615(v)}","if(v>0){act(()=>day().weight=v);toast20('Вагу збережено: '+v+' кг','ok');weightProfile1615(v)}")
rep("function onboarding1615View(){\n  return '<h2>Знайомство</h2><section>","function onboarding1615View(){\n  return '<h2 class=\"hx21\">Знайомство</h2><section>")
rep("""box.id='norms1615';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');
    box.style.cssText='position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';""","box.id='norms1615';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.className='dlgWrap21 in20';")
rep("""<section class="dialog1616" style="max-width:420px;width:100%;max-height:90vh;overflow:auto"><h3 style="margin-top:0">Нові норми</h3>""","""<section class="dialog1616 dlg20"><span class="ci20">'+ic20('target')+'</span><h3>Нові норми</h3>""")

# ---- PWA update
rep("navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});\n</script>","swInit21();\n</script>")

# ---- the module: before render(), after js20
i=s.find('function render(){'); s=s[:i]+js+s[i:]
rep("dockSync20();screen20()}","dockSync20();screen20();after21()}")
open(p,'w').write(s)
