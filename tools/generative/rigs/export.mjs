// Export rig map v1 fixtures from the shipped skeletons. Offline, deterministic.
//   node tools/generative/rigs/export.mjs [--check] [DIR]
// Nothing is typed in by hand except roles, limits and the authored poses: joint
// positions come from rigFor (pedestrians.ts) and protagonist.ts as they ship.
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {Box3,Matrix4,Quaternion,Vector3} from 'three/webgpu'
import {createServer} from 'vite'
import {CONVENTION,RIG_MAP_VERSION,serialize,validateRigMap} from './rigmap.mjs'
import {capture,euler,points,rigBody} from './retarget.mjs'

const ROOT=fileURLToPath(new URL('../../../',import.meta.url))
export const FIXTURES=join(ROOT,'content/fixtures/gen39')
/** One adult man at the three GEN_38 statures, and the runtime's own height rule. */
export const STATURES={short:1.5,reference:1.65,tall:1.85}
export const SHAPE={gender:.98,age:.55,muscle:.5,weight:.5,proportions:.5,asian:.6,african:.05}
export const residentShape=stature=>({...SHAPE,height:Math.min(.7,Math.max(.3,.5+(stature-1.65)*.8))})
export const FRAMES=16,SPEED=1.3

// Authored degrees, XYZ. Wide enough for every shipped pose; narrow enough to
// catch a swapped axis or a knee that bends forward.
const LIMITS={root:[[-30,30],[-180,180],[-45,45]],hips:[[-60,60],[-45,45],[-30,30]],chest:[[-45,60],[-50,50],[-35,35]],head:[[-60,60],[-80,80],[-45,45]],
  thigh:[[-50,130],[-50,50],[-50,50]],shin:[[-155,2],[-5,5],[-5,5]],foot:[[-70,70],[-35,35],[-30,30]],
  arm:[[-80,180],[-90,90],[-120,120]],elbow:[[-2,155],[-90,90],[-35,35]]}
const limits=role=>LIMITS[role.replace(/[LR]$/,'')]

