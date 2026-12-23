import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three/webgpu'
import {createServer} from 'vite'

// ENV_59: one interior plan gives walls, floors, door sweep and shelter.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=p=>server.ssrLoadModule(p)
const {approach,cafe,cafeSite,carve,interior,limits,outline,problems}=await load('/src/interiors/layout.ts')
const {createTraversal,groundSampler,radius}=await load('/src/traversal.ts')
const {createBicycle,BICYCLE}=await load('/src/vehicles/bicycle.ts')
const {followCamera}=await load('/src/follow.ts')
const {clearance:rain}=await load('/src/rain.ts')
const {lane}=await load('/src/passageLayout.ts')
await server.close()

const near=(a,b,tol=1e-6,label='')=>assert.ok(Math.abs(a-b)<=tol,`${label} ${a} vs ${b}`)
const street=groundSampler()
const place=interior(cafe,cafeSite)
const rectOf=b=>({left:b.x-b.w,right:b.x+b.w,far:b.z-b.d,near:b.z+b.d})
const local=(b,p)=>({u:b.c*(p.x-b.x)-b.s*(p.z-b.z),v:b.s*(p.x-b.x)+b.c*(p.z-b.z)})
const gap=(b,p)=>{const {u,v}=local(b,p);return Math.hypot(Math.max(0,Math.abs(u)-b.w),Math.max(0,Math.abs(v)-b.d))}
const edit=(plan,change)=>{const next=structuredClone(plan);change(next);return next}
const rejects=(plan,pattern)=>assert.match(problems(plan).join('\n'),pattern)

// The game's own collision with the shop wall cut open as ENV_60 will do it.
// Anything centred in the wall or the room is rebuilt here, so this still
// holds once the game has the opening itself.
const wall={left:lane.west,right:lane.east,far:-130,near:lane.shops+.23}
const ours=b=>b.x>wall.left && b.x<wall.right && b.z<wall.near && b.z>rectOf(place.outline).far
const toBlock=r=>({x:(r.left+r.right)/2,z:(r.far+r.near)/2,top:Infinity,c:1,s:0,w:(r.right-r.left)/2,d:(r.near-r.far)/2})
function opened(blocks,amount=1){
  return [...blocks.filter(b=>!ours(b)),...carve(wall,[rectOf(place.outline)]).map(toBlock),...place.walls,...place.fixtures,...place.leaves('cafe-door',amount)]
}
function walker(start,amount=1){
  const player=createTraversal({Flores:15,Municipal:15,'San Agustín':15},6.8,start)
  player.blocks.splice(0,player.blocks.length,...opened([...player.blocks],amount))
  return player
}
function walk(player,x,z,seconds,sprint=false){for(let i=0;i<seconds*60;i++)player.step(1/60,x,z,sprint)}

// A straight entry, a covered passage and then a patio, like the casonas.
const patio={id:'patio',wall:.4,
  rooms:[
    {id:'zaguan',left:-1.8,right:1.8,far:-6,near:-1,floor:0,ceiling:4.6},
    {id:'court',left:-7.5,right:7.5,far:-21.4,near:-6.4,floor:.02},
    {id:'back',left:-4,right:4,far:-26,near:-21.8,floor:.05,ceiling:4},
  ],
  openings:[
    {id:'portal',from:'street',to:'zaguan',left:-1.3,right:1.3,far:-1,near:.2,head:4,leaves:{at:-.1,thick:.08}},
    {id:'arch',from:'zaguan',to:'court',left:-1.5,right:1.5,far:-6.4,near:-6,head:4},
    {id:'inner',from:'court',to:'back',left:-1,right:1,far:-21.8,near:-21.4,head:2.4},
  ],
  fixtures:[{id:'fountain',left:-1,right:1,far:-15,near:-13,top:1}],
  spots:[{id:'bench',kind:'seat',u:6.5,v:-12,look:[-1,0]}],
}

test('the cafe door meets the real passage floor flush, with a free landing',()=>{
  assert.deepEqual(problems(cafe),[])
  const player=createTraversal({Flores:15,Municipal:15,'San Agustín':15},6.8)
  const a=approach(place,'cafe-door',street,opened(player.blocks))
  assert.deepEqual(a.problems,[])
  near(a.lip,0);near(a.slope,0)
  // Uncut, the old wall still stands behind the landing, not in it.
  assert.equal(approach(place,'cafe-door',street,player.blocks).blocked,false)
  // Tables on both sides leave the route open, and one in the way is caught.
  const l=place.landing('cafe-door')
  assert.equal(approach(place,'cafe-door',street,[{...l,x:l.x+1,w:.3,d:.3}]).blocked,true)
})

