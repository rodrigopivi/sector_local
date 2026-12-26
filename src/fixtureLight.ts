import {DataTexture,LinearFilter,RedFormat} from 'three/webgpu'
import { texture,vec2,cameraPosition, materialEmissive, normalWorld, diffuseColor, modelWorldMatrixInverse, positionWorld, uniform, vec3, vec4 } from 'three/tsl'
import { brackets, postXs, postZ, sideStations } from './passageLayout'
import { lamps } from './gardenLayout'

// Approximate the indirect contribution of repeated fixtures on their own
// receiving surfaces. No additional shadow pass or lights outside each mesh.
export const fixtures=uniform(0)
const warm=vec3(1,.57,.23)
const local=modelWorldMatrixInverse.mul(vec4(positionWorld,1)).xyz

export function arcadePools(pitch:number,floor:number,first:number,last:number){
  const x=local.x.sub(first).div(pitch).round().mul(pitch).add(first).clamp(first,last)
  const y=local.y.div(floor).floor().clamp(0,1).mul(floor).add(5.25)
  const offset=local.sub(vec3(x,y,-2.6))
  const r2=offset.dot(offset)
  const floorBounce=offset.y.smoothstep(-5.2,-3).oneMinus().mul(1.3).add(1)
  const falloff=floorBounce.mul(r2.add(2).reciprocal().mul(2.9)).mul(r2.smoothstep(29,53).oneMinus())
  return diffuseColor.rgb.mul(warm).mul(falloff).mul(fixtures)
}

// Four quadrants share three sets of lampposts. Compare squared distances
// to the actual stations so pavement pools stay put as the camera moves.
const stations=lamps.filter(([x,z])=>x>0&&z>0)
// Nearest physical fixture, with one shared elevation for the virtual
// image on wet paving. Keep paired lobes visible across each street.
export function passageFalloff(p:typeof positionWorld.xz,reflection=false){
  const dx=postXs.map(x=>p.x.sub(x).abs()).reduce((a,b)=>a.min(b))
  const dz=sideStations.map(z=>p.y.sub(z).abs()).reduce((a,b)=>a.min(b))
  const side=p.x.sub(brackets[0]!.x).abs().min(p.x.sub(brackets[sideStations.length]!.x).abs())
  const row=p.y.sub(postZ).abs()
  const split=reflection ? .59 : 0
  return dx.pow(2).add(row.sub(split).mul(row.sub(split))).min(side.pow(2).add(dz.sub(split).mul(dz.sub(split))))
}

// Bake the fixture footprints once at half-metre resolution. This avoids
// evaluating every lamp per pixel and keeps wet and dry pools registered.
/** Two texels to the metre. ENV_77: west to the end of the bridge and north past Puente Grau. ENV_85: south past the ends of Cruz Verde, Sucre and General Morán. */
const south=92,[west,width,height]=[-560,2304,1340] as const
function paint(data:Uint8Array,lights:readonly {x:number,z:number}[]){
  for(const light of lights){
    const u=(light.x-west)*2,v=(south-light.z)*2
    for(let j=Math.max(0,Math.floor(v-20));j<Math.min(height,v+20);j++)
      for(let i=Math.max(0,Math.floor(u-20));i<Math.min(width,u+20);i++){
        const r2=((i+.5-u)**2+(j+.5-v)**2)/4
        const gain=14/(14+r2)*Math.min(1,Math.max(0,(96-r2)/60))
        const k=j*width+i
        data[k]=Math.max(data[k]!,Math.round(255*gain))
      }
  }
}
let pools:DataTexture|undefined,all:readonly {x:number,z:number}[]=[]
/** GEN_57, trial only. Lamps that moved: then paint all lamps again. */
export function relight(from:readonly {x:number,z:number}[],to:readonly {x:number,z:number}[]){
  if(!pools)return
  const data=pools.image.data as Uint8Array
  all=[...all.filter(l=>!from.some(f=>Math.hypot(f.x-l.x,f.z-l.z)<.01)),...to]
  data.fill(0)
  paint(data,all)
  pools.needsUpdate=true
}
export function districtPools(lights:readonly {x:number,z:number}[]){
  const data=new Uint8Array(width*height)
  paint(data,lights)
  const map=pools=new DataTexture(data,width,height,RedFormat)
  all=lights
  map.magFilter=map.minFilter=LinearFilter
  map.needsUpdate=true
  const coord=positionWorld.xz.sub(vec2(west,south)).div(vec2(width/2,-height/2))
  return diffuseColor.rgb.mul(warm).mul(fixtures).mul(texture(map,coord).r).mul(1.45)
}

export function passagePools(){
  const d=passageFalloff(positionWorld.xz)
  const pool=d.add(6).reciprocal().mul(7.6).mul(d.smoothstep(34,90).oneMinus())
  return diffuseColor.rgb.mul(warm).mul(fixtures).mul(pool)
}

export function pathPools(){
  const offsets=stations.map(([x,z])=>positionWorld.xz.abs().sub(vec3(x,0,z).xz))
  const r2=offsets.map(d=>d.dot(d)).reduce((a,b)=>a.min(b))
  const plaza=r2.add(14).reciprocal().mul(5.8).mul(r2.smoothstep(20,90).oneMinus())
  return diffuseColor.rgb.mul(warm).mul(fixtures).mul(plaza).add(passagePools())
}

// Reflect the four inner lampposts across the pool plane. Only the water mesh
// receives this term. The upper dishes are above the lower lanterns.
export function poolGlints(){
  const p=positionWorld
  const view=cameraPosition.sub(p).normalize()
  const r=view.negate().reflect(normalWorld)
  const station=stations[0]!
  const elevation=vec3(0,4.15,0).y.sub(p.y)
  const image=p.xz.add(r.xz.mul(elevation.div(r.y.max(.035))))
  const delta=image.abs().sub(vec3(station[0],0,station[1]).xz)
  const highlight=delta.dot(delta).mul(.65).add(1).reciprocal()
  const visible=r.y.smoothstep(0,.09).mul(p.y.smoothstep(.55,1).oneMinus())
  return materialEmissive.add(warm.mul(highlight).mul(visible).mul(fixtures).mul(1.8))
}
