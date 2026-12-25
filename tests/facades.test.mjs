import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createServer} from 'vite'
import {MeshStandardMaterial,Raycaster,Texture,Vector3} from 'three/webgpu'

const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
// The fourth corner is La Compañía once General Morán is open (ENV_74). Look at the closed one.
globalThis.location={search:'?moran=off'}
const {streets}=await server.ssrLoadModule('/src/streets.ts')
const {portales}=await server.ssrLoadModule('/src/portales.ts')
const {frontage,stairPlan}=await server.ssrLoadModule('/src/portalStairs.ts')
const {lane,approaches}=await server.ssrLoadModule('/src/passageLayout.ts')
const {bayLayout}=await server.ssrLoadModule('/src/bays.ts')
const {basilica}=await server.ssrLoadModule('/src/cathedralModel/basilica.ts')
const {named}=await server.ssrLoadModule('/src/cathedralModel/cathedral.ts'),{unpack}=await server.ssrLoadModule('/src/cathedralModel/packed.ts')
await server.close()
delete globalThis.location
const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
const street=streets(stone)
street.updateMatrixWorld()
function depths(root,origin,direction){
  return new Raycaster(new Vector3(...origin),new Vector3(...direction)).intersectObject(root,true).map(hit=>hit.distance)
}
function single(hits,at){
  assert.equal(hits.filter(d=>Math.abs(d-at)<.0001).length,1,'expected one face at '+at+' in '+hits)
}

test('street door and window returns meet their surrounds without coincident faces',()=>{
  // Northwest elevation. Cast across the opening in the former overlap,
  // then in front of the stone where the projecting trim takes over.
  for(const [y,half] of [[1.63,.92],[7.07,.64]]){
    for(const sign of [-1,1])for(const z of [-74.021,-73.94])
      single(depths(street,[-75.025,y,z],[sign,0,0]),half)
  }
  for(const y of [3.61,7.07]){
    const hits=depths(street,[-74.81,y,-70],[0,0,-1])
    assert.ok(hits.length>=2 && hits[1]-hits[0]>.024,hits.join())
  }
})

test('all four corner ledges have one underside and cover the projecting corner',()=>{
  const corners=[...approaches.map(a=>[a.x,a.z]),[-56,59.9],[66,58]]
  for(const [i,[x,z]] of corners.entries()){
    const rise=[4.65,12.2/3,4.3,5.2][i]
    for(const [dx,dz] of [[-.081,-.067],[.12,.14],[.09,-.19]]){
      const hits=depths(street,[x-Math.sign(x)*dx,2,z-Math.sign(z)*dz],[0,1,0])
      single(hits,rise-.085-2)
      if(dx<0)single(hits,rise-.78-2)
    }
  }
})

test('arcade door linings and side windows have a single exposed reveal',()=>{
  for(const name of ['Flores','Municipal','San Agustín']){
    const {length}=frontage(name)
    const group=portales(name,length,15,6.8,stone)
    group.updateMatrixWorld()
    const {centers,pitch:spacing}=bayLayout(length,15,6.8)
    const {x,lane:width}=stairPlan(centers,spacing,6.8)
    // The arcade and stair landing share a single walking surface.
    for(const floor of [0,6.8]){
      for(const z of [-5.787,-5.724])
        single(depths(group,[x-(floor?0:width),floor+.58,z],[0,-1,0]),.5)
    }
    // Use the middle commercial bay on both floors.
    for(const y of [1.763,8.563])for(const sign of [-1,1]){
      for(const z of [-5.91,-6.25]){
        const h=depths(group,[0,y,z],[sign,0,0])
        assert.ok(h[0]>.8 && h[0]<1.3)
        single(h,h[0])
      }
      const pitch=name==='Flores'?3.6:name==='Municipal'?3.75:4
      single(depths(group,[sign*(length/2-.017),y,-5.75-pitch/2],[0,0,1]),y>6?.805:.71)
    }
  }
})

test('the rear gate lintel does not duplicate the two flanking walls',()=>{
  for(const x of [lane.gate-7.25,lane.gate+.34,lane.gate+6.42])
    single(depths(street,[x,8.81,lane.rear-3],[0,0,1]),3)
})

test('the six arcade corners have one front cap and a separate stone return',()=>{
  for(const name of ['Flores','Municipal','San Agustín']){
    const {length}=frontage(name)
    const group=portales(name,length,15,6.8,stone)
    group.updateMatrixWorld()
    for(const sign of [-1,1])for(const y of [2.17,8.93]){
      const x=sign*(length/2-.031)
      const hits=depths(group,[x,y,-4],[0,0,-1])
      single(hits,1.75)
      assert.ok(hits[0]<1.71)
      single(depths(group,[sign*(length/2+1),y,-5.972],[-sign,0,0]),1)
    }
    const sidePitch=name==='Flores'?3.6:name==='Municipal'?3.75:4
    for(const sign of [-1,1]){
      const z=-5.75-sidePitch*(sign===1?1.5:name==='Flores'?3.5:2.5)
      single(depths(group,[sign*(length/2+.031),.62,z],[0,0,-1]),2.19/2)
      single(depths(group,[sign*(length/2-.032),3,z],[0,1,0]),1.43)
    }
    const {pitch}=bayLayout(length,15,6.8)
    // Centre bay, variant (7+1)%3 = 2.
    const half=Math.min(2.48,pitch*.39)/2
    for(const sign of [-1,1])
      single(depths(group,[sign*3,3.837,-5.052],[-sign,0,0]),3-half-.26)
  }
})

test('street plinths, restaurant ends and rear doorway have unique exterior faces',()=>{
  for(const [x,z,sign] of [[lane.west,-74,-1],[lane.east,-72,1]]){
    single(depths(street,[x-sign*.083,.317,z+1],[0,0,-1]),1)
    single(depths(street,[x+sign*2,3.14,lane.shops-.8],[-sign,0,0]),2)
    single(depths(street,[lane.gate,2.17,lane.rear+.143],[sign,0,0]),1.55)
  }
})

test('both Cathedral side arches support every projecting column down to pavement',()=>{
  const length=frontage('Cathedral').length
  const {root}=basilica(stone,unpack(named,new Uint8Array(gunzipSync(readFileSync('src/cathedralModel/cathedral.bin'))).buffer))
  root.updateMatrixWorld()
  for(const s of [-1,1])for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1]){
    const z=7.65-s*(a*6.05+b*.82)
    const x=s*(length/2-.6+c*3)
    // The square lies 1.02 m below the platform. The pads of the Blender model stand .70 to .74 m from these points.
    for(const y of [-.99,-.3,.19,.61,.78]){
      const hit=depths(root,[x,y,z],[-s*c,0,0])[0]
      assert.ok(hit<.74,'missing footing at '+[x,y,z]+' distance '+hit)
    }
  }
})
