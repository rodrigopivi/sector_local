// Read-only feasibility study. No campaign handler or game boot.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,ws:false,hmr:false},optimizeDeps:{noDiscovery:true}})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {createTraversal,collisionLayout,groundSampler,radius}=await load('traversal')
const {portalDimensions,frontage}=await load('portalStairs')
const {HOMES,flockSimulation}=await load('pigeons')
const {clearance,measure}=await load('pedestrians')
await server.close()

const {bays,floor}=portalDimensions
const {blocks}=collisionLayout(bays,floor)
const ground=groundSampler()
const flores=frontage('Flores')
const pitch=flores.length/bays.Flores
const point=([x,z])=>({x,z})
const route=[
  ...[[0,-12],[10,-13.6],[25,-13.6],[39.4,.2],[45,.2],[51,-4]].map(point),
  flores.world(0,2),flores.world(0,-2.6),flores.world(-7*pitch,-2.6),
  ...[[68.6,-55],[70.45,-64],[70.45,-116],[70.25,-118.3],[69.4,-119.8],[67.6,-120.7],[39,-120.7]].map(point)
]
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const round=x=>+x.toFixed(3)
function inspect(points){
  let length=0,min=Infinity,nearest
  const anchors=[]
  for(const [i,b] of points.entries()){
    const a=points[i-1]??b
    const d=distance(a,b),n=Math.max(1,Math.ceil(d/.05))
    for(let j=0;j<=n;j++){
      const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n
      assert.ok(Number.isFinite(ground({x,z})), 'unsupported '+[x,z])
      const gap=clearance(x,z,blocks)-radius
      if(gap<min){min=gap;nearest=[x,z].map(round)}
    }
    length+=d
    anchors.push([round(b.x),round(ground(b)),round(b.z),round(length)])
  }
  return {anchors,extraClearance:round(min),nearest}
}
function traverse(points,hz){
  const player=createTraversal(bays,floor,points[0])
  let frames=0
  for(const target of points.slice(1)){
    for(let j=0;j<30*hz;j++){
      const d=distance(target,player.feet)
      if(d<.02)break
      const speed=Math.min(1,Math.sqrt(2*14*d)/8,d*hz*.8/8)
      player.step(1/hz,(target.x-player.feet.x)*speed/d,(target.z-player.feet.z)*speed/d,true)
      frames++
    }
    assert.ok(distance(target,player.feet)<.02,JSON.stringify({hz,target,feet:player.feet}))
  }
  return round(frames/hz)
}
const path=inspect(route)
assert.ok(path.extraClearance>.025,JSON.stringify(path))
const trials=[15,30,60,144].map(hz=>({
  hz,forward:traverse(route,hz),reverse:traverse([...route].reverse(),hz),
}))
const ambient=HOMES.map((h,i)=>{
  const sim=flockSimulation()
  sim.update(1/60,{x:h.x,z:h.z,speed:0})
  const fleeing=sim.birds.filter(b=>b.state==='flee')
  assert.equal(fleeing.length,h.count)
  assert.ok(fleeing.every(b=>b.home===i))
  return [h.x,h.z,h.count]
})
const tremor=flockSimulation()
const scatter=[tremor.scatter({x:0,z:0}),tremor.scatter()]
assert.deepEqual(scatter,[ambient.reduce((n,h)=>n+h[2],0),0])
const data=JSON.parse(readFileSync(new URL('./opening.json',import.meta.url),'utf8'))
const [first,second]=data.missions
assert.equal(data.status,'planning-only')
assert.equal(first.next,second.id)
assert.equal(second.next,'M03')
assert.equal(first.parameters.targets.length,HOMES.length)
assert.equal(new Set(first.parameters.targets).size,HOMES.length)
assert.notEqual(first.unlockReward.id,second.unlockReward.id)
assert.equal(second.parameters.route,'flores.passage.study')
const line=measure({points:route.map(p=>[p.x,p.z]),loop:false,y:0})
assert.equal(round(line.total),path.anchors.at(-1)[3])
for(const [i,d] of line.lengths.entries())assert.ok(distance(line.at(d),route[i])<1e-5)
// Negative control. A shortcut across the fountain must intersect the barrier.
assert.ok(inspect([route[0],point([0,12])]).extraClearance<0)
const homes=ambient.map(([x,z,count],i)=>({id:first.parameters.targets[i],x,z,count}))
console.log(JSON.stringify({path,trials,homes,scatter},null,2))
