import {createServer} from 'vite'
import {frame} from '../coordinates/frame.mjs'
import {surface} from './surface.mjs'

const round=value=>Number(value.toFixed(7))
export async function profiles(){
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true}})
  try{
    const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
    const {district}=await load('sanFrancisco/contracts')
    const {roadY,start,end,sides}=await load('santaCatalina/layout')
    const {base,gradeStart,gradeEnd}=await load('crossStreets/layout')
    const x=[sides[0].limit,gradeStart,gradeEnd,80]
    const z=[end,...district.crossings.map(c=>c.z).reverse(),start]
    const grid={frame,units:'m',datum:'fountain-pavement',status:'provisional',
      measuredSamples:0,verticalErrorMetres:null,x,z,
      rows:z.map(depth=>x.map(east=>round(base(east,depth))))}
    const sample=surface(grid)
    const channels={santaCatalina:[],sanFrancisco:[]}
    const stations=new Set([start,end,...z])
    for(let depth=start;depth>end;depth-=5)stations.add(depth)
    for(const side of sides)for(const gap of side.gaps)stations.add(gap.z)
    const mid=(sides[0].x+sides[1].x)/2
    for(const depth of [...stations].sort((a,b)=>b-a)){
      const street=district.section(depth)
      const add=(channel,east,expected)=>{
        const y=sample(east,depth)
        if(Math.abs(y-expected)>1e-6)throw Error('Unexpected grade change at '+depth)
        channel.push({x:round(east),z:depth,y:round(y)})
      }
      add(channels.santaCatalina,mid,roadY(depth))
      if(depth>=district.crossings.at(-1).z)add(channels.sanFrancisco,street.axis,street.street)
    }
    return {grid,channels}
  }finally{await server.close()}
}
