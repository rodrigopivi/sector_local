import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createServer} from 'vite'
import {Mesh,MeshStandardMaterial,Raycaster,Texture,Vector3} from 'three/webgpu'

// ENV_41: the defects reported on 18 December 2026. Passage mouth, Cathedral
// platform and footings, and the San Francisco seam at the passage corner.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true},logLevel:'error'})
const load=name=>server.ssrLoadModule('/src/'+name+'.ts')
const {cathedral:frame,groundSampler,passageFloor}=await load('traversal')
const {basilica}=await load('cathedralModel/basilica'),{named}=await load('cathedralModel/cathedral'),{unpack}=await load('cathedralModel/packed')
const {cobbles,cathedralPaving,passagePaving}=await load('terraces')
const {sidewalkPaving}=await load('passageDining')
const {lane,sidewalks,streetLevel,mouthEnd,cornerWraps,cornerWrap}=await load('passageLayout')
const {cathedralLift,basilicaSteps,passageOffset,westGrade}=await load('elevations')
const {buildDistrict}=await load('sanFrancisco/route')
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
  // Santa Catalina goes through on its cobbles too (ENV_89).
  assert.equal(passageFloor({x:-56,z:-120.7}),streetLevel+passageOffset(-56,-120.7))
})

test('the Cathedral floor stays under the platform and its end footings reach the plaza',()=>{
  const {root}=basilica(stone,unpack(named,new Uint8Array(gunzipSync(readFileSync('src/cathedralModel/cathedral.bin'))).buffer))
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
  // reaches the plaza instead of stopping above the lower treads. The model
  // has no underside, so measure its two sides 2 cm above the square.
  for(const s of [-1,1])for(const z of [1.6,13.7]){
    const side=(from,to)=>new Raycaster(new Vector3(s*from,.02,z),new Vector3(s*to,0,0),0,8).intersectObject(root,true)[0]?.point.x*s
    const outer=side(51,-1),inner=side(42,1)
    assert.ok(outer>47.5 && outer<48.3 && inner<46.6,`footing floats at ${s},${z}: ${inner} to ${outer}`)
  }
})

test('the San Francisco seam stays inside the passage corner',()=>{
  const {group}=buildDistrict({layout:district,stone})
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

test('the passage-mouth sidewalks never lie flat on the cobbles',()=>{
  // ENV_43: flush paving shared the road's face and flickered.
  const g=sidewalkPaving(),pos=g.getAttribute('position'),index=g.getIndex()
  let flat=0
  for(let t=0;t<index.count;t+=3){
    const ys=[0,1,2].map(k=>index.getX(t+k)).map(i=>[pos.getX(i),pos.getY(i),pos.getZ(i)])
    if(ys.every(([x,y,z])=>x>lane.east-.01 && z<lane.rear && Math.abs(y-streetLevel)<1e-5))flat++
  }
  assert.equal(flat,0)
})

test('both plaza corners carry a continuous sidewalk around the corner building',()=>{
  // ENV_43: the outer walks used to ramp into the cobbles at the plaza.
  for(const w of cornerWraps){
    const at=(u,v)=>({x:w.x+u*w.side,z:w.z+v})
    // Height above the cobbles, which slope down the west street.
    const rise=p=>ground(p)-streetLevel-westGrade(p.x,p.z)
    // Raised along the street face, round the corner and along the plaza face.
    for(const [u,v] of [[1,-1],[1,.3],[.9,.9],[.3,1],[-1,1],[-Math.abs(w.exit-w.x)+.3,1]]){
      const p=at(u,v)
      assert.ok(Math.abs(rise(p)-.095)<.012,`not raised at ${u},${v}: ${rise(p)}`)
    }
    // Rounded: the curb follows a quarter circle about the building corner.
    for(const a of [.2,.6,1,1.4]){
      const out=at((w.width+.3)*Math.cos(a),(w.width+.3)*Math.sin(a)),inn=at((w.width-.3)*Math.cos(a),(w.width-.3)*Math.sin(a))
      assert.ok(Math.abs(rise(out))<.003 && rise(inn)>.09,'corner '+a)
    }
    // Paving and floor agree; no riser anywhere across the corner.
    const mesh=new Mesh(sidewalkPaving())
    for(let u=-Math.abs(w.exit-w.x)+.05;u<w.width+.3;u+=.173)for(let v=-1.5;v<w.width+.3;v+=.161){
      const p=at(u,v),y=down([lanes[0],mesh],p.x,p.z)
      if(y===undefined)continue
      assert.ok(Math.abs(y-ground(p))<.015,`paving ${y} vs floor ${ground(p)} at ${u.toFixed(2)},${v.toFixed(2)}`)
    }
    let last
    for(let a=0;a<=Math.PI/2+1e-9;a+=.02){
      const y=rise(at(w.width*.5*Math.cos(a),w.width*.5*Math.sin(a)))
      if(last!==undefined)assert.ok(Math.abs(y-last)<.001)
      last=y
    }
  }
})
