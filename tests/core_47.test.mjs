// CORE_47 • The city is smoothed in its own texture. A smoothed canvas under it changes no pixel, so the game does without.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {chromium} from '../tools/chrome.mjs'

const SCENE=`
import * as T from 'three/webgpu'
import {pass} from 'three/tsl'
import {createRenderer} from '/src/renderer.ts'
export async function run(smoothCanvas){
  const canvas=document.createElement('canvas');document.body.append(canvas)
  const renderer=await createRenderer(canvas,...smoothCanvas?[true]:[]);renderer.setPixelRatio(1);renderer.setSize(320,200)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1.6,.1,50);camera.position.set(0,3,6);camera.lookAt(0,0,0)
  scene.background=new T.Color(0xffffff)
  const box=new T.Mesh(new T.BoxGeometry(2,2,2),new T.MeshBasicMaterial({color:0}));box.rotation.set(.3,.5,.2);scene.add(box)
  const pixels=()=>{const c=document.createElement('canvas');c.width=320;c.height=200;const x=c.getContext('2d');x.drawImage(canvas,0,0);return [...x.getImageData(0,0,320,200).data]}
  const post=new T.PostProcessing(renderer);post.outputNode=pass(scene,camera,{samples:4})
  post.render();const city=pixels()
  await new Promise(requestAnimationFrame)
  renderer.render(scene,camera)
  return {backend:renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2',samples:renderer.samples,city,direct:pixels()}
}`
const server=await createServer({server:{port:0,host:'127.0.0.1',watch:null,hmr:false,ws:false,fs:{strict:false}},optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/CORE_47/test-cache',logLevel:'error',
  plugins:[{name:'draw-scene',resolveId:id=>id==='/draw-scene.js'?id:undefined,load:id=>id==='/draw-scene.js'?SCENE:undefined}]})
await server.listen();const base=server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
test.after(async()=>{await browser.close();await server.close()})
async function run(smooth,gl){
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
  if(gl)await page.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await page.route('**/blank',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel=icon href=data:,>'}));await page.goto(base+'blank')
  const r=await page.evaluate(s=>import('/draw-scene.js').then(m=>m.run(s)),smooth);await page.close();assert.deepEqual(errors,[]);return r
}
const greys=l=>new Set(l).size

for(const gl of [false,true])test(`the picture is the same without a smoothed canvas on ${gl?'WebGL 2':'WebGPU'}`,{timeout:60000},async()=>{
  const game=await run(false,gl),studio=await run(true,gl)
  assert.equal(game.backend,gl?'WebGL 2':'WebGPU');assert.equal(game.samples,0,'the game does not smooth its canvas');assert.equal(studio.samples,4)
  assert.ok(greys(game.city)>3,'the edges of the city are smooth');assert.deepEqual(game.city,studio.city)
  assert.equal(greys(game.direct),3,'straight to the canvas the edges are hard: black, white and the full alpha');assert.ok(greys(studio.direct)>3,'and a studio page can ask for smooth ones')
})
