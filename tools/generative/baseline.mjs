// GEN_02 • Pin the integrated Mercaderes reference outputs.
//
//   node tools/generative/baseline.mjs probe [root]                  JSON on stdout
//   node tools/generative/baseline.mjs views <tag> <gpu|gl> [root]   dawn, dusk, rainy night
//   node tools/generative/baseline.mjs timing <tag> <gpu|gl> [root]  cold, direct, repeat, route
//
// Run from the repository root. [root] is the checkout under test (default
// "."). Browser output goes to tasks/evidence/GEN_02/ and Vite caches to
// qa-output/GEN_02/, both relative to the working directory. The game is
// read only: nothing here edits a source file, and the timing transforms
// (taken from tasks/evidence/CORE_17/start.mjs) live in the dev server only.
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

export const PILOT={block:1,side:'north',start:116.6,end:129}
// Follow camera (src/follow.ts): 3.5 m walking boom, 4.6 m riding, pitch −0.15.
const BOOM={walk:3.5,ride:4.6,pitch:-.15}
// OTS study for shot.keeper: the player stands this far from the keeper,
// the camera sits behind and to the right of the player's shoulder.
const OTS={stand:1.3,back:.9,right:.42,height:1.62,fov:57}
const digest=data=>createHash('sha256').update(data).digest('hex')
const json=value=>JSON.stringify(value,(k,v)=>v===Infinity?'inf':v===-Infinity?'-inf':v)
const round=(v,n=3)=>Math.round(v*10**n)/10**n
const optimizeDeps={noDiscovery:true,include:['three/webgpu','three/tsl',...[
  'csm/CSMShadowNode','geometries/RoundedBoxGeometry','loaders/HDRLoader',
  'loaders/KTX2Loader','tsl/display/BloomNode','tsl/display/GTAONode',
  'utils/BufferGeometryUtils'].map(path=>'three/addons/'+path+'.js')]}

/** Contract transform (content/schema/README.md): forward is −Z at yaw 0. */
export function place(parent,local){
  const c=Math.cos(parent.yaw),s=Math.sin(parent.yaw)
  let yaw=parent.yaw+local.yaw
  while(yaw>Math.PI)yaw-=2*Math.PI
  while(yaw<-Math.PI)yaw+=2*Math.PI
  return {x:parent.x+c*local.x+s*local.z,z:parent.z-s*local.x+c*local.z,yaw}
}
/** Resolve every anchor of a pack, parent first, sampling ground once. */
export function resolveAnchors(pack,floor,overrides={}){
  const anchors=new Map(pack.catalog.anchors.map(a=>[a.id,{...a,...overrides[a.id]}]))
  const records=new Map(pack.records.map(r=>[r.id,r]))
  const done=new Map()
  function get(id,trail=[]){
    if(done.has(id))return done.get(id)
    if(trail.includes(id))throw new Error('Anchor cycle '+[...trail,id].join(' → '))
    const a=anchors.get(id)
    if(!a)throw new Error('Unknown anchor '+id)
    let p,base=0
    if(a.frame==='world')p={x:a.x,z:a.z,yaw:a.yaw}
    else{
      const owner=records.get(a.owner)
      if(!owner?.anchor)throw new Error('Unknown owner '+a.owner)
      const parent=get(owner.anchor,[...trail,id])
      p=place(parent,a)
      base=parent.y
    }
    const ground=a.ground==='sample'?floor(p.x,p.z):undefined
    const y=a.ground==='sample'?(ground??NaN)+a.y:base+a.y
    const out={id,...p,y,ground:ground??null,clearanceM:a.clearanceM}
    done.set(id,out)
    return out
  }
  for(const id of anchors.keys())get(id)
  return done
}
/** Signed horizontal distance from a point to a collision block (negative inside). */
export function blockDistance(b,x,z){
  const dx=x-b.x,dz=z-b.z
  const u=Math.abs(dx*b.c-dz*b.s)-b.w,v=Math.abs(dx*b.s+dz*b.c)-b.d
  return u>0||v>0?Math.hypot(Math.max(u,0),Math.max(v,0)):Math.max(u,v)
}
function segmentDistance([ax,az],[bx,bz],x,z){
  const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)))
  return Math.hypot(x-ax-t*dx,z-az-t*dz)
}

