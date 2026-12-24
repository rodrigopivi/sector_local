import {readFileSync} from 'node:fs'
import {surface} from '../terrain/surface.mjs'
import {control} from './control.mjs'

const read=path=>JSON.parse(readFileSync(new URL('../../../tasks/evidence/'+path,import.meta.url)))
const clamp=v=>Math.max(0,Math.min(1,v))
const steps=(a,b,step)=>{
  const count=Math.ceil(Math.abs(b-a)/step)
  return Array.from({length:count+1},(_,i)=>i===count?b:a+(b-a)*i/count)
}
const ordered=values=>values.sort((a,b)=>a-b).filter((v,i,a)=>!i||v-a[i-1]>1e-8)
const offsets=([a,b,c,d],run)=>[a,b-run,b,(b+c)/2,c,c+run,d]

export async function generate(){
  const source=read('GEO_03/report.json')
  const {grid}=read('GEO_04/profiles.json')
  const terrain=surface(grid)
  const current=await control()
  const {district,west,cross,walkingSurface,precinct}=current
  const {profile}=district
  const [outer,inner]=west.sides
  const westAxis=(outer.x+inner.x)/2
  const stations=source.francisco.slice(1).map((node,i)=>{
    const junction=district.crossings[i]
    const mate=source.santa.find(w=>w.id===node.id)
    const gap=inner.gaps.find(g=>g.name.endsWith(junction.cross))
    if(!mate||!gap||Math.abs(mate.xz[1]-gap.z)>.1||Math.abs(node.xz[1]-junction.z)>.1)
      throw Error('Review mapped junction '+node.id)
    const link=cross.links.find(l=>l.id===junction.id)
    const cuts=ordered([link.start,link.start+1.8,link.right-1,link.right,
      ...link.sides.flatMap(s=>s.cuts),...grid.x.filter(x=>x>link.start&&x<link.right)])
    // Lateral order is north wall, north curb, south curb, south wall.
    function edges(x){
      const n=link.edge(x,-1),s=link.edge(x,1)
      return [n,n+link.widthAt(x,-1),s-link.widthAt(x,1),s]
    }
    function height(x,z){
      const [n,a,b,s]=edges(x)
      if(x<link.start||x>link.right||z<n-1e-8||z>s+1e-8)return
      const lip=clamp(Math.max(a-z,z-b)/profile.curbRun)
      const park=junction.cross==='Zela'?1-(1-clamp((z-n)/.8))*clamp((x-link.right+6)/6):1
      const y=terrain(x,z)+(profile.curbHeight+.01*(1-clamp((x-link.start)/1.8)))*lip*park
      // The garden has a raised base. Taper to its actual boundary elevation.
      const blend=clamp(x-link.right+1)
      if(!blend||park===1)return y
      const target=walkingSurface(link.right,Math.max(precinct.south,z))
      if(!Number.isFinite(target))throw Error('Missing park tie-in')
      return y+(target-y)*blend
    }
    return {id:junction.id,way:node.id,nodes:[mate.node,node.node],mapped:[mate.xz,node.xz],
      start:link.start,end:link.right,cuts,edges,height,junction,link}
  })
  // Reuse the reviewed local relief on the longitudinal streets. The analytic
  // surface is authoritative even where preview sections are sparse.
  function floor(x,z){
    if(x<grid.x[0]||x>grid.x.at(-1)||z<west.end||z>west.start)return
    for(const s of stations){
      if(x<s.start||x>s.end)continue
      const y=s.height(x,z)
      if(y!==undefined)return y
    }
    const w=west.catalinaFloor(x,z)
    if(w!==undefined)return terrain(Math.min(x,inner.x),z)+(w-west.roadY(z))
    if(z<precinct.south)return
    let east=walkingSurface(x,z)
    // Where the east ramp overtakes bare road, fade in the park datum
    // over its first 4 cm of rise. Keep the underlying curb and fence tie.
    if(east!==undefined&&z<=precinct.south+4.4&&x>=precinct.east-13){
      const base=current.routeBase(x,z)
      const offset=current.gardenLevel-district.section(z).street
      east=Math.max(base,east-offset*(1-clamp((east-current.gardenLevel)/.04)))
    }
    if(east!==undefined)return terrain(x,z)+(east-district.section(z).street)
  }
  function vertex(x,z){
    const y=floor(x,z)
    if(!Number.isFinite(y))throw Error('Unconnected section at '+[x,z])
    return [x,y,z]
  }
  const streets=[]
  function strip(id,axis,values,section){
    const rows=ordered(values).map(t=>{
      const {edges,run,extra=[]}=section(t)
      const samples=ordered([...offsets(edges,run),...extra])
      return {at:t,edges,vertices:samples.map(u=>axis==='x'?vertex(t,u):vertex(u,t))}
    })
    streets.push({id,axis,rows})
  }
  // ENV_89. The kerbs ease in beside the plaza and turn every corner in a curve.
  const turns=west.sides.flatMap(s=>s.gaps.map(c=>({...c,side:s})))
  const nearTurn=(z,side)=>turns.some(c=>c.side===side&&Math.abs(z-c.z)<8)
  strip('santa','z',[...steps(west.end,west.start,1),...steps(west.start-west.easing,west.start,.25),west.start-3,...turns.flatMap(c=>steps(c.z-8,c.z+8,.1)),...stations.flatMap(s=>offsets(s.edges(s.start),profile.curbRun)),...grid.z,west.portal,...west.crossings.map(c=>c.z)],
    z=>{
      const extra=west.sides.filter(s=>nearTurn(z,s)).flatMap(s=>steps(...[s.x,s.x-s.sign*(west.curb+.05)].sort((a,b)=>a-b),.08))
      return {edges:[outer.x,outer.x+west.curbAt(-1,z),inner.x-west.curbAt(1,z),inner.x],run:west.bevel,extra}
    })
  const eastCuts=stations.flatMap(s=>{
    const c=s.junction
    return [...offsets(s.edges(s.end),profile.curbRun),c.z,c.zone.z0+.8,
      ...steps(Math.max(precinct.south,c.zone.z0-2),c.zone.z1+2,.1)]
  })
  strip('francisco','z',[...steps(precinct.south,west.start,1),...eastCuts,...steps(west.start-profile.ramp,west.start,.1),west.start-profile.blendLength],
    z=>{
      const edges=district.section(z).edges
      const rounded=stations.some(s=>z>=s.junction.zone.z0-2&&z<=s.junction.zone.z1+2)
      const extra=rounded?[...steps(edges[0],edges[1]-profile.curbRun,.1),
        ...steps(edges[2]+profile.curbRun,edges[3],.1)]:[]
      if(rounded)extra.push(...steps(edges[1]-profile.curbRun,edges[1],.035),...steps(edges[2],edges[2]+profile.curbRun,.035))
      if(z<=precinct.south+4.5)extra.push(...steps(edges[1],edges[2],.12))
      return {edges,run:profile.curbRun,extra}
    })
  for(const s of stations){
    const {zone}=s.junction
    const right=zAt=>Math.min(grid.x.at(-1),district.section(zAt).edges[0])
    const eastEnd=Math.min(right(zone.z0),right(zone.z1),right(s.junction.z))
    const cuts=[...s.cuts,...steps(s.start,s.start+1.8,.1),...steps(s.start,s.end,1),
      ...steps(s.end,eastEnd-.5,1)]
    strip(s.id,'x',cuts,x=>{
      const edges=s.edges(x)
      return {edges,run:profile.curbRun,extra:s.id==='zela'?[edges[0]+.8]:[]}
    })
    // Reuse the exact through-street vertices. The eastern wall drifts in X.
    const rows=streets.at(-1).rows
    const seam=(street,edges,index)=>street.rows
      .filter(r=>r.at>=edges[0]-1e-8&&r.at<=edges[3]+1e-8).map(r=>r.vertices.at(index))
    rows[0].vertices=seam(streets[0],rows[0].edges,-1)
    const edges=s.edges(s.end)
    rows.push({at:district.section(s.junction.z).edges[0],edges,vertices:seam(streets[1],edges,0)})
  }
  const junctions=stations.map(s=>({
    id:s.id,way:s.way,nodes:s.nodes,mapped:s.mapped,
    centres:[vertex(westAxis,s.link.edge(s.start,-1)+west.half),
      vertex(district.section(s.junction.z).axis,s.junction.z)],
    corners:s.junction.corners.map(({id,building,radius,clearance})=>({id,building,radius,clearance}))
  }))
  return {current,stations,floor,walk:floor,bicycle:floor,collision:floor,
    data:{frame:grid.frame,status:grid.status,attribution:'© OpenStreetMap contributors, ODbL 1.0 https://www.openstreetmap.org/copyright',
      junctions,streets}}
}
