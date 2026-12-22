// Clip library v1: validation, packing, decoding and sampling. No Node or
// three.js here, so that GEN_42 can load the same file in the browser.
export const CLIP_VERSION=1
export const LIMITS={clips:64,seconds:20,frames:1200,rate:120,manifestBytes:262144,packBytes:4194304,hips:3}
export const ROLES=['hips','chest','head','thighL','shinL','footL','thighR','shinR','footR','armL','elbowL','armR','elbowR']
const OPTIONAL=['neck','handL','handR','fingersL','fingersR','toesL','toesR']
export const ROOT_POLICIES=['fixed','yaw','distance']
const ID=/^[a-z][a-z0-9]*(\.[a-z0-9]+)*$/,HASH=/^[0-9a-f]{64}$/,EPS=1e-6

export class ClipError extends Error{
  constructor(code,source,at,detail){super(`${source}#${at}: ${detail}`);Object.assign(this,{name:'ClipError',code,source,at,detail})}
}
const finite=v=>typeof v==='number'&&Number.isFinite(v)
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)

/** Timing, root, contacts and markers: shared by sources and manifests. */
export function checkMeta(c,source,at,fail=(code,p,d)=>{throw new ClipError(code,source,at+p,d)}){
  if(!plain(c))fail('type','','Expected an object')
  if(!finite(c.rate)||c.rate<=0||c.rate>LIMITS.rate)fail('limit','/rate',`Expected up to ${LIMITS.rate} samples per second`)
  if(!Number.isInteger(c.frames)||c.frames<2||c.frames>LIMITS.frames)fail('limit','/frames',`Expected 2 to ${LIMITS.frames}`)
  const seconds=(c.frames-1)/c.rate
  if(seconds>LIMITS.seconds)fail('limit','/frames',`Longer than ${LIMITS.seconds} s`)
  if(typeof c.loop!=='boolean')fail('type','/loop','Expected true or false')
  if(!plain(c.root)||!ROOT_POLICIES.includes(c.root.policy))fail('root','/root/policy','Expected '+ROOT_POLICIES.join(', '))
  if(c.root.policy==='distance'?!(finite(c.root.metres)&&c.root.metres>0&&c.root.metres<50&&c.loop):c.root.metres!==undefined)fail('root','/root/metres','A looping distance clip, and only that, states its metres')
  if(!plain(c.contacts))fail('type','/contacts','Expected L and R')
  for(const s of ['L','R']){
    const list=c.contacts[s]
    if(!Array.isArray(list)||list.length>64)fail('contact','/contacts/'+s,'Expected up to 64 intervals')
    let last=-1
    list.forEach((v,i)=>{
      if(!Array.isArray(v)||v.length!==2||!v.every(finite)||v[0]<0||v[1]<=v[0]||v[1]>seconds+EPS||v[0]<=last)fail('contact',`/contacts/${s}/${i}`,'Intervals must be ordered, apart and inside the clip')
      last=v[1]
    })
  }
  if(!Array.isArray(c.markers)||c.markers.length>32)fail('marker','/markers','Expected up to 32')
  let last=-1;const names=new Set()
  c.markers.forEach((m,i)=>{
    if(!plain(m)||typeof m.name!=='string'||!ID.test(m.name)||names.has(m.name))fail('marker',`/markers/${i}/name`,'Expected a unique lower-case name')
    if(!finite(m.at)||m.at<0||m.at>seconds+EPS||m.at<last)fail('marker',`/markers/${i}/at`,'Markers must be in time order inside the clip')
    names.add(m.name);last=m.at
  })
  return seconds
}
/** Origin and rights of one clip. Kept in the repository, never in the library a browser reads. */
export function checkRights(p,source,at,fail=(code,q,d)=>{throw new ClipError(code,source,at+q,d)}){
  if(!plain(p))fail('rights','/provenance','Missing')
  for(const k of ['author','method','source','licence','created'])if(typeof p[k]!=='string'||!p[k].trim())fail('rights','/provenance/'+k,'Missing')
  if(p.redistributable!==true)fail('rights','/provenance/redistributable','Only redistributable motion may be published')
  if(!Array.isArray(p.notices)||!p.notices.every(n=>typeof n==='string'&&n))fail('rights','/provenance/notices','Expected a list, empty if none are due')
}

