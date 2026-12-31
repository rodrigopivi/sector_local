import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {MeshStandardMaterial,Vector3} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {talk,grip,before,reading,APART}=await load('cities/arequipa/express/meeting'),{clientLook,dressClient,styles}=await load('cities/arequipa/express/clients')
const {clients,round,giver}=await load('cities/arequipa/express/rules'),{looks}=await load('residentLooks'),M=await load('residents/model')
const {createResident}=await load('residents/resident'),{createTraversal,groundSampler}=await load('traversal'),{portalDimensions}=await load('portalStairs')
await server.close()
const file=readFileSync('src/residents/residents.bin'),data=M.parse(file.buffer.slice(file.byteOffset,file.byteOffset+file.length)),cast=looks(60,23)
const person=i=>createResident({id:'t'+i,look:clientLook(cast,i),transform:{x:0,y:0,z:0,yaw:0},gesture:'nod',idleLook:true,seeds:{idle:3}},{data,materials:[new MeshStandardMaterial(),new MeshStandardMaterial()]},{reduced:()=>true})

test('every client says where the next one is, in both languages (SL_48)',()=>{
  const where=[[/Santa Catalina.*Moral/,/Santa Catalina.*Moral/],[/Jerusalén.*este/,/Jerusalén.*east/],[/Mercaderes/,/Mercaderes/],[/El Inframundo.*Santa Catalina/,/El Inframundo.*Santa Catalina/]]
  for(const [k,lang] of ['es','en'].entries()){
    globalThis.document={documentElement:{lang}}
    for(const leg of clients.keys()){
      const lines=talk(leg)
      assert.deepEqual(lines.map(l=>l.who),leg<3?['client','player','client']:['client','client','player','client','client']);assert.match(lines.at(-1).text,where[leg][k])
      for(const l of lines)assert.ok(l.text.length<170&&reading(l.text)<9.5,l.text)
    }
  }
  delete globalThis.document
})
test('the hands go out, shake and come back without a jump (SL_48)',()=>{
  let last=grip(0),t=0
  assert.equal(last.weight,0)
  for(;!last.over&&t<9;t+=1/60){const g=grip(t);assert.ok(Math.abs(g.weight-last.weight)<.06&&Math.abs(g.lift-last.lift)<.012,t);assert.ok(g.given||!last.given);last=g}
  assert.ok(last.over&&last.given&&last.weight<.001&&t<3.5)
})
test('there is room in front of each client, from every side (SL_48)',()=>{
  for(const c of clients){
    const ground=groundSampler(),{blocks}=createTraversal(portalDimensions.bays,portalDimensions.floor,{x:c.x,z:c.z}),y=ground({x:c.x,y:0,z:c.z})
    const all=[...blocks,{x:c.x,z:c.z,w:.24,d:.24,c:1,s:0,top:y+1.8}]
    for(let a=0;a<6.28;a+=.3){
      const from={x:c.x+Math.sin(a)*2.4,y,z:c.z+Math.cos(a)*2.4},p=before(c,from,all)
      assert.ok(Math.abs(Math.hypot(p.x-c.x,p.z-c.z)-APART)<1e-6)
      for(const b of all)if(b.top>y+.25){const x=p.x-b.x,z=p.z-b.z;assert.ok(Math.max(Math.abs(b.c*x-b.s*z)-b.w,Math.abs(b.s*x+b.c*z)-b.d)>.29,JSON.stringify({c,p,b}))}
    }
  }
})
test('while they talk the clock stands and nobody sees the player (SL_48)',()=>{
  const ground=groundSampler(),{blocks}=createTraversal(portalDimensions.bays,portalDimensions.floor,{x:giver.x,z:giver.z}),run=round('hard',ground)
  run.begin(0);run.stop()
  const left=run.left,was=run.serenos.map(s=>({...s.at}))
  for(let i=0;i<60*20;i++)run.pass(1/60,blocks)
  assert.equal(run.left,left);assert.ok(!run.chased()&&run.serenos.every(s=>s.sure===0))
  assert.ok(run.serenos.some((s,i)=>Math.hypot(s.at.x-was[i].x,s.at.z-was[i].z)>1))
})
test('four different people, whose things fit them (SL_48)',()=>{
  globalThis.document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})}
  assert.equal(styles.length,clients.length);assert.equal(new Set(styles.map(s=>s.face)).size,clients.length)
  for(const i of styles.keys()){
    const look=clientLook(cast,i);assert.equal(look.face,styles[i].face)
    const r=person(i),head=r.mesh.skeleton.bones.find(b=>b.name==='head'),found=[]
    const made=dressClient(r.mesh,look.top,head.getObjectByName(r.id+'.gaze'),i)
    r.root.traverse(o=>{if(/^Client /.test(o.name))found.push(o)})
    // Nothing far from the person.
    for(const o of found){o.geometry.computeBoundingBox();const {min,max}=o.geometry.boundingBox;assert.ok(max.x-min.x<.75&&max.y-min.y<.85&&max.z-min.z<.6,i+' '+o.name)}
    assert.equal(found.some(o=>o.name==='Client shirt'),!!styles[i].dye);assert.equal(found.some(o=>o.name==='Client beard'),!!styles[i].beard)
    assert.ok(found.length>=2,i+' wears '+found.map(o=>o.name))
    for(const o of found)for(const k of ['position','normal'])assert.ok(o.geometry.getAttribute(k).array.every(Number.isFinite),i+' '+o.name+' '+k)
    made.dispose();r.dispose()
  }
  delete globalThis.document
})
test('a resident reaches a point with the right hand and lets it go (SL_48)',()=>{
  const r=person(0)
  const point={x:.02,y:1,z:-.36},elbow=r.mesh.skeleton.bones.find(b=>b.name==='elbowR')
  const hand=()=>{r.root.updateMatrixWorld(true);return elbow.localToWorld(new Vector3(0,-.31,0)).distanceTo(new Vector3(point.x,point.y,point.z))}
  r.update(1/60);const rest=hand()
  r.reach(point,1);r.update(1/60);assert.ok(hand()<.06,'reaches '+hand())
  r.reach(null,0);r.update(1/60);assert.ok(Math.abs(hand()-rest)<.02)
  r.dispose()
})
test('riding past a client is no arrival, and who leaves is on the way again (SL_48)',()=>{
  const ground=groundSampler(),c=clients[0],{blocks}=createTraversal(portalDimensions.bays,portalDimensions.floor,{x:c.x,z:c.z}),run=round('normal',ground),p={x:c.x-1.5,y:ground({x:c.x-1.5,y:0,z:c.z}),z:c.z}
  run.begin(0)
  assert.equal(run.step(.1,p,blocks,true),undefined);assert.ok(run.running)
  assert.equal(run.step(.1,p,blocks),'arrived');assert.ok(!run.running)
  const left=run.left;run.resume();run.step(.1,{...p,x:p.x-20},blocks);assert.ok(run.left<left&&run.running)
})
