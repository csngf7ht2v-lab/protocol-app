import os
HERE=os.path.dirname(os.path.abspath(__file__))
p=os.path.join(HERE,'..','..','alpha','index.html')
s=open(p).read()
css=open(os.path.join(HERE,'css20.css')).read(); js=open(os.path.join(HERE,'js20.js')).read()
def rep(a,b,count=1):
    global s
    n=s.count(a)
    assert n==count,(a[:80],n)
    s=s.replace(a,b)
# styles
i=s.find('</style>'); assert i>0; s=s[:i]+css+s[i:]
# header, drawer, bottom bar, add sheet
rep('<header><h1>PROTOCOL<span style="font-size:12px"> / 1.16.18</span></h1><button id="menuToggle" aria-label="Відкрити меню" aria-expanded="false" aria-controls="nav" onclick="menu17(true)">☰</button></header>',
 '<header class="top20"><h1 class="brand20"><svg class="logo20" viewBox="0 0 120 104" aria-hidden="true" focusable="false"><path d="M22 96L42 8h56l-8 36H54" fill="none" stroke="var(--lime20)" stroke-width="15" stroke-linejoin="round" stroke-linecap="round" transform="skewX(-6)"/></svg><span>PROTOCOL</span></h1><span class="badge20" title="Тестова версія 2.0.0-alpha.2">2.0 α</span><button id="menuToggle" aria-label="Відкрити меню" aria-expanded="false" aria-controls="drawer" onclick="menu17(true)"><svg class="svg20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16M4 12h16M4 17h10"/></svg></button></header>')
rep('<aside id="drawer" hidden><div class="row"><h2>Меню</h2><button aria-label="Закрити меню" onclick="menu17(false)">×</button></div><nav id="nav" aria-label="Розділи"></nav></aside>',
 '<aside id="drawer" hidden role="dialog" aria-modal="true" aria-labelledby="menuTitle20"><div class="grab20"></div><button type="button" class="x20 mx20" aria-label="Закрити меню" onclick="menu17(false)"><svg class="svg20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'
 '<h2 id="menuTitle20" class="sr20">Меню</h2><div class="mh20" id="menuHead20"></div><nav id="nav" aria-label="Розділи"></nav>'
 '<details class="tools20"><summary><svg class="svg20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9.5 3.5h5M10.5 3.5v5.2L5 18.2a1.6 1.6 0 0 0 1.4 2.3h11.2a1.6 1.6 0 0 0 1.4-2.3l-5.5-9.5V3.5M7.6 14h8.8"/></svg><span>Тестова версія α</span><svg class="svg20 chev20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg></summary>'
 '<p class="note20">Дані цієї версії зберігаються окремо від робочої. Хмара й серверні нагадування тут вимкнені.</p>'
 '<button type="button" class="wide copy20" onclick="copyProd20()"><svg class="svg20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>Скопіювати дані з робочої версії</button>'
 '<p class="note20">Дані копіюються лише в один бік: з робочої версії сюди. Робоча версія не змінюється.</p></details>'
 '<p class="ver20">PROTOCOL α · версія 2.0.0-alpha.2</p></aside>'
 '<div class="dock20" id="dock20" hidden><button type="button" class="addMain20" onclick="openAdd20()"><svg class="svg20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M5 12h14"/></svg><span>Додати їжу</span></button>'
 '<button type="button" class="dockIcon20" aria-label="Фото страви" onclick="quick20(\'photo\')"><svg class="svg20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.4-2h4.8l1.4 2h1.7A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.5"/></svg></button>'
 '<button type="button" class="dockIcon20" aria-label="Голосове введення" onclick="quick20(\'voice\')"><svg class="svg20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg></button></div>'
 '<div class="sheetWrap20" id="sheet20" hidden role="dialog" aria-modal="true" aria-labelledby="sheetTitle20"><div class="shade20" onclick="closeAdd20()"></div><div class="sheet20"><div class="grab20"></div>'
 '<div class="sheetHead20"><h2 id="sheetTitle20">Додати їжу</h2><button type="button" class="x20" aria-label="Закрити" onclick="closeAdd20()"><svg class="svg20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>'
 '<div class="chips20" id="chips20" role="radiogroup" aria-label="Прийом їжі"></div><div class="ways20" id="ways20"></div></div></div>')
