import {AdditiveBlending,BoxGeometry,BufferGeometry,CircleGeometry,Color,CylinderGeometry,Float32BufferAttribute,Group,Mesh,MeshBasicMaterial,MeshStandardMaterial,type PerspectiveCamera,type Scene} from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {frontage} from '../../../portalStairs'
import type {Point} from '../pellets'
import {HIGH,TOP,chimneys,tanks} from './rules'

function batch(){
  const parts:BufferGeometry[]=[]
  return {
    add(g:BufferGeometry,tint:number){
      const flat=g.index?g.toNonIndexed():g,c=new Color(tint),rgb=new Float32Array(flat.getAttribute('position').count*3)
      for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i)
      flat.deleteAttribute('uv')
      flat.setAttribute('color',new Float32BufferAttribute(rgb,3))
      parts.push(flat)
    },
    merge(){const g=mergeGeometries(parts);for(const p of parts)p.dispose();return g},
  }
}

/** SL_73. What a roof of Arequipa carries: tanks of water on bricks, with their pipe, and chimneys of sillar. They hide a person. */
export function roofThings(scene:Pick<Scene,'add'>){
  const edge=frontage('San Agustín'),b=batch()
  const put=(g:BufferGeometry,x:number,z:number,tint:number)=>{const w=edge.world(x,z);b.add(g.rotateY(edge.yaw).translate(w.x,TOP,w.z),tint)}
  for(const [i,[x,z]] of tanks.entries()){
    const body=i%3===1?0xb9a684:0x23262b,lid=i%3===1?0xa08d6c:0x33383f
    for(const u of [-.4,0,.4])put(new BoxGeometry(.2,.24,1.1).translate(u,.12,0),x,z,0x9a5a41)
    put(new BoxGeometry(1.18,.05,1.18).translate(0,.265,0),x,z,0x8d8a84)
    put(new CylinderGeometry(.575,.58,1.3,22).translate(0,.94,0),x,z,body)
    // The rings that keep the plastic stiff.
    for(const y of [.55,.95,1.35])put(new CylinderGeometry(.6,.6,.06,22).translate(0,y,0),x,z,lid)
    put(new CylinderGeometry(.27,.565,.2,22).translate(0,1.69,0),x,z,body)
    put(new CylinderGeometry(.24,.24,HIGH-1.79,16).translate(0,(HIGH+1.79)/2,0),x,z,lid)
    put(new CylinderGeometry(.025,.025,1.5,8).translate(.5,.75,.46),x,z,0xd6d2c6)
  }
  for(const [x,z] of chimneys){
    for(let i=0;i<4;i++)put(new BoxGeometry(1.2-(i%2)*.04,.4,.86-(i%2)*.04).translate(0,.2+i*.41,0),x,z,[0xd9cfbf,0xcdc2b1,0xe0d7c8,0xd2c7b5][i]!)
    put(new BoxGeometry(1.32,.12,.98).translate(0,1.7,0),x,z,0xbfb4a2)
    for(const u of [-.42,.42])put(new BoxGeometry(.24,.14,.8).translate(u,1.83,0),x,z,0xcdc2b1)
    put(new BoxGeometry(1.24,.06,.9).translate(0,1.93,0),x,z,0xa89c8a)
  }
  const mesh=new Mesh(b.merge(),new MeshStandardMaterial({vertexColors:true,roughness:.82}))
  mesh.name='Tanques y chimeneas';mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
  return {dispose(){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose()}}
}

/** The long guns of the marksmen. The barrel points along −Z and the origin is the grip. */
export function longGuns(){
  const b=batch(),steel=0x24282d,wood=0x4a3526
  b.add(new BoxGeometry(.035,.05,.4).translate(0,.03,-.12),steel)
  b.add(new CylinderGeometry(.011,.011,.5,8).rotateX(Math.PI/2).translate(0,.04,-.56),steel)
  b.add(new BoxGeometry(.04,.045,.26).translate(0,.005,-.28),wood)
  b.add(new BoxGeometry(.035,.09,.3).rotateX(.12).translate(0,-.005,.24),wood)
  b.add(new CylinderGeometry(.022,.022,.24,10).rotateX(Math.PI/2).translate(0,.09,-.1),0x111316)
  const geometry=b.merge(),material=new MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.35})
  return {make(){const m=new Mesh(geometry,material);m.name='Fusil';return m},dispose(){geometry.dispose();material.dispose()}}
}

/** The shine of a lens that aims at the player. It grows softly, stays, and goes away softly: it never blinks. */
export function glint(scene:Pick<Scene,'add'>){
  const root=new Group(),make=(r:number,tint:number)=>{
    const m=new Mesh(new CircleGeometry(r,28),new MeshBasicMaterial({color:tint,transparent:true,opacity:0,depthWrite:false,blending:AdditiveBlending,fog:false}))
    m.renderOrder=3;root.add(m);return m
  }
  const halo=make(.62,0x9fd4ff),ring=make(.36,0xcfe9ff),core=make(.17,0xffffff)
  root.name='Brillo';root.visible=false;scene.add(root)
  return {
    /** `at` is the eye of the marksman. */
    update(camera:PerspectiveCamera,at:Point,strength:number){
      root.visible=strength>.01
      if(!root.visible)return
      const x=camera.position.x-at.x,y=camera.position.y-at.y,z=camera.position.z-at.z,l=Math.hypot(x,y,z)||1
      root.position.set(at.x+x/l*.75,at.y+y/l*.75,at.z+z/l*.75)
      root.quaternion.copy(camera.quaternion)
      // From far away it is as large on the screen as it needs to be seen.
      root.scale.setScalar(Math.max(.55,l*Math.tan(camera.fov*Math.PI/360)/15))
      halo.material.opacity=.3*strength;ring.material.opacity=.45*strength;core.material.opacity=.95*strength
    },
    hide(){root.visible=false},
    dispose(){root.removeFromParent();for(const m of [halo,ring,core]){m.geometry.dispose();m.material.dispose()}},
  }
}
