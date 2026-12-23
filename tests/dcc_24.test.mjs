import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const at=await vite.ssrLoadModule('/src/puenteBolognesi/bridge.ts'),{MeshStandardMaterial,Texture,Matrix4,Raycaster,Vector3,DoubleSide}=await vite.ssrLoadModule('three/webgpu')
test.after(()=>vite.close())
const {bridge,stand,openings,piers,lamps,bays,deckHeight,railing,soffit,toPlaza,toBridge,depth}=at
const survey=JSON.parse(readFileSync(new URL('../references/puente-bolognesi/bridge.json',import.meta.url))),map=new Texture()
const source=()=>new MeshStandardMaterial({map,normalMap:map,roughnessMap:map})
const group=bridge(source()),[mesh,...rails]=group.children
// Look at it in bridge metres.
const back=new Matrix4().makeRotationY(stand.yaw).setPosition(stand.x,0,stand.z).invert()
const local=mesh.geometry.clone().applyMatrix4(back)
mesh.geometry=local;mesh.material.side=DoubleSide;group.updateMatrixWorld()
const hit=(from,to,far=300)=>new Raycaster(new Vector3(...from),new Vector3(...to).normalize(),0,far).intersectObject(mesh)
const spans=[...survey.riverArches,...survey.roadArches,survey.walkArch],near=(a,b,by,what)=>assert.ok(Math.abs(a-b)<by,`${what??''} ${a} ${b}`)

