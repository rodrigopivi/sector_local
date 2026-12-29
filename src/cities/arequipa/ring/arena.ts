import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {protagonist} from '../../../protagonist'
import {residentMesh} from '../../../pedestrians'
import {looks} from '../../../residentLooks'
import {ownShared,sharedFrom} from '../../../residents/resident'
import type {Fight} from '../../../game/ring'
import type {PlazaHost} from '../cleanPlaza'

/** A detached set. Only the face and clothing atlases belong to the plaza. */
export function arena(host:PlazaHost){
  const data=host.data(),loan=data&&sharedFrom(host.residents,data)
  if(!loan)return
  const owned=ownShared(loan)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(41,1,.1,28)
  scene.background=new T.Color(0x111935)
  scene.fog=new T.FogExp2(0x141d39,.104)
  const stone:T.BufferGeometry[]=[]
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:number,tilt=0){
    const g=new T.BoxGeometry(w,h,d).rotateZ(tilt).translate(x,y,z)
    const c=new T.Color(color),rgb=[]
    for(let i=0;i<24;i++)rgb.push(c.r,c.g,c.b)
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    stone.push(g)
  }
  for(let i=-10;i<=10;i++)for(let j=0;j<11;j++){
    box(i*.82+(j%2)*.41,j*.39,-5,.813,.384,.45,[0xb8aa94,0xd0c3ad,0xbdb3a6][Math.abs(i*17+j*7)%3]!)
  }
  for(let i=-3;i<=3;i++){
    const x=i*2.75
    box(x,1,-4.72,1.8,2,.14,0x241a1c)
    for(const side of [-1,1]){
      box(x+side,1,-4.54,.29,2,.4,0xeee1cb)
      box(x+side,2,-4.54,.41,.15,.47,0xe4d0ad)
    }
    for(let k=0;k<15;k++){
      const a=(k+.5)*Math.PI/15
      box(x+Math.cos(a),2+Math.sin(a),-4.55,.28,.21,.42,0xe4d5bc,a)
      box(x+.49*Math.cos(a),2+.49*Math.sin(a),-4.72,1,.24,.12,0x241a1c,a)
    }
    for(let k=-4;k<=4;k++)box(x+k*.18,1,-4.62,.164,1.96,.08,0x493027)
    box(x,3.38,-4.51,2.75,.18,.9,0x542b20)
    for(let k=0;k<12;k++)box(x-1.34+k*.23,3.86,-4.1,.06,.8,.07,0x542b20)
    box(x,4.26,-4.1,2.75,.09,.12,0x53261c)
  }
  box(0,-.08,0,14,.1,12,0x635145)
  box(0,-.05,0,4.8,.1,4.8,0x455057)
  for(const s of [-1,1]){
    box(s*1.97,.003,0,.046,.005,4,0xd6bb94)
    box(0,.003,s*1.97,4,.005,.046,0xd6bb94)
    for(const t of [-1,1])box(s*2.27,.72,t*2.27,.19,1.44,.19,s<0?0x195985:0xb33222)
    for(let k=0;k<3;k++){
      const y=.46+k*.39,c=[0x255580,0xffecd0,0xc63d29][k]!
      box(s*2.27,y,0,.04,.04,4.52,c)
      if(s===1)box(0,y,-2.27,4.52,.04,.04,c)
    }
  }
  const bulb=new T.MeshBasicMaterial({color:0xffdfa0}),sphere=new T.SphereGeometry(.052,8,6)
  const height=(x:number)=>2.35+.055*x*x
  for(let i=-9;i<=9;i++){
    const x=i*.61,lamp=new T.Mesh(sphere,bulb)
    lamp.position.set(x,height(x),-2.85);scene.add(lamp)
    box(x+.305,height(x+.305)+.08,-2.85,.7,.019,.02,0x241c1a,Math.atan(.11*(x+.305)))
  }
  scene.add(new T.Mesh(mergeGeometries(stone),new T.MeshStandardMaterial({vertexColors:true})))
  stone.forEach(g=>g.dispose())
  scene.add(new T.HemisphereLight(0xb6d6ff,0xffbf97,1.05))
  const key=new T.DirectionalLight(0xffe2bb,2.05)
  key.position.set(-2,5,3);scene.add(key)
  for(const s of [-1,1]){
    const rim=new T.PointLight(s===1?0xff9348:0x64adff,15,6)
    rim.position.set(s*1.9,2.3,-2);scene.add(rim)
  }
  const hero=protagonist(),cast=looks(40)
  const foes=[12,30,36].map((face,i)=>{
    const look=cast.find(l=>l.face===face)!
    const {geometry,rig}=residentMesh(data,{...look,style:'plain',hat:null,top:[0xbd5131,0x336749,0x873455][i]!})
    const mesh=new T.SkinnedMesh(geometry,[...owned.shared.materials])
    mesh.frustumCulled=false;mesh.add(rig.root);mesh.bind(new T.Skeleton(rig.bones),new T.Matrix4())
    const root=new T.Group()
    root.add(mesh);scene.add(root)
    return {root,joints:rig}
  })
  scene.add(hero.root)
  const shadows=[-1,1].map(s=>{
    const shadow=new T.Group()
    for(let i=0;i<5;i++){
      const disk=new T.Mesh(new T.CircleGeometry(.68-i*.09,24),new T.MeshBasicMaterial({color:0x0a1018,transparent:true,opacity:.2,depthWrite:false}))
      disk.rotation.x=-Math.PI/2;disk.scale.y=.53;shadow.add(disk)
    }
    shadow.position.set(.5*s,.009,0);scene.add(shadow)
    return shadow
  })
  function draw(renderer:T.WebGPURenderer,f:Fight,reduced:boolean){
    const canvas=renderer.domElement
    camera.aspect=canvas.clientWidth/canvas.clientHeight
    camera.position.set(0,1.46,Math.max(camera.aspect>2?4.19:3.95,2.6/camera.aspect))
    camera.lookAt(0,1.02,0);camera.updateProjectionMatrix()
    foes.forEach(({root},i)=>root.visible=f.round===i)
    const {attack,punch}=f
    for(const [i,{root,joints}] of [hero,foes[f.round]!].entries()){
      const side=i?1:-1,extend=i?attack:punch
      const hurt=i?f.recoil/.17:f.stun/.14
      const duck=i?Math.sin(f.avoided*Math.PI/.23):Math.sin(f.slip*Math.PI/.26)
      const guard=Number(i?!!f.brace:f.guard)
      const wind=i?Math.sin(f.wind*Math.PI):0
      const hook=i?f.hook:f.heavy
      const armSide=i?(hook?1:-1):f.hand
      const position=i?f.y:f.x
      const step=reduced?0:Math.sin(position*12)*.13
      const bob=reduced?0:.018*Math.sin(f.clock*5+side)
      const down=i?!f.enemy:!f.life
      const {chest,head,limbs}=joints
      root.rotation.y=side*Math.PI/2
      root.position.set(position+side*(-.23*extend+.07*hurt+.09*duck),-.055+bob-.15*duck-(down?.33:0),0)
      shadows[i]!.position.x=root.position.x
      chest.rotation.set(-.17-.3*duck+.36*hurt+(down?-.65:0),.13-armSide*(hook?.76:.42)*extend+.35*wind,0)
      head.rotation.x=.09+.2*hurt
      for(const limb of limbs){
        const {s,arm,elbow,thigh,shin,foot}=limb
        const lead=s===armSide
        const reach=lead?extend:0,pull=lead?wind:0
        arm.rotation.set(.9+reach*.97+.21*guard-.78*pull-(down?.63:0),0,s*(.13+pull*(hook?.92:.31)+(hook?.42:0)*reach))
        elbow.rotation.set(1.94-(hook?1.43:1.83)*reach+.09*guard,0,-s*.28*(1-reach))
        const bend=.51+duck*.71+(down?1.31:0)
        thigh.rotation.set(bend/2+s*(.27+step),0,s*.14)
        shin.rotation.x=-bend;foot.rotation.x=bend-thigh.rotation.x
        if('knee' in limb)limb.knee.rotation.x=-bend/2
      }
    }
    renderer.render(scene,camera)
  }
  return {draw,dispose(){
    const materials=new Set<T.Material>()
    scene.traverse(m=>{
      if(m instanceof T.Mesh){
        m.geometry.dispose()
        if(m instanceof T.SkinnedMesh)m.skeleton.dispose()
        for(const mat of [m.material].flat())if(!owned.shared.materials.includes(mat))materials.add(mat)
      }
    })
    for(const material of materials){
      if(material instanceof T.MeshStandardMaterial)material.map?.dispose()
      material.dispose()
    }
    owned.dispose()
  }}
}
