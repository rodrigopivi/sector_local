import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'
import { readFileSync } from 'node:fs'
import { Mesh, MeshStandardNodeMaterial, Scene, Texture } from 'three/webgpu'

const {fronts}=JSON.parse(readFileSync('tasks/evidence/REF_01/plan.json','utf8'))

/** The start of every drop in the city. */
async function everyDrop(server){
  const {showers,rainFloor}=await server.ssrLoadModule('/src/rain.ts'),{squares,fill}=await server.ssrLoadModule('/src/rainfall.ts'),all=[]
  for(const square of squares(showers()).values()){
    const steps=fill(square,rainFloor);let s
    while(!(s=steps.next()).done);
    for(let i=0;i<s.value.position.length;i+=6)all.push([s.value.position[i],s.value.position[i+2]])
  }
  return all
}

test('rain stays clear of every portal and restores dry surfaces without reinitialization',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {createRain,clearance}=await server.ssrLoadModule('/src/rain.ts')
  const {naveX,precinct}=await server.ssrLoadModule("/src/sanFrancisco/contracts.ts")
  assert.ok(clearance((precinct.divide+naveX)/2,-474)>0,"open garden platform")
  assert.ok(clearance(naveX+.2,-474)<0,"inside nave")
  for(const [name,[[x,z],[u,v]]] of Object.entries(fronts)){
    const L=Math.hypot(u-x,v-z)
    const sign=x*v-z*u>0?1:-1
    const nx=(z-v)*sign/L,nz=(u-x)*sign/L
    const entries=name==='Cathedral'?[-38,0,38]:Array.from({length:15},(_,i)=>(i-7)*L/15)
    for(const offset of entries){
      const distance=d=>clearance((x+u)/2+offset*nz+d*nx,(z+v)/2-offset*nx+d*nz)
      for(const d of [-5,-1,0,.6])assert.ok(distance(d)<0,name+' canopy '+offset)
      assert.ok(distance(3)>1,name+' exterior '+offset)
    }
  }
  const scene=new Scene()
  const stone=()=>new MeshStandardNodeMaterial({map:new Texture(),roughnessMap:new Texture(),normalMap:new Texture()})
  const dry=stone(),road=stone(),inside=stone()
  const paving=new Mesh(undefined,dry),street=new Mesh(undefined,road),nave=new Mesh(undefined,inside)
  scene.add(paving,street,nave)
  const weather=createRain(scene,dry,street,true)
  const drops=scene.getObjectByName('Lluvia')
  assert.ok(!drops.visible)
  const all=await everyDrop(server)
  assert.ok(all.length>200000)
  for(const [x,z] of all){
    assert.ok(clearance(x,z)>0)
    assert.ok(clearance(x-.06*16.2,z+.016*16.2)>0)
  }
  // First drops lead the wet film. Reversing midway must not snap to dry.
  weather.enable(true,true)
  assert.deepEqual(weather.amounts,[0,0])
  for(let i=1;i<=60;i++)weather.animate(i/60)
  const [fall,film]=weather.amounts
  assert.ok(fall>.8 && fall<1 && film>.3 && film<.35)
  weather.enable(false,true)
  assert.deepEqual(weather.amounts,[fall,film])
  weather.animate(1.05)
  assert.ok(weather.amounts[0]<fall && weather.amounts[1]<film && drops.visible)
  weather.enable(true,true)
  for(let i=64;i<=255;i++)weather.animate(i/60)
  assert.deepEqual(weather.amounts,[1,1])
  weather.enable(false,true)
  for(let i=256;i<=450;i++)weather.animate(i/60)
  assert.deepEqual(weather.amounts,[0,0])
  assert.equal(paving.material,dry)
  assert.equal(street.material,road)
  assert.equal(drops.visible,false)
  const count=scene.children.length
  for(let i=0;i<3;i++){
    weather.enable(true)
    assert.equal(nave.material,inside)
    assert.notEqual(paving.material,dry)
    assert.equal(paving.material.normalMap,dry.normalMap)
    assert.ok(drops.visible)
    weather.enable(false)
    assert.equal(paving.material,dry)
    assert.equal(street.material,road)
    assert.equal(scene.children.length,count)
    assert.ok(!drops.visible)
  }
})