async function ssr(root){
  const {createServer}=await import('vite')
  return createServer({root,server:{middlewareMode:true,watch:null,hmr:false,ws:false},
    optimizeDeps:{noDiscovery:true},logLevel:'silent',
    cacheDir:resolve('qa-output/GEN_02/.vite-probe')})
}

/** Exact outputs and placement evidence for one checkout. */
export async function reference(root='.'){
  const server=await ssr(root)
  try{
    const load=path=>server.ssrLoadModule(path)
    const {parcels}=await load('/src/mercaderes/frontages.ts')
    const {marketBuildings}=await load('/src/mercaderes/build.ts')
    const {collisionLayout}=await load('/src/traversal.ts')
    const {portalDimensions}=await load('/src/portalStairs.ts')
    const {marketFloor,seats,lamps,tubs,market}=await load('/src/mercaderes/route.ts')
    const {marketRoutes,shoppers}=await load('/src/mercaderes/life.ts')
    const {BIKE}=await load('/src/vehicles/parking.ts')
    const {clearance}=await load('/src/follow.ts')
    const {MeshStandardMaterial,Texture}=await load('three/webgpu')
    const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})

    function snapshot(){
      const {group,lights}=marketBuildings(stone)
      const meshes=[]
      group.traverse(o=>{
        if(!o.isMesh)return
        const {attributes,index}=o.geometry,buffers={}
        for(const [key,attr] of Object.entries({...attributes,index})){
          if(!attr)continue
          const a=attr.array,bytes=Buffer.from(a.buffer,a.byteOffset,a.byteLength)
          buffers[key]={type:a.constructor.name,size:attr.itemSize,normalized:attr.normalized,bytes:bytes.length,sha256:digest(bytes)}
        }
        meshes.push({name:o.name,material:o.material.type,vertices:attributes.position.count,
          triangles:(index?index.count:attributes.position.count)/3,buffers})
      })
      const {blocks}=collisionLayout(portalDimensions.bays,portalDimensions.floor)
      return {
        parcels:{count:parcels.length,bytes:Buffer.byteLength(JSON.stringify(parcels)),sha256:digest(JSON.stringify(parcels))},
        meshes,
        bufferBytes:meshes.flatMap(m=>Object.values(m.buffers)).reduce((n,b)=>n+b.bytes,0),
        triangles:meshes.reduce((n,m)=>n+m.triangles,0),
        lights:{count:lights.length,sha256:digest(json(lights))},
        collisions:{count:blocks.length,sha256:digest(json(blocks))},
        blocks,lightList:lights,
      }
    }
    const strip=({blocks,lightList,...rest})=>rest
    const lot=parcels.find(p=>p.style==='display' && p.block===PILOT.block && p.side===PILOT.side)
    if(!lot || lot.start!==PILOT.start || lot.end!==PILOT.end)throw new Error('The pilot lot moved: review GEN_02 before using this reference')
    const original=snapshot(),again=snapshot()
    const repeat=json(strip(original))===json(strip(again))

    // Known seed-change control: only the pilot's display seed changes.
    const source=json(parcels),seed0=lot.seed
    let control
    try{
      lot.seed+=1
      const changed=snapshot()
      control={field:`parcels[${parcels.indexOf(lot)}].seed`,from:seed0,to:lot.seed,
        parcelsChanged:changed.parcels.sha256!==original.parcels.sha256,
        meshesChanged:changed.meshes.map((m,i)=>({name:m.name,index:i,
          buffers:Object.keys(m.buffers).filter(k=>m.buffers[k].sha256!==original.meshes[i].buffers[k]?.sha256),
          triangles:m.triangles-original.meshes[i].triangles})).filter(m=>m.buffers.length),
        lightsChanged:changed.lights.sha256!==original.lights.sha256,
        collisionsChanged:changed.collisions.sha256!==original.collisions.sha256}
    }finally{
      lot.seed=seed0
    }
    const restored=json(parcels)===source && json(strip(snapshot()))===json(strip(original))

    // Ground and placement around the pilot lot, in its own façade frame:
    // u east along the elevation, v out towards the street (frontages.ts).
    const {x,z,nx,nz,width,seed}=lot
    const toWorld=(u,v)=>({x:x+u*nz+v*nx,z:z-u*nx+v*nz})
    const toFace=(px,pz)=>({u:(px-x)*nz-(pz-z)*nx,v:(px-x)*nx+(pz-z)*nz})
    const n=Math.max(2,Math.round(width/4.1)),pitch=width/n,entry=Math.floor(n/2)
    const bays=Array.from({length:n},(_,i)=>{
      const u=(i+.5)*pitch-width/2,d=i===entry?2.2:pitch-.72
      return {bay:i,kind:i===entry?'door':'window',u:round(u),from:round(u-d/2),to:round(u+d/2),lit:i===entry?null:(seed+i)%3!==0}
    })
    const door=bays[entry]
    const grid=[]
    for(let u=-width/2;u<=width/2+1e-9;u+=.5)for(let v=0;v<=7.0001;v+=.5){
      const p=toWorld(u,v);grid.push(marketFloor(p.x,p.z)??null)
    }
    const heights=grid.filter(h=>h!==null)
    const floor={samples:grid.length,onFloor:heights.length,min:round(Math.min(...heights),4),max:round(Math.max(...heights),4),sha256:digest(json(grid))}
    const section=market.section(x)
    const solids=original.blocks
    const furnishings=[...seats.map(p=>({...p,kind:'bench'})),...lamps.map(p=>({...p,kind:'lamp'})),...tubs.map(p=>({...p,kind:'tub'}))]
    const routes=Object.entries(marketRoutes).map(([name,r])=>({name,points:r.points,side:r.maxSide??0}))

    function survey(p,{radius=0,footprint}={}){
      const f=toFace(p.x,p.z)
      const outline=footprint??[[p.x,p.z]]
      const near=(fn)=>Math.min(...outline.map(([a,b])=>fn(a,b)))
      const solid=near((a,b)=>Math.min(...solids.map(s=>blockDistance(s,a,b))))
      const nearestFurniture=furnishings.map(q=>({kind:q.kind,x:q.x,d:near((a,b)=>blockDistance({x:q.x,z:q.z,c:1,s:0,w:q.width/2,d:q.depth/2},a,b))}))
        .sort((a,b)=>a.d-b.d)[0]
      const shopper=Math.min(...shoppers.map(s=>near((a,b)=>Math.hypot(a-s.x,b-s.z))))
      const route=routes.map(r=>({name:r.name,d:near((a,b)=>Math.min(...r.points.slice(1).map((q,i)=>segmentDistance(r.points[i],q,a,b))))-r.side}))
        .sort((a,b)=>a.d-b.d)[0]
      const light=original.lightList.map(l=>Math.hypot(l.x-p.x,l.z-p.z)).sort((a,b)=>a-b)[0]
      // Door apron: the opening and one metre in front of it.
      const apron=near((a,b)=>{const q=toFace(a,b);return Math.hypot(Math.max(door.from-q.u,0,q.u-door.to),Math.max(q.v-1,0))})
      // The strip drain (build.ts): a dark 13 cm channel centred 2.2 m out.
      const drain=near((a,b)=>{const q=toFace(a,b),lo=2.2-.065,hi=2.2+.065;return q.v<lo?lo-q.v:q.v>hi?q.v-hi:-Math.min(q.v-lo,hi-q.v)})
      const floorY=marketFloor(p.x,p.z)
      return {x:round(p.x),y:round(p.y??floorY??NaN),z:round(p.z),yaw:p.yaw===undefined?undefined:round(p.yaw,4),
        u:round(f.u),v:round(f.v),ground:floorY===undefined?null:round(floorY,4),walkable:floorY!==undefined,
        inClearStrip:f.v>=0 && f.v<=2.2,
        clearance:{solid:round(solid-radius),furniture:{kind:nearestFurniture.kind,x:nearestFurniture.x,d:round(nearestFurniture.d-radius)},
          doorApron:round(apron-radius),drain:round(drain-radius),shopper:round(shopper-radius),route:{name:route.name,d:round(route.d-radius)},nearestLight:round(light)}}
    }
    // The bicycle as parked, oriented and measured like src/vehicles/parking.ts.
    function bike(p,yaw){
      const half=BIKE.halfWidth,len=BIKE.wheelbase/2+BIKE.wheelRadius,f={x:-Math.sin(yaw),z:-Math.cos(yaw)},r={x:Math.cos(yaw),z:-Math.sin(yaw)}
      const outline=[]
      for(let i=0;i<=8;i++)for(const s of [-1,1]){
        const t=-len+2*len*i/8
        outline.push([p.x+f.x*t+r.x*s*half,p.z+f.z*t+r.z*s*half])
      }
      for(let i=1;i<4;i++)for(const s of [-1,1]){const q=-half+2*half*i/4;outline.push([p.x+f.x*s*len+r.x*q,p.z+f.z*s*len+r.z*q])}
      return {footprint:outline,yaw}
    }
    function camera(keeper,gaze){
      // The player faces the keeper from the street; the shot looks back past their right shoulder.
      const out={x:-Math.sin(keeper.yaw),z:-Math.cos(keeper.yaw)}
      const player={x:keeper.x+out.x*OTS.stand,z:keeper.z+out.z*OTS.stand}
      const right={x:out.z,z:-out.x}
      const eye={x:player.x+out.x*OTS.back+right.x*OTS.right,z:player.z+out.z*OTS.back+right.z*OTS.right}
      const y=(marketFloor(eye.x,eye.z)??0)+OTS.height
      let blocked=0
      for(let i=1;i<20;i++){
        const t=i/20,px=eye.x+(gaze.x-eye.x)*t,pz=eye.z+(gaze.z-eye.z)*t,py=y+(gaze.y-y)*t
        if(solids.some(s=>s.top>py && blockDistance(s,px,pz)<0))blocked++
      }
      // The real follow camera boom behind the player, walking and riding.
      const feet={x:player.x,y:marketFloor(player.x,player.z)??0,z:player.z}
      const facing={x:-out.x,z:-out.z}
      const boom=Object.fromEntries(Object.entries({walk:BOOM.walk,ride:BOOM.ride}).map(([k,d])=>
        [k,round(clearance(feet,-facing.x,-facing.z,d*Math.cos(BOOM.pitch),feet.y+.94,solids))]))
      return {player:{x:round(player.x),z:round(player.z)},eye:{x:round(eye.x),y:round(y),z:round(eye.z)},
        target:{x:round(gaze.x),y:round(gaze.y),z:round(gaze.z)},fov:OTS.fov,
        distance:round(Math.hypot(gaze.x-eye.x,gaze.y-y,gaze.z-eye.z)),sightBlockedSamples:blocked,
        solid:round(Math.min(...solids.map(s=>blockDistance(s,eye.x,eye.z)))),followBoom:boom}
    }

    // The frozen GEN_01 fixture, or GEN_02's byte-identical copy (git blob
    // 06c96ea) in a checkout that predates it.
    const fixture=[resolve(root,'content/fixtures/gen01/mercaderes.json'),resolve(root,'tasks/evidence/GEN_02/mercaderes.fixture.json')]
      .find(path=>{try{readFileSync(path);return true}catch{return false}})
    if(!fixture)throw new Error('No Mercaderes fixture')
    const text=readFileSync(fixture,'utf8'),pack=JSON.parse(text)
    const facing=Math.atan2(-nx,-nz)
    function study(name,overrides){
      const a=resolveAnchors(pack,marketFloor,overrides)
      const get=id=>a.get(id)
      const keeper=get('shop.pilot.counter'),stand=get('shop.pilot.stand'),entry=get('shop.pilot.entry'),gaze=get('keeper.pilot.gaze')
      // Parked along the façade, facing east, like the plaza kerbside rows.
      const bikeYaw=Math.atan2(Math.sin(stand.yaw+Math.PI/2),Math.cos(stand.yaw+Math.PI/2))
      const b=bike(stand,bikeYaw)
      const s=survey(stand,b)
      return {name,
        anchors:{
          'market.north.pilot':survey(get('market.north.pilot')),
          'shop.pilot.entry':survey(entry),
          'shop.pilot.counter':survey(keeper,{radius:.32}),
          'shop.pilot.stand':{...s,bike:{yaw:round(bikeYaw,4),length:round(2*(BIKE.wheelbase/2+BIKE.wheelRadius)),width:2*BIKE.halfWidth,
            fromKeeper:round(Math.min(...b.footprint.map(([p,q])=>Math.hypot(p-keeper.x,q-keeper.z)))-.32),
            fromEntry:round(Math.min(...b.footprint.map(([p,q])=>Math.hypot(p-entry.x,q-entry.z))))}},
          'keeper.pilot.gaze':{x:round(gaze.x),y:round(gaze.y),z:round(gaze.z)},
        },
        shot:camera(keeper,gaze)}
    }
    const authored=study('fixture as frozen (yaw 0)',{})
    const turned=study('fixture with street-facing yaw',{'market.north.pilot':{yaw:round(facing,4)}})
    const proposed=study('proposed',{
      'market.north.pilot':{yaw:round(facing,4)},
      'shop.pilot.counter':{z:-.95},
      'shop.pilot.stand':{x:-3.1,z:-2.9},
    })
    const local=(dx,dz)=>({u:-dx,v:-dz})
    return {
      revision:git(root,['rev-parse','HEAD']),
      fixture:{path:fixture.slice(resolve(root).length+1),sha256:digest(text)},
      tree:{src:git(root,['rev-parse','HEAD:src']),content:git(root,['rev-parse','HEAD:content'])},
      node:process.version,
      reference:strip(original),
      repeatable:{sameProcess:repeat,afterControl:restored},
      seedControl:control,
      pilot:{parcel:lot,face:{facingYaw:round(facing,4),lights:original.lightList.filter(l=>Math.hypot(l.x-x,l.z-z)<8).map(l=>({x:round(l.x),z:round(l.z),...(({u,v})=>({u:round(u),v:round(v)}))(toFace(l.x,l.z))}))},
        bays,section:{axisZ:round(section.z),north:round(section.north),south:round(section.south),y:round(section.y,4),clearStrip:[0,2.2],furnitureLine:2.99},
        floor,frame:'local x = −u (west), local z = −v at the street-facing yaw',localToFace:local(1,0)},
      studies:[authored,turned,proposed],
    }
  }finally{
    await server.close()
  }
}
function git(root,args){
  try{return execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim()}catch{return null}
}