export async function shipped(){
  const server=await createServer({root:ROOT,server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_39/vite',logLevel:'error'})
  try{
    const [M,P,W,R]=await Promise.all(['/src/residents/model.ts','/src/pedestrians.ts','/src/protagonist.ts','/src/riding.ts'].map(p=>server.ssrLoadModule(p)))
    return {M,P,W,BODY:R.BODY,data:M.parse(new Uint8Array(readFileSync(join(ROOT,'src/residents/residents.bin'))).buffer)}
  }finally{await server.close()}
}

const still=[0,0,0,1],one=[1,1,1]
const place=(position,rotation=still)=>({position:[...position],rotation:[...rotation],scale:one})
const head=(id,joints,bodies)=>({rigMapVersion:RIG_MAP_VERSION,id,convention:CONVENTION,
  ownership:{rootTranslation:'navigation',rootYaw:'navigation',rootScale:'body',hips:'clip'},joints,
  attachments:{neck:{role:'head',frame:'joint'}},bodies})

export function residentMap({M,P,data}){
  let joints
  const bodies=Object.entries(STATURES).map(([id,stature])=>{
    const body=M.bodyPositions(data,residentShape(stature)),rig=P.rigFor(body)
    M.sculptFace(body,[],SHAPE.weight)
    joints??=rig.bones.map(b=>({name:b.name,role:b.name,parent:b.parent?.isBone?b.parent.name:null,limits:limits(b.name)}))
    const bind=rig.bones.map(b=>place(b.position.toArray(),b.quaternion.toArray()))
    const legs=Object.fromEntries(rig.limbs.map(l=>[l.s<0?'L':'R',-l.shin.position.y-l.foot.position.y]))
    const at=n=>M.joint(body,n),J=M.BONES.indexOf('hips')
    const neutral=bind.map((t,i)=>place(i===J?[0,(legs.L+legs.R)/2+(at('ankleL').y+at('ankleR').y)/2,0]:t.position))
    const tips=Object.fromEntries(['L','R'].map(s=>['elbow'+s,[0,-at('elbow'+s).distanceTo(at('wrist'+s)),0]]))
    return {id,scale:[1,1,1].map(()=>stature/M.STATURE),neutral,bind,tips,soles:residentSoles(M,data,body)}
  })
  return head('resident.mh14',joints,bodies)
}

/** Heel and toe of the bare sole, in the frame of a level foot joint. */
function residentSoles(M,data,body){
  const skin=data.view('skinIndex'),weight=data.view('skinWeight'),out={}
  for(const s of ['L','R']){
    const bone=M.BONES.indexOf('foot'+s),ankle=M.joint(body,'ankle'+s),box=new Box3(),p=new Vector3()
    for(let v=0;v<body.length/3;v++){
      let w=0
      for(let k=0;k<4;k++)if(skin[v*4+k]===bone)w+=weight[v*4+k]
      p.fromArray(body,v*3)
      if(w>127&&p.y<.03)box.expandByPoint(p)
    }
    out['foot'+s]={heel:[0,-ankle.y,box.max.z-ankle.z],toe:[0,-ankle.y,box.min.z-ankle.z]}
  }
  return out
}

/** The player's joints by role, plus the helpers its own pose code drives. */
export function playerNodes(player){
  const {hips,chest,head,limbs}=player.joints,nodes={hips,chest,head},helpers={}
  for(const {s,thigh,knee,shin,foot,arm,elbow} of limbs){
    const side=s<0?'L':'R'
    Object.assign(nodes,{['thigh'+side]:thigh,['shin'+side]:shin,['foot'+side]:foot,['arm'+side]:arm,['elbow'+side]:elbow})
    helpers['kneeCap'+side]=[knee,'shin'+side]
  }
  helpers.crown=[player.sway.crown,'head']
  player.sway.cords.forEach((c,i)=>{helpers['cord'+(i?'R':'L')]=[c,'chest']})
  return {nodes,helpers}
}

export function playerMap({W,BODY}){
  const player=W.protagonist(),{nodes,helpers}=playerNodes(player)
  const names=new Map([[player.root,'root'],...Object.entries(nodes).map(([n,o])=>[o,n]),...Object.entries(helpers).map(([n,[o]])=>[o,n])])
  const order=['root','hips','chest','head','thighL','shinL','footL','armL','elbowL','thighR','shinR','footR','armR','elbowR']
  const object=n=>n==='root'?player.root:nodes[n]??helpers[n][0]
  const joints=[...order.map(n=>({name:n,role:n,parent:n==='root'?null:names.get(object(n).parent),limits:limits(n)})),
    ...Object.entries(helpers).map(([n,[o,driver]])=>({name:n,role:null,parent:names.get(o.parent),drivenBy:driver}))]
  player.root.updateMatrixWorld(true)
  const soles={},tips={}
  for(const s of ['L','R']){
    // Shoe and hand meshes hang on their joints, so their bounds are local.
    const box=new Box3()
    for(const m of nodes['foot'+s].children)if(m.isMesh){m.geometry.computeBoundingBox();box.union(m.geometry.boundingBox)}
    soles['foot'+s]={heel:[0,-BODY.ankle,box.max.z],toe:[0,-BODY.ankle,box.min.z]}
  }
  const leg=-nodes.shinL.position.y-nodes.footL.position.y
  const neutral=joints.map(j=>place(j.role==='root'?[0,0,0]:j.role==='hips'?[0,leg+BODY.ankle,0]:object(j.name).position.toArray()))
  // riding.ts measures the forearm from the elbow to the grip.
  for(const s of ['L','R'])tips['elbow'+s]=[0,-BODY.forearm,0]
  return head('player.v1',joints,[{id:'player',scale:[1,1,1],neutral,bind:neutral,tips,soles}])
}

/** Shipped player walk, one cycle, as poses in the root frame. */
export function playerStride({W},map){
  const player=W.protagonist(),{nodes}=playerNodes(player),rig=rigBody(map),frames=[]
  const inverse=new Matrix4(),read=()=>{
    player.root.updateMatrixWorld(true);inverse.copy(player.root.matrixWorld).invert()
    return capture(rig,map.joints.map(j=>j.role==='root'?new Matrix4():j.role?inverse.clone().multiply(nodes[j.role].matrixWorld):new Matrix4()))
  }
  const dt=1/240
  const step=()=>player.pose(dt,SPEED,false,false)
  for(let i=0;i<960;i++)step()
  // A cycle starts when the left foot is farthest forward.
  const z=()=>rigFoot(nodes,player)
  const track=[],poses=[]
  for(let i=0;i<960;i++){step();track.push(z());poses.push(read())}
  const starts=track.flatMap((v,i)=>i>120&&i<track.length-1&&v<=track[i-1]&&v<track[i+1]&&v<-.25?[i]:[])
  if(starts.length<2)throw Error('No complete player stride')
  const [a,b]=starts
  for(let f=0;f<FRAMES;f++)frames.push(poses[Math.round(a+(b-a)*f/FRAMES)])
  return {seconds:(b-a)*dt,frames}
}
const _v=new Vector3()
const rigFoot=(nodes,player)=>{player.root.updateMatrixWorld(true);return player.root.worldToLocal(nodes.footL.getWorldPosition(_v)).z}

/** A hand-authored pose with nothing mirrored, in degrees on the reference resident. */
export function asymmetricPose(rig){
  const turns={hips:euler(0,8,3),chest:euler(-6,-14,-4),head:euler(5,28,3),
    thighL:euler(38,4,-6),shinL:euler(-52),footL:euler(14,-3,3),thighR:euler(-12,0,5),shinR:euler(-34),footR:euler(20,0,-8),
    armL:euler(78,0,-18),elbowL:euler(35,0,8),armR:euler(-22,10,12),elbowR:euler(64,0,-14)}
  // Rest the lowest sole on the ground.
  const pose={hips:[.02,1,-.015],turns},p=points(rig,pose)
  pose.hips[1]-=Math.min(p.heelL.y,p.toeL.y,p.heelR.y,p.toeR.y)
  return pose
}

/**
 * Relaxed arms for the same stride, in degrees by frame: [arm X, elbow X].
 * Authored after the owner's GEN_38 critique. The elbow lags the shoulder and
 * the two sides differ, so neither arm mirrors the other.
 */
export const RELAXED={left:{swing:17,centre:-1,elbow:15,flex:9,lag:.09,out:5,turn:-14},right:{swing:14,centre:1,elbow:18,flex:7,lag:.11,out:4,turn:-18}}
export function relaxedArms(frames){
  return frames.map((pose,f)=>{
    const turns={...pose.turns}
    for(const [side,a] of [['L',RELAXED.left],['R',RELAXED.right]]){
      const s=side==='L'?-1:1,t=f/frames.length+(s>0?.5:0)
      // The arm is farthest back when its own foot is farthest forward.
      turns['arm'+side]=euler(a.centre-a.swing*Math.cos(2*Math.PI*t),0,s*a.out)
      turns['elbow'+side]=euler(a.elbow-a.flex*Math.cos(2*Math.PI*(t-a.lag)),s*a.turn,0)
    }
    return {hips:pose.hips,turns}
  })
}

export async function build(){
  const rt=await shipped()
  const resident=validateRigMap(residentMap(rt),'resident.rig.json'),player=validateRigMap(playerMap(rt),'player.rig.json')
  const stride=playerStride(rt,player)
  const files={'resident.rig.json':resident,'player.rig.json':player,
    'asymmetric.pose.json':{rig:'resident.mh14',body:'reference',pose:asymmetricPose(rigBody(resident,'reference'))},
    'stride.pose.json':{rig:'player.v1',body:'player',speed:SPEED,seconds:stride.seconds,frames:stride.frames},
    'stride-relaxed.pose.json':{rig:'player.v1',body:'player',speed:SPEED,seconds:stride.seconds,frames:relaxedArms(stride.frames)}}
  return {rt,files:Object.fromEntries(Object.entries(files).map(([n,v])=>[n,serialize(v)]))}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),check=args.includes('--check'),dir=args.find(a=>!a.startsWith('-'))??FIXTURES
  const {files}=await build()
  let stale=0
  for(const [n,text] of Object.entries(files)){
    const path=join(dir,n)
    if(!check)writeFileSync(path,text)
    else if(!existsSync(path)||readFileSync(path,'utf8')!==text){stale++;console.error('stale: '+n)}
  }
  console.log(`${check?'checked':'wrote'} ${Object.keys(files).length} files`)
  if(stale)process.exit(1)
}
