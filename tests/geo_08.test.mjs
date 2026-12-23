import assert from 'node:assert/strict'
import test,{after} from 'node:test'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import * as T from 'three/webgpu'
import {place,text} from '../tools/geo/pilot/lots.mjs'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
after(()=>server.close())
const load=p=>server.ssrLoadModule('/src/'+p)
const {northPilot,part}=await load('northPilot/build.ts')
const {northMode,comparing}=await load('northPilot/mode.ts')
const {crossBuildings}=await load('crossStreets/build.ts')
const {buildCatalina}=await load('santaCatalina/build.ts')
const {groundSampler,collisionLayout}=await load('traversal.ts')
const {estimates}=await load('plaza.ts')
const map=new T.Texture(),stone=new T.MeshStandardMaterial({map,normalMap:map,roughnessMap:map})
const file=readFileSync(new URL('../src/northPilot/lots.json',import.meta.url),'utf8')

function city(mode,seed){
  const pilot=mode&&northPilot(stone,mode,seed)
  const groups=[buildCatalina(stone,()=>{},pilot).group,crossBuildings(stone,pilot).group]
  if(pilot)groups.push(pilot.finish())
  return {pilot,groups}
}
// Every triangle of the visible masonry and glass, independent of batching.
function triangles(groups,kind){
  const out=[]
  for(const group of groups)group.traverseVisible(mesh=>{
    if(!mesh.isMesh||!mesh.geometry.getAttribute(kind==='glass'?'paneInfo':'stoneFinish'))return
    const p=mesh.geometry.getAttribute('position'),index=mesh.geometry.index
    for(let i=0;i<index.count;i+=3)out.push([0,1,2].map(k=>{const v=index.getX(i+k);return [p.getX(v),p.getY(v),p.getZ(v)].map(n=>n.toFixed(4))}).join())
  })
  return out.sort()
}
const bytes=group=>{const all=[];group.traverse(m=>m.isMesh&&all.push(Buffer.from(m.geometry.getAttribute('position').array.buffer)));return Buffer.concat(all)}
const usual=city(),control=city('control'),study=city('study')

