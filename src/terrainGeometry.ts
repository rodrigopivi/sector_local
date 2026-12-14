import { BufferGeometry, Float32BufferAttribute, Group, Object3D } from 'three/webgpu'

// Fixed world-space strip. Its radius interpolates between surveyed ranges,
// so horizontal parallax at each summit agrees with its eruption/landmark anchor.
export function terrainGeometry(peaks:Record<string,{x:number,y:number,z:number}>) {
  const root=new Group()
  const tau=Math.PI*2
  const stations=Object.entries(peaks).map(([name,{x,y,z}])=>{
    const anchor=new Object3D()
    anchor.name=name==='Misti'?'Misti eruption origin':name
    anchor.position.set(x,y,z)
    root.add(anchor)
    return {azimuth:(Math.atan2(x,-z)+tau)%tau,range:Math.hypot(x,z)}
  }).sort((a,b)=>a.azimuth-b.azimuth)
  const first=stations[0]!, last=stations[stations.length-1]!
  stations.unshift({azimuth:last.azimuth-tau,range:last.range})
  stations.push({azimuth:first.azimuth+tau,range:first.range})
  const angles=[...Array.from({length:721},(_,i)=>i*tau/720),
    ...stations.slice(1,-1).map(s=>s.azimuth)].sort((a,b)=>a-b)
  const vertices:number[]=[],uv:number[]=[],indices:number[]=[]
  let j=0
  angles.forEach((angle,i)=>{
    while(stations[j+1]!.azimuth<angle)j++
    const a=stations[j]!,b=stations[j+1]!
    const t=(angle-a.azimuth)/(b.azimuth-a.azimuth)
    const distance=a.range+(b.range-a.range)*t*t*(3-2*t)
    for(const v of [0,1]){
      vertices.push(Math.sin(angle)*distance,1.65+distance*(-.04+.294*v),-Math.cos(angle)*distance)
      uv.push(angle/tau,v)
    }
    const k=i*2
    if(i)indices.push(k-2,k,k+1,k-2,k+1,k-1)
  })
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(vertices,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  return {root,g}
}