// ── Packing ──
// A rotation is its three smallest parts in 15 bits each. The largest part's
// index uses two of the spare bits. A track is one bit per frame, set where a
// key is kept and padded to 16 bits, then the kept values.
const RANGE=Math.SQRT1_2
export const maskBytes=frames=>2*Math.ceil(frames/16)
export function packTurn(q){
  let big=0;for(let i=1;i<4;i++)if(Math.abs(q[i])>Math.abs(q[big]))big=i
  const sign=q[big]<0?-1:1,out=[]
  for(let i=0;i<4;i++)if(i!==big)out.push(Math.round((q[i]*sign/RANGE+1)/2*32766))
  out[0]|=(big&1)<<15;out[1]|=(big>>1)<<15
  return out
}
export function unpackTurn(a,b,c,out,o){
  const big=(a>>>15)|((b>>>15)<<1),v=[a&32767,b&32767,c&32767].map(n=>(n/32766*2-1)*RANGE)
  let sum=0,k=0
  for(let i=0;i<4;i++)if(i!==big){out[o+i]=v[k];sum+=v[k]*v[k];k++}
  out[o+big]=Math.sqrt(Math.max(0,1-sum))
}
export const packPart=(v,limit)=>Math.round((v/limit+1)/2*65534)
export const unpackPart=(n,limit)=>(n/65534*2-1)*limit

/** Turn between two rotations of a flat array, at u from 0 to 1. */
export function slerp(v,a,b,u,out,o){
  let d=v[a]*v[b]+v[a+1]*v[b+1]+v[a+2]*v[b+2]+v[a+3]*v[b+3],s=1
  if(d<0){d=-d;s=-1}
  let p=1-u,q=u
  if(d<.99999){const t=Math.acos(Math.min(1,d)),k=Math.sin(t);p=Math.sin((1-u)*t)/k;q=Math.sin(u*t)/k}
  q*=s
  let n=0;for(let i=0;i<4;i++){out[o+i]=v[a+i]*p+v[b+i]*q;n+=out[o+i]**2}
  n=Math.sqrt(n);for(let i=0;i<4;i++)out[o+i]/=n
}

/** Check a manifest against its pack and the rig it will drive. */
export function validateLibrary(m,pack,{rig,digest,source='library.json'}){
  const fail=(code,at,detail)=>{throw new ClipError(code,source,at,detail)}
  if(!plain(m))fail('type','','Expected an object')
  if(m.clipVersion!==CLIP_VERSION)fail('version','/clipVersion',`This decoder reads version ${CLIP_VERSION}`)
  if(m.rig?.id!==rig.id||m.rig?.rigMapVersion!==rig.rigMapVersion)fail('rig','/rig',`Clips are for ${m.rig?.id} v${m.rig?.rigMapVersion}, not ${rig.id} v${rig.rigMapVersion}`)
  if(pack.byteLength>LIMITS.packBytes||m.pack?.bytes!==pack.byteLength)fail('pack','/pack/bytes',`The pack holds ${pack.byteLength} bytes`)
  if(!HASH.test(m.pack?.sha256)||digest(pack)!==m.pack.sha256)fail('digest','/pack/sha256','The pack does not match its digest')
  if(!plain(m.clips))fail('type','/clips','Expected an object')
  const ids=Object.keys(m.clips);let next=0
  if(!ids.length||ids.length>LIMITS.clips)fail('limit','/clips',`Expected 1 to ${LIMITS.clips}`)
  for(const id of ids){
    const c=m.clips[id],at='/clips/'+id
    if(!ID.test(id))fail('id',at,'Expected a lower-case dotted ID')
    checkMeta(c,source,at)
    if(c.offset!==next||!Number.isInteger(c.bytes)||c.bytes<=0||c.offset+c.bytes>pack.byteLength)fail('pack',at+'/offset','Clips must fill the pack in order')
    next+=c.bytes
    if(!HASH.test(c.sha256)||digest(pack.subarray(c.offset,c.offset+c.bytes))!==c.sha256)fail('digest',at+'/sha256','The clip does not match its digest')
    if(!Array.isArray(c.tracks)||!c.tracks.every(t=>plain(t)&&typeof t.role==='string'))fail('type',at+'/tracks','Expected tracks')
    const want=['hips.position',...ROLES,...(c.root.policy==='yaw'?['root.yaw']:[])],have=c.tracks.map(t=>t.role)
    for(const r of want)if(!have.includes(r))fail('missing',at+'/tracks','No track for '+r)
    have.forEach((r,i)=>{if(have.indexOf(r)!==i||(!want.includes(r)&&!OPTIONAL.includes(r)))fail('track',at+'/tracks/'+i,'Unexpected track '+r)})
    let bytes=0
    c.tracks.forEach((t,i)=>{if(!Number.isInteger(t.keys)||t.keys<2||t.keys>c.frames)fail('track',`${at}/tracks/${i}/keys`,'Expected 2 keys to one per frame');bytes+=maskBytes(c.frames)+t.keys*(t.role==='root.yaw'?2:6)})
    if(bytes!==c.bytes)fail('track',at+'/bytes','Track sizes do not add up')
  }
  if(next!==pack.byteLength)fail('pack','/pack/bytes','The pack has unclaimed bytes')
  return m
}

