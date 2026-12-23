// Reads the current game code. Writes the closures and, for each candidate, the
// stretches of the mapped axis where a wall or backdrop of the game stands in the
// way (rays 1.65 m above the plaza level, 1.5 m each side and on the axis).
// No browser and no graphics card. node references/expansion/game.mjs
import {readFileSync,writeFileSync} from 'node:fs'
import {createServer} from 'vite'
import {MeshStandardMaterial,Raycaster,Texture,Vector3,Group,DoubleSide} from 'three/webgpu'
import {load} from './network.mjs'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}})
const get=file=>server.ssrLoadModule('/src/'+file)
const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
const round=v=>Math.round(v*100)/100
try{
  const {exits}=await get('barriers.ts')
  const {district,precinct}=await get('sanFrancisco/contracts.ts')
  const {marketRoute}=await get('mercaderes/route.ts')
  const parts={
    'plaza corners and backdrop':(await get('streets.ts')).streets(stone),
    'San Francisco':(await get('sanFrancisco/route.ts')).buildDistrict({layout:district,stone}).group,
    'Santa Catalina':(await get('santaCatalina/build.ts')).buildCatalina(stone,()=>{}).group,
    'cross streets':(await get('crossStreets/build.ts')).crossBuildings(stone).group,
    'Mercaderes':(await get('mercaderes/build.ts')).marketBuildings(stone).group,
  }
  const root=new Group()
  for(const [name,group] of Object.entries(parts)){group.name=name;root.add(group)}
  root.traverse(o=>{for(const m of [o.material].flat())if(m)m.side=DoubleSide})
  root.updateMatrixWorld(true)
  const owner=o=>{while(o.parent!==root)o=o.parent;return o.name}
  const {candidates}=load(exits.map(clean),precinct)
  const blocked=Object.fromEntries(candidates.map(c=>{
    const hits=[]
    let base=0
    for(let i=1;i<c.fresh.length;i++){
      const [a,b]=[c.fresh[i-1],c.fresh[i]],length=Math.hypot(b[0]-a[0],b[1]-a[1])
      const d=new Vector3((b[0]-a[0])/length,0,(b[1]-a[1])/length)
      for(const side of [-1.5,0,1.5]){
        const from=new Vector3(a[0]-d.z*side,1.65,a[1]+d.x*side)
        const ray=new Raycaster(from,d,0,length)
        for(const h of ray.intersectObject(root,true))hits.push({m:round(base+h.distance),part:owner(h.object)})
      }
      base+=length
    }
    hits.sort((p,q)=>p.m-q.m)
    // Faces of one building lie close together. Report them as one stretch.
    const runs=[]
    for(const h of hits){
      const last=runs.at(-1)
      if(last&&last.part===h.part&&h.m-last.to<12)last.to=h.m
      else runs.push({part:h.part,from:h.m,to:h.m})
    }
    return [c.id,runs]
  }))
  const out={note:'Snapshot of the game code. Distances in metres from the current closure along the candidate.',
    closures:exits.map(clean),park:{north:precinct.north,west:precinct.west,east:precinct.east},
    mercaderesEnd:round(marketRoute.face),blocked}
  writeFileSync(process.argv[2]??new URL('game.json',import.meta.url),JSON.stringify(out,null,1)+'\n')
}finally{await server.close()}
function clean({axis,at,lo,hi}){return {axis,at:round(at),lo:round(lo),hi:round(hi)}}