test('slopes: a gentle street passes, the passage incline and a raised sill do not',()=>{
  const at=(site,ground)=>approach(interior(cafe,{...cafeSite,...site}),'cafe-door',ground,[]).problems
  assert.deepEqual(at({y:0},p=>(p.x-10.5)*.02),[])
  assert.deepEqual(at({y:0},p=>(p.z+124.77)*-.08),[])
  assert.deepEqual(at({y:0},p=>(p.z+124.77)*-.1),['street too steep'])
  assert.deepEqual(at({y:0},()=>undefined),['no street floor'])
  // The same door on the graded part of the passage, at the level of its middle.
  const x=-24.75
  assert.deepEqual(at({x,y:street({x,z:-124.7})},street),['step at the door'])
  assert.deepEqual(at({y:.12},street),['step at the door'])
  // Inside, the wall thickness must be long enough for any change of level.
  assert.deepEqual(problems(edit(cafe,p=>{p.rooms[0].floor=.085})),[])
  rejects(edit(cafe,p=>{p.rooms[0].floor=.2}),/cafe-door: floor too steep/)
  const raised=interior(edit(cafe,p=>{p.rooms[0].floor=.085}),cafeSite)
  near(raised.ground({x:10.5,z:-124.77}),.035);near(raised.ground({x:10.5,z:-126.4}),.12)
  near(raised.ground({x:10.5,z:-125.585}),.0775)
  assert.equal(place.ground({x:10.5,z:-124}),undefined)
})

test('the bicycle would climb the old sill slowly, so only an explicit boundary keeps it out',()=>{
  const ride=(rise,drive)=>{
    const ground=p=>p.z<-125?.035+rise:.035
    const bike=createBicycle({ground,blocks:opened(createTraversal({Flores:15,Municipal:15,'San Agustín':15},6.8).blocks),
      start:{x:10.5,z:-121.2,yaw:0},walkways:false,surface:()=>'paving'})
    let stopped=null
    for(let i=0;i<300 && !stopped && bike.state.z>-127.5;i++){bike.step(1/60,{drive:bike.state.speed<drive?1:0,brake:0,steer:0});stopped=bike.state.stopped}
    return {stopped,z:bike.state.z}
  }
  assert.deepEqual([ride(.085,1.5).stopped,ride(.085,3.5).stopped,ride(0,3.5).stopped],[null,'kerb',null])
  assert.ok(ride(.085,1.5).z<-127 && ride(0,3.5).z<-127)
  assert.ok(.085>.03 && .085<BICYCLE.kerb)
  // Proposed line where the rider gets off, one metre out from the wall.
  const l=place.landing('cafe-door')
  near(l.z+l.d,-123.77)
})

test('the player walks in and out through the open leaves in both directions',()=>{
  for(const offset of [-.55,0,.55])for(const sprint of [false,true]){
    const p=walker({x:10.5+offset,z:-122.9})
    walk(p,0,-1,3,sprint)
    assert.ok(p.feet.z<-127,`in at ${offset}: ${p.feet.z}`)
    walk(p,0,1,sprint?3:4,sprint)
    assert.ok(p.feet.z>-124.77+radius,`out at ${offset}: ${p.feet.z}`)
  }
  // Diagonal approaches slide along the jamb and still pass.
  for(const side of [-1,1]){
    const p=walker({x:10.5+side*1.2,z:-123.9})
    walk(p,-side*.5,-.86,3)
    assert.ok(p.feet.z<-126.4,`diagonal ${side}: ${p.feet.z}`)
  }
  // Shut leaves stop him on either side.
  const outside=walker({x:10.5,z:-123.5},0),inside=walker({x:10.5,z:-128},0)
  walk(outside,0,-1,3,true);walk(inside,0,1,3,true)
  near(outside.feet.z,-125.3+.025+radius,1e-3);near(inside.feet.z,-125.3-.025-radius,1e-3)
  // Every seat aisle and the counter stay outside the walls while walking about.
  const roam=walker({x:10.5,z:-127})
  for(let i=0;i<40;i++){
    walk(roam,Math.cos(i*2.4),Math.sin(i*2.4),.5)
    for(const b of roam.blocks)assert.ok(gap(b,roam.feet)>=radius-1e-4)
  }
})

