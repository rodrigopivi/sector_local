import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync,statSync} from 'node:fs'
import {createServer} from 'vite'
globalThis.document??={documentElement:{lang:'es'},createElement:()=>({}),addEventListener(){},hidden:false}
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const load=p=>server.ssrLoadModule('/src/'+p+'.ts')
const {back,next,onGallery,way}=await load('cities/arequipa/gallery')
const {createTraversal}=await load('traversal')
const {frontage,portalDimensions}=await load('portalStairs')
const listeners=new Map(),made=[]
class Sound{
  paused=true;ended=false;muted=false;currentTime=0;volume=1;refuse=false
  constructor(){made.push(this)}
  play(){if(Sound.refuse)return Promise.reject(Error('NotAllowedError'));this.paused=false;return Promise.resolve()}
  pause(){this.paused=true}
  removeAttribute(){}
  load(){}
}
Object.assign(globalThis,{Audio:Sound,localStorage:{getItem:()=>saved},window:{addEventListener:(k,f)=>listeners.set(k,f)}})
let saved=null
const V=await load('voices')
const S=await load('success')
const {recordings}=await load('cities/arequipa/express/meeting')
await server.close()
const code=readFileSync('src/cities/arequipa/cleanPlaza.ts','utf8'),settle=()=>new Promise(r=>setTimeout(r))

test('every recorded line of mission 1 has its file, small, and no file is left over',()=>{
  const used=[...code.matchAll(/'(m01-[a-z]+)'/g)].map(m=>m[1]).sort()
  assert.deepEqual(readdirSync('assets/voices').filter(f=>f.startsWith('m01')).map(f=>f.replace('.m4a','')).sort(),[...new Set(used)])
  for(const f of readdirSync('assets/voices').filter(f=>f.endsWith('.m4a')))assert.ok(statSync('assets/voices/'+f).size<160000,f)
  // SL_61. The words of the owner.
  assert.match(code,/«Hola, trabajo en la administración de la Catedral.*Toma este rifle: necesitamos que nos ayudes a despejar la plaza de palomas\. Pero ten mucho cuidado de no herir a nadie, o habrá problemas/)
  assert.match(code,/gracias por la ayuda con las palomas! Aquí tienes tu recompensa/)
  assert.match(code,/muchos carteristas en la plaza/)
  assert.doesNotMatch(code,/administrador\b/)
})

test('the words of the tourist have a file each (SL_60)',()=>{
  const used=new Set([...readFileSync('src/cities/arequipa/takedown.ts','utf8').matchAll(/'(m02-[a-z]+)'/g)].map(m=>m[1]))
  assert.deepEqual([...used].sort(),['m02-offer','m02-stolen','m02-thanks'])
  assert.deepEqual(readdirSync('assets/voices').filter(f=>f.startsWith('m02')).map(f=>f.replace('.m4a','')).sort(),[...used].sort())
})

test('don Beto has a recording for each of his lines (SL_64)',()=>{
  const code=readFileSync('src/cities/arequipa/invitation.ts','utf8'),names=[...code.matchAll(/'(m03-beto-\d)'/g)].map(m=>m[1])
  assert.equal(names.length,code.match(/export const words=[^]*?\n\]/)[0].match(/  tr\(/g).length)
  assert.deepEqual(readdirSync('assets/voices').filter(f=>f.startsWith('m03')).map(f=>f.replace('.m4a','')).sort(),names)
})

test('the courier, the clients and the police have a recording for each line (SL_65)',()=>{
  const read=f=>readFileSync('src/cities/arequipa/'+f+'/index.ts','utf8'),names=k=>readdirSync('assets/voices').filter(f=>f.startsWith(k)).map(f=>f.replace('.m4a','')).sort()
  const fixed=[...read('express').matchAll(/'(m04-[a-z]+)'/g)].map(m=>m[1]),meetings=[0,1,2,3].flatMap(recordings)
  assert.deepEqual(names('m04'),[...new Set([...fixed,...meetings])].sort())
  assert.deepEqual(names('m05'),[...new Set([...read('ambush').matchAll(/'(m05-[a-z]+)'/g)].map(m=>m[1]))].sort())
})

test('Toño has a recording for each of his lines (SL_66)',()=>{
  const used=new Set([...readFileSync('src/cities/arequipa/lookout/index.ts','utf8').matchAll(/'(m06-[a-z]+)'/g)].map(m=>m[1]))
  assert.deepEqual(readdirSync('assets/voices').filter(f=>f.startsWith('m06')).map(f=>f.replace('.m4a','')).sort(),[...used].sort())
})

