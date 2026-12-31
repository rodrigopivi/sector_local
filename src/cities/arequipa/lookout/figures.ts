import {BoxGeometry,BufferGeometry,CanvasTexture,DoubleSide,Float32BufferAttribute,Matrix4,Mesh,MeshStandardMaterial,SkinnedMesh,SRGBColorSpace,Uint16BufferAttribute,Vector3} from 'three/webgpu'
import type {pistols} from '../ambush/figures'
import {pieces,type Corner} from '../express/cloth'

// SL_66. A bare left forearm, with or without a tattoo, and a pistol at the right hip. The drawing is our own and belongs to no real group.
function snake(){
  const w=256,h=512,canvas=document.createElement('canvas'),c=canvas.getContext('2d')!
  canvas.width=w;canvas.height=h
  c.fillStyle='#fff';c.fillRect(0,0,w,h)
  c.lineCap=c.lineJoin='round'
  // Twice round the arm, so that it is seen from every side.
  for(const x of [w*.25,w*.75]){
    const line=(y:number)=>x+Math.sin(y*Math.PI*5)*34*(1-y*.25)
    const body=(wide:number,colour:string)=>{
      c.strokeStyle=colour;c.lineWidth=wide;c.beginPath()
      for(let i=0;i<=60;i++){const y=.16+i/60*.7;if(i)c.lineTo(line(y),y*h);else c.moveTo(line(y),y*h)}
      c.stroke()
    }
    body(34,'#10161f');body(9,'#7f3a36')
    c.fillStyle='#10161f'
    c.beginPath();c.ellipse(line(.13),.12*h,21,30,0,0,7);c.fill()
    for(const y of [.06,.92]){c.beginPath();c.moveTo(x,y*h-12);c.lineTo(x+12,y*h);c.lineTo(x,y*h+12);c.lineTo(x-12,y*h);c.fill()}
  }
  const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace;t.anisotropy=8
  return t
}

export function signs(guns:ReturnType<typeof pistols>){
  const ink=snake(),leather=new MeshStandardMaterial({color:0xa06a34,roughness:.7}),case_=new BoxGeometry(.05,.19,.1)
  return {
    dress(mesh:SkinnedMesh,skin:number){
      const {bones,boneInverses}=mesh.skeleton,names=bones.map(b=>b.name),elbow=names.indexOf('elbowL')
      const from=new Vector3().setFromMatrixPosition(new Matrix4().copy(boneInverses[elbow]!).invert())
      const arm=(c:Corner)=>c.weight.reduce((s,x,k)=>s+(c.skin[k]===elbow?x:0),0)-.55
      const list=[0,1].flatMap(part=>mesh.geometry.groups[part]?pieces(mesh.geometry,new Set([elbow]),-9,9,[arm],part):[]).flat()
      const middle=new Vector3();for(const c of list)middle.add(c.p)
      const axis=middle.divideScalar(list.length||1).sub(from).normalize(),side=new Vector3(0,0,1).addScaledVector(axis,-axis.z).normalize(),other=new Vector3().crossVectors(axis,side),q=new Vector3()
      const reach=.27,out:Corner[]=[],uv:number[]=[]
      for(let i=0;i<list.length;i+=3){
        const three=list.slice(i,i+3),v=three.map(c=>q.copy(c.p).sub(from).dot(axis)/reach)
        // From under the elbow to the wrist. The hand stays as it is.
        if(Math.min(...v)<.12||Math.max(...v)>.93)continue
        const u=three.map(c=>{q.copy(c.p).sub(from);return Math.atan2(q.dot(other),q.dot(side))/Math.PI/2+.5})
        const far=Math.max(...u)
        three.forEach((c,k)=>{out.push(c);uv.push(far-u[k]!>.5?u[k]!+1:u[k]!,1-(v[k]!-.12)/.81)})
      }
      const g=new BufferGeometry()
      g.setAttribute('position',new Float32BufferAttribute(out.flatMap(c=>[c.p.x+c.n.x*.005,c.p.y+c.n.y*.005,c.p.z+c.n.z*.005]),3)).setAttribute('normal',new Float32BufferAttribute(out.flatMap(c=>c.n.toArray()),3))
      g.setAttribute('uv',new Float32BufferAttribute(uv,2)).setAttribute('skinIndex',new Uint16BufferAttribute(out.flatMap(c=>c.skin),4)).setAttribute('skinWeight',new Float32BufferAttribute(out.flatMap(c=>c.weight),4))
      const bare=new MeshStandardMaterial({color:skin,roughness:.65,side:DoubleSide}),drawn=new MeshStandardMaterial({color:skin,map:ink,roughness:.65,side:DoubleSide})
      const sleeve=new SkinnedMesh(g,bare)
      sleeve.name='Antebrazo';sleeve.frustumCulled=false;sleeve.receiveShadow=true
      sleeve.bind(mesh.skeleton,mesh.bindMatrix)
      mesh.parent!.add(sleeve)
      // Outside the hip of this body, with the grip up.
      const hips=names.indexOf('hips'),at=new Vector3().setFromMatrixPosition(new Matrix4().copy(boneInverses[hips]!).invert())
      let wide=.15
      const place=mesh.geometry.getAttribute('position'),bone=mesh.geometry.getAttribute('skinIndex')
      for(let i=0;i<place.count;i++)if(Math.abs(place.getY(i)-at.y-.03)<.05&&Math.abs(place.getZ(i)-at.z)<.05&&/hips|chest|thigh/.test(names[bone.getX(i)]!))wide=Math.max(wide,place.getX(i)-at.x)
      const gun=guns.make(),holster=new Mesh(case_,leather)
      gun.scale.setScalar(1.55);gun.position.set(wide+.03,.075,-.035);gun.rotation.set(-Math.PI/2+.15,0,0)
      holster.position.set(wide+.022,-.06,-.055);holster.rotation.x=.15
      bones[hips]!.add(gun,holster)
      return {show(tattoo:boolean,armed:boolean){sleeve.material=tattoo?drawn:bare;gun.visible=holster.visible=armed},
        dispose(){sleeve.removeFromParent();gun.removeFromParent();holster.removeFromParent();g.dispose();bare.dispose();drawn.dispose()}}
    },
    dispose(){ink.dispose();leather.dispose();case_.dispose()},
  }
}
