// Rig map v1: the contract between authored motion and a shipped skeleton.
// Offline only. See README.md for the conventions and content/fixtures/gen39
// for the exported maps. Every rejection names the file and a JSON pointer.
import {readFileSync} from 'node:fs'

export const RIG_MAP_VERSION=1
/** Roles a biped must provide, parents first. */
export const REQUIRED={root:null,hips:'root',chest:'hips',head:'chest',
  thighL:'hips',shinL:'thighL',footL:'shinL',thighR:'hips',shinR:'thighR',footR:'shinR',
  armL:'chest',elbowL:'armL',armR:'chest',elbowR:'armR'}
/**
 * Roles a rig may lack. 'child' folds the turn into the named role, so the
 * child keeps its world orientation. 'drop' loses it and reports the loss.
 */
export const OPTIONAL={neck:{parent:'chest',fallback:'child',child:'head'},
  handL:{parent:'elbowL',fallback:'drop'},handR:{parent:'elbowR',fallback:'drop'},
  fingersL:{parent:'handL',fallback:'drop'},fingersR:{parent:'handR',fallback:'drop'},
  toesL:{parent:'footL',fallback:'drop'},toesR:{parent:'footR',fallback:'drop'}}
export const CONVENTION={units:'metre',up:'+Y',forward:'-Z',left:'-X',handedness:'right',
  quaternion:'xyzw',euler:'XYZ',identity:'limbs hang along -Y'}
export const SCALE_LIMITS=[.5,1.5]

export class RigError extends Error{
  constructor(code,source,at,detail){super(`${source}#${at}: ${detail}`);this.name='RigError';this.code=code;this.source=source;this.at=at}
}

const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)

