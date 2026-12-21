// Development-only second city. No game resources or installed city builders.
import {BoxGeometry,Color,HemisphereLight,Mesh,MeshStandardMaterial,PerspectiveCamera,Scene} from 'three/webgpu'
import {displayScene} from '../../../src/renderer'
import {installCity} from '../../../src/generative/city/manifest'
import type {CityEntry} from '../../../src/generative/city/start'
import source from './harbor.json?raw'

export const entry:CityEntry={
  catalog:installCity(source,{frame:'quay',revision:1,policy:{
    cityId:'harbor',player:'visitor',follow:'trail',flags:[],world:['dock'],
    capabilities:['INTERACT'],climates:['overcast'],factions:['dockworkers'],
    resources:[{kind:'material',version:1,variant:'standard',source:{type:'registered',key:'stone'}}]
  }}),
  ground:()=>()=>3,
  async start({renderer,status,spawn,locate}){
    document.querySelector('main')!.hidden=true
    renderer.domElement.setAttribute('aria-label','Muelle de prueba')
    const pier=locate('pier')
    const scene=new Scene(),camera=new PerspectiveCamera(60,1,.05,150)
    scene.background=new Color(0xc2d9e2)
    scene.add(new HemisphereLight(0xffffff,0x9da7ae,2))
    function box(width:number,height:number,depth:number,color:number,x:number,y:number,z:number){
      const mesh=new Mesh(new BoxGeometry(width,height,depth),new MeshStandardMaterial({color}))
      mesh.position.set(x,y,z)
      scene.add(mesh)
    }
    box(140,.1,140,0x27667b,pier.x,pier.y-.65,pier.z)
    box(10,1,3,0xbcb3a7,pier.x,pier.y-.5,pier.z)
    for(const side of [-1,1])for(const offset of [0,2,4]){
      box(.22,1,.22,0x4e4037,pier.x+offset,pier.y+.5,pier.z+side*1.3)
    }
    camera.position.set(spawn.x,spawn.y+1.65,spawn.z)
    camera.lookAt(pier.x,pier.y+.65,pier.z)
    status.textContent='Muelle de prueba · '+displayScene(renderer,scene,camera)
  }
}
