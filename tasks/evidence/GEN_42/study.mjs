// Measure and draw the keeper playing GEN_42 requests. Offline, no browser or GPU.
//   node tasks/evidence/GEN_42/study.mjs OUT
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createServer} from 'vite'
import {png} from '../../../tools/generative/rigs/study.mjs'
import {apng} from '../../../tools/generative/clips/study.mjs'

const out=process.argv[2];if(!out)throw Error('usage: study.mjs OUT')
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},cacheDir:'qa-output/GEN_42/study-cache',logLevel:'error'})
const load=p=>server.ssrLoadModule(p==='gen-core'?p:'/src/'+p+'.ts'),T=await server.ssrLoadModule('three/webgpu')
const [{validatePack},{resolvePack},{marketFloor},{bindResident},{createResident},{SceneSession},M,{clipRegistry},{prepareMotion}]=await Promise.all(
  ['generative/validate','generative/resolve','mercaderes/route','generative/adapters/resident','residents/pilot','gen-core','residents/model','generative/motion/actions/library','generative/motion/actions/resident'].map(load))
await server.close()
const read=p=>JSON.parse(readFileSync(p,'utf8')),doc=read('content/fixtures/gen42/motion.json')
const pack=validatePack(readFileSync('content/fixtures/gen31/mercaderes.json','utf8'),read('content/fixtures/gen03/cities.json')[0])
const scene=resolvePack(pack,{families:read('content/fixtures/gen04/families.json'),ground:marketFloor})
const data=M.parse(new Uint8Array(readFileSync('src/residents/residents.bin')).buffer)
const registry=clipRegistry(()=>async f=>new Uint8Array(readFileSync('content/fixtures/gen41/'+f)))
const DT=1/60,SPEED=1.3

async function keeper(style,right=false,greet){
  const d=structuredClone(doc);if(greet)for(const s of Object.values(d.styles))s.greet.clips={[greet]:1}
  for(const r of d.requests)r.style=style
  const spec={...bindResident(pack,scene,'keeper.pilot',read('content/pilot/keeper.json'),{gaze:true}),gesture:'wave'}
  const actor=createResident(spec,{data,materials:[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()]}),at=spec.transform
  // The turn target sits a quarter turn to the left, or to the right.
  const yaw=at.yaw+(right?-1:1)*Math.PI/2,view={...scene,anchors:scene.anchors.map(a=>a.id==='shop.pilot.stand'?{...a,x:at.x-Math.sin(yaw)*3,z:at.z-Math.cos(yaw)*3}:a)}
  const box={};(await new SceneSession().prepare(box,[async(b,s)=>{b.motion=await prepareMotion(JSON.stringify(d),view,registry,s);b.performer=b.motion.bind(actor)}])).activate()
  return {actor,at,anchor:view.anchors.find(a=>a.id==='shop.pilot.stand'),...box}
}
/** Skinned vertices in metres, relative to the keeper's own spot. */
function skin({actor,at}){
  const {mesh}=actor,g=mesh.geometry,p=g.attributes.position.array,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,bones=mesh.skeleton.bones
  actor.root.updateMatrixWorld(true)
  const m=bones.map((b,i)=>b.matrixWorld.clone().multiply(mesh.skeleton.boneInverses[i]).elements),v=new Float32Array(p.length)
  for(let i=0;i<p.length/3;i++){let total=0
    for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(!w)continue;const e=m[si.getComponent(i,k)];total+=w
      for(let a=0;a<3;a++)v[i*3+a]+=w*(e[a]*p[i*3]+e[4+a]*p[i*3+1]+e[8+a]*p[i*3+2]+e[12+a]-[at.x,at.y,at.z][a])}
    for(let a=0;a<3;a++)v[i*3+a]/=total}
  return v
}
function draw(page,column,row,w,h,k,angle){
  const v=skin(k),g=k.actor.mesh.geometry,index=g.index.array,t=k.at.yaw+angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t),scale=h/2.05,n=v.length/3
  const X=new Float32Array(n),Y=new Float32Array(n),D=new Float32Array(n),depth=new Float32Array(w*h).fill(Infinity)
  for(let i=0;i<n;i++){const x=v[i*3],z=v[i*3+2];X[i]=w/2+(-x*c+z*s)*scale;Y[i]=h-12-v[i*3+1]*scale;D[i]=z*c+x*s}
  const face=new Set();for(const q of g.groups)if(q.materialIndex===0)for(let i=q.start;i<q.start+q.count;i++)face.add(i)
  const rest=g.attributes.position.array
  for(let f=0;f<index.length;f+=3){
    const a=index[f],b=index[f+1],d=index[f+2],area=(X[b]-X[a])*(Y[d]-Y[a])-(Y[b]-Y[a])*(X[d]-X[a]);if(Math.abs(area)<1e-9)continue
    const e=[0,1,2].map(q=>v[b*3+q]-v[a*3+q]),r=[0,1,2].map(q=>v[d*3+q]-v[a*3+q]),N=[e[1]*r[2]-e[2]*r[1],e[2]*r[0]-e[0]*r[2],e[0]*r[1]-e[1]*r[0]]
    const lx=-c*.75+s*.45,lz=s*.75*-1-c*.75,light=.38+.62*Math.abs((N[0]*lx+N[1]*.5+N[2]*lz)/(Math.hypot(...N)||1)/Math.hypot(lx,.5,lz))
    const tint=face.has(f)?[196,148,118]:rest[a*3+1]<.09?[60,52,48]:[74,116,160]
    for(let y=Math.max(0,Math.ceil(Math.min(Y[a],Y[b],Y[d])-.5));y<=Math.min(h-1,Math.max(Y[a],Y[b],Y[d])-.5);y++)for(let x=Math.max(0,Math.ceil(Math.min(X[a],X[b],X[d])-.5));x<=Math.min(w-1,Math.max(X[a],X[b],X[d])-.5);x++){
      const px=x+.5,py=y+.5,wb=((px-X[a])*(Y[d]-Y[a])-(py-Y[a])*(X[d]-X[a]))/area,wd=((X[b]-X[a])*(py-Y[a])-(Y[b]-Y[a])*(px-X[a]))/area;if(wb<0||wd<0||wb+wd>1)continue
      const z=D[a]*(1-wb-wd)+D[b]*wb+D[d]*wd;if(z>=depth[y*w+x])continue
      depth[y*w+x]=z;const o=((row*h+y)*page.width+column*w+x)*3;for(let q=0;q<3;q++)page.pixels[o+q]=tint[q]*light}
  }
}
const page=(w,h)=>({width:w,height:h,pixels:new Uint8Array(w*h*3).fill(232)})

