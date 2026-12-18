import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const {sanFranciscoLayout,defaultProfile,mappedAxis}=await server.ssrLoadModule('/src/sanFrancisco/layout.ts')
const passage=await server.ssrLoadModule('/src/passageLayout.ts')
await server.close()
const ref=JSON.parse(readFileSync('tasks/evidence/REF_06/layout.json','utf8'))
const layout=sanFranciscoLayout()
const near=(a,b,e=1e-9,m='')=>assert.ok(Math.abs(a-b)<=e,`${m} ${a} vs ${b}`)

test('stations run in order from the plaza to the portal and match the mapped legs',()=>{
  const ids=layout.stations.map(s=>s.id)
  assert.deepEqual(ids,['plaza-approach','passage','rail','blend-end','moral','ugarte','zela','fence','portal'])
  for(let i=1;i<layout.stations.length;i++){
    assert.ok(layout.stations[i].z<layout.stations[i-1].z)
    assert.ok(layout.stations[i].distance>layout.stations[i-1].distance)
  }
  const at=id=>layout.stations.find(s=>s.id===id)
  // REF_06 straight distances: 64.6, 122.5 and 123.9 m between mapped junctions.
  near(at('moral').distance,64.6,.5,'passage to Moral')
  near(at('ugarte').distance-at('moral').distance,122.5,.5,'Moral to Ugarte')
  near(at('zela').distance-at('ugarte').distance,123.9,.5,'Ugarte to Zela')
  near(at('portal').distance-at('zela').distance,22,1.5,'Zela to portal')
  assert.equal(at('passage').distance,0)
  assert.deepEqual(layout.crossings.map(c=>c.cross),['Moral','Ugarte','Zela'])
  assert.deepEqual(layout.crossings.map(c=>c.name),['Calle Moral','Calle Ugarte','Calle Francisco de Zela'])
  assert.match(layout.attribution,/OpenStreetMap/)
})

test('the existing approach is untouched up to the rail and the section then follows the map',()=>{
  const [approach]=[passage.approaches[1]]
  const existing=[passage.lane.east,passage.lane.east+2.1,approach.x-2.1,approach.outer]
  for(let z=-72;z>=-127;z-=.25)assert.deepEqual(layout.section(z).edges,existing)
  // The gate stays on the left wall line.
  assert.equal(layout.section(ref.gameGate[1]).edges[0],ref.gameGate[0])
  const end=layout.section(-127-defaultProfile.blendLength)
  const shift=mappedAxis(end.z)-mappedAxis(-127)
  ref.provisional.profilesWestToEast.C.forEach((x,i)=>near(end.edges[i],x+shift,1e-9))
  // Beyond the blend the axis keeps a constant offset from the mapped centre.
  const offsets=[-200,-300,-420].map(z=>layout.section(z).axis-mappedAxis(z))
  for(const o of offsets)near(o,offsets[0],1e-9)
  // No curb or wall line drifts more than 10 cm per metre of travel (5.7°).
  for(let z=-127;z>-431;z-=.5){
    const a=layout.section(z).edges,b=layout.section(z-.5).edges
    for(let i=0;i<4;i++)assert.ok(Math.abs(a[i]-b[i])<=.05,'edge jump at '+z)
  }
})

for(const [label,grade] of [['flat',undefined],['graded',{'passage-moral':.012,'moral-ugarte':-.008,'ugarte-zela':.02}]])
test(`ground stays continuous in both directions, ${label}`,()=>{
  const l=sanFranciscoLayout(grade?{grade}:{})
  // The passage mouth and every crossing meet the cobbles at street level.
  const join=l.section(-127)
  for(let x=join.edges[0];x<=join.edges[3];x+=.1)near(l.height(x,-127),passage.streetLevel,1e-12,'join')
  const slope=l.profile.curbHeight/l.profile.curbRun
  for(const dir of [1,-1]){
    const zs=[];for(let z=-127;z>=-426.7;z-=.1)zs.push(+z.toFixed(2))
    if(dir<0)zs.reverse()
    for(let x=56;x<84;x+=.37){
      let last
      for(const z of zs){
        const h=l.height(x,z)
        if(h!==undefined && last!==undefined)assert.ok(Math.abs(h-last)<=slope*.1+.0025,`step at ${x},${z} going ${dir}`)
        last=h
      }
    }
  }
  for(const c of l.crossings){
    const s=l.section(c.z)
    near(l.height(s.axis,c.z),l.section(c.z).street,1e-12)
    // Each walk steps down into the carriageway at a kerb ramp beside the wall.
    const curbZ=c.zone.z1-l.profile.cross[c.cross].walk
    for(const x of [(s.edges[0]+s.edges[1])/2,(s.edges[2]+s.edges[3])/2]){
      near(l.height(x,curbZ),l.section(curbZ).street,1e-12)
    }
  }
})

