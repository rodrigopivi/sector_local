// Check the rights matrix, the fixture and the recording reader.
//   node tools/generative/motionResearch/check.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {FIXTURES} from '../rigs/export.mjs'
import {readRigMap,serialize} from '../rigs/rigmap.mjs'
import {checkPose,rigBody} from '../rigs/retarget.mjs'
import {FILE,build} from './handkey.mjs'
import {measure} from './compare.mjs'
import {parseAmc,parseAsf,solve} from './amc.mjs'

const FIELDS=['revision','code','weights','datasets','performers','output','territory','redistribution','commercial','notices','uncertainty','published','links','why']
const {sources}=JSON.parse(readFileSync(new URL('sources.json',import.meta.url),'utf8')),by=Object.fromEntries(sources.map(s=>[s.id,s]))
for(const s of sources){
  for(const f of FIELDS)assert.ok(s[f]!==undefined&&s[f]!=='',s.id+' lacks '+f)
  assert.ok(['permitted','held','rejected'].includes(s.verdict),s.id)
}
for(const id of ['hy-motion-1.0','momask'])assert.equal(by[id].verdict,'rejected')
const text=readFileSync(FILE,'utf8');assert.equal(serialize(build()),text,'the fixture rebuilds byte for byte')
const fixture=JSON.parse(text),brief=JSON.parse(readFileSync(new URL('brief.json',import.meta.url),'utf8')).actions
const rig=rigBody(readRigMap(join(FIXTURES,'resident.rig.json')),fixture.body)
for(const [name,{seconds:[lo,hi],root}] of Object.entries(brief)){
  const frames=fixture.clips[name],m=measure(rig,frames)
  frames.forEach((f,i)=>checkPose(f.pose,name+' '+i))
  assert.ok(m.seconds>=lo&&m.seconds<=hi,name+' length')
  assert.ok(m.slipMillimetres<10&&m.sinkMillimetres<1&&m.limitBreaks===0,name+' '+JSON.stringify(m))
  const end=frames.at(-1).root.yaw*180/Math.PI;assert.ok(Math.abs(end-(root==='yaw'?90:0))<.01,name+' yaw')
}
// The slip measure must see a slide.
const slid=fixture.clips.wave.map((f,i)=>({pose:f.pose,root:{...f.root,x:i*.001}}))
assert.ok(Math.abs(measure(rig,slid).slipMillimetres-(slid.length-1))<.5,'slip control')
// A made-up two-bone recording: 90 degrees about X carries +Y to +Z, then the half turn applies.
const asf=parseAsf(':units\n length 1\n:bonedata\nbegin\n name a\n direction 0 1 0\n length 2\n axis 0 0 0 XYZ\n dof rx\nend\n:hierarchy\nbegin\nroot a\nend\n')
const tip=solve(asf,parseAmc('1\nroot 0 0 0 0 0 0\na 90\n',asf)[0]).end.a.toArray()
assert.ok(Math.hypot(tip[0],tip[1],tip[2]+.0508)<1e-9,'axes '+tip)
assert.throws(()=>parseAmc('1\nroot 0 0 0 0 0 0\na 90 1\n',asf),/Damaged AMC/)
assert.throws(()=>parseAmc('1\nroot 0 0 0 0 0 0\na x\n',asf),/Damaged AMC/)
console.log(sources.length+' sources, 3 clips: ok')
