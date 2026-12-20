// Node-only count of vertex, index and instance buffers. No image decoding.
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Group,TextureLoader,Texture,MeshStandardMaterial} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {gardens}=await load('gardens')
const {furnish}=await load('mercaderes/furniture')
const {pedestrians}=await load('pedestrians')
const {parse}=await load('residents/model')
await server.close()
globalThis.location={search:""}
TextureLoader.prototype.loadAsync=async()=>new Texture()
const garden=await gardens(new MeshStandardMaterial()),group=new Group()
furnish(group,garden.kit,garden.plantTrees)
const bin=readFileSync('src/residents/residents.bin')
const data=parse(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength))
const crowd=pedestrians({data,market:true,west:true})
const seen=new Set()
function count(o,shared=false){
  let bytes=0
  o.traverse(m=>{
    if(!m.geometry)return
    const g=m.geometry
    for(const a of [m.instanceMatrix,m.instanceColor,...shared?[]:[g.index,...Object.values(g.attributes)]]){
      if(a && !seen.has(a.array.buffer)){
        seen.add(a.array.buffer)
        bytes+=a.array.buffer.byteLength
      }
    }
  })
  return bytes
}
console.log('Additional static buffers excluding shared broadleaf',group.children.reduce((s,c)=>s+count(c,c.name==='Broadleaf'),0))
for(const [a,b] of [[74,185],[185,308],[308,432],[432,550]]){
  let n=0,total=0
  crowd.people.forEach((p,i)=>{
    if(p.market && p.x>a && p.x<b){
      total+=count(crowd.meshes[i])
      n++
    }
  })
  console.log(a,b,n,total)
}
