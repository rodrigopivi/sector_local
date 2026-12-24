// Shapes of today's outside and of the new one, counted without a browser: node tasks/evidence/DCC_09/size.mjs
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'}),load=n=>vite.ssrLoadModule(n)
const {MeshStandardMaterial,Texture,Vector3}=await load('three/webgpu'),{cathedral}=await load('/src/cathedral.ts'),{cathedralModel}=await load('/src/cathedralModel/cathedral.ts')
const map=new Texture(),stone=()=>new MeshStandardMaterial({map,normalMap:map,roughnessMap:map})
const sum=(root,nave=false)=>{let meshes=0,points=0,bytes=0,triangles=0;const kept=new Set();root.traverse(m=>{
  if(!m.isMesh)return
  for(let o=m;o;o=o.parent)if(o.name==='Nave'&&!nave)return
  if(!m.visible)return
  const g=m.geometry;meshes++;points+=g.attributes.position.count
  triangles+=(g.index?.count??g.attributes.position.count)/3*(m.count??1)
  for(const a of [...Object.values(g.attributes),g.index,m.instanceMatrix])if(a&&!kept.has(a)){kept.add(a);bytes+=a.array.byteLength}
});return {meshes,points,triangles,megabytes:+(bytes/1e6).toFixed(2)}}
console.log('today',sum(cathedral(92.43,52,stone()).root))
console.log('today with the nave',sum(cathedral(92.43,52,stone()).root,true))
const model=cathedralModel(stone())
for(const z of [30,130]){model.updateDetail({position:new Vector3(0,2,z)});console.log(`new from ${z} m`,sum(model.root))}
await vite.close()
