import {Matrix4,Quaternion,Vector3,type Bone,type SkinnedMesh} from 'three/webgpu'

// GEN_44 measurements of one dressed resident: how high its hips rest above a
// seat and where its hands rest on its thighs. Clothes and build differ, so
// contact is measured on the real mesh. Same method as the crowd's lap (ART_33).

const X=new Vector3(1,0,0),Y=new Vector3(0,1,0)
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))

export interface Rig {
  readonly mesh:SkinnedMesh
  readonly bone:(name:string)=>Bone
  /** Size of the body, from its root bone. */
  readonly scale:number
}
export function rigFor(mesh:SkinnedMesh):Rig {
  const bones=new Map(mesh.skeleton.bones.map(b=>[b.name,b]))
  const bone=(name:string)=>bones.get(name)??(()=>{throw Error('The resident has no '+name+' joint')})()
  return {mesh,bone,scale:bone('root').scale.y}
}

/** Vertices that follow one of the named bones, in the space each was modelled in. */
function part({mesh,bone}:Rig,...names:string[]) {
  const {skinIndex,skinWeight,position}=mesh.geometry.attributes,wanted=new Set(names.map(n=>mesh.skeleton.bones.indexOf(bone(n)))),out:number[]=[]
  for(let i=0;i<position!.count;i++){
    let on=0,all=0
    for(let c=0;c<4;c++){const w=skinWeight!.getComponent(i,c);all+=w;if(wanted.has(skinIndex!.getComponent(i,c)))on+=w}
    if(on>.5*all)out.push(i)
  }
  return out
}

/** World height of the lowest point of the seated pelvis and thighs behind the seat's front edge. */
export function underside(rig:Rig) {
  const {mesh}=rig,points=part(rig,'hips','thighL','thighR'),{skinIndex,skinWeight,position}=mesh.geometry.attributes
  const v=new Vector3(),p=new Vector3(),m=mesh.skeleton.bones.map(()=>new Matrix4())
  return (inside:(p:Vector3)=>boolean)=>{
    mesh.skeleton.bones.forEach((b,i)=>m[i]!.multiplyMatrices(b.matrixWorld,mesh.skeleton.boneInverses[i]!))
    let low=Infinity
    for(const i of points){
      p.set(0,0,0);let all=0
      for(let c=0;c<4;c++){
        const w=skinWeight!.getComponent(i,c)
        if(w){all+=w;p.addScaledVector(v.fromBufferAttribute(position!,i).applyMatrix4(m[skinIndex!.getComponent(i,c)]!),w)}
      }
      p.divideScalar(all)
      if(p.y<low && inside(p))low=p.y
    }
    return low
  }
}

/** Resting place of a hand: a point on the thigh in its own space, and the palm in the forearm's. */
export interface Lap {readonly seat:Vector3,readonly palm:Vector3,readonly twist:Quaternion}
/** Shares of the thigh's length, left then right. A little uneven, as people sit. */
const ALONG=[.84,.73],ACROSS=[.008,-.004],ELBOW_OUT=[.24,.17],PALM_DOWN=1

/** Turn one arm so its palm rests on the thigh as both are posed now. amount from 0 to 1. */
export function restHand({bone}:Rig,{seat,palm,twist}:Lap,j:number,amount:number) {
  const side=j?'R':'L',s=j?1:-1,chest=bone('chest'),thigh=bone('thigh'+side),arm=bone('arm'+side),elbow=bone('elbow'+side)
  chest.updateMatrix()
  const to=seat.clone().applyQuaternion(thigh.quaternion).add(thigh.position).applyMatrix4(chest.matrix.clone().invert()).sub(arm.position)
  const upper=-elbow.position.y,line=Math.hypot(palm.y,palm.z),offset=Math.atan2(palm.z,-palm.y)
  const far=clamp(to.length(),Math.abs(upper-line)+1e-4,upper+line-1e-4)
  const bent=new Quaternion().setFromAxisAngle(X,offset+Math.acos(clamp((far*far-upper*upper-line*line)/(2*upper*line),-1,1)))
  const reach=palm.clone().applyQuaternion(bent);reach.y-=upper
  to.normalize()
  const turn=new Quaternion().setFromUnitVectors(reach.normalize(),to).premultiply(new Quaternion().setFromAxisAngle(to,-s*ELBOW_OUT[j]!))
  arm.quaternion.slerp(turn,amount)
  elbow.quaternion.slerp(bent.multiply(twist),amount)
}

