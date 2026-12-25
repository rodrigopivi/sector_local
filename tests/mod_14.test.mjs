// MOD_14. Shapes of world-builder as plain arrays, and their way into Three.js.
import test from 'node:test'
import assert from 'node:assert/strict'
import {MessageChannel} from 'node:worker_threads'
import {buffersOf,buildStreets,cutLots,designHouse,formBlocks,placeHouse,ringArea,sculptor,shapeHouse,shapeStreets,wallsOf} from 'world-builder'
import {MeshBasicMaterial} from 'three/webgpu'
import {showShapes} from '../src/engine/adapters/shapes.ts'
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,`${a} is not ${b}`)
export const styles=[{id:'cottage',floors:[1,2],storey:[2.7,3.1],bay:[2.4,3.4],door:{width:1,height:2.1},window:{width:1,height:1.2,sill:.9},walls:['lime','clay']},
  {id:'arcade',floors:[2,3],storey:[3.6,4.2],bay:[3,3.8],least:8,door:{width:1.6,height:2.6},window:{width:1.2,height:1.9,sill:.7},shop:{share:.6,width:2.2,height:2.5,sill:.4},balconies:.5,walls:['brick']}]
const s=(id,line)=>({id,line,road:6,walks:[2,2],surface:'cobble',walkSurface:'slab'})
const plan=buildStreets([s('a',[[0,0,10],[70,0,14.9]]),s('b',[[70,0,14.9],[70,-60,14.9]]),s('c',[[0,-60,10],[30,-64,12],[70,-60,14.9]]),s('d',[[0,0,10],[0,-60,10]])]),{lots}=cutLots(formBlocks(plan)[0])
const houses=lots.map(l=>placeHouse(l,designHouse({id:l.id,walls:wallsOf(l)},{styles,seed:11,generator:1,pack:'hill'})))
const build=(origin=[35,12,-30])=>{const to=sculptor(origin);shapeStreets(to,plan);houses.forEach(h=>shapeHouse(to,h));return to.finish()},shapes=build()
const triangles=(shapes,only)=>shapes.meshes.flatMap(m=>m.parts.filter(p=>!only||only(p.feature,m.material)).flatMap(p=>Array.from({length:p.count/3},(_,i)=>[0,1,2].map(k=>{const v=m.index[p.start+i*3+k];return {p:[0,1,2].map(a=>m.position[v*3+a]+shapes.origin[a]),n:[0,1,2].map(a=>m.normal[v*4+a]/127)}}))))
const cross=([a,b,c])=>{const u=b.p.map((v,k)=>v-a.p[k]),v=c.p.map((v,k)=>v-a.p[k]);return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]}

test('one mesh for each material, with parts for each feature and right bounds',()=>{
  assert.deepEqual(shapes.meshes.map(m=>m.material),['balcony','brick','clay','cobble','door','lime','roof','shop','slab','window'])
  for(const m of shapes.meshes){assert.equal(m.parts.reduce((n,p)=>{assert.equal(p.start,n);return n+p.count},0),m.index.length);assert.ok(m.index instanceof Uint16Array);assert.ok(Math.max(...m.index)*3+2<m.position.length);assert.equal(m.normal.length/4,m.position.length/3)}
  const all=triangles(shapes).flat().map(v=>v.p);for(const k of [0,1,2]){near(Math.min(...all.map(p=>p[k])),shapes.bounds.min[k]);near(Math.max(...all.map(p=>p[k])),shapes.bounds.max[k])}
  assert.equal(sculptor().finish().bounds,undefined)
})
test('stored normals agree with the order of the corners',()=>{
  let n=0;for(const t of triangles(shapes)){const c=cross(t),l=Math.hypot(...c);if(l<1e-6)continue;n++;for(const v of t)near(c.reduce((sum,x,k)=>sum+x/l*v.n[k],0),1,.02)}
  assert.ok(n>3000,String(n))
})
test('a house is closed: only the ground under it is missing',()=>{
  for(const h of houses){
    const sum=[0,0,0];for(const t of triangles(shapes,(f,m)=>(f===h.id||f.startsWith(h.id+'/'))&&m!=='balcony'))cross(t).forEach((v,k)=>sum[k]+=v/2)
    near(sum[0],0,.02);near(sum[2],0,.02);near(sum[1],ringArea(h.solid.ring),.02)
    // What is drawn is what blocks the way, except for balconies.
    const ps=triangles(shapes,(f,m)=>f===h.id&&m!=='balcony').flat().map(v=>v.p);near(Math.min(...ps.map(p=>p[1])),h.solid.from);near(Math.max(...ps.map(p=>p[1])),h.solid.to)
  }
})
test('the origin changes nothing, and a landmark gives no shape',()=>{
  const a=triangles(shapes).flat(),b=triangles(build([0,0,0])).flat();assert.equal(a.length,b.length);a.forEach((v,i)=>assert.deepEqual(v.p,b[i].p))
  const to=sculptor();shapeHouse(to,{...houses[0],design:{...houses[0].design,model:'chapel'}});assert.equal(to.finish().meshes.length,0);assert.throws(()=>build([9000,0,0]),e=>e.code==='shape')
})
test('the arrays can move to another thread without a copy',async()=>{
  const sent=build(),count=sent.meshes[0].index.length,{port1,port2}=new MessageChannel(),got=new Promise(r=>port2.once('message',r));port1.postMessage(sent,buffersOf(sent));const back=await got;port1.close()
  assert.equal(back.meshes[0].index.length,count);assert.equal(sent.meshes[0].index.length,0);assert.deepEqual(back,build())
})
test('Three.js gets the same arrays, one draw for each material, and gives them back',()=>{
  const paint=new Map(),{group,dispose}=showShapes(shapes,n=>{const m=paint.get(n)??new MeshBasicMaterial();paint.set(n,m);return m});assert.equal(group.children.length,shapes.meshes.length);let freed=0,materials=0
  group.children.forEach((c,i)=>{assert.equal(c.geometry.attributes.position.array,shapes.meshes[i].position);assert.equal(c.geometry.index.array,shapes.meshes[i].index);assert.equal(c.material,paint.get(c.name));c.geometry.addEventListener('dispose',()=>freed++)})
  for(const m of paint.values())m.addEventListener('dispose',()=>materials++)
  assert.deepEqual(group.position.toArray(),[...shapes.origin]);dispose();dispose();assert.equal(freed,shapes.meshes.length);assert.equal(materials,0);assert.equal(group.children.length,0)
})
