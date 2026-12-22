import test from 'node:test'
import assert from 'node:assert/strict'
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {parseBvh,bvhPoses} from '../tools/generative/clips/bvh.mjs'
import {ClipError,LIMITS,decode,markersBetween,maskBytes,packTurn,sample,unpackTurn,validateLibrary} from '../tools/generative/clips/clip.mjs'
import {HOME,ROOT,compile,digest,openLibrary,publish,readJson,rightsFile} from '../tools/generative/clips/compile.mjs'
import {study,verdict} from '../tools/generative/clips/study.mjs'
import {findContacts} from '../tools/generative/clips/compile.mjs'
import {FILE,build as keyWalk} from '../tools/generative/clips/walk.mjs'
import {degreesBetween,points} from '../tools/generative/rigs/retarget.mjs'
import {serialize} from '../tools/generative/rigs/rigmap.mjs'

const catalog=()=>readJson(join(HOME,'catalog.json'),'catalog.json'),built=compile(catalog()),{map,rig}=built,copy=v=>structuredClone(v)
const refused=(code,f)=>assert.throws(f,e=>e instanceof ClipError&&e.code===code||assert.fail(`expected ${code}, got ${e.code}: ${e.message}`))

test('two clean builds equal the committed library',async()=>{
  const network=globalThis.fetch;globalThis.fetch=()=>{throw Error('compiling must stay offline')}
  try{
    const again=compile(catalog())
    assert.equal(again.text,built.text);assert.ok(again.pack.equals(built.pack))
    const live=openLibrary(HOME,map)
    assert.equal(again.rights,built.rights);assert.equal(readFileSync(join(HOME,rightsFile(built.manifest)),'utf8'),built.rights);assert.equal(readFileSync(join(HOME,'library.json'),'utf8'),built.text);assert.ok(live.pack.equals(built.pack))
    assert.equal(serialize(await keyWalk()),readFileSync(FILE,'utf8'))
  }finally{globalThis.fetch=network}
})
test('every clip meets the declared tolerances on three statures',()=>{
  const results=study(built),tolerances=readJson(join(HOME,'tolerances.json'),'tolerances.json')
  assert.deepEqual(verdict(results,tolerances),[])
  for(const [id,m] of Object.entries(results.clips)){assert.deepEqual(Object.keys(m.bodies),['short','reference','tall'],id);assert.equal(m.limitBreaks,0,id)}
  // The verdict must be able to fail.
  assert.ok(verdict(results,{...tolerances,angularDegrees:.01}).length)
})
test('rotations survive packing whichever part is largest',()=>{
  const out=[0,0,0,0]
  for(const q of [[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1],[0,0,0,-1],[.5,.5,.5,.5],[-.5,.5,-.5,.5],[.7071068,0,0,-.7071068],[.1,-.9,.3,.3]]){
    const n=Math.hypot(...q),u=q.map(v=>v/n);unpackTurn(...packTurn(u),out,0)
    assert.ok(degreesBetween(u,out)<.02,q+' -> '+out)
  }
})
test('loops wrap, single clips hold, and markers fire once',()=>{
  const walk=decode(built.manifest,built.pack,'move.walk'),wave=decode(built.manifest,built.pack,'greet.wave')
  assert.deepEqual(sample(walk,walk.seconds),sample(walk,0));assert.deepEqual(sample(walk,-.1).pose.hips.map(v=>+v.toFixed(5)),sample(walk,walk.seconds-.1).pose.hips.map(v=>+v.toFixed(5)))
  assert.deepEqual(sample(wave,99),sample(wave,wave.seconds));assert.deepEqual(sample(wave,-1),sample(wave,0))
  const steps=[];for(let t=-.001;t<walk.seconds*3-.01;t+=.016)steps.push(...markersBetween(walk,t,Math.min(t+.016,walk.seconds*3-.01)))
  assert.deepEqual(steps.map(m=>m.name),['left.strike','right.strike','left.strike','right.strike','left.strike','right.strike'])
  assert.deepEqual(markersBetween(wave,0,99).map(m=>m.name),['raised','lowering']);assert.deepEqual(markersBetween(wave,1,1),[])
  assert.equal(walk.root.policy,'distance');assert.ok(Math.abs(walk.root.metres-1.538)<.01)
  assert.ok(Math.abs(sample(decode(built.manifest,built.pack,'move.turn.left'),9).yaw-Math.PI/2)<1e-3)
})
test('a foot swinging close to the floor is not a contact',()=>{
  const {frames,rate}=built.raw['move.walk'],{metres}=built.manifest.clips['move.walk'].root,lows=s=>frames.map((f,i)=>[i/rate,Math.min(points(rig,f.pose)['heel'+s].y,points(rig,f.pose)['toe'+s].y)])
  const {L,R}=findContacts(rig,frames,rate,metres)
  assert.equal(L.length,1);assert.equal(R.length,2) // the right stance crosses the loop's seam
  assert.ok(lows('L').some(([t,y])=>y<.002&&t>L[0][1]+.1),'this walk has a low swing to ignore')
  // Standing still, the same soles at the same heights are contacts throughout.
  const stand=Array.from({length:10},()=>({pose:frames[5].pose,yaw:0}));assert.deepEqual(findContacts(rig,stand,rate).L,[[0,.3]])
  // Dragged at walking pace, they are not.
  assert.deepEqual(findContacts(rig,stand,rate,.5).L,[])
})
test('an independently written BVH uses the same decoder',()=>{
  const bow=decode(built.manifest,built.pack,'greet.bow'),stand=points(rig,sample(bow,0).pose),low=points(rig,sample(bow,1.15).pose)
  assert.equal(JSON.parse(built.rights).clips['greet.bow'].provenance.file.endsWith('.bvh'),true)
  // Head forward and down, soles still, and the person's right hand at the chest.
  assert.ok(low.shoulderL.z<stand.shoulderL.z-.1,'leans forward');assert.ok(low.shoulderL.y<stand.shoulderL.y-.02)
  for(const k of ['heelL','heelR'])assert.ok(low[k].distanceTo(stand[k])<.003,k)
  assert.ok(low.wristR.y>low.wristL.y+.15,'right hand raised')
  const text=readFileSync(join(HOME,'sources/bow.bvh'),'utf8'),entry=catalog().clips['greet.bow'].bvh
  const lines=text.split('\n'),row=lines.findIndex(l=>l.startsWith('Frame Time'))+1,change=(i,v)=>lines.map((l,k)=>k===i?v:l).join('\n')
  for(const [name,bad] of Object.entries({empty:'',header:'x'+text,'short row':change(row,lines[row].split(' ').slice(1).join(' ')),'text in row':change(row,lines[row].replace(/^\S+/,'nan')),'missing row':change(row,''),
    count:text.replace(/Frames: \d+/,'Frames: 0'),time:text.replace(/Frame Time: \S+/,'Frame Time: 0'),channels:text.replace('Zrotation','Wrotation'),braces:text.replace('}',''),offset:text.replace(/OFFSET 0 12 0/,'OFFSET 0 x 0'),'two names':text.replace('JOINT Spine','JOINT Hips')}))
    assert.throws(()=>parseBvh(bad),e=>e instanceof ClipError&&e.code==='bvh',name)
  const good=parseBvh(text)
  for(const change of [{joints:{...entry.joints,head:'Skull'}},{metres:0},{facing:'up'}])refused('bvh',()=>bvhPoses(good,{...entry,...change},rig))
})
test('sources without rights or outside the limits are refused',()=>{
  const cases={
    rights:[c=>delete c.provenance,c=>c.provenance.licence='',c=>delete c.provenance.author,c=>c.provenance.redistributable=false,c=>delete c.provenance.notices],
    marker:[c=>c.markers[0].at=99,c=>c.markers.reverse(),c=>c.markers[1].name=c.markers[0].name],
    root:[c=>c.root.policy='free',c=>c.root={policy:'distance'},c=>c.root.metres=1],path:[c=>c.file='../secret.json',c=>c.file='/etc/hosts'],read:[c=>c.file='content/none.json'],
    format:[c=>c.format='fbx'],limit:[c=>c.clip='none'],loop:[c=>{c.clip='sit';c.loop=true}],type:[c=>c.loop='yes']}
  for(const [code,list] of Object.entries(cases))for(const change of list){const c=catalog();change(c.clips['greet.wave']);refused(code,()=>compile(c))}
  // The turning source cannot be published as if it stood still.
  const c=catalog();c.clips['move.turn.left'].root={policy:'fixed'};refused('root',()=>compile(c))
})
test('damaged source poses are refused',t=>{
  const root=mkdtempSync(join(tmpdir(),'gen41-'));t.after(()=>rmSync(root,{recursive:true,force:true}))
  const only=catalog();only.clips={'move.walk':only.clips['move.walk']}
  const put=(file,text)=>{mkdirSync(dirname(join(root,file)),{recursive:true});writeFileSync(join(root,file),text)}
  put(only.rigMap,readFileSync(join(ROOT,only.rigMap)))
  const file=only.clips['move.walk'].file,data=JSON.parse(readFileSync(join(ROOT,file),'utf8')),attempt=change=>{const d=copy(data);change(d,d.clips.walk);put(file,JSON.stringify(d));return compile(only,{root})}
  assert.equal(attempt(()=>{}).manifest.clips['move.walk'].sha256,built.manifest.clips['move.walk'].sha256)
  refused('pose',()=>attempt((d,w)=>w[3].pose.turns.armL[0]=null));refused('pose',()=>attempt((d,w)=>w[3].pose.turns.armL=[2,0,0,0]));refused('pose',()=>attempt((d,w)=>delete w[3].pose))
  refused('rig',()=>attempt(d=>d.rigMapVersion=2));refused('rig',()=>attempt(d=>d.body='tall'));refused('limit',()=>attempt(d=>d.fps=1000));refused('limit',()=>attempt((d,w)=>w.length=1))
  refused('limits',()=>attempt((d,w)=>w[3].pose.turns.shinL=[.7071068,0,0,.7071068]));refused('loop',()=>attempt((d,w)=>w.pop()));refused('root',()=>attempt((d,w)=>w[3].root={x:1}))
  put(file,'{');refused('read',()=>compile(only,{root}))
})
test('a damaged or incompatible library is refused',()=>{
  const check=(change,pack=built.pack,r=map)=>()=>{const m=JSON.parse(built.text);change(m,m.clips['move.walk']);validateLibrary(m,pack,{rig:r,digest})}
  check(()=>{})()
  const flipped=Buffer.from(built.pack);flipped[100]^=1
  refused('digest',check(()=>{},flipped));refused('pack',check(()=>{},built.pack.subarray(1)))
  refused('version',check(m=>m.clipVersion=2));refused('rig',check(()=>{},built.pack,{...map,rigMapVersion:2}));refused('rig',check(()=>{},built.pack,{...map,id:'player'}))
  refused('digest',check((m,c)=>c.sha256='0'.repeat(64)));refused('pack',check((m,c)=>c.offset++));refused('missing',check((m,c)=>c.tracks.pop()));refused('track',check((m,c)=>c.tracks[3].keys=1))
  refused('contact',check((m,c)=>c.contacts.L=[[.2,.1]]));refused('limit',check((m,c)=>c.frames=LIMITS.frames+1))
  refused('missing',()=>decode(built.manifest,built.pack,'constructor'))
  // A key bit past the last frame, or a missing end key, cannot be decoded.
  const c=built.manifest.clips['move.walk'],bad=Buffer.from(built.pack);bad[c.offset]&=~1;refused('track',()=>decode(built.manifest,bad,'move.walk'))
  const past=Buffer.from(built.pack);past[c.offset+maskBytes(c.frames)-1]|=128;refused('track',()=>decode(built.manifest,past,'move.walk'))
})
test('a refused or interrupted publish leaves the previous library usable',t=>{
  const dir=mkdtempSync(join(tmpdir(),'gen41-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
  cpSync(join(HOME,'library.json'),join(dir,'library.json'));for(const f of [built.manifest.pack.file,rightsFile(built.manifest)])cpSync(join(HOME,f),join(dir,f))
  const before=readFileSync(join(dir,'library.json'),'utf8'),unlicensed=catalog();delete unlicensed.clips['greet.bow'].provenance.licence
  refused('rights',()=>publish(dir,compile(unlicensed)))
  assert.equal(readFileSync(join(dir,'library.json'),'utf8'),before);assert.ok(sample(decode(...Object.values(openLibrary(dir,map)),'greet.wave'),1))
  // Stopped after the new pack and before the manifest: the old pair still opens.
  const smaller=catalog();delete smaller.clips['greet.bow'];const next=compile(smaller)
  writeFileSync(join(dir,next.manifest.pack.file),next.pack);writeFileSync(join(dir,'library.json.next'),next.text.slice(0,50))
  assert.equal(Object.keys(openLibrary(dir,map).manifest.clips).length,5)
  publish(dir,next)
  assert.equal(Object.keys(openLibrary(dir,map).manifest.clips).length,4)
  assert.deepEqual(readdirSync(dir).sort(),[next.manifest.pack.file,rightsFile(next.manifest),'library.json'].sort());assert.ok(!existsSync(join(dir,'library.json.next')))
})
