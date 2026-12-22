// The plaza's crowd, a player and the GEN_51 resident without a browser or GPU.
// It mounts src/cities/arequipa/visitor.ts itself. Used by run.mjs and tests/gen_51.test.mjs.
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_51/cache-'+process.pid,logLevel:'error'})
export const T=await server.ssrLoadModule('three/webgpu'),P=await server.ssrLoadModule('/src/pedestrians.ts'),V=await server.ssrLoadModule('/src/cities/arequipa/visitor.ts')
export const N=await server.ssrLoadModule('/src/residents/navigation.ts'),L=await server.ssrLoadModule('/src/residents/places.ts')
export const {createTraversal}=await server.ssrLoadModule('/src/traversal.ts'),{portalDimensions}=await server.ssrLoadModule('/src/portalStairs.ts')
const M=await server.ssrLoadModule('/src/residents/model.ts')
await server.close()
const data=M.parse(new Uint8Array(readFileSync('src/residents/residents.bin')).buffer)
export const files={missing:null}
globalThis.fetch=async url=>{const f=String(url).split('?')[0].split('/').pop();return files.missing?.test(f)?{ok:false,status:404}:{ok:true,arrayBuffer:async()=>new Uint8Array(readFileSync('content/fixtures/gen41/'+f)).buffer}}

export async function town({seed=11,player,west=true,market=true,seen}={}){
  const sim=P.crowdSimulation({seed,west,market}),root=new T.Group(),materials=[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()]
  const crowd={...sim,root,meshes:[{material:materials}]},world=new T.Scene(),camera=new T.PerspectiveCamera(60,1.6,.1,400),blocks=player?.blocks??[]
  camera.position.set(0,60,0);camera.rotation.x=Math.PI/2;camera.updateMatrixWorld()
  seen?.({sim,world})
  const visit=await V.mountVisitor({scene:world,camera,crowd,data,reduced:()=>false,compile:async()=>{},obstacles:()=>blocks})
  const h={sim,visit,camera,world,blocks,time:0,step(dt=1/60,at=null){h.sim.update(dt,at);h.visit.update(dt,at);h.time+=dt},materials}
  return h
}