export function validateRigMap(map,source='rig map'){
  const fail=(code,at,detail)=>{throw new RigError(code,source,at,detail)}
  const object=(v,at,required,optional=[])=>{
    if(!isObject(v))fail('schema',at,'Expected object')
    for(const k of required)if(!Object.hasOwn(v,k))fail('schema',`${at}/${k}`,'Required')
    for(const k of Object.keys(v))if(!required.includes(k)&&!optional.includes(k))fail('schema',`${at}/${k}`,'Unknown field')
  }
  const list=(v,at,min,max)=>{if(!Array.isArray(v)||v.length<min||v.length>max)fail('schema',at,`Expected ${min}..${max} entries`)}
  const number=(v,at,lo=-10,hi=10)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)fail('schema',at,`Expected a number in ${lo}..${hi}`)}
  const vector=(v,at,n=3)=>{list(v,at,n,n);v.forEach((x,i)=>number(x,`${at}/${i}`))}
  const name=(v,at)=>{if(typeof v!=='string'||!/^[A-Za-z][A-Za-z0-9._-]{0,63}$/.test(v))fail('schema',at,'Invalid name')}

  if(!isObject(map))fail('schema','','Expected object')
  // Version first: a future map may have any other shape.
  if(map.rigMapVersion!==RIG_MAP_VERSION)fail('version','/rigMapVersion',`Unsupported rig map version ${JSON.stringify(map.rigMapVersion)}; expected ${RIG_MAP_VERSION}`)
  object(map,'',['rigMapVersion','id','convention','ownership','joints','attachments','bodies'])
  name(map.id,'/id')
  object(map.convention,'/convention',Object.keys(CONVENTION))
  for(const [k,v] of Object.entries(CONVENTION))if(map.convention[k]!==v)fail('convention',`/convention/${k}`,`Expected ${v}`)
  object(map.ownership,'/ownership',['rootTranslation','rootYaw','rootScale','hips'])
  for(const [k,v] of Object.entries({rootTranslation:'navigation',rootYaw:'navigation',rootScale:'body',hips:'clip'}))
    if(map.ownership[k]!==v)fail('ownership',`/ownership/${k}`,`Expected ${v}`)

  list(map.joints,'/joints',1,64)
  const byName=new Map(),byRole=new Map()
  map.joints.forEach((j,i)=>{
    const at=`/joints/${i}`
    object(j,at,['name','role','parent'],['limits','drivenBy'])
    name(j.name,at+'/name')
    if(byName.has(j.name))fail('duplicate',at+'/name','Joint already declared')
    byName.set(j.name,i)
    if(j.role!==null){
      if(!Object.hasOwn(REQUIRED,j.role)&&!Object.hasOwn(OPTIONAL,j.role))fail('schema',at+'/role','Unknown role')
      if(byRole.has(j.role))fail('duplicate',at+'/role','Role already mapped')
      byRole.set(j.role,i)
      if(j.drivenBy!==undefined)fail('schema',at+'/drivenBy','Only helper joints are driven')
      if(!j.limits)fail('schema',at+'/limits','Required')
    }else if(j.drivenBy===undefined)fail('schema',at+'/drivenBy','A helper joint must name its driver')
    if(j.limits){
      list(j.limits,at+'/limits',3,3)
      j.limits.forEach((r,a)=>{list(r,`${at}/limits/${a}`,2,2);r.forEach((v,k)=>number(v,`${at}/limits/${a}/${k}`,-180,180))
        if(r[0]>r[1])fail('limits',`${at}/limits/${a}`,'Minimum exceeds maximum')})
    }
  })
  map.joints.forEach((j,i)=>{
    const at=`/joints/${i}/parent`
    if(j.parent!==null&&!byName.has(j.parent))fail('missing',at,`Unknown parent ${JSON.stringify(j.parent)}`)
    const seen=new Set([j.name])
    for(let p=j.parent;p!==null;p=map.joints[byName.get(p)]?.parent??null){
      if(seen.has(p))fail('cycle',at,'Joint is its own ancestor')
      seen.add(p)
    }
  })
  for(const role of Object.keys(REQUIRED))if(!byRole.has(role))fail('missing','/joints',`Required role ${role} is not mapped`)
  // The nearest mapped ancestor must be the role's parent, or its fallback.
  const ancestor=i=>{for(let p=map.joints[i].parent;p!==null;p=map.joints[byName.get(p)].parent){const r=map.joints[byName.get(p)].role;if(r!==null)return r}return null}
  map.joints.forEach((j,i)=>{
    const at=`/joints/${i}/parent`
    if(j.parent!==null&&byName.get(j.parent)>i)fail('order',at,'Parents must precede children')
    if(j.role!==null){
      const want=j.role==='head'&&byRole.has('neck')?'neck':REQUIRED[j.role]??OPTIONAL[j.role]?.parent??null
      if(ancestor(i)!==want)fail('hierarchy',at,`${j.role} must descend from ${want}`)
    }else{
      const d=map.joints[i].drivenBy
      if(!byRole.has(d))fail('missing',`/joints/${i}/drivenBy`,'Unknown driver role')
    }
  })

  object(map.attachments,'/attachments',['neck'])
  object(map.attachments.neck,'/attachments/neck',['role','frame'])
  if(map.attachments.neck.role!=='head')fail('schema','/attachments/neck/role','Expected head')
  if(map.attachments.neck.frame!=='joint')fail('schema','/attachments/neck/frame','Expected joint')

  list(map.bodies,'/bodies',1,16)
  const ids=new Set()
  map.bodies.forEach((b,k)=>{
    const at=`/bodies/${k}`
    object(b,at,['id','scale','neutral','bind','tips','soles'])
    name(b.id,at+'/id')
    if(ids.has(b.id))fail('duplicate',at+'/id','Body already declared')
    ids.add(b.id)
    list(b.scale,at+'/scale',3,3)
    b.scale.forEach((v,i)=>{if(typeof v!=='number'||!(v>=SCALE_LIMITS[0]&&v<=SCALE_LIMITS[1]))fail('scale',`${at}/scale/${i}`,`Scale must be ${SCALE_LIMITS.join('..')}`)})
    if(b.scale.some(v=>v!==b.scale[0]))fail('scale',at+'/scale','Scale must be uniform')
    for(const set of ['neutral','bind']){
      list(b[set],`${at}/${set}`,map.joints.length,map.joints.length)
      b[set].forEach((t,i)=>{
        const p=`${at}/${set}/${i}`
        object(t,p,['position','rotation','scale'])
        vector(t.position,p+'/position')
        vector(t.rotation,p+'/rotation',4)
        if(Math.abs(Math.hypot(...t.rotation)-1)>1e-5)fail('quaternion',p+'/rotation','Quaternion is not unit length')
        vector(t.scale,p+'/scale')
        if(t.scale.some(v=>v!==1))fail('scale',p+'/scale','Only the body scale may differ from 1')
      })
    }
    // Transfer copies turns from the zero pose, so it must be the same in every rig.
    b.neutral.forEach((t,i)=>{if(t.rotation.slice(0,3).some(v=>Math.abs(v)>1e-6))fail('neutral',`${at}/neutral/${i}/rotation`,'The zero pose has identity rotations')})
    map.joints.forEach((j,i)=>{
      if(j.role!=='hips'&&b.bind[i].position.some((v,a)=>Math.abs(v-b.neutral[i].position[a])>1e-5))fail('length',`${at}/bind/${i}/position`,'Bind and neutral must share joint offsets')
    })
    const hangs=(v,p)=>{if(Math.abs(v[0])>1e-5||Math.abs(v[2])>1e-5||!(v[1]<0))fail('neutral',p,'Limbs must hang along -Y')}
    for(const role of ['shinL','shinR','footL','footR','elbowL','elbowR'])hangs(b.neutral[byRole.get(role)].position,`${at}/neutral/${byRole.get(role)}/position`)
    for(const role of ['thighL','thighR','armL','armR']){
      const i=byRole.get(role),x=b.neutral[i].position[0]
      if(!(role.endsWith('L')?x<0:x>0))fail('side',`${at}/neutral/${i}/position/0`,'Left is -X and right is +X')
    }
    object(b.tips,at+'/tips',['elbowL','elbowR'])
    for(const s of 'LR'){vector(b.tips['elbow'+s],`${at}/tips/elbow${s}`);hangs(b.tips['elbow'+s],`${at}/tips/elbow${s}`)}
    object(b.soles,at+'/soles',['footL','footR'])
    for(const s of 'LR'){
      const p=`${at}/soles/foot${s}`,v=b.soles['foot'+s]
      object(v,p,['heel','toe']);vector(v.heel,p+'/heel');vector(v.toe,p+'/toe')
      for(const k of ['heel','toe'])if(!(v[k][1]<0))fail('sole',`${p}/${k}/1`,'The sole must be below the ankle')
    }
    for(const role of ['shinL','shinR','footL','footR','elbowL','elbowR'])
      if(!(Math.hypot(...b.neutral[byRole.get(role)].position)>.05))fail('length',`${at}/neutral/${byRole.get(role)}/position`,'Limb is too short to solve')
  })
  return map
}

export function parseRigMap(text,source){
  let map
  try{map=JSON.parse(text)}catch(e){throw new RigError('json',source,'',e.message)}
  return validateRigMap(map,source)
}
export const readRigMap=path=>parseRigMap(readFileSync(path,'utf8'),String(path))

/** Stable text: rounded, no negative zero, one joint or transform per line. */
export function serialize(value){
  const clean=v=>typeof v==='number'?Math.round(v*1e7)/1e7+0||0:Array.isArray(v)?v.map(clean):isObject(v)?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,clean(x)])):v
  const write=(v,pad)=>{
    const flat=JSON.stringify(v)
    if(flat.length<170||v===null||typeof v!=='object')return flat
    const inner=pad+'  ',items=Array.isArray(v)?v.map(x=>write(x,inner)):Object.entries(v).map(([k,x])=>JSON.stringify(k)+': '+write(x,inner))
    const [a,z]=Array.isArray(v)?'[]':'{}'
    return a+'\n'+items.map(s=>inner+s).join(',\n')+'\n'+pad+z
  }
  return write(clean(value),'')+'\n'
}
