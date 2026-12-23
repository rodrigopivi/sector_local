import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const load=path=>vite.ssrLoadModule(path)
const {MeshStandardMaterial,Texture,Raycaster,Vector3,DoubleSide}=await load('three/webgpu'),L=await load('/src/chili/layout.ts'),P=await load('/src/chili/park.ts'),{far}=await load('/src/chili/far.ts')
test.after(()=>vite.close())
const map=new Texture(),stone=()=>new MeshStandardMaterial({map,normalMap:map,roughnessMap:map}),groups=[P.park(stone()),far(stone())]
const meshes=groups.flatMap(g=>{const all=[];g.traverse(o=>{if(o.isMesh)all.push(o)});return all})
const inside=P.inside(L.outline)

test('the same surroundings are drawn every time',()=>{
  const again=[P.park(stone()),far(stone())].flatMap(g=>[...g.children])
  assert.deepEqual(again.map(m=>m.name),meshes.map(m=>m.name))
  for(const [i,m] of again.entries())for(const k of Object.keys(m.geometry.attributes))
    assert.equal(Buffer.compare(Buffer.from(m.geometry.attributes[k].array.buffer),Buffer.from(meshes[i].geometry.attributes[k].array.buffer)),0,`${m.name} ${k}`)
})
test('every number is finite and each area has its own name',()=>{
  assert.equal(groups[0].name,'Parque del Puente Grau');assert.equal(groups[1].name,'Riberas lejanas')
  assert.equal(new Set(meshes.map(m=>m.name)).size,meshes.length)
  for(const m of meshes)for(const [k,a] of Object.entries(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite),`${m.name} ${k}`)
})
test('nothing hangs lower than 2.6 m over the open ground',()=>{
  const bad=[]
  for(const m of meshes){
    const {array:p}=m.geometry.attributes.position,ix=m.geometry.index.array
    // Corners and the middle of every edge, so that long faces cannot cross unseen.
    const look=(x,y,z)=>{
      if(L.onDeck(x,z)&&Math.min(z-L.northEdge(x),L.southEdge(x)-z,x-L.deck.west)>.02&&y>L.road+.1&&y<L.road+2.6)bad.push([m.name,'deck',x,y,z])
      if(L.onAvenue(x,z)&&inside(x,z)>.02){const floor=L.avenueHeight(x,z);if(y>floor+.02&&y<floor+2.6)bad.push([m.name,'avenue',x,y,z])}
    }
    for(let i=0;i<ix.length;i+=3)for(let k=0;k<3;k++){
      const a=ix[i+k]*3,b=ix[i+(k+1)%3]*3
      if(k===0||p[a]>-460&&p[a]<-80&&p[a+2]>-660&&p[a+2]<-480){look(p[a],p[a+1],p[a+2]);look((p[a]+p[b])/2,(p[a+1]+p[b+1])/2,(p[a+2]+p[b+2])/2)}
    }
  }
  assert.deepEqual(bad.filter((_,i)=>i%Math.ceil(bad.length/12)===0).map(b=>b.map(v=>typeof v==='number'?+v.toFixed(2):v)),[],`${bad.length} points`)
})
test('the ground meets the plan along the open edges',()=>{
  const solid=meshes.filter(m=>/césped|Ladera sur · casas|La Marina sur · vías/.test(m.name))
  for(const m of solid)m.material.side=DoubleSide
  const under=(x,z,y)=>new Raycaster(new Vector3(x,y,z),new Vector3(0,-1,0),0,4).intersectObjects(solid)[0]?.point.y
  for(const [line,level] of [[P.northSide,P.slope],[P.southSide,P.hill]]){
    const l=P.measure(line)
    for(let s=3;s<l-3;s+=6){
      const a=P.along(line,s)
      // ENV_80. The park road leaves here.
      if(line===P.southSide&&a.z>L.mouthOfLoop[0][1]-1&&a.z<L.mouthOfLoop[1][1]+1)continue
      const x=a.x-a.tz*.9,z=a.z+a.tx*.9,y=level(x,z),got=under(x,z,y+1.4)
      assert.ok(got!==undefined&&Math.abs(got-y)<.5,`${x.toFixed(1)} ${z.toFixed(1)}: ${got} against ${y}`)
      assert.ok(Math.abs(L.land(a.x,a.z)-L.avenueHeight(a.x,a.z))<.25,`${a.x} ${a.z}`)
    }
  }
  // Both roads go on past the rail without a step. Since ENV_87 src/marina/build.ts draws that end.
  if(L.southEnd<-400)for(const line of ['west','east']){
    const x=L.lines[line].at(-1)[0],got=under(x,L.southEnd+.05,L.avenueStreet(x,L.southEnd)+1)
    assert.ok(Math.abs(got-L.avenueStreet(x,L.southEnd))<.03,`${line} ${got}`)
  }
})
test('a phone can hold it',()=>{
  const triangles=meshes.reduce((n,m)=>n+m.geometry.index.count/3,0),bytes=meshes.reduce((n,m)=>n+m.geometry.index.array.byteLength+Object.values(m.geometry.attributes).reduce((a,v)=>a+v.array.byteLength,0),0)
  assert.ok(triangles<150000,String(triangles));assert.ok(meshes.length<=20,String(meshes.length));assert.ok(bytes<14e6,String(bytes))
  assert.deepEqual(groups[1].children.filter(m=>m.castShadow).map(m=>m.name),[])
})