test('the lot table follows from the reviewed GEO_06 parcels',async()=>{
  assert.equal(text(await place()),file)
  const {lots,reserved}=JSON.parse(file)
  assert.equal(lots.length,11)
  assert.equal(reserved.length,3)
  assert.equal(new Set(lots.map(l=>l.house)).size,11)
})
test('control mode draws exactly the usual houses',()=>{
  for(const kind of ['stone','glass'])assert.deepEqual(triangles(control.groups,kind),triangles(usual.groups,kind))
  assert.notDeepEqual(triangles(study.groups,'stone'),triangles(usual.groups,'stone'))
})
test('switching to study and back restores the control',()=>{
  const before=triangles(control.groups,'stone')
  control.pilot.show('study')
  assert.deepEqual(triangles(control.groups,'stone'),triangles(study.groups,'stone'))
  control.pilot.show('control')
  assert.deepEqual(triangles(control.groups,'stone'),before)
})
test('the same seed repeats and another seed changes the houses',()=>{
  const again=city('study')
  assert.ok(bytes(study.pilot.group).equals(bytes(again.pilot.group)))
  assert.ok(!bytes(study.pilot.group).equals(bytes(city('study',43).pilot.group)))
})
test('Ugarte and Zela keep their two-storey houses, Moral and Santa Catalina stay as approved',()=>{
  const floors=Object.fromEntries(study.pilot.houses.map(h=>[h.id,h.plan.floors]))
  assert.deepEqual(floors,{
    'moral-ugarte/moral/43239':2,'moral-ugarte/moral/54550':2,'moral-ugarte/moral/65861':2,'moral-ugarte/moral/82416':1,
    'ugarte-zela/santa/34832':2,'ugarte-zela/santa/7190':1,
    'moral-ugarte/ugarte/25100':2,'moral-ugarte/ugarte/63301':1,'ugarte-zela/ugarte/44813':2,
    'ugarte-zela/zela/17127':1,'ugarte-zela/zela/25232':2})
})
test('every door meets its sidewalk and every wall reaches the ground',()=>{
  const ground=groundSampler()
  for(const h of study.pilot.houses){
    const {wall:w,threshold,base,door}=h
    const at=(u,v)=>ground({x:w.x+w.nz*u+w.nx*v,z:w.z-w.nx*u+w.nz*v})
    const rise=threshold-at(door,.35)
    assert.ok(rise>.02&&rise<.2,`${h.id} step ${rise}`)
    for(let u=-w.width/2+.05;u<w.width/2;u+=.5){
      const y=at(u,.35)
      assert.ok(Number.isFinite(y),h.id)
      // The dark plinth is at least 49 cm high and must stay in view.
      assert.ok(y-base<.35,`${h.id} buried ${y-base}`)
    }
    const spot=[]
    study.pilot.group.children[1].traverse(m=>{if(!/stone/.test(m.name))return
      const p=m.geometry.getAttribute('position')
      for(let i=0;i<p.count;i++){const dx=p.getX(i)-w.x,dz=p.getZ(i)-w.z,u=dx*w.nz-dz*w.nx,v=dx*w.nx+dz*w.nz
        if(v>-1&&v<.3)for(const s of [-1,1])if(Math.abs(u-s*w.width/2)<.01)(spot[s+1]??=[]).push(p.getY(i))}})
    for(const s of [-1,1])assert.ok(Math.min(...spot[s+1])<at(s*(w.width/2-.05),.35),h.id+' floats')
  }
})
test('the generated walls stand on the existing collision line',()=>{
  const {blocks}=collisionLayout(estimates.bays,estimates.floor)
  const solid=(x,z)=>blocks.some(b=>{const dx=x-b.x,dz=z-b.z;return b.top>3&&Math.abs(dx*b.c-dz*b.s)<b.w&&Math.abs(dx*b.s+dz*b.c)<b.d})
  for(const {id,wall:w} of study.pilot.houses)for(let u=-w.width/2+.3;u<w.width/2-.2;u+=.5){
    const at=v=>[w.x+w.nz*u+w.nx*v,w.z-w.nx*u+w.nz*v]
    assert.ok(solid(...at(-.05)),id+' open')
  }
})
test('cut houses and lots fill the whole wall',()=>{
  const wall={x:3,z:4,nx:.6,nz:.8,width:10}
  const a=part(wall,0,4),b=part(wall,4,10)
  assert.ok(Math.abs(a.width+b.width-10)<1e-9)
  const end=(w,s)=>[w.x+s*w.nz*w.width/2,w.z-s*w.nx*w.width/2]
  end(a,1).forEach((v,i)=>assert.ok(Math.abs(v-end(b,-1)[i])<1e-9))
  end(b,1).forEach((v,i)=>assert.ok(Math.abs(v-end(wall,1)[i])<1e-9))
})
test('the houses are in the ordinary game, and only the explicit switch opens the comparison',()=>{
  const ask=(f,search)=>{globalThis.location={search};try{return f()}finally{delete globalThis.location}}
  assert.equal(ask(northMode,'?play&north=control'),'control')
  for(const q of ['','?play','?play&north','?campaign=opening','?play&north=study','?campaign&north=control'])assert.equal(ask(northMode,q),'study',q)
  for(const q of ['?play&north=off','?play&pilot=hybrid','?play&pilot=hybrid&north=study'])assert.equal(ask(northMode,q),undefined,q)
  assert.equal(ask(comparing,'?play&north=study'),'study')
  for(const q of ['','?play','?play&north','?play&north=off','?campaign&north=study','?play&pilot=hybrid&north=study'])assert.equal(ask(comparing,q),undefined,q)
})
