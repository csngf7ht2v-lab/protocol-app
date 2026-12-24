import os
HERE=os.path.dirname(os.path.abspath(__file__))
p=os.path.join(HERE,'..','..','alpha','index.html')
s=open(p).read()
def rep(a,b,count=1):
    global s
    n=s.count(a)
    assert n==count,(a,n)
    s=s.replace(a,b)
head="<script>\nconst $=id=>"
shim=("<script>\n"
"// ==== ALPHA 2.0 ISOLATION: START ====\n"
"// Test build 2.0.0-alpha.3 at /alpha/. It shares the browser storage with the working version (same site),\n"
"// so every key of this build starts with ALPHA20.ns. Keys of the working version ('protocol-…') are only read,\n"
"// by the manual button «Скопіювати дані з робочої версії», and never written or removed.\n"
"const ALPHA20={version:'2.0.0-alpha.3',ns:'alpha20:',prodKey:'protocol-v1'};\n"
"const store20={\n"
"  getItem:k=>localStorage.getItem(ALPHA20.ns+k),\n"
"  setItem:(k,v)=>localStorage.setItem(ALPHA20.ns+k,v),\n"
"  removeItem:k=>localStorage.removeItem(ALPHA20.ns+k),\n"
"  keys:()=>Object.keys(localStorage).filter(k=>k.startsWith(ALPHA20.ns)).map(k=>k.slice(ALPHA20.ns.length))\n"
"};\n"
"// ==== ALPHA 2.0 ISOLATION: END ====\n"
"const $=id=>")
rep(head,shim)
i=s.find('// ==== ALPHA 2.0 ISOLATION: END ====')
pre,post=s[:i],s[i:]
post=post.replace('Object.keys(localStorage)','store20.keys()').replace('localStorage.','store20.')
s=pre+post
rep("function cloudOn1612(){try{","function cloudOn1612(){if(ALPHA20)return false;try{")
rep("function pushEnabled(){return pushSettings().enabled===true}","function pushEnabled(){if(ALPHA20)return false;return pushSettings().enabled===true}")
rep("async function enablePush(){","async function enablePush(){if(ALPHA20){showPushStatus(ALPHA_PUSH20);return}")
rep("async function disablePush(silent=false){","async function disablePush(silent=false){if(ALPHA20){clearTimeout(pushTimer);storePush(pushCredential(),false);showPushStatus(ALPHA_PUSH20);return true}")
rep("const PUSH_KEY='protocol-push-settings';","const PUSH_KEY='protocol-push-settings',ALPHA_PUSH20='У тестовій версії α серверні нагадування вимкнено, щоб не змінити нагадування робочої версії.';")
rep("try{const q=new URLSearchParams(location.search).get('cloud');","if(ALPHA20)return;try{const q=new URLSearchParams(location.search).get('cloud');")
rep("navigator.serviceWorker.register('./sw.js')","navigator.serviceWorker.register('./sw.js',{scope:'./'})",2)
rep('<link rel="manifest" href="manifest.json"><link rel="apple-touch-icon" href="icon.svg"><title>PROTOCOL</title>','<link rel="manifest" href="manifest.json"><link rel="apple-touch-icon" href="icon-180.png"><meta name="apple-mobile-web-app-title" content="PROTOCOL α"><title>PROTOCOL α</title>')
open(p,'w').write(s)
print('left',s.count('localStorage'))
