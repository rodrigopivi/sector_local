import test from 'node:test'
import assert from 'node:assert/strict'
import {ambience,spatial} from '../src/ambience.ts'
import {createServer} from 'vite'
import {Mesh,MeshStandardNodeMaterial,Scene,Texture} from 'three/webgpu'

test('turning reverses source direction while distance alone sets level',()=>{
  const ear={x:1,z:5,rightX:1,rightZ:0,inside:false,rain:0}
  const east={x:17,z:5}
  const a=spatial(ear,east,16),b=spatial({...ear,rightX:-1},east,16)
  assert.ok(a.pan>0 && a.pan===-b.pan)
  assert.equal(a.level,.5)
  assert.equal(a.level,b.level)
  assert.deepEqual(spatial(ear,ear,16),{pan:0,level:1})
  assert.ok(spatial(ear,{x:100,z:5},16).level<.03)
})

test('rain sound follows the active shower and the shelter mask',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {createRain}=await server.ssrLoadModule('/src/rain.ts')
  const {cathedral}=await server.ssrLoadModule('/src/traversal.ts')
  const slab=new MeshStandardNodeMaterial({map:new Texture(),roughnessMap:new Texture(),normalMap:new Texture()})
  const weather=createRain(new Scene(),slab,new Mesh(undefined,slab),false)
  const inside=cathedral.world(0,-5)
  assert.equal(weather.audible(0,35),0)
  weather.enable(true,true)
  weather.animate(.1)
  const start=weather.audible(0,35)
  assert.ok(start>0 && start<.1)
  assert.ok(weather.audible(inside.x,inside.z)<start*.25)
  weather.enable(false)
  assert.equal(weather.audible(0,35),0)
})

test('prepare once, stay silent through visibility changes and retry gesture-only devices',t=>{
  const listeners={}
  const listen=(name,fn)=>{listeners[name]=fn}
  globalThis.window={addEventListener:listen}
  globalThis.document={hidden:false,addEventListener:listen}
  t.after(()=>{
    delete globalThis.window
    delete globalThis.document
    delete globalThis.AudioContext
  })
  for(const restricted of [false,true]){
    let attempts=0,resumes=0,suspends=0
    window.AudioContext=globalThis.AudioContext=class{
      state='running'
      constructor(){
        attempts++
        if(restricted && attempts===1)throw Error('gesture required')
      }
      async suspend(){suspends++;this.state='suspended'}
      async resume(){resumes++;this.state='running'}
    }
    const audio=ambience({x:0,z:0})
    assert.equal(attempts,1)
    assert.equal(suspends,restricted?0:1)
    audio.pause(true)
    audio.pause(false)
    listeners.visibilitychange()
    listeners.keydown({isTrusted:false})
    document.hidden=true
    listeners.pointerup({isTrusted:true})
    document.hidden=false
    assert.equal(attempts,1)
    assert.equal(resumes,0)
    listeners[restricted?'pointerup':'keydown']({isTrusted:true})
    assert.equal(attempts,restricted?2:1)
    assert.equal(resumes,1)
    audio.pause(true)
    assert.equal(suspends,restricted?1:2)
  }
})