test('rounded corners keep a clear walk and closures seal every cross-street arm',()=>{
  for(const c of layout.crossings){
    assert.equal(c.corners.length,4)
    for(const k of c.corners){
      assert.ok(k.clearance>=1.5,`${k.id} clear ${k.clearance}`)
      // The arc itself is road and the sidewalk returns behind it.
      const sx=k.side==='left'?-1:1,sz=k.near?1:-1
      const outside={x:k.centre.x-sx*k.radius*.9,z:k.centre.z-sz*k.radius*.9}
      near(layout.height(outside.x,outside.z),layout.section(outside.z).street,1e-12,k.id)
      assert.ok(layout.height(k.building.x+sx*-.2,k.building.z+sz*-.2)>layout.section(k.building.z).street)
    }
    const [w,e]=c.closures
    assert.equal(layout.height(w.at-.1,c.z),undefined)
    assert.equal(layout.height(e.at+.1,c.z),undefined)
    assert.notEqual(layout.height(w.at+.1,c.z),undefined)
  }
  const ids=layout.closures.map(c=>c.id)
  assert.deepEqual(ids,['moral-west','moral-east','ugarte-west','ugarte-east','zela-west','zela-east'])
  // The Zela west closure leaves the park walk inside the playable area.
  assert.ok(layout.closures[4].at<ref.ways['110817424'].xz.at(-1)[0])
  assert.notEqual(layout.height(ref.ways['110817424'].xz.at(-1)[0],layout.crossings[2].z),undefined)
})

test('only Moral carries traffic, one way toward decreasing X',()=>{
  const [moral,ugarte,zela]=layout.crossings
  assert.deepEqual(moral.traffic,{oneway:true,direction:{x:-1,z:0}})
  assert.equal(ugarte.traffic,null)
  assert.equal(zela.traffic,null)
  assert.ok(moral.road.x0<moral.zone.x0 && moral.road.x1>moral.zone.x1)
})

test('frontages, planters and clear paths leave the narrowest strip documented',()=>{
  assert.deepEqual(layout.frontages.map(f=>f.id),['passage-moral-left','passage-moral-right','moral-ugarte-left','moral-ugarte-right','ugarte-zela-left','ugarte-zela-right'])
  for(const f of layout.frontages){
    for(const p of f.line)near(p.x,layout.section(p.z).edges[f.side==='left'?0:3],1e-9)
    assert.equal(f.footprint.length,f.line.length*2)
  }
  for(const p of layout.planters){
    for(const [i,o] of p.outer.entries()){
      const e=layout.section(o.z).edges
      assert.ok(o.x>e[1]-1e-9 && o.x<e[2]+1e-9 && p.inner[i].x>e[1] && p.inner[i].x<e[2])
    }
    // Planters stop short of each crossing.
    for(const c of layout.crossings)assert.ok(p.to>=c.zone.z1+layout.profile.planters.gap-1e-9 || p.from<=c.zone.z0-layout.profile.planters.gap+1e-9)
  }
  const widths=Object.fromEntries(layout.paths.map(p=>[p.id,Math.min(...p.samples.map(s=>s.width))]))
  near(widths['left-walk'],2.1,1e-9)
  near(widths['right-walk'],3.8,1e-9)
  assert.ok(widths.centre>=6)
  // Beyond the 30 m blend the left walk is the narrowest at 2.7 m.
  const after=layout.paths[0].samples.filter(s=>s.z<=-157)
  near(Math.min(...after.map(s=>s.width)),2.7,1e-9)
})

