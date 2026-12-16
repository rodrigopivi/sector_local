import assert from 'node:assert/strict'
import test from 'node:test'
import {createServer} from 'vite'
import {PerspectiveCamera,MeshStandardMaterial,Texture,Raycaster,Vector3} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true}})
const {createTraversal,collisionLayout}=await server.ssrLoadModule('/src/traversal.ts')
const {followCamera}=await server.ssrLoadModule('/src/follow.ts')
const {portales}=await server.ssrLoadModule('/src/portales.ts')
await server.close()
const floor=6.8
const counts={Flores:15,Municipal:15,'San Agustín':15}
const stone=new MeshStandardMaterial({map:new Texture(),normalMap:new Texture(),roughnessMap:new Texture()})
for(const [i,name] of Object.keys(counts).entries()){
  test(name+' tread surfaces and headroom agree with both runs',()=>{
    const edge=collisionLayout(counts,floor).galleries[i],s=edge.stair
    const root=portales(name,edge.length,15,floor,stone)
    root.updateMatrixWorld()
    const down=new Vector3(0,-1,0)
    for(const upper of [false,true])for(let k=0;k<s.steps;k++){
      const sign=upper?1:-1
      const z=(upper?s.back:s.front)+sign*(k+.5)*s.going
      const y=.08+(upper?floor:0)+s.rise*s.tread(z,upper)
      const hits=new Raycaster(new Vector3(s.x+sign*s.lane,y+2.9,z),down,0,3).intersectObject(root,true)
      assert.ok(hits.length && Math.abs(hits[0].point.y-y)<.002,'tread '+k+' at '+y+' hit '+hits[0]?.point.y)
    }
  })
  for(const [count,hz] of [[15,60],[14,30],[17,30]])test(name+' round trip, '+count+' bays at '+hz+' Hz',()=>{
    const bays={...counts,[name]:count}
    const edge=collisionLayout(bays,floor).galleries[i],s=edge.stair
    const a=s.x-s.lane,b=s.x+s.lane,landing=(s.back+s.end)/2
    const p=createTraversal(bays,floor,edge.world(a,-2.6))
    assert.deepEqual(structuredClone(p.blocks),p.blocks)
    const camera=new PerspectiveCamera(),rig=followCamera(camera,p.blocks)
    const near=(v,w)=>assert.ok(Math.abs(v-w)<.033,JSON.stringify({v,w,local:edge.local(p.feet)}))
    function go(x,z,target){
      const dest=edge.world(x,z)
      rig.center(Math.atan2(p.feet.x-dest.x,p.feet.z-dest.z))
      for(let frame=0;frame<70*hz;frame++){
        const dx=dest.x-p.feet.x,dz=dest.z-p.feet.z,d=Math.hypot(dx,dz)
        if(d<.015)break
        const speed=Math.min(hz===60?1.9:6.4,Math.sqrt(24*d),d*hz*.8)
        p.step(1/hz,dx/d*speed/6.4,dz/d*speed/6.4,true)
        rig.follow(p.feet,1/hz,false)
        assert.ok(!p.airborne,'unexpected drop')
        const eye=edge.local(camera.position)
        for(const upper of [false,true]){
          const axis=upper?b:a
          if(Math.abs(eye.x-axis)<s.lane/2 && eye.z>=s.back && eye.z<=s.front){
            const surface=.08+(upper?floor:0)+s.rise*s.tread(eye.z,upper)
            assert.ok(camera.position.y>surface+.08,'buried camera '+[camera.position.y,surface,eye.z])
          }
        }
      }
      p.stop()
      near(edge.local(p.feet).x,x)
      near(edge.local(p.feet).z,z)
      near(p.feet.y,target)
    }
    const upper=floor+.08,roof=floor*2+.01
    go(a,landing,upper)
    go(s.x,landing,upper)
    go(s.x,-2.6,upper)
    // Try to jump through the balcony railing before walking the gallery.
    for(let k=0;k<hz*2;k++)p.step(1/hz,Math.sin(edge.yaw),Math.cos(edge.yaw),true,k===6)
    assert.ok(edge.local(p.feet).z<-.6)
    near(p.feet.y,upper)
    go(s.x,-2.6,upper)
    for(const sign of [-1,1])go(sign*(edge.length/2-1),-2.6,upper)
    go(s.x,-2.6,upper)
    go(s.x,landing,upper)
    go(b,landing,upper)
    go(b,-2.6,roof)
    // Reach the rear parapet alongside the opening and try to cut through
    // the side guard. Stay on the roof until approaching from the top.
    go(s.x,-2.6,roof)
    go(s.x,s.middle,2*floor+.08)
    for(let k=0;k<hz;k++)p.step(1/hz,Math.cos(edge.yaw),-Math.sin(edge.yaw),true)
    assert.ok(edge.local(p.feet).x<b-s.lane/2)
    near(p.feet.y,2*floor+.08)
    go(s.x,-19.45,2*floor+.08)
    go(s.x,-2.6,roof)
    for(const sign of [-1,1])go(sign*(edge.length/2-1),-2.6,roof)
    go(b,-2.6,roof)
    for(let k=0;k<hz*2;k++)p.step(1/hz,Math.sin(edge.yaw),Math.cos(edge.yaw),true,k===6)
    assert.ok(edge.local(p.feet).z<-.6)
    near(p.feet.y,roof)
    go(b,landing,upper)
    go(a,landing,upper)
    go(a,-2.6,.101)
  })
}
