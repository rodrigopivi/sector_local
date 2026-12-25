// GEN_02 • The outputs of Mercaderes as numbers: parcels, geometry buffers, lights and collisions.
//   import {reference} from 'tools/generative/baseline.mjs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'

const digest=data=>createHash('sha256').update(data).digest('hex')
const json=value=>JSON.stringify(value,(k,v)=>v===Infinity?'inf':v===-Infinity?'-inf':v)

/** Exact outputs of one checkout. */
export async function reference(root='.'){
  const {createServer}=await import('vite')
  const server=await createServer({root,server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true},logLevel:'silent',
    cacheDir:resolve('qa-output/GEN_02/.vite-probe')})
  try{
    const load=path=>server.ssrLoadModule(path)
    const {parcels}=await load('/src/mercaderes/frontages.ts')
    const {marketBuildings}=await load('/src/mercaderes/build.ts')
    const {collisionLayout}=await load('/src/traversal.ts')
    const {portalDimensions}=await load('/src/portalStairs.ts')
    const {MeshStandardMaterial,Texture}=await load('three/webgpu')
    const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})

    function snapshot(){
      const {group,lights}=marketBuildings(stone)
      const meshes=[]
      group.traverse(o=>{
        if(!o.isMesh)return
        const {attributes,index}=o.geometry,buffers={}
        for(const [key,attr] of Object.entries({...attributes,index})){
          if(!attr)continue
          const a=attr.array,bytes=Buffer.from(a.buffer,a.byteOffset,a.byteLength)
          buffers[key]={type:a.constructor.name,size:attr.itemSize,normalized:attr.normalized,bytes:bytes.length,sha256:digest(bytes)}
        }
        meshes.push({name:o.name,material:o.material.type,vertices:attributes.position.count,
          triangles:(index?index.count:attributes.position.count)/3,buffers})
      })
      const {blocks}=collisionLayout(portalDimensions.bays,portalDimensions.floor)
      return {
        parcels:{count:parcels.length,bytes:Buffer.byteLength(JSON.stringify(parcels)),sha256:digest(JSON.stringify(parcels))},
        meshes,
        bufferBytes:meshes.flatMap(m=>Object.values(m.buffers)).reduce((n,b)=>n+b.bytes,0),
        triangles:meshes.reduce((n,m)=>n+m.triangles,0),
        lights:{count:lights.length,sha256:digest(json(lights))},
        collisions:{count:blocks.length,sha256:digest(json(blocks))},
      }
    }
    const lot=parcels.find(p=>p.style==='display' && p.block===1 && p.side==='north')
    const original=snapshot(),again=snapshot()
    const repeat=json(original)===json(again)

    // Known seed-change control: only the seed of one display lot changes.
    const source=json(parcels),seed0=lot.seed
    let control
    try{
      lot.seed+=1
      const changed=snapshot()
      control={field:`parcels[${parcels.indexOf(lot)}].seed`,from:seed0,to:lot.seed,
        parcelsChanged:changed.parcels.sha256!==original.parcels.sha256,
        meshesChanged:changed.meshes.map((m,i)=>({name:m.name,index:i,
          buffers:Object.keys(m.buffers).filter(k=>m.buffers[k].sha256!==original.meshes[i].buffers[k]?.sha256),
          triangles:m.triangles-original.meshes[i].triangles})).filter(m=>m.buffers.length),
        lightsChanged:changed.lights.sha256!==original.lights.sha256,
        collisionsChanged:changed.collisions.sha256!==original.collisions.sha256}
    }finally{
      lot.seed=seed0
    }
    const restored=json(parcels)===source && json(snapshot())===json(original)
    return {reference:original,repeatable:{sameProcess:repeat,afterControl:restored},seedControl:control}
  }finally{
    await server.close()
  }
}