test('church, park and memorial come from the frozen map',()=>{
  assert.deepEqual([layout.church.portal.x,layout.church.portal.z],ref.provisional.portal)
  assert.deepEqual([layout.church.fence.x,layout.church.fence.z],ref.provisional.fenceOpening)
  near(layout.church.tower.x,59.2,.05)
  near(layout.church.tower.z,-459.6,.05)
  const park=layout.park.footprint
  assert.ok(Math.max(...park.map(p=>p.x))<layout.park.memorial.x && layout.park.memorial.x<layout.church.portal.x)
  // Park on the viewer's left, church axis ahead.
  assert.ok(park.every(p=>p.x<layout.section(-426).edges[0]))
})

test('sightlines from the gate reach the portal and the tower above the low roofs',()=>{
  const gate=layout.cameras.find(c=>c.id==='gate-portal')
  const portal=layout.sightline(gate.position,gate.target)
  assert.equal(portal.clear,true)
  const t=layout.church.tower
  const tower=layout.sightline(gate.position,[t.x,t.height,t.z])
  assert.equal(tower.clear,true)
  // Raising the Moral–Ugarte left roofs by one storey hides the tower top.
  const tall=sanFranciscoLayout({roofs:{...defaultProfile.roofs,'moral-ugarte':{left:11,right:8}}})
  assert.equal(tall.sightline(gate.position,[t.x,t.height,t.z]).clear,false)
  const back=layout.cameras.find(c=>c.id==='forecourt-back')
  assert.equal(layout.sightline(back.position,back.target).clear,true)
  for(const c of layout.cameras){
    assert.equal(c.position[1],1.65)
    assert.ok(layout.sightline(c.position,c.target).clear,c.id)
  }
})

test('widening one walk moves its wall, frontage, corners and closure together',()=>{
  const target=[...defaultProfile.target]
  target[0]-=.5
  const wide=sanFranciscoLayout({target})
  for(const z of [-160,-250,-400]){
    const a=layout.section(z).edges,b=wide.section(z).edges
    near(b[0],a[0]-.5,1e-9)
    for(const i of [1,2,3])near(b[i],a[i],1e-9)
  }
  // Inside the blend the change eases in. At the rail nothing moves.
  assert.deepEqual(wide.section(-127).edges,layout.section(-127).edges)
  for(const [i,f] of wide.frontages.entries()){
    const g=layout.frontages[i]
    const dx=f.line.at(-1).x-g.line.at(-1).x
    near(dx,f.side==='left'?-.5:0,1e-9,f.id)
  }
  for(const [i,c] of wide.crossings.entries()){
    for(const [j,k] of c.corners.entries()){
      const old=layout.crossings[i].corners[j]
      near(k.building.x-old.building.x,k.side==='left'?-.5:0,1e-9)
      near(k.centre.x,old.centre.x,1e-9)
      assert.ok(k.side==='right' || k.clearance>old.clearance)
    }
    near(c.closures[1].at,layout.crossings[i].closures[1].at,1e-9)
  }
  near(Math.min(...wide.paths[0].samples.filter(s=>s.z<=-157).map(s=>s.width)),3.2,1e-9)
  for(const [i,p] of wide.planters.entries())assert.deepEqual(p.outer,layout.planters[i].outer)
})

test('the factory is pure and leaves the default profile alone',()=>{
  const before=JSON.stringify(defaultProfile)
  const a=sanFranciscoLayout({blendLength:40}),b=sanFranciscoLayout({blendLength:40})
  assert.deepEqual(a.sections,b.sections)
  assert.deepEqual(a.stations,b.stations)
  assert.equal(JSON.stringify(defaultProfile),before)
  assert.notDeepEqual(a.section(-140).edges,layout.section(-140).edges)
})

