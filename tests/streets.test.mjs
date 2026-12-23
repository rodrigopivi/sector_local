import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { MeshStandardMaterial, Raycaster, Texture, Vector3 } from 'three/webgpu'

// These are the four invented corners. The open ones have their own tests in env_74 and env_84.
globalThis.location={search:'?moran=off&agustin=off'}

test('street corners keep the crossings clear and step back to a visible far block',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {streets}=await server.ssrLoadModule('/src/streets.ts')
  const root=streets(new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()}))
  root.updateMatrixWorld()
  function depth(x,z,dx,dz){
    const ray=new Raycaster(new Vector3(x,1.65,z),new Vector3(dx,0,dz))
    const hit=ray.intersectObject(root,true)[0]
    assert.ok(hit,'empty horizon from '+[x,z,dx,dz])
    return hit.distance
  }
  for(const sign of [-1,1]){
    for(const z of [-66,-62,51,54])assert.ok(depth(0,z,sign,0)>120)
    if(sign<0){
      for(const x of [-55,-54,-53])assert.equal(new Raycaster(new Vector3(x,1.65,-126),new Vector3(0,0,-1)).intersectObject(root,true).length,0)
      assert.equal(new Raycaster(new Vector3(65,1.65,-126),new Vector3(0,0,-1)).intersectObject(root,true).length,0)
      for(const x of [-45,55])assert.ok(depth(x,0,0,sign)>70 && depth(x,0,0,sign)<75)
      continue
    }
    for(const [center,side] of [[-51,1],[60,-1]]){
      for(const delta of [-2,0,2])assert.ok(depth(center+delta,0,0,sign)>120)
      const nearer=depth(center+side*6,0,0,sign)
      assert.ok(nearer>80 && nearer<105)
    }
  }
  assert.ok(root.children.length<=7)
  for(const mesh of root.children){
    assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
    mesh.geometry.computeBoundingBox()
    assert.ok(mesh.geometry.boundingBox.max.y<13)
  }
})

test('side street door panels stay opaque below inset fanlights within the street budget',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {streets}=await server.ssrLoadModule('/src/streets.ts')
  const root=streets(new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()}))
  root.updateMatrixWorld()
  // First lit doorway on the north terrace, viewed from inside the street.
  function surface(x,y){
    const ray=new Raycaster(new Vector3(x,y,-126),new Vector3(0,0,-1))
    return ray.intersectObject(root,true)[0]
  }
  // Sample the original north terrace behind the new restaurant row.
  const light=surface(-9.2,2.4)
  assert.ok(light.object.material.emissive.r>0)
  const {position,uv,paneInfo}=light.object.geometry.attributes
  assert.ok(light.object.material.emissiveNode)
  assert.equal(light.object.material.transparent,false)
  const variations=new Set()
  for(let i=0;i<position.count;i+=4){
    const width=new Vector3().fromBufferAttribute(position,i).distanceTo(new Vector3().fromBufferAttribute(position,i+1))
    const height=Math.abs(position.getY(i)-position.getY(i+2))
    assert.ok(Math.abs(width-paneInfo.getX(i)*5.1)<.011)
    assert.ok(Math.abs(height-paneInfo.getY(i)*5.1)<.011)
    variations.add(paneInfo.getZ(i))
    for(let k=0;k<4;k++){
      assert.equal(uv.getX(i+k),k%2)
      assert.equal(uv.getY(i+k),k<2?1:0)
      assert.equal(paneInfo.getZ(i+k),paneInfo.getZ(i))
      assert.equal(paneInfo.getW(i+k),paneInfo.getW(i))
    }
  }
  assert.ok(variations.size>10)
  // In the northwest street the first fanlight is on, the next is
  // dark and the upstairs windows reverse those states.
  function lamp(x,y){
    const ray=new Raycaster(new Vector3(x,y,-73.9),new Vector3(0,0,-1))
    const hit=ray.intersectObject(root,true)[0]
    assert.equal(hit.object,light.object)
    return paneInfo.getW(hit.face.a)
  }
  assert.equal(lamp(-74.8,3.6),1)
  assert.equal(lamp(-71.05,3.6),0)
  assert.equal(lamp(-74.8,7),0)
  assert.equal(lamp(-71.05,7),1)
  for(const x of [-10,-9.2]){
    const door=surface(x,1.5)
    assert.equal(door.object.material.emissive.r,0)
    assert.ok(door.distance<light.distance)
    assert.ok(door.distance>surface(-9.6,1.5).distance)
    assert.ok(door.distance-surface(-8.5,1.5).distance>.25)
  }
  // The narrower second entrance stays centered below its window.
  // Check both jambs and the stone between it and its wider neighbors.
  for(const sign of [-1,1]){
    const center=-4.8
    assert.ok(surface(center+sign*.58,.3).distance>4.25)
    assert.ok(surface(center+sign*.85,.3).distance<3.95)
    assert.ok(surface(center+sign*.58,1.5).distance>4.25)
    assert.ok(surface(center+sign*.85,1.5).distance<4.05)
    assert.ok(surface(center+sign*2.4,1.5).distance<4.05)
    assert.ok(surface(center+sign*4,1.5).distance>4.25)
  }
  let bytes=0
  for(const {geometry:g} of root.children){
    bytes+=g.index.array.byteLength
    for(const attr of Object.values(g.attributes))bytes+=attr.array.byteLength
    assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
  }
  assert.ok(bytes<=4248988,'street geometry bytes '+bytes)
})

