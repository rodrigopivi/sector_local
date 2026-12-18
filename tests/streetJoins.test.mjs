import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {Mesh,MeshStandardMaterial,Raycaster,Texture,Vector3} from 'three/webgpu'

// ENV_41: the defects reported on 18 December 2026. Passage mouth, Cathedral
// platform and footings, and the San Francisco seam at the passage corner.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {cathedral:frame,groundSampler,passageFloor}=await load('traversal')
const {cathedral}=await load('cathedral')
const {cobbles,cathedralPaving,passagePaving}=await load('terraces')
const {sidewalkPaving}=await load('passageDining')
const {lane,sidewalks,streetLevel,mouthEnd}=await load('passageLayout')
const {cathedralLift,basilicaSteps,passageOffset}=await load('elevations')
const {routePreview}=await load('sanFrancisco/route')
const {district}=await load('sanFrancisco/contracts')
await server.close()
const ground=groundSampler()
const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
const lanes=[new Mesh(cobbles()),new Mesh(passagePaving()),new Mesh(sidewalkPaving())]
const down=(meshes,x,z)=>new Raycaster(new Vector3(x,5,z),new Vector3(0,-1,0)).intersectObjects(meshes)[0]?.point.y
const [farWalk,nearWalk]=[sidewalks[2],sidewalks[3]]

test('Calle San Francisco keeps its cobbles, curbs and sidewalks through the passage mouth',()=>{
  // The rendered paving is the surface the player and residents walk on.
  for(let z=mouthEnd+.02;z<lane.rear+1.5;z+=.173)for(let x=lane.east+.05;x<farWalk.wall-.05;x+=.131){
    const y=down(lanes,x,z)
    assert.ok(y!==undefined,'no paving at '+[x,z])
    // Two triangles cannot follow a curb that also ramps. Elsewhere the
    // paving matches the floor to 2 mm.
    const ramp=z<mouthEnd+1.25 || (z>lane.shops-.6 && z<lane.shops) || (z>lane.rear && z<lane.rear+1.2)
    const warped=ramp && (Math.abs(x-farWalk.edge)<.23 || Math.abs(x-nearWalk.edge)<.23)
    assert.ok(Math.abs(y-ground({x,z}))<(warped?.025:.002),`paving ${y} vs floor ${ground({x,z})} at ${x.toFixed(2)},${z.toFixed(2)}`)
  }
  for(let z=lane.shops+.1;z<lane.rear-.1;z+=.5){
    // Cobbles between the curbs, the threshold on the near side and the
    // raised far sidewalk, as on both sides of the mouth.
    for(let x=nearWalk.edge+.05;x<farWalk.edge-.05;x+=.4)assert.equal(passageFloor({x,z}),streetLevel)
    assert.ok(Math.abs(passageFloor({x:farWalk.wall-.5,z})-streetLevel-.095)<1e-9)
    assert.equal(passageFloor({x:nearWalk.wall+.5,z}),lane.level)
    // No riser anywhere across the street: the curbs are sloped kerbs.
    let last
    for(let x=lane.east+.01;x<farWalk.wall;x+=.02){
      const y=passageFloor({x,z})
      if(last!==undefined)assert.ok(Math.abs(y-last)<.01,'step at '+x)
      last=y
    }
  }
  // The far sidewalk drops flush to meet the district's first section.
  assert.ok(Math.abs(ground({x:71.5,z:mouthEnd+.01})-ground({x:71.5,z:mouthEnd-.01}))<.003)
  // Santa Catalina still crosses on the passage paving.
  assert.equal(passageFloor({x:-56,z:-120.7}),lane.level+passageOffset(-56,-120.7))
})

test('the Cathedral floor stays under the platform and its end footings reach the plaza',()=>{
  const {root}=cathedral(frame.length,52,stone)
  root.position.y=cathedralLift
  root.updateMatrixWorld(true)
  const deck=basilicaSteps[0]
  // No face of the model shares the top tread or its riser.
  const tread=new Mesh(cathedralPaving())
  for(const x of [-30,-5,20,41])for(const z of [2,8,14.9]){
    const hits=new Raycaster(new Vector3(x,3,z),new Vector3(0,-1,0)).intersectObjects([root,tread],true)
    const top=hits.filter(h=>Math.abs(h.point.y-deck.top)<.004)
    assert.equal(top.length,1,`${top.length} faces at the tread top ${x},${z}`)
  }
  for(const x of [-30,0,30]){
    const hits=new Raycaster(new Vector3(x,deck.top-.05,deck.front+3),new Vector3(0,0,-1)).intersectObjects([root,tread],true)
    assert.ok(Math.abs(hits[0].point.z-deck.front)<1e-6)
    assert.ok(!hits[1] || hits[1].point.z<deck.front-.05,'model face on the top riser')
  }
  // Under each end-arch footing, past the platform edge, solid stone
  // reaches the plaza instead of stopping above the lower treads.
  for(const s of [-1,1])for(const z of [1.6,13.7])for(const u of [46.6,47.5]){
    const hit=new Raycaster(new Vector3(s*u,-.3,z),new Vector3(0,1,0)).intersectObject(root,true)[0]
    assert.ok(hit && hit.point.y<.02,`footing floats at ${s*u},${z}: ${hit?.point.y}`)
  }
})

test('the San Francisco seam stays inside the passage corner',()=>{
  const {group}=routePreview({layout:district,stone})
  group.updateMatrixWorld(true)
  let seam
  group.traverse(o=>{if(o.isMesh && o.geometry.type==='BoxGeometry' && Math.abs(o.position.z+126)<1e-6)seam=o})
  assert.ok(seam,'seam not found')
  seam.geometry.computeBoundingBox()
  const box=seam.geometry.boundingBox.clone().applyMatrix4(seam.matrixWorld)
  // 2 cm behind the passage building's end wall at X 58 and below its roof.
  assert.ok(box.max.x<=lane.east-.015)
  assert.ok(box.max.y<=6.8)
})
