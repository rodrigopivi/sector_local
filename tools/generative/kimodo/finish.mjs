// Clean one take per action, compile the four through GEN_41 and compare them
// with the approved clips. Nothing here writes to the game's library.
//   node tools/generative/kimodo/finish.mjs TAKES OUT wave-4 turn-3 sit-2 walk-3
import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {Matrix4,Quaternion,Vector3} from 'three/webgpu'
import {FIXTURES,shipped} from '../rigs/export.mjs'
import {readRigMap} from '../rigs/rigmap.mjs'
import {degreesBetween,forward,jointAt,points,rigBody,turnAt} from '../rigs/retarget.mjs'
import {draw,mesh,png} from '../rigs/study.mjs'
import {apng,measure as fidelity} from '../clips/study.mjs'
import {HOME,ROOT,compile,openLibrary} from '../clips/compile.mjs'
import {decode,sample} from '../clips/clip.mjs'
import {ANGLE,PLAN,readTake} from './import.mjs'

const Y=new Vector3(0,1,0),Q=a=>new Quaternion(...a),about=a=>new Quaternion().setFromAxisAngle(Y,a),FPS=30,SLOW=.3
export const IDS={wave:['greet.wave','fixed'],turn:['move.turn.left','yaw'],sit:['rest.sit','fixed'],walk:['move.walk','distance']}

/** Express a take about its first frame. Travel and any yaw not given to navigation go into the hips. */
function settle(rig,frames,face,keepYaw){
  const o=frames[0].root
  return frames.map(({root,pose})=>{
    const yaw=root.yaw-face,given=keepYaw?yaw:0,d=new Vector3(root.x-o.x,0,root.z-o.z).applyQuaternion(about(-face-given)).divideScalar(rig.scale)
    return {root:{x:0,z:0,yaw:given},pose:{hips:[d.x,pose.hips[1],d.z],turns:{...pose.turns,hips:about(yaw-given).multiply(Q(pose.turns.hips)).toArray()}}}
  })
}
/** Put one ankle at a point in the root frame with the pelvis and the sole's angle held. */
function moveAnkle(rig,pose,s,target){
  const w=forward(rig,pose),hip=jointAt(rig,w,'thigh'+s),foot=turnAt(rig,w,'foot'+s),pelvis=turnAt(rig,w,'hips'),{thigh:l1,shin:l2}=rig.legs[s]
  const d=target.clone().sub(hip),length=Math.min(l1+l2-1e-6,Math.max(Math.abs(l1-l2)+1e-4,d.length())),y=d.normalize().negate()
  const x=new Vector3(1,0,0).applyQuaternion(turnAt(rig,w,'thigh'+s));x.addScaledVector(y,-x.dot(y)).normalize()
  const X=new Vector3(1,0,0),bend=Math.acos(Math.min(1,Math.max(-1,(length**2-l1*l1-l2*l2)/(2*l1*l2)))),lead=Math.acos(Math.min(1,Math.max(-1,(l1*l1+length**2-l2*l2)/(2*l1*length))))
  const thigh=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,new Vector3().crossVectors(x,y))).multiply(new Quaternion().setFromAxisAngle(X,lead)),shin=new Quaternion().setFromAxisAngle(X,-bend)
  pose.turns['thigh'+s]=pelvis.invert().multiply(thigh).toArray();pose.turns['shin'+s]=shin.toArray();pose.turns['foot'+s]=thigh.clone().multiply(shin).invert().multiply(foot).toArray()
}
/** Sole points in the world, in metres, with navigation moving the root. */
const soles=(rig,frames,metres=0)=>frames.map(({pose,root},i)=>{const p=points(rig,pose),out={};for(const s of 'LR')for(const k of ['heel','toe']){const v=p[k+s].applyQuaternion(about(root.yaw)).multiplyScalar(rig.scale);v.x+=root.x;v.z+=root.z-metres*i/(frames.length-1);out[k+s]=v}return out})
const NEAR=.02
/** The slower sole point's step into frame i while that foot stands, or null. */
function standing(world,i,s){
  const steps=['heel','toe'].filter(k=>world[i][k+s].y<NEAR&&world[i-1][k+s].y<NEAR).map(k=>world[i][k+s].clone().sub(world[i-1][k+s]).setY(0)).sort((a,b)=>a.length()-b.length())
  return steps[0]&&steps[0].length()*FPS<SLOW?steps[0]:null
}
/**
 * Hold each standing foot still and on the floor, and keep swinging feet out
 * of it. Between stances the correction fades from one to the next. Where a
 * straight leg cannot reach, the hips come down, eased over nearby frames.
 * Walks skip that: it makes them crouch, and their feet already land.
 */