// ── Contact and smoothness ──
const verts=(actor,name)=>{const g=actor.mesh.geometry,b=actor.mesh.skeleton.bones.findIndex(b=>b.name===name),l=[];for(let i=0;i<g.attributes.position.count;i++)for(let c=0;c<4;c++)if(g.attributes.skinIndex.getComponent(i,c)===b&&g.attributes.skinWeight.getComponent(i,c)>.5)l.push(i);return l}
/** Lowest sole, slip while a foot is planted (by the clip once blended in, by the resident before and after), and the largest joint turn in one 60 Hz frame. */
function measure(k,frames,{speed=0,skip=0,playback}={}){
  const feet=['footL','footR'].map(n=>verts(k.actor,n)),bones=k.actor.mesh.skeleton.bones,f=[-Math.sin(k.at.yaw),-Math.cos(k.at.yaw)]
  let low=0,slip=0,held=[0,0],last=null,travel=0,jump=0,q=bones.map(b=>b.quaternion.clone())
  for(let i=0;i<frames;i++){
    k.performer.update(DT,speed*DT);travel+=speed*DT
    const now=bones.map(b=>b.quaternion.clone());jump=Math.max(jump,...now.map((x,j)=>x.angleTo(q[j])));q=now
    const c=playback?.contact,down=c&&c.weight>=1?[c.L,c.R]:c&&c.weight>0?[false,false]:k.actor.state.feet.map(f=>f.planted)
    const v=skin(k),gone=travel,spot=feet.map(l=>{const y=Math.min(...l.map(j=>v[j*3+1])),near=l.filter(j=>v[j*3+1]<.012);return {y,near,at:j=>[v[j*3]+f[0]*gone,v[j*3+2]+f[1]*gone]}})
    if(i>=skip)spot.forEach((s,j)=>{low=Math.min(low,s.y)
      // Vertices touching the ground in both frames should not move over it.
      const both=last?s.near.filter(n=>last[j].near.includes(n)):[]
      if(both.length&&down[j]){const d=both.map(n=>Math.hypot(...s.at(n).map((x,a)=>x-last[j].at(n)[a]))).sort((a,b)=>a-b)[0];held[j]+=d;slip=Math.max(slip,held[j])}else held[j]=0})
    last=spot
  }
  return {deepestSoleMillimetres:-low*1000,longestSlipMillimetres:slip*1000,largestJointStepDegrees:jump*180/Math.PI}
}
const results={schema:1,requests:{},motion:{}}
for(const style of ['reserved','warm']){
  const k=await keeper(style);results.requests[style]=k.motion.requests.map(({id,clip,tempo,gain})=>({id,clip,tempo,gain}))
  results.motion[style+' walk']=measure(k,300,{speed:SPEED,skip:30,playback:k.performer.play('keeper.walk')})
  for(const right of [false,true]){const t=await keeper(style,right);results.motion[style+(right?' turn right':' turn left')]=measure(t,180,{playback:t.performer.play('keeper.turn')})}
  const g=await keeper(style);g.performer.play('keeper.greet');results.motion[style+' greet']=measure(g,260)
}
{const k=await keeper('warm');k.actor.attend({x:k.anchor.x,y:k.at.y+1.55,z:k.anchor.z});results.motion['resident’s own turn']=measure(k,180)
 const g=await keeper('warm');g.actor.greet();results.motion['resident’s own wave']=measure(g,200)}
{const k=await keeper('warm'),time=f=>{const t=[];for(let i=0;i<6000;i++){const a=performance.now();f();t.push(performance.now()-a)}return t.slice(1000).sort((a,b)=>a-b)[2500]*1000}
 const own=time(()=>k.actor.update(DT)),idle=time(()=>k.performer.update(DT));k.performer.play('keeper.walk');const walk=time(()=>k.performer.update(DT,SPEED*DT))
 results.cost={note:'median CPU microseconds per update in Node on the author’s Mac',own,idle,walk}}
