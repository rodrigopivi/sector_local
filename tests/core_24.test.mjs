// CORE_24 • The glow draws what Three's own does, and gains no listener per frame.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {chromium} from '../tools/chrome.mjs'

const SCENE=`
import * as T from 'three/webgpu'
import {pass} from 'three/tsl'
import {bloom as stock} from 'three/addons/tsl/display/BloomNode.js'
import {bloom as steady} from '/src/bloom.ts'
export async function run(kind){
  const renderer=new T.WebGPURenderer({antialias:false});renderer.setPixelRatio(1);renderer.setSize(320,200);document.body.append(renderer.domElement);await renderer.init()
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1.6,.1,50);camera.position.z=5
  for(let i=0;i<6;i++){const m=new T.Mesh(new T.BoxGeometry(.5,.9,.5),new T.MeshBasicMaterial({color:new T.Color().setHSL(i/6,.8,.5).multiplyScalar(i%2?4:.5)}));m.position.set(i-2.5,Math.sin(i),0);m.rotation.set(i,i*2,0);scene.add(m)}
  const post=new T.PostProcessing(renderer),world=pass(scene,camera,{samples:0}).getTextureNode('output'),glow=(kind==='stock'?stock:steady)(world,.6,.32,.8);post.outputNode=kind==='none'?world:world.add(glow)
  const targets=[glow._renderTargetBright,...glow._renderTargetsHorizontal,...glow._renderTargetsVertical]
  const listeners=()=>targets.reduce((n,t)=>n+(t.texture._listeners?.dispose?.length??0),0)
  const frames=async n=>{for(let i=0;i<n;i++){await post.renderAsync();await new Promise(requestAnimationFrame)}}
  const pixels=async()=>{await post.renderAsync();const c=document.createElement('canvas');c.width=renderer.domElement.width;c.height=renderer.domElement.height;const x=c.getContext('2d');x.drawImage(renderer.domElement,0,0);return [...x.getImageData(0,0,c.width,c.height).data]}
  await frames(5);const early=listeners();await frames(20);const late=listeners(),image=await pixels()
  renderer.setSize(400,250);await frames(5);const resized=listeners();await frames(20);const settled=listeners(),second=await pixels()
  return {backend:renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2',early,late,resized,settled,image,second}
}`
const server=await createServer({server:{port:0,host:'127.0.0.1',watch:null,hmr:false,ws:false,fs:{strict:false}},optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/CORE_24/test-cache',logLevel:'error',
  plugins:[{name:'glow-scene',resolveId:id=>id==='/glow-scene.js'?id:undefined,load:id=>id==='/glow-scene.js'?SCENE:undefined}]})
await server.listen();const base=server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
test.after(async()=>{await browser.close();await server.close()})
const worst=(a,b)=>{assert.equal(a.length,b.length);let m=0;for(let i=0;i<a.length;i++)m=Math.max(m,Math.abs(a[i]-b[i]));return m}

for(const gl of [false,true])test(`the glow matches Three's and holds its listeners on ${gl?'WebGL 2':'WebGPU'}`,{timeout:60000},async()=>{
  const draw=async kind=>{
    const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    if(gl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
    await page.route('**/blank',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel=icon href=data:,>'}));await page.goto(base+'blank')
    const r=await page.evaluate(k=>import('/glow-scene.js').then(m=>m.run(k)),kind);await page.close();assert.deepEqual(errors,[]);return r
  }
  const [none,stock,steady]=await Promise.all(['none','stock','steady'].map(draw))
  assert.equal(steady.backend,gl?'WebGL 2':'WebGPU')
  assert.ok(worst(none.image,stock.image)>20,'the scene shows a glow')
  assert.ok(worst(stock.image,steady.image)<=1,'same picture');assert.ok(worst(stock.second,steady.second)<=1,'same picture after a resize')
  assert.equal(steady.late,steady.early);assert.equal(steady.settled,steady.resized)
  // Three r180 also leaves a few on every resize. That is per resize, not per frame.
  assert.ok(steady.resized-steady.early<=steady.early,'a resize adds no more than one set')
  assert.ok(stock.late>stock.early,'Three has fixed this: src/bloom.ts can go')
  console.log(steady.backend,'stock',stock.early,stock.late,stock.resized,stock.settled,'ours',steady.early,steady.late,steady.resized,steady.settled,'worst pixel',worst(stock.image,steady.image),worst(stock.second,steady.second))
})
