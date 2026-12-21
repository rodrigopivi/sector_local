// Key the relaxed walk. Offline. Legs, pelvis and trunk are the residents' own
// walk at one steady speed. The arms are new, after the owner's critique of
// the stiff ones.
//   node tools/generative/clips/walk.mjs [--check]
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {Matrix4} from 'three/webgpu'
import {FIXTURES,SHAPE,residentShape,shipped} from '../rigs/export.mjs'
import {readRigMap,serialize} from '../rigs/rigmap.mjs'
import {capture,euler,points,rigBody} from '../rigs/retarget.mjs'
import {crowdPoser} from '../bodies/control.mjs'

export const FILE=fileURLToPath(new URL('../../../content/fixtures/gen41/sources/walk.json',import.meta.url))
export const FRAMES=28,RATE=30,STATURE=1.65
/** Degrees. rest is the mean arm, swing the reach each way, out keeps the hand off the hip. */
export const ARMS={L:{rest:3,swing:19,out:6,turn:-16,elbow:19,flex:11,lag:.07,across:4},R:{rest:1,swing:16,out:6.5,turn:-20,elbow:23,flex:9,lag:.095,across:3}}

/** One arm at phase t, where 0 is this side's foot farthest forward and the arm farthest back. */
export function armAt(side,t){
  const a=ARMS[side],s=side==='L'?-1:1,wave=v=>Math.cos(2*Math.PI*v)
  // A second harmonic lets the arm drift through the back and ease into the front.
  const swing=-(wave(t)+.13*wave(2*t))/1.02,late=-(wave(t-a.lag)+.2*wave(2*(t-a.lag)))
  return {arm:euler(a.rest+a.swing*swing,s*-a.across*Math.max(0,swing),s*(a.out-1.2*Math.max(0,swing))),elbow:euler(a.elbow+a.flex*late,s*a.turn,0)}
}
/** ownArms keeps the arms the game has today, for comparison only. */
export async function build({ownArms=false}={}){
  const rt=await shipped(),map=readRigMap(join(FIXTURES,'resident.rig.json')),rig=rigBody(map,'reference'),poser=crowdPoser(rt)
  const shape=rt.M.bodyPositions(rt.data,residentShape(STATURE));rt.M.sculptFace(shape,[],SHAPE.weight)
  const item={rig:rt.P.rigFor(shape),stature:STATURE,weight:SHAPE.weight},person=poser.crowd.people[poser.walker],gait=person.gait
  // gait.ts: a stride is .46 + 1.06 v / 1.9 metres. Pick v so that it lasts FRAMES.
  const seconds=FRAMES/RATE,pace=.46/(seconds-1.06/1.9),speed=pace*STATURE/1.75
  for(let i=0;i<FRAMES*20;i++)gait.update(1/RATE,pace,false,false,0)
  const poses=[]
  for(let i=0;i<=FRAMES;i++){
    // Hold the crowd still and hand it exactly this moment of the gait.
    const held=structuredClone(gait.update(1/RATE,pace,false,false,0))
    person.gait={update:()=>held};person.travel=speed
    poses.push(capture(rig,poser.put(poser.walker,[item])[0].map(m=>new Matrix4().fromArray(m))))
  }
  poser.crowd.dispose()
  const closing=Math.max(...poses[0].hips.map((v,i)=>Math.abs(v-poses[FRAMES].hips[i])))
  if(closing>1e-4)throw Error('The walk does not close: '+closing)
  // Open on the left foot's landing: its first frame with the sole down.
  const feet=poses.slice(0,FRAMES).map(p=>points(rig,p)),down=(f,s)=>{const p=feet[(f+FRAMES)%FRAMES];return Math.min(p['heel'+s].y,p['toe'+s].y)<.002}
  const start=feet.findIndex((_,f)=>down(f,'L')&&!down(f-1,'L'))
  // Travel is what the planted feet say it is, so that they do not slide.
  const steps=[];for(let f=1;f<FRAMES;f++)for(const s of 'LR')if(down(f,s)&&down(f-1,s))steps.push(feet[f]['ankle'+s].z-feet[f-1]['ankle'+s].z)
  const metres=steps.reduce((a,b)=>a+b)/steps.length*FRAMES*rig.scale
  const frames=Array.from({length:FRAMES},(_,f)=>{
    const p=structuredClone(poses[(start+f)%FRAMES])
    if(!ownArms)for(const [side,shift] of [['L',0],['R',.5]]){const a=armAt(side,(f+1)/FRAMES+shift);p.turns['arm'+side]=a.arm;p.turns['elbow'+side]=a.elbow}
    return {pose:p}
  })
  return {schema:1,rig:map.id,rigMapVersion:map.rigMapVersion,body:'reference',fps:RATE,metres:+metres.toFixed(6),clips:{walk:[...frames,structuredClone(frames[0])]}}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const data=await build(),text=serialize(data)
  if(process.argv.includes('--check')){if(!existsSync(FILE)||readFileSync(FILE,'utf8')!==text){console.error('walk.json is stale');process.exit(1)}console.log('walk.json matches')}
  else{writeFileSync(FILE,text);console.log(text.length+' bytes,',data.metres+' m per cycle')}
}