test('headroom, and how high the real camera goes under the door and ceiling',()=>{
  const head=place.overhead({x:10.5,z:-125.5}),ceiling=place.overhead({x:10.5,z:-130})
  near(head,4.8);near(ceiling,5)
  assert.equal(place.overhead({x:10.5,z:-123}),undefined)
  const blocks=opened(createTraversal({Flores:15,Municipal:15,'San Agustín':15},6.8).blocks)
  function highest(pitch,zoom){
    let top=0
    for(let z=-123;z>=-131;z-=.2)for(let turn=0;turn<16;turn++){
      const camera=new PerspectiveCamera(65,16/9,.18,4000),rig=followCamera(camera,blocks)
      rig.orbit(-turn*Math.PI/8/.005,-pitch/.005)
      if(zoom)rig.zoom(4000)
      const feet={x:10.5,y:.035,z}
      rig.follow(feet,1/60,true)
      // The camera never enters a wall, leaf or table it could see over.
      for(const b of blocks)if(b.top>camera.position.y)assert.ok(gap(b,camera.position)>=.1499,`${z} ${turn} ${gap(b,camera.position)}`)
      if(place.overhead(camera.position)!==undefined)top=Math.max(top,camera.position.y)
    }
    return top
  }
  const normal=highest(0,false),steep=highest(-.8,true)
  assert.ok(normal<head-.18,`normal ${normal}`)
  // Known limit for ENV_60: looking down from the longest boom passes both.
  assert.ok(steep>ceiling,`steep ${steep}`)
  rejects(edit(cafe,p=>{p.openings[0].head=2}),/head too low/)
  rejects(edit(cafe,p=>{p.rooms[0].ceiling=2}),/ceiling too low/)
  rejects(edit(cafe,p=>{p.rooms[0].ceiling=4}),/higher than cafe-room/)
})

test('the leaves sweep clear of everything and never pin anyone to a wall',()=>{
  const shut=place.leaves('cafe-door',0),wide=place.leaves('cafe-door',1)
  // Shut, they fill the opening. Open, 1.74 m stays free.
  near(shut[0].x+shut[0].w,shut[1].x-shut[1].w);near(shut[0].x-shut[0].w,9.58+.025)
  near(wide[1].x-wide[1].d-wide[0].x-wide[0].d,1.74)
  const solids=[...place.walls,...place.fixtures]
  for(let t=0;t<=1.0001;t+=.05)for(const leaf of place.leaves('cafe-door',t)){
    for(let i=-1;i<=1;i+=.05)for(const j of [-1,1]){
      const p={x:leaf.x+leaf.c*leaf.w*i+leaf.s*leaf.d*j,z:leaf.z-leaf.s*leaf.w*i+leaf.c*leaf.d*j}
      assert.ok(solids.every(b=>gap(b,p)>0 || Math.abs(Math.abs(local(b,p).u)-b.w)<.03),`leaf in a wall at ${t}`)
      // The sweep reported for safety holds every point of both leaves.
      near(place.sweep('cafe-door',p),0,1e-3)
    }
  }
  // Outside the sweep by one radius, no leaf position ever touches a person.
  for(let x=9.6;x<11.4;x+=.1)for(let z=-128;z<-124;z+=.1){
    if(place.sweep('cafe-door',{x,z})<radius)continue
    for(let t=0;t<=1.0001;t+=.1)for(const leaf of place.leaves('cafe-door',t))assert.ok(gap(leaf,{x,z})>=radius-1e-3)
  }
  // Both landings are safe, and the swing ends inside the wall thickness.
  assert.ok(place.sweep('cafe-door',{x:10.5,z:-124.4})>=radius && place.sweep('cafe-door',{x:10.5,z:-126.7})>=radius)
  assert.ok(Math.min(...wide.map(b=>b.z-b.w))>-126.4+.18)
  rejects(edit(cafe,p=>{p.fixtures.push({id:'pot',left:.5,right:.8,far:-1.75,near:-1.45,top:1});p.openings[0].leaves.at=-.9}),/leaf hits pot/)
  rejects(edit(cafe,p=>{p.openings[0].leaves.at=.3}),/leaves outside the wall/)
})

test('overlapping rooms and blocked or missing exits are rejected',()=>{
  const twin=p=>p.rooms.push({...p.rooms[0],id:'store',left:2,right:5})
  rejects(edit(cafe,twin),/cafe-room overlaps store/)
  assert.throws(()=>interior(edit(cafe,twin),cafeSite),/overlaps/)
  rejects(edit(cafe,p=>p.rooms.push({id:'store',left:3.5,right:5,far:-6,near:-2,floor:0,ceiling:3})),/store: no way out/)
  rejects(edit(cafe,p=>p.fixtures.push({id:'crate',left:-1.4,right:2.8,far:-2.6,near:-2.2,top:1})),/no way out through cafe-door/)
  rejects(edit(cafe,p=>{p.openings=[]}),/no exit to the street/)
  rejects(edit(cafe,p=>{p.openings[0].left=-.4;p.openings[0].right=.4}),/too narrow/)
  rejects(edit(cafe,p=>{p.openings[0].far=-1.2}),/does not meet cafe-room/)
  rejects(edit(cafe,p=>{p.openings[0].to='attic'}),/leads nowhere/)
  rejects(edit(cafe,p=>{p.openings[0].near=-1.2;delete p.openings[0].leaves}),/behind the street face/)
  rejects(edit(cafe,p=>{p.fixtures[2].left-=1}),/cafe-table-1: not inside/)
  rejects(edit(cafe,p=>{p.fixtures[2].id='cafe-door'}),/id used twice/)
  rejects(edit(cafe,p=>{p.rooms[0].left=NaN}),/no size/)
})

