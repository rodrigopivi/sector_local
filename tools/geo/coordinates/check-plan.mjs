// Private AC1027 audit only. Print residuals, never export a CAD map.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {fitPlan} from './frame.mjs'
const [, ,drawing,decoded]=process.argv
if(createHash('sha256').update(readFileSync(drawing)).digest('hex')!==
   'ba8af404ff0cf62f33e04558fadcd68a29e5ba58ebc27428ea1836814bacf640')
  throw Error('Control handles apply only to the audited drawing')
const entities=new Map(JSON.parse(readFileSync(decoded)).OBJECTS
  .filter(o=>o.entity==='LWPOLYLINE').map(o=>[o.handle.at(-1),o.points]))
const p=(h,i)=>entities.get(h)[i]
const mean=points=>[0,1].map(i=>points.reduce((sum,v)=>sum+v[i],0)/points.length)
const mid=(...points)=>mean(points)
// Estimate the middle of a T junction between the two near corners and
// their perpendicular projection onto the opposite continuous frontage.
function tee(a,b,u,v){
  const [x,y]=mid(a,b),dx=v[0]-u[0],dy=v[1]-u[1]
  const t=((x-u[0])*dx+(y-u[1])*dy)/(dx*dx+dy*dy)
  if(t<0||t>1) throw Error('Projection outside frontage')
  return mid([x,y],[u[0]+t*dx,u[1]+t*dy])
}
const ref=id=>JSON.parse(readFileSync(new URL('../../../tasks/evidence/'+id,import.meta.url)))
const ways=ref('REF_06/layout.json').ways
const road=id=>ways[id].xz
const controls=[
  [...tee(p(8184,1),p(8186,2),p(7557,0),p(7557,4)),...road(127637373)[1]],
  [...tee(p(8184,0),p(8186,4),p(6696,1),p(6696,2)),...road(127637373)[0]],
  [...mid(p(7542,1),p(7558,0),p(8184,2),p(7557,4)),...road(23994451)[9]],
  [...mid(p(6702,1),p(7542,0),p(11464,1),p(8184,4)),...road(23994451)[4]]
]
const {project,scale}=fitPlan(controls)
const centre=points=>[0,1].map(i=>{
  const values=points.map(p=>p[i])
  return (Math.min(...values)+Math.max(...values))/2
})
const distance=([x,z],[u,v])=>Math.hypot(x-u,z-v)
const errors={
  plaza:distance(centre(entities.get(11530).map(project)),centre(ref('REF_01/plan.json').plaza[23811932])),
  ugarteWest:distance(project(tee(p(6654,1),p(7542,2),p(9003,9),p(9003,10))),road(23798530)[0]),
  ugarteEast:distance(project(mid(p(6675,1),p(6702,2),p(6654,0),p(7542,4))),road(23798530).at(-2)),
  zelaWest:distance(project(tee(p(6655,1),p(6654,2),p(9003,6),p(9003,7))),road(110829876).at(-1)),
  zelaEast:distance(project(tee(p(6675,2),p(6654,4),p(6676,0),p(6676,1))),road(110829876)[1])
}
console.log({scale,fitErrors:controls.map(pair=>distance(project(pair),pair.slice(2))),errors,
  decision:Math.abs(scale-1)<=.01&&Object.values(errors).every(v=>v<=2)?'review':'hold'})
