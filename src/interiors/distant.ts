// ENV_62. When the camera moves, the sun draws every street again into its
// shadow maps, at any height of the camera. From well inside a room only the
// street at its door can be seen or cast a shadow there, so leave out the rest.
import type {Object3D,PerspectiveCamera,Scene} from 'three/webgpu'
import {activeGlow,cafeGlow} from './shelter'

/** Metres the camera must be past the street wall to leave the city out, and to bring it back. */
export const margin={hide:1.3,show:.9}
const square=['Piloto norte','Jardines','Flores','Municipal','San Agustín','Basílica Catedral de Arequipa']
/** Runs after the scene has set its own visibility, which returns by itself for the streets. */
export function hideDistant(scene:Scene,camera:PerspectiveCamera,preparing:()=>boolean,market:Object3D,streets:readonly Object3D[]){
  const before=scene.onBeforeRender
  let hidden:Object3D[]=[],away=false
  scene.onBeforeRender=(...args)=>{
    before.apply(scene,args)
    for(const o of hidden)o.visible=true
    hidden=[]
    const glow=activeGlow(),{site,left,right,far,near}=glow,{x,y,z}=camera.position
    const c=Math.cos(site.yaw),s=Math.sin(site.yaw),dx=x-site.x,dz=z-site.z,u=c*dx-s*dz,v=s*dx+c*dz
    away=!preparing() && y<8 && u>left && u<right && v>far && v<near-(away?margin.show:margin.hide)
    if(!away)return
    // The cafe looks out on the back of the Cathedral. The shop window shows
    // the end of the Flores arcade, down the street.
    const seen=glow===cafeGlow?'Basílica Catedral de Arequipa':'Flores'
    hidden=scene.children.filter(o=>o.visible && square.includes(o.name) && o.name!==seen)
    for(const o of [...hidden,...streets])o.visible=false
    if(glow===cafeGlow)market.visible=false
  }
}