test('terrace returns close setbacks and balcony rails face along the street',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {streets}=await server.ssrLoadModule('/src/streets.ts')
  const root=streets(new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()}))
  root.updateMatrixWorld()
  const hit=(x,y,z,dx,dz)=>new Raycaster(new Vector3(x,y,z),new Vector3(dx,0,dz)).intersectObject(root,true)[0]
  // The north terrace steps back after the third opening. The next
  // property's upper silhouette drops, but the lower wall stays closed.
  const left=hit(2.32,1.6,-126,0,-1),right=hit(2.48,1.6,-126,0,-1)
  assert.ok(Math.abs(right.distance-left.distance-.76)<.001)
  assert.ok(hit(2.32,6,-126,0,-1))
  assert.equal(hit(2.48,6,-126,0,-1),undefined)
  assert.ok(hit(3,2,-130.4,-1,0).distance<.61)
  // At street level the plinth wraps the pier, leaving a low threshold.
  const front=(x,y)=>hit(x,y,-70,0,-1)
  assert.ok(front(-75.025,.06).distance<4)
  assert.ok(front(-75.025,.3).distance>4.25)
  const stone=front(-73.15,.25)
  assert.ok(stone.distance<front(-73.15,.85).distance-.1)
  const colors=stone.object.geometry.getAttribute('color')
  const positions=stone.object.geometry.getAttribute('position')
  const corners=[stone.face.a,stone.face.b,stone.face.c].sort((a,b)=>positions.getY(a)-positions.getY(b))
  assert.ok(colors.getX(corners[0])<colors.getX(corners[2]))
  // Look at the right return of the first northwest balcony. A picket,
  // an open gap and a handrail should be distinguishable from the side.
  const side=(y,z)=>hit(-73.175,y,z,-1,0)?.distance??Infinity
  assert.ok(Math.abs(side(5.85,-73.65)-1)<.001)
  assert.ok(side(5.85,-73.55)>1.5)
  assert.ok(Math.abs(side(6.33,-73.55)-1)<.001)
  for(const mesh of root.children){
    const color=mesh.geometry.getAttribute('color')??mesh.geometry.getAttribute('paneInfo')
    assert.equal(color.normalized,true)
    assert.equal(color.itemSize,4)
    for(let i=0;i<color.count;i++){
      if(mesh.geometry.hasAttribute('paneInfo'))assert.ok([0,1].includes(color.getW(i)))
      else assert.equal(color.getW(i),1)
    }
  }
})

