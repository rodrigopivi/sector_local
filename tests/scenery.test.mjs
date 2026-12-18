import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
import {Mesh,MeshStandardNodeMaterial,Scene,Texture} from 'three/webgpu'

test('street KTX2 maps have aligned mip chains and color transfer functions',()=>{
  let bytes=0
  for(const key of ['diff','nor_gl','arm']){
    const path='assets/runtime/scenery/'+key
    const data=readFileSync(path+'.ktx2')
    assert.equal(data.subarray(0,12).toString('hex'),'ab4b5458203230bb0d0a1a0a')
    assert.equal(data.readUInt32LE(20),1024)
    assert.equal(data.readUInt32LE(24),1024)
    assert.equal(data.readUInt32LE(40),11)
    const dfd=data.readUInt32LE(48)
    assert.equal(data[dfd+14],key==='diff'?2:1)
    for(let i=0;i<11;i++){
      const offset=Number(data.readBigUInt64LE(80+i*24))
      const length=Number(data.readBigUInt64LE(88+i*24))
      assert.ok(length>0 && offset+length<=data.length)
    }
    bytes+=readFileSync(path+'.jpg').length
  }
  assert.ok(bytes<500000)
})

test('detail arriving in rain replaces both road materials without clearing the weather',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {createRain}=await server.ssrLoadModule('/src/rain.ts')
  const stone=()=>new MeshStandardNodeMaterial({map:new Texture(),roughnessMap:new Texture(),normalMap:new Texture()})
  const scene=new Scene(),old=stone(),street=new Mesh(undefined,old),next=stone()
  scene.add(street)
  const rain=createRain(scene,stone(),street,false)
  rain.enable(true)
  rain.replaceRoad(next)
  assert.notEqual(street.material,next)
  assert.equal(street.material.map,next.map)
  assert.equal(street.material.roughnessMap,next.roughnessMap)
  assert.ok(scene.getObjectByName('Lluvia').visible)
  rain.enable(false)
  assert.equal(street.material,next)
})

test('arcade bounds follow rotated rows and only cull the player view',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {cullArcades}=await server.ssrLoadModule('/src/renderer.ts')
  const {Box3,Vector3,PerspectiveCamera,WebGPUCoordinateSystem,WebGLCoordinateSystem}=await import('three/webgpu')
  const row=new Mesh(),scene=new Scene(),eye=new PerspectiveCamera(60,1,.25,500)
  const bounds=new Box3(new Vector3(-60,0,-2),new Vector3(60,12,2))
  let draw
  const calls=[]
  cullArcades({setRenderObjectFunction(fn){draw=fn},renderObject(...args){calls.push(args)}},eye,new Map([[row,bounds]]))
  for(const system of [WebGPUCoordinateSystem,WebGLCoordinateSystem]){
    eye.coordinateSystem=system
    eye.updateProjectionMatrix()
    eye.position.set(10,2,0)
    eye.updateMatrixWorld()
    row.matrixWorld.makeTranslation(10,0,8)
    calls.length=0
    draw(row,scene,eye)
    assert.equal(calls.length,0)
    assert.equal(row.visible,true)
    draw(row,scene,eye.clone())
    draw(new Mesh(),scene,eye)
    assert.equal(calls.length,2)
    // One end crosses into view even though the row's center remains behind us.
    row.matrixWorld.makeRotationY(Math.PI/2).setPosition(10,0,8)
    const args=[row,scene,eye,row.geometry,row.material,null,null,{},'pass']
    draw(...args)
    assert.deepEqual(calls[2],args)
    eye.rotation.y=Math.PI
    eye.updateMatrixWorld()
    row.matrixWorld.makeTranslation(10,0,8)
    draw(row,scene,eye)
    assert.equal(calls.length,4)
    eye.rotation.y=0
  }
})

