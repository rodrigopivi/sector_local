// CORE_26 • A pipeline that is still being prepared, or one failed frame, does not end the game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {chromium} from '../tools/chrome.mjs'

const SCENE=`
import * as T from 'three/webgpu'
import {pass} from 'three/tsl'
import {createRenderer,drawFrame} from '/src/renderer.ts'
export async function run(kind){
  const canvas=document.createElement('canvas');document.body.append(canvas)
  const renderer=await createRenderer(canvas),backend=renderer.backend;renderer.setPixelRatio(1);renderer.setSize(320,200)
  if(kind==='stock')delete backend.draw
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1.6,.1,50);camera.position.set(0,3,6);camera.lookAt(0,0,0)
  const sun=new T.DirectionalLight(0xffffff,3);sun.position.set(3,5,2);sun.castShadow=true;scene.add(sun,new T.AmbientLight(0xffffff,.4))
  const floor=new T.Mesh(new T.PlaneGeometry(8,8),new T.MeshStandardMaterial({color:0x88aa88}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
  const post=new T.PostProcessing(renderer);post.outputNode=pass(scene,camera)
  const draw=()=>drawFrame(renderer,camera,()=>post.render())
  const pixels=()=>{const c=document.createElement('canvas');c.width=320;c.height=200;const x=c.getContext('2d');x.drawImage(canvas,0,0);return [...x.getImageData(0,0,320,200).data]}
  draw()
  const box=new T.Mesh(new T.BoxGeometry(1.4,1.4,1.4),new T.MeshStandardMaterial({color:0xcc4422}));box.position.y=.7;box.castShadow=true;scene.add(box)
  const veil=new T.Mesh(new T.PlaneGeometry(2,1),new T.MeshBasicMaterial({color:0x3366ff,transparent:true,opacity:.5}));veil.position.set(1.5,1,1.5);scene.add(veil)
  const out={backend:backend.isWebGPUBackend?'WebGPU':'WebGL 2',error:'',failed:[]}
  // As the game does: prepare in the background for the live pass, and draw before that is over.
  const target=post.outputNode.renderTarget;renderer.setRenderTarget(target);const work=renderer.compileAsync(scene,camera);renderer.setRenderTarget(null)
  out.unfinished=window.__late??0;await new Promise(requestAnimationFrame)
  try{draw();out.early=pixels()}catch(e){out.error=e.message;return out}
  await work;await new Promise(requestAnimationFrame);draw();out.settled=pixels()
  // One failure inside a draw, then one around it.
  const tone=renderer.toneMapping,fail=async(arm,label)=>{await new Promise(requestAnimationFrame);arm();try{draw();out.failed.push(label+' did not fail')}catch(e){out.failed.push(e.message)};out.tone=renderer.toneMapping===tone&&renderer.getRenderTarget()===null;await new Promise(requestAnimationFrame);draw();out[label]=pixels()}
  await fail(()=>{const get=backend.get;let armed=true;backend.get=function(k){if(armed&&k.vertexProgram){armed=false;backend.get=get;throw Error('inside')}return get.call(this,k)}},'inside')
  await fail(()=>{box.onBeforeRender=()=>{box.onBeforeRender=()=>{};throw Error('around')}},'around')
  return out
}`
const server=await createServer({server:{port:0,host:'127.0.0.1',watch:null,hmr:false,ws:false,fs:{strict:false}},optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/CORE_26/test-cache',logLevel:'error',
  plugins:[{name:'draw-scene',resolveId:id=>id==='/draw-scene.js'?id:undefined,load:id=>id==='/draw-scene.js'?SCENE:undefined}]})
await server.listen();const base=server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
test.after(async()=>{await browser.close();await server.close()})
const worst=(a,b)=>{assert.equal(a.length,b.length);let m=0;for(let i=0;i<a.length;i++)m=Math.max(m,Math.abs(a[i]-b[i]));return m}
async function run(kind,gl=false){
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(gl=>{
    if(gl){Object.defineProperty(navigator,'gpu',{value:undefined});return}
    const make=GPUDevice.prototype.createRenderPipelineAsync;GPUDevice.prototype.createRenderPipelineAsync=function(d){window.__late=(window.__late??0)+1;return make.call(this,d).then(async p=>{await new Promise(r=>setTimeout(r,400));return p})}
  },gl)
  await page.route('**/blank',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><link rel=icon href=data:,>'}));await page.goto(base+'blank')
  const r=await page.evaluate(k=>import('/draw-scene.js').then(m=>m.run(k)),kind);await page.close();assert.deepEqual(errors,[]);return r
}

test('Three still stops on a pipeline that is being prepared',{timeout:60000},async()=>{
  const r=await run('stock');assert.equal(r.backend,'WebGPU');assert.ok(r.unfinished>0)
  assert.match(r.error,/GPURenderPipeline/,'Three has fixed this: finishDraws can go')
})
for(const gl of [false,true])test(`draws complete at once and recovers from a failed frame on ${gl?'WebGL 2':'WebGPU'}`,{timeout:60000},async()=>{
  const r=await run('ours',gl);assert.equal(r.backend,gl?'WebGL 2':'WebGPU');assert.equal(r.error,'')
  if(!gl)assert.ok(r.unfinished>0,'was drawn while being prepared')
  if(!gl)assert.ok(worst(r.early,r.settled)<=1,'nothing was missing')
  assert.ok(new Set(r.settled).size>20,'the scene shows');assert.deepEqual(r.failed,['inside','around']);assert.ok(r.tone,'state is back')
  assert.ok(worst(r.inside,r.settled)<=1);assert.ok(worst(r.around,r.settled)<=1)
})
test('asks for the next frame after an error, logs a repeat once and gives up gently',async()=>{
  const {keepDrawing}=await server.ssrLoadModule('/src/renderer.ts'),saved=globalThis.requestAnimationFrame,log=console.error,logged=[];let next,stopped=0,broken=false,drew=0
  globalThis.requestAnimationFrame=f=>{next=f;return 1};console.error=e=>logged.push(e.message)
  try{
    keepDrawing((ms,drawn)=>{if(broken)throw Error('lost');if(Math.round(ms/8)%2)return;drew++;drawn()},()=>stopped++)
    let ms=0;const play=n=>{for(let i=0;i<n;i++)next(ms+=8)}
    play(10);assert.equal(drew,5);broken=true;play(100);broken=false;play(4);assert.equal(drew,7);assert.equal(stopped,0);assert.equal(logged.length,1)
    broken=true;play(400);assert.equal(stopped,1,'told once');broken=false;play(2);assert.equal(drew,8,'still tries')
  }finally{globalThis.requestAnimationFrame=saved;console.error=log}
})
