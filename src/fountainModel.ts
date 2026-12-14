import type { Object3D } from 'three/webgpu'
// Heights and lip radii in metres. Each receiving level is also a spill source.
export const levels = [
  {height:.46, radius:5.35},
  {height:2.18,radius:1.94},
  {height:4.04,radius:1.31},
  {height:5.82,radius:.88},
] as const

export function cascade(index:number) {
  const from=levels[index], to=levels[index-1]
  if(!from || !to) throw RangeError('Invalid cascade')
  const drop=from.height-to.height
  const duration=Math.sqrt(2*drop/9.81)
  const reach=Math.min(.37,(to.radius-from.radius)*.67)
  return {duration,point:(t:number)=>[from.radius+t*reach,from.height-drop*t*t] as const}
}

// Three.js yaw, radians from plaza-local +Z. No real bearing until REF_02.
export function alignHorn(figure:Object3D,marker:Object3D,yaw:number) {
  figure.rotation.y=yaw
  marker.position.set(0,0,13).applyQuaternion(figure.quaternion)
  marker.position.y=.065
}

// Stable discharge points and velocities. Each jet has its own spread but
// shares the same gravitational acceleration and receiver as its neighbors.
export function streams(index:number){
  const flow=cascade(index)
  const source=levels[index]!,receiver=levels[index-1]!
  const count=[0,53,37,26][index]!
  const reach=flow.point(1)[0]-source.radius
  return Array.from({length:count},(_,j)=>{
    const phase=(j*.61803399+index*.251)%1
    const a=Math.PI*2*(j+.39*Math.sin(8.71*j+index*7)) / count+index*.14
    const travel=reach*(.87+.13*Math.sin(j*4.37+index))
    const land=source.radius+travel
    // Reserve 55 mm for the rolled lip. This also bounds the foam texture.
    const spread=Math.min(.205+.045*Math.cos(j*1.61),receiver.radius-land-.055)
    return {x:Math.sin(a),z:Math.cos(a),phase,radius:source.radius,
      height:source.height,receiver:receiver.height,travel,land,spread,
      duration:flow.duration,width:.008+.008*(.5+.5*Math.cos(j*7.8+index))}
  })
}
export type Stream=ReturnType<typeof streams>[number]

// Reuse the output vector in the animation loop. The last droplets leave the
// sheet at slightly different angles before meeting the receiving surface.
export function dropPosition(s:Stream,t:number,seed:number,out:{x:number,y:number,z:number}){
  const drift=s.spread*.38*t*t*Math.sin(seed*31.73)
  const distance=s.radius+s.travel*t+drift*.38
  out.x=distance*s.x+drift*s.z
  out.y=s.height-4.905*(t*s.duration)**2
  out.z=distance*s.z-drift*s.x
}

export function splashDuration(s:Stream,seed:number){
  const apex=s.spread*(.36+.31*Math.sin(seed*2.57))
  return Math.sqrt(8*apex/9.81)
}

export function splashPosition(s:Stream,t:number,seed:number,out:{x:number,y:number,z:number}){
  const angle=seed*23.17
  const r=s.spread*t*.82
  out.x=s.x*s.land+r*Math.cos(angle)
  out.z=s.z*s.land+r*Math.sin(angle)
  out.y=s.receiver+4.905*t*(1-t)*splashDuration(s,seed)**2
}

// The lip carries a broad film. It contracts as it accelerates and fans
// into spray near impact. Tangential offsets keep the centerline ballistic.
export function veilPoint(s:Stream,t:number,side:number){
  const width=s.width*(4.1/(1+5*t)+3.4*t*t)
  const distance=s.radius+s.travel*t
  const offset=side*width+.013*t*Math.sin(t*15+s.phase*37)
  return [distance*s.x+offset*s.z,s.height-(s.height-s.receiver)*t*t,
    distance*s.z-offset*s.x] as const
}
