// Draws the church alone from the viewpoints of three photographs. Not the game's materials or light.
//   node tasks/evidence/DCC_16/look.mjs DIR
import {createServer} from 'node:http'
import {mkdirSync,writeFileSync} from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
const out=process.argv[2];mkdirSync(out,{recursive:true})
const entry=`
import {AmbientLight,Color,DirectionalLight,HemisphereLight,Mesh,MeshStandardMaterial,PCFSoftShadowMap,PerspectiveCamera,PlaneGeometry,Scene,WebGLRenderer} from 'three'
import {church} from './src/compania/church.ts'
const colour={wall:0xb9aea0,dressed:0xc4b7a4,field:0xa08f7a,wood:0x5a2c1a,iron:0x17181a,dark:0x0c0b0a,bell:0x5c6a58}
const scene=new Scene;scene.background=new Color(0x5b8fd0)
let triangles=0
for(const [finish,geometry] of church()){triangles+=geometry.getAttribute('position').count/3;const m=new Mesh(geometry,new MeshStandardMaterial({color:colour[finish],roughness:.95}));m.name=finish;m.castShadow=m.receiveShadow=true;scene.add(m)}
const ground=new Mesh(new PlaneGeometry(200,200),new MeshStandardMaterial({color:0x8d8880}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground)
scene.add(new HemisphereLight(0xcfe0ff,0x9a8a78,1.5))
const sun=new DirectionalLight(0xfff1dc,3.2);sun.position.set(26,42,30);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);sun.shadow.bias=-.0004;sun.shadow.normalBias=.02
Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,far:130});scene.add(sun)
const renderer=new WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.shadowMap.enabled=true;renderer.shadowMap.type=PCFSoftShadowMap;document.body.append(renderer.domElement)
window.triangles=triangles
window.draw=(w,h,fov,from,to,shift,left=0,rail=true)=>{scene.getObjectByName('iron').visible=rail;renderer.setSize(w,h);const c=new PerspectiveCamera(fov,w/h,.1,400)
  if(shift){c.aspect=w/shift;c.setViewOffset(w,shift,left,0,w,h)}
  c.position.set(...from);c.lookAt(...to);c.updateProjectionMatrix();renderer.render(scene,c)}`
const {outputFiles}=await build({stdin:{contents:entry,resolveDir:process.cwd(),loader:'js'},bundle:true,write:false,format:'esm',alias:{'three/webgpu':'three'},logLevel:'error'})
const server=createServer((q,r)=>{r.setHeader('content-type',q.url==='/a.js'?'text/javascript':'text/html');r.end(q.url==='/a.js'?outputFiles[0].text:'<body style="margin:0"><script type=module src=/a.js></script>')}).listen(0,'127.0.0.1')
await new Promise(r=>server.once('listening',r))
const browser=await chromium.launch({channel:'chrome'}),page=await browser.newPage({viewport:{width:1280,height:1706}})
page.on('pageerror',e=>{console.error(e.message);process.exitCode=1})
await page.goto('http://127.0.0.1:'+server.address().port);await page.waitForFunction('window.draw')
console.log('triangles',await page.evaluate('triangles'))
const deg=(size,distance)=>2*Math.atan(size/2/distance)*180/Math.PI
for(const [name,w,h,fov,from,to,shift,left,rail] of [
  ['front',1280,853,deg(1528/41,32),[0,1.6,32],[0,1.6,0],1528,65],
  ['portal',1280,1706,deg(2790/94.5,16),[0,1.6,16],[0,1.6,0],2790,0,false],
  ['corner',1280,857,48,[16.5,1.6,29],[-.6,7.2,0]],
  ['raking',1280,960,52,[9,1.6,19.5],[-1.5,6.2,0]],
]){await page.setViewportSize({width:w,height:h});await page.evaluate(a=>draw(...a),[w,h,fov,from,to,shift,left,rail]);writeFileSync(`${out}/${name}.jpg`,await page.screenshot({type:'jpeg',quality:88}))}
await browser.close();server.close()
