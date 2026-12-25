// GEN_56 • The route search climbs steps, goes further and prefers good ground when it is asked to.
import test from 'node:test'
import assert from 'node:assert/strict'
import {town,judge} from '../tasks/evidence/GEN_56/town.mjs'
const C=await town(),{ground,clear,bounds,asked,cost,on}=C
test.after(()=>C.close())
const navigation=options=>C.N.createNavigation({ground,clear,bounds},options)
const find=(nav,[from,to])=>{const s=nav.search(from,to);let p;while((p=s.advance(1000))===undefined);return p&&[from,...p]}
const door='Pavement to church door',far='Plaza to bench, 0.5 km',most=2e5

test('without options it refuses steps and gives up on long ways',()=>{
  const nav=navigation()
  assert.ok(find(nav,asked['Pavement to bench']))
  for(const name of [door,far,'Into a flower bed','Inside a house'])assert.equal(find(nav,asked[name]),null,name)
})
test('with them it finds the church door and the far bench, and still refuses what cannot be reached',()=>{
  const nav=navigation({climb:.2,most})
  for(const name of [door,'Church forecourt to bench',far]){
    const seen=judge(C,find(nav,asked[name]))
    assert.ok(seen.off===0&&seen.step<=.2&&seen.room>=.3,name+JSON.stringify(seen))
  }
  for(const name of ['Into a flower bed','Inside a house'])assert.equal(find(nav,asked[name]),null,name)
  // Each option does its own part.
  assert.equal(find(navigation({most}),asked[door]),null)
  assert.equal(find(navigation({climb:.2}),asked[far]),null)
})
test('dear ground is left aside, also where the way is pulled straight',()=>{
  const plain=find(navigation({climb:.2,most}),asked[far]),chosen=find(navigation({climb:.2,most,cost}),asked[far])
  assert.ok(on(plain,'grass')>5);assert.equal(on(chosen,'grass'),0)
  assert.ok(on(chosen,'cobbles')<on(plain,'cobbles'))
  // A strip that costs five times as much, with a way round at one end. Then the way round is too long.
  const flat={ground:()=>0,clear:(x,z)=>Math.min(x,40-x,z,40-z),bounds:{x0:0,x1:40,z0:0,z1:40}}
  const strip=long=>(x,z)=>Math.abs(z-20)<4&&x<long?5:1
  const over=(path,long)=>path.some((b,i)=>i&&Array.from({length:101},(_,k)=>k/100).some(t=>strip(long)(path[i-1].x+(b.x-path[i-1].x)*t,path[i-1].z+(b.z-path[i-1].z)*t)>1))
  const way=long=>find(C.N.createNavigation(flat,{cost:strip(long)}),[{x:10,z:10},{x:10,z:30}])
  assert.equal(over(way(16),15.5),false);assert.equal(over(way(38),38),true)
})
test('skipping steps with room to spare never changes an answer',()=>{
  const nav=navigation(),{ROOM,CLIMB,SAMPLE}=C.N;let seed=5,yes=0
  const random=()=>(seed=seed*48271%2147483647)/2147483647
  const every=(a,b)=>{const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/SAMPLE));let last=ground(a);if(last===undefined)return false
    for(let i=1;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n,y=ground({x,z});if(y===undefined||Math.abs(y-last)>CLIMB||clear(x,z)<ROOM-.02)return false;last=y}return true}
  for(let i=0;i<4000;i++){
    const a={x:-40+80*random(),z:-40+80*random()},b={x:a.x+16*random()-8,z:a.z+16*random()-8},straight=every(a,b)
    assert.equal(nav.walkable(a,b),straight,JSON.stringify([a,b]));if(straight)yes++
  }
  assert.ok(yes>400&&yes<3600,String(yes))
})