/** Unpack one validated clip into typed arrays. */
export function decode(m,pack,id){
  if(!Object.hasOwn(m.clips,id))throw new ClipError('missing','library','/clips','Unknown clip '+id)
  const c=m.clips[id],words=new DataView(pack.buffer,pack.byteOffset+c.offset,c.bytes),tracks={};let o=0
  c.tracks.forEach(({role,keys},index)=>{
    const frames=new Uint16Array(keys),bad=d=>{throw new ClipError('track','library',`/clips/${id}/tracks/${index}`,d)}
    let found=0
    for(let f=0;f<maskBytes(c.frames)*8;f++)if(words.getUint8(o+(f>>3))>>(f&7)&1){if(found===keys||f>=c.frames)bad('Unexpected key at frame '+f);frames[found++]=f}
    if(found!==keys)bad(`Expected ${keys} keys, found ${found}`)
    o+=maskBytes(c.frames)
    if(frames[0]!==0||frames[keys-1]!==c.frames-1)bad('Keys must reach both ends')
    const size=role==='root.yaw'?1:role==='hips.position'?3:4,values=new Float32Array(keys*size)
    for(let i=0;i<keys;i++){
      const read=()=>{const v=words.getUint16(o,true);o+=2;return v}
      if(size===4)unpackTurn(read(),read(),read(),values,i*4)
      else for(let k=0;k<size;k++)values[i*size+k]=unpackPart(read(),size===1?2*Math.PI:LIMITS.hips)
    }
    tracks[role]={frames,values,size}
  })
  return {id,rate:c.rate,frames:c.frames,seconds:(c.frames-1)/c.rate,loop:c.loop,root:c.root,contacts:c.contacts,markers:c.markers,tracks}
}

/** Pose at a time in seconds. Loops wrap, other clips hold their ends. */
export function sample(clip,seconds){
  const t=clip.loop?((seconds%clip.seconds)+clip.seconds)%clip.seconds:Math.min(clip.seconds,Math.max(0,seconds)),f=t*clip.rate,pose={hips:[0,0,0],turns:{}};let yaw=0
  for(const role in clip.tracks){
    const {frames,values,size}=clip.tracks[role];let lo=0,hi=frames.length-1
    while(hi-lo>1){const mid=(lo+hi)>>1;if(frames[mid]<=f)lo=mid;else hi=mid}
    const u=Math.min(1,Math.max(0,(f-frames[lo])/(frames[hi]-frames[lo])))
    if(size===4){const q=[0,0,0,1];slerp(values,lo*4,hi*4,u,q,0);pose.turns[role]=q}
    else{const v=Array.from({length:size},(_,k)=>values[lo*size+k]*(1-u)+values[hi*size+k]*u);if(size===3)pose.hips=v;else yaw=v[0]}
  }
  return {pose,yaw}
}
/** Markers passed when time moves forward from one instant to a later one. */
export function markersBetween(clip,from,to){
  const out=[]
  if(!(to>from))return out
  const start=clip.loop?Math.floor(from/clip.seconds):0,end=clip.loop?Math.floor(to/clip.seconds):0
  for(let n=start;n<=end;n++)for(const m of clip.markers){
    // The closing marker of a loop is the next cycle's opening one.
    if(clip.loop&&m.at>=clip.seconds-EPS)continue
    const at=n*clip.seconds+m.at;if(at>from&&at<=to)out.push({name:m.name,at})
  }
  return out
}
