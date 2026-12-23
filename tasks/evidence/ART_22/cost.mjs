// CPU time of one crowd update in Node, with and without conversations.
// node tasks/evidence/ART_22/cost.mjs [seconds]
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
const root=new URL('../../../',import.meta.url).pathname
const vite=await createServer({root,server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const P=await vite.ssrLoadModule('/src/pedestrians.ts'),M=await vite.ssrLoadModule('/src/residents/model.ts'),{PerspectiveCamera}=await vite.ssrLoadModule('three/webgpu')
await vite.close()
const bin=readFileSync(root+'src/residents/residents.bin'),data=M.parse(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength))
const seconds=+(process.argv[2]??60),town={west:true,market:true,data},dt=1/60,far={x:1e4,z:1e4}
const near=new PerspectiveCamera(55,16/9,.1,500)
function measure(step){
  const times=[]
  for(let f=0;f<(seconds+15)*60;f++){const t=performance.now();step();if(f>=900)times.push(performance.now()-t)}
  const mean=times.reduce((a,b)=>a+b,0)/times.length
  times.sort((a,b)=>a-b)
  return {mean,p95:times[Math.floor(times.length*.95)],worst:times.at(-1)}
}
const views={
  'movement only, no bodies':talk=>{const s=P.crowdSimulation({...town,talk});return [()=>s.update(dt,far),()=>{}]},
  'camera beside the trio':talk=>{const c=P.pedestrians({...town,talk});near.position.set(65,2.2,-160);near.lookAt(68.6,1.3,-164.4);near.updateMatrixWorld();return [()=>c.update(dt,far,near),()=>c.dispose()]},
  'every resident posed':talk=>{const c=P.pedestrians({...town,talk});return [()=>c.update(dt,far),()=>c.dispose()]},
}
for(const [name,make] of Object.entries(views)){
  const runs={false:[],true:[]}
  // Alternate, so that a busy moment does not favour one side.
  for(const talk of [false,true,true,false,false,true]){const [step,end]=make(talk);runs[talk].push(measure(step));end()}
  const mid=(l,k)=>l.map(r=>r[k]).sort((a,b)=>a-b)[1].toFixed(3)
  for(const talk of [false,true])console.log(`${name} | ${talk?'with':'without'} | mean ${mid(runs[talk],'mean')} ms | p95 ${mid(runs[talk],'p95')} ms | worst ${mid(runs[talk],'worst')} ms`)
}
