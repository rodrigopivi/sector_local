import test from 'node:test'
import assert from 'node:assert/strict'
import {DepthTexture,DirectionalLight,LinearFilter,NearestFilter,PerspectiveCamera,WebGPUCoordinateSystem} from 'three/webgpu'
import {createServer} from 'vite'

// CORE_59: the shadow at the feet of the player has small points, and the card blends them.
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},logLevel:'silent'})
const {PlazaShadows,layers}=await server.ssrLoadModule('/src/lighting.ts'),{RIDE}=await server.ssrLoadModule('/src/follow.ts')
await server.close()

function sun({fov=RIDE.fov,aspect=16/9,far=700,fine}={}){
  const light=new DirectionalLight();light.position.set(86,55,56);light.shadow.mapSize.set(1536,1536);light.shadow.camera.far=530
  const camera=new PerspectiveCamera(fov,aspect,.18,far);camera.coordinateSystem=WebGPUCoordinateSystem
  const s=new PlazaShadows(light,{cascades:3,maxFar:185,lightMargin:170});s.fade=true;if(fine)s.fine=fine
  s.setup({camera,renderer:{coordinateSystem:WebGPUCoordinateSystem}});return s
}
const points=s=>s.lights.map(({shadow})=>200*shadow.camera.right/shadow.mapSize.width)

test('the points at the feet of the player are under 3 cm wide, also on a phone and at full speed',()=>{
  assert.ok(points(sun({fine:2048}))[0]<2)
  assert.ok(points(sun({aspect:2.2}))[0]<3)
  const s=sun({fine:2048});s.updateFrustums();s.camera.fov=RIDE.fov+RIDE.fovGain;s.updateFrustums();assert.ok(points(s)[0]<3)
})
test('the layers end where they should and still reach as far as before',()=>{
  const ends=s=>s.breaks.map(v=>Math.round(v*Math.min(185,s.camera.far)))
  assert.deepEqual(ends(sun()),[...layers.ends,185])
  assert.ok(ends(sun({far:40})).every(v=>v<=40))
  // The near layer reaches past the camera, the player and the longest shadow of the player.
  assert.ok(layers.ends[0]>=12)
})
test('only the near and the middle map get more points, and every map is blended',()=>{
  const s=sun({fine:2048});assert.deepEqual(s.lights.map(l=>l.shadow.mapSize.width),[2048,2048,1536])
  s.lights.forEach(({shadow},i)=>{
    assert.equal(shadow.radius,layers.soft[i])
    const depthTexture=new DepthTexture(4,4);assert.equal(depthTexture.magFilter,NearestFilter)
    try{shadow.filterNode({depthTexture})}catch{/* Three wants a whole shader for the rest. */}
    assert.deepEqual([depthTexture.magFilter,depthTexture.minFilter],[LinearFilter,LinearFilter])
  })
})