/** Measure both hands' resting places with the body posed as it will sit. Leaves the arms resting. */
export function laps(rig:Rig):readonly [Lap,Lap] {
  const {mesh,bone}=rig,position=mesh.geometry.attributes.position!,tri=mesh.geometry.getIndex()!.array,CELL=.012,N=5
  const cell=(x:number,y:number)=>Math.round(x/CELL)*1000+Math.round(y/CELL)
  return [0,1].map(j=>{
    const side=j?'R':'L',s=j?1:-1,thigh=bone('thigh'+side),elbow=bone('elbow'+side),length=-bone('shin'+side).position.y
    const local=(name:string)=>{
      const inverse=mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(bone(name))]!
      return new Map(part(rig,name).map(i=>[i,new Vector3().fromBufferAttribute(position,i).applyMatrix4(inverse)]))
    }
    // The front of a hanging thigh is its top when seated: the highest cloth in each cell, inside triangles too.
    const leg=local('thigh'+side),top=new Map<number,number>()
    for(let f=0;f<tri.length;f+=3){
      const a=leg.get(tri[f]!),b=leg.get(tri[f+1]!),c=leg.get(tri[f+2]!)
      if(!a || !b || !c || Math.min(a.z,b.z,c.z)>0)continue
      for(let u=0;u<=N;u++)for(let v=0;v<=N-u;v++){
        const i=u/N,k=v/N,l=1-i-k,key=cell(a.x*i+b.x*k+c.x*l,a.y*i+b.y*k+c.y*l)
        top.set(key,Math.max(top.get(key)??-1,-(a.z*i+b.z*k+c.z*l)))
      }
    }
    const twist=new Quaternion().setFromAxisAngle(Y,s*PALM_DOWN),fore=[...local('elbow'+side).values()],tipY=Math.min(...fore.map(p=>p.y))
    // The hand is the last 17 cm of the forearm's geometry.
    const hand=fore.filter(p=>p.y<tipY+.17),turned=hand.map(p=>p.clone().applyQuaternion(twist))
    const palm=new Vector3(0,tipY+.05,Math.max(...turned.filter(p=>p.y<tipY+.09).map(p=>p.z)))
    const lap:Lap={seat:new Vector3(s*ACROSS[j]!,-length*ALONG[j]!,-.08),palm,twist},m=new Matrix4(),q=new Vector3()
    // −Z is away from the thigh. Close in on contact from both sides and keep the side outside the cloth.
    let inside=Infinity,outside=-Infinity
    for(let pass=0;pass<8;pass++){
      restHand(rig,lap,j,1)
      for(const b of [bone('chest'),bone('arm'+side),elbow,thigh])b.updateMatrix()
      m.copy(thigh.matrix).invert().multiply(bone('chest').matrix).multiply(bone('arm'+side).matrix).multiply(elbow.matrix)
      let gap=Infinity
      for(const p of hand){
        q.copy(p).applyMatrix4(m)
        const under=top.get(cell(q.x,q.y))
        if(under!==undefined)gap=Math.min(gap,-q.z-under)
      }
      if(!(gap<Infinity))break
      const at=lap.seat.z
      if(gap<.001)inside=Math.min(inside,at)
      else outside=Math.max(outside,at)
      if(gap>=.001 && gap<.002)break
      const next=at+gap-.0015
      lap.seat.z=next<inside && next>outside?next:Number.isFinite(inside+outside)?(inside+outside)/2:next
    }
    if(Number.isFinite(outside))lap.seat.z=outside
    restHand(rig,lap,j,1)
    return lap
  }) as [Lap,Lap]
}

const _w=new Vector3(),_x=new Vector3(),_y=new Vector3(),_z=new Vector3(),_m=new Matrix4(),_q=new Quaternion(),_p=new Quaternion(),_parent=new Quaternion()
/** Bend one leg so its ankle meets a world point with the foot turned as given. Keeps the plane its knee is in. */
export function reachFoot({bone,scale}:Rig,side:'L'|'R',ankle:Vector3,turn:Quaternion) {
  const thigh=bone('thigh'+side),shin=bone('shin'+side),foot=bone('foot'+side)
  thigh.updateWorldMatrix(true,false)
  thigh.getWorldPosition(_w)
  const a=shin.position.length()*scale,b=foot.position.length()*scale
  _y.subVectors(_w,ankle)
  const gap=_y.length(),length=clamp(gap,Math.abs(a-b)+1e-4,(a+b)*.99999)
  _y.normalize()
  thigh.getWorldQuaternion(_q)
  _x.copy(X).applyQuaternion(_q)
  _x.addScaledVector(_y,-_x.dot(_y)).normalize()
  _z.crossVectors(_x,_y)
  const bend=Math.acos(clamp((length**2-a*a-b*b)/(2*a*b),-1,1)),lead=Math.acos(clamp((a*a+length**2-b*b)/(2*a*length),-1,1))
  const world=new Quaternion().setFromRotationMatrix(_m.makeBasis(_x,_y,_z)).multiply(_q.setFromAxisAngle(X,lead))
  thigh.parent!.getWorldQuaternion(_parent)
  thigh.quaternion.copy(_p.copy(_parent).invert()).multiply(world)
  shin.quaternion.setFromAxisAngle(X,-bend)
  foot.quaternion.copy(world.multiply(shin.quaternion).invert()).multiply(turn)
  /** Metres the leg falls short. */
  return Math.max(0,gap-length)
}
