// Offline v1. Only the installer supplies the catalog and verified local inputs.
// No filesystem or network resolution from user-provided strings.
import {createHash} from 'node:crypto'

function requireThat(ok,path,message){
  if(!ok)throw new Error(path+': '+message)
}
function fields(value,path,required,optional=[]){
  requireThat(value && typeof value==='object' && !Array.isArray(value),path,'expected object')
  for(const field of required)requireThat(Object.hasOwn(value,field),path+'/'+field,'missing')
  for(const field of Object.keys(value))
    requireThat(required.includes(field)||optional.includes(field),path+'/'+field,'unknown field')
}
function token(value,path){
  requireThat(typeof value==='string' && value.length<=64 && /^[a-z][a-z0-9]*([._-][a-z0-9]+)*$/.test(value),path,'invalid ID')
}
function count(n,path){
  requireThat(Number.isInteger(n)&&n>0&&n<=0xffffffff,path,'expected positive uint32')
}
function vec(v,path){
  requireThat(Array.isArray(v)&&v.length===3&&[0,1,2].every(i=>Number.isFinite(v[i])),path,'expected finite xyz')
}
function localPath(value,path){
  requireThat(typeof value==='string' && value.length<=240 &&
    value.split('/').every(part=>/^[a-z0-9][a-z0-9._-]*$/.test(part)),path,'expected local relative path')
}
function digest(bytes){
  return createHash('sha256').update(bytes).digest('hex')
}
function verifyInput(inputs,name,expected,path){
  localPath(name,path)
  const bytes=inputs.get(name)
  requireThat(bytes instanceof Uint8Array,path,'unresolved input')
  requireThat(expected===digest(bytes),path,'digest mismatch')
  return bytes.byteLength
}

// All scene nodes are baked to one local space before export. City placement
// has no parent scale or matrix, only an absolute threshold and yaw.
export function place({sockets,forward},transform){
  fields(transform,'/placement',['position','yaw'])
  vec(transform.position,'/placement/position')
  const {position:[x,y,z],yaw}=transform
  requireThat(Number.isFinite(yaw)&&Math.abs(yaw)<=Math.PI,'/placement/yaw','expected radians in [-pi,pi]')
  const c=Math.cos(yaw),s=Math.sin(yaw)
  function rotate([u,v,w]){return [c*u+s*w,v,-s*u+c*w]}
  return {forward:rotate(forward),sockets:sockets.map(({id,position})=>{
    const [a,b,d]=rotate(position)
    const world=[x+a,y+b,z+d]
    requireThat(Math.abs(world[0])<=10000&&Math.abs(world[1])<=500&&Math.abs(world[2])<=10000,
      '/placement/'+id,'outside world')
    return {id,position:world}
  })}
}

