import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Mesh,Raycaster,Vector3} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {marketPaving}=await load('mercaderes/build')
const {market}=await load('mercaderes/route')
const {cobbles}=await load('terraces')
const {sidewalkPaving}=await load('passageDining')
const {groundSampler}=await load('traversal')
await server.close()
const near=(a,b,eps=.001)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)
const ground=groundSampler()
const meshes=[cobbles(),sidewalkPaving(),marketPaving()].map(g=>new Mesh(g))
for(const x of [73.99,74,74.01,75.5,77,149.99,150,150.01]){
 const {north,south}=market.section(x)
 const reference=[-71,-70.32,-70.21,-70.1,-65.1,-57].map(z=>ground({x,z}))
 if(x<=74.01)reference.forEach((y,i)=>near(y,[.085,.085,.0375,-.01,-.01,-.01][i],.00001))
 let worst=0,points=0
 for(let z=north+.001;z<south;z+=.025){
  const hits=new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0),0,2).intersectObjects(meshes)
  assert.ok(hits.length,'missing '+[x,z])
  const error=Math.abs(hits[0].point.y-ground({x,z}))
  assert.ok(error<.01,[x,z,error].join(','))
  worst=Math.max(worst,error)
  points++
 }
 console.log(JSON.stringify({x,reference,points,worst}))
}
