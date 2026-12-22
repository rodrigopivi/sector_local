import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {surface} from '../tools/geo/terrain/surface.mjs'
import {profiles} from '../tools/geo/terrain/profiles.mjs'

const pinned=JSON.parse(readFileSync(new URL('../tasks/evidence/GEO_04/profiles.json',import.meta.url)))
const {grid}=pinned
const height=surface(grid)

test('regenerate only from current authored base grades, with unknown survey error',async()=>{
  assert.deepEqual(await profiles(),pinned)
  assert.equal(grid.measuredSamples,0)
  assert.equal(grid.verticalErrorMetres,null)
})
test('interior points between knots agree with authored cross streets',async()=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true}})
  try{
    const {base}=await server.ssrLoadModule('/src/crossStreets/layout.ts')
    for(let x=-77;x<80;x+=1.75)for(let z=-500.3;z<-127;z+=3.1)
      assert.ok(Math.abs(height(x,z)-base(x,z))<1e-6)
  }finally{await server.close()}
})
test('continuous across both sides of every internal breakline',()=>{
  const d=.00001
  for(const x of grid.x.slice(1,-1))for(let z=-501;z<=-127;z++)
    assert.ok(Math.abs(height(x+d,z)-height(x-d,z))<1e-6)
  for(const z of grid.z.slice(1,-1))for(let x=-77;x<=80;x++)
    assert.ok(Math.abs(height(x,z+d)-height(x,z-d))<1e-6)
})
test('downhill to the south and west, with a flat northern extension',()=>{
  for(const x of [-57,-15,67]){
    assert.equal(height(x,-501),height(x,-431.7))
    for(let z=-431;z<-127;z++)assert.ok(height(x,z)>height(x,z+1))
  }
  for(const z of grid.z){
    assert.ok(Math.abs(height(67,z)-height(-57,z)-.6)<1e-8)
    for(let x=-36;x<-2;x++)assert.ok(height(x+1,z)>height(x,z))
  }
})
test('reject gaps, extreme grades, mixed frames, invalid knots and extrapolation',()=>{
  for(const value of [null,NaN,100]){
    const bad=structuredClone(grid)
    bad.rows[1][2]=value
    assert.throws(()=>surface(bad))
  }
  assert.throws(()=>surface({...grid,datum:'unknown'}))
  assert.throws(()=>surface({...grid,x:[-77,-36,-36,80]}))
  assert.throws(()=>height(0,-126))
  assert.throws(()=>height(-78,-150))
})
