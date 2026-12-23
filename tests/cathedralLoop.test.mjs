// QA_19: the Cathedral loop plan of tools/cathedralLoop.mjs, driven through
// the real traversal with the same keyboard and joystick steering the
// production browser runs use. Browser evidence: tasks/evidence/QA_19.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'
import {
  ACCESS, DOORS, GATE, PACES, RAIL_STOP, REF_VIEWS, SPEED, START, STREETS, TOUCH_WALK,
  keysCommand, loop, simulate, steer, wish,
} from '../tools/cathedralLoop.mjs'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {createTraversal,cathedral,radius}=await server.ssrLoadModule('/src/traversal.ts')
const {market}=await server.ssrLoadModule('/src/mercaderes/route.ts')
const {exits,barrierLimit}=await server.ssrLoadModule('/src/barriers.ts')
const {portalDimensions}=await server.ssrLoadModule('/src/portalStairs.ts')
const {insideNave,passageName,lane}=await server.ssrLoadModule('/src/passageLayout.ts')
const {catalinaName}=await server.ssrLoadModule('/src/santaCatalina/layout.ts')
const {districtName}=await server.ssrLoadModule('/src/sanFrancisco/contracts.ts')
await server.close()
// The plan was made for the rail that ENV_75 took away. Look at it with Puente Grau closed.
globalThis.location={search:'?grau=off'}
const before=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const closed=await before.ssrLoadModule('/src/barriers.ts')
await before.close()
delete globalThis.location
const player=([x,z])=>createTraversal(portalDimensions.bays,portalDimensions.floor,{x,z})

// The text that E or Explorar shows, as src/walk.ts composes it.
function announce({x,z}){
  const local=cathedral.local({x,z})
  if(insideNave(local.x,local.z))return 'Catedral de Arequipa · Nave'
  const street=catalinaName(x,z)??districtName(x,z)??passageName(x,z)
  if(street)return street
  if(Math.max(Math.abs(x),Math.abs(z))<14)return 'Pileta'
  return 'Plaza de Armas'
}

test('the door axes and rail stops agree with the Cathedral frame and the barricades',()=>{
  for(const d of DOORS){
    for(const [point,z] of [[d.out,6],[d.in,-6]]){
      const w=cathedral.world(d.local,z)
      assert.ok(Math.hypot(w.x-point[0],w.z-point[1])<.01,'door '+d.local)
    }
  }
  const rear=closed.exits.filter(e=>e.axis==='z' && e.at<-100 && e.id!=='jerusalen-4')
  assert.equal(rear.length,1)
  for(const {outer,inner} of [STREETS.west]){
    const rail=rear.find(e=>e.lo===Math.min(outer,inner) && e.hi===Math.max(outer,inner))
    assert.ok(rail,'rail between '+outer+' and '+inner)
    // A step straight at the rail stops exactly at RAIL_STOP.
    const from={x:(outer+inner)/2,z:-494},to={x:from.x,z:-505}
    const f=closed.barrierLimit(from,to,radius)
    assert.ok(Math.abs(from.z+(to.z-from.z)*f-RAIL_STOP)<.001)
  }
  assert.equal(barrierLimit({x:65,z:-124},{x:65,z:-135}),1)
  assert.equal(GATE.rear,lane.rear)
})

test('the REF_05 review cameras match the published table',()=>{
  const table=readFileSync(new URL('../tasks/evidence/REF_05/README.md',import.meta.url),'utf8').replaceAll('−','-')
  const rows=[...table.matchAll(/\| ([A-Z][a-z ]+) \| \((-?[\d.]+), (-?[\d.]+)\) → \((-?[\d.]+), (-?[\d.]+)\) \|/g)]
  assert.equal(rows.length,4)
  for(const [,label,...n] of rows){
    const v=REF_VIEWS.find(r=>r.label===label)
    assert.ok(v,label)
    assert.deepEqual([...v.from,...v.to],n.map(Number))
  }
  assert.ok(REF_VIEWS.some(v=>v.label==='Rear doorway'))
})

test('keyboard and joystick commands produce the intended paces',()=>{
  assert.deepEqual(wish(keysCommand('wd','sprint')),{x:1,z:-1,sprint:true})
  const walk=wish({stick:[22,0]}),run=wish({stick:[0,-44]}),sprint=wish({stick:[72,0]})
  assert.ok(Math.hypot(walk.x,walk.z)<.9 && !walk.sprint)
  assert.ok(Math.hypot(run.x,run.z)>=.999 && !run.sprint)
  assert.ok(sprint.sprint)
  // A keyboard walk lifts every key before the automatic run would begin.
  const state={}
  let released=false
  for(let t=0;t<2;t+=.04)if(!steer(state,{x:0,z:0},[0,-50],{input:'keyboard',pace:'walk',now:t}).keys.size)released=t<2
  assert.ok(released)
})

