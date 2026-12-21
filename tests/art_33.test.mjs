import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

const manifest=JSON.parse(readFileSync('src/residents/residents.json')),bin=readFileSync('src/residents/residents.bin')
const hands=JSON.parse(readFileSync('tasks/evidence/ART_33/hands.json')),sha=b=>createHash('sha256').update(b).digest('hex')
const TYPES={float32:Float32Array,int16:Int16Array}
const view=(name,b=bin)=>{const [o,n,t]=manifest.sections[name];return new TYPES[t](b.buffer.slice(b.byteOffset+o,b.byteOffset+o+n*TYPES[t].BYTES_PER_ELEMENT))}

test('residents.bin is the recorded relaxed build with its size unchanged',()=>{
  assert.equal(sha(bin),hands.after);assert.equal(bin.length,hands.bytes);assert.equal(bin.length,4033072)
  assert.equal(new Set(hands.vertices).size,hands.vertices.length)
})

test('only finger vertices differ from the bake',()=>{
  // Blank the finger entries; the rest must hash as the ART_17 bake does.
  const copy=Buffer.from(bin),n=manifest.used*3
  for(const [name,layers,size] of [['mean',1,4],['basis',manifest.k,2],['child0',1,2],['child1',1,2]])
    for(let k=0;k<layers;k++)for(const v of hands.vertices)copy.fill(0,manifest.sections[name][0]+(k*n+v*3)*size,manifest.sections[name][0]+(k*n+v*3+3)*size)
  assert.equal(sha(copy),'f80caf5909671d1cd1e5aac01806077798cf664dc71cb0873e1bd4ed46d97a97')
  const joints=new Set(Object.values(manifest.joints).flat())
  assert.ok(hands.vertices.every(v=>!joints.has(v)),'no skeleton joint moved')
})

test('no garment is fitted to a finger',()=>{
  const fingers=new Set(hands.vertices)
  for(const a of manifest.assets){
    const [o,n]=manifest.sections[a.name+'.ref'],ref=new Uint16Array(bin.buffer.slice(bin.byteOffset+o,bin.byteOffset+o+n*2))
    assert.ok(!ref.some(v=>fingers.has(v)),a.name)
  }
})

// The MakeHuman rest hand bends 0–6° at these joints and spreads 29°.
test('adult and child fingers curl and close up, on both hands',()=>{
  const centre=(p,s)=>{const ids=hands.vertices.filter((_,i)=>hands.segment[i]===s);return [0,1,2].map(a=>ids.reduce((t,v)=>t+p[v*3+a],0)/ids.length)}
  const sub=(a,b)=>a.map((v,i)=>v-b[i]),angle=(a,b)=>Math.acos(a.reduce((t,v,i)=>t+v*b[i],0)/Math.hypot(...a)/Math.hypot(...b))*180/Math.PI
  for(const name of ['mean','child0','child1']){
    const p=view(name)
    for(const s of 'LR'){
      const bend=f=>angle(sub(centre(p,s+f+2),centre(p,s+f+1)),sub(centre(p,s+f+3),centre(p,s+f+2)))
      for(const f of [2,3,4,5])assert.ok(bend(f)>8&&bend(f)<35,`${name} ${s}${f} bends ${bend(f).toFixed(1)}`)
      const spread=angle(sub(centre(p,s+'23'),centre(p,s+'21')),sub(centre(p,s+'53'),centre(p,s+'51')))
      assert.ok(spread<22,`${name} ${s} spread ${spread.toFixed(1)}`)
    }
  }
})

test('seated hands rest on the clothed lap of every shipped resident',async()=>{
  const {runtime,crowdPoser}=await import('../tools/generative/bodies/control.mjs'),{clearances}=await import('../tasks/evidence/ART_33/lap.mjs')
  const rt=await runtime(),poser=crowdPoser(rt)
  for(const {look} of poser.crowd.people){
    const c=clearances(rt,poser,look)
    for(const s of ['L','R']){
      assert.ok(c[s].gap>-4 && c[s].gap<12,`${look.outfit} ${look.height} ${s} gap ${c[s].gap}`)
      assert.ok(c[s].over>.5,`${look.outfit} ${s} hand off the thigh`)
    }
  }
  poser.crowd.dispose()
})

test('hands settle without a jump while sitting down',async()=>{
  const {runtime,crowdPoser}=await import('../tools/generative/bodies/control.mjs')
  const rt=await runtime(),{crowd,sitter}=crowdPoser(rt),p=crowd.people[sitter],hand=rt.M.BONES.indexOf('elbowL')
  const at=sitting=>{
    p.stand=1-sitting;crowd.update(1e-9,{x:1e4,y:0,z:1e4})
    const {root,bones,limbs}=crowd.rigs[sitter];root.updateMatrixWorld(true)
    return bones[hand].position.clone().set(0,-limbs[0].forearm-.08,0).applyMatrix4(bones[hand].matrixWorld).applyMatrix4(root.matrixWorld.clone().invert())
  }
  let previous=at(0),worst=0,travel=0
  const start=previous
  for(let i=1;i<=200;i++){const next=at(i/200),d=next.distanceTo(previous);worst=Math.max(worst,d);travel+=d;previous=next}
  assert.ok(start.distanceTo(previous)>.2,'the hand moves')
  assert.ok(worst<.02,`largest step ${worst} of ${travel}`)
  crowd.dispose()
})
