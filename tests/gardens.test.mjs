import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { palms, trees, benches, lamps, planters, posts, chains, links, roses, palmBend, grassEdge, palmSpread } from '../src/gardenLayout.ts'
const map=JSON.parse(readFileSync('tasks/evidence/REF_01/plan.json','utf8'))
function inside(x,z,points){
  let result=false
  for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1], [u,v]=points[i]
    if((b>z)!==(v>z) && x<a+(z-b)*(u-a)/(v-b))result=!result
  }
  return result
}
const grass=(x,z)=>Object.values(map.lawns).some(p=>inside(x,z,p))
test('garden trunks sit in lawns and furniture sits on pavement',()=>{
  for(const [x,z] of [...palms,...trees]) assert.ok(grass(x,z),[x,z].join())
  for(const [x,z] of [...benches,...lamps,...planters]){
    assert.ok(!grass(x,z)&&inside(x,z,map.plaza[23811932]),[x,z].join())
  }
})
test('mapped paths keep at least 0.9 m clearance from fixed props',()=>{
  for(const [spots,r] of [[palms,.45],[trees,.4],[benches,1.14],[lamps,.35],[planters,.64],[posts,.25],[chains,1.61]]){
    for(const [x,z] of spots) for(const [id,path] of Object.entries(map.paths)){
      for(let i=1;i<path.length;i++){
        const [a,b]=path[i-1],[u,v]=path[i],dx=u-a,dz=v-b
        const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
        const gap=Math.hypot(x-a-t*dx,z-b-t*dz)-r
        assert.ok(gap>=.9,JSON.stringify({x,z,id,gap}))
      }
    }
  }
})

test('palm rings keep a finite centered base and lean toward the crown',()=>{
  for(const h of [10.4,9.3]){
    const foot=Math.fround(-h/2)+h/2
    assert.ok(Math.abs(palmBend(foot,h,.38))<1e-9)
    assert.equal(palmBend(h,h,-.59),-.59)
    assert.ok(Number.isFinite(palmBend(-1e-6,h,-.59)))
  }
  const stems=[...palms,...trees]
  for(const [i,[x,z]] of stems.entries())for(const [a,b] of stems.slice(i+1))
    assert.ok(Math.hypot(x-a,z-b)>2.5)
})

test('hanging runs connect neighboring collars and stay over turf',()=>{
  assert.equal(posts.length,24)
  const connections=posts.map(()=>0)
  for(const [x,z,yaw=0] of chains){
    for(const sign of [-1,1]){
      const i=posts.findIndex(([u,v])=>Math.hypot(x+1.6*sign*Math.cos(yaw)-u,z-1.6*sign*Math.sin(yaw)-v)<1e-6)
      assert.ok(i>=0)
      connections[i]++
    }
  }
  assert.ok(connections.every(n=>n===2))
  assert.ok(Math.abs(1.6+links[0].x-.18)<1e-6)
  for(const [i,{x,y}] of links.entries()){
    assert.ok(y-.055>.093-.055)
    if(i)assert.ok(Math.hypot(x-links[i-1].x,y-links[i-1].y)<2*(.055*1.35-.012))
  }
  for(const [x,z] of roses){
    assert.ok(Math.max(Math.abs(x),Math.abs(z))+.55<9.6)
    assert.ok(!inside(x,z,map.basinProxy[672501983]))
  }
})

test('palm footprints vary by location within the existing trunk allowance',()=>{
  const profiles=new Set()
  for(const [x,z] of palms){
    const spread=palmSpread(x,z)
    assert.deepEqual(spread,palmSpread(x,z))
    assert.ok(spread.every(scale=>scale>=.82 && scale<=1.18))
    profiles.add(spread.join())
  }
  assert.equal(profiles.size,palms.length)
})

test('turf joins the paving inside the chains without covering the links',()=>{
  for(let side=0;side<4;side++){
    for(let i=0;i<480;i++){
      const {base,root,tip}=grassEdge(side,i,480)
      assert.equal(base[1],.055)
      assert.equal(root[1],.093)
      assert.ok(tip[1]>root[1] && tip[1]<.17)
      for(const [x,,z] of [base,root,tip]){
        const radius=Math.max(Math.abs(x),Math.abs(z))
        assert.ok(radius<=9.6 && radius>=9.49)
      }
    }
  }
})
