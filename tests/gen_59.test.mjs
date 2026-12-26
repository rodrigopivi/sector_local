// GEN_59. Streets that exist only as data: walked, ridden, closed, peopled and rained on without code of their own.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'}),load=p=>vite.ssrLoadModule('/src/'+p)
test.after(()=>vite.close())
const d=await load('dataStreets/layout.ts'),b=await load('dataStreets/build.ts'),t=await load('traversal.ts'),{exits}=await load('barriers.ts'),{createBicycle}=await load('vehicles/bicycle.ts')
const {marketName}=await load('mercaderes/route.ts'),{dataRoutes,dataWalkers}=await load('dataStreets/walkers.ts'),rain=await load('rain.ts'),bolivar=await load('bolivar/layout.ts'),jerusalen=await load('jerusalen/layout.ts')
/** The older streets that a street from data joins today. */
const old={walls:[...bolivar.walls,...jerusalen.walls],inside:(x,z)=>bolivar.inside(x,z)||jerusalen.inside(x,z)},worlds=d.districts.map(d=>d.world)
const bays={Flores:15,Municipal:15,'San Agustín':15},file=n=>JSON.parse(readFileSync(`content/streets/palacio-viejo/${n}.json`,'utf8'))
const long=s=>s.line.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-s.line[i][0],p[1]-s.line[i][1]),0)
/** The middle of every street, from one end to the other, clear of rails and led in from the older street. */
const ways=d.streets.map(s=>{
  const p=s.line.map(([x,z])=>[x,z]),pull=(a,q,m)=>{const l=Math.hypot(q[0]-a[0],q[1]-a[1]);return [a[0]+(q[0]-a[0])*m/l,a[1]+(q[1]-a[1])*m/l]}
  for(const e of d.ends.filter(e=>e.street===s.id)){const i=e.end?p.length-1:0;p[i]=e.joins?[e.x+e.to.x*6,e.z+e.to.z*6]:pull(p[i],p[e.end?i-1:1],3)}
  return {id:s.id,name:s.name,way:p}
})
function walk(way){
  const w=t.createTraversal(bays,6.8,{x:way[0][0],z:way[0][1]});let i=1,y=w.feet.y
  for(let k=0;k<60*200&&i<way.length;k++){const dx=way[i][0]-w.feet.x,dz=way[i][1]-w.feet.z,l=Math.hypot(dx,dz);if(l<.6){i++;continue}
    w.step(1/60,dx/l,dz/l);assert.ok(Math.abs(w.feet.y-y)<.16,`step at ${w.feet.x} ${w.feet.z}`);y=w.feet.y}
  assert.equal(i,way.length,`stopped at ${w.feet.x} ${w.feet.z}`)
}
function ride(way){
  const walker=t.createTraversal(bays,6.8,{x:way[0][0],z:way[0][1]}),{blocks}=walker,sample=t.groundSampler();let y=walker.feet.y,i=1
  const bike=createBicycle({ground:p=>sample({x:p.x,z:p.z,y}),blocks,start:{x:way[0][0],z:way[0][1],yaw:Math.atan2(way[0][0]-way[1][0],way[0][1]-way[1][1])}}),s=bike.state
  blocks.arrange(y)
  for(let k=0;k<60*200&&i<way.length;k++){const dx=way[i][0]-s.x,dz=way[i][1]-s.z;if(Math.hypot(dx,dz)<2){i++;continue}
    const want=Math.atan2(-dx,-dz),turn=Math.atan2(Math.sin(want-s.yaw),Math.cos(want-s.yaw));bike.step(1/60,{drive:Math.abs(turn)<.7&&s.speed<4?1:.1,brake:s.speed>4.5?.4:0,steer:Math.max(-1,Math.min(1,-turn*2.4)),sprint:false});y=s.y;blocks.arrange(y)}
  assert.equal(i,way.length,`stopped at ${s.x} ${s.z}`)
}
test('every street is walked and ridden both ways, from the older street on',()=>{for(const {way} of ways)for(const w of [way,[...way].reverse()]){walk(w);ride(w)}})
test('people walk both sidewalks, and each path is free',()=>{
  assert.ok(dataWalkers.length>=2*d.streets.length);const sample=t.groundSampler()
  for(const r of Object.values(dataRoutes)){walk(r.points);for(const [x,z] of r.points){assert.ok(d.fromRoad(x,z)>.3&&d.clearance(x,z)>.4,`${x} ${z}`);assert.ok(Math.abs(sample({x,z,y:0})-d.height(x,z))<.01)}}
})
test('a rail closes every end that joins nothing',()=>{
  for(const c of d.closures)assert.ok(exits.some(e=>e.id===c.id))
  for(const e of d.ends.filter(e=>!e.joins))for(const side of [-1.5,0,1.5]){
    const w=t.createTraversal(bays,6.8,{x:e.x-e.to.x*7+e.to.z*side,z:e.z-e.to.z*7-e.to.x*side});for(let k=0;k<400;k++)w.step(1/60,e.to.x,e.to.z,true)
    const past=(w.feet.x-e.x)*e.to.x+(w.feet.z-e.z)*e.to.z;assert.ok(past<0&&past>-3,`${e.street} ${past}`)}
})
test('no gap in the walls, no hole and no step in the ground, also where the older street ends',()=>{
  const all=[...d.walls,...old.walls],open=(x,z)=>d.inside(x,z)||old.inside(x,z),near=(x,z)=>Math.min(...all.map(({a,b,length})=>{const dx=b.x-a.x,dz=b.z-a.z,u=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/length**2));return Math.hypot(x-a.x-u*dx,z-a.z-u*dz)}))
  const sample=t.groundSampler()
  for(const {x0,x1,z0,z1} of d.boxes)for(let x=x0;x<x1;x+=.5)for(let z=z0;z<z1;z+=.5){
    if(open(x,z)){for(const [i,j] of [[.25,0],[0,.25]])if(open(x+i,z+j)){const a=sample({x,z,y:0}),q=sample({x:x+i,z:z+j,y:0});const fall=d.inside(x,z)&&d.inside(x+i,z+j)?d.level(x,z)-d.level(x+i,z+j):0;assert.ok(Math.abs(a-q-fall)<=.131&&Math.abs(fall)<.05,`step ${x} ${z} ${a} ${q}`)}continue}
    if(![[.5,0],[-.5,0],[0,.5],[0,-.5]].some(([i,j])=>d.inside(x+i,z+j)))continue
    if(d.ends.some(e=>!e.joins&&(x-e.x)*e.to.x+(z-e.z)*e.to.z>-.6&&Math.hypot(x-e.x,z-e.z)<8))continue
    assert.ok(near(x,z)<.56,`gap at ${x} ${z}`)
  }
})
test('a street goes on from the older one at the same height, on its whole width',()=>{
  const sample=t.groundSampler()
  for(const e of d.ends.filter(e=>e.joins))for(let u=-Math.max(e.left,e.right);u<Math.max(e.left,e.right);u+=.1){
    const at=k=>({x:e.x+e.to.x*k+e.to.z*u,z:e.z+e.to.z*k-e.to.x*u}),a=at(.02),q=at(-.02)
    if(old.inside(a.x,a.z)&&d.inside(q.x,q.z)&&!old.inside(q.x,q.z)&&d.fromRoad(q.x,q.z)*(d.fromRoad(q.x,q.z)-.2)>0)assert.ok(Math.abs(sample({...a,y:0})-sample({...q,y:0}))<.021,`${e.street} ${u.toFixed(1)} ${sample({...a,y:0})} ${sample({...q,y:0})}`)
  }
})
test('a joint changes the height only beside itself',()=>{
  // GEN_55. The rule of Santa Marta's joint once reached every street at the same Z.
  const e=d.ends.find(e=>e.joins&&e.street==='santa-marta');assert.ok(Math.abs(d.level(-177.9,e.z)-e.road(e.x,e.z))>.2)
})
test('a slope has no crease, also inside its bends',()=>{
  const falls=d.streets.filter(s=>s.line.some(p=>p[2]!==s.line[0][2]));assert.ok(falls.length)
  for(const s of falls)for(const [x,z] of s.line)for(let i=-3;i<=3;i+=.01)for(const across of [-4,-2.5,0,2.5,4]){
    if(!d.inside(x+i,z+across)||!d.inside(x+i+.01,z+across))continue
    assert.ok(Math.abs(d.level(x+i,z+across)-d.level(x+i+.01,z+across))<.003,`crease ${x+i} ${z+across}`)
  }
})
test('the houses stand on the walls that stop the player, and fill every front',()=>{
  for(const w of worlds)assert.deepEqual([w.gaps,w.empty,w.conflicts],[[],[],[]])
  for(const h of b.houses)for(const u of [-.45,0,.45]){const x=h.wall.x+h.wall.nz*u*h.wall.width,z=h.wall.z-h.wall.nx*u*h.wall.width,gap=Math.min(...d.walls.map(w=>{const dx=w.b.x-w.a.x,dz=w.b.z-w.a.z,k=Math.max(0,Math.min(1,((x-w.a.x)*dx+(z-w.a.z)*dz)/w.length**2));return Math.hypot(x-w.a.x-k*dx,z-w.a.z-k*dz)}));assert.ok(gap<.12,`${h.id} ${gap}`)}
  // Every half metre of a wall has a house before it. The first 1.2 m under an older street are its own.
  for(const w of d.walls)for(let s=.25;s<w.length;s+=.5){const x=w.a.x+(w.b.x-w.a.x)*s/w.length,z=w.a.z+(w.b.z-w.a.z)*s/w.length
    if(d.ends.some(e=>e.joins&&(x-e.x)*e.to.x+(z-e.z)*e.to.z>-.3))continue
    assert.ok(b.houses.some(h=>h.wall.nx*w.nx+h.wall.nz*w.nz>.9&&Math.abs((x-h.wall.x)*h.wall.nx+(z-h.wall.z)*h.wall.nz)<.2&&Math.abs((x-h.wall.x)*h.wall.nz-(z-h.wall.z)*h.wall.nx)<h.wall.width/2+.2),`no house at ${x} ${z}`)}
  const own=b.houses.filter(h=>!h.id.endsWith('/flank'));own.slice(1).forEach((h,i)=>{const p=own[i];if(h.id.split('/').slice(0,3).join()===p.id.split('/').slice(0,3).join())assert.notEqual(h.style,p.style)})
})
test('rain, names and ground follow the data',()=>{
  const showers=rain.showers(),falls=(x,z)=>showers.filter(s=>x>s.x0&&x<s.x1&&z>s.z0&&z<s.z1&&s.falls(x,z)).length
  for(const {name,way} of ways)for(let i=1;i<way.length;i++){const [a,q]=[way[i-1],way[i]];for(const u of [.3,.5,.7]){const x=a[0]+(q[0]-a[0])*u,z=a[1]+(q[1]-a[1])*u;if(!d.inside(x,z)||old.inside(x,z))continue
    assert.equal(falls(x,z),1,`${falls(x,z)} showers at ${x} ${z}`);assert.ok(d.streets.some(s=>s.name===marketName(x,z)),name);assert.ok(Math.abs(rain.rainFloor(x,z)-d.level(x,z)-.01)<.02)}}
  const {walks,road}=b.dataPaving();assert.ok(walks.index.count>300&&road.index.count>300);assert.ok((walks.index.count+road.index.count)/3<120*d.streets.reduce((n,s)=>n+long(s),0))
})
test('one line changes one house, and mistakes name their place',()=>{
  const files=()=>({one:{'pack.json':file('pack'),'streets.json':file('streets'),'houses.json':file('houses'),'game.json':file('game')}}),houses=f=>d.read(f).flatMap(d=>b.housesOf(d.world)),before=houses(files()),id=before[2].id.replace('/flank','')
  const f=files();f.one['houses.json'].records.push({kind:'house',id:'own',of:id,style:'hostel',wall:'#6f93ad',basis:'guess'});const after=houses(f)
  const changed=after.filter((h,i)=>JSON.stringify(h)!==JSON.stringify(before[i]));assert.ok(changed.length>=1&&changed.every(h=>h.id.replace('/flank','')===id&&h.wash===0x6f93ad))
  const wrong=(change,text)=>{const f=files();change(f);assert.throws(()=>d.read(f),text)}
  wrong(f=>{f.one['streets.json'].records[0].road=900},/one\/streets\.json\/records\/0\/road/);wrong(f=>{f.one['houses.json'].records.push({kind:'house',id:'own',of:'sucre/9/left/0',basis:'guess'})},/one\/houses\.json\/records\/\d+\/of/)
  // GEN_55. Several folders at once.
  wrong(f=>{f.two=structuredClone(f.one)},/two\/streets\.json\/records\/0\/id sucre exists already in one\/streets\.json\/records\/0/)
  wrong(f=>{f.two={...structuredClone(f.one)};f.two['streets.json'].records.forEach(s=>{s.id+='-b'});f.two['houses.json'].records.forEach(r=>{if(r.along)r.along.street+='-b'})},/two\/streets\.json\/records\/0\/line\/0 meets one\/streets/)
  wrong(f=>{f.one['game.json'].records=[]},/one needs a view/);wrong(f=>{f.one['game.json'].records[0].box=[1,2]},/one\/game\.json\/records\/0\/box/)
  wrong(f=>{f.one['houses.json'].records.forEach(r=>{if(r.kind==='style')r.least=30})},/one has no house on the lot sucre\/.*too narrow/)
})
test('every folder is read, opens the rails it meets, and is drawn, lit and named from its own streets',async()=>{
  const {blocks}=await load('blocks.ts'),{PLACES}=await load('debug/index.ts'),{rails}=await load('rails.ts')
  assert.deepEqual(d.districts.map(d=>d.id),readdirSync('content/streets',{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name).sort())
  for(const x of d.districts){
    assert.ok(d.ends.some(e=>e.joins&&x.streets.some(s=>s.id===e.street)),`${x.id} cannot be reached`)
    for(const s of x.streets)for(const kind of ['stone','glass','signs'])for(const {way} of ways.filter(w=>x.streets.some(s=>s.id===w.id)))for(const [X,Z] of way)assert.ok(blocks.find(k=>k.name===`Datos ${s.id} ${kind}`).seen(X,Z,1.7),`${s.id} hides at ${X} ${Z}`)
    for(const p of x.places){assert.equal(PLACES[p.id].label,p.label);assert.ok(marketName(p.x,p.z),`${p.id} lies on no street`)}
  }
  for(const e of d.ends.filter(e=>e.joins)){const r=rails.filter(r=>{const [a,c]=r.axis==='z'?[e.z,e.x]:[e.x,e.z];return Math.abs(a-r.at)<2&&c>r.lo&&c<r.hi});assert.equal(r.length,1);assert.ok(!exits.includes(r[0]))}
  assert.equal(exits.length,rails.length-d.ends.filter(e=>e.joins).length+d.closures.length)
})
