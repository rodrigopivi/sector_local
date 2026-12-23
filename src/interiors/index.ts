// ENV_62. The places that can be entered, and what the scene does around them.
// Not loaded with ?interiors=off. The shop has its own switch in places.ts, ?shop,
// and its own file, so that nobody else downloads it.
import type {Mesh,MeshStandardNodeMaterial,Object3D,PerspectiveCamera,Scene} from 'three/webgpu'
import type {passagePools} from '../fixtureLight'
import type {Maps} from './doors'
import {placeOn} from '../places'
import {activeGlow,cafeGlow,display,enter,reveal,type Glow} from './shelter'
export {buildCafe,furnish,furnishedCafe} from './cafe'
export {hideDistant} from './distant'
export {doorImage,reveal,spill} from './shelter'

/** The shop, if it is open. Without it the street stays as it was. */
export async function askedShop(){
  if(!placeOn('shop'))return undefined
  const made=await import('./shop').catch(()=>{
    document.body.dataset.shop='fallback'
    return undefined
  })
  if(!made)return undefined
  const {buildShop,openShop,shopGlow,walkIn}=made
  const shop=openShop()
  return {threshold:shop.threshold,walkIn,
    /** The leaves and the front belong to the street, the room to the scene. */
    build(scene:Scene,market:Object3D,stone:Maps){
      const [masonry,panes]=market.children as Mesh<any,MeshStandardNodeMaterial>[],facade=masonry!.material
      facade.emissiveNode=(facade.emissiveNode as ReturnType<typeof passagePools>).add(reveal()).add(display())
      const store=buildShop(shop,scene,stone,facade,panes!.material)
      market.add(store.front);scene.add(store.room)
      return {...store,glow:shopGlow}
    }}
}

/** Follow the camera from place to place, after the scene has set its own visibility. */
export function watch(scene:Scene,camera:PerspectiveCamera,preparing:()=>boolean,store?:{glow:Glow,show(near:boolean):void}){
  if(!store)return
  const before=scene.onBeforeRender
  scene.onBeforeRender=(...args)=>{
    before.apply(scene,args)
    const {x,y,z}=camera.position,far=({site}:Glow)=>(x-site.x)**2+(z-site.z)**2
    const glow=far(store.glow)<far(cafeGlow)?store.glow:cafeGlow
    if(glow!==activeGlow())enter(glow)
    store.show(preparing() || (y<8 && far(store.glow)<48**2))
  }
}
