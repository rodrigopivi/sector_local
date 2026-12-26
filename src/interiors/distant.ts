// ENV_62. When the camera moves, the sun draws every street again into its
// shadow maps, at any height of the camera. From well inside a room only the
// street at its door can be seen or cast a shadow there, so leave out the rest.
import type {Object3D,PerspectiveCamera,Scene} from 'three/webgpu'
import {activeGlow,cafeGlow} from './shelter'

/** Metres the camera must be past the street wall to leave the city out, and to bring it back. */
export const margin={hide:1.3,show:.9}
const square=['Piloto norte','Jardines','Flores','Municipal','San Agustín','Basílica Catedral de Arequipa']
/** Runs around the scene's own rules. CORE_55: many streets have none, so all that was hidden comes back first, and then the rules decide. */
export function hideDistant(scene:Scene,camera:PerspectiveCamera,preparing:()=>boolean,market:Object3D,streets:readonly Object3D[]){
  const before=scene.onBeforeRender
  let hidden:Object3D[]=[],away=false
  scene.onBeforeRender=(...args)=>{
    for(const o of hidden)o.visible=true
    hidden=[]
    before.apply(scene,args)
    const glow=activeGlow(),{site,left,right,far,near}=glow,{x,y,z}=camera.position
    const c=Math.cos(site.yaw),s=Math.sin(site.yaw),dx=x-site.x,dz=z-site.z,u=c*dx-s*dz,v=s*dx+c*dz
    away=!preparing() && y<8 && u>left && u<right && v>far && v<near-(away?margin.show:margin.hide)
    if(!away)return
    // The cafe looks out on the back of the Cathedral. The shop window shows
    // the end of the Flores arcade, down the street.
    const seen=glow===cafeGlow?'Basílica Catedral de Arequipa':'Flores'
    hidden=[...scene.children.filter(o=>square.includes(o.name) && o.name!==seen),...streets,...(glow===cafeGlow?[market]:[])].filter(o=>o.visible)
    for(const o of hidden)o.visible=false
  }
}
