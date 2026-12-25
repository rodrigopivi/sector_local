// Are the houses, streets and everything else of the city the same bytes in two builds? Run each through tools/engine/profile/build.mjs first.
//   node tasks/evidence/ENG_06/shapes.mjs BEFORE NOW
import {createHash} from 'node:crypto'
import {serve,launch,open,quiet} from '../../../tools/engine/profile/open.mjs'
await quiet();const seen=[]
for(const dist of process.argv.slice(2,4)){
  const site=await serve(dist),b=await launch()
  try{
    const {page}=await open(b,site.url+'?play&quality=high&detail=full',{context:{viewport:{width:640,height:400}}})
    seen.push(await page.evaluate(async()=>{
      const g=__game,known=new Map(),out=[],hex=async a=>{const v=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);return [...new Uint8Array(await crypto.subtle.digest('SHA-256',v.slice()))].slice(0,12).map(x=>x.toString(16).padStart(2,'0')).join('')}
      // People, vehicles, pigeons and the player move. All that stands still is compared.
      const moving=new Set([g.residents.root,g.traffic?.root,g.flocks?.root,g.flocks?.group].filter(Boolean)),list=[]
      const go=o=>{if(moving.has(o))return;list.push(o);o.children.forEach(go)};go(g.scene)
      for(const o of list){const of=o.geometry;if(!of)continue
        const parts=[]
        for(const [n,a] of [['index',of.index],...Object.entries(of.attributes)]){const own=a?.data??a;if(!own?.array)continue;if(!known.has(own))known.set(own,[own.array.length?await hex(own.array):'-',own.array.byteLength]);parts.push([n,...known.get(own)])}
        out.push({name:o.name||o.type,parents:((o,l=[])=>{while(o=o.parent)l.push(o.name||o.type);return l.join(' < ')})(o)+' | '+(o.material?.name||o.material?.type)+' '+Object.keys(o.userData).join(),parts,own:JSON.stringify([o.matrixWorld.elements,o.count??0,o.instanceMatrix?await hex(o.instanceMatrix.array):0])})}
      return {bytes:[...known.values()].reduce((s,x)=>s+x[1],0),out}
    }))
  }finally{await b.close();await site.close()}
}
const [a,z]=seen,count=f=>a.out.filter((x,i)=>JSON.stringify(f(x))!==JSON.stringify(f(z.out[i]??{}))).length
// Clouds, water, the player and guests stand elsewhere at every start, also in the same build. Their shapes are the same.
const other=a.out.flatMap((x,i)=>{const y=z.out[i];return JSON.stringify(x.parts)===JSON.stringify(y?.parts)?[]:[{at:i,name:x.name,parents:x.parents,differs:x.parts.filter((p,j)=>JSON.stringify(p)!==JSON.stringify(y?.parts[j])).map(p=>p[0]+' '+p[2]+' bytes')}]})
console.log(JSON.stringify({objects:[a.out.length,z.out.length],megabytes:[a.bytes/1e6,z.bytes/1e6].map(v=>+v.toFixed(2)),otherShapes:other,otherPlaces:count(x=>x.own),names:[...new Set(a.out.filter((x,i)=>x.own!==z.out[i]?.own).map(x=>x.name))]}))
