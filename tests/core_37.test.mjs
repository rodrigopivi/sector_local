import assert from 'node:assert/strict'
import test,{after} from 'node:test'
import {createServer} from 'vite'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
after(()=>server.close())
const {showers,rainFloor}=await server.ssrLoadModule('/src/rain.ts'),{rainfall,squares,fill,field}=await server.ssrLoadModule('/src/rainfall.ts')
const list=showers(),run=g=>{let s;while(!(s=g.next()).done);return s.value}
const near=([i,j],p)=>Math.hypot(Math.max(i*16-p.x,0,p.x-(i+1)*16),Math.max(j*16-p.z,0,p.z-(j+1)*16))
const cell=k=>k.split(',').map(Number)

test('no square has more drops than its place holds, and each always gets the same ones',()=>{
  let most=0
  const all=squares(list)
  for(const s of all.values())most=Math.max(most,run(fill(s,rainFloor)).position.length/6)
  assert.ok(most<=field.most&&most>field.most*.5,'fullest square '+most)
  const one=all.get('0,1')
  assert.deepEqual(run(fill(one,rainFloor)),run(fill(one,rainFloor)))
})
test('everything in sight has rain before it starts, wherever the player is',()=>{
  for(const p of [{x:0,z:35},{x:8,z:-300},{x:-59,z:-350},{x:-176,z:-300},{x:-380,z:-500},{x:-489,z:64},{x:186,z:-300}]){
    const rain=rainfall(list,rainFloor)
    assert.ok(rain.step(p,1e9))
    for(const k of rain.squares.keys())if(near(cell(k),p)<field.reach)assert.ok(rain.held.has(k),`${k} from ${p.x} ${p.z}`)
    assert.ok([...rain.held.keys()].some(k=>near(cell(k),p)===0))
    assert.ok(rain.held.size<=field.places)
  }
})
test('the rain follows a bicycle and a jump, and never takes away a square in sight',()=>{
  const rain=rainfall(list,rainFloor),visit=p=>{
    rain.step(p,1e9)
    for(const k of rain.squares.keys())if(near(cell(k),p)<field.reach)assert.ok(rain.held.has(k))
    assert.equal(new Set(rain.held.values()).size,rain.held.size)
  }
  for(let z=60;z>-540;z-=5)visit({x:8,z})
  visit({x:-480,z:60});visit({x:0,z:35})
  // What the buffer holds is what each square should have.
  for(const [k,slot] of rain.held){
    const {position}=run(fill(rain.squares.get(k),rainFloor)),span=field.most*2*3,a=rain.geometry.attributes.position.array
    assert.deepEqual([...a.subarray(slot*span,slot*span+position.length)],[...new Float32Array(position)])
    assert.ok(a.subarray(slot*span+position.length,(slot+1)*span).every(v=>v===0))
  }
})
test('a short step does a little and goes on later',()=>{
  const rain=rainfall(list,rainFloor),p={x:0,z:35};let steps=1
  while(!rain.step(p,0))steps++
  assert.ok(steps>3)
  for(const k of rain.squares.keys())if(near(cell(k),p)<field.seen-.01)assert.ok(rain.held.has(k),k)
})
