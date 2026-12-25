import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

// ENG_06: the grid finds the same nearest blocks as a look at the whole list.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {createGrid}=await server.ssrLoadModule('/src/engine/spatial/grid.ts')
const {nearestSegments}=await server.ssrLoadModule('/src/engine/spatial/nearest.ts')
const {collisionLayout,createTraversal,radius}=await server.ssrLoadModule('/src/traversal.ts')
const {createBicycle}=await server.ssrLoadModule('/src/vehicles/bicycle.ts')
const {clearance}=await server.ssrLoadModule('/src/pedestrians.ts')
await server.close()

const seeded=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const reach=.5,bays={Flores:15,Municipal:15,'San Agustín':15}
const holds=(b,x,z,by)=>{const dx=x-b.x,dz=z-b.z;return Math.abs(b.c*dx-b.s*dz)<=b.w+by && Math.abs(b.s*dx+b.c*dz)<=b.d+by}
const box=(x,z,w,d,yaw,id)=>({id,x,z,w,d,c:Math.cos(yaw),s:Math.sin(yaw)})
function check(grid,list,x,z){
  const near=grid.near(x,z),wanted=list.filter(b=>holds(b,x,z,reach))
  // Every box that matters, each once, in the order of the list.
  assert.deepEqual(near.filter(b=>holds(b,x,z,reach)),wanted,`${x} ${z}`)
  assert.equal(new Set(near).size,near.length)
  for(let i=1;i<near.length;i++)assert.ok(list.indexOf(near[i-1])<list.indexOf(near[i]))
  // The nearest block is the same one, not only as far away.
  const nearest=from=>from.reduce(([best,id],b)=>{const d=clearance(x,z,[b]);return d<best?[d,id=b.id??b]:[best,id]},[Infinity])
  const [d,id]=nearest(list),[e,own]=nearest(near)
  if(d<=reach){assert.equal(e,d);assert.equal(own,id)}
  else assert.ok(e>reach)
}
/** Points on faces and corners, just inside and outside, on edges of cells, and anywhere. */
function around(b,random){
  const u=(random()<.5?-1:1)*b.w,v=(random()<.5?-1:1)*b.d,k=random(),by=[0,1e-9,-1e-9,.32,.4999999,.5,.5000001,-.1][Math.floor(random()*8)]
  const [p,q]=k<.3?[u+Math.sign(u)*by,v+Math.sign(v)*by]:k<.6?[u+Math.sign(u)*by,v*(random()*2-1)]:k<.9?[u*(random()*2-1),v+Math.sign(v)*by]:[0,0]
  return [b.x+b.c*p+b.s*q,b.z-b.s*p+b.c*q]
}

test('random boxes: tiny, rotated, 2 km long, at the edges of cells, while they come, go and move',()=>{
  const random=seeded(1),grid=createGrid()
  let list=[],id=0
  const fresh=()=>{const k=random(),snap=random()<.2,x=(random()-.5)*300,z=(random()-.5)*300;return box(snap?Math.round(x/4)*4:x,snap?Math.round(z/4)*4:z,k<.03?1000:k<.1?60:random()*3,k<.02?200:random()*2,random()<.4?Math.round(random()*4)*Math.PI/2:random()*7,id++)}
  for(let round=0;round<300;round++){
    const k=random()
    if(k<.35||list.length<30)for(let i=0;i<8;i++)list.push(fresh())
    else if(k<.5)list.splice(Math.floor(random()*list.length),3)
    else if(k<.6)list.splice(Math.floor(random()*list.length),0,fresh())
    else if(k<.7)list=[...list].reverse()
    else if(k<.75)list.length=0
    else for(let i=0;i<4;i++){const b=list[Math.floor(random()*list.length)],yaw=random()*7;Object.assign(b,random()<.5?{x:b.x+random()-.5}:{c:Math.cos(yaw),s:Math.sin(yaw)},random()<.2?{w:random()*9}:{})}
    grid.update(list)
    for(let i=0;i<40;i++){
      const far=random()<.1?1e5:1,p=random()<.6&&list.length?around(list[Math.floor(random()*list.length)],random):[(random()-.5)*340*far,(random()-.5)*340*far]
      check(grid,list,...p)
    }
    const x=(random()-.5)*300,z=(random()-.5)*300,some=grid.region(x,z,x+random()*20,z+9,[])
    assert.equal(new Set(some).size,some.length)
    for(const b of list)if(holds(b,x+.1,z+4,0)||holds(b,x,z,0))assert.ok(some.includes(b))
  }
})