test('the marker leads from every part of the gallery back down to the plaza',()=>{
  const edge=frontage('Municipal'),lane=edge.local(way.stairs).x,turn=edge.local(way.landing).z
  for(const x of [edge.local(way.post).x,-12,12]){
    const walk=createTraversal(portalDimensions.bays,portalDimensions.floor,{x:0,z:35})
    const to=(p,n=1500)=>{for(let i=0;Math.hypot(p.x-walk.feet.x,p.z-walk.feet.z)>.35;i++){assert.ok(i<n,'stuck at '+JSON.stringify(walk.feet)+' to '+JSON.stringify(p));const d=Math.hypot(p.x-walk.feet.x,p.z-walk.feet.z);walk.step(1/60,(p.x-walk.feet.x)/d,(p.z-walk.feet.z)/d,true)}}
    for(const p of [edge.world(lane+2,2.5),edge.world(lane+2,-2),way.stairs,edge.world(lane,turn),way.landing,way.arcade,edge.world(x,-3)])to(p)
    assert.ok(onGallery(walk.feet)&&next(walk.feet)===undefined)
    const seen=[]
    for(let i=0;i<8;i++){
      const place=back(walk.feet)
      if(!place)break
      seen.push(Object.keys(way).find(k=>way[k]===place))
      for(const p of place===way.stairs?[edge.world(lane,turn),way.stairs,edge.world(lane,-3.9)]:[place])to(p)
    }
    assert.equal(back(walk.feet),undefined,x+' '+seen);assert.equal(seen.at(-1),'stairs');assert.ok(walk.feet.y<.4)
  }
})

test('a voice stops for a pause, for the next line and for English, and waits for the first key',async()=>{
  const cast=V.voices()
  assert.equal(V.hush(),1)
  cast.say('m01-thanks');await settle()
  const first=made.at(-1);assert.ok(cast.heard&&!first.paused);assert.equal(first.volume,.9);assert.ok(V.hush()<1)
  first.currentTime=2;V.holdVoices(true);assert.ok(first.paused);assert.equal(V.hush(),1)
  V.holdVoices(false);await settle();assert.ok(!first.paused);assert.equal(first.currentTime,2)
  cast.say('m01-next');await settle();assert.ok(first.paused&&!made.at(-1).paused)
  cast.stop();assert.ok(made.every(a=>a.paused)&&!cast.heard)
  // SL_65. A followed line is said once, may end by itself, and gives way to the next.
  let count=made.length
  cast.follow('m04-halt');await settle();const shout=made.at(-1);cast.follow('m04-halt');assert.ok(made.length===count+1&&!shout.paused)
  cast.follow('',true);assert.ok(!shout.paused);cast.follow('m04-arrest');await settle();assert.ok(shout.paused&&!made.at(-1).paused)
  cast.follow('');assert.ok(made.at(-1).paused&&!cast.heard)
  document.documentElement.lang='en';cast.say('m01-thanks');assert.ok(!cast.heard);document.documentElement.lang='es'
  saved='{"voices":0}';cast.say('m01-thanks');assert.ok(!cast.heard);saved=null
  cast.say('no such line');assert.ok(!cast.heard)
  Sound.refuse=true;cast.say('m01-offer');await settle();assert.ok(!cast.heard)
  Sound.refuse=false;listeners.get('keyup')();await settle();assert.ok(cast.heard)
  cast.dispose();assert.ok(!cast.heard)
})

test('the tune of a victory is short, follows the volume, stops in a pause and belongs to every mission (SL_63)',async()=>{
  assert.ok(statSync('assets/sounds/mission.m4a').size<40000)
  S.prepareSuccess();const tune=made.at(-1);assert.ok(tune.paused)
  saved=null;S.success();await settle();assert.ok(!tune.paused);assert.ok(Math.abs(tune.volume-.825)<1e-9)
  tune.currentTime=1;V.holdVoices(true);assert.ok(tune.paused);V.holdVoices(false);await settle();assert.ok(!tune.paused);assert.equal(tune.currentTime,1)
  S.success();assert.equal(tune.currentTime,0)
  tune.pause();V.holdVoices(true);V.holdVoices(false);assert.ok(tune.paused,'a pause must not start it')
  saved='{"volume":0}';S.success();assert.ok(tune.paused);saved=null
  for(const f of ['cleanPlaza','takedown','ring/index','express/index','ambush/index','lookout/index'])assert.equal(readFileSync('src/cities/arequipa/'+f+'.ts','utf8').match(/ success\(\)|\)success\(\)/g)?.length,1,f)
})

test('the five lines of Toño in mission 7 have a recording each (SL_73)',()=>{
  const used=new Set([...readFileSync('src/cities/arequipa/siege/index.ts','utf8').matchAll(/'(m07-[a-z]+)'/g)].map(m=>m[1]))
  assert.deepEqual(readdirSync('assets/voices').filter(f=>f.startsWith('m07')).map(f=>f.replace('.m4a','')).sort(),[...used].sort())
})