test('walls, floor and roof cover the same ground without gaps',()=>{
  for(const [plan,site] of [[cafe,cafeSite],[patio,{x:73.3,y:.085,z:-111.2,yaw:-Math.PI/2,mirror:true}]]){
    const at=interior(plan,site),b=outline(plan)
    for(let u=b.left+.013;u<b.right;u+=.137)for(let v=b.far+.017;v<b.near;v+=.141){
      const p=at.world(u,v),solid=at.walls.filter(w=>gap(w,p)===0).length,floor=at.ground(p)
      assert.equal(solid,floor===undefined?1:0,`${plan.id} ${u} ${v}`)
      const roof=at.roofs.some(r=>gap(r,p)===0)
      assert.equal(roof,!(at.sky(p)>0),`${plan.id} roof ${u} ${v}`)
      if(floor!==undefined)assert.equal(at.overhead(p)===Infinity,at.sky(p)>0)
    }
  }
})

test('a mirrored entrance swaps sides and keeps every distance',()=>{
  const site={x:-50,y:.172,z:-324.2,yaw:Math.PI/2}
  const a=interior(cafe,site),b=interior(cafe,{...site,mirror:true})
  const flip=p=>({x:p.x,z:2*site.z-p.z})
  const same=(p,q)=>{near(p.x,q.x);near(p.z,q.z)}
  // Yaw of a quarter turn faces +X, so the mirror line is the Z of the door.
  same(a.world(0,1),{x:-49,z:-324.2})
  for(const key of ['walls','fixtures','spots','roofs'])a[key].forEach((p,i)=>same(flip(p),b[key][i]))
  for(const t of [0,.35,1])for(let i=0;i<2;i++){
    const p=a.leaves('cafe-door',t)[i],q=b.leaves('cafe-door',t)[i]
    same(flip(p),q)
    // Same outline: compare a leaf corner measured in the other frame.
    const corner=flip({x:p.x+p.c*p.w,z:p.z-p.s*p.w}),{u,v}=local(q,corner)
    near(Math.abs(u),q.w,1e-6);near(v,0,1e-6)
  }
  for(let i=0;i<200;i++){
    const p={x:-50+Math.sin(i)*9,z:-324.2+Math.cos(i*1.7)*4},q=flip(p)
    assert.equal(a.ground(p),b.ground(q));assert.equal(a.overhead(p),b.overhead(q))
    near(a.sweep('cafe-door',p),b.sweep('cafe-door',q))
    const l=b.local(b.world(p.x,p.z));near(l.u,p.x);near(l.v,p.z)
  }
})

test('rain falls in an open courtyard only, and the cafe stays dry with the game rain',()=>{
  assert.deepEqual(problems(patio),[])
  const site={x:73.3,y:.085,z:-111.2,yaw:-Math.PI/2},at=interior(patio,site)
  const middle=at.world(0,-13.9),entry=at.world(0,-3),back=at.world(0,-24)
  near(at.sky(middle),7.5);assert.equal(at.overhead(middle),Infinity)
  for(const p of [entry,back,at.world(0,-6.2)])assert.ok(at.sky(p)<0 && at.overhead(p)<Infinity)
  near(at.ground(middle),.105);near(at.ground(back),.135)
  // Fronts facing -X put the rooms on the +X side, as at Casa Tristan del Pozo.
  assert.ok(middle.x>73.3)
  // No open room: Math.max with the street rain changes nothing.
  assert.equal(place.sky({x:10.5,z:-130}),-Infinity)
  const o=rectOf(place.outline)
  for(let x=o.left+.05;x<o.right;x+=.25)for(let z=o.far+.05;z<=-125;z+=.25)
    assert.ok(Math.max(rain(x,z),place.sky({x,z}))<.08,`wet at ${x} ${z}`)
  assert.ok(rain(10.5,-123)>.08)
})

test('results repeat exactly',()=>{
  assert.equal(JSON.stringify(interior(cafe,cafeSite)),JSON.stringify(place))
  assert.ok(limits.wide>radius)
})