test('120,000 questions about the blocks of the city, answered like the whole list',()=>{
  const {blocks}=collisionLayout(bays,6.8),grid=createGrid(),random=seeded(2)
  grid.update(blocks)
  assert.ok(blocks.length>1500)
  let close=0,inside=0
  for(let i=0;i<120000;i++){
    const [x,z]=i%3?around(blocks[i%blocks.length],random):[random()*1000-500,random()*900-700]
    const all=clearance(x,z,blocks),near=clearance(x,z,grid.near(x,z))
    if(all<=reach){assert.equal(near,all);close++;if(!all)inside++}
    else assert.ok(near>reach)
  }
  assert.ok(close>50000&&inside>10000,`${close} ${inside}`)
  // A question looks at a handful of blocks and takes no memory of its own.
  assert.equal(grid.near(3,30),grid.near(3.1,30.1))
  assert.ok(grid.near(3,30).length<20)
})

test('a block that appears, moves or leaves counts from the next step, for the player and the bicycle',()=>{
  const wall=()=>({x:0,z:33,top:Infinity,c:1,s:0,w:3,d:.2})
  const player=createTraversal(bays,6.8,{x:0,z:35}),own=wall()
  const north=n=>{for(let i=0;i<n;i++)player.step(1/60,0,-1)}
  player.blocks.push(own);north(120)
  assert.ok(Math.abs(player.feet.z-(33.2+radius))<1e-6,'stands at the wall '+player.feet.z)
  own.z=32;north(120)
  assert.ok(Math.abs(player.feet.z-(32.2+radius))<1e-6,'follows it '+player.feet.z)
  player.blocks.splice(player.blocks.indexOf(own),1);north(60)
  assert.ok(player.feet.z<31.5,'walks on '+player.feet.z)

  const blocks=[],bike=createBicycle({ground:()=>0,blocks,start:{x:0,z:35,yaw:0},walkways:false,surface:()=>'paving'}),b=wall()
  const ride=n=>{for(let i=0;i<n;i++)bike.step(1/60,{drive:1,brake:0,steer:0})}
  blocks.push(b);ride(180)
  assert.equal(bike.state.stopped,'wall')
  const stood=bike.state.z
  blocks.pop();ride(120)
  assert.ok(bike.state.z<stood-3)
  // Getting off: no room on the right, then none at all, for any distance from the wall.
  const {x,z}=bike.state,side=s=>box(x+s*1.35,z,.2,2,0)
  bike.place(x,z,0);blocks.push(side(1))
  assert.equal(bike.beside(.7).side,-1);assert.equal(bike.beside(.3).side,1)
  blocks.push(side(-1));assert.equal(bike.beside(.7),null)
})

test('the few pieces of a line hold the first nearest one, also on knots and between equal pieces',()=>{
  const random=seeded(4),knots=Array.from({length:60},(_,i)=>[i*9+random()*4,40*Math.sin(i/5)+random()*3])
  // A piece twice, one without length and one far away.
  const lines=[...knots.slice(1).map(([bx,bz],i)=>({ax:knots[i][0],az:knots[i][1],bx,bz})),{ax:0,az:9,bx:0,bz:9},{ax:5000,az:0,bx:5000,bz:900}]
  lines.push({...lines[7]})
  const near=nearestSegments(lines,l=>l),far=({ax,az,bx,bz},x,z)=>{const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-ax-t*dx,z-az-t*dz)}
  const first=(list,x,z)=>list.reduce((best,l)=>far(l,x,z)<far(best,x,z)?l:best)
  let looked=0
  for(let i=0;i<100000;i++){
    const [x,z]=i%5===0?knots[i%knots.length]:i%5===1?[Math.round(random()*70)*8,Math.round(random()*12-6)*8]:i%50===2?[random()*2e5-1e5,random()*2e5-1e5]:[random()*560-10,random()*120-60],few=near(x,z)
    assert.equal(first(few,x,z),first(lines,x,z),`${x} ${z}`);looked+=few.length
  }
  assert.ok(looked/100000<8,'looks at '+looked/100000)
})
