// MOD_12. Blocks and lots of world-builder: an invented town, and the lots of GEO_06 as control.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {areaOfArea,buildStreets,cutLots,formBlocks,overlap,ringArea,simple} from 'world-builder'
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,`${a} is not ${b}`),s=(id,line,more)=>({id,line,road:6,walks:[2,2],surface:'cobble',...more})
const refused=(f,at,words)=>assert.throws(f,e=>{assert.deepEqual([e.code,e.at],['lots',at],e.message);assert.match(e.message,words);return true})
// Two blocks side by side on a slope, one with a dead end inside, and a street that leads away.
const town=[s('north',[[-60,-80,4],[0,-80,4],[50,-80,4],[90,-80,4]]),s('south',[[-60,0,8],[0,0,8],[50,0,8]]),
  s('west',[[-60,0,8],[-60,-80,4]]),s('middle',[[0,0,8],[0,-80,4]]),s('east',[[50,0,8],[60,-40,6],[50,-80,4]]),s('blind',[[-60,-40,6],[-35,-40,6]],{road:3,walks:[0,0]})]
town[2].line.splice(1,0,[-60,-40,6])
const blocks=formBlocks(buildStreets(town)),[left,right]=[blocks.find(b=>b.sides.some(e=>e.id.startsWith('blind'))),blocks.find(b=>b.sides.some(e=>e.id.startsWith('east')))]

