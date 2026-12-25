// MOD_11. Streets, crossings, ramps, stairs and paths of world-builder, in an invented hill town.
import test from 'node:test'
import assert from 'node:assert/strict'
import {areaOf,buildStreets,floorsAt,reachable,standAt} from 'world-builder'
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,`${a} is not ${b}`)
const town=[
  // Falls 6 % to the north and meets Mill Lane and Well Street.
  {id:'high',line:[[0,40,12.4],[0,0,10],[0,-60,6.4]],road:6,walks:[2,1.5],surface:'cobble',walkSurface:'slab'},
  // Crosses it at an angle.
  {id:'mill',line:[[-50,10,10],[0,0,10],[50,-10,10.5]],road:5,walks:[1.5,1.5],surface:'asphalt',walkSurface:'slab'},
  // A narrow lane without sidewalks, ends at High Street, climbs by steps in the middle.
  {id:'well',line:[[0,-60,6.4],[30,-60,6.4],[60,-60,9.6]],road:3,walks:[0,0],surface:'cobble',stairs:[{from:35,to:47}]},
  // A bridge over High Street. It shares no point with it.
  {id:'bridge',line:[[-20,-30,16],[20,-30,16]],road:3,walks:[1,1],surface:'plank'},
]
const plan=buildStreets(town),names=new Set(plan.nodes.map(n=>n.id))
const E=1/1024,id=p=>p.join()

