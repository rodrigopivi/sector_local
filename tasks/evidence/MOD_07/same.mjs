import {readFileSync} from 'node:fs';import assert from 'node:assert/strict'
const A=await import('./old/src/generative/mission/bridge.ts'),B=await import('../../src/generative/mission/bridge.ts'),config=JSON.parse(readFileSync('content/scenarios/arequipa.json'))
let s=7;const rnd=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/2**32},pick=a=>a[Math.floor(rnd()*a.length)]
const port=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),m}}
// Give some stages retries and targets, which the real campaign hardly has.
const vary=()=>{const c=structuredClone(config);for(const m of c.missions)m.stages.forEach((x,i)=>{if(rnd()<.3)x.retry={event:'try.again',to:pick(m.stages.slice(0,i+1)).id,max:1+Math.floor(rnd()*3)};if(!x.dialogue&&rnd()<.25)x.targets=['a','b','c'].slice(0,1+Math.floor(rnd()*3))});return c}
const strip=v=>JSON.stringify({...v,token:v.token&&1});let steps=0,ended=0,backs=0
for(let round=0;round<120;round++){const c=round?vary():config,pa=port(),pb=port();let a=A.campaign(c,pa),b=B.campaign(c,pb),ta,tb
  for(let k=0;k<700;k++){const va=a.read(),r=rnd();let x,y
    if(!va.token||r<.01){const id=rnd()<.9?va.next??c.missions[0].id:pick(c.missions).id;x=a.begin(id);y=b.begin(id)}
    else if(r<.02){x=a.abort(a.read().token);y=b.abort(b.read().token)}
    else if(r<.05){const p=Math.floor(rnd()*110),w=rnd()<.5;x=a.response(a.read().token,p,w);y=b.response(b.read().token,p,w)}
    else if(r<.06){a=A.campaign(c,pa);b=B.campaign(c,pb);x=y=0}
    else {const st=va.stage,e=rnd()<.8?pick(st.events):pick(['skip','try.again','nothing']),t=st.targets?pick([...st.targets,'zz',undefined]):undefined,p=rnd()<.1,old=rnd()<.03;if(e==='try.again')backs++
      if(!old){ta=va.token;tb=b.read().token};x=a.dispatch(ta,e,t,p);y=b.dispatch(tb,e,t,p)}
    assert.equal(y,x);assert.equal(strip(b.read()),strip(a.read()));steps++}
  assert.deepEqual([...pb.m],[...pa.m]);ended+=a.read().completed.length}
// Damaged campaigns: refused by both or by neither.
let refused=0;const spots=o=>{const out=[];const w=v=>{if(v&&typeof v==='object')for(const k of Object.keys(v)){out.push([v,k]);w(v[k])}};w(o);return out},ok=(m,c)=>{try{m.campaign(c);return true}catch{return false}},odd=[]
for(let i=0;i<6000;i++){const c=vary();c.missions=c.missions.slice(0,4);c.actEnds=[1,4];const [v,k]=pick(spots(c.missions));v[k]=pick([null,0,-1,1.5,40,'','skip','try.again','a',true,[],{},['a'],['a','a']]);const x=ok(A,c),y=ok(B,c);if(x!==y)odd.push([k,JSON.stringify(v[k]),x,y]);if(!x)refused++}
console.log(steps,'steps the same,',ended,'missions finished,',backs,'retries tried;',refused,'of 6000 damaged refused; different',odd.length,odd.slice(0,5))
