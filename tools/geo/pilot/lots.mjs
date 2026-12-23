// Place the reviewed GEO_06 lots on the houses that stand along the same
// walls today. Offline. Writes src/northPilot/lots.json.
import {readFileSync,writeFileSync} from 'node:fs'
import {createServer} from 'vite'

const file=new URL('../../../src/northPilot/lots.json',import.meta.url)
// Houses on San Francisco and its corner with Zela follow the street
// photographs (ENV_34). An inferred lot must not replace them.
const photographed=['moral-ugarte/francisco/37549','ugarte-zela/zela/90096','ugarte-zela/zela/99358']
// A lot that ends less than one bay from an existing party wall moves to it.
// Leaving the strip would add a house that is only a door.
export const reach=3.2
const mm=v=>Math.round(v*1000)/1000

export async function place(){
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
  try{
    const {links}=await server.ssrLoadModule('/src/crossStreets/layout.ts')
    const {sides,end}=await server.ssrLoadModule('/src/santaCatalina/layout.ts')
    const houses=links.flatMap(l=>l.faces.map(f=>({id:`${l.id}/${f.side}/${f.lot}`,street:l.id,x:f.x,z:f.z,nx:f.nx,nz:f.nz,width:f.length})))
    for(const s of sides)for(const [i,{north,south}] of s.runs.entries()){
      if(s.sign<0&&i===2||north<end)continue
      const count=Math.max(1,Math.round((south-north)/15)),width=(south-north)/count
      for(let j=0;j<count;j++)houses.push({id:`santa/${s.sign}/${i}/${j}`,street:'santa',x:s.x,z:south-(j+.5)*width,nx:-s.sign,nz:0,width})
    }
    const {blocks}=JSON.parse(readFileSync(new URL('../../../tasks/evidence/GEO_06/blocks.json',import.meta.url)))
    const lots=[],reserved=[]
    for(const block of blocks)for(const lot of block.inferred){
      if(photographed.includes(lot.id)){reserved.push(lot.id);continue}
      const ends=[lot.front[0],lot.front.at(-1)]
      const found=[]
      for(const h of houses){
        if(h.street!==lot.street)continue
        // u runs along the wall as the facade writer counts it, from the
        // left end. d is the distance out from the wall.
        const u=ends.map(([x,z])=>(x-h.x)*h.nz-(z-h.z)*h.nx+h.width/2).sort((a,b)=>a-b)
        const d=ends.map(([x,z])=>(x-h.x)*h.nx+(z-h.z)*h.nz)
        if(Math.max(...d.map(Math.abs))>1)continue
        let [from,to]=u
        if(from<reach)from=0
        if(h.width-to<reach)to=h.width
        if(Math.min(to,h.width)-Math.max(from,0)<2.5)continue
        found.push({id:lot.id,house:h.id,from:mm(from),to:mm(to),proposed:mm(u[1]-u[0]),sector:block.id})
      }
      if(found.length!==1)throw Error(`${lot.id} meets ${found.length} houses`)
      lots.push(found[0])
    }
    return {attribution:'© OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright',
      source:'tasks/evidence/GEO_06/blocks.json',reserved,lots}
  }finally{await server.close()}
}
export const text=data=>JSON.stringify(data,null,1)+'\n'
if(import.meta.main){
  const data=await place()
  writeFileSync(file,text(data))
  for(const l of data.lots)console.log(l.id.padEnd(30),l.house.padEnd(14),l.from,l.to,'proposed',l.proposed)
}