test('near street courses stop at joinery and contact follows actual trim edges',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {streets}=await server.ssrLoadModule('/src/streets.ts')
  const root=streets(new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()}))
  root.updateMatrixWorld()
  const detailed=root.children.filter(m=>m.geometry.hasAttribute('stoneFinish'))
  assert.equal(detailed.length,5)
  for(const {geometry:g} of detailed){
    const finish=g.getAttribute('stoneFinish')
    assert.equal(finish.count,g.getAttribute('position').count)
    assert.equal(finish.normalized,true)
    assert.equal(finish.array.byteLength,finish.count*4)
  }
  // First northwest opening. Inspect the whole hit face, since the shader
  // interpolates the two distances from its corner values.
  function face(x,y){
    const ray=new Raycaster(new Vector3(x,y,-70),new Vector3(0,0,-1))
    const {object,face:{a,b,c}}=ray.intersectObject(root,true)[0]
    const finish=object.geometry.getAttribute('stoneFinish')
    return [a,b,c].map(i=>Array.from(finish.array.slice(i*4,i*4+4)))
  }
  const door=face(-75.025,1.5)
  assert.ok(door.every(v=>v[3]===128)) // timber tag bypasses stone courses
  assert.ok(door.some(v=>v[2]>240) && door.some(v=>v[2]<120))
  assert.ok(face(-71.275,1.5).every(v=>v[3]===128 && v[2]===0)) // unlit neighbor
  for(const sign of [-1,1]){
    for(const [x,lit] of [[-75.025,true],[-71.275,false]]){
      const ray=new Raycaster(new Vector3(x,1.5,-74.15),new Vector3(sign,0,0))
      const {object,face:{a,b,c}}=ray.intersectObject(root,true)[0]
      const finish=object.geometry.getAttribute('stoneFinish')
      const corners=[a,b,c].map(i=>finish.array.slice(i*4,i*4+4))
      assert.ok(corners.every(v=>v[3]===(lit?64:255)))
      if(lit){
        assert.deepEqual(new Set(corners.map(v=>v[0])),new Set([0,255]))
        assert.ok(corners.some(v=>v[1]===255) && corners.some(v=>v[1]<120))
      }
    }
  }
  assert.ok(face(-75.025,3.95).every(v=>v[2]===0)) // solid lintel
  assert.ok(face(-74.025,1.5).every(v=>v[2]===190)) // upright
  assert.ok(face(-73.15,.25).every(v=>v[2]===255)) // base
  const end=face(-76.6,1.5)
  assert.ok(end.every(v=>v[0]===255 && v[2]===112))
  assert.ok(end.some(v=>v[1]===0))
  const inner=face(-73.15,1.5)
  assert.ok(inner.some(v=>v[0]===0) && inner.some(v=>v[1]===0))
  assert.ok(face(-73.15,4.22).some(v=>v[3]===0))
})

test('wood panels and straps have sloping returns and separate surface finishes',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {streets}=await server.ssrLoadModule('/src/streets.ts')
  const root=streets(new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()}))
  root.updateMatrixWorld()
  function front(offset,y){
    const ray=new Raycaster(new Vector3(-75.025+offset,y,-70),new Vector3(0,0,-1))
    const {object,face,distance}=ray.intersectObject(root,true)[0]
    const tag=object.geometry.getAttribute('stoneFinish').array[4*face.a+3]
    return {tag,distance,normal:face.normal}
  }
  for(const sign of [-1,1]){
    const panel=front(sign*.46,1.5)
    const slope=front(sign*.83,1.5)
    const rail=front(sign*.46,1.03)
    assert.equal(panel.tag,128)
    assert.equal(slope.tag,panel.tag)
    assert.ok(slope.normal.x*sign>.4 && slope.normal.z>0)
    assert.ok(slope.distance>panel.distance && slope.distance<panel.distance+.034)
    assert.equal(rail.tag,224)
    assert.ok(rail.distance<panel.distance-.03)
    assert.ok(front(sign*.46,1.08).normal.y>.5)
  }
  assert.equal(front(0,3.34).tag,160)
  assert.equal(front(0,6.33).tag,192)
  for(const mesh of root.children.slice(0,4)){
    const {position,normal,stoneFinish}=mesh.geometry.attributes
    assert.ok(mesh.material.roughnessNode && mesh.material.normalNode && mesh.material.metalnessNode)
    for(let i=0;i<position.count;i++){
      if(stoneFinish.array[i*4+3]!==224)continue
      assert.ok(Math.abs(new Vector3().fromBufferAttribute(normal,i).length()-1)<1e-5)
    }
  }
})
