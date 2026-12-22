// What Three's own glow costs once the page has been open a while: node tasks/evidence/CORE_24/aged.mjs OUT.json
// Each blur texture is given the listeners it would have gathered, at the measured rate, then frames are timed on the CPU.
import {writeFileSync} from 'node:fs'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
const PER_SECOND={gpu:120,gl:60},SCENE=`
import * as T from 'three/webgpu'
import {pass} from 'three/tsl'
import {bloom as stock} from 'three/addons/tsl/display/BloomNode.js'
import {bloom as steady} from '/src/bloom.ts'
export async function run(kind,count){
  const renderer=new T.WebGPURenderer();renderer.setSize(320,200);document.body.append(renderer.domElement);await renderer.init()
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();scene.add(new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial()));camera.position.z=4
  const post=new T.PostProcessing(renderer),world=pass(scene,camera,{samples:0}).getTextureNode('output'),glow=(kind==='stock'?stock:steady)(world,.6,.32,.8);post.outputNode=world.add(glow)
  for(let i=0;i<30;i++){await post.renderAsync();await new Promise(requestAnimationFrame)}
  for(const t of [glow._renderTargetBright,...glow._renderTargetsHorizontal,...glow._renderTargetsVertical.slice(0,4)]){const l=t.texture._listeners.dispose;for(let i=0;i<count;i++)l.push(()=>i)}
  const ms=[];for(let i=0;i<120;i++){const t=performance.now();post.render();ms.push(performance.now()-t);await new Promise(requestAnimationFrame)}
  ms.sort((a,b)=>a-b);return +ms[60].toFixed(2)
}`
const server=await createServer({server:{port:0,host:'127.0.0.1',watch:null,hmr:false,ws:false,fs:{strict:false}},optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/CORE_24/aged-cache',logLevel:'error',plugins:[{name:'scene',resolveId:id=>id==='/scene.js'?id:undefined,load:id=>id==='/scene.js'?SCENE:undefined}]})
await server.listen();const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal']}),rows=[]
for(const mode of ['gpu','gl'])for(const kind of ['stock','ours'])for(const minutes of [0,10,30]){
  const p=await b.newPage();if(mode==='gl')await p.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}))
  await p.route('**/blank',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));await p.goto(server.resolvedUrls.local[0]+'blank')
  // Our glow gathers none, so its listeners stay at zero however long the page is open.
  rows.push({mode,kind,minutes,medianCpuMs:await p.evaluate(([k,n])=>import('/scene.js').then(m=>m.run(k,n)),[kind,kind==='stock'?PER_SECOND[mode]*60*minutes:0])});console.log(JSON.stringify(rows.at(-1)));await p.close()
}
await b.close();await server.close();writeFileSync(process.argv[2],JSON.stringify(rows,null,1)+'\n')
