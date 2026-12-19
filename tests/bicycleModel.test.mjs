import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Box3,Matrix4,Vector3} from 'three/webgpu'

// ART_20: the city bicycle model and the parked bicycles of both plazas.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const parking=await load('vehicles/parking')
const {parkedBicycles,parkedBlock,LAMP_OFFSET,SADDLE_BACK}=parking
const model=await load('vehicles/bicycleModel')
const {createBicycle,BICYCLE}=await load('vehicles/bicycle')
const {surfaceAt}=await load('vehicles/surface')
const {groundSampler,collisionLayout,radius}=await load('traversal')
const {benches,lamps}=await load('gardenLayout')
const {districtNavigation}=await load('sanFrancisco/route')
const {parkCircuit}=await load('sanFrancisco/park')
const {precinct}=await load('sanFrancisco/contracts')
await server.close()

const ground=groundSampler()
const {blocks,bicycles}=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8)
const others=blocks.filter(b=>![...bicycles.values()].includes(b))
const main=parkedBicycles.filter(b=>b.plaza==='main'),sf=parkedBicycles.filter(b=>b.plaza==='sanFrancisco')
const nav=districtNavigation()

// Separating-axis overlap of two oriented collision boxes, with a margin.
function corners(b,m=0){
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>({x:b.x+b.c*(b.w+m)*i+b.s*(b.d+m)*j,z:b.z-b.s*(b.w+m)*i+b.c*(b.d+m)*j}))
}
function overlap(a,b,m=0){
  for(const box of [a,b]){
    for(const [ax,az] of [[box.c,-box.s],[box.s,box.c]]){
      const p=corners(a,m).map(q=>q.x*ax+q.z*az),q=corners(b).map(q=>q.x*ax+q.z*az)
      if(Math.max(...p)<Math.min(...q) || Math.max(...q)<Math.min(...p))return false
    }
  }
  return true
}
const lampOf=b=>{
  const f={x:-Math.sin(b.yaw),z:-Math.cos(b.yaw)},r={x:Math.cos(b.yaw),z:-Math.sin(b.yaw)}
  const side=Math.sign(b.lean)
  return {x:b.x+r.x*LAMP_OFFSET*side-f.x*SADDLE_BACK,z:b.z+r.z*LAMP_OFFSET*side-f.z*SADDLE_BACK}
}

test('parking and the model use the physics bicycle size',()=>{
  const {BIKE}=parking
  for(const key of ['wheelbase','wheelRadius','halfWidth'])assert.equal(BIKE[key],BICYCLE[key],key)
})

test('six to eight bicycles in the main plaza and four to six in Plaza San Francisco, all different',()=>{
  assert.ok(main.length>=6 && main.length<=8,main.length)
  assert.ok(sf.length>=4 && sf.length<=6,sf.length)
  assert.equal(new Set(parkedBicycles.map(b=>b.id)).size,parkedBicycles.length)
  for(const list of [main,sf]){
    assert.ok(list.some(b=>b.stand==='lamp') && list.some(b=>b.stand==='kickstand'))
    assert.ok(list.some(b=>b.basket==='wicker') || list.some(b=>b.basket==='wire'))
    assert.ok(new Set(list.map(b=>b.paint)).size>=4)
    assert.ok(new Set(list.map(b=>b.frame)).size===2)
  }
})

test('each bicycle stands level on paving, clear of other furniture and of the other bicycles',()=>{
  for(const b of parkedBicycles){
    const f={x:-Math.sin(b.yaw)*BICYCLE.wheelbase/2,z:-Math.cos(b.yaw)*BICYCLE.wheelbase/2}
    const front=ground({x:b.x+f.x,z:b.z+f.z}),rear=ground({x:b.x-f.x,z:b.z-f.z})
    assert.ok(front!==undefined && rear!==undefined,b.id)
    assert.ok(Math.abs(front-rear)<.01,b.id+' level')
    assert.equal(surfaceAt(b,ground(b)),'paving',b.id)
    const box=parkedBlock(b)
    const hits=others.filter(o=>overlap(box,o,.05))
    if(b.stand==='kickstand')assert.deepEqual(hits,[],b.id)
    else{
      // Only the post it leans on, whose square collider is wider than its base.
      const lamp=lampOf(b)
      assert.ok(hits.every(o=>Math.hypot(o.x-lamp.x,o.z-lamp.z)<.01),b.id)
      assert.equal(hits.length,1,b.id)
    }
    for(const o of parkedBicycles)if(o!==b)assert.ok(!overlap(box,parkedBlock(o),.12),b.id+' and '+o.id)
  }
})

