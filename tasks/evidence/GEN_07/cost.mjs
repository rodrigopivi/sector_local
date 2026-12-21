// GEN_07 • CPU cost of binding, assembling and animating the keeper (Node, no GPU).
//   node tasks/evidence/GEN_07/cost.mjs
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_07/cost-cache',logLevel:'error'})
const L=p=>server.ssrLoadModule('/src/'+p+'.ts')
const {validatePack}=await L('generative/validate'),{resolvePack}=await L('generative/resolve')
const {marketFloor}=await L('mercaderes/route'),{bindResident}=await L('generative/adapters/resident')
const {createResident}=await L('residents/pilot'),M=await L('residents/model')
const T=await server.ssrLoadModule('three/webgpu')
await server.close()
const read=p=>JSON.parse(readFileSync(p,'utf8'))
const keeper=read('content/pilot/keeper.json')
const fixture=read('content/fixtures/gen31/mercaderes.json')
const city=read('content/fixtures/gen03/cities.json')[0],families=read('content/fixtures/gen04/families.json')
const median=a=>[...a].sort((x,y)=>x-y)[a.length>>1]
const time=(n,fn)=>{const out=[];for(let i=0;i<n;i++){const t=performance.now();fn(i);out.push(performance.now()-t)}return out}
const data=M.parse(new Uint8Array(readFileSync('src/residents/residents.bin')).buffer)
let pack,scene,spec
const bind=time(50,()=>{pack=validatePack(JSON.stringify(fixture),city);scene=resolvePack(pack,{families,ground:marketFloor});spec=bindResident(pack,scene,'keeper.pilot',keeper,{gaze:true})})
const mats=[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()]
const build=time(20,()=>createResident(spec,{data,materials:mats}).dispose())
const r=createResident(spec,{data,materials:mats})
const idle=time(600,()=>r.update(1/60))
const t=spec.transform
r.attend({x:t.x-Math.sin(t.yaw-2.2)*1.4,y:1.55,z:t.z-Math.cos(t.yaw-2.2)*1.4})
const turn=time(240,()=>r.update(1/60))
const g=r.mesh.geometry,bytes=Object.values({...g.attributes,index:g.index}).reduce((n,a)=>n+a.array.byteLength,0)
console.log(JSON.stringify({node:process.version,
  bindMs:+median(bind).toFixed(3),assembleMs:+median(build).toFixed(2),
  updateIdleUs:+(median(idle)*1000).toFixed(0),updateTurnUs:+(median(turn)*1000).toFixed(0),updateMaxUs:+(Math.max(...idle,...turn)*1000).toFixed(0),
  vertices:g.attributes.position.count,triangles:g.index.count/3,geometryBytes:bytes,bones:r.mesh.skeleton.bones.length,
  castingBytes:readFileSync('content/pilot/keeper.json').length,residentsBin:readFileSync('src/residents/residents.bin').length},null,1))
r.dispose()
