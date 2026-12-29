import * as T from 'three/webgpu'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {protagonist} from '../../../protagonist'
import {residentMesh} from '../../../pedestrians'
import {looks} from '../../../residentLooks'
import {ownShared,sharedFrom} from '../../../residents/resident'
import type {Fight,Mark} from '../../../game/ring'
import {apply,shape,type Joints,type Size} from './rig'
import {mover} from './poses'
import {effects} from './effects'
import type {PlazaHost} from '../cleanPlaza'

/** A detached set. Only the face and clothing atlases belong to the plaza. */
export function arena(host:PlazaHost,small=false){
  const data=host.data(),loan=data&&sharedFrom(host.residents,data)
  if(!loan)return
  const owned=ownShared(loan)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,28)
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
  function person(look:(typeof cast)[number]){
    const {geometry,rig}=residentMesh(data!,look)
    const mesh=new T.SkinnedMesh(geometry,[...owned.shared.materials])
    mesh.frustumCulled=false;mesh.add(rig.root);mesh.bind(new T.Skeleton(rig.bones),new T.Matrix4())
    const root=new T.Group()
    root.add(mesh);scene.add(root)
    const size:Size={...rig.leg,upper:-rig.limbs[0]!.elbow.position.y,forearm:rig.limbs[0]!.forearm}
    return {root,joints:rig as Joints,size}
  }
  // Cloth round the fists. It also closes the open fingers of the residents.
  const cloth=new T.SphereGeometry(1,12,9).scale(.05,.072,.058),band=new T.CylinderGeometry(.043,.04,.085,10)
  function wrap({joints,size}:{joints:Joints,size:Size},tint:number){
    const material=new T.MeshStandardMaterial({color:tint,roughness:.9})
    for(const {elbow} of joints.limbs){
      const fist=new T.Mesh(cloth,material),wrist=new T.Mesh(band,material)
      fist.position.y=-size.forearm-.012;wrist.position.y=-size.forearm+.085
      elbow.add(fist,wrist)
    }
  }
  const foes=[12,30,36].map((face,i)=>{
    const look=cast.find(l=>l.face===face)!
    const foe=person({...look,style:'plain',hat:null,top:[0xbd5131,0x336749,0x873455][i]!})
    foe.root.scale.setScalar([1,1.07,.98][i]!)
    wrap(foe,[0xe9dcc4,0x252a33,0xd9a62e][i]!)
    return foe
  })
  const me={root:hero.root,joints:hero.joints as unknown as Joints,size:{thigh:.438,shin:.432,ankle:.099,upper:.303,forearm:.335}}
  wrap(me,0xf1ece2)
  scene.add(hero.root)
  // Whoever has come to look stands round the ropes.
  const crowd=cast.filter(l=>l.age>=18&&![12,30,36].includes(l.face)).slice(0,small?6:11).map((look,i,all)=>{
    const p=person({...look,style:'plain'}),across=(i-(all.length-1)/2)*(small?.86:.62)
    p.root.position.set(across,-.05,-2.85-(i%2)*.55)
    p.root.rotation.y=Math.PI+Math.atan2(across,3.4)*.8
    return {...p,beat:1.6+((i*7)%5)*.22,shift:i*1.7,lift:.35+((i*5)%4)*.2,pose:shape({})}
  })
  const shadows=[-1,1].map(s=>{
    const shadow=new T.Group()
    for(let i=0;i<5;i++){
      const disk=new T.Mesh(new T.CircleGeometry(.62-i*.09,24),new T.MeshBasicMaterial({color:0x0a1018,transparent:true,opacity:.17,depthWrite:false}))
      disk.rotation.x=-Math.PI/2;disk.scale.y=.53;shadow.add(disk)
    }
    shadow.position.set(.5*s,.009,0);scene.add(shadow)
    return shadow
  })
  const fx=effects(scene)
  let movers=[mover(),mover()],round=-1,shown=0,cheer=0,shake=0,close=0,swing=0,middle=0,far=0
  const spot=new T.Vector3(),serials=[-1,-1]
  function react(marks:readonly Mark[],f:Fight,calm:boolean){
    for(const {kind,who,x,y,power} of marks){
      const away=who?1:-1
      if(kind==='hit'){
        fx.throwBits(5+Math.round(power*.7),x,y,.16,power>9?0xffb14a:0xffe2ac,2+power*.13,away,.011+power*.0005,.26)
        fx.throwBits(4,x,y,.1,0xcfe6f5,1.7,away,.011,.5,1.6)
        fx.ring(x,y,.17,.12+power*.016,0xffd9a0)
        cheer=Math.min(1,cheer+power*.03);if(!calm)shake=Math.max(shake,power*.0021)
      }else if(kind==='block'){fx.throwBits(5,x,y,.16,0x9cc7ee,1.7,away,.01,.2);fx.ring(x,y,.17,.16,0x9cc7ee)}
      else if(kind==='parry'){fx.throwBits(12,x,y,.16,0x7af0d0,2.4,-away,.012,.3);fx.ring(x,y,.17,.36,0x7af0d0);cheer=Math.min(1,cheer+.3)}
      else if(kind==='crush'){fx.throwBits(16,x,y,.16,0xffb14a,3,away,.014,.4);fx.ring(x,y,.17,.42,0xffb14a);if(!calm)shake=.03;cheer=1}
      else if(kind==='fury')fx.ring(f.fighters[who].x,1.05,.1,.75,0xffc46b)
      else if(kind==='fall'){fx.throwBits(12,x,.05,.1,0xb9a68c,1.6,0,.016,.55,1.2,3);fx.ring(x,.02,0,.75,0xb9a68c,true);if(!calm)shake=Math.max(shake,.022)}
      else if(kind==='step')fx.throwBits(3,x,.03,.1,0xb9a68c,.7,0,.011,.35,1.2,2)
      else if(kind==='ko'){fx.throwBits(26,x,y,.16,0xffb14a,3.6,away,.014,.7);cheer=1;if(!calm)shake=.04}
    }
  }
  function draw(renderer:T.WebGPURenderer,f:Fight,calm:boolean,dt:number,marks:readonly Mark[]){
    const canvas=renderer.domElement
    if(round!==f.round){round=f.round;movers=[mover(),mover([1,.7,1.45][round]!)]}
    foes.forEach(({root},i)=>root.visible=f.round===i)
    shown+=dt
    react(marks,f,calm)
    const pace=f.stop?0:f.slow?dt/2.6:dt
    const [a,b]=f.fighters
    for(const i of [0,1] as const){
      const fighter=f.fighters[i],body=i?foes[f.round]!:me,m=i?1:-1
      const won=(f.phase==='ko'&&f.ended>70||f.phase==='won'||f.phase==='lost')&&!f.fighters[1-i]!.life
      const pose=movers[i]!.read(fighter,f.clock,f.guard[i],pace,won,calm)
      apply(body.joints,body.size,pose,i?-1:1)
      // The blow stops both for an instant, and the one who takes it shivers.
      const hurt=f.stop>0&&!calm&&(fighter.state==='hurt'||fighter.state==='air'||fighter.state==='stagger')
      body.root.rotation.y=m*Math.PI/2
      body.root.position.set(fighter.x+(hurt?.018*Math.sin(f.stop*2.6):0),fighter.y,0)
      const shadow=shadows[i]!
      shadow.position.x=fighter.x-m*(fighter.state==='down'?-.25:0)
      shadow.scale.setScalar(Math.max(.55,1-.35*fighter.y))
      const busy=fighter.state==='attack',move=fighter.move
      const leg=move==='kick'||move==='round'||move==='sweep'||move==='flying'
      const right=i?-1:1,lead=move==='jab'||move==='hook'
      const limb=body.joints.limbs.find(l=>l.s===(lead?-right:right))!
      body.root.updateMatrixWorld(true)
      ;(leg?limb.foot:limb.elbow).getWorldPosition(spot)
      if(!leg)spot.set(0,-body.size.forearm,0).applyMatrix4(limb.elbow.matrixWorld)
      else spot.set(0,-.04,-.08).applyMatrix4(limb.foot.matrixWorld)
      const strong=move==='fury'||move==='heavy'||move==='upper'
      if(!f.stop)fx.trails[i](spot,busy&&fighter.t>3&&fighter.t<(move==='fury'?60:move==='flying'?60:34),strong?0xff9d3c:i?0xff9a80:0x9ed8ff,serials[i]!==fighter.serial&&busy&&fighter.t<2)
      serials[i]=fighter.serial
    }
    cheer=Math.max(f.phase==='ko'||f.phase==='won'?.9:.12,cheer-dt*.45)
    for(const p of crowd){
      const wave=calm?.5:.5+.5*Math.sin(shown*p.beat*(2+3*cheer)+p.shift),up=Math.min(1,cheer*(.6+p.lift))
      const hands=.95+up*(.72+.22*wave),hop=calm?0:Math.max(0,Math.sin(shown*p.beat*4.4+p.shift))*.07*Math.max(0,cheer-.45)
      shape({hip:[0,.05-.02*wave,.02*Math.sin(shown*p.beat+p.shift),.04,0,.03*Math.sin(shown*p.beat+p.shift)],chest:[.05,.12*Math.sin(shown*.7+p.shift),0],head:[-.04,0,0],
        lead:[.3-.12*up,hands,-.24,.4],rear:[.3-.12*up,hands+.06*Math.sin(shown*p.beat*3+p.shift),.24,.4],front:[.05,0,-.12,0],back:[-.06,0,.12,0]}).forEach((v,k)=>{p.pose[k]=v})
      apply(p.joints,p.size,p.pose,1)
      p.root.position.y=-.05+hop
    }
    fx.update(f.slow?dt/2:dt)
    // The camera keeps both in the picture, leans in for the knockout and never cuts.
    const ko=f.phase==='ko'&&f.ended<100||f.phase==='won'
    const settle=1-Math.exp(-dt*7)
    const aspect=canvas.clientWidth/canvas.clientHeight
    const want=(b.x-a.x)*.5+1.02,apart=Math.max(want/Math.tan(18*Math.PI/180)/aspect*1.02,aspect>2?3.62:3.75)
    if(!far){far=apart;middle=(a.x+b.x)/2}
    middle+=((a.x+b.x)/2*.8-middle)*settle;far+=(apart-far)*settle
    close+=((ko&&!calm?1:0)-close)*(1-Math.exp(-dt*3))
    swing+=((ko&&!calm?.36:0)-swing)*(1-Math.exp(-dt*1.6))
    shake*=Math.exp(-dt*11)
    const reach=far-.75*close,lift=Math.max(a.y,b.y)*.22
    camera.aspect=aspect
    camera.position.set(middle+Math.sin(swing)*reach+shake*Math.sin(shown*61),1.28-.25*close+lift+shake*Math.cos(shown*47),Math.cos(swing)*reach)
    camera.lookAt(middle,.99-.12*close+lift,0);camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  return {draw,dispose(){
    const materials=new Set<T.Material>()
    scene.traverse(m=>{
      if(m instanceof T.Mesh){
        m.geometry.dispose()
        if(m instanceof T.InstancedMesh)m.dispose()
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
