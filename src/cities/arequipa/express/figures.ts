import {BufferAttribute,BufferGeometry,Color,DoubleSide,Mesh,MeshBasicMaterial} from 'three/webgpu'
import {levels,sight,type Level,type Point,type Sereno} from './rules'

const RAYS=22,RINGS=[0,.5,.95,.96,1],ALPHA=[.42,.26,.14,.58,.58]
const calm=new Color(0x6fb4ff),warned=new Color(0xffa000),angry=new Color(0xd9593c)

/** What one sereno watches: the light of their torch on the ground, cut by the walls. The colour changes softly and never flashes. */
export function watched(level:Level,ground:(p:Point)=>number|undefined){
  const {range,half}=levels[level],count=(RAYS+1)*RINGS.length
  const geometry=new BufferGeometry(),place=new BufferAttribute(new Float32Array(count*3),3),tint=new BufferAttribute(new Float32Array(count*4),4),faces:number[]=[]
  for(let i=0;i<=RAYS;i++)for(let j=0;j<RINGS.length;j++){
    const n=i*RINGS.length+j,m=n+RINGS.length
    tint.setXYZW(n,1,1,1,ALPHA[j]!)
    if(i<RAYS&&j<RINGS.length-1)faces.push(n,m,n+1,m,m+1,n+1)
  }
  geometry.setAttribute('position',place).setAttribute('color',tint).setIndex(faces)
  const material=new MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.7,depthWrite:false,side:DoubleSide})
  const mesh=new Mesh(geometry,material),shade=calm.clone()
  mesh.name='Watched area'
  mesh.frustumCulled=false
  mesh.renderOrder=2
  function update(dt:number,s:Sereno){
    const {at}=s,wide=s.mood==='chase'?half*.7:half
    shade.lerp(s.mood==='chase'?angry:s.sure>0?warned:calm,1-Math.exp(-dt*6))
    material.color.copy(shade)
    // A wide red floor in front of the player would tire the eyes, and the blue one is there all the time (SL_47).
    material.opacity+=((s.mood==='chase'?.5:s.sure>0?1:.7)-material.opacity)*(1-Math.exp(-dt*6))
    for(let i=0;i<=RAYS;i++){
      const a=s.yaw+(i/RAYS*2-1)*wide,dx=-Math.sin(a),dz=-Math.cos(a),far=sight(at,dx,dz,range,s.near)
      for(let j=0;j<RINGS.length;j++){
        const r=.35+(far-.35)*RINGS[j]!,x=at.x+dx*r,z=at.z+dz*r
        // Kerbs are 18 cm high. The light lies on whatever ground is there.
        const y=j===3?place.getY(i*RINGS.length+2):(ground({x,y:at.y,z})??at.y)+.05
        place.setXYZ(i*RINGS.length+j,x,Math.abs(y-at.y)<1.2?y:at.y+.05,z)
      }
    }
    place.needsUpdate=true
  }
  return {mesh,update,dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}}
}

/** Two notes of a whistle. */
export function whistle(volume:()=>number){
  let ctx:AudioContext|undefined
  return {blow(){
    if(!volume()||!window.AudioContext)return
    try{
      ctx??=new AudioContext()
      for(const [delay,seconds] of [[0,.16],[.22,.42]] as const){
        const at=ctx.currentTime+delay,o=ctx.createOscillator(),pea=ctx.createOscillator(),depth=ctx.createGain(),g=ctx.createGain()
        o.frequency.value=2350;pea.frequency.value=28;depth.gain.value=130
        pea.connect(depth).connect(o.frequency)
        g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(volume()/100*.09,at+.02);g.gain.setValueAtTime(volume()/100*.09,at+seconds-.05);g.gain.linearRampToValueAtTime(0,at+seconds)
        o.connect(g).connect(ctx.destination)
        for(const n of [o,pea]){n.start(at);n.stop(at+seconds)}
      }
    }catch{/* Silence is fine. */}
  },dispose(){void ctx?.close().catch(()=>{})}}
}