test('distant arcades retain all tile tops, arches and detail near either end',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {portales}=await server.ssrLoadModule('/src/portales.ts')
  const {MeshStandardMaterial,PerspectiveCamera}=await import('three/webgpu')
  const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
  const eye=new PerspectiveCamera(56,1,.25,500)
  for(const [name,bays] of [['Flores',15],['San Agustín',16],['Municipal',14]]){
    const group=portales(name,100,bays,6.8,stone)
    assert.equal(group.stairPlaques.length,1)
    assert.equal(group.stairPlaques[0].parent,group)
    group.position.set(5,0,9)
    group.rotation.y=Math.PI/2
    group.updateMatrixWorld()
    const look=(x,z,fov)=>{
      eye.position.set(x,1.65,z).applyMatrix4(group.matrixWorld)
      eye.fov=fov
      group.updateFloorDetail(eye)
    }
    look(0,60,56)
    const reduced=group.children.filter(m=>Number.isFinite(m.geometry.drawRange.count))
    assert.equal(reduced.length,1)
    const {index,attributes,drawRange}=reduced[0].geometry
    const far=drawRange.count
    assert.ok(index.count>attributes.position.count)
    for(const i of index.array)assert.ok(i<attributes.position.count)
    assert.equal(index.count-far,84*8*3)
    for(const i of index.array.subarray(far)){
      assert.ok(attributes.normal.getY(i)<.1)
      const y=attributes.position.getY(i)
      assert.ok([.089,6.889].some(h=>Math.abs(y-h)<.011))
    }
    for(const x of [-51,0,51]){
      look(x,-3,56)
      assert.equal(drawRange.count,Infinity)
    }
    look(0,60,33)
    assert.equal(drawRange.count,Infinity)
    look(0,60,56)
    assert.equal(drawRange.count,far)
    eye.position.y=8.55
    group.updateFloorDetail(eye)
    assert.equal(drawRange.count,Infinity)
  }
})

test('arcade batches reuse vertices without invalid indices or missing surface attributes',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {portales}=await server.ssrLoadModule('/src/portales.ts')
  const {MeshStandardMaterial}=await import('three/webgpu')
  const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
  const {fronts}=JSON.parse(readFileSync('tasks/evidence/REF_01/plan.json','utf8'))
  for(const [name,[[x,z],[u,v]]] of Object.entries(fronts)){
    if(name==='Cathedral')continue
    const group=portales(name,Math.hypot(x-u,z-v),15,6.8,stone)
    let bytes=0,expanded=0
    for(const {geometry:g} of group.children){
      const count=g.getAttribute('position').count
      assert.equal(g.index.count%3,0)
      bytes+=g.index.array.byteLength
      for(const i of g.index.array)assert.ok(i<count)
      for(const key of ['position','normal','uv','color']){
        const attr=g.getAttribute(key)
        assert.equal(attr.count,count)
        assert.ok(attr.array.every(Number.isFinite))
        bytes+=attr.array.byteLength
        expanded+=g.index.count*attr.itemSize*attr.array.BYTES_PER_ELEMENT
      }
    }
    assert.ok(bytes<expanded*.8,name+' should save at least 20% including indices')
  }
})

test('All three portals’ gallery seats leave an open frame and a clear aisle on both sides',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {portales}=await server.ssrLoadModule('/src/portales.ts')
  const {MeshStandardMaterial,Raycaster,Vector3}=await import('three/webgpu')
  const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
  const floor=6.8
  for(const name of ['Municipal','Flores','San Agustín']){
    const gallery=portales(name,102,15,floor,stone)
    gallery.updateMatrixWorld()
    const cast=(x,h,z,dx,dy,dz,range)=>new Raycaster(
      new Vector3(x,floor+h,z),new Vector3(dx,dy,dz),0,range
    ).intersectObject(gallery,true)
    for(const [z,front] of [[-.93,-1],[-4.04,1]]){
      // A ray through the leg plane passes under the iron scroll.
      assert.equal(cast(.76,.21,z-.1,0,0,1,.2).length,0)
      assert.ok(cast(0,.9,z+.06*front,0,-1,0,.4).length)
      assert.ok(cast(0,.69,z,0,0,-front,.4).length)
    }
    for(const z of [-1.85,-2.6,-3.3]){
      for(const h of [.25,.65,1.1,1.75]){
        assert.equal(cast(-50,h,z,1,0,0,100).length,0)
      }
    }
  }
})