test('the mirror stays active through each doorway and drops out behind solid walls',async()=>{
  const {pavingVisibility}=await import('../src/rainVisibility.ts')
  const {Matrix4,PerspectiveCamera,Vector3,WebGPUCoordinateSystem}=await import('three/webgpu')
  const frame=new Matrix4().makeRotationY(-.026).setPosition(6,0,-72.3)
  const visible=pavingVisibility(frame)
  const camera=new PerspectiveCamera(56,16/9,.25,42000)
  const check=(from,to)=>{
    camera.position.set(...from).applyMatrix4(frame)
    camera.lookAt(new Vector3(...to).applyMatrix4(frame))
    camera.updateMatrixWorld()
    return visible(camera)
  }
  for(const aspect of [16/9,9/16,2.4]){
    camera.aspect=aspect
    camera.coordinateSystem=WebGPUCoordinateSystem
    camera.updateProjectionMatrix()
    for(const x of [-38,0,38]){
      for(const z of [-22,-12,-6,-3.01,-3,-1,1,5]){
        for(const dx of [-1.5,0,1.5]){
          assert.ok(check([x+dx,2.08,z],[x,.055,15]),[aspect,x,z,dx].join())
        }
      }
    }
    assert.ok(!check([0,2,-12],[0,1,-20]))
    assert.ok(check([0,2,-12],[0,1,20]))
    assert.ok(check([0,2,-2.9],[0,1,-20]))
    assert.ok(check([0,8,-12],[0,1,-20]))
    assert.ok(check([0,1.65,10],[0,1,-20]))
  }
  camera.aspect=16/9
  camera.updateProjectionMatrix()
  assert.ok(!check([-29,2.08,-12],[25,10,-12]))
  assert.ok(!check([-26,2.08,-12],[-41,7.35,-12]))
  // A diagonal view out of a side door must survive even off the centerline.
  assert.ok(check([-30,2.08,-12],[-39,.12,1]))
})

test('rain reaches the restaurant lane and four footways without entering the sheltered footprints',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {createRain,clearance,passageClearance}=await server.ssrLoadModule('/src/rain.ts')
  const {shades,sidewalks,lane,posts,brackets}=await server.ssrLoadModule('/src/passageLayout.ts')
  const {passageDining}=await server.ssrLoadModule('/src/passageDining.ts')
  for(const {x,z} of shades){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      assert.ok(clearance(x+Math.sin(a)*1.25,z+Math.cos(a)*1.25)<0)
    }
    assert.ok(clearance(x,z)<0)
  }
  for(const {wall,edge} of sidewalks){
    for(const z of [-77,-90,-103,-115])assert.ok(passageClearance(edge+Math.sign(wall-edge)*.8,z)>.3)
  }
  for(let x=lane.west;x<=lane.east;x+=.5){
    assert.ok(clearance(x,-120.7)>.5)
    assert.ok(clearance(x,lane.rear+.2)<0)
  }
  for(const z of [-116,-100,-85,-75])assert.ok(clearance(lane.gate,z)<0)
  const scene=new Scene(),mat=new MeshStandardNodeMaterial({map:new Texture(),roughnessMap:new Texture(),normalMap:new Texture()})
  const road=new Mesh(undefined,mat),floor=new Mesh(undefined,mat)
  const dining=passageDining()
  const pairCount=posts.length+brackets.length
  assert.equal(dining.getObjectByName('Faroles • vidrio').count,pairCount)
  assert.equal(dining.getObjectByName('Sombrillas • bombillas').count,shades.length)
  const table=dining.getObjectByName('Terrazas'),dry=table.material
  scene.add(dining,floor)
  const weather=createRain(scene,mat,road,false)
  const counts=[0,0,0,0,0,0]
  for(const [x,z] of await everyDrop(server)){
    if(z>=-74)continue
    counts[z<-127&&x< -20?5:z<-436?4:z<-127?3:z<lane.rear?0:x<0?1:2]++
    // The clearance already leaves 0.45 m to the wall. Where two streets meet a streak may use a little of it.
    for(let j=0;j<=32;j++){
      const h=16.2*j/32
      assert.ok(passageClearance(x-h*.06,z+h*.016)>(z>=-484?0:-.2),'sheltered streak at '+[x,z,h])
    }
  }
  assert.ok(counts.every(n=>n>300),JSON.stringify(counts))
  weather.enable(true)
  assert.equal(table.material,dry)
  assert.notEqual(floor.material,mat)
  weather.enable(false)
  assert.equal(floor.material,mat)
})

test('lantern posts have solid bases and the brackets leave both sidewalks clear',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {posts,brackets}=await server.ssrLoadModule('/src/passageLayout.ts')
  const {createTraversal,radius}=await server.ssrLoadModule('/src/traversal.ts')
  const {portalDimensions}=await server.ssrLoadModule('/src/portalStairs.ts')
  const player=(x,z)=>createTraversal(portalDimensions.bays,portalDimensions.floor,{x,z})
  for(const {x,z} of posts){
    const p=player(x,z+2)
    for(let i=0;i<30;i++)p.step(1/60,0,-1,true,i===1)
    assert.ok(Math.abs(p.feet.z-z-.22-radius)<.001)
  }
  for(const {x,z} of brackets){
    const p=player(x,z+2)
    for(let i=0;i<45;i++)p.step(1/60,0,-1,true)
    assert.equal(p.feet.x,x)
    assert.ok(p.feet.z<z-1)
  }
})
