// CORE_52 • The spray of the fountain is placed only when a camera draws it, and is then right in that same frame.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {PerspectiveCamera} from 'three/webgpu'
import {chromium} from '../tools/chrome.mjs'

const SCENE=`
import * as T from 'three/webgpu'
import {createRenderer} from '/src/renderer.ts'
import {fountainSpray} from '/src/fountainSpray.ts'
import {streams} from '/src/fountainModel.ts'
const jets=[1,2,3].flatMap(streams)
export async function run(turning){
  const canvas=document.createElement('canvas');document.body.append(canvas)
  const renderer=await createRenderer(canvas,true);renderer.setPixelRatio(1);renderer.setSize(480,360)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,4/3,.1,500),spray=fountainSpray(jets);scene.background=new T.Color(0x203040);scene.add(spray.root)
  const look=(x,z,u,v)=>{camera.position.set(x,2,z);camera.lookAt(u,3,v);camera.updateMatrixWorld()}
  const pixels=()=>{const c=document.createElement('canvas');c.width=480;c.height=360;const x=c.getContext('2d');x.drawImage(canvas,0,0);return [...x.getImageData(0,0,480,360).data]}
  const sums=[],hash=async a=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(a)))].slice(0,12).join()
  // Reference: the fountain is in view all the time. Turning: it is out of view, or far away, until the frame that is compared.
  look(0,8,0,0);renderer.render(scene,camera)
  for(const [at,away] of [[3.21,[0,8,0,20]],[7.77,[200,-65,0,0]],[7.79,[0,8,0,20]]]){
    if(turning)look(...away)
    for(let i=5;i>0;i--){spray.animate(at-i/60);renderer.render(scene,camera);await new Promise(requestAnimationFrame)}
    look(0,8,0,0);spray.animate(at);renderer.render(scene,camera);const p=pixels();sums.push([await hash(p),new Set(p).size])
  }
  // Only another camera sees it, as the mirror of the wet ground does.
  const target=new T.RenderTarget(240,180),mirror=new T.PerspectiveCamera(56,4/3,.1,500);mirror.position.set(0,-2,8);mirror.lookAt(0,3,0);mirror.updateMatrixWorld()
  if(turning)look(0,8,0,20)
  spray.animate(9.1);renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(null)
  sums.push([await hash(new Uint8Array((await renderer.readRenderTargetPixelsAsync(target,0,0,240,180)).buffer))])
  return {backend:renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2',sums}
}`
const server=await createServer({server:{port:0,host:'127.0.0.1',watch:null,hmr:false,ws:false,fs:{strict:false}},optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/CORE_52/test-cache',logLevel:'error',
  plugins:[{name:'draw-spray',resolveId:id=>id==='/draw-spray.js'?id:undefined,load:id=>id==='/draw-spray.js'?SCENE:undefined}]})
const {fountainSpray}=await server.ssrLoadModule('/src/fountainSpray.ts'),{streams}=await server.ssrLoadModule('/src/fountainModel.ts')
await server.listen();const base=server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
test.after(async()=>{await browser.close();await server.close()})

test('the drops wait while nobody draws them, and are placed once for each moment',()=>{
  const spray=fountainSpray([1,2,3].flatMap(streams)),[mist,ripples,veil]=spray.root.children,drops=mist.geometry.attributes.position
  const near=new PerspectiveCamera(),far=new PerspectiveCamera();near.position.set(0,2,8);far.position.set(190,2,-120);for(const c of [near,far])c.updateMatrixWorld()
  const draw=(mesh,camera)=>mesh.onBeforeRender(null,null,camera),count=()=>drops.version,first=drops.array.slice(),from=count()
  for(let i=0;i<100;i++)spray.animate(i/60)
  assert.equal(count(),from);assert.deepEqual(drops.array,first)
  draw(mist,far);assert.equal(count(),from,'houses hide it from streets this far')
  for(const mesh of [ripples,veil,mist,mist])draw(mesh,near)
  assert.equal(count(),from+1);assert.notDeepEqual(drops.array,first)
  spray.animate(99/60);draw(mist,near);assert.equal(count(),from+1,'time stands still')
  const above=far.clone();above.position.y=30;above.updateMatrixWorld();spray.animate(2);draw(mist,above);assert.equal(count(),from+2,'but not from above the roofs')
  spray.animate(0);draw(veil,near);assert.equal(count(),from+3);assert.deepEqual(drops.array,first,'the same time gives the same drops')
})

for(const webgl of [false,true])test(`the first frame after turning is the same as if it had always been in view, ${webgl?'WebGL 2':'WebGPU'}`,{timeout:60000},async()=>{
  const seen=[]
  for(const turning of [false,true]){
    const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
    if(webgl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    await page.route('**/blank',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel=icon href=data:,>'}));await page.goto(base+'blank')
    seen.push(await page.evaluate(t=>import('/draw-spray.js').then(m=>m.run(t)),turning));await page.close();assert.deepEqual(errors,[])
  }
  const [always,turned]=seen
  assert.equal(always.backend,webgl?'WebGL 2':'WebGPU');assert.deepEqual(turned,always)
  assert.equal(new Set(always.sums.map(s=>s[0])).size,4,'four different pictures');assert.ok(always.sums[0][1]>50,'the spray is in the picture')
})
