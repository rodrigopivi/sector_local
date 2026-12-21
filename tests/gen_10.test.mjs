import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},
  optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_10/test-cache'})
const load=p=>server.ssrLoadModule('/src/generative/'+p+'.ts')
const {exchange}=await load('dialogue/pilot')
const {pilotObjective,pilotLedger}=await load('mission/pilot')
const {validatePack}=await load('validate')
await server.close()

const read=p=>JSON.parse(readFileSync(p+'.json','utf8'))
const fixture=read('content/fixtures/gen31/mercaderes')
const dialogue=read('content/pilot/dialogue')
const city=read('content/fixtures/gen03/cities')[0]
const request={dialogue:dialogue.id,attempt:Symbol()}
const replace=d=>JSON.stringify({...fixture,records:fixture.records.map(r=>r.id===d.id?d:r)})
const pack=validatePack(replace(dialogue),city)
const [first,second]=dialogue.lines.map(l=>l.id)
function run(host={},data=pack){
  const events=[],lines=[]
  const session=exchange(data,request,{label:id=>id,dispatch:e=>events.push(e),...host},
    line=>lines.push(line),()=>events.push('hide'))
  return {events,lines,...session}
}
function variant(patch){
  const copy=structuredClone(pack)
  patch(copy.records.find(r=>r.id===dialogue.id).lines)
  return copy
}

test('authored greeting matches revision 2, Spanish first and English on request',()=>{
  assert.deepEqual(dialogue,fixture.records.find(r=>r.kind==='dialogue'))
  for(const language of ['es','en']){
    const s=run(language==='es'?{}:{language})
    assert.ok(s.advance(first))
    assert.equal(s.advance(first),false)
    assert.deepEqual(s.lines.map(l=>[l.speaker,l.text]),dialogue.lines.map(l=>[l.speaker,l.text[language]]))
    assert.ok(s.advance(second))
    assert.equal(s.skip(),false)
    s.dispose()
    assert.deepEqual(s.events,['hide',{type:'dialogueComplete',...request}])
  }
})

test('missing translation is rejected at validation and blank English falls back to Spanish',()=>{
  const d=structuredClone(dialogue)
  delete d.lines[0].text.en
  assert.throws(()=>validatePack(replace(d),city))
  const s=run({language:'en'},variant(lines=>lines[0].text.en='  '))
  assert.equal(s.lines[0].language,'es')
  assert.equal(s.lines[0].text,dialogue.lines[0].text.es)
  s.dispose()
})

const clipPack=variant(lines=>{
  lines[0].gesture='nod';lines[1].gesture='wave'
  lines[0].clip='welcome';lines[1].clip='reply'
})
const clips=['welcome','reply'].map(id=>({id,kind:'clip',version:1,variant:'standard',source:{type:'registered',key:id}}))
clipPack.catalog.resources.push(...clips)
assert.throws(()=>validatePack(JSON.stringify(clipPack),city))
const voiced=validatePack(JSON.stringify(clipPack),{...city,resources:[...city.resources,...clips]})
test('gestures and preloaded clips follow speaker order and release once on cancellation',()=>{
  const log=[]
  const s=exchange(voiced,request,{
    label:id=>id,dispatch:e=>log.push(e.type),
    gesture:(id,cue)=>{log.push(id+' '+cue);return ()=>log.push('rest')},
    clip:(id,lang)=>({play:async()=>{log.push(id+' '+lang)},stop:()=>log.push('stop')})
  },l=>log.push(l.id),()=>log.push('hide'))
  s.advance(first)
  s.cancel()
  s.dispose()
  assert.deepEqual(log,[first,'keeper.pilot nod','welcome es','stop','rest',
    second,'player wave','reply es','stop','rest','hide','cancel'])
})

test('mute before and during playback, missing clips and blocked play all preserve subtitles',async()=>{
  for(const mode of ['muted','missing','throw','blocked','live']){
    let requests=0,stops=0
    const s=run({muted:mode==='muted',clip:()=>{
      requests++
      if(mode==='missing')return
      if(mode==='throw')throw Error('no clip')
      return {play:async()=>{if(mode==='blocked')throw Error('blocked')},stop:()=>stops++}
    }},voiced)
    await Promise.resolve()
    s.mute(true)
    s.advance(first)
    assert.equal(s.lines[1].id,second)
    assert.equal(requests,mode==='muted'?0:1)
    assert.equal(stops,['live','blocked'].includes(mode)?1:0)
    s.dispose()
    assert.deepEqual(s.events,['hide'])
  }
})

test('late rejection cannot stop the new line, and skip completes once',async()=>{
  let reject
  const stopped=[]
  const s=run({clip:id=>({play:()=>id==='welcome'?new Promise((_,r)=>reject=r):Promise.resolve(),
    stop:()=>stopped.push(id)})},voiced)
  s.advance(first)
  reject(Error('blocked'))
  await Promise.resolve()
  assert.deepEqual(stopped,['welcome'])
  s.skip();s.skip();s.cancel()
  assert.deepEqual(stopped,['welcome','reply'])
  assert.deepEqual(s.events,['hide',{type:'skip',...request}])
})

test('GEN_11 leave and cancel grant nothing, skip and completion each grant once',()=>{
  for(const skip of [false,true]){
    let session
    const p=pilotObjective(pack,pilotLedger(),r=>{
      session=exchange(pack,r,{dispatch:p.dispatch,label:id=>id},()=>{},()=>{})
      return session.dispose
    })
    const enter={type:'enter',zone:'shop.pilot.entry'},interact={type:'interact',actor:'keeper.pilot'}
    assert.ok(p.dispatch(enter)&&p.dispatch(interact))
    const old=session
    p.dispatch({...enter,type:'leave'})
    assert.equal(old.skip(),false)
    assert.ok(p.dispatch(enter)&&p.dispatch(interact))
    session.cancel()
    assert.equal(p.state().reward,null)
    assert.ok(p.dispatch(interact))
    if(skip)session.skip()
    else {session.advance(first);session.advance(second)}
    assert.equal(p.state().reward,'pilot.greeted')
    assert.equal(session.skip(),false)
  }
})