test('the bridge stands on the surveyed line and covers its length',()=>{
  const [a,b]=[survey.axis.origin,survey.axis.to]
  assert.deepEqual([stand.x,stand.z],a)
  near(stand.yaw,-Math.atan2(b[1]-a[1],b[0]-a[0]),1e-9)
  local.computeBoundingBox()
  near(local.boundingBox.min.x,survey.ends[0],.5);near(local.boundingBox.max.x,survey.ends[1],.5)
  assert.ok(local.boundingBox.min.y<survey.levels.riverbed-1)
})
test('six arches are open from side to side at the surveyed places',()=>{
  assert.equal(openings.length,6)
  spans.forEach(([x0,x1],i)=>{
    const y=survey.springings[i]-1,c=(x0+x1)/2
    assert.equal(hit([c,y,40],[0,0,-1],80).length,0,`${i}`)
    for(const x of [x0-.35,x1+.35])assert.ok(hit([x,y,40],[0,0,-1],80).length>0,`pillar at ${x}`)
    near(hit([c,y,0],[0,1,0])[0].point.y,survey.crowns[i],.03,'crown')
    near(hit([c,y,0],[1,0,0])[0].point.x,x1,.12,'side')
  })
})
test('the soffit given to the streets is the stone that is there',()=>{
  for(const o of openings)for(const u of [.1,.35,.5,.8])for(const t of [-4,0,3]){
    const s=o.west+(o.east-o.west)*u,p=toPlaza(s,t),top=hit([s,o.spring-.5,t],[0,1,0])[0].point.y
    near(soffit(p.x,p.z),top,.06,`${o.over} ${u}`)
  }
  const solid=toPlaza(7,0),beside=toPlaza(0,depth+1)
  assert.equal(soffit(solid.x,solid.z),undefined);assert.equal(soffit(beside.x,beside.z),undefined)
})
test('the roads of La Marina pass under arches 4 and 5 and the river under 2',()=>{
  for(const [x,z,over] of [[-504.7,53,'western road'],[-489,54,'eastern road'],[-532,51.5,'river']]){
    const {s}=toBridge(x,z),o=openings.find(o=>s>o.west&&s<o.east)
    assert.equal(o?.over,over)
  }
  for(const o of openings.slice(3,5))assert.ok(o.crown-survey.levels.laMarinaWest>7)
})
test('walls, vaults, towers and feet face the viewer',()=>{
  const faces=(from,to)=>{const h=hit(from,to)[0];return h&&h.face.normal.dot(new Vector3(...to).normalize())<0}
  for(const [from,to] of [[[7,-3,40],[0,0,-1]],[[7,-3,-40],[0,0,1]],[[-34.9,-3,40],[0,0,-1]],[[0,-6,0],[0,1,0]],[[-15,-7,1],[0,1,0]],[[0,-6.5,0],[1,0,0]],[[0,-6.5,0],[-1,0,0]],
    [[-21.8,-5,40],[0,0,-1]],[[-7.4,-3,40],[0,0,-1]],[[-21.8,-9,-40],[0,0,1]],[[-34.9,-9.5,40],[0,0,-1]],[[7.4,-7.7,40],[0,0,-1]],[[-21.8,20,5.5],[0,-1,0]],[[-60,-5,0],[1,0,0]],[[60,-5,0],[-1,0,0]]])assert.ok(faces(from,to),String(from))
  near(hit([-21.8,-5,40],[0,0,-1])[0].point.z,depth+survey.towers.beyondWall,.05,'tower')
})
test('the deck height follows the survey, and nothing stands between the railings',()=>{
  for(const [s,y] of survey.deck){near(deckHeight(s),y,1e-9);near(deckHeight(s,4),y+survey.sidewalkHeight,1e-9)}
  assert.equal(deckHeight(-90),survey.deck[0][1]);assert.equal(deckHeight(90),0)
  const p=local.getAttribute('position')
  for(let i=0;i<p.count;i++){
    const s=p.getX(i),t=p.getZ(i),y=p.getY(i)-deckHeight(s)
    if(y>.2&&y<2.6)assert.ok(Math.abs(t)>railing(s,t>0?1:-1)-.25,`${s} ${y} ${t}`)
  }
})
test('the railing follows the towers and stands on the slab',()=>{
  assert.equal(bays.length,2)
  for(const b of bays){near(railing((b.west+b.east)/2,1),survey.width.betweenRailings/2+survey.towers.railingBeyond,1e-9);assert.equal(railing((b.west+b.east)/2,-1),survey.width.betweenRailings/2)}
  const m=new Matrix4(),v=new Vector3()
  assert.ok(rails.reduce((n,r)=>n+r.count,0)>450)
  // More than 256 matrices do not fit in one WebGL 2 uniform block, and the bars vanish.
  for(const rail of rails)assert.ok(rail.isInstancedMesh&&rail.count<=256&&rail.geometry===rails[0].geometry)
  for(const rail of rails)for(let i=0;i<rail.count;i++){
    rail.getMatrixAt(i,m);v.setFromMatrixPosition(m).applyMatrix4(back)
    near(v.y,deckHeight(v.x,4),.01,'foot')
    near(Math.abs(v.z),railing(v.x,v.z>0?1:-1),.05,'line')
  }
})
test('pillar outlines hold the stone at the height of La Marina',()=>{
  const inside=(p,line)=>line.reduce((o,a,i)=>{const b=line[(i+1)%line.length];return (a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x?!o:o},false)
  assert.deepEqual(piers.map(p=>p.name).sort(),['east','p1','p2','p3','p4','p5','west'])
  for(const p of piers)for(const o of openings)for(const line of [p.outline])assert.ok(!inside(toPlaza((o.west+o.east)/2,0),line))
  for(const x of [-21.8,-7.4,7.4,22])assert.ok(piers.some(p=>inside(toPlaza(x,0),p.outline)),String(x))
  const y=survey.levels.laMarinaWest+.3
  for(const t of [4.5,5.3])assert.ok(piers.some(p=>inside(toPlaza(-7.4,t),p.outline)));assert.ok(hit([-7.4,y,40],[0,0,-1])[0].point.z>5.3)
})
test('lamps stand on the north side and use the byte the street lights at night',()=>{
  assert.equal(lamps.length,survey.lamps.s.length)
  lamps.forEach((l,i)=>{const {s,t}=toBridge(l.x,l.z);near(s,survey.lamps.s[i],1e-6);assert.ok(t<-4&&t>-survey.width.betweenRailings/2);near(l.y,deckHeight(s,t),.002)})
  const facade=readFileSync(new URL('../src/streetFacade.ts',import.meta.url),'utf8'),byte=+facade.match(/const lantern=(\d+)/)[1]
  assert.ok(local.getAttribute('stoneFinish').array.some((v,i)=>i%4===3&&v===byte))
})
test('the given level lifts everything, and the size stays small',()=>{
  const high=bridge(source(),-16),low=bridge(source()),y=m=>{m.geometry.computeBoundingBox();return m.geometry.boundingBox.max.y}
  near(y(high.children[0]),y(low.children[0])-16,1e-3)
  near(high.children[1].instanceMatrix.array[13],low.children[1].instanceMatrix.array[13]-16,1e-3)
  let bytes=0,triangles=0;const seen=new Set()
  for(const m of low.children){triangles+=m.geometry.index.count/3*(m.count??1);bytes+=m.instanceMatrix?.array.byteLength??0;if(seen.has(m.geometry))continue;seen.add(m.geometry);bytes+=m.geometry.index.array.byteLength;for(const a of Object.values(m.geometry.attributes))bytes+=a.array.byteLength}
  assert.ok(triangles<50000,String(triangles));assert.ok(bytes<1e6,String(bytes))
})