// The complete production plan, from the spawn, at every pace and input.
for(const input of ['keyboard','touch'])for(const pace of PACES)for(const direction of ['west','east']){
  const hz=pace==='sprint'?(input==='touch'?30:120):60
  test(input+' '+pace+' loop '+(direction==='west'?'via Santa Catalina first':'via the Cathedral front first')+' at '+hz+' Hz',()=>{
    const p=player([0,35])
    const {log,seconds}=simulate(p,[...ACCESS,...loop(direction)],{input,pace,hz,announce})
    const goes=log.filter(e=>e.op==='go')
    for(const e of goes)assert.ok(Math.hypot(e.feet.x-e.to[0],e.feet.z-e.to[1])<1.2,'missed '+e.to)
    // Each street, the lane and the front are long enough to reach the pace.
    const long=goes.filter(e=>e.speed>0)
    const top=Math.max(...long.map(e=>e.speed))
    // A held partial joystick walks below the 2.2 m/s keyboard walk.
    const cruise=input==='touch' && pace==='walk'?TOUCH_WALK:SPEED[pace]
    assert.ok(Math.abs(top-cruise)<.05,pace+' peaked at '+top)
    for(const e of goes.filter(e=>e.jump!==undefined))assert.ok(e.jump>.6,'jump '+e.jump)
    for(const e of log.filter(e=>e.op==='explore'))assert.ok(e.text.includes(e.expect),e.expect+' at '+JSON.stringify(e.feet)+': '+e.text)
    const pushes=log.filter(e=>e.op==='push')
    assert.equal(pushes.length,1)
    for(const e of pushes){
      if(e.bound.zMin!==undefined)assert.ok(e.worst.z>=e.bound.zMin-1e-6,e.label+' crossed to '+e.worst.z)
      if(e.bound.zMax!==undefined)assert.ok(e.worst.z<=e.bound.zMax+1e-6,e.label+' entered '+e.worst.z)
      assert.ok(Math.abs(e.worst.z-(e.bound.zMin??e.bound.zMax))<.001,e.label+' missed contact '+JSON.stringify(e.worst))
      if(e.label!=='gate'){
        const [side,end]=e.label.split('-')
        assert.ok(Math.abs(e.worst.x-STREETS[side][end])<1.6,e.label+' missed end '+JSON.stringify(e.worst))
      }
      assert.ok(e.jump>.6 && e.reached && e.recovered,e.label)
    }
    assert.deepEqual(log.filter(e=>e.op==='explore' && e.expect==='Nave').length,3)
    const end=goes.at(-1).feet
    assert.ok(Math.hypot(end.x-START[0],end.z-START[1])<.5)
    assert.ok(seconds<(pace==='walk'?480:300),'loop took '+seconds)
  })
}

// All barricades, both ends, head on and into the corner, with jumps.
test('every barricade end holds a sprint and a jump at 30 and 120 Hz, then lets the player walk away',()=>{
  for(const {axis,at,lo,hi,side:open,flush} of exits)for(const end of [lo,hi])for(const hz of [30,120]){
    const along=axis==='x'?'z':'x'
    // Both arms of Mercaderes are north of the plaza. Approach from
    // the street centre, including at the south end of each crossing.
    const arm=axis==='z' && market.crossings.find(j=>j.x0===lo && j.x1===hi)
    const center=at< -20?-56.8:65
    // The rail east of San Francisco on Puente Grau is reached from the west.
    const side=open??(at===24?-1:arm?Math.sign(arm.z-at):axis==='x' && hi<-150?Math.sign(center-at):at<0?1:-1)
    const inward=end===lo?1:-1
    // Beside a flush rail stands a house in the same line, not a corner.
    for(const slant of flush?[0]:[0,-1]){
      const start={[axis]:at+side*2.2,[along]:end+inward*(slant===0?.7:2.3)}
      const p=player([start.x,start.z])
      assert.ok(Math.hypot(p.feet.x-start.x,p.feet.z-start.z)<1e-6)
      const dir={[axis]:-side,[along]:slant*inward}
      let worst=Infinity
      for(let i=0;i<hz*1.5;i++){
        p.step(1/hz,dir.x,dir.z,true,i===Math.round(hz*.2))
        worst=Math.min(worst,side*(p.feet[axis]-at))
      }
      assert.ok(worst>=.68-1e-6,[axis,at,end,hz,slant,worst].join(' '))
      assert.ok(Math.abs(worst-.68)<.001,JSON.stringify({axis,at,end,slant,worst}))
      const back={x:p.feet.x,z:p.feet.z}
      for(let i=0;i<hz;i++)p.step(1/hz,-dir.x,-dir.z,false,false)
      assert.ok(Math.hypot(p.feet.x-back.x,p.feet.z-back.z)>1.5,'stuck at '+[axis,at,end])
    }
  }
})
