// Check the foot cleanup without any model.   node tools/generative/kimodo/check.mjs
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {FIXTURES} from '../rigs/export.mjs'
import {readRigMap} from '../rigs/rigmap.mjs'
import {limitBreaks,points,rigBody} from '../rigs/retarget.mjs'
import {decode,sample} from '../clips/clip.mjs'
import {HOME,openLibrary} from '../clips/compile.mjs'
import {finish,plant,stanceSlip} from './finish.mjs'

const map=readRigMap(join(FIXTURES,'resident.rig.json')),rig=rigBody(map,'reference'),{manifest,pack}=openLibrary(HOME,map),wave=decode(manifest,pack,'greet.wave'),walk=decode(manifest,pack,'move.walk')
// Slide a standing person 60 mm sideways and sink them 10 mm.
const slid=()=>Array.from({length:61},(_,i)=>({root:{x:.06*i/60,z:0,yaw:0},pose:structuredClone(sample(wave,i/30).pose)})).map(f=>{f.pose.hips[1]-=.01/rig.scale;return f})
const before=slid(),after=slid();plant(rig,after)
assert.ok(stanceSlip(rig,before)>50);assert.ok(stanceSlip(rig,after)<1)
for(const [i,f] of after.entries()){
  const p=points(rig,f.pose);assert.ok(Math.min(p.heelL.y,p.toeL.y,p.heelR.y,p.toeR.y)>-.001,'sole under the floor');assert.equal(limitBreaks(rig,f.pose).length,0)
  assert.deepEqual(f.pose.hips,before[i].pose.hips);assert.deepEqual(f.pose.turns.armR,before[i].pose.turns.armR)
}
// Cut one closed stride from three, walking on a slant.
const face=.4,speed=walk.root.metres/walk.seconds,frames=Array.from({length:100},(_,i)=>{const d=speed*i/30;return {root:{x:-Math.sin(face)*d,z:-Math.cos(face)*d,yaw:face},pose:structuredClone(sample(walk,i/30).pose)}})
const loop=finish(rig,'walk',frames)
assert.deepEqual(loop.frames[0],loop.frames.at(-1));assert.equal(loop.frames.length,29);assert.ok(Math.abs(loop.metres-walk.root.metres)<.02);assert.ok(stanceSlip(rig,loop.frames,loop.metres)<3)
console.log('foot cleanup and stride loop: ok')
