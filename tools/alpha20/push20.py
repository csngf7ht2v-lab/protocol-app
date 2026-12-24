import os
HERE=os.path.dirname(os.path.abspath(__file__))
p=os.path.join(HERE,'..','..','alpha','index.html')
s=open(p).read()
i=s.find("async function testPush(");j=s.find('{',i);s=s[:j+1]+"if(ALPHA20){showPushStatus(ALPHA_PUSH20);return}"+s[j+1:]
i=s.find("function registerPush(");j=s.find('{',i);s=s[:j+1]+"if(ALPHA20)throw Error(ALPHA_PUSH20);"+s[j+1:]
open(p,'w').write(s)