test('one continuous route carries every station distance through the forecourt to the portal',()=>{
  const {route,stations,paths}=layout
  for(let i=1;i<route.length;i++){
    assert.ok(route[i].z<route[i-1].z,'route turns back at '+i)
    near(route[i].distance-route[i-1].distance,Math.hypot(route[i].x-route[i-1].x,route[i].z-route[i-1].z),1e-9)
  }
  for(const s of stations){
    const v=route.find(r=>r.z===s.z)
    assert.ok(v,'station '+s.id+' is a route vertex')
    assert.deepEqual([v.x,v.z,v.distance],[s.x,s.z,s.distance])
    near(layout.distance(s.z),s.distance,1e-9,s.id)
  }
  // The forecourt leaves the centre path at Zela and ends at the portal.
  const path=id=>paths.find(p=>p.id===id).samples
  const forecourt=path('forecourt'),centre=path('centre'),link=path('park-link')
  const zela=stations.find(s=>s.id==='zela'),fence=stations.find(s=>s.id==='fence'),portal=stations.find(s=>s.id==='portal')
  assert.deepEqual([forecourt[0].x,forecourt[0].z],[zela.x,zela.z])
  assert.ok(centre.some(c=>c.z===zela.z && Math.abs(c.x-zela.x)<1e-9))
  assert.deepEqual([forecourt.at(-1).x,forecourt.at(-1).z],[portal.x,portal.z])
  for(let i=1;i<forecourt.length;i++)assert.ok(forecourt[i].z<forecourt[i-1].z)
  // The park link branches from the forecourt at the fence opening.
  assert.deepEqual([link[0].x,link[0].z],[fence.x,fence.z])
  assert.ok(forecourt.some(f=>f.x===link[0].x && f.z===link[0].z))
  assert.deepEqual([link.at(-1).x,link.at(-1).z],[layout.park.access.x,layout.park.access.z])
  // Zela's far wall is the fence line and cannot pass it.
  near(layout.crossings[2].zone.z0,fence.z,1e-9)
  assert.throws(()=>sanFranciscoLayout({cross:{...defaultProfile.cross,Zela:{...defaultProfile.cross.Zela,width:10}}}),RangeError)
})

test('all twelve rounded corners keep the ground continuous to the millimetre',()=>{
  const P=layout.profile,h=.005
  // Steepest legitimate change over one step: the curb run plus the kerb ramp.
  const bound=(P.curbHeight/P.curbRun+P.curbHeight/P.ramp)*h+1e-9
  // The pair reported in review sits on the Zela right near corner.
  near(layout.height(74.95322035,-425.3),layout.height(74.95322235,-425.3),1e-6,'review pair')
  let corners=0
  for(const c of layout.crossings)for(const k of c.corners){
    const sx=k.side==='left'?-1:1,sz=k.near?1:-1
    const [x0,x1]=[k.building.x+sx*.5,k.centre.x-sx*(k.radius+1)].sort((a,b)=>a-b)
    const [z0,z1]=[k.building.z-sz*(P.cross[c.cross].walk+.5),k.centre.z+sz*(k.radius+.5)].sort((a,b)=>a-b)
    let worst=0,at
    for(let z=z0;z<z1;z+=h)for(let x=x0;x<x1;x+=h){
      const a=layout.height(x,z)
      if(a===undefined)continue
      for(const [u,v] of [[x+h,z],[x,z+h]]){
        const b=layout.height(u,v)
        if(b!==undefined && Math.abs(a-b)>worst){worst=Math.abs(a-b);at=[x,z]}
      }
    }
    assert.ok(worst<=bound,`${k.id} jumps ${(worst*1000).toFixed(2)} mm near ${at}`)
    // The arc meets the San Francisco curb without a sliver, along its whole length.
    for(let z=Math.min(k.centre.z,k.centre.z-sz*k.radius);z<=Math.max(k.centre.z,k.centre.z-sz*k.radius);z+=.01){
      const curb=layout.section(z).edges[k.side==='left'?1:2]
      for(const e of [1e-6,1e-4,.01]){
        const a=layout.height(curb+sx*e,z),b=layout.height(curb+sx*(e+1e-6),z)
        if(a!==undefined && b!==undefined)assert.ok(Math.abs(a-b)<1e-5,`${k.id} sliver at ${z}`)
      }
    }
    corners++
  }
  assert.equal(corners,12)
})