# render: one diary screen, the menu without «Харчування», the day bar not on the diary
rep("$('nav').innerHTML=[0,1,6,5,7,2,3,4].map(i=>[tabs[i],i]).map(([x,i])=>'<button class=\"'+(i===tab?'active':'')+'\" onclick=\"setTab('+i+')\"><b>'+icons[i]+'</b>'+x+'</button>').join('');",
    "$('nav').innerHTML=nav20();$('menuHead20').innerHTML=menuHead20();")
rep("function render(){stopBarcode();","function render(){stopBarcode();if(tab===1)tab=0;")
rep("$('dayBar163').hidden=tab===4||","$('dayBar163').hidden=tab===0||tab===4||")
a=s.find("if(tab===0&&onboarding1615)h=onboarding1615View();else if(tab===0){h='<h2>Твій день</h2>")
b=s.find("\n",a); assert a>0
s=s[:a]+"if(tab===0&&onboarding1615)h=copyIntro20()+onboarding1615View();else if(tab===0)h=diary20();"+s[b:]
a=s.find("if(tab===1){h='<h2>Харчування</h2>"); b=s.find("\n",a); assert a>0
s=s[:a]+"// 1.16.18 «Харчування» (tab 1) is part of «Щоденник» now: render() opens tab 0 instead."+s[b:]
rep("$('view').innerHTML=h;if(tab===4){$('theme163').value=theme163;$('speech163').value=speech163()}bind()}",
    "$('view').innerHTML=h;if(tab===4){$('theme163').value=theme163;$('speech163').value=speech163()}bind();after20()}")
rep("const tabs=['Головна',","const tabs=['Щоденник',")
rep("document.body.classList.toggle('menuOpen',open);","document.body.classList.toggle('menuOpen',open);dockSync20();if(open)navInd20();")
rep("b.textContent='🎙'","b.innerHTML=MIC20",2)
rep("b.textContent='■'","b.innerHTML=STOP20")
rep('data-mic16="text15">🎙</button>','data-mic16="text15">'+'<svg class="svg20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg>'+'</button>')
rep('data-mic16="reply16">🎙</button>','data-mic16="reply16">'+'<svg class="svg20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg>'+'</button>')
rep("function menu17(open){","function menu17(open){const was20=!$('drawer').hidden;")
rep("if(open)$('drawer').querySelector('button').focus();else $('menuToggle').focus()}","if(open)$('drawer').querySelector('button').focus();else if(was20)$('menuToggle').focus()}")
rep("""<section><button class="primary wide" onclick="summaryOpen=!summaryOpen;render()">Підсумок дня '+(summaryOpen?'▴':'▾')+'</button>""","""<section class="sumBox20"><button class="wide sum20" aria-expanded="'+summaryOpen+'" onclick="summaryOpen=!summaryOpen;render()"><span>Підсумок дня</span>'+ic20('chev')+'</button>""")
# screen transitions: the scroll position is set by scroll20 (0, or the saved one when going back)
rep("tab=i;menu17(false);render();window.scrollTo(0,0)}","tab=i;menu17(false);render();scroll20()}")
rep("cabinetPage163=page;render();window.scrollTo(0,0);","cabinetPage163=page;render();scroll20();")
# the module
i=s.find('function render(){'); s=s[:i]+js+s[i:]
# theme colours of the new palette
rep('<meta name="theme-color" content="#101110">','<meta name="theme-color" content="#080A09">')
rep("setAttribute('content',light?'#f4f6f1':'#101110')","setAttribute('content',light?'#f4f6f1':'#080A09')")
# scan line around photo previews (shown only while the real request runs)
rep('<img hidden id="pic15" alt="Основне фото">','<div class="shot20"><img hidden id="pic15" alt="Основне фото"></div>')
rep('<img id="labelPreview" hidden alt="Фото етикетки" style="width:100%;max-height:300px;object-fit:contain;border-radius:10px">','<div class="shot20"><img id="labelPreview" hidden alt="Фото етикетки" style="width:100%;max-height:300px;object-fit:contain;border-radius:10px"></div>')
# voice level meter for the existing recorder
rep("const tracks=()=>stream?.getTracks().forEach(t=>t.stop());","const tracks=()=>{wave20(null);stream?.getTracks().forEach(t=>t.stop())};")
rep("stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});\n        if(!active()){tracks();return}","stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});\n        if(!active()){tracks();return}\n        wave20(stream,panel);")
# an entry being edited keeps its own meal
rep("function loadDiary13(i,editing){","function loadDiary13(i,editing){\n  if(editing)pendingMeal20=null;")
open(p,'w').write(s)
print('ok')