test('bicycles stand on the furniture lines, never on a path or the plaza crossings',()=>{
  const fixtures={
    main:[...benches,...lamps].map(([x,z])=>({x,z})),
    sanFrancisco:[...nav.seats,...nav.lights],
  }
  // Beside a bench or lamp, at the terrace edge by the Zela entry, or in a
  // row with a bicycle that is.
  const placed=b=>Math.min(...fixtures[b.plaza].map(p=>Math.hypot(p.x-b.x,p.z-b.z)))<3.2
    || b.plaza==='sanFrancisco' && Math.abs(b.z-precinct.south)<1.5
  for(const b of parkedBicycles){
    assert.ok(placed(b) || parkedBicycles.some(o=>o!==b && placed(o) && Math.hypot(o.x-b.x,o.z-b.z)<2.4),b.id)
  }
  // Plaza San Francisco: the walking circuit (2.5 m wide) stays open.
  const segment=(p,a,c)=>{
    const dx=c[0]-a[0],dz=c[1]-a[1],t=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.z-a[1])*dz)/(dx*dx+dz*dz)))
    return Math.hypot(p.x-a[0]-t*dx,p.z-a[1]-t*dz)
  }
  for(const b of sf)for(const corner of corners(parkedBlock(b))){
    for(let i=1;i<parkCircuit.length;i++)assert.ok(segment(corner,parkCircuit[i-1],parkCircuit[i])>1.25,b.id)
  }
  // Main plaza: each bicycle leaves a 1.5 m clear walk on its open side.
  for(const b of main){
    const r={x:Math.cos(b.yaw),z:-Math.sin(b.yaw)},f={x:-Math.sin(b.yaw),z:-Math.cos(b.yaw)}
    // The post a bicycle leans on is its own furniture, not the walk.
    const lamp=b.stand==='lamp'?lampOf(b):null
    const walls=others.filter(o=>!lamp || Math.hypot(o.x-lamp.x,o.z-lamp.z)>.01)
    const clear=side=>{
      for(let d=BICYCLE.halfWidth+.1;d<=BICYCLE.halfWidth+1.5;d+=.1)for(const t of [-.8,0,.8]){
        const p={x:b.x+r.x*d*side+f.x*t,z:b.z+r.z*d*side+f.z*t}
        if(ground(p)===undefined || walls.some(o=>overlap(o,{x:p.x,z:p.z,c:1,s:0,w:radius,d:radius})))return false
      }
      return true
    }
    assert.ok(clear(1) || clear(-1),b.id)
  }
})

test('parked bicycles collide and the riding code can take one away',()=>{
  assert.equal(bicycles.size,parkedBicycles.length)
  for(const b of parkedBicycles)assert.ok(blocks.includes(bicycles.get(b.id)),b.id)
  // A rider heading at a parked bicycle stops against it.
  const target=parkedBicycles.find(b=>b.id==='plaza-east')
  const rider=createBicycle({ground,blocks,start:{x:target.x-4,z:target.z,yaw:Math.PI/2}})
  rider.place(target.x+4,target.z,Math.PI/2)
  for(let i=0;i<400;i++)rider.step(1/60,{drive:1,brake:0,steer:0})
  assert.equal(rider.state.stopped,'wall')
  assert.ok(rider.state.x>target.x+BICYCLE.halfWidth)
})

test('each parked bicycle exposes a free mount point to the physics',()=>{
  for(const b of parkedBicycles){
    const own=bicycles.get(b.id),free=blocks.filter(o=>o!==own)
    const bike=createBicycle({ground,blocks:free,start:b})
    const spot=bike.beside()
    assert.ok(spot,b.id)
    // Mounting from the kickstand side, or away from the post.
    if(b.stand==='lamp')assert.equal(spot.side,-Math.sign(b.lean),b.id)
    // A bicycle leaning on a lamp starts with a tyre inside the post's
    // collider; the physics steps it clear, away from the post (VEH_02).
    // The rest stay put.
    const moved=Math.hypot(bike.state.x-b.x,bike.state.z-b.z)
    if(b.stand==='lamp'){
      assert.ok(moved<.45,b.id+' steps clear, not far: '+moved)
      const post=blocks.filter(o=>o!==own).reduce((n,o)=>Math.hypot(o.x-b.x,o.z-b.z)<Math.hypot(n.x-b.x,n.z-b.z)?o:n)
      assert.ok(Math.hypot(bike.state.x-post.x,bike.state.z-post.z)>Math.hypot(b.x-post.x,b.z-post.z),b.id+' away from the post')
    }else assert.ok(moved<.2,b.id+' stays put when mounted')
  }
})

