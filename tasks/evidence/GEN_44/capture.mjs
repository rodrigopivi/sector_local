// The whole sequence in the running game (dev server), on WebGPU and WebGL 2.
//   node tasks/evidence/GEN_44/capture.mjs OUT [gpu|gl]
// Every frame is stepped at 1/60 s and checked with the same limits as the
// headless study. Pictures pause the actor while the game draws. Only the
// capture adds the resident and the slope's block: no source file changes.
// It measures no frame rate.
import {mkdirSync,writeFileSync} from 'node:fs'
import {createServer} from 'vite'
import {chromium} from 'playwright-core'
const [out,only]=process.argv.slice(2);if(!out)throw Error('usage: capture.mjs OUT [gpu|gl]')
mkdirSync(out,{recursive:true})
const include=['three/webgpu','three/tsl',...['csm/CSMShadowNode','geometries/RoundedBoxGeometry','loaders/HDRLoader','loaders/KTX2Loader','tsl/display/BloomNode','tsl/display/GTAONode','utils/BufferGeometryUtils'].map(p=>'three/addons/'+p+'.js')]
const dev=await createServer({optimizeDeps:{noDiscovery:true,include},cacheDir:'qa-output/GEN_44/capture-cache',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error'})
await dev.listen()

async function setup([stature,start]){
  const get=async p=>(await import(p)).default,src=p=>import('/src/'+p+'.ts')
  const [{validatePack},{resolvePack},{marketFloor},{bindResident},{createResident,sharedFrom},M,{SceneSession},{clipRegistry,libraryKey},{prepareMotion},{createContact},S,R,{groundSampler},{cathedral,collisionLayout},{clearance},H]=await Promise.all([src('generative/validate'),src('generative/resolve'),src('mercaderes/route'),src('generative/adapters/resident'),src('residents/pilot'),src('residents/model'),src('generative/session'),src('generative/motion/actions/library'),src('generative/motion/actions/resident'),src('generative/motion/contact/resident'),src('generative/motion/seating/seat'),src('generative/motion/seating/resident'),src('footPlant'),src('traversal'),src('pedestrians'),import('/tasks/evidence/GEN_44/host.mjs')])
  const pack=validatePack(JSON.stringify(await get('/content/fixtures/gen31/mercaderes.json')),(await get('/content/fixtures/gen03/cities.json'))[0]),keeper=await get('/content/pilot/keeper.json')
  const scene=resolvePack(pack,{families:await get('/content/fixtures/gen04/families.json'),ground:marketFloor,scenario:{id:'height',packId:pack.id,contentVersion:pack.contentVersion,records:{'keeper.pilot':{heightM:stature}}}})
  const data=window.__data??=M.parse(await (await fetch(M.DATA_URL)).arrayBuffer()),spec={...bindResident(pack,scene,'keeper.pilot',keeper,{gaze:true}),transform:{x:0,y:0,z:0,yaw:0},gesture:'wave'}
  const actor=createResident(spec,sharedFrom(window.__residents,data)),Vector3=actor.root.position.constructor,box={},session=new SceneSession(),seats=(await get('/content/fixtures/gen44/seats.json')).seats
  const doc=JSON.stringify(await get('/content/fixtures/gen42/motion.json')),registry=clipRegistry(()=>async f=>new Uint8Array(await (await fetch('/content/fixtures/gen41/'+f+(f.endsWith('.json')?'?raw=1':''))).arrayBuffer()))
  ;(await session.prepare(box,[async(b,s)=>{b.performer=(await prepareMotion(doc,scene,registry,s)).bind(actor);b.library=await s.use(registry,libraryKey(JSON.parse(doc).library));b.clip=b.library.clip('rest.sit')}])).activate()
  if(!box.clip)throw Error('No clip: '+box.library.unavailable)
  const ground=groundSampler(),{blocks}=collisionLayout({Flores:15,Municipal:15,'San Agustín':15},6.8),bones=actor.mesh.skeleton.bones,by=Object.fromEntries(bones.map(b=>[b.name,b]))
  const clear=(x,z,id)=>{const s=seats.find(s=>s.id===id);return clearance(x,z,s?blocks.filter(b=>{const dx=s.x-b.x,dz=s.z-b.z;return Math.abs(b.c*dx-b.s*dz)>b.w||Math.abs(b.s*dx+b.c*dz)>b.d}):blocks)}
  const g=actor.mesh.geometry.attributes,on=(names,most=Infinity)=>{const w=new Set(names.map(n=>bones.findIndex(b=>b.name===n))),l=[];for(let i=0;i<g.position.count;i++)if(g.position.getY(i)<most)for(let c=0;c<4;c++)if(w.has(g.skinIndex.getComponent(i,c))&&g.skinWeight.getComponent(i,c)>.5){l.push(i);break}return l}
  const route=H.routeFrom(cathedral),seat=seats[start==='slope'?1:0]
  const sitting=R.createSitting(actor,box.clip),parts={actor,performer:box.performer,contact:createContact(actor,{ground}),sitting,ledger:S.createSeats(seats),ground,clear,seats,by,bones,Vector3,resolveSeat:S.resolveSeat,build:{leg:(by.shinL.position.length()+by.footL.position.length())*by.root.scale.y,stature},parts:{shoes:[on(['footL'],.03),on(['footR'],.03)],seat:on(['hips','thighL','thighR'])}}
  let at=route.at,yaw=0;if(start==='slope'){const w=S.resolveSeat(seat,parts.build,{ground,clear}).plan.ways[0];at=w.from;yaw=w.yaw}
  const h=H.createHost(parts,at,yaw),root=window.__residents.root.parent;root.add(actor.root)
  let block=null
  if(start==='slope'){// A plain block, cut into the slope.
    const {BoxGeometry,Mesh,MeshStandardMaterial}=await import(window.__three);block=new Mesh(new BoxGeometry(1,.62,.44),new MeshStandardMaterial({color:0x8a8178,roughness:.9}));block.position.set(seat.x-Math.sin(seat.yaw)*(seat.front-.22),seat.y-.31,seat.z-Math.cos(seat.yaw)*(seat.front-.22));block.rotation.y=seat.yaw;root.add(block)}
  const labels=start==='slope'?H.sit(h,seat.id,{rest:2}):H.demonstration(h,{...route,rest:2.5}),log=[];let label=''
  window.__demo={
    /** Step to the nth frame of a label, or to the end. */
    until(want,n=0){let seen=0;for(;;){const {value,done}=labels.next();if(done)return null;h.step(1/60);log.push({label:value,...H.facts(h,seat)});label=value;if(value===want&&seen++===n)return h.sitting.state}},
    look(angle,far,up,aim){const c=window.__camera,p=h.by.hips.getWorldPosition(new Vector3()),y=(want=>want)(h.sitting.state.phase==='idle'||h.sitting.state.phase==='approach'||h.sitting.state.phase==='leave'?actor.root.rotation.y+actor.state.yaw:seat.yaw)+angle;c.position.set(p.x-Math.sin(y)*far,actor.root.position.y+up,p.z-Math.cos(y)*far);c.lookAt(p.x,actor.root.position.y+aim,p.z);c.fov=40;c.updateProjectionMatrix();c.updateMatrixWorld()},
    end(){const by={};log.forEach((f,i)=>{const b=by[f.label]??={frames:0,sinkMm:0,airMm:0,pelvisMm:0};b.frames++;b.sinkMm=Math.max(b.sinkMm,...f.low.map(v=>-v*1e3));b.airMm=Math.max(b.airMm,Math.min(...f.low)*1e3);if(i)b.pelvisMm=Math.max(b.pelvisMm,f.hips.distanceTo(log[i-1].hips)*1e3)})
      const r={stature,start,frames:log.length,problems:H.problems(log),released:parts.ledger.released,holder:parts.ledger.holder(seat.id),labels:by,visible:log.every(f=>f.visible)};actor.dispose();session.dispose?.();block?.removeFromParent();return r},
  }
}
const SHOTS={plaza:[['climb',290,2.6,3.4,1.5,.9],['descend',330,1.1,3.4,1.5,.9],['greet',215,.5,2.6,1.4,1.05],['approach',1560,1.2,3.2,1.4,.9],['turn',70,1.2,3.0,1.4,.9],['down',75,1.4,2.8,1.2,.75],['seated',40,1.57,2.8,1.0,.7],['seated',40,.35,2.6,1.3,.75],['up',95,1.4,2.8,1.2,.75],['leave',90,1.2,3.4,1.4,.9]],
  slope:[['seated',40,1.57,2.8,1.1,.65],['seated',30,.35,2.6,1.3,.7]]}
async function run(backend){
  const report={backend,errors:[],runs:[]},browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=metal']})
  try{
    const p=await browser.newPage({viewport:{width:640,height:600}})
    await p.addInitScript(gl=>{if(gl)Object.defineProperty(navigator,'gpu',{value:undefined});let n=33;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)},backend==='gl')
    p.on('pageerror',e=>report.errors.push(String(e).slice(0,300)));p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,300))})
    await p.goto(dev.resolvedUrls.local[0]+'?quality=low')
    await p.waitForFunction(()=>window.__camera&&window.__residents&&document.querySelector('canvas')?.dataset.residents==='ready',null,{timeout:180000})
    report.renderer=await p.locator('canvas').getAttribute('data-backend')
    await p.addStyleTag({content:'body > :not(canvas){opacity:0!important}'})
    const three=(await dev.transformRequest('/src/residents/pilot.ts')).code.match(/from "([^"]*three_webgpu[^"]*)"/)[1];await p.evaluate(t=>{window.__three=t},three)
    for(const [stature,start] of [[1.65,'plaza'],[1.65,'slope'],[1.5,'plaza'],[1.85,'plaza']]){
      await p.evaluate(setup,[stature,start]);let i=0
      if(stature===1.65)for(const [label,n,...look] of SHOTS[start]){
        const got=await p.evaluate(([l,n,look])=>{const s=window.__demo.until(l,n);window.__demo.look(...look);return s},[label,n,look]);if(!got)throw Error('No '+label)
        await p.waitForTimeout(700);await p.screenshot({path:join(`${backend}-${start}-${i++}-${label}.jpg`),type:'jpeg',quality:78})
      }
      else await p.evaluate(()=>window.__demo.until('seated',20)&&null)
      report.runs.push(await p.evaluate(()=>{window.__demo.until('nothing');return window.__demo.end()}))
      console.log(backend,report.renderer,stature,start,JSON.stringify(report.runs.at(-1).problems))
    }
  }finally{await browser.close()}
  writeFileSync(join(backend+'.json'),JSON.stringify(report,(k,v)=>typeof v==='number'?+v.toFixed(2):v,1)+'\n');return report
}
function join(f){return out+'/'+f}
try{for(const r of await Promise.all((only?[only]:['gpu','gl']).map(run)))console.log(r.backend,r.renderer,'errors',JSON.stringify(r.errors.slice(0,4)))}finally{await dev.close()}
