// Check the foot cleanup without any model.   node tools/generative/kimodo/check.mjs
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {Quaternion,Vector3} from 'three/webgpu'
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
  assert.ok(before[i].pose.hips[1]-f.pose.hips[1]<.002,'hips barely move');assert.deepEqual(f.pose.turns.armR,before[i].pose.turns.armR)
}
// Raise someone 18 mm above the floor on straight legs. The hips must come down until both feet stand.
const high=Array.from({length:61},()=>{const pose=structuredClone(sample(wave,0).pose);for(const s of 'LR')for(const k of ['thigh','shin','foot'])pose.turns[k+s]=[0,0,0,1];pose.turns.hips=[0,0,0,1];const p=points(rig,pose);pose.hips[1]-=p.heelL.y-.018/rig.scale;return {root:{x:0,z:0,yaw:0},pose}})
plant(rig,high);for(const f of high){const p=points(rig,f.pose);assert.ok(Math.max(Math.min(p.heelL.y,p.toeL.y),Math.min(p.heelR.y,p.toeR.y))<.001,'a foot still hovers')}
// Cut one closed stride from three, walking on a slant. As in readTake, the root carries the pelvis sway.
const face=.4,speed=walk.root.metres/walk.seconds,turn=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),face)
const frames=Array.from({length:walk.frames*3},(_,i)=>{
  const pose=structuredClone(sample(walk,i/30).pose),at=new Vector3(pose.hips[0]*rig.scale,0,pose.hips[2]*rig.scale-speed*i/30).applyQuaternion(turn)
  pose.hips=[0,pose.hips[1],0];return {root:{x:at.x,z:at.z,yaw:face},pose}
})
const loop=finish(rig,'walk',frames)
assert.deepEqual(loop.frames[0],loop.frames.at(-1));assert.equal(loop.frames.length,walk.frames);assert.ok(Math.abs(loop.metres-walk.root.metres)<.02);assert.ok(stanceSlip(rig,loop.frames,loop.metres)<3)
console.log('foot cleanup and stride loop: ok')