test('the model stands on its tyres, with the rig points on the parts',()=>{
  const style={frame:'diamond',paint:0x6e1f1c,basket:'wicker'}
  const box=g=>{g.computeBoundingBox();return g.boundingBox}
  const wheel=box(model.wheelGeometry())
  assert.ok(Math.abs(wheel.max.y-BICYCLE.wheelRadius)<.002 && Math.abs(wheel.min.z+BICYCLE.wheelRadius)<.002)
  const m=model.poseMatrices({lean:0,steer:0,crank:0,wheel:0})
  const front=model.wheelGeometry().applyMatrix4(m.frontWheel),rear=model.wheelGeometry().applyMatrix4(m.rearWheel)
  for(const g of [front,rear])assert.ok(Math.abs(box(g).min.y)<.002)
  assert.ok(Math.abs(box(front).getCenter(new Vector3()).z+BICYCLE.wheelbase/2)<.002)
  const frame=box(model.frameGeometry(style)),bars=box(model.frontGeometry(style))
  assert.ok(Math.abs(frame.max.y-model.RIG.saddle[1])<.01,'saddle top '+frame.max.y)
  for(const grip of model.RIG.grips)assert.ok(bars.containsPoint(new Vector3(...grip)))
  // Nothing hangs below the paving; the frame clears the tyres' tops.
  for(const style2 of [{frame:'step',paint:0,basket:'wire'},style]){
    assert.ok(box(model.frameGeometry(style2)).min.y>.05)
    assert.ok(box(model.frontGeometry(style2)).min.y>.2)
  }
  // The basket rides above the front guard's crown, below the grips.
  const {centre,size}=model.RIG.basket
  assert.ok(centre[1]-size[1]/2>2*BICYCLE.wheelRadius+.047)
  assert.ok(centre[1]+size[1]/2<model.RIG.grips[0][1]+.02)
})

test('the kickstand foot meets the paving at the kickstand lean, and a leaning saddle meets its post',()=>{
  for(const b of parkedBicycles){
    const roll=new Matrix4().makeRotationZ(-b.lean)
    if(b.stand==='kickstand'){
      const foot=new Vector3(...model.RIG.stand.foot).applyMatrix4(roll)
      assert.ok(Math.abs(foot.y)<.012,b.id+' foot '+foot.y)
    }else{
      const saddle=new Vector3(0,model.RIG.saddle[1],model.RIG.saddle[2]).applyMatrix4(roll)
        .applyMatrix4(new Matrix4().makeRotationY(b.yaw)).add(new Vector3(b.x,0,b.z))
      const lamp=lampOf(b),gap=Math.hypot(saddle.x-lamp.x,saddle.z-lamp.z)
      // The shaft is 0.105–0.12 m in radius at saddle height; the saddle is 0.088 m in half-width.
      assert.ok(gap>.17 && gap<.24,b.id+' saddle to post '+gap)
    }
  }
})

test('each plaza is one mesh, one material, within a vertex budget',()=>{
  for(const list of [main,sf]){
    const mesh=model.parkedBicyclesMesh(list,()=>0)
    const g=mesh.geometry
    for(const key of ['position','normal','color','finish'])assert.ok(g.getAttribute(key),key)
    const n=g.getAttribute('position').count
    assert.ok(n/list.length<26000,'vertices per bicycle '+n/list.length)
    assert.ok(mesh.castShadow && !Array.isArray(mesh.material))
    const b=new Box3().setFromBufferAttribute(g.getAttribute('position'))
    assert.ok(b.min.y> -.02)
  }
  // The bicycle being ridden can be hidden in its plaza mesh and restored exactly.
  const mesh=model.parkedBicyclesMesh(sf,()=>0)
  const position=mesh.geometry.getAttribute('position'),before=position.array.slice()
  const [start,n]=mesh.userData.ranges.get(sf[1].id)
  assert.equal([...mesh.userData.ranges.values()].reduce((a,[,c])=>a+c,0),position.count)
  assert.ok(model.showParked(mesh,sf[1].id,false))
  const box=new Box3()
  for(let i=start;i<start+n;i++)box.expandByPoint(new Vector3().fromBufferAttribute(position,i))
  assert.ok(box.getSize(new Vector3()).length()===0)
  for(let i=0;i<start*3;i++)assert.equal(position.array[i],before[i])
  model.showParked(mesh,sf[1].id,true)
  assert.deepEqual(position.array,before)
  assert.equal(model.showParked(mesh,'nowhere',false),false)
  const rideable=model.bicycleModel({frame:'step',paint:0x1f4a3a,basket:'wire'})
  rideable.pose({lean:.2,steer:.3,crank:1,wheel:2,stand:false})
  assert.deepEqual(rideable.root.children.map(c=>c.name),['frame','front','front wheel','rear wheel','crank','left pedal','right pedal','kickstand'])
  assert.ok(rideable.root.children.every(c=>c.material===rideable.root.children[0].material))
})