test('arcade ring profiles track each storey and Flores lanterns sit on their brackets',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {archProfile,archStones}=await server.ssrLoadModule('/src/arcadeFinish.ts')
  const {bayLayout}=await server.ssrLoadModule('/src/bays.ts')
  const {portales}=await server.ssrLoadModule('/src/portales.ts')
  const {MeshStandardMaterial,Raycaster,Vector3}=await import('three/webgpu')
  const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
  assert.equal(archStones%2,1,'one central keystone')
  for(const count of [14,15,16]){
    const floor=6.8
    const {columns,radius,pier,spring}=bayLayout(102,count,floor)
    for(const upper of [false,true]){
      const ring=archProfile(radius,pier,spring,floor,upper)
      assert.ok(ring.r>=radius && ring.rise>0)
      assert.ok(ring.r+ring.rise+ring.width+.145<floor)
    }
    const run=portales('Flores',102,count,floor,stone)
    run.updateMatrixWorld()
    for(const x of columns){
      const hits=new Raycaster(new Vector3(x,floor+1,2.22),new Vector3(0,-1,0),0,2)
        .intersectObject(run,true)
      const glass=hits.find(h=>h.object.material.emissive.getHex()!==0)
      assert.ok(glass && glass.point.y>floor-.79)
      assert.ok(hits.some(h=>h.point.y<glass.point.y && Math.abs(h.point.y-(floor-.79))<.05))
    }
  }
})

test('arcade tiles have a continuous recessed edge and no buried bottom faces',async()=>{
  const {arcadeTile}=await import('../src/stone.ts')
  const {Vector3}=await import('three/webgpu')
  for(const width of [.8,1,1.2]){
    const tile=arcadeTile(width,.931)
    tile.computeBoundingBox()
    const size=tile.boundingBox.getSize(new Vector3())
    assert.ok(size.distanceTo(new Vector3(width,.02,.931))<1e-6)
    const {position,normal}=tile.attributes
    const v=i=>new Vector3().fromBufferAttribute(position,i)
    const triangles=tile.index.array
    assert.equal(triangles.length,18*3)
    for(let j=0;j<triangles.length;j+=3){
      const [a,b,c]=triangles.subarray(j,j+3)
      const face=v(b).sub(v(a)).cross(v(c).sub(v(a))).normalize()
      assert.ok(face.y>=0)
      for(const i of [a,b,c]){
        const n=new Vector3().fromBufferAttribute(normal,i)
        assert.ok(n.dot(face)>.55)
        if(face.y>0){
          assert.equal(n.y,1)
          assert.ok(position.getY(i)>-.009)
        }
      }
    }
  }
})

test('arcade draws trim only trailing hidden bays and restore the full shadow row',async t=>{
  const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
  t.after(()=>server.close())
  const {cullArcades}=await server.ssrLoadModule('/src/renderer.ts')
  const {BoxGeometry,InstancedMesh,Matrix4,PerspectiveCamera,WebGPUCoordinateSystem,WebGLCoordinateSystem}=await import('three/webgpu')
  const eye=new PerspectiveCamera(90,1,.25,200)
  const row=new InstancedMesh(new BoxGeometry(),undefined,4)
  for(const [i,x] of [-15,0,5.4,15].entries())row.setMatrixAt(i,new Matrix4().makeTranslation(x,0,0))
  row.computeBoundingBox()
  row.matrixWorld.makeTranslation(0,0,-5)
  const counts=[]
  let draw,fail=false
  cullArcades({
    setRenderObjectFunction(fn){draw=fn},
    renderObject(mesh){
      counts.push(mesh.count)
      if(fail)throw Error('draw failed')
    }
  },eye,new Map([[row,row.boundingBox]]))
  for(const system of [WebGPUCoordinateSystem,WebGLCoordinateSystem]){
    counts.length=0
    eye.coordinateSystem=system
    eye.updateProjectionMatrix()
    const look=x=>{
      eye.position.x=x
      eye.updateMatrixWorld()
      draw(row,null,eye)
      assert.equal(row.count,4)
    }
    look(0) // The third bay clips the right edge. Keep the hidden first bay too.
    draw(row,null,eye.clone())
    look(15)
    look(-15)
    look(-8) // The full box intersects, but the view falls between bays.
    assert.deepEqual(counts,[3,4,4,1])
    fail=true
    assert.throws(()=>look(0),/draw failed/)
    assert.equal(row.count,4)
    fail=false
  }
})