export function compileEntry(bytes,{assets,materials,inputs}){
  const a=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
  fields(a,'',['schemaVersion','asset','variant','version','author','rights','space','origin',
    'forward','sockets','slots','budget','files','lods'],['proxy'])
  requireThat(a.schemaVersion===1,'/schemaVersion','unsupported version')
  token(a.asset,'/asset')
  token(a.variant,'/variant')
  count(a.version,'/version')
  fields(a.author,'/author',['revision','recipe','sha256','toolchain'])
  requireThat(typeof a.author.revision==='string'&&/^[a-f0-9]{40}$/.test(a.author.revision),'/author/revision','expected source commit')
  token(a.author.toolchain,'/author/toolchain')
  verifyInput(inputs,a.author.recipe,a.author.sha256,'/author/recipe')
  fields(a.rights,'/rights',['license','attribution'])
  for(const [key,value] of Object.entries(a.rights))
    requireThat(typeof value==='string'&&value.trim()&&value.length<=512,'/rights/'+key,'missing notice')
  requireThat(a.space==='engine-m-y-up-minus-z','/space','expected engine metres')
  vec(a.forward,'/forward')
  requireThat(a.forward.join(',')==='0,0,-1','/forward','expected -Z')
  const ids=new Set()
  function records(key,keys,check){
    const list=a[key]
    requireThat(Array.isArray(list)&&list.length>0&&list.length<=128,'/'+key,'expected 1–128 entries')
    const map=new Map()
    list.forEach((row,i)=>{
      const p='/'+key+'/'+i
      fields(row,p,['id',...keys])
      token(row.id,p+'/id')
      requireThat(!ids.has(row.id),p+'/id','duplicate ID')
      ids.add(row.id)
      check(row,p)
      map.set(row.id,row)
    })
    return map
  }
  const sockets=records('sockets',['position'],(s,p)=>vec(s.position,p+'/position'))
  requireThat(a.origin==='threshold'&&sockets.get(a.origin)?.position.join(',')==='0,0,0','/origin','expected threshold at zero')
  const slots=records('slots',['material'],(slot,p)=>{
    token(slot.material,p+'/material')
    const resource=materials.get(slot.material)
    requireThat(resource?.kind==='material'&&['city','library'].includes(resource.scope),
      p+'/material','unresolved material')
    const keys=['scope','kind','version','variant','key']
    if(resource.scope==='city')keys.push('city')
    fields(resource,p+'/material',keys)
    for(const k of keys)if(k!=='version')token(resource[k],p+'/material/'+k)
    count(resource.version,p+'/material/version')
  })
  fields(a.budget,'/budget',['bytes','triangles','draws'])
  for(const [k,n] of Object.entries(a.budget))count(n,'/budget/'+k)
  let total=0
  const names=new Set()
  const files=records('files',['path','sha256','bytes'],(f,p)=>{
    count(f.bytes,p+'/bytes')
    requireThat(verifyInput(inputs,f.path,f.sha256,p+'/path')===f.bytes,p+'/bytes','wrong length')
    requireThat(f.path.endsWith('.glb')||f.path.endsWith('.geometry.json'),p+'/path','unsupported file')
    requireThat(!names.has(f.path)&&f.path!==a.author.recipe,p+'/path','duplicate or source path')
    names.add(f.path)
    total+=f.bytes
  })
  requireThat(total<=a.budget.bytes,'/budget/bytes','over budget')
  const used=new Set()
  records('lods',['file','bounds','slots','triangles','draws'],(lod,p)=>{
    requireThat(files.has(lod.file),p+'/file','unresolved file')
    used.add(lod.file)
    for(const k of ['triangles','draws']){
      count(lod[k],p+'/'+k)
      requireThat(lod[k]<=a.budget[k],p+'/'+k,'over budget')
    }
    requireThat(Array.isArray(lod.slots)&&lod.slots.length>0&&new Set(lod.slots).size===lod.slots.length&&
      lod.slots.every(id=>slots.has(id)),p+'/slots','duplicate or unresolved slot')
    requireThat(Array.isArray(lod.bounds)&&lod.bounds.length===2,p+'/bounds','expected min and max')
    const [lo,hi]=lod.bounds
    vec(lo,p+'/bounds/0')
    vec(hi,p+'/bounds/1')
    requireThat(lo.every((v,i)=>v<hi[i]&&v<=0&&hi[i]>=0),p+'/bounds','invalid bounds or missing threshold')
  })
  if(Object.hasOwn(a,'proxy')){
    requireThat(files.has(a.proxy)&&!used.has(a.proxy),'/proxy','expected separate diagnostic file')
    used.add(a.proxy)
  }
  requireThat(used.size===files.size,'/files','unreferenced input')
  // The reviewed manifest digest binds the entire revision including rights,
  // budgets and source. IDs alone never authorize a new variant.
  const sha256=digest(bytes)
  const approved=assets.get(sha256)
  requireThat(approved && approved.asset===a.asset && approved.version===a.version &&
    approved.variant===a.variant,'/asset','unapproved catalog revision')
  token(approved.key,'/asset/key')
  const shipping={
    key:approved.key,schemaVersion:a.schemaVersion,asset:a.asset,variant:a.variant,version:a.version,
    sha256,rights:a.rights,space:a.space,origin:a.origin,forward:a.forward,sockets:a.sockets,
    slots:a.slots.map(s=>({id:s.id,resource:{...materials.get(s.material)}})),
    files:a.files.filter(f=>f.id!==a.proxy),lods:a.lods,budget:a.budget
  }
  return {shipping,author:a.author,diagnostic:files.get(a.proxy)}
}