test('areas with inner corners and holes',()=>{
  const L=[[0,0],[0,4],[2,4],[2,2],[4,2],[4,0]],box=(x,z,w)=>[[x,z],[x,z+w],[x+w,z+w],[x+w,z]]
  near(Math.abs(ringArea(L)),12);near(overlap({ring:L},{ring:box(1,1,2)}),3);near(overlap({ring:box(1,1,2)},{ring:[...L].reverse()}),3);near(overlap({ring:L},{ring:L}),12)
  near(overlap({ring:box(0,0,4),holes:[box(1,1,2)]},{ring:box(0,0,2)}),3);near(areaOfArea({ring:box(0,0,4),holes:[box(1,1,2)]}),12);assert.equal(overlap({ring:box(0,0,1)},{ring:box(1,0,1)}),0)
  assert.ok(simple(L));assert.ok(!simple([[0,0],[2,2],[2,0],[0,2]]))
})
test('blocks lie between the streets, also with a dead end inside',()=>{
  assert.equal(blocks.length,2);for(const b of blocks){assert.ok(ringArea(b.ring)>0);assert.ok(simple(b.ring))}
  // 50 by 70 m, less the lane: 3 m wide from the edge of West Street to its end.
  near(ringArea(left.ring),50*70-3*20,.2);// North, south, middle, two parts of West Street and both sides of the lane.
  assert.equal(left.sides.length,7)
  const other=formBlocks(buildStreets([...town].reverse()));assert.deepEqual(other.map(b=>[b.id,Math.round(ringArea(b.ring)*100)]),blocks.map(b=>[b.id,Math.round(ringArea(b.ring)*100)]))
  assert.deepEqual(formBlocks(buildStreets([s('a',[[0,0,0],[50,0,0]]),s('b',[[0,0,0],[0,50,0]])])),[])
})
const sound=(block,lots,reserved=[])=>lots.forEach((l,i)=>{
  near(overlap({ring:l.ring},{ring:block.ring}),areaOfArea({ring:l.ring}),2e-3)
  for(const o of [...lots.slice(0,i),...reserved])assert.ok(overlap({ring:l.ring},o)<2e-3,`${l.id} and ${o.id}`)
  // Its front lies on the edge of the street, height included.
  const side=block.sides.find(e=>e.id===l.side).points,on=p=>side.slice(1).some((b,k)=>{const a=side[k],d=Math.hypot(b[0]-a[0],b[2]-a[2]),u=((p[0]-a[0])*(b[0]-a[0])+(p[2]-a[2])*(b[2]-a[2]))/d/d;return u>-1e-9&&u<1+1e-9&&Math.hypot(...[0,1,2].map(k=>a[k]+(b[k]-a[k])*u-p[k]))<1e-6})
  assert.ok(l.front.every(on),l.id)
})
test('lots fill the sides, never touch each other and never leave the block',()=>{
  for(const b of blocks){const {lots,conflicts}=cutLots(b);assert.ok(lots.length>12,String(lots.length));assert.deepEqual(conflicts,[]);sound(b,lots);assert.equal(new Set(lots.map(l=>l.id)).size,lots.length);assert.deepEqual(cutLots(b).lots,lots);for(const l of lots)assert.ok(l.to-l.from>=6)}
})
test('no lot is lost at a bend, whichever way it turns',()=>{
  for(const z of [-88,-72]){
    const [b]=formBlocks(buildStreets([s('low',[[0,0,0],[80,0,0]]),s('up',[[0,-80,0],[37,z,0],[80,-80,0]]),s('l',[[0,0,0],[0,-80,0]]),s('r',[[80,0,0],[80,-80,0]])])),{lots}=cutLots(b,{depths:[14]}),up=lots.filter(l=>l.side.startsWith('up')).sort((a,c)=>a.from-c.from)
    sound(b,lots);up.slice(1).forEach((l,i)=>near(l.from,up[i].to));assert.ok(up.some(l=>l.front.length>2));// The first corner belongs to the side before, 14 m deep. From there to the last corner nothing is empty.
    const side=b.sides.find(e=>e.id.startsWith('up')).points,length=side.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-side[i][0],p[2]-side[i][2]),0);assert.ok(up[0].from<18);near(up.at(-1).to,length,1e-6)
  }
})
const chapel={id:'chapel',kind:'landmark',source:'survey 4',ring:[[-55,-30],[-55,-12],[-40,-12],[-40,-30]]},way={id:'yard way',kind:'access',source:'map 7',ring:[[-30,-20],[-30,-5],[-26,-5],[-26,-20]]}
test('landmarks and ways in stay free, and a set lot comes first',()=>{
  const south=left.sides.find(e=>e.id.startsWith('south')),set=[{id:'inn',side:south.id,from:30,to:47,depth:12,source:'photo 12'}],{lots,conflicts}=cutLots(left,{reserved:[chapel,way],set})
  assert.deepEqual(conflicts,[]);sound(left,lots,[chapel,way]);assert.equal(lots[0].id,'inn');assert.equal(lots[0].source,'photo 12');near(lots[0].to-lots[0].from,17);assert.ok(lots.length>6)
  // A lot far from all this is the same as without them.
  const plain=new Map(cutLots(left).lots.map(l=>[l.id,l])),north=lots.filter(l=>l.side.startsWith('north'));assert.ok(north.length);for(const l of north)assert.deepEqual(plain.get(l.id),l)
})
test('known things that disagree are listed with their sources, and nothing is cut to fit',()=>{
  const house={id:'house',kind:'building',source:'map 9',ring:[[-45,-20],[-45,-8],[-33,-8],[-33,-20]]},out={id:'mill',kind:'building',source:'map 10',ring:[[-8,-40],[-8,-30],[2,-30],[2,-40]]}
  const {lots,conflicts}=cutLots(left,{reserved:[chapel,house,out]});sound(left,lots,[chapel,house,out])
  assert.deepEqual(conflicts.map(c=>[c.id,c.with,Math.round(c.squareMetres),c.sources]),[['house','chapel',40,['map 9','survey 4']],['mill',left.id,70,['map 10']]])
})
test('a set lot that does not fit is refused with its place, source and rival',()=>{
  const side=left.sides.find(e=>e.id.startsWith('south')).id,lot={id:'inn',side,from:30,to:42,depth:12,source:'photo 12'},cut=(...set)=>()=>cutLots(left,{reserved:[chapel],set})
  refused(cut(lot,{...lot,id:'shop',from:40,to:50}),'/set/1',/shop \(photo 12\) takes 24\.0 m² of inn/);refused(cut({...lot,from:2,to:14}),'/set/0',/of chapel \(survey 4\)/);refused(cut({...lot,depth:90}),'/set/0',/leaves the block/)
  refused(cut(lot,lot),'/set/1',/twice/);refused(cut({...lot,side:'x'}),'/set/0',/no side/);refused(cut({...lot,to:99}),'/set/0',/needs 0 to 50/);refused(()=>cutLots(left,{depths:[5,8]}),'',/falling/)
})
test('control: the proposed lots of GEO_06',()=>{
  const {blocks}=JSON.parse(readFileSync('tasks/evidence/GEO_06/blocks.json','utf8')),found=[]
  for(const b of blocks){
    // Its ring, turned counter-clockwise, cut at its four corners. Its order: Santa Catalina, San Francisco, north, south.
    let ring=b.boundary.coordinates[0].slice(0,-1);if(ringArea(ring)<0)ring.reverse()
    const at=b.corners.map(c=>ring.findIndex(p=>Math.hypot(p[0]-c.xz[0],p[1]-c.xz[1])<1e-3)),[nw,ne,sw,se]=at,path=(i,j)=>{const out=[ring[i]];while(i!==j){i=(i+1)%ring.length;out.push(ring[i])}return out.map(([x,z])=>[x,0,z])}
    const names=b.id.split('-'),sides=[['santa',path(nw,sw)],['francisco',path(se,ne)],[names[1],path(ne,nw)],[names[0],path(sw,se)]].map(([id,points])=>({id,points}))
    const shapes=(g,id,kind)=>(g.type==='Polygon'?[g.coordinates]:g.coordinates).map((c,i)=>({id:id+i,kind,source:'GEO_06',ring:c[0].slice(0,-1),holes:c.slice(1).map(h=>h.slice(0,-1))}))
    const reserved=[...shapes(b.protected,'protected','access'),...b.mapped.flatMap(m=>shapes(m.mask,m.id,'building'))],{lots}=cutLots({id:b.id,ring,sides},{reserved});sound({ring,sides},lots,reserved)
    assert.equal(lots.length,b.inferred.length)
    for(const old of b.inferred){
      // Both ends of the old front, within 2 mm.
      const same=lots.find(l=>[old.front[0],old.front.at(-1)].every(p=>[l.front[0],l.front.at(-1)].some(q=>Math.hypot(p[0]-q[0],p[1]-q[2])<.002)));assert.ok(same,old.id)
      if(same.depth!==old.depth)found.push([old.id,old.depth,same.depth])
    }
  }
  // GEO_06 kept a lot that lost up to 15 % of its area. Here a lot is whole or takes the next depth.
  assert.deepEqual(found,[['moral-ugarte/moral/82416',11,5],['ugarte-zela/zela/25232',14,5],['ugarte-zela/ugarte/44813',8,11]])
})
