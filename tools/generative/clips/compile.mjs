// Compile a motion catalog into a clip library. Offline and deterministic.
//   node tools/generative/clips/compile.mjs [--check] [OUT]
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,readdirSync,renameSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {isAbsolute,join,relative,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {Quaternion,Vector3} from 'three/webgpu'
import {readRigMap} from '../rigs/rigmap.mjs'
import {checkPose,limitBreaks,points,retarget,rigBody} from '../rigs/retarget.mjs'
import {CLIP_VERSION,ClipError,LIMITS,ROLES,checkMeta,checkRights,decode,maskBytes,packPart,packTurn,slerp,unpackPart,unpackTurn,validateLibrary} from './clip.mjs'
import {bvhPoses,parseBvh} from './bvh.mjs'

export const ROOT=fileURLToPath(new URL('../../../',import.meta.url)),HOME=join(ROOT,'content/fixtures/gen41')
export const digest=b=>createHash('sha256').update(b).digest('hex')
export const readJson=(path,source)=>{try{return JSON.parse(readFileSync(path,'utf8'))}catch(e){throw new ClipError('read',source,'',e.message)}}
/** Largest error allowed when a key is dropped. Legs are tight: they carry the feet. The head carries nothing. */
const KEEP={leg:.08,trunk:.08,arm:.2,head:.4,hips:.0003,yaw:.05},DEG=Math.PI/180
const group=r=>/^(thigh|shin|foot)|^hips$/.test(r)?'leg':/^(arm|elbow)/.test(r)?'arm':r==='head'?'head':'trunk'
/** Metres. A sole this close to the floor has landed; one still arriving has not. */
const NEAR=.002,SLOW=.3

/** Source file to poses on the reference body, plus navigation's yaw. */
export function readSource(id,entry,rig,root=ROOT){
  const source=entry.file,fail=(code,at,d)=>{throw new ClipError(code,source??id,at,d)}
  if(typeof source!=='string'||isAbsolute(source)||relative(root,resolve(root,source)).startsWith('..'))fail('path','','Sources live inside the project')
  const path=join(root,source)
  if(!existsSync(path))fail('read','','File not found')
  if(statSync(path).size>4194304)fail('limit','','File too large')
  if(entry.format==='bvh'){
    const bvh=parseBvh(readFileSync(path,'utf8'),source),{map,poses}=bvhPoses(bvh,entry.bvh,rig,source),from=rigBody(map)
    return {rate:bvh.rate,frames:poses.map(p=>({pose:retarget(from,rig,p).pose,yaw:0}))}
  }
  if(entry.format!=='poses')fail('format','','Unknown format '+entry.format)
  const data=readJson(path,source),list=data.clips?.[entry.clip]
  if(data.rig!==rig.map.id||data.rigMapVersion!==rig.map.rigMapVersion||data.body!==rig.body.id)fail('rig','/rig',`Expected ${rig.map.id} v${rig.map.rigMapVersion} on ${rig.body.id}`)
  if(!Array.isArray(list)||list.length<2||list.length>LIMITS.frames)fail('limit','/clips/'+entry.clip,`Expected 2 to ${LIMITS.frames} frames`)
  return {rate:data.fps,metres:data.metres,frames:list.map((f,i)=>{
    try{checkPose(f?.pose,source)}catch(e){fail('pose',`/clips/${entry.clip}/${i}`,e.message)}
    const yaw=f.root?.yaw??0
    if(!Number.isFinite(yaw)||Math.abs(yaw)>2*Math.PI)fail('root',`/clips/${entry.clip}/${i}/root/yaw`,'Expected up to one turn')
    if(f.root?.x||f.root?.z)fail('root',`/clips/${entry.clip}/${i}/root`,'Navigation owns travel')
    return {pose:f.pose,yaw}
  })}
}
/**
 * Times when each sole stands on the floor, at least three frames long. A sole
 * point counts while it is low and slower than 0.3 m/s over the ground, so a
 * foot that swings close to the floor does not.
 */
export function findContacts(rig,frames,rate,metres=0){
  const out={L:[],R:[]},n=frames.length,q=new Quaternion(),up=new Vector3(0,1,0)
  const world=frames.map(({pose,yaw=0},i)=>{const p=points(rig,pose),w={};q.setFromAxisAngle(up,yaw);for(const s of 'LR')for(const k of ['heel','toe']){w[k+s]=p[k+s].applyQuaternion(q).multiplyScalar(rig.scale);w[k+s].z-=metres*i/(n-1)}return w})
  const still=(i,j,k)=>i>=0&&j<n&&Math.min(world[i][k].y,world[j][k].y)<NEAR&&Math.hypot(world[j][k].x-world[i][k].x,world[j][k].z-world[i][k].z)*rate<SLOW
  for(const s of ['L','R']){
    const down=world.map((w,i)=>['heel'+s,'toe'+s].some(k=>w[k].y<NEAR&&(still(i-1,i,k)||still(i,i+1,k))))
    for(let i=0,from=-1;i<=n;i++){
      if(i<n&&down[i]){if(from<0)from=i}
      else if(from>=0){if(i-from>=3)out[s].push([+(from/rate).toFixed(6),+((i-1)/rate).toFixed(6)]);from=-1}
    }
  }
  return out
}

/** Keep the fewest frames whose interpolation stays within tolerance. */
function reduce(count,forced,ok){
  const keys=[0]
  while(keys.at(-1)<count-1){
    const a=keys.at(-1),stop=forced.find(f=>f>a)??count-1;let b=a+1
    while(b<stop&&ok(a,b+1))b++
    keys.push(b)
  }
  return keys
}
function packClip(frames,entry,contacts,rate){
  const n=frames.length,edges=[...new Set([...contacts.L,...contacts.R].flat().map(t=>Math.round(t*rate)))].filter(f=>f>0&&f<n-1).sort((a,b)=>a-b),tracks=[],chunks=[]
  const add=(role,words,forced,ok)=>{
    const keys=reduce(n,forced,ok),size=words[0].length,b=Buffer.alloc(maskBytes(n)+keys.length*size*2);let o=maskBytes(n)
    for(const k of keys)b[k>>3]|=1<<(k&7)
    for(const k of keys)for(const w of words[k])o=b.writeUInt16LE(w,o)
    tracks.push({role,keys:keys.length});chunks.push(b)
  }
  const parts=(role,values,limit,tolerance)=>{
    const words=values.map(v=>v.map(x=>packPart(x,limit))),near=words.map(w=>w.map(x=>unpackPart(x,limit)))
    add(role,words,edges,(a,b)=>{for(let i=a+1;i<b;i++){const u=(i-a)/(b-a);if(Math.hypot(...near[a].map((v,k)=>v*(1-u)+near[b][k]*u-values[i][k]))>tolerance)return false}return true})
  }
  parts('hips.position',frames.map(f=>f.pose.hips),LIMITS.hips,KEEP.hips)
  const roles=[...ROLES,...Object.keys(frames[0].pose.turns).filter(r=>!ROLES.includes(r)).sort()],q=[0,0,0,0]
  for(const role of roles){
    const raw=frames.map((f,i)=>{const v=f.pose.turns[role];if(!v)throw new ClipError('missing','clip','/frames/'+i,'No '+role);return v})
    const words=raw.map(packTurn),flat=new Float64Array(n*4);words.forEach((w,i)=>unpackTurn(...w,flat,i*4))
    const cos=Math.cos(KEEP[group(role)]*DEG/2)
    add(role,words,group(role)==='leg'?edges:[],(a,b)=>{for(let i=a+1;i<b;i++){slerp(flat,a*4,b*4,(i-a)/(b-a),q,0);if(Math.abs(q[0]*raw[i][0]+q[1]*raw[i][1]+q[2]*raw[i][2]+q[3]*raw[i][3])<cos)return false}return true})
  }
  if(entry.root.policy==='yaw')parts('root.yaw',frames.map(f=>[f.yaw]),2*Math.PI,KEEP.yaw*DEG)
  return {tracks,bytes:Buffer.concat(chunks)}
}

/** Build everything in memory. Nothing is written until all of it is valid. */
export function compile(catalog,{root=ROOT,source='catalog.json'}={}){
  if(catalog?.schema!==1)throw new ClipError('version',source,'/schema','Expected 1')
  const map=readRigMap(join(root,catalog.rigMap)),rig=rigBody(map,catalog.body),clips={},rights={},packs=[],raw={};let offset=0
  for(const id of Object.keys(catalog.clips).sort()){
    const entry=catalog.clips[id],at='/clips/'+id,read=readSource(id,entry,rig,root),{rate}=read,frames=read.frames
    const contacts=findContacts(rig,frames,rate,entry.root.policy==='distance'?read.metres:0),rootInfo={...entry.root,...(entry.root.policy==='distance'?{metres:read.metres}:{})}
    const meta={rate,frames:frames.length,loop:entry.loop,root:rootInfo,contacts,markers:entry.markers}
    checkRights(entry.provenance,source,at);checkMeta(meta,source,at)
    if(entry.root.policy!=='yaw'&&frames.some(f=>Math.abs(f.yaw)>1e-9))throw new ClipError('root',source,at+'/root','The source turns, but its policy is '+entry.root.policy)
    if(entry.loop){
      const a=frames[0].pose,b=frames.at(-1).pose
      if(Math.max(...a.hips.map((v,i)=>Math.abs(v-b.hips[i])),...Object.keys(a.turns).flatMap(r=>a.turns[r].map((v,i)=>Math.abs(v-b.turns[r][i]))))>1e-4)throw new ClipError('loop',source,at+'/loop','The first and last frames differ')
    }
    frames.forEach((f,i)=>{const [bad]=limitBreaks(rig,f.pose);if(bad)throw new ClipError('limits',source,`${at}/frames/${i}`,`${bad.role} ${bad.axis} is ${bad.degrees.toFixed(1)} degrees, outside ${bad.limit}`)})
    const {tracks,bytes}=packClip(frames,entry,contacts,rate)
    clips[id]={...meta,offset,bytes:bytes.length,sha256:digest(bytes),tracks};rights[id]={sha256:clips[id].sha256,provenance:{...entry.provenance,file:entry.file,sha256:digest(readFileSync(join(root,entry.file)))}};offset+=bytes.length;packs.push(bytes);raw[id]={rate,frames}
  }
  const pack=Buffer.concat(packs),sha=digest(pack)
  const manifest={clipVersion:CLIP_VERSION,library:catalog.library,rig:{id:map.id,rigMapVersion:map.rigMapVersion,body:rig.body.id,sha256:digest(readFileSync(join(root,catalog.rigMap)))},
    pack:{file:`clips-${sha.slice(0,12)}.bin`,bytes:pack.length,sha256:sha},clips}
  const text=JSON.stringify(manifest,null,1)+'\n'
  if(text.length>LIMITS.manifestBytes)throw new ClipError('limit',source,'','Manifest too large')
  validateLibrary(JSON.parse(text),pack,{rig:map,digest,source:'library.json'})
  for(const id in clips)decode(manifest,pack,id)
  return {manifest,text,pack,rights:JSON.stringify({note:'Origin and rights of the clips in '+manifest.pack.file+'. For the repository only: do not serve it.',clips:rights},null,1)+'\n',raw,rig,map}
}
/** The rights record that belongs to a pack. */
export const rightsFile=manifest=>manifest.pack.file.replace('clips-','rights-').replace('.bin','.json')
/** Read and check a published library with its rights record. */
export function openLibrary(dir,map){
  const manifest=readJson(join(dir,'library.json'),'library.json'),name=manifest.pack?.file
  if(!/^clips-[0-9a-f]{12}\.bin$/.test(name??''))throw new ClipError('pack','library.json','/pack/file','Unexpected name')
  if(!existsSync(join(dir,name)))throw new ClipError('pack','library.json','/pack/file','File not found')
  const pack=readFileSync(join(dir,name))
  validateLibrary(manifest,pack,{rig:map,digest})
  const source=rightsFile(manifest);if(!existsSync(join(dir,source)))throw new ClipError('rights',source,'','File not found')
  const rights=readJson(join(dir,source),source)
  for(const id in manifest.clips){const r=rights.clips?.[id];if(r?.sha256!==manifest.clips[id].sha256)throw new ClipError('rights',source,'/clips/'+id,'No record for this clip');checkRights(r.provenance,source,'/clips/'+id+'/provenance')}
  return {manifest,pack}
}
/**
 * Publish in an order that keeps the previous library readable throughout: the
 * new pack and its rights record have their own names, the manifest moves into place in one step, and
 * only then do the old ones go.
 */
export function publish(dir,{text,pack,rights,manifest}){
  mkdirSync(dir,{recursive:true})
  writeFileSync(join(dir,manifest.pack.file),pack);writeFileSync(join(dir,rightsFile(manifest)),rights)
  writeFileSync(join(dir,'library.json.next'),text);renameSync(join(dir,'library.json.next'),join(dir,'library.json'))
  for(const f of readdirSync(dir))if(/^(clips-[0-9a-f]{12}\.bin|rights-[0-9a-f]{12}\.json)$/.test(f)&&f!==manifest.pack.file&&f!==rightsFile(manifest))rmSync(join(dir,f))
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),dir=args.find(a=>!a.startsWith('-'))??HOME,built=compile(readJson(join(HOME,'catalog.json'),'catalog.json'))
  if(args.includes('--check')){
    const holds=(f,b)=>existsSync(join(dir,f))&&readFileSync(join(dir,f)).equals(Buffer.from(b)),same=holds('library.json',built.text)&&holds(built.manifest.pack.file,built.pack)&&holds(rightsFile(built.manifest),built.rights)
    if(!same){console.error('The clip library is stale');process.exit(1)}
    console.log('The clip library matches')
  }else{publish(dir,built);console.log(`${Object.keys(built.manifest.clips).length} clips, ${built.pack.length} bytes, ${built.manifest.pack.sha256}`)}
}