// Browser runs ----------------------------------------------------------

function instrument(fallback){
  if(fallback)Object.defineProperty(navigator,'gpu',{value:undefined})
  let n=33;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
  let draws=0
  for(const proto of [globalThis.GPURenderPassEncoder?.prototype,WebGL2RenderingContext.prototype]){
    if(!proto)continue
    for(const key of ['draw','drawIndexed','drawIndirect','drawIndexedIndirect','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
      const fn=proto[key];if(fn)proto[key]=function(...a){draws++;return fn.apply(this,a)}
    }
  }
  const raf=window.requestAnimationFrame.bind(window)
  window.qaFrames=[];window.gaps=[]
  window.requestAnimationFrame=cb=>raf(t=>{const s=performance.now(),b=draws;cb(t);window.gaps.push(performance.now());if(draws>b)window.qaFrames.push([t,draws-b,performance.now()-s])})
}
const median=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[s.length>>1]:null}
const p95=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[Math.min(s.length-1,Math.floor(s.length*.95))]:null}
function frameStats(frames){
  const gaps=frames.slice(1).map((f,i)=>f[0]-frames[i][0])
  return {frames:frames.length,frameMedianMs:round(median(gaps),1),frameP95Ms:round(p95(gaps),1),
    frameMaxMs:gaps.length?round(Math.max(...gaps),1):null,drawsMedian:median(frames.map(f=>f[1])),
    cpuMedianMs:round(median(frames.map(f=>f[2])),1),cpuP95Ms:round(p95(frames.map(f=>f[2])),1)}
}
// CORE_17 marks: activation stages and the first post-processing render with Caminante.
const timingPlugin={name:'gen02-timing',enforce:'pre',transform(code,id){
  if(id.endsWith('/src/main.ts')||id.endsWith('/src/cities/arequipa/start.ts')){
    return code.replace('  const quality=params',`
    if(params.has('early'))
    requestAnimationFrame(()=>document.querySelector('.walk-toggle').click())
    const quality=params`).replace('const audio=ambience','window.sceneRoot=scene;const audio=ambience')
  }
  if(id.endsWith('/src/walk.ts'))return code
    .replace('function toggleWalk(){','function toggleWalk(){const mark=k=>window.times[k]=performance.now();window.times={};mark("start")')
    .replace('\n    refresh()','\n    refresh();mark("render")')
  if(id.endsWith('/src/lighting.ts'))return code.replace('    post.render()',`
    post.render()
    window.firstScene??=performance.now()
    if(window.times && !window.times.draw && scene.children.some(c=>c.name==='Caminante'))window.times.draw=performance.now()`)
}}
async function serve(root,tag,plugins=[]){
  const {createServer}=await import('vite')
  const dev=await createServer({root,plugins,optimizeDeps,cacheDir:resolve('qa-output/GEN_02/.vite-'+tag),
    server:{host:'127.0.0.1',port:0,hmr:false},logLevel:'error'})
  await dev.listen()
  return dev
}
async function launch(){
  const {chromium}=await import('playwright-core')
  return chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
}
async function open(browser,url,backend,errors){
  const p=await browser.newPage({viewport:{width:960,height:600}})
  await p.addInitScript(instrument,backend==='gl')
  p.on('pageerror',e=>errors.push(String(e).slice(0,500)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
  await p.goto(url)
  return p
}
const ready=p=>p.waitForFunction(()=>document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:180000})
async function hardware(p){
  return p.evaluate(async()=>{
    const gl=document.createElement('canvas').getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info')
    const adapter=await navigator.gpu?.requestAdapter?.().catch(()=>null)
    return {userAgent:navigator.userAgent,webgl:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,
      webgpu:adapter?{vendor:adapter.info?.vendor,architecture:adapter.info?.architecture,fallback:adapter.info?.isFallbackAdapter??null}:null}
  })
}

/** Matched pilot poses, plus the ENV_56 "first" study of block one north. */
export async function poses(root='.'){
  const data=await reference(root)
  const server=await ssr(root)
  try{
    const {mercaderes}=await server.ssrLoadModule('/src/mercaderes/layout.ts')
    const {marketFloor}=await server.ssrLoadModule('/src/mercaderes/route.ts')
    const map=mercaderes()
    const {x,z,nx,nz}=data.pilot.parcel
    const at=(u,v,y)=>{const px=x+u*nz+v*nx,pz=z-u*nx+v*nz;return [round(px),round((marketFloor(px,pz)??0)+y),round(pz)]}
    const first=(()=>{const s=map.section(133).z;return [128,1.59,s+3.1,133,4,s-4,78]})()
    const proposed=data.studies[2],shot=proposed.shot
    const stand=proposed.anchors['shop.pilot.stand']
    return {
      'env56-first':first,
      'pilot-front':[...at(0,6.2,1.6),...at(0,0,1.9),62],
      'pilot-approach':[...at(-13,3.4,1.6),...at(1,.4,1.5),60],
      'pilot-ots':[shot.eye.x,shot.eye.y,shot.eye.z,shot.target.x,shot.target.y,shot.target.z,shot.fov],
      'pilot-stand':[...at(stand.u+4.5,stand.v+2.6,1.5),...at(stand.u,stand.v,.6),55],
    }
  }finally{await server.close()}
}

async function views(tag,backend,root){
  const dir='tasks/evidence/GEN_02/views/'
  mkdirSync(dir,{recursive:true})
  const list=await poses(root)
  const dev=await serve(root,tag)
  const browser=await launch()
  const report={tag,backend,revision:git(root,['rev-parse','HEAD']),viewport:'960x600',seed:33,quality:'low',poses:list,errors:[]}
  try{
    // A fresh page per phase: rain reflections depend on what ran before (ENV_58).
    for(const [phase,label] of [[0,'dawn'],[2,'dusk'],[4,'rain']]){
      const p=await open(browser,dev.resolvedUrls.local[0]+'?quality=low',backend,report.errors)
      await p.waitForFunction(()=>window.__camera && window.qaFrames.length>4,null,{timeout:180000})
      await ready(p)
      report.backendName??=await p.locator('canvas').getAttribute('data-backend')
      report.hardware??=await hardware(p)
      await p.evaluate(()=>{window.__residentsLive=true})
      await p.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
      await p.locator('.lighting button').nth(phase).click({force:true})
      await p.waitForFunction(i=>+document.querySelector('.lighting').dataset.phase===i,phase,{timeout:60000})
      if(phase===4){
        await p.locator('.weather').click({force:true})
        await p.waitForSelector('.weather[aria-pressed=true]',{timeout:60000})
        await p.waitForTimeout(2500)
      }
      for(const [name,v] of Object.entries(list)){
        await p.evaluate(v=>{const c=window.__camera;c.position.set(...v.slice(0,3));c.lookAt(...v.slice(3,6));c.fov=v[6];c.updateProjectionMatrix();c.updateMatrixWorld();window.dispatchEvent(new Event('resize'))},v)
        await p.waitForTimeout(250)
        await p.evaluate(()=>{window.qaFrames=[]})
        await p.waitForTimeout(500)
        const perf=await p.evaluate(()=>window.__aqpDebug.perf())
        const key=label+'-'+name
        report[key]={...frameStats(await p.evaluate(()=>window.qaFrames)),triangles:perf.triangles,calls:perf.calls??null}
        await p.screenshot({path:`${dir}${tag}-${key}.jpg`,quality:76})
        console.log(tag,key,report[key].drawsMedian,report[key].frameMedianMs)
      }
      await p.close()
    }
  }finally{await browser.close();await dev.close()}
  writeFileSync(dir+tag+'.json',JSON.stringify(report,null,1)+'\n')
}

async function timing(tag,backend,root,runs=3){
  const dir='tasks/evidence/GEN_02/timing/'
  mkdirSync(dir,{recursive:true})
  const data=await reference(root)
  const {x,z,nx,nz}=data.pilot.parcel
  const entry=data.studies[2].anchors['shop.pilot.entry']
  const dev=await serve(root,tag,[timingPlugin])
  const report={tag,backend,revision:git(root,['rev-parse','HEAD']),viewport:'960x600',seed:33,quality:'low',runs:[],errors:[]}
  const activation=p=>p.evaluate(()=>{
    const {draw,start,render}=window.times
    const gaps=window.gaps.slice(1).map((t,i)=>t>start&&t<draw+450?t-window.gaps[i]:0)
    return {firstScene:window.firstScene,toDraw:draw-start,navigationToDraw:draw,setup:render-start,peakGap:Math.max(...gaps)}
  })
  try{
    for(let run=0;run<runs;run++){
      const out={run}
      // Cold entry: a fresh browser, walking requested on the first frame after setup.
      for(const mode of ['early','direct']){
        const browser=await launch()
        try{
          const p=await open(browser,dev.resolvedUrls.local[0]+'?quality=low&walkAudit&'+(mode==='direct'?'play':'early'),backend,report.errors)
          await p.waitForFunction(()=>window.times?.draw,null,{timeout:180000})
          report.backendName??=await p.locator('canvas').getAttribute('data-backend')
          report.hardware??=await hardware(p)
          await p.waitForTimeout(500)
          out[mode]=await activation(p)
          if(mode==='direct'){
            await ready(p)
            await p.waitForTimeout(600)
            // Repeat: leave and re-enter walking on the same page.
            const toggle=p.locator('.walk-toggle')
            await toggle.click()
            await p.waitForTimeout(500)
            await p.evaluate(()=>{window.gaps=window.gaps.slice(-2)})
            await toggle.click()
            await p.waitForTimeout(500)
            out.repeat=await activation(p)
            // Route: from the Mercaderes seam into the pilot frontage, twice.
            out.route=[]
            for(let leg=0;leg<2;leg++){
              const startX=80
              const r=await p.evaluate(async([sx,ex,ez])=>{
                const {walkHook}=await import('/src/debug/hooks.ts')
                const {market}=await import('/src/mercaderes/route.ts')
                const sz=market.section(sx).z
                const yaw=Math.atan2(-(ex-sx),-(ez-sz))
                const placed=walkHook().place(sx,sz,yaw)
                return {placed,yaw,start:[sx,sz]}
              },[startX,entry.x,entry.z])
              await p.waitForTimeout(400)
              await p.evaluate(()=>{window.qaFrames=[];window.routeStart=performance.now()})
              await p.keyboard.down('w')
              const reached=await p.waitForFunction(([ex,ez])=>{
                const s=window.__aqpDebug.state().player
                return s && Math.hypot(s.x-ex,s.z-ez)<1.6 ? {x:s.x,z:s.z,t:performance.now()-window.routeStart} : false
              },[entry.x,entry.z],{timeout:30000,polling:'raf'}).then(h=>h.jsonValue()).catch(()=>null)
              await p.keyboard.up('w')
              const where=await p.evaluate(()=>window.__aqpDebug.state().player)
              out.route.push({...r,reached:reached!==null,ms:reached?.t??null,end:{x:round(where.x),z:round(where.z)},
                ...frameStats(await p.evaluate(()=>window.qaFrames))})
            }
          }
          await p.close()
        }finally{await browser.close()}
      }
      console.log(tag,'run',run,JSON.stringify(out))
      report.runs.push(out)
    }
  }finally{await dev.close()}
  report.facade={x,z,nx,nz}
  writeFileSync(dir+tag+'.json',JSON.stringify(report,null,1)+'\n')
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const [command,...rest]=process.argv.slice(2)
  if(command==='probe')console.log(JSON.stringify(await reference(rest[0]??'.'),null,1))
  else if(command==='views')await views(rest[0]??'review',rest[1]??'gpu',rest[2]??'.')
  else if(command==='timing')await timing(rest[0]??'review',rest[1]??'gpu',rest[2]??'.',+(process.env.RUNS??3))
  else{console.error('Usage: baseline.mjs probe [root] | views <tag> <gpu|gl> [root] | timing <tag> <gpu|gl> [root]');process.exit(2)}
}
