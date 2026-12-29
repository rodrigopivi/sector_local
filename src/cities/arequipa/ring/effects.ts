import * as T from 'three/webgpu'

/** Sparks, sweat, dust and the trail of a blow. Small, warm and short: nothing here lights up the screen. */
export function effects(scene:T.Scene){
  const count=90
  const bits=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffffff}),count)
  bits.frustumCulled=false
  bits.name='Chispas'
  const pool=Array.from({length:count},()=>({at:new T.Vector3(),v:new T.Vector3(),life:0,span:1,size:0,long:1,fall:9}))
  const hidden=new T.Matrix4().makeScale(0,0,0),color=new T.Color(),m=new T.Matrix4(),q=new T.Quaternion(),s=new T.Vector3(),axis=new T.Vector3(1,0,0),d=new T.Vector3()
  for(let i=0;i<count;i++){bits.setMatrixAt(i,hidden);bits.setColorAt(i,color.setHex(0xffffff))}
  scene.add(bits)
  let next=0
  function throwBits(n:number,x:number,y:number,z:number,tint:number,speed:number,lean:number,size:number,span:number,long=4,fall=9){
    for(let i=0;i<n;i++){
      const id=next++%count,b=pool[id]!,a=Math.random()*Math.PI*2,r=speed*(.35+.65*Math.random())
      b.at.set(x,y,z)
      b.v.set(Math.cos(a)*r+lean*speed*.7,Math.sin(a)*r+speed*.25,(Math.random()-.4)*r)
      b.life=b.span=span*(.6+.5*Math.random());b.size=size*(.6+.7*Math.random());b.long=long;b.fall=fall
      bits.setColorAt(id,color.setHex(tint))
    }
    if(bits.instanceColor)bits.instanceColor.needsUpdate=true
  }
  const rings=Array.from({length:4},()=>{
    const mesh=new T.Mesh(new T.RingGeometry(.82,1,28),new T.MeshBasicMaterial({color:0xffd9a0,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}))
    mesh.visible=false;scene.add(mesh)
    return {mesh,life:0,span:1,size:1,flat:false}
  })
  let turn=0
  function ring(x:number,y:number,z:number,size:number,tint:number,flat=false){
    const r=rings[turn++%rings.length]!
    r.life=r.span=flat?.34:.2;r.size=size;r.flat=flat
    r.mesh.position.set(x,y,z);r.mesh.rotation.x=flat?-Math.PI/2:0
    r.mesh.material.color.setHex(tint)
  }
  // The trail: the last places of a fist or a shoe, joined by a ribbon that thins out.
  const steps=11
  function trail(){
    const g=new T.BufferGeometry(),points=Array.from({length:steps},()=>new T.Vector3())
    const position=new T.BufferAttribute(new Float32Array(steps*6),3),rgb=new T.BufferAttribute(new Float32Array(steps*6),3),index:number[]=[]
    for(let i=0;i<steps-1;i++)index.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)
    g.setAttribute('position',position);g.setAttribute('color',rgb);g.setIndex(index)
    const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}))
    mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh)
    let strength=0
    return (at:T.Vector3,on:boolean,tint:number,fresh:boolean)=>{
      if(fresh)for(const p of points)p.copy(at)
      for(let i=steps-1;i;i--)points[i]!.copy(points[i-1]!)
      points[0]!.copy(at)
      strength=on?Math.min(1,strength+.5):strength*.7
      mesh.visible=strength>.03
      if(!mesh.visible)return
      color.setHex(tint)
      for(let i=0;i<steps;i++){
        const k=1-i/(steps-1),w=.034*k,p=points[i]!,o=points[Math.min(steps-1,i+1)]!,l=points[Math.max(0,i-1)]!
        let nx=-(l.y-o.y),ny=l.x-o.x;const n=Math.hypot(nx,ny)||1;nx/=n;ny/=n
        position.setXYZ(i*2,p.x+nx*w,p.y+ny*w,p.z);position.setXYZ(i*2+1,p.x-nx*w,p.y-ny*w,p.z)
        const c=.3*k*k*strength;rgb.setXYZ(i*2,color.r*c,color.g*c,color.b*c);rgb.setXYZ(i*2+1,color.r*c,color.g*c,color.b*c)
      }
      position.needsUpdate=rgb.needsUpdate=true
    }
  }
  const trails=[trail(),trail()] as const
  function update(dt:number){
    for(const [i,b] of pool.entries()){
      if(b.life<=0)continue
      b.life-=dt
      if(b.life<=0){bits.setMatrixAt(i,hidden);continue}
      b.v.y-=b.fall*dt;b.v.multiplyScalar(1-2.2*dt);b.at.addScaledVector(b.v,dt)
      if(b.at.y<.02){b.at.y=.02;b.v.y*=-.3}
      const k=b.size*Math.min(1,b.life/b.span*1.6)
      q.setFromUnitVectors(axis,d.copy(b.v).normalize())
      bits.setMatrixAt(i,m.compose(b.at,q,s.set(k*b.long,k,k)))
    }
    bits.instanceMatrix.needsUpdate=true
    for(const r of rings){
      r.life-=dt
      r.mesh.visible=r.life>0
      const k=1-Math.max(0,r.life)/r.span
      r.mesh.scale.setScalar(r.size*(.3+.7*(1-(1-k)**2)))
      r.mesh.material.opacity=(r.flat?.3:.5)*(1-k)
    }
  }
  return {throwBits,ring,trails,update}
}