export function plant(rig,frames,{metres=0,lower=true}={}){
  const world=soles(rig,frames,metres),n=frames.length,targets=frames.map(()=>({}));let most=0
  for(const s of 'LR'){
    const fix=Array(n).fill(null),low=i=>Math.min(world[i]['heel'+s].y,world[i]['toe'+s].y)
    for(let i=1;i<n;){
      if(!standing(world,i,s)){i++;continue}
      const from=i-1,drift=[new Vector3()];for(let step;i<n&&(step=standing(world,i,s));i++)drift.push(drift.at(-1).clone().add(step))
      if(drift.length<4)continue
      const middle=drift[drift.length>>1];drift.forEach((d,k)=>{fix[from+k]=middle.clone().sub(d).setY(-low(from+k))})
    }
    const known=fix.flatMap((f,i)=>f?[i]:[])
    for(let i=0;i<n;i++){
      if(!fix[i]){
        const a=known.findLast(k=>k<i),b=known.find(k=>k>i),u=a===undefined?1:b===undefined?0:(i-a)/(b-a),e=u*u*(3-2*u)
        fix[i]=new Vector3().addScaledVector(fix[a]??new Vector3(),1-e).addScaledVector(fix[b]??new Vector3(),e)
        fix[i].y=Math.max(fix[i].y,-low(i))
      }
    }
    fix.forEach((f,i)=>{most=Math.max(most,f.length());targets[i][s]=points(rig,frames[i].pose)['ankle'+s].add(f.clone().divideScalar(rig.scale).applyQuaternion(about(-frames[i].root.yaw)))})
  }
  const need=!lower?frames.map(()=>0):frames.map(({pose},i)=>{const w=forward(rig,pose);return Math.max(0,...['L','R'].map(s=>{const h=jointAt(rig,w,'thigh'+s),a=targets[i][s],l=(rig.legs[s].thigh+rig.legs[s].shin)*.9999;return h.y-a.y-Math.sqrt(Math.max(0,l*l-(h.x-a.x)**2-(h.z-a.z)**2))}))})
  // Widen each dip, then average, so that the eased drop is never less than the need.
  const R=4,at=(v,i)=>v[Math.min(n-1,Math.max(0,i))],span=Array.from({length:2*R+1},(_,k)=>k-R),wide=need.map((_,i)=>Math.max(...span.map(k=>at(need,i+k))))
  let drop=0
  frames.forEach(({pose},i)=>{const d=span.reduce((sum,k)=>sum+at(wide,i+k),0)/span.length;drop=Math.max(drop,d);pose.hips=[pose.hips[0],pose.hips[1]-d,pose.hips[2]];for(const s of 'LR')moveAnkle(rig,pose,s,targets[i][s])})
  return {feet:most*1000,hips:drop*rig.scale*1000}
}
/** The stride whose ends match best, closed by spreading the difference over it. */
export function loopWalk(rig,frames){
  const n=frames.length,ahead=frames.map(f=>{const p=points(rig,f.pose);return p.ankleL.z}),strikes=[]
  for(let i=2;i<n-2;i++)if(ahead[i]<ahead[i-1]&&ahead[i]<=ahead[i+1]&&ahead[i]<-.15)strikes.push(i)
  let best
  for(let k=1;k<strikes.length;k++)for(const i of [-1,0,1])for(const j of [-1,0,1]){
    const a=strikes[k-1]+i,b=strikes[k]+j;if(a<1||b>n-2)continue
    let gap=0;for(const d of [-1,0,1])for(const r of Object.keys(frames[a].pose.turns))gap=Math.max(gap,degreesBetween(frames[a+d].pose.turns[r],frames[b+d].pose.turns[r]))
    if(!best||gap<best.gap)best={a,b,gap}
  }
  if(!best)throw Error('No complete stride')
  const {a,b,gap}=best,cut=frames.slice(a,b+1),T=b-a,p=cut[0].root,q=cut[T].root,metres=Math.hypot(q.x-p.x,q.z-p.z)
  const out=settle(rig,cut,Math.atan2(-(q.x-p.x),-(q.z-p.z)),false),first=structuredClone(out[0].pose),last=structuredClone(out[T].pose)
  const step=first.hips.map((v,i)=>v-last.hips[i]),turn=Object.fromEntries(Object.keys(first.turns).map(r=>{const d=Q(last.turns[r]).invert().multiply(Q(first.turns[r]));if(d.w<0)d.set(-d.x,-d.y,-d.z,-d.w);return [r,d]}))
  out.forEach((f,i)=>{const u=i/T;f.pose.hips=f.pose.hips.map((v,k)=>v+step[k]*u);for(const r in turn)f.pose.turns[r]=Q(f.pose.turns[r]).multiply(new Quaternion().slerp(turn[r],u)).normalize().toArray()})
  // Closing the loop moves the feet a little. Plant them again inside three joined strides and keep the middle one.
  const joined=Array.from({length:3*T+1},(_,i)=>structuredClone(out[i%T]));plant(rig,joined,{metres:3*metres,lower:false})
  // Open on the left foot's landing.
  const world=soles(rig,joined,3*metres);let open=T;while(open<2*T&&!(standing(world,open+1,'L')&&!standing(world,open,'L')))open++
  if(open===2*T)throw Error('The left foot never lands')
  const middle=joined.slice(open,open+T);return {frames:[...middle,structuredClone(middle[0])],metres,gap,from:a,to:b}
}
export function finish(rig,name,frames){
  const first=frames[0].root.yaw,moved=plant(rig,frames,{lower:name!=='walk'})
  let out,metres,loop
  if(name==='walk'){loop=loopWalk(rig,frames);out=loop.frames;metres=loop.metres}else out=settle(rig,frames,first,name==='turn')
  return {frames:out,metres,notes:{footCorrectionMillimetres:moved.feet,hipsLoweredMillimetres:moved.hips,...(loop?{loopGapDegrees:loop.gap,loopFrames:[loop.from,loop.to]}:{})}}
}
/** Slide of a foot while it stands: a sole point within 20 mm of the floor and slower than 0.3 m/s. Worst single stance. */
export function stanceSlip(rig,frames,metres=0){
  const world=soles(rig,frames,metres);let worst=0
  for(const s of 'LR'){let run=0;for(let i=1;i<world.length;i++){const step=standing(world,i,s);run=step?run+step.length():0;worst=Math.max(worst,run)}}
  return worst*1000
}
/** Farthest a standing foot gets from where that stance began. Jitter does not add up here as it does in stanceSlip. */
export function stanceShift(rig,frames,metres=0){
  const world=soles(rig,frames,metres);let worst=0
  for(const s of 'LR'){const at=new Vector3();for(let i=1;i<world.length;i++){const step=standing(world,i,s);if(step)at.add(step);else at.set(0,0,0);worst=Math.max(worst,at.length())}}
  return worst*1000
}
export async function run(dir,out,picks){
  const map=readRigMap(join(FIXTURES,'resident.rig.json')),rig=rigBody(map,'reference'),work=join(out,'work'),results={schema:1,picks:{}},live=openLibrary(HOME,map)
  const approved=JSON.parse(readFileSync(join(HOME,'catalog.json'),'utf8')),catalog={schema:1,library:'trial.kimodo',rigMap:approved.rigMap,body:'reference',clips:{}}
  mkdirSync(join(work,dirname(catalog.rigMap)),{recursive:true});copyFileSync(join(ROOT,catalog.rigMap),join(work,catalog.rigMap))
  for(const pick of picks){
    const name=pick.split('-')[0],[id,policy]=IDS[name],began=performance.now(),done=finish(rig,name,readTake(join(dir,pick+'.bvh'),rig)),file=name+'.json'
    writeFileSync(join(work,file),JSON.stringify({schema:1,rig:map.id,rigMapVersion:map.rigMapVersion,body:'reference',fps:FPS,...(done.metres?{metres:+done.metres.toFixed(6)}:{}),clips:{[name]:done.frames}}))
    catalog.clips[id]={format:'poses',file,clip:name,loop:name==='walk',root:{policy},markers:[],
      provenance:{author:'NVIDIA Kimodo SOMA-RP v1.2, prompted for this project',method:'generated from text, then cleaned by finish.mjs',source:pick,licence:'NVIDIA Open Model License',created:'2026-12-21',redistributable:true,notices:['TRIAL ONLY. Not approved for the game.']}}
    results.picks[pick]={id,rawStanceSlipMillimetres:stanceSlip(rig,readTake(join(dir,pick+'.bvh'),rig)),...done.notes,metres:done.metres,stanceSlipMillimetres:stanceSlip(rig,done.frames,done.metres),cleanMilliseconds:Math.round(performance.now()-began)}
  }
  const built=compile(catalog,{root:work})
  writeFileSync(join(work,'library.json'),built.text);writeFileSync(join(work,built.manifest.pack.file),built.pack)
  for(const pick of picks){
    const {id}=results.picks[pick],m=fidelity(built,id),c=built.manifest.clips[id]
    Object.assign(results.picks[pick],{seconds:(c.frames-1)/c.rate,bytes:m.bytes,contacts:c.contacts,compiledAngularDegrees:m.angularDegrees,compiledEndpointMillimetres:m.endpointMillimetres,limitBreaksOnThreeBodies:m.limitBreaks})
    // Compression adds jitter, so both sides are measured after it, with one method.
    const packed=(m,p)=>{const k=decode(m,p,id),list=Array.from({length:k.frames},(_,i)=>{const s=sample({...k,loop:false},i/k.rate);return {pose:s.pose,root:{x:0,z:0,yaw:s.yaw}}});return {compiledStanceSlipMillimetres:stanceSlip(rig,list,k.root.metres),largestStanceShiftMillimetres:stanceShift(rig,list,k.root.metres)}}
    Object.assign(results.picks[pick],packed(built.manifest,built.pack))
    results.picks[pick].approvedClip={...packed(live.manifest,live.pack),bytes:live.manifest.clips[id].bytes}
  }
  results.packBytes=built.pack.length
  const body=mesh(await shipped(),map,'reference'),W=190,H=300,columns=picks.map(p=>results.picks[p].id),pages=[]
  const sources=[[live.manifest,live.pack],[built.manifest,built.pack]].map(([m,p])=>Object.fromEntries(columns.map(id=>[id,decode(m,p,id)])))
  const still={width:W*8,height:H*columns.length*2};still.pixels=new Uint8Array(still.width*still.height*3).fill(232)
  // Seats lie behind the start in both sitting clips. Shift both alike to keep them in view.
  const place=(id,p)=>id==='rest.sit'?{...p,hips:[p.hips[0],p.hips[1],p.hips[2]+.2]}:p,angle=id=>ANGLE[Object.keys(IDS).find(k=>IDS[k][0]===id)]
  columns.forEach((id,i)=>sources.forEach((set,r)=>{for(let c=0;c<8;c++){const k=set[id],s=sample(k,c*k.seconds/(k.loop?8:7));draw(still,c,i*2+r,W,H,body,place(id,s.pose),angle(id)-s.yaw*180/Math.PI)}}))
  for(let f=0;f<75;f++){
    const page={width:W*columns.length,height:H*2};page.pixels=new Uint8Array(page.width*page.height*3).fill(232)
    sources.forEach((set,r)=>columns.forEach((id,c)=>{const k=set[id],s=sample(k,k.loop?f/15:(f/15)%5);draw(page,c,r,W,H,body,place(id,s.pose),angle(id)-s.yaw*180/Math.PI)}))
    for(let i=0;i<page.pixels.length;i++)page.pixels[i]&=0xf0
    pages.push(page)
  }
  writeFileSync(join(out,'compare.png'),apng(pages,67));writeFileSync(join(out,'compare-still.png'),png(still))
  writeFileSync(join(out,'finished.json'),JSON.stringify(results,(_,v)=>typeof v==='number'?+v.toFixed(3):v,1)+'\n');return results
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [dir,out,...picks]=process.argv.slice(2);if(!picks.length||!picks.every(p=>Object.hasOwn(PLAN.actions,p.split('-')[0]))){console.error('usage: finish.mjs TAKES OUT take...');process.exit(2)}
  console.log(JSON.stringify(await run(dir,out,picks),null,1))
}
