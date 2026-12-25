// MOD_13. Styles, openings and frontages of world-builder, in an invented hill town with invented styles.
import test from 'node:test'
import assert from 'node:assert/strict'
import {buildStreets,checkStyle,cutLots,designHouse,facing,formBlocks,overlap,placeHouse,ringArea,simple,standAt,wallsOf} from 'world-builder'
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,`${a} is not ${b}`)
const cottage={id:'cottage',floors:[1,2],storey:[2.7,3.1],bay:[2.4,3.4],door:{width:1,height:2.1},window:{width:1,height:1.2,sill:.9},walls:['lime','clay']}
const arcade={id:'arcade',floors:[2,3],storey:[3.6,4.2],bay:[3,3.8],least:8,door:{width:1.6,height:2.6},window:{width:1.2,height:1.9,sill:.7},shop:{share:.6,width:2.2,height:2.5,sill:.4},balconies:.5,walls:['brick']}
const catalogue={styles:[cottage,arcade],seed:11,generator:1,pack:'hill'}
const s=(id,line)=>({id,line,road:6,walks:[2,2],surface:'cobble'})
// 7 % along two streets, level along the others, and one that bends.
const plan=buildStreets([s('a',[[0,0,10],[70,0,14.9]]),s('b',[[70,0,14.9],[70,-60,14.9]]),s('c',[[0,-60,10],[34,-64,12.3],[70,-60,14.9]]),s('d',[[0,0,10],[0,-60,10]])]),[block]=formBlocks(plan),{lots}=cutLots(block)
const houses=lots.map(l=>({l,h:placeHouse(l,designHouse({id:l.id,walls:wallsOf(l)},catalogue))}))