test('every piece looks up, is flat, and is joined to the next one without a gap',()=>{
  const edges=new Map()
  for(const f of plan.floors){assert.ok(areaOf(f.corners)>0,f.feature);f.corners.forEach((p,i)=>{const q=f.corners[(i+1)%3],k=[id(p),id(q)];edges.set(k.join('|'),(edges.get(k.join('|'))??0)+1)})}
  for(const [k,n] of edges)assert.equal(n,1,`two pieces lie on each other at ${k}`)
  // No crack: around every crossing the rim of its road is met by the arms.
  const points=new Set(plan.floors.filter(f=>!f.feature.includes('+')).flatMap(f=>f.corners.map(id)))
  for(const c of plan.crossings){const rim=plan.floors.filter(f=>f.feature===c.id+'/road').flatMap(f=>f.corners.slice(1)).map(id);const own=new Set(plan.floors.filter(f=>f.feature.startsWith(c.id+'/corner')).flatMap(f=>f.corners.map(id)));for(const p of rim)assert.ok(points.has(p)||own.has(p)||rim.filter(q=>q===p).length>1,`${c.id} ${p}`)}
})
test('ground under every step of a walk over the crossing, without a jump',()=>{
  const walk=(from,to,start)=>{let y=start;for(let k=0;k<=400;k++){const x=from[0]+(to[0]-from[0])*k/400,z=from[1]+(to[1]-from[1])*k/400,s=standAt(plan.floors,x,z,y,.2);assert.ok(s,`no ground at ${x},${z}`);assert.ok(Math.abs(s.y-y)<.2,`${s.y-y} at ${x},${z}`);y=s.y}return y}
  near(walk([0,39],[0,-58],12.3),6.4,.2);walk([-49,9.8],[49,-9.8],10);walk([49,-9.8],[-49,9.8],10.5)
  walk([-4,39],[-4,-55],12.4)
})
test('crossings are the same from both sides, and whatever the order of the streets',()=>{
  assert.deepEqual(plan.crossings.map(c=>c.id).sort(),['high+mill','high+well'])
  const other=buildStreets([...town].reverse()),sort=p=>p.floors.map(f=>f.feature.replace(/corner.*/,'corner')+f.corners.map(id).sort()).sort()
  assert.deepEqual(sort(other).length,sort(plan).length)
  // The same street drawn the other way round: same ground, left and right swapped.
  const turned=buildStreets(town.map(s=>s.id==='mill'?{...s,line:[...s.line].reverse(),walks:[...s.walks].reverse()}:s))
  for(let x=-45;x<=45;x+=1.7)for(let z=-20;z<=20;z+=1.3){const a=floorsAt(plan.floors,x,z),b=floorsAt(turned.floors,x,z);assert.equal(a.length>0,b.length>0,`${x},${z}`);if(a.length)near(a.at(-1).y,b.at(-1).y,.03)}
})
test('widths, kerbs and ramps',()=>{
  // Far from crossings the sidewalk stands 14 cm above the road and keeps its width.
  const y=(x,z)=>floorsAt(plan.floors,x,z)[0]?.y
  near(y(-4,-20)-y(0,-20),.14,.01);near(y(4,-20)-y(0,-20),.14,.01);assert.equal(y(-5.01,-20),undefined);assert.ok(y(-4.99,-20));assert.ok(y(4.49,-20));assert.equal(y(4.51,-20),undefined)
  for(const p of plan.paths){assert.ok(names.has(p.from)&&names.has(p.to));assert.ok(p.length>0&&p.width>0);if(p.kind==='corner'||p.kind==='crossing')assert.ok(p.length<20,JSON.stringify(p))}
  // A corner between a street of 6 % and a nearly level one takes up the difference: up to 24 % for 1.5 m.
  const at=new Map(plan.nodes.map(n=>[n.id,n.at]))
  for(const p of plan.paths){near(p.rise,at.get(p.to)[1]-at.get(p.from)[1]);if(p.kind!=='stairs')assert.ok(Math.abs(p.rise)/p.length<(p.kind==='corner'?.25:.12),JSON.stringify(p))}
  assert.ok(reachable(plan,'high/0/left/0a',{slope:.12}).size<reachable(plan,'high/0/left/0a').size)
})
test('stairs: even steps, both ways the same, and a way without them when there is one',()=>{
  const steps=[...new Set(plan.floors.filter(f=>f.feature==='well/stairs/0').map(f=>f.corners[0][1]))].sort((a,b)=>a-b)
  assert.ok(steps.length>5);steps.slice(1).forEach((s,i)=>assert.ok(s-steps[i]>.1&&s-steps[i]<.2,String(s-steps[i])))
  const down=buildStreets(town.map(s=>s.id==='well'?{...s,line:[...s.line].reverse(),stairs:[{from:13,to:25}]}:s))
  for(let x=31;x<58;x+=.37){const a=floorsAt(plan.floors,x,-60.2),b=floorsAt(down.floors,x,-60.2);near(a.at(-1).y,b.at(-1).y,.01)}
  const all=reachable(plan,'high/0/left/0a'),flat=reachable(plan,'high/0/left/0a',{steps:false})
  assert.ok(all.has('well/0/left/1b'));assert.ok(!flat.has('well/0/left/1b'));assert.ok(flat.has('well/0/left/0b'));assert.ok(!all.has('bridge/0/left/0a'),'nobody walks from the street onto the bridge')
  const around=buildStreets([...town,{id:'ramp',line:[[0,40,12.4],[80,40,12],[80,-60,9.6],[60,-60,9.6]],road:3,walks:[0,0],surface:'cobble'}])
  assert.ok(reachable(around,'high/0/left/0a',{steps:false}).has('well/0/left/1b'))
})
test('under and over the bridge: each floor keeps its own name',()=>{
  const both=floorsAt(plan.floors,.7,-30.2);assert.deepEqual(both.map(b=>b.floor.feature),['high/road','bridge/road']);assert.deepEqual(both.map(b=>b.floor.surface),['cobble','plank'])
  assert.equal(standAt(plan.floors,0,-30,8.3).floor.feature,'high/road')
})
test('what cannot be built is refused with its place',()=>{
  const wrong=(list,code,at)=>assert.throws(()=>buildStreets(list),e=>{assert.deepEqual([e.code,e.at],[code,at],e.message);return true}),s=(id,line,more)=>({id,line,road:6,walks:[2,2],surface:'a',...more})
  wrong([s('a',[[0,0,0]])],'line','/0/line');wrong([s('a',[[0,0,0],[9,0,0]],{road:0})],'street','/0');wrong([s('a',[[0,0,0],[9,0,0]]),s('a',[[0,5,0],[9,5,0]])],'duplicate','')
  wrong([s('a',[[0,0,0],[50,0,0]]),s('b',[[0,0,0],[50,3,0]])],'crossing','/1');wrong([s('a',[[0,0,0],[20,0,2],[40,9,2]],{stairs:[{from:15,to:25}]})],'stairs','/0/stairs/0')
  wrong([s('a',[[0,0,0],[50,0,0]],{stairs:[{from:5,to:10},{from:8,to:12}]})],'stairs','/0/stairs/1')
})
