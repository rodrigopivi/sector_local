import {BoxGeometry,BufferGeometry,CanvasTexture,Float32BufferAttribute,Matrix4,Mesh,MeshStandardMaterial,SkinnedMesh,SRGBColorSpace,Uint16BufferAttribute,Vector3} from 'three/webgpu'
import type {pistols} from '../ambush/figures'
import {pieces,type Corner} from '../express/cloth'

// SL_66, SL_67. A tattoo on the left of the neck, from the collar to the ear, and a pistol at the right hip. The drawing is our own and belongs to no real group.
function snake(){
  const w=256,canvas=document.createElement('canvas'),c=canvas.getContext('2d')!
  canvas.width=canvas.height=w
  c.lineCap=c.lineJoin='round'
  // Bold, because it is seen from more than fifty metres away. The left of the picture is the throat.
  const line=(t:number)=>[w*(.5+Math.sin(t*Math.PI*2.5)*(.36-.12*t)),w*(.94-t*.74)] as const
  const body=(wide:number,colour:string)=>{
    c.strokeStyle=colour;c.lineWidth=wide;c.beginPath()
    for(let i=0;i<=60;i++){const [x,y]=line(i/60);if(i)c.lineTo(x,y);else c.moveTo(x,y)}
    c.stroke()
  }
  body(74,'#0b1018');body(15,'#a8322b')
  const [x,y]=line(1)
  c.fillStyle='#0b1018';c.beginPath();c.ellipse(x,y-4,52,38,.3,0,7);c.fill()
  c.fillStyle='#8d2f2a';c.beginPath();c.arc(x-9,y-8,6,0,7);c.fill()
  const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace;t.anisotropy=8
  return t
}

export function signs(guns:ReturnType<typeof pistols>){
  const ink=snake(),drawn=new MeshStandardMaterial({map:ink,transparent:true,depthWrite:false,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),leather=new MeshStandardMaterial({color:0xa06a34,roughness:.7}),case_=new BoxGeometry(.05,.19,.1)
  return {
    dress(mesh:SkinnedMesh){
      const {bones,boneInverses}=mesh.skeleton,names=bones.map(b=>b.name),rest=(bone:string)=>new Vector3().setFromMatrixPosition(new Matrix4().copy(boneInverses[names.indexOf(bone)]!).invert())
      const neck=rest('head'),FROM=-.25,TO=2.75,LOW=-.015,HIGH=.1
      /** Round the neck to the left: 0 is the throat and half a turn the nape. */
      const round=(p:Vector3)=>Math.atan2(neck.x-p.x,neck.z-p.z)
      const slim=(c:Corner)=>.1-Math.hypot(c.p.x-neck.x,c.p.z-neck.z)
      const out=pieces(mesh.geometry,new Set(),neck.y+LOW,neck.y+HIGH,[slim,c=>round(c.p)-FROM,c=>TO-round(c.p)],0).flat()
      const uv=out.flatMap(c=>[(round(c.p)-FROM)/(TO-FROM),(c.p.y-neck.y-LOW)/(HIGH-LOW)])
      const g=new BufferGeometry()
      g.setAttribute('position',new Float32BufferAttribute(out.flatMap(c=>[c.p.x+c.n.x*.0025,c.p.y+c.n.y*.0025,c.p.z+c.n.z*.0025]),3)).setAttribute('normal',new Float32BufferAttribute(out.flatMap(c=>c.n.toArray()),3))
      g.setAttribute('uv',new Float32BufferAttribute(uv,2)).setAttribute('skinIndex',new Uint16BufferAttribute(out.flatMap(c=>c.skin),4)).setAttribute('skinWeight',new Float32BufferAttribute(out.flatMap(c=>c.weight),4))
      const tattoo=new SkinnedMesh(g,drawn)
      tattoo.name='Tatuaje';tattoo.frustumCulled=false;tattoo.receiveShadow=true;tattoo.renderOrder=2
      tattoo.bind(mesh.skeleton,mesh.bindMatrix)
      mesh.parent!.add(tattoo)
      // Outside the hip of this body, with the grip up.
      const hips=names.indexOf('hips'),at=rest('hips')
      let wide=.15
      const place=mesh.geometry.getAttribute('position'),bone=mesh.geometry.getAttribute('skinIndex')
      for(let i=0;i<place.count;i++)if(Math.abs(place.getY(i)-at.y-.03)<.05&&Math.abs(place.getZ(i)-at.z)<.05&&/hips|chest|thigh/.test(names[bone.getX(i)]!))wide=Math.max(wide,place.getX(i)-at.x)
      const gun=guns.make(),holster=new Mesh(case_,leather)
      gun.scale.setScalar(1.45);gun.position.set(wide+.03,.065,.025);gun.rotation.set(-Math.PI/2+.15,0,0)
      holster.position.set(wide+.022,-.06,-.02);holster.rotation.x=.15
      bones[hips]!.add(gun,holster)
      return {show(marked:boolean,armed:boolean){tattoo.visible=marked;gun.visible=holster.visible=armed},
        dispose(){tattoo.removeFromParent();gun.removeFromParent();holster.removeFromParent();g.dispose()}}
    },
    dispose(){ink.dispose();drawn.dispose();leather.dispose();case_.dispose()},
  }
}