test('every door can be reached from the sidewalk with a small step, and floors are level',()=>{
  assert.ok(houses.length>15,String(houses.length));let doors=0
  for(const {l,h} of houses){
    assert.ok(h.doors.length>=1,h.id)
    for(const d of h.doors){doors++
      assert.ok(Math.abs(d.step)<=.2+1e-3,`${d.id} ${d.step}`);assert.equal(d.at[1],h.floor)
      const ground=standAt(plan.floors,d.approach[0],d.approach[2],d.approach[1],.1,.1);assert.ok(ground,`${d.id} has no ground in front`);near(ground.y,d.approach[1],.05)
      // Walking in leads from the street into the lot.
      const [x,z]=facing(d.yaw),inside=[d.at[0]+x*.5,d.at[2]+z*.5],box=[[-.1,-.1],[-.1,.1],[.1,.1],[.1,-.1]].map(([u,v])=>[inside[0]+u,inside[1]+v]);near(overlap({ring:l.ring},{ring:box}),.04,1e-6)
      assert.ok(overlap({ring:l.ring},{ring:box.map(([u,v])=>[u-x,v-z])})<1e-6)
    }
  }
  assert.ok(doors>=houses.length)
})
test('what blocks the way is closed, and reaches from below the ground to the top',()=>{
  for(const {l,h} of houses){assert.ok(simple(h.solid.ring)&&ringArea(h.solid.ring)>0);assert.ok(h.solid.from<Math.min(...l.front.map(p=>p[1]))-.4);near(h.solid.to,h.floor+h.design.height,1e-3)}
})
test('openings stay in their wall, apart from each other and above the ground',()=>{
  for(const {h} of houses)for(const w of h.walls)for(const [i,o] of w.openings.entries()){
    assert.ok(o.left>=.3-1e-9&&o.right<=w.width-.3+1e-9&&o.top<=h.design.height-.25+1e-9,o.id);const side=u=>w.left[1]+(w.right[1]-w.left[1])*u/w.width
    if(o.kind!=='door')assert.ok(h.floor+o.bottom>=Math.max(side(o.left),side(o.right))-1e-9,o.id)
    for(const p of w.openings.slice(0,i))assert.ok(p.right<=o.left||o.right<=p.left||p.top<=o.bottom||o.top<=p.bottom)
  }
  assert.ok(houses.some(({h})=>h.walls.length>1),'no house at a bend');assert.ok(new Set(houses.map(({h})=>h.design.style)).size===2)
})
const base={id:'x',walls:[12]},plain=designHouse(base,{...catalogue,styles:[cottage]})
test('a rule changes only what it names',()=>{
  const look=(rule)=>designHouse({...base,rule},{...catalogue,styles:[cottage]})
  assert.deepEqual(look({}),plain);const other=look({wall:'blue'});assert.deepEqual({...other,wall:plain.wall,set:[]},plain)
  const key=plain.openings.find(o=>o.kind==='window').id,shut=look({openings:{[key]:{kind:'none'}}});assert.deepEqual(shut.openings,plain.openings.filter(o=>o.id!==key));assert.deepEqual(shut.set,['openings/'+key])
  const wide=look({openings:{[key]:{width:1.4,name:'baker.window'}}}).openings.find(o=>o.id===key);near(wide.right-wide.left,1.4);assert.equal(wide.name,'baker.window')
  const bays=plain.walls[0].bays,entry=(Number(plain.entry.split('/')[2])+1)%bays,moved=look({entry});assert.equal(moved.entry,`0/0/${entry}`);assert.equal(moved.openings.find(o=>o.id===moved.entry).kind,'door');assert.equal(moved.openings.find(o=>o.id===plain.entry).kind,'window')
  // A landmark keeps its lot and door, and a new neighbour changes nothing.
  assert.equal(look({model:'chapel'}).model,'chapel');assert.deepEqual(designHouse(base,{...catalogue,styles:[cottage]}),plain)
})
test('on a steep street a second door goes, unless a mission needs it',()=>{
  const lot={id:'steep',front:[[0,0,0],[12,1.8,0]],ring:[[0,0],[12,0],[12,-8],[0,-8]]},two={...cottage,bay:[3,3]},house=rule=>placeHouse(lot,designHouse({id:'steep',walls:wallsOf(lot),rule},{...catalogue,styles:[two]}))
  const h=house({entry:0,floors:2});near(h.floor,.225+.06,1e-3);assert.ok(h.dropped.includes('0/0/3'),'the window at the upper end lies in the ground')
  assert.throws(()=>house({entry:0,source:'photo 3',openings:{'0/0/3':{kind:'door',name:'errand.end'}}}),e=>e.code==='house'&&e.at==='/openings/0~10~13'&&/step of -/.test(e.message))
  assert.equal(house({entry:0,openings:{'0/1/3':{name:'lookout'}},floors:2}).walls[0].openings.find(o=>o.name).id,'0/1/3')
})
test('bad styles and rules are refused with place and source',()=>{
  const bad=(rule,at,words)=>assert.throws(()=>designHouse({...base,rule:{source:'photo 9',...rule}},{...catalogue,styles:[cottage]}),e=>{assert.deepEqual([e.code,e.at],['house',at],e.message);assert.match(e.message,words);assert.match(e.message,/photo 9/);return true})
  bad({style:'castle'},'/style',/castle/);bad({entry:9},'/entry',/bays 0 to/);bad({openings:{'0/9/0':{}}},'/openings/0~19~10',/no opening/);bad({openings:{[plain.entry]:{kind:'none'}}},'/openings/'+plain.entry.replaceAll('/','~1'),/main door/);bad({openings:{'0/0/0':{kind:'shop'}},entry:1},'/openings/0~10~10',/shop/);bad({height:1.8},'/openings/0~10~10',/storey/)
  assert.throws(()=>checkStyle({...cottage,door:{width:2.4,height:2}},'/styles/0'),e=>e.at==='/styles/0/door');assert.throws(()=>designHouse({id:'x',walls:[3]},catalogue),/too narrow/)
})
