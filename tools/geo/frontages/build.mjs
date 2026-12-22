import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {generate} from '../streets/network.mjs'
import {inside} from '../extract/map.mjs'

const blocks=JSON.parse(readFileSync(new URL('../../../tasks/evidence/GEO_06/blocks.json',import.meta.url))).blocks
const families=['house','gallery','shop']
const length=([x,z],[a,b])=>Math.hypot(x-a,z-b)

// Keep the unused leg of a bent frontage clear. Local u runs along the
// facade, d into the parcel from the street, both in metres.
function frame(block,lot){
  const segments=lot.front.slice(1).map((b,i)=>[lot.front[i],b])
  const [a,b]=segments.sort((p,q)=>length(...q)-length(...p))[0]
  const span=length(a,b)
  const outward={santa:[-1,0],francisco:[1,0],moral:[0,1],zela:[0,-1],
    ugarte:[0,block.id==='moral-ugarte'?-1:1]}[lot.street]
  let nx=(a[1]-b[1])/span,nz=(b[0]-a[0])/span
  if(nx*outward[0]+nz*outward[1]<0){nx=-nx;nz=-nz}
  const point=(u,d)=>[(a[0]+b[0])/2+u*nz-d*nx,(a[1]+b[1])/2-u*nx-d*nz]
  const depth=Math.min(lot.depth-.12,7)
  const width=span-2*(.35+Math.min(Math.abs(nx),Math.abs(nz))*depth)
  return {nx,nz,point,width,depth}
}

export async function study(){
  const {floor}=await generate()
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  try{
    const {streetBatch,facadeWriter,entryWidth}=await server.ssrLoadModule('/src/streetFacade.ts')
    const {stream}=await server.ssrLoadModule('/src/generative/identity.ts')
    const kit={floor,streetBatch,facadeWriter,entryWidth,stream}
    return (worldSeed=42,overrides={})=>{
      for(const id of Object.keys(overrides))
        if(!blocks.some(b=>b.inferred.some(l=>l.id===id)))throw Error('Unknown lot '+id)
      return blocks.map(block=>{
        const lots=[],reserved=[]
        for(const lot of block.inferred){
          const rule=overrides[lot.id]??{}
          if(rule.landmark||rule.mission){reserved.push({id:lot.id,...rule});continue}
          lots.push(build(kit,block,lot,worldSeed,rule))
        }
        const batches=lots.length?['stone','glass'].map(key=>mergeGeometries(lots.map(l=>l[key]))):[]
        return {id:block.id,lots,reserved,batches}
      })
    }
  }finally{await server.close()}
}

function build({floor,streetBatch,facadeWriter,entryWidth,stream},block,lot,worldSeed,rule){
  const {id}=lot
  const {point,nx,nz,width,depth}=frame(block,lot)
  const key={generatorVersion:1,worldSeed,packId:'geo.north',recordId:id,feature:'frontage',seed:rule.seed}
  const rng=stream(key)
  const family=rule.family??rng.pick(families)
  const floors=family==='shop'?1:2,bays=Math.max(1,Math.floor(width/3.2))
  const entry=rule.entry??rng.int(bays)
  if(!families.includes(family)||!Number.isInteger(entry)||entry<0||entry>=bays)throw Error('Invalid opening plan '+id)
  const plan={id,floors,bays,entry,gallery:family==='gallery',lampInset:.8,shop:{door:2.2,pier:.6}}
  let seed=rng.int(10000)
  // The secondary opening is narrower. Keep it off the primary bay.
  while((bays>1&&(seed+2)%bays===entry)||(family==='house'&&seed%4===1))seed++
  const wash=rng.pick([0xede3d2,0xd9ac65,0xe2b295,0xf5efdf])
  const height=floors*4.25,span=width/bays,door=(entry+.5)*span-width/2
  const opening=entryWidth(span,4.25-.78,false)
  const stairs=lot.depth>=11,setback=stairs?4.8:2.7,run=setback-1.2
  const street=u=>{
    const y=floor(...point(u,-.01))
    if(!Number.isFinite(y))throw Error('Missing sidewalk '+id)
    return y
  }
  const threshold=street(door)+(stairs?.22:.06),base=threshold-.12
  const bottom=Math.min(street(-width/2),street(width/2),base)-.35
  const spec={key,plan,family,seed,wash,width,depth,height,door,opening,threshold,stairs,setback,run,
    origin:point(0,0),normal:[nx,nz]}
  const m=streetBatch(true),g=streetBatch(false,true)
  facadeWriter(m,g,true,undefined,true)(0,0,0,1,width,height,seed,true,0,wash,undefined,plan)
  const back=depth-setback
  m.box(0,(bottom-base+height)/2,-(back+1.355)/2,0,1,width,height+base-bottom,back-1.355,wash)
  m.box(0,(bottom-base)/2,-.6725,0,1,width,base-bottom,1.365,0x998b7a)

  // Warp each slab top to the sampled grade. Split the stair strip off
  // beside a clear 1.3 m lane. The final landing meets the sill at z=.02.
  const slabs=[]
  function slab(left,right,start,end,top){
    const batch=streetBatch(true)
    batch.box((left+right)/2,-.5,setback-(start+end)/2,0,1,right-left,1,end-start,0xb6aa98)
    const mesh=batch.mesh().geometry,p=mesh.attributes.position
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)<-.5?bottom:top(p.getX(i),setback-p.getZ(i))
      p.setY(i,y-base)
    }
    mesh.computeVertexNormals()
    slabs.push(mesh)
  }
  const lane=door+(stairs?.32:0)
  const ramp=(u,d)=>street(u)+(threshold-street(u))*Math.min(1,d/run)
  const left=door-1.08,right=door-.33
  const cuts=[-width/2,...(stairs?[left,right]:[]),width/2]
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i]
    if(stairs&&a===left){
      slab(a,b,run,setback-.02,()=>threshold)
      const mid=(street(door)+threshold)/2
      slab(a,b,0,run-.36,u=>street(u))
      slab(a,b,run-.36,run,()=>mid)
    }else{
      const n=Math.ceil((b-a)/.4)
      for(let j=0;j<n;j++){
        const lo=a+j*(b-a)/n,hi=a+(j+1)*(b-a)/n
        slab(lo,hi,0,run,ramp)
        slab(lo,hi,run,setback-.02,()=>threshold)
      }
    }
  }
  const [x,z]=point(0,setback)
  const world=geo=>geo.rotateY(Math.atan2(nx,nz)).translate(x,base,z)
  const stone=world(mergeGeometries([m.mesh().geometry,...slabs])),glass=world(g.mesh().geometry)
  const ring=lot.polygon.coordinates[0]
  const footprint=[[-1,setback],[1,setback],[1,depth],[-1,depth]].map(([s,d])=>point(s*width/2,d))
  footprint.push(footprint[0])
  if(!footprint.every(p=>inside(p,ring)))throw Error('Body outside lot '+id)
  return {spec,stone,glass,point,street,lane,ramp,footprint,ring}
}
