// ENV_89. Draws the pieces of plazaCorners.
import {surface} from '../jerusalen/street'
import {westGrade} from '../elevations'
import {streetLevel} from '../passageLayout'
import {cells,fan} from './cells'
import {cornerFloor,fromKerb,kerb,outside,patches} from './plazaCorners'

export function plazaCornerPaving(){
  const s=surface((x,z)=>cornerFloor(x,z)??streetLevel+westGrade(x,z))
  for(const p of patches){
    // Where two pieces share a strip, the longer one along Z leaves it to the other.
    const o=patches.find(o=>o!==p&&o.x1===p.x1&&o.z0===p.z0&&o.z1<p.z1),from=o?.z1??p.z0
    cells(Math.floor(p.x0),Math.ceil(p.x1),Math.floor(from),Math.ceil(p.z1),(x,z)=>fromKerb(p,x,z),(x,z)=>Math.max(outside(p,x,z),from-z),(ring,part)=>{
      if(part===1||part===2)fan(s,ring)
    },false,kerb)
  }
  return s.geometry()
}