writeFileSync(join(out,'results.json'),JSON.stringify(results,(_,v)=>typeof v==='number'?+v.toFixed(4):v,1)+'\n');console.log(JSON.stringify(results,(_,v)=>typeof v==='number'?+v.toFixed(2):v,1))

if(process.argv[3]==='--numbers')process.exit(0)
// ── Views ── columns: resident's own motion, reserved, warm. Rows: greet, turn, walk.
const W=200,H=330,rows=['greet','turn','walk'],angle={greet:20,turn:20,walk:60}
async function cast(){const cells=[];for(const row of rows)for(const col of ['own','reserved','warm']){const k=await keeper(col==='own'?'warm':col);if(col==='own'){if(row==='greet')k.actor.greet();if(row==='turn')k.actor.attend({x:k.anchor.x,y:k.at.y+1.55,z:k.anchor.z})}else k.performer.play('keeper.'+row);cells.push({k,row,col,r:rows.indexOf(row),c:['own','reserved','warm'].indexOf(col)})}return cells}
const step=({k,row,col})=>k.performer.update(DT,row==='walk'&&col!=='own'?SPEED*DT:0)
{const cells=process.argv[3]==='--stills'?[]:await cast(),pages=[];for(let f=0;cells.length&&f<270;f++){cells.forEach(step);if(f%5===0){const p=page(W*3,H*3);for(const x of cells)draw(p,x.c,x.r,W,H,x.k,angle[x.row]);for(let i=0;i<p.pixels.length;i++)p.pixels[i]&=0xf0;pages.push(p)}}
 if(pages.length)writeFileSync(join(out,'motion.png'),apng(pages,83))}
{const cells=await cast(),at=[24,48,72,96,120,150],p=page(W*at.length,H*9);for(let f=0;f<=150;f++){const c=at.indexOf(f);if(c>=0)cells.forEach((x,i)=>draw(p,c,i,W,H,x.k,angle[x.row]));cells.forEach(step)}
 writeFileSync(join(out,'stills.png'),png(p))}
// Both styles of the bow, which this seed does not choose. From the front and the side.
{const cells=[];for(const style of ['reserved','warm'])for(const a of [20,80]){const k=await keeper(style,false,'greet.bow');k.performer.play('keeper.greet');cells.push([k,a])}
 const at=[12,36,60,84,120,170],p=page(W*at.length,H*4);for(let f=0;f<=170;f++){const c=at.indexOf(f);if(c>=0)cells.forEach(([k,a],i)=>draw(p,c,i,W,H,k,a));for(const [k] of cells)k.performer.update(DT)}
 writeFileSync(join(out,'bow.png'),png(p))}
