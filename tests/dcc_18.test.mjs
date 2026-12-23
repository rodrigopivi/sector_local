import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'vite'
const vite=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',logLevel:'error'})
const {bridge,stand}=await vite.ssrLoadModule('/src/bridge/bridge.ts'),{MeshStandardMaterial,Texture,Matrix4,Raycaster,Vector3,DoubleSide}=await vite.ssrLoadModule('three/webgpu')
test.after(()=>vite.close())
const survey=JSON.parse(readFileSync(new URL('../references/puente-grau/bridge.json',import.meta.url))),map=new Texture()
const mesh=bridge(new MeshStandardMaterial({map,normalMap:map,roughnessMap:map}))
const local=mesh.geometry.clone().applyMatrix4(new Matrix4().makeRotationY(stand.yaw).setPosition(stand.x,0,stand.z).invert())
mesh.geometry=local;mesh.material.side=DoubleSide;mesh.updateMatrixWorld()
const hit=(from,to,far=300)=>new Raycaster(new Vector3(...from),new Vector3(...to).normalize(),0,far).intersectObject(mesh)

test('the bridge stands on the surveyed line',()=>{
  assert.deepEqual([stand.x,stand.z],survey.axis.origin)
  const [a,b]=[survey.axis.origin,survey.axis.to]
  assert.ok(Math.abs(stand.yaw+Math.atan2(b[1]-a[1],b[0]-a[0]))<1e-6)
})
test('three stone arches and the road arch are open from side to side',()=>{
  for(const [x0,x1] of survey.stoneArches){
    assert.equal(hit([(x0+x1)/2,-8,40],[0,0,-1],80).length,0,`${x0}`)
    for(const [x,d] of [[x0,-1],[x1,1]])assert.ok(hit([x+d*.4,-8,40],[0,0,-1],80).length>0,`pillar at ${x}`)
    const top=hit([(x0+x1)/2,-8,0],[0,1,0])[0]
    assert.ok(Math.abs(top.point.y-survey.levels.crown)<.03,String(top.point.y))
  }
  const [r0,r1]=survey.roadArch
  assert.equal(hit([(r0+r1)/2,-8,40],[0,0,-1],80).length,0)
})
test('walls, vaults and parapets face the viewer',()=>{
  for(const x of [-7.6,-22.2,-38])for(const z of [40,-40])assert.ok(Math.abs(Math.abs(hit([x,-9,z],[0,0,-z])[0].point.z)-survey.width.outside/2)<.05,`${x} ${z}`)
  const faces=(from,to)=>{const h=hit(from,to)[0];return h.face.normal.dot(new Vector3(...to).normalize())<0}
  for(const [from,to] of [[[-22,-3,40],[0,0,-1]],[[-22,-3,-40],[0,0,1]],[[-22,-9,40],[0,0,-1]],[[0,-8,0],[0,1,0]],[[27.7,-8,3],[0,1,0]],[[27.7,-8,-3],[0,1,0]],[[-30,.6,0],[0,0,1]],[[-30,.6,0],[0,0,-1]],[[60,-6,40],[0,0,-1]]])assert.ok(faces(from,to),String(from))
})
test('nothing stands on the road between the parapets',()=>{
  const p=local.getAttribute('position'),limit=survey.width.betweenParapets/2
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),x=p.getX(i)
    if(y>.12&&y<2.6&&x>-46&&x<16)assert.ok(Math.abs(p.getZ(i))>limit-.35,`${x} ${y} ${p.getZ(i)}`)
  }
})
test('the lanterns use the byte the street lights at night',()=>{
  const facade=readFileSync(new URL('../src/streetFacade.ts',import.meta.url),'utf8')
  const byte=+facade.match(/const lantern=(\d+)/)[1],info=local.getAttribute('stoneFinish')
  assert.ok(info.array.some((v,i)=>i%4===3&&v===byte))
})
