// CORE_43 • Houses change their detail where it is too small to notice, not in front of the player.
import assert from 'node:assert/strict'
import test,{after} from 'node:test'
import {createServer} from 'vite'
import {MeshBasicMaterial,PerspectiveCamera} from 'three/webgpu'
const server=await createServer({server:{middlewareMode:true,watch:null,hmr:false,ws:false},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
after(()=>server.close())
test('a house shows its full parts long before the player reaches it',async()=>{
  const {houseParts}=await server.ssrLoadModule('/src/houseParts.ts')
  const triangle={position:[0,0,0,1,0,0,1,1,0],normal:[0,0,1,0,0,1,0,0,1],index:[0,1,2]}
  const many=[...Array(40)].flatMap(()=>triangle.index),part={...triangle,index:many,simple:triangle}
  const k=houseParts();k.place(part,0,0,0,0,1,1,1,1,1,1,1,0,1);k.lift(0)
  const mesh=k.mesh(new MeshBasicMaterial()),at=z=>{const c=new PerspectiveCamera();c.position.set(0,0,z);c.updateMatrixWorld();mesh.onBeforeRender(null,null,c);return mesh.geometry.instanceCount}
  const simple=at(70),full=at(3)
  assert.ok(full>simple)
  assert.equal(at(70),simple);assert.equal(at(47),full)
})

test('ground gets wet wherever rain falls',async()=>{
  const {eaves,openAreas,passageClearance}=await server.ssrLoadModule('/src/rain.ts')
  const step=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
  // The same sum as the wet materials. The coverage map reaches from x -67 and from z -129 to -43.
  const wet=(x,z,open,plaza)=>Math.max(step(0,.92,plaza),x>=-67&&z>=-129&&z<=-43?Math.min(1,Math.max(0,(open-.08)/.41)):0,
    ...openAreas.map(edges=>edges.reduce((m,[axis,dry,full])=>m*step(dry,full,axis==='x'?x:z),1)))
  const dry=[];let rained=0
  for(let z=-650;z<=66;z+=1.5)for(let x=-560;x<=330;x+=1.5){
    const open=passageClearance(x,z),plaza=Math.min(...eaves.map(e=>x*e.nx+z*e.nz+e.d))
    if(Math.max(open,plaza)<1)continue
    rained++;if(wet(x,z,open,plaza)<.9)dry.push([x,z])
  }
  assert.ok(rained>5000)
  assert.deepEqual(dry.slice(0,40),[],`${dry.length} dry places of ${rained}`)
})
