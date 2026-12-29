import {Color,DoubleSide,DynamicDrawUsage,InstancedMesh,MeshBasicMaterial,Object3D,PlaneGeometry} from 'three/webgpu'

// SZ_24. Feathers of a pigeon that is hit, and the dust of a pellet that strikes stone. One draw for all.
type Fleck={x:number,y:number,z:number,vx:number,vy:number,vz:number,age:number,life:number,size:number,spin:number,feather:boolean}
export function feathers(capacity=140,random=Math.random){
  const mesh=new InstancedMesh(new PlaneGeometry(1,.36),new MeshBasicMaterial({color:0xffffff,side:DoubleSide}),capacity)
  mesh.name='Plumas'
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  const flecks:(Fleck|undefined)[]=Array.from({length:capacity}),o=new Object3D(),color=new Color(),white=new Color(0xffffff)
  let next=0,alive=false
  o.scale.setScalar(0);o.updateMatrix()
  for(let i=0;i<capacity;i++){mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,color)}
  const spread=(n:number)=>(random()-.5)*2*n
  function burst(p:{x:number,y:number,z:number},feather:boolean,tint:number,count=feather?22:9){
    for(let i=0;i<count;i++){
      flecks[next]={...p,vx:spread(feather?1.5:.9),vy:(feather?.5:.7)+random()*(feather?1.6:1.2),vz:spread(feather?1.5:.9),
        age:0,life:feather?1.6+random()*1.3:.35+random()*.25,size:feather?.07+random()*.09:.035+random()*.05,spin:spread(6),feather}
      mesh.setColorAt(next,color.setHex(tint).lerp(white,feather?.35+random()*.5:0))
      next=(next+1)%capacity
    }
    mesh.instanceColor!.needsUpdate=true
    mesh.visible=alive=true
  }
  function update(dt:number){
    if(!alive)return
    alive=false
    flecks.forEach((f,i)=>{
      if(!f)return
      f.age+=dt
      const left=1-f.age/f.life
      if(left<=0){flecks[i]=undefined;o.scale.setScalar(0)}
      else{
        alive=true
        // Feathers lose their speed in the air and rock on their way down.
        const slow=Math.exp(-dt*(f.feather?2.6:1.5))
        f.vx*=slow;f.vz*=slow
        f.vy=f.feather?f.vy*slow-dt*1.5:f.vy-dt*6
        f.x+=(f.vx+(f.feather?Math.sin(f.age*5+f.spin)*.35:0))*dt
        f.y=Math.max(.07,f.y+f.vy*dt);f.z+=f.vz*dt
        o.position.set(f.x,f.y,f.z)
        o.rotation.set(f.spin*f.age,f.spin,Math.sin(f.age*4+f.spin))
        o.scale.setScalar(f.size*Math.min(1,left*3))
      }
      o.updateMatrix()
      mesh.setMatrixAt(i,o.matrix)
    })
    mesh.instanceMatrix.needsUpdate=true
    mesh.visible=alive
  }
  mesh.visible=false
  return {mesh,burst,update,get flying(){return alive},dispose(){mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()}}
}
