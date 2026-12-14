import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bayLayout } from '../src/bays.ts'

const {fronts}=JSON.parse(readFileSync('tasks/evidence/REF_01/plan.json','utf8'))
const equal=(a,b)=>assert.ok(Math.abs(a-b)<1e-8)
for(const [name,[[x,z],[u,v]]] of Object.entries(fronts)) {
  if(name==='Cathedral') continue
  test(name+' keeps its measured endpoints and clear openings',()=>{
    const length=Math.hypot(x-u,z-v)
    for(const count of [12,14,15,16,18,20]) {
      const {columns,centers,radius,pier,spring}=bayLayout(length,count,6.8)
      equal(columns[0],-length/2)
      equal(columns.at(-1),length/2)
      assert.equal(centers.length,count)
      assert.ok(spring+radius+.64<6.8)
      centers.forEach((c,i)=>{
        equal(c-radius,columns[i]+pier/2)
        equal(c+radius,columns[i+1]-pier/2)
      })
    }
    assert.throws(()=>bayLayout(length,0,6.8))
  })
}
