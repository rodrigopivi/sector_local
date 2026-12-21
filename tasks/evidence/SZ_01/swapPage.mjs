import {citySession} from '../../../src/generative/city/session.ts'
import {installCity} from '../../../src/generative/city/manifest.ts'
import harbor from '../../../content/fixtures/cities/harbor.json?raw'
import {WebGPURenderer,Scene,PerspectiveCamera,Mesh,BoxGeometry,MeshBasicMaterial,HemisphereLight} from 'three/webgpu'

function check(value,message){if(!value)throw Error(message)}

export async function boot(forceWebGL){
  const renderer=new WebGPURenderer({forceWebGL})
  renderer.setSize(128,128)
  await renderer.init()
  const camera=new PerspectiveCamera(50,1,.05,50)
  const scene=new Scene()
  scene.add(new HemisphereLight(0xffffff,0x888888,2))
  renderer.render(scene,camera)
  const baseline=renderer.info.memory.geometries
  const errors=[]
  const session=citySession(new Map([
    ['arequipa',async signal=>(await import('../../../src/cities/arequipa/market.ts')).createMarket().stage(signal)],
    ['harbor',async()=>({
      catalog:installCity(harbor,{frame:'quay',revision:1,policy:{
        cityId:'harbor',player:'visitor',follow:'trail',flags:[],world:['dock'],
        capabilities:['INTERACT'],climates:['overcast'],factions:['dockworkers'],
        resources:[{kind:'material',version:1,variant:'standard',source:{type:'registered',key:'stone'}}]
      }}),
      ground:x=>x===8?3:3.25,
      async prepare({spawn},scope){
        const mesh=new Mesh(new BoxGeometry(1,.2,1),new MeshBasicMaterial())
        mesh.position.set(spawn.x,spawn.y,spawn.z)
        scope.defer(()=>{mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose()})
        return {mesh}
      }
    })]
  ]),e=>errors.push(String(e)))
  let made=0,geometries=0,materials=0
  const counts={}
  async function visit(city,id){
    const ticket=await session.prepare(city,id)
    check(ticket.activate(),'stale ticket')
    await session.cancel()
    check(scene.children.length===1,'old mesh still attached')
    const {instance,catalog,variant}=session.current
    check(catalog.cityId===city&&variant.id===id,'wrong selection')
    const mesh=city==='harbor'?instance.mesh:instance.bicycle.mesh
    mesh.geometry.addEventListener('dispose',()=>geometries++)
    mesh.material.addEventListener('dispose',()=>materials++)
    made++
    scene.add(mesh)
    camera.position.copy(mesh.position)
    camera.position.z+=4
    camera.lookAt(mesh.position)
    renderer.render(scene,camera)
    check(renderer.info.render.calls>0,'no draws')
    const count=renderer.info.memory.geometries
    counts[city]??=count
    check(counts[city]===count,'geometry count drift')
  }
  await visit('harbor','intro')
  return {backend:renderer.backend.isWebGPUBackend?'WebGPU':'WebGL2',async run(){
    const first=session.current
    let failed=false
    try{await session.prepare('arequipa','night')}catch(e){failed=e.message.endsWith('HTTP 404')}
    check(failed&&session.current===first&&first.instance.mesh.parent===scene,'failed rollback')
    for(let i=0;i<10;i++){
      await visit('arequipa',i%2?'portales':'mercaderes')
      await visit('harbor','intro')
    }
    await session.dispose()
    check(!session.current&&scene.children.length===1&&!errors.length,'failed teardown')
    check(geometries===made&&materials===made,'unbalanced disposal')
    const remaining=renderer.info.memory.geometries
    check(remaining===baseline,'geometry count did not return to baseline')
    renderer.dispose()
    return {made,geometries,materials,counts,baseline,remaining}
  }}
}
